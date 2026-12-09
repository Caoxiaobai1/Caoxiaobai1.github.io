<script setup lang="ts">
import { onMounted, ref } from 'vue'

const STORAGE_KEY = 'vp-pure-mode'
const isPure = ref(false)

function applyPureMode(enabled: boolean) {
  if (typeof document === 'undefined') return
  document.documentElement.classList.toggle('pure-mode', enabled)
}

function togglePureMode() {
  isPure.value = !isPure.value
  applyPureMode(isPure.value)
  if (typeof localStorage !== 'undefined') {
    localStorage.setItem(STORAGE_KEY, String(isPure.value))
  }
}

onMounted(() => {
  const saved = typeof localStorage !== 'undefined' && localStorage.getItem(STORAGE_KEY) === 'true'
  isPure.value = saved
  applyPureMode(saved)
})
</script>

<template>
  <button
    type="button"
    class="pure-mode-btn"
    :class="{ active: isPure }"
    :aria-pressed="isPure"
    :title="isPure ? '恢复逢魔时刻二次元主题' : '开启纯净模式（隐藏横幅、头像与暖色装饰）'"
    @click="togglePureMode"
  >
    <span class="pure-dot" aria-hidden="true" />
    <span>纯净模式</span>
  </button>
</template>

<style scoped>
.pure-mode-btn {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  height: 28px;
  margin-left: 12px;
  padding: 0 10px;
  border-radius: 8px;
  border: 1px solid var(--vp-c-divider);
  background: var(--vp-c-bg-soft);
  color: var(--vp-c-text-2);
  font-size: 12px;
  font-weight: 600;
  cursor: pointer;
  white-space: nowrap;
  transition: all 0.2s ease;
}

.pure-mode-btn:hover {
  border-color: var(--vp-c-brand-1);
  color: var(--vp-c-brand-1);
}

.pure-mode-btn.active {
  border-color: var(--vp-c-brand-1);
  background: var(--vp-c-brand-soft);
  color: var(--vp-c-brand-1);
}

.pure-dot {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: var(--vp-c-text-2);
  transition: background-color 0.2s ease;
}

.pure-mode-btn.active .pure-dot {
  background: var(--vp-c-brand-1);
}

:global(html:not(.pure-mode) .Layout.home-at-top) .pure-mode-btn {
  background: rgba(26, 24, 34, 0.48);
  border-color: rgba(242, 158, 99, 0.28);
  color: #f1ece9;
}
</style>
