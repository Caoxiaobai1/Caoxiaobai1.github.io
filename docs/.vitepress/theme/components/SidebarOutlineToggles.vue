<script setup lang="ts">
import { computed, nextTick, onMounted, onUnmounted, ref, watch } from 'vue'
import { useRoute } from 'vitepress'
import { useSidebar } from 'vitepress/theme'

const SIDEBAR_KEY = 'vp-sidebar-collapsed'
const ASIDE_KEY = 'vp-aside-collapsed'

const route = useRoute()
const { hasSidebar, hasAside } = useSidebar()

const sidebarCollapsed = ref(false)
const asideCollapsed = ref(false)

const leftOffset = ref<number | null>(null)
const rightOffset = ref<number | null>(null)
const isAnimatingLeft = ref(false)
const isAnimatingRight = ref(false)

const isHome = computed(() => route.path === '/' || route.path === '/index.html')
const showLeftToggle = computed(() => !isHome.value && hasSidebar.value)
const showRightToggle = computed(() => !isHome.value && hasAside.value)

const leftStyle = computed(() => {
  if (sidebarCollapsed.value) {
    return { left: '0px' }
  }
  if (leftOffset.value === null) return undefined
  return { left: `${leftOffset.value}px` }
})

const rightStyle = computed(() => {
  if (asideCollapsed.value) {
    return { right: '0px' }
  }
  if (rightOffset.value === null) return undefined
  return { right: `${rightOffset.value}px` }
})

let resizeObserver: ResizeObserver | null = null
let mutationObserver: MutationObserver | null = null
let rafId: number | null = null
let leftAnimTimer: number | null = null
let rightAnimTimer: number | null = null
let trackingUntil = 0

function applyClasses() {
  if (typeof document === 'undefined') return
  document.documentElement.classList.toggle('sidebar-collapsed', sidebarCollapsed.value)
  document.documentElement.classList.toggle('aside-collapsed', asideCollapsed.value)
}

function measureLeftEdge() {
  if (typeof window === 'undefined' || typeof document === 'undefined') return
  if (sidebarCollapsed.value) {
    leftOffset.value = 0
    return
  }
  const sidebar = document.querySelector<HTMLElement>('.VPSidebar')
  if (!sidebar) {
    leftOffset.value = null
    return
  }
  // Use layout offsetWidth (ignores translateX transform) so expanding snaps to the true border
  const width = sidebar.offsetWidth
  if (width > 0) {
    leftOffset.value = Math.round(sidebar.offsetLeft + width)
  }
}

function measureRightEdge() {
  if (typeof window === 'undefined' || typeof document === 'undefined') return
  if (asideCollapsed.value) {
    rightOffset.value = 0
    return
  }
  const outlineLine =
    document.querySelector<HTMLElement>('.VPDocAsideOutline .content') ||
    document.querySelector<HTMLElement>('.VPDoc .aside-container') ||
    document.querySelector<HTMLElement>('.VPDoc .aside')
  if (!outlineLine) {
    rightOffset.value = null
    return
  }
  const rect = outlineLine.getBoundingClientRect()
  if (rect.width > 0) {
    // Use clientWidth (excludes vertical scrollbar) so position: fixed right: 0 matches the outline divider
    const viewportWidth = document.documentElement.clientWidth || window.innerWidth
    rightOffset.value = Math.max(0, Math.round(viewportWidth - rect.left))
  }
}

function syncPositions() {
  measureLeftEdge()
  measureRightEdge()
}

function scheduleSync() {
  if (typeof window === 'undefined') return
  if (rafId !== null) return
  rafId = window.requestAnimationFrame(() => {
    rafId = null
    syncPositions()
    if (performance.now() < trackingUntil) {
      scheduleSync()
    }
  })
}

function trackDuringTransition(durationMs = 360) {
  if (typeof performance === 'undefined') return
  trackingUntil = Math.max(trackingUntil, performance.now() + durationMs)
  scheduleSync()
}

function observeLayoutNodes() {
  if (typeof ResizeObserver === 'undefined' || typeof document === 'undefined') return
  resizeObserver?.disconnect()
  const targets = [
    document.documentElement,
    document.body,
    document.querySelector('.VPSidebar'),
    document.querySelector('.VPContent'),
    document.querySelector('.VPDoc'),
    document.querySelector('.VPDoc .container'),
    document.querySelector('.VPDoc .aside'),
  ]
  for (const el of targets) {
    if (el) resizeObserver?.observe(el)
  }
}

function toggleSidebar() {
  isAnimatingLeft.value = true
  if (typeof window !== 'undefined') {
    if (leftAnimTimer !== null) window.clearTimeout(leftAnimTimer)
    leftAnimTimer = window.setTimeout(() => {
      isAnimatingLeft.value = false
      leftAnimTimer = null
    }, 340)
  }
  sidebarCollapsed.value = !sidebarCollapsed.value
  if (typeof window !== 'undefined') {
    window.localStorage.setItem(SIDEBAR_KEY, String(sidebarCollapsed.value))
  }
  applyClasses()
  nextTick(() => {
    syncPositions()
    trackDuringTransition(360)
  })
}

