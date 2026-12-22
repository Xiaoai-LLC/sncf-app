// "Install" support. Chromium browsers offer a prompt that the page may show later; the others
// (Safari, Firefox) only have a menu entry, which the account page describes in words. The event
// comes once, soon after start, so this module listens from the moment it is loaded.

import { ref, shallowRef } from "vue";

type InstallPromptEvent = Event & { prompt(): Promise<unknown> };

export const installPrompt = shallowRef<InstallPromptEvent | null>(null);
export const installed = ref(
  window.matchMedia("(display-mode: standalone)").matches ||
    (navigator as Navigator & { standalone?: boolean }).standalone === true,
);

window.addEventListener("beforeinstallprompt", (event) => {
  event.preventDefault();
  installPrompt.value = event as InstallPromptEvent;
});
window.addEventListener("appinstalled", () => {
  installed.value = true;
});

export async function install() {
  const event = installPrompt.value;
  // The browser accepts one call per event.
  installPrompt.value = null;
  await event?.prompt();
}
