// Routes of the app: the host's sections, plus the "all features" and account pages. Paths are
// the same as on the site, so pages work unchanged in both.
import {
  createRouter,
  createWebHistory,
  START_LOCATION,
  type RouteLocationNormalized,
  type RouteRecordRaw,
  type RouterHistory,
} from "vue-router";
import { ElMessage } from "element-plus";
import type { Section } from "./host.ts";

const RELOAD_KEY = "app-reload";

/** Sections without a page open on the site, in the browser. */
function openOnSite(to: RouteLocationNormalized, from: RouteLocationNormalized) {
  if (from === START_LOCATION) return "/";
  window.open(to.fullPath, "_blank", "noopener");
  return false;
}

export function createRoutes(sections: readonly Section[]): RouteRecordRaw[] {
  return [
    ...sections.map((section): RouteRecordRaw => {
      const path = section.path === "/" ? "/" : `${section.path}/:rest(.*)*`;
      return section.page
        ? {
            path,
            name: section.key,
            component: section.page as () => Promise<unknown>,
            meta: { section: section.key, title: section.label },
          }
        : { path, component: { render: () => null }, beforeEnter: openOnSite };
    }),
    {
      path: "/menu",
      name: "menu",
      component: () => import("./MenuPage.vue"),
      meta: { title: "全部功能" },
    },
    { path: "/me", name: "me", component: () => import("./MePage.vue"), meta: { title: "我的" } },
    { path: "/:pathMatch(.*)*", redirect: "/" },
  ];
}

/** The app's own path for a link inside a page (site address, no app base), or null. */
export function appPath(sections: readonly Section[], href: string, origin: string): string | null {
  let url: URL;
  try {
    url = new URL(href, origin);
  } catch {
    return null;
  }
  if (url.origin !== origin) return null;
  const known = sections.some(
    (section) =>
      section.page &&
      (section.path === "/"
        ? url.pathname === "/"
        : url.pathname === section.path || url.pathname.startsWith(`${section.path}/`)),
  );
  return known ? `${url.pathname}${url.search}${url.hash}` : null;
}

export function createAppRouter(
  sections: readonly Section[],
  history: RouterHistory = createWebHistory(import.meta.env.BASE_URL),
) {
  const router = createRouter({
    history,
    routes: createRoutes(sections),
    scrollBehavior(to, from, saved) {
      if (saved) return saved;
      if (to.hash) return { el: to.hash, top: 72 };
      // Filters and dialogs that only change the query keep the reader's place.
      return to.path === from.path ? undefined : { top: 0 };
    },
  });
  // A page's script is missing after a release (or without a network). Load the new version once;
  // if that does not help either, say so and stay where we are.
  router.onError((_error, to) => {
    if (sessionStorage.getItem(RELOAD_KEY)) {
      ElMessage.error("页面加载失败，请检查网络后重试。");
      return;
    }
    sessionStorage.setItem(RELOAD_KEY, "1");
    window.location.assign(router.resolve(to.fullPath).href);
  });
  router.afterEach((_to, _from, failure) => {
    if (!failure) sessionStorage.removeItem(RELOAD_KEY);
  });
  return router;
}

declare module "vue-router" {
  interface RouteMeta {
    title?: string;
    section?: string;
  }
}
