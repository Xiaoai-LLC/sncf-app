// Vite configuration of the app, for this repository's demo and for the site that hosts it.
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import vue from "@vitejs/plugin-vue";
import type { Plugin, UserConfig } from "vite";

const root = fileURLToPath(new URL("../", import.meta.url));

export type AppOptions = {
  /** Absolute path of the module that exports `host` (see src/host.ts). */
  host: string;
  /** Address the app is served at, with a slash at both ends. */
  base: string;
  outDir: string;
  /** Entries of the icon's long-press menu; `path` is a path inside the app. */
  shortcuts?: { name: string; path: string }[];
};

/** Emits sw.js with the files the app needs to start; every release gets its own cache. */
export function serviceWorker(base: string): Plugin {
  return {
    name: "app-service-worker",
    apply: "build",
    enforce: "post",
    generateBundle(_options, bundle) {
      const shell = new Set([base]);
      const visit = (fileName: string) => {
        const file = bundle[fileName];
        if (file?.type !== "chunk" || shell.has(base + fileName)) return;
        shell.add(base + fileName);
        for (const css of file.viteMetadata?.importedCss ?? []) shell.add(base + css);
        file.imports.forEach(visit);
      };
      for (const file of Object.values(bundle))
        if (file.type === "chunk" && file.isEntry) visit(file.fileName);
      // Every other file name carries a content hash, so the names identify the whole build.
      const version = createHash("sha256").update(Object.keys(bundle).sort().join("\n"));
      this.emitFile({
        type: "asset",
        fileName: "sw.js",
        source: readFileSync(`${root}src/sw.js`, "utf8")
          .replace('["__SHELL__"]', JSON.stringify([...shell]))
          .replace("__BASE__", base)
          .replace("__VERSION__", version.digest("hex").slice(0, 12)),
      });
    },
  };
}

/** Emits the web app manifest, which makes the page installable, and links it. */
export function manifest({ base, shortcuts = [] }: Pick<AppOptions, "base" | "shortcuts">): Plugin {
  return {
    name: "app-manifest",
    apply: "build",
    transformIndexHtml: () => [
      { tag: "link", attrs: { rel: "manifest", href: `${base}manifest.webmanifest` }, injectTo: "head" },
    ],
    generateBundle() {
      const icon = (name: string, size: number, purpose?: string) => ({
        src: `${name}.png`,
        sizes: `${size}x${size}`,
        type: "image/png",
        ...(purpose && { purpose }),
      });
      this.emitFile({
        type: "asset",
        fileName: "manifest.webmanifest",
        source: JSON.stringify({
          id: base,
          name: "SNCF 军团服务",
          short_name: "SNCF",
          description: "SNCF 军团服务",
          lang: "zh-CN",
          start_url: base,
          scope: base,
          display: "standalone",
          background_color: "#ffffff",
          theme_color: "#ffffff",
          icons: [icon("icon-192", 192), icon("icon-512", 512), icon("icon-maskable-512", 512, "maskable")],
          shortcuts: shortcuts.map(({ name, path }) => ({ name, url: base + path.replace(/^\//, "") })),
        }),
      });
    },
  };
}

/**
 * The build turns `(width < 760px)` into `not (min-width: 760px)`, which browsers before 2022
 * ignore: they would show the wide layout on a phone.
 */
export function narrowMediaQueries(): Plugin {
  return {
    name: "app-narrow-media-queries",
    enforce: "pre",
    transform: {
      filter: { id: /\.css(?:$|\?)/ },
      handler: (code) =>
        code.replace(/\(width < (\d+)px\)/g, (_query, width) => `(max-width: ${Number(width) - 0.02}px)`),
    },
  };
}

export function appConfig(options: AppOptions): UserConfig {
  return {
    root,
    base: options.base,
    resolve: { alias: { "#host": options.host } },
    plugins: [narrowMediaQueries(), vue(), manifest(options), serviceWorker(options.base)],
    build: {
      outDir: options.outDir,
      emptyOutDir: true,
      // Element Plus's own minimum, browsers from 2020 on.
      target: ["chrome85", "edge85", "firefox79", "safari14.1"],
    },
    server: { port: 5176 },
  };
}
