import { afterEach, describe, expect, it, vi } from "vitest";
import { flushPromises, mount, type VueWrapper } from "@vue/test-utils";
import { createMemoryHistory } from "vue-router";
import App from "../src/App.vue";
import { appPath, createAppRouter } from "../src/router.ts";
import { host, notice, user } from "../demo/host.ts";

const wrappers: VueWrapper[] = [];
afterEach(() => {
  for (const wrapper of wrappers.splice(0)) wrapper.unmount();
  user.value = null;
  notice.value = null;
  sessionStorage.clear();
  vi.restoreAllMocks();
});

async function open(path: string) {
  const router = createAppRouter(host.sections, createMemoryHistory("/app/"));
  await router.push(path);
  const wrapper = mount(App, { global: { plugins: [router] }, attachTo: document.body });
  wrappers.push(wrapper);
  await flushPromises();
  return { wrapper, router };
}
const signedIn = () => (user.value = { name: "Pilot", detail: "Corp", portrait: null });

describe("links", () => {
  it("keeps links to the app's own pages in the app and leaves the others alone", () => {
    const origin = "https://site.example";
    const path = (href: string) => appPath(host.sections, href, origin);
    expect(path("/")).toBe("/");
    expect(path("/library/a?x=1#b")).toBe("/library/a?x=1#b");
    expect(path("https://site.example/events")).toBe("/events");
    for (const href of [
      "/atlas",
      "/library-share/abc",
      "/unknown",
      "https://evil.example/library",
      "//evil.example/library",
      "javascript:alert(1)",
      "http://[",
    ])
      expect(path(href)).toBeNull();
  });

  it("opens a section without a page on the site, in a new window", async () => {
    const windowOpen = vi.spyOn(window, "open").mockReturnValue(null);
    const { router } = await open("/me");
    await router.push("/atlas/route?to=a");
    expect(windowOpen).toHaveBeenCalledWith("/atlas/route?to=a", "_blank", "noopener");
    expect(router.currentRoute.value.path).toBe("/me");
  });
});

describe("frame", () => {
  it("shows the tabs and only the features this account may open", async () => {
    signedIn();
    const { wrapper } = await open("/menu");
    expect(wrapper.findAll(".app-tabs__item").map((tab) => tab.text())).toEqual([
      "首页",
      "知识库",
      "功能",
      "我的",
    ]);
    expect(wrapper.findAll(".app-tile").map((tile) => tile.text())).toEqual(["知识库", "活动", "地图"]);
    expect(wrapper.find('.app-tile[target="_blank"]').attributes("href")).toBe("/atlas");
  });

  it("leaves the decision about a page to the host's gate", async () => {
    const { wrapper } = await open("/settings");
    expect(wrapper.text()).toContain("登录后访问此页面");
    signedIn();
    await flushPromises();
    expect(wrapper.text()).toContain("无权访问此页面");
    expect(wrapper.text()).not.toContain("只有管理员能看");
  });

  it("signs in and out on the account page", async () => {
    const { wrapper } = await open("/me");
    await wrapper.find(".app-button--primary").trigger("click");
    expect(wrapper.find(".app-profile").text()).toContain("演示账号");
    await wrapper.findAll(".app-rows button").at(-1)!.trigger("click");
    expect(wrapper.find(".app-profile").exists()).toBe(false);
  });

  it("shows the host's notice and asks it to try again", async () => {
    notice.value = { text: "连接暂时中断", retry: true };
    const { wrapper } = await open("/menu");
    expect(wrapper.find(".app-banner").text()).toContain("连接暂时中断");
    await wrapper.find(".app-banner button").trigger("click");
    expect(wrapper.find(".app-banner").exists()).toBe(false);
  });
});
