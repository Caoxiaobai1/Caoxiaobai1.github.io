import type { Theme } from 'vitepress'
import DefaultTheme from 'vitepress/theme'
import {
  LayoutMode,
  NolebaseEnhancedReadabilitiesPlugin,
  SpotlightStyle,
} from '@nolebase/vitepress-plugin-enhanced-readabilities/client'
import { defaultZhCNLocale } from '@nolebase/vitepress-plugin-enhanced-readabilities/locales'
import Layout from './Layout.vue'
import HomePortal from './components/HomePortal.vue'
import EncryptedDoc from './components/EncryptedDoc.vue'

import '@nolebase/vitepress-plugin-enhanced-readabilities/client/style.css'
import './custom.css'

export default {
  extends: DefaultTheme,
  Layout,
  enhanceApp({ app }) {
    app.component('HomePortal', HomePortal)
    app.component('EncryptedDoc', EncryptedDoc)
    app.use(NolebaseEnhancedReadabilitiesPlugin, {
      locales: {
        'zh-CN': defaultZhCNLocale,
      },
      layoutSwitch: {
        defaultMode: LayoutMode.Original,
        contentLayoutMaxWidth: {
          defaultMaxWidth: 85,
        },
        pageLayoutMaxWidth: {
          defaultMaxWidth: 95,
        },
      },
      spotlight: {
        defaultToggle: false,
        defaultStyle: SpotlightStyle.Aside,
        hoverBlockColor: 'rgba(242, 158, 99, 0.14)',
      },
    })
    if (typeof window !== 'undefined' && typeof document !== 'undefined') {
      const isPure = window.localStorage.getItem('vp-pure-mode') === 'true'
      document.documentElement.classList.toggle('pure-mode', isPure)
      const isSidebarCollapsed = window.localStorage.getItem('vp-sidebar-collapsed') === 'true'
      document.documentElement.classList.toggle('sidebar-collapsed', isSidebarCollapsed)
      const isAsideCollapsed = window.localStorage.getItem('vp-aside-collapsed') === 'true'
      document.documentElement.classList.toggle('aside-collapsed', isAsideCollapsed)
    }
  },
} satisfies Theme
