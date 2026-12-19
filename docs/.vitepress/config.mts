import { defineConfig } from 'vitepress'
import { generateAllSidebars, getPortalStats } from './sidebar.mts'

const portalStats = getPortalStats()

export default defineConfig({
  lang: 'zh-CN',
  appearance: 'dark',
  title: 'DON\'T SAY "LAZY"',
  description: '逢魔时刻 · 个人体系化知识库与阅读空间',
  cleanUrls: true,
  ignoreDeadLinks: true,

  head: [
    ['link', { rel: 'icon', type: 'image/jpeg', href: '/images/avatar.jpg' }],
    ['link', { rel: 'preconnect', href: 'https://fonts.googleapis.com' }],
    ['link', { rel: 'preconnect', href: 'https://fonts.gstatic.com', crossorigin: '' }],
    [
      'link',
      {
        rel: 'stylesheet',
        href: 'https://fonts.googleapis.com/css2?family=Noto+Sans+JP:wght@400;500;700&family=Noto+Sans+SC:wght@400;500;700&display=swap',
      },
    ],
  ],

  vite: {
    define: {
      __PORTAL_STATS__: JSON.stringify(portalStats),
    },
    optimizeDeps: {
      exclude: [
        '@nolebase/vitepress-plugin-enhanced-readabilities/client',
        'vitepress',
        '@nolebase/ui',
      ],
    },
    ssr: {
      noExternal: [
        '@nolebase/vitepress-plugin-enhanced-readabilities',
        '@nolebase/ui',
      ],
    },
  },

  markdown: {
    math: true,
    attrs: { disable: true },
    config(md) {
      const defaultCodeInline = md.renderer.rules.code_inline
      md.renderer.rules.code_inline = (tokens, idx, options, env, self) => {
        const token = tokens[idx]
        const rel = typeof env?.relativePath === 'string' ? env.relativePath : ''
        if (rel.startsWith('japanese/') && /[\u3040-\u30FF\u4E00-\u9FFF]/.test(token.content)) {
          token.attrJoin('class', 'ja-inline')
          token.attrSet('lang', 'ja')
        }
        return defaultCodeInline
          ? defaultCodeInline(tokens, idx, options, env, self)
          : self.renderToken(tokens, idx, options)
      }
    },
  },

  themeConfig: {
    siteTitle: 'DON\'T SAY "LAZY"',
    logo: '/images/avatar.jpg',

    nav: [
      { text: '日语', link: '/japanese/', activeMatch: '^/japanese/' },
      { text: '英语', link: '/english/', activeMatch: '^/english/' },
      { text: '金融', link: '/finance/', activeMatch: '^/finance/' },
      { text: '公考', link: '/civil-service/', activeMatch: '^/civil-service/' },
      { text: '编程技术', link: '/tech/', activeMatch: '^/tech/' },
      { text: '健身', link: '/fitness/', activeMatch: '^/fitness/' },
      { text: '个人文档', link: '/personal/', activeMatch: '^/personal/' },
    ],

    sidebar: generateAllSidebars(),

    outline: {
      level: [2, 3],
      label: '本页目录',
    },

    docFooter: {
      prev: '上一篇',
      next: '下一篇',
    },

    lastUpdated: {
      text: '最后更新',
    },

    returnToTopLabel: '回到顶部',
    sidebarMenuLabel: '目录菜单',
    darkModeSwitchLabel: '主题外观',
    lightModeSwitchTitle: '切换到晨雾暖白模式',
    darkModeSwitchTitle: '切换到逢魔时刻暗黑模式',

    search: {
      provider: 'local',
      options: {
        translations: {
          button: {
            buttonText: '搜索笔记',
            buttonAriaLabel: '搜索全站知识库（快捷键 Ctrl + K）',
          },
          modal: {
            noResultsText: '未找到相关笔记或词条，请尝试更换关键词',
            resetButtonTitle: '清空搜索条件',
            displayDetails: '显示匹配片段详情',
            footer: {
              selectText: '打开',
              navigateText: '切换结果',
              closeText: '关闭（Esc）',
            },
          },
        },
      },
    },
  },
})
