// @vitest-environment node
import { webcrypto } from "node:crypto";
import { readFileSync } from "node:fs";
import { stripTypeScriptTypes } from "node:module";
import { runInNewContext } from "node:vm";
import { describe, expect, it, vi } from "vitest";
import { manifest, narrowMediaQueries } from "../build/config.ts";

describe("build", () => {
  it("writes media queries that browsers before 2022 understand", () => {
    const { transform } = narrowMediaQueries() as unknown as {
      transform: { handler: (code: string) => string };
    };
    expect(transform.handler("@media (width < 760px) {}")).toBe("@media (max-width: 759.98px) {}");
  });

  it("puts the app's own base into the manifest", () => {
    const emitFile = vi.fn<(file: { fileName: string; source: string }) => void>();
    const plugin = manifest({ base: "/x/", shortcuts: [{ name: "A", path: "/a" }] });
    (plugin.generateBundle as (this: object) => void).call({ emitFile });
    const { fileName, source } = emitFile.mock.calls[0]![0];
    expect(fileName).toBe("manifest.webmanifest");
    expect(JSON.parse(source)).toMatchObject({
      start_url: "/x/",
      scope: "/x/",
      shortcuts: [{ name: "A", url: "/x/a" }],
    });
  });
});

describe("service worker", () => {
  it("stores app code only: data always comes from the server", async () => {
    type FetchEvent = { request: object; respondWith: (response: Promise<Response>) => void };
    const listeners: Record<string, (event: FetchEvent) => void> = {};
    const stored = new Map<string, Response>([["/app/", new Response("stored page")]]);
    const cache = {
      match: async (key: string | { url: string }) =>
        stored.get(typeof key === "string" ? key : new URL(key.url).pathname),
      put: async (key: { url: string }, value: Response) => void stored.set(new URL(key.url).pathname, value),
    };
    const network = vi.fn<(request: { url: string }) => Promise<Response>>();
    runInNewContext(readFileSync("src/sw.js", "utf8").replace("__BASE__", "/app/"), {
      self: {
        location: { origin: "https://site.example" },
        addEventListener: (name: string, listener: (event: FetchEvent) => void) =>
          (listeners[name] = listener),
      },
      caches: { open: async () => cache },
      fetch: network,
      URL,
      setTimeout,
    });
    const ask = (path: string, mode = "cors", method = "GET") => {
      let response: Promise<Response> | undefined;
      const request = { url: `https://site.example${path}`, mode, method };
      listeners.fetch!({ request, respondWith: (value) => (response = value) });
      return response;
    };
    for (const path of ["/data/account", "/data/list?page=2", "/other"]) expect(ask(path)).toBeUndefined();
    expect(ask("/sign-in", "navigate")).toBeUndefined();
    expect(ask("/", "navigate")).toBeUndefined();

    network.mockRejectedValue(new TypeError("offline"));
    expect(await (await ask("/app/events", "navigate"))!.text()).toBe("stored page");

    // An unknown file name is answered with the site's page, which must not be stored as a script.
    network.mockResolvedValue(new Response("<html>", { headers: { "content-type": "text/html" } }));
    await ask("/app/assets/gone.js");
    expect(stored.has("/app/assets/gone.js")).toBe(false);
    network.mockResolvedValue(new Response("code", { headers: { "content-type": "text/javascript" } }));
    await ask("/app/assets/a.js");
    network.mockClear();
    expect(await (await ask("/app/assets/a.js"))!.text()).toBe("code");
    expect(network).not.toHaveBeenCalled();
  });
});

describe("support for older browsers", () => {
  it("adds the missing functions", () => {
    const polyfills = stripTypeScriptTypes(readFileSync("src/polyfills.ts", "utf8"));
    // A context of its own: the test runner needs these functions itself.
    const result = runInNewContext(
      `delete Object.hasOwn; delete Array.prototype.at;
      const before = [typeof Object.hasOwn, typeof [].at];
      ${polyfills}
      const list = ["a", "b"];
      JSON.stringify({
        before,
        at: [list.at(-1), list.at(0), list.at(2) === undefined, list.at(-3) === undefined],
        hasOwn: [Object.hasOwn({ a: 1 }, "a"), Object.hasOwn({}, "toString")],
        uuid: crypto.randomUUID(),
      });`,
      { crypto: { getRandomValues: (bytes: Uint8Array) => webcrypto.getRandomValues(bytes) } },
    ) as string;
    expect(JSON.parse(result)).toEqual({
      before: ["undefined", "undefined"],
      at: ["b", "a", true, true],
      hasOwn: [true, false],
      uuid: expect.stringMatching(/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/),
    });
  });
});
