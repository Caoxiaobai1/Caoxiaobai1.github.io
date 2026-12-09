---
title: VitePress 静态站点架构实践
date: 2026-05-10
tags: VitePress
---

# VitePress 静态站点架构实践

## 一、多板块强隔离路由设计

VitePress 的 `themeConfig.sidebar` 支持按路径前缀配置对象映射，确保不同知识域互不串台：

```ts
export default {
  themeConfig: {
    sidebar: {
      '/japanese/': generateSidebar('japanese'),
      '/english/': generateSidebar('english'),
      '/finance/': generateSidebar('finance'),
      '/civil-service/': generateSidebar('civil-service'),
      '/tech/': generateSidebar('tech'),
      '/personal/': generateSidebar('personal'),
    },
  },
}
```

## 二、自定义 Layout 与 CSS Token 覆盖

- 通过 `DefaultTheme.Layout` 的 `#nav-bar-content-after` 等插槽挂载无侵入式工具按钮（如「纯净模式」）。
- 遵循 SSR 安全原则：在 `onMounted` 中读写 `localStorage` 与操作 `document.documentElement.classList`。
