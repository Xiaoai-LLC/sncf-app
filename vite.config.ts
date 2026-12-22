import { fileURLToPath } from "node:url";
import { defineConfig } from "vite";
import { appConfig } from "./build/config.ts";

const here = (path: string) => fileURLToPath(new URL(path, import.meta.url));

/** The demo: the frame with made-up pages and data. */
export default defineConfig(
  appConfig({
    host: here("./demo/host.ts"),
    base: "/app/",
    outDir: here("./dist"),
    shortcuts: [{ name: "知识库", path: "/library" }],
  }),
);
