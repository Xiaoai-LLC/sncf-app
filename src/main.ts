import "./polyfills.ts";
import { createApp } from "vue";
import "element-plus/es/components/message/style/css";
// The host comes first: its design tokens and page styles load before the frame's own.
import { host } from "#host";
import "./app.css";
import App from "./App.vue";
import { createAppRouter } from "./router.ts";

createApp(App).use(createAppRouter(host.sections)).mount("#app");

if (import.meta.env.PROD && "serviceWorker" in navigator) {
  // Optional: it only makes later starts faster and possible without a network.
  navigator.serviceWorker
    .register(`${import.meta.env.BASE_URL}sw.js`, { updateViaCache: "none" })
    .catch(() => {});
}