function toggleAside() {
  isAnimatingRight.value = true
  if (typeof window !== 'undefined') {
    if (rightAnimTimer !== null) window.clearTimeout(rightAnimTimer)
    rightAnimTimer = window.setTimeout(() => {
      isAnimatingRight.value = false
      rightAnimTimer = null
    }, 340)
  }
  asideCollapsed.value = !asideCollapsed.value
  if (typeof window !== 'undefined') {
    window.localStorage.setItem(ASIDE_KEY, String(asideCollapsed.value))
  }
  applyClasses()
  nextTick(() => {
    syncPositions()
    trackDuringTransition(360)
  })
}

watch(
  () => [route.path, hasSidebar.value, hasAside.value],
  () => {
    nextTick(() => {
      observeLayoutNodes()
      syncPositions()
      trackDuringTransition(240)
    })
  },
)

onMounted(() => {
  sidebarCollapsed.value = window.localStorage.getItem(SIDEBAR_KEY) === 'true'
  asideCollapsed.value = window.localStorage.getItem(ASIDE_KEY) === 'true'
  applyClasses()

  if (typeof ResizeObserver !== 'undefined') {
    resizeObserver = new ResizeObserver(() => scheduleSync())
  }
  if (typeof MutationObserver !== 'undefined') {
    mutationObserver = new MutationObserver(() => {
      nextTick(() => {
        observeLayoutNodes()
        trackDuringTransition(320)
      })
    })
    mutationObserver.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['class', 'style'],
    })
    mutationObserver.observe(document.body, {
      attributes: true,
      attributeFilter: ['class', 'style'],
    })
  }

  window.addEventListener('resize', scheduleSync, { passive: true })
  nextTick(() => {
    observeLayoutNodes()
    syncPositions()
    // Re-sync once plugins (e.g. Nolebase layout switch) finish applying body classes/styles
    trackDuringTransition(400)
  })
})

onUnmounted(() => {
  if (typeof window !== 'undefined') {
    window.removeEventListener('resize', scheduleSync)
    if (rafId !== null) {
      window.cancelAnimationFrame(rafId)
      rafId = null
    }
    if (leftAnimTimer !== null) {
      window.clearTimeout(leftAnimTimer)
      leftAnimTimer = null
    }
    if (rightAnimTimer !== null) {
      window.clearTimeout(rightAnimTimer)
      rightAnimTimer = null
    }
  }
  resizeObserver?.disconnect()
  resizeObserver = null
  mutationObserver?.disconnect()
  mutationObserver = null
})
</script>

<template>
  <button
    v-if="showLeftToggle"
    type="button"
    class="vp-panel-toggle vp-panel-toggle-left"
    :class="{
      'is-collapsed': sidebarCollapsed,
      'is-positioned': sidebarCollapsed || leftOffset !== null,
      'is-animating': isAnimatingLeft,
    }"
    :style="leftStyle"
    :title="sidebarCollapsed ? '展开左侧目录' : '收起左侧目录'"
    :aria-label="sidebarCollapsed ? '展开左侧目录' : '收起左侧目录'"
    :aria-expanded="!sidebarCollapsed"
    @click="toggleSidebar"
  >
    <svg
      viewBox="0 0 16 16"
      width="14"
      height="14"
      fill="none"
      stroke="currentColor"
      stroke-width="2"
      stroke-linecap="round"
      stroke-linejoin="round"
      aria-hidden="true"
    >
      <path v-if="!sidebarCollapsed" d="M10 3.5L5.5 8L10 12.5" />
      <path v-else d="M6 3.5L10.5 8L6 12.5" />
    </svg>
  </button>

  <button
    v-if="showRightToggle"
    type="button"
    class="vp-panel-toggle vp-panel-toggle-right"
    :class="{
      'is-collapsed': asideCollapsed,
      'is-positioned': asideCollapsed || rightOffset !== null,
      'is-animating': isAnimatingRight,
    }"
    :style="rightStyle"
    :title="asideCollapsed ? '展开右侧本页目录' : '收起右侧本页目录'"
    :aria-label="asideCollapsed ? '展开右侧本页目录' : '收起右侧本页目录'"
    :aria-expanded="!asideCollapsed"
    @click="toggleAside"
  >
    <svg
      viewBox="0 0 16 16"
      width="14"
      height="14"
      fill="none"
      stroke="currentColor"
      stroke-width="2"
      stroke-linecap="round"
      stroke-linejoin="round"
      aria-hidden="true"
    >
      <path v-if="!asideCollapsed" d="M6 3.5L10.5 8L6 12.5" />
      <path v-else d="M10 3.5L5.5 8L10 12.5" />
    </svg>
  </button>
</template>
