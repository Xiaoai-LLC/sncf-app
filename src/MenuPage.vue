<script setup lang="ts">
import { List } from "@element-plus/icons-vue";
import { host } from "#host";

const { user, loading, groups, signIn } = host.useSession();
</script>

<template>
  <div>
    <p v-if="!user && !loading" class="app-hint">
      登录后显示你可以使用的功能。
      <button type="button" class="app-button app-button--primary" @click="signIn()">统一登录</button>
    </p>
    <section v-for="group in groups" :key="group.key" class="app-group">
      <h2>{{ group.label }}</h2>
      <div class="app-grid">
        <template v-for="tile in group.tiles" :key="tile.key">
          <a v-if="tile.external" class="app-tile" :href="tile.href" target="_blank" rel="noopener" data-site>
            <component :is="tile.icon ?? List" aria-hidden="true" /><span>{{ tile.label }}</span>
          </a>
          <RouterLink v-else class="app-tile" :to="tile.href">
            <component :is="tile.icon ?? List" aria-hidden="true" /><span>{{ tile.label }}</span>
          </RouterLink>
        </template>
      </div>
    </section>
  </div>
</template>
