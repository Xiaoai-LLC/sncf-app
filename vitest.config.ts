import { fileURLToPath } from "node:url";
import vue from "@vitejs/plugin-vue";
import { defineConfig } from "vitest/config";

export default defineConfig({
  plugins: [vue()],
  resolve: { alias: { "#host": fileURLToPath(new URL("./demo/host.ts", import.meta.url)) } },
  test: { environment: "happy-dom", server: { deps: { inline: ["element-plus"] } }, css: false },
});
