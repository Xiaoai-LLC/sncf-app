<script setup lang="ts">
import { host } from "#host";
import { install, installed, installPrompt } from "./install.ts";

const { user, loading, links, signingOut, signIn, signOut } = host.useSession();
const base = import.meta.env.BASE_URL;
</script>

<template>
  <div>
    <section v-if="user" class="app-profile">
      <img v-if="user.portrait" :src="user.portrait" alt="" width="56" height="56" />
      <div>
        <strong>{{ user.name }}</strong>
        <small>{{ user.detail }}</small>
      </div>
    </section>
    <p v-else-if="!loading" class="app-hint">
      还没有登录。
      <button type="button" class="app-button app-button--primary" @click="signIn(base)">统一登录</button>
    </p>

    <div class="app-rows">
      <a v-for="link in links" :key="link.href" :href="link.href" target="_blank" rel="noopener" data-site>{{
        link.label
      }}</a>
      <button v-if="installPrompt && !installed" type="button" @click="install">安装到桌面</button>
      <details v-else-if="!installed">
        <summary>安装到手机或电脑</summary>
        <p>iPhone / iPad：用 Safari 打开本页，点“分享”，选“添加到主屏幕”。</p>
        <p>安卓：在浏览器菜单中选“安装应用”或“添加到主屏幕”。</p>
        <p>电脑：用 Edge 或 Chrome 打开本页，点地址栏右侧的安装图标。</p>
      </details>
      <button v-if="user" type="button" :disabled="signingOut" @click="signOut">退出登录</button>
    </div>
  </div>
</template>
