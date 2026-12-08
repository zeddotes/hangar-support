<script setup lang="ts">
import { computed, ref } from "vue"
import { useDisplay, useTheme } from "vuetify"
import Roundel from "./components/Roundel.vue"

const theme = useTheme()
const { mdAndUp } = useDisplay()
const drawer = ref(true)

const items = [
  { title: "Dashboard", to: "/", icon: "mdi-view-dashboard" },
  { title: "Feedback", to: "/feedback", icon: "mdi-format-list-bulleted" },
  { title: "New request", to: "/feedback/new", icon: "mdi-plus" },
]

const dark = computed(() => theme.global.current.value.dark)

function toggleTheme() {
  theme.global.name.value = dark.value ? "light" : "dark"
}

function onNavigate() {
  if (!mdAndUp.value) drawer.value = false
}
</script>

<template>
  <a class="skip-link" href="#main">Skip to content</a>
  <v-app>
    <v-navigation-drawer v-model="drawer" :permanent="mdAndUp" :temporary="!mdAndUp" theme="dark" color="#00132A" width="280">
      <div class="brand-lockup">
        <Roundel :size="44" />
        <div class="brand-text">
          <div class="brand-en">Royal Canadian Air Force</div>
          <div class="brand-fr">Aviation royale canadienne</div>
        </div>
      </div>
      <v-divider color="#003080" thickness="3" />
      <v-list nav class="nav-list">
        <v-list-item
          v-for="item in items"
          :key="item.to"
          :to="item.to"
          :exact="item.to === '/'"
          :prepend-icon="item.icon"
          :title="item.title"
          rounded="lg"
          @click="onNavigate"
        />
      </v-list>
    </v-navigation-drawer>

    <v-app-bar class="rcaf-bar px-2 px-md-4" theme="dark" color="#00132A" flat height="72">
      <v-app-bar-nav-icon v-if="!mdAndUp" aria-label="Open navigation" @click="drawer = !drawer" />
      <Roundel class="ms-2 me-4" :size="36" />
      <div class="brand-text">
        <div class="brand-en">Hangar Dark</div>
        <div class="brand-fr">Support portal</div>
      </div>
      <v-spacer />
      <v-btn
        :icon="dark ? 'mdi-white-balance-sunny' : 'mdi-weather-night'"
        aria-label="Toggle color theme"
        variant="text"
        @click="toggleTheme"
      />
    </v-app-bar>

    <v-main id="main">
      <v-container class="page-shell">
        <router-view />
      </v-container>
    </v-main>
  </v-app>
</template>

<style scoped>
.skip-link {
  position: absolute;
  left: 12px;
  top: -48px;
  z-index: 3000;
  padding: 8px 12px;
  background: #fff;
  color: #00132a;
}

.skip-link:focus {
  top: 12px;
}

.brand-lockup {
  display: flex;
  align-items: center;
  gap: 16px;
  padding: 24px 16px;
}

.brand-text {
  display: flex;
  flex-direction: column;
  gap: 4px;
  min-width: 0;
}

.brand-en,
.brand-fr {
  line-height: 1.35;
}

.brand-en {
  color: #fff;
  font-size: 15px;
  font-weight: 600;
}

.brand-fr {
  color: #d9dbdd;
  font-size: 13px;
}

.nav-list {
  padding: 8px 16px 24px;
}

.nav-list :deep(.v-list-item) {
  margin-block: 8px;
}

.rcaf-bar {
  border-bottom: 3px solid #003080 !important;
}
</style>
