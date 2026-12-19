<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref } from 'vue'
import { useRoute } from 'vitepress'
import DefaultTheme from 'vitepress/theme'
import {
  NolebaseEnhancedReadabilitiesMenu,
  NolebaseEnhancedReadabilitiesScreenMenu,
} from '@nolebase/vitepress-plugin-enhanced-readabilities/client'
import PureModeToggle from './components/PureModeToggle.vue'
import SidebarOutlineToggles from './components/SidebarOutlineToggles.vue'

const { Layout } = DefaultTheme
const route = useRoute()

const scrollY = ref(0)

const isHome = computed(() => route.path === '/' || route.path === '/index.html')
const isJapaneseDoc = computed(() => route.path.startsWith('/japanese/'))
const homeAtTop = computed(() => isHome.value && scrollY.value < 28)

function onScroll() {
  scrollY.value = window.scrollY || 0
}

onMounted(() => {
  onScroll()
  window.addEventListener('scroll', onScroll, { passive: true })
})

onUnmounted(() => {
  if (typeof window !== 'undefined') {
    window.removeEventListener('scroll', onScroll)
  }
})
</script>

<template>
  <Layout
    :class="{
      'is-home': isHome,
      'home-at-top': homeAtTop,
      'is-japanese-doc': isJapaneseDoc,
    }"
  >
    <template #nav-bar-content-after>
      <NolebaseEnhancedReadabilitiesMenu />
      <PureModeToggle />
    </template>

    <template #nav-screen-content-after>
      <NolebaseEnhancedReadabilitiesScreenMenu />
    </template>

    <template #layout-bottom>
      <SidebarOutlineToggles />
    </template>
  </Layout>
</template>
