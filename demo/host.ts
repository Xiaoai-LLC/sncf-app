// A stand-in for the site: made-up pages and an account that lives in memory. It shows how a host
// is written and lets the frame run on its own.
import { computed, defineComponent, h, ref } from "vue";
import { useRoute } from "vue-router";
import { Calendar, Reading, Setting } from "@element-plus/icons-vue";
import type { AppHost, Section, User } from "../src/host.ts";
import "./tokens.css";

const page = (text: string) => defineComponent({ render: () => h("p", text) });

const sections: Section[] = [
  { key: "home", label: "首页", path: "/", page: page("这是演示首页，内容都是假的。") },
  { key: "library", label: "知识库", path: "/library", page: page("演示文档"), tab: true, icon: Reading },
  { key: "events", label: "活动", path: "/events", page: page("演示活动"), icon: Calendar },
  { key: "settings", label: "设置", path: "/settings", page: page("只有管理员能看"), icon: Setting },
  // No page: opens on the site.
  { key: "atlas", label: "地图", path: "/atlas" },
];
const allowed = new Set(["home", "library", "events", "atlas"]);

export const user = ref<User | null>(null);
export const notice = ref<{ text: string; retry: boolean } | null>(null);

const Gate = defineComponent({
  setup(_props, { slots }) {
    const route = useRoute();
    return () => {
      if (!user.value) return h("p", { class: "app-hint" }, "登录后访问此页面");
      return allowed.has(route.meta.section ?? "")
        ? slots.default?.()
        : h("p", { class: "app-hint" }, "无权访问此页面");
    };
  },
});

export const host: AppHost = {
  sections,
  Gate,
  useSession: () => ({
    user,
    loading: ref(false),
    epoch: computed(() => user.value?.name ?? ""),
    notice,
    groups: computed(() =>
      user.value
        ? [
            {
              key: "all",
              label: "演示功能",
              tiles: sections
                .filter((item) => item.path !== "/" && allowed.has(item.key))
                .map(({ key, label, path, icon, page }) => ({
                  key,
                  label,
                  href: path,
                  icon,
                  external: !page,
                })),
            },
          ]
        : [],
    ),
    denied: (key) => user.value !== null && !allowed.has(key),
    links: ref([{ label: "打开完整网站", href: "/" }]),
    signingOut: ref(false),
    signIn: () => (user.value = { name: "演示账号", detail: "演示军团", portrait: null }),
    signOut: () => (user.value = null),
  }),
  open: () => {},
  close: () => {},
  refresh: () => (notice.value = null),
};
