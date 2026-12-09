import type { Theme } from 'vitepress'
import DefaultTheme from 'vitepress/theme'
import Layout from './Layout.vue'
import HomePortal from './components/HomePortal.vue'
import './custom.css'

export default {
  extends: DefaultTheme,
  Layout,
  enhanceApp({ app }) {
    app.component('HomePortal', HomePortal)
    if (typeof window !== 'undefined' && typeof document !== 'undefined') {
      const isPure = window.localStorage.getItem('vp-pure-mode') === 'true'
      document.documentElement.classList.toggle('pure-mode', isPure)
    }
  },
} satisfies Theme
