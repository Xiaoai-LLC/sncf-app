<script setup lang="ts">
// Frame of the installable app: a slim title bar, the routed page and the tabs.
import { computed, onBeforeUnmount, onMounted } from "vue";
import { useRoute, useRouter } from "vue-router";
import { ElConfigProvider } from "element-plus";
import zhCn from "element-plus/es/locale/lang/zh-cn";
import { ArrowLeft, Grid, House, User } from "@element-plus/icons-vue";
import { host } from "#host";
import { appPath } from "./router.ts";
import "./install.ts";

/** Coming back after this long, the account and its permissions are read again. */
const RECHECK_AFTER_MS = 5 * 60_000;

const route = useRoute();
const router = useRouter();
const { user, epoch, notice, denied } = host.useSession();
const { Gate, Actions } = host;

const own = host.sections.filter((section) => section.tab);
const tabs = computed(() => [
  { path: "/", label: "首页", icon: House },
  // Offered until the account is known to have no access, so the tabs do not move after sign-in.
  ...own.filter((section) => !denied(section.key)),
  { path: "/menu", label: "功能", icon: Grid },
  { path: "/me", label: "我的", icon: User },
]);
const activeTab = computed(() => {
  const section = host.sections.find((item) => item.key === route.meta.section);
  if (section?.path === "/" || section?.tab) return section.path;
  return route.name === "me" ? "/me" : "/menu";
});
const atTab = computed(() => tabs.value.some((tab) => tab.path === route.path));

function back() {
  // vue-router keeps the previous in-app address here; a page opened directly has none.
  if (window.history.state?.back) router.back();
  else void router.replace(activeTab.value);
}

/** Pages link to site addresses; keep those that the app has inside the app. */
function follow(event: MouseEvent) {
  if (event.defaultPrevented || event.button || event.ctrlKey || event.metaKey || event.shiftKey) return;
  const anchor = event.target instanceof Element ? event.target.closest("a") : null;
  const href = anchor?.getAttribute("href");
  if (!href || href.startsWith("#") || anchor?.hasAttribute("data-site")) return;
  const path = appPath(host.sections, href, window.location.origin);
  if (!path) return;
  event.preventDefault();
  void router.push(path);
}

let hiddenAt = 0;
function visibility() {
  if (document.visibilityState === "hidden") hiddenAt = Date.now();
  else if (hiddenAt && Date.now() - hiddenAt > RECHECK_AFTER_MS) host.refresh();
}

onMounted(() => {
  host.open();
  document.addEventListener("visibilitychange", visibility);
});
onBeforeUnmount(() => {
  document.removeEventListener("visibilitychange", visibility);
  host.close();
});
</script>

<template>
  <ElConfigProvider :locale="zhCn">
    <div class="app" @click="follow">
      <header class="app-bar">
        <button v-if="!atTab" type="button" class="app-bar__back" aria-label="返回" @click="back">
          <ArrowLeft aria-hidden="true" />
        </button>
        <h1 class="app-bar__title">{{ route.meta.title ?? "SNCF" }}</h1>
        <component :is="Actions" v-if="Actions && user" :key="epoch" />
      </header>

      <nav class="app-tabs" aria-label="主导航">
        <RouterLink
          v-for="tab in tabs"
          :key="tab.path"
          :to="tab.path"
          class="app-tabs__item"
          :class="{ 'is-active': tab.path === activeTab }"
          :aria-current="tab.path === activeTab ? 'page' : undefined"
        >
          <component :is="tab.icon ?? Grid" aria-hidden="true" />{{ tab.label }}
        </RouterLink>
      </nav>

      <main class="app-page">
        <p v-if="notice" class="app-banner" role="status">
          {{ notice.text }}<button v-if="notice.retry" type="button" @click="host.refresh()">重试</button>
        </p>
        <RouterView v-slot="{ Component }">
          <Gate v-if="route.meta.section">
            <!-- Keyed by account so per-account page state never survives an account switch. -->
            <component :is="Component" :key="epoch" />
          </Gate>
          <component :is="Component" v-else />
        </RouterView>
      </main>
    </div>
  </ElConfigProvider>
</template>
