---
title: TypeScript 类型系统与工程规范
date: 2026-05-14
tags: TypeScript
---

# TypeScript 类型系统与工程规范

## 一、常用内置工具类型速查

| 工具类型 | 作用说明 | 典型场景 |
| :--- | :--- | :--- |
| `Partial<T>` | 将 `T` 的所有属性变为可选 | 表单草稿状态、局部更新入参 |
| `Pick<T, K>` | 从 `T` 中挑选指定键集合 | 列表卡片裁剪 DTO |
| `Omit<T, K>` | 从 `T` 中排除指定键 | 创建接口排除自增 `id` |
| `Record<K, V>` | 构造键值对映射类型 | 字典表、分类统计映射 |

## 二、可辨识联合类型（Discriminated Unions）

```ts
type LoadState<T> =
  | { status: 'loading' }
  | { status: 'success'; data: T }
  | { status: 'error'; message: string }
```

配合 `switch (state.status)` 可获得编译器级别的穷尽检查与自动类型收窄。
