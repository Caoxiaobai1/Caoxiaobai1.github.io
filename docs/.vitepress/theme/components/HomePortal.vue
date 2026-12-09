<script setup lang="ts">
import { ref } from 'vue'
import { useRouter } from 'vitepress'
import type { PortalStats } from '../sidebar.mts'

declare const __PORTAL_STATS__: PortalStats | undefined

const stats: PortalStats =
  typeof __PORTAL_STATS__ !== 'undefined'
    ? __PORTAL_STATS__
    : {
        totalDocs: 0,
        categoryCount: 6,
        categories: [],
        recentLinks: [],
      }

const categoryDescriptions: Record<string, string> = {
  japanese: '《新标日》第三版 N5 自学总纲、声调模型与逐课语法拆解。',
  english: '长难句主干剥洋葱拆解、高频拉丁词根网络与外刊精读笔记。',
  finance: '宏观流动性传导框架、三表勾稽排雷与跨资产定价基础。',
  'civil-service': '言语理解片段阅读、逻辑论证与削弱加强高频题型精讲。',
  tech: 'VitePress 多域架构工程实践、TypeScript 类型系统与工具链。',
  personal: '行楷练字打卡记录、年度书单追踪与季度生活复盘模板。',
}

const recentExpanded = ref(true)
const router = useRouter()

function handleCardClick(e: MouseEvent, link: string) {
  const target = e.target as HTMLElement | null
  if (target?.closest('a')) return
  router.go(link)
}
</script>

<template>
  <div class="home-portal">
    <!-- 1. 全屏铺满的二次元背景层（仅首页生效，纯净模式下自动隐藏） -->
    <div class="home-bg-layer" aria-hidden="true">
      <img
        src="/images/banner.jpg"
        alt="DON'T SAY LAZY 全屏背景壁纸"
        class="home-banner-img"
      />
      <div class="home-banner-mask" />
    </div>

    <!-- 顶部留白与标题区：完整呈现背景画面 -->
    <section class="home-banner">
      <div class="home-banner-inner">
        <div class="home-banner-copy">
          <h1 class="home-banner-title">DON'T SAY "LAZY"</h1>
          <p class="home-banner-subtitle">
            逢魔时刻的静默书房 · 在暮色与微光里构建长期可复用的知识体系
          </p>
        </div>
      </div>
    </section>

    <!-- 2. Fuwari 同款“压边双栏”主容器 -->
    <main class="home-main-grid">
      <!-- 左栏：个人二次元名片卡（Sticky 吸顶） -->
      <aside class="profile-column">
        <div class="profile-card">
          <div class="profile-avatar-wrap">
            <img
              src="/images/avatar.jpg"
              alt="小白个人头像"
              class="profile-avatar"
            />
          </div>

          <div class="profile-identity">
            <h2 class="profile-name">小白</h2>
            <p class="profile-bio">
              工位静默学习者 / 长期主义笔记归档中
            </p>
          </div>

          <div class="profile-stats">
            <div class="stat-item">
              <span class="stat-num">{{ stats.totalDocs }}</span>
              <span class="stat-label">收录文档</span>
            </div>
            <div class="stat-divider" />
            <div class="stat-item">
              <span class="stat-num">{{ stats.categoryCount }}</span>
              <span class="stat-label">知识分区</span>
            </div>
          </div>

          <div class="profile-recent">
            <button
              type="button"
              class="recent-toggle"
              :aria-expanded="recentExpanded"
              @click="recentExpanded = !recentExpanded"
            >
              <span>最近更新 / 快捷入口</span>
              <span class="recent-arrow" :class="{ open: recentExpanded }">▾</span>
            </button>

            <div v-show="recentExpanded" class="recent-list">
              <a
                v-for="item in stats.recentLinks"
                :key="item.link"
                :href="item.link"
                class="recent-link"
              >
                <span class="recent-cat">{{ item.category }}</span>
                <span class="recent-text">{{ item.text }}</span>
              </a>
            </div>
          </div>
        </div>
      </aside>

      <!-- 右栏：六大知识库书架（2 列 × 3 行卡片网格） -->
      <section class="bookshelf-column" aria-label="六大知识库书架">
        <div class="bookshelf-grid">
          <article
            v-for="cat in stats.categories"
            :key="cat.key"
            class="category-card"
            tabindex="0"
            @click="handleCardClick($event, cat.link)"
            @keydown.enter.self="router.go(cat.link)"
          >
            <div class="card-head">
              <a :href="cat.link" class="card-title-group">
                <span class="card-icon" aria-hidden="true">
                  <!-- 日语：折纸书卷/语言气泡线性图标 -->
                  <svg v-if="cat.key === 'japanese'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
                    <path d="M5 4h14a1 1 0 0 1 1 1v11a1 1 0 0 1-1 1H9l-4 4V5a1 1 0 0 1 1-1z" />
                    <path d="M9 9h6" />
                    <path d="M12 7v7" />
                    <path d="M9.5 13.5c1.5 0 3.5-1 4.5-2.5" />
                  </svg>
                  <!-- 英语：地球经纬与词典线性图标 -->
                  <svg v-else-if="cat.key === 'english'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
                    <circle cx="12" cy="12" r="9" />
                    <path d="M3.6 9h16.8" />
                    <path d="M3.6 15h16.8" />
                    <path d="M12 3a13 13 0 0 1 0 18" />
                    <path d="M12 3a13 13 0 0 0 0 18" />
                  </svg>
                  <!-- 金融：K线趋势与资产锚线性图标 -->
                  <svg v-else-if="cat.key === 'finance'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
                    <path d="M3 3v18h18" />
                    <path d="m7 15 4-4 3 3 5-6" />
                    <path d="M16 8h3v3" />
                  </svg>
                  <!-- 公考：罗盘/逻辑天平线性图标 -->
                  <svg v-else-if="cat.key === 'civil-service'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
                    <path d="M12 3v18" />
                    <path d="M5 7h14" />
                    <path d="m5 7-2 6h4l-2-6Z" />
                    <path d="m19 7-2 6h4l-2-6Z" />
                    <path d="M8 21h8" />
                  </svg>
                  <!-- 编程技术：终端代码括号线性图标 -->
                  <svg v-else-if="cat.key === 'tech'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
                    <rect x="3" y="4" width="18" height="16" rx="3" />
                    <path d="m9 9-3 3 3 3" />
                    <path d="m15 9 3 3-3 3" />
                    <path d="m13 8-2 8" />
                  </svg>
                  <!-- 个人文档：钢笔与手账线性图标 -->
                  <svg v-else viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
                    <path d="M4 19.5v-15A2.5 2.5 0 0 1 6.5 2H20v20H6.5a2.5 2.5 0 0 1 0-5H20" />
                    <path d="M9 7h6" />
                    <path d="M9 11h4" />
                  </svg>
                </span>
                <h3 class="card-title">{{ cat.title }}</h3>
              </a>
              <span class="card-badge">{{ cat.docCount }} 篇</span>
            </div>

            <p class="card-desc">
              {{ categoryDescriptions[cat.key] || '' }}
            </p>

            <div class="card-tags">
              <a
                v-for="tag in cat.quickLinks"
                :key="tag.link"
                :href="tag.link"
                class="card-tag"
              >
                {{ tag.text }}
              </a>
            </div>
          </article>
        </div>
      </section>
    </main>
  </div>
</template>

<style scoped>
.home-portal {
  position: relative;
  min-height: 100vh;
  background: transparent;
}

/* 1. 全屏铺满背景壁纸 */
.home-bg-layer {
  position: fixed;
  inset: 0;
  z-index: 0;
  overflow: hidden;
  pointer-events: none;
}

.home-banner-img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  object-position: center center;
  display: block;
}

.home-banner-mask {
  position: absolute;
  inset: 0;
  background: linear-gradient(
    to bottom,
    rgba(20, 18, 27, 0.16) 0%,
    rgba(20, 18, 27, 0.1) 45%,
    rgba(26, 24, 34, 0.62) 100%
  );
  pointer-events: none;
}

:global(html:not(.dark)) .home-banner-mask {
  background: linear-gradient(
    to bottom,
    rgba(251, 247, 244, 0.12) 0%,
    rgba(251, 247, 244, 0.08) 45%,
    rgba(251, 247, 244, 0.62) 100%
  );
}

.home-banner {
  position: relative;
  z-index: 1;
  width: 100%;
  height: 58vh;
  min-height: 400px;
  max-height: 620px;
}

.home-banner-inner {
  position: relative;
  height: 100%;
  max-width: 1180px;
  margin: 0 auto;
  padding: 0 24px 72px;
  display: flex;
  align-items: flex-end;
  pointer-events: none;
}

.home-banner-copy {
  max-width: 660px;
}

.home-banner-title {
  margin: 0;
  font-size: clamp(28px, 4vw, 40px);
  font-weight: 700;
  letter-spacing: 0.04em;
  color: #fffaf6;
  text-shadow: 0 4px 18px rgba(14, 12, 20, 0.72);
  line-height: 1.2;
}

.home-banner-subtitle {
  margin: 10px 0 0;
  font-size: 15px;
  color: #f6ddd0;
  text-shadow: 0 2px 12px rgba(14, 12, 20, 0.8);
  line-height: 1.6;
}

/* 2. Fuwari 同款“压边双栏”主容器 */
.home-main-grid {
  position: relative;
  z-index: 2;
  max-width: 1180px;
  margin: -64px auto 64px;
  padding: 0 24px;
  display: grid;
  grid-template-columns: 280px 1fr;
  gap: 24px;
  align-items: start;
}

/* 左栏：个人二次元名片卡（Sticky 吸顶） */
.profile-column {
  position: sticky;
  top: calc(var(--vp-nav-height) + 20px);
}

.profile-card {
  background: rgba(35, 32, 46, 0.84);
  backdrop-filter: blur(14px);
  -webkit-backdrop-filter: blur(14px);
  border: 1px solid var(--vp-c-divider);
  border-radius: 16px;
  padding: 24px 20px 20px;
  box-shadow: var(--anime-card-shadow);
}

:global(html:not(.dark)) .profile-card {
  background: rgba(251, 247, 244, 0.86);
}

.profile-avatar-wrap {
  width: 112px;
  height: 112px;
  margin: 0 auto 16px;
  border-radius: 50%;
  border: 2.5px solid var(--vp-c-brand-1);
  box-shadow: 0 0 22px rgba(242, 158, 99, 0.28);
  overflow: hidden;
  transition: transform 0.28s ease, box-shadow 0.28s ease;
}

.profile-avatar-wrap:hover {
  transform: scale(1.05);
  box-shadow: 0 0 28px rgba(242, 158, 99, 0.45);
}

.profile-avatar {
  width: 100%;
  height: 100%;
  object-fit: cover;
  display: block;
}

.profile-identity {
  text-align: center;
}

.profile-name {
  margin: 0;
  font-size: 19px;
  font-weight: 700;
  color: var(--vp-c-text-1);
}

.profile-bio {
  margin: 6px 0 0;
  font-size: 13px;
  line-height: 1.6;
  color: var(--vp-c-text-2);
}

.profile-stats {
  margin: 18px 0;
  padding: 12px 10px;
  border-radius: 12px;
  background: var(--vp-c-bg-mute);
  display: flex;
  align-items: center;
  justify-content: space-around;
}

.stat-item {
  display: flex;
  flex-direction: column;
  align-items: center;
}

.stat-num {
  font-size: 20px;
  font-weight: 700;
  color: var(--vp-c-brand-1);
  line-height: 1.2;
}

.stat-label {
  margin-top: 2px;
  font-size: 12px;
  color: var(--vp-c-text-2);
}

.stat-divider {
  width: 1px;
  height: 28px;
  background: var(--vp-c-divider);
}

/* 可折叠最近更新 / 快捷入口 */
.profile-recent {
  border-top: 1px solid var(--vp-c-divider);
  padding-top: 14px;
}

.recent-toggle {
  width: 100%;
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 6px 8px;
  border-radius: 8px;
  background: transparent;
  border: none;
  color: var(--vp-c-text-1);
  font-size: 13px;
  font-weight: 600;
  cursor: pointer;
  transition: background-color 0.2s ease;
}

.recent-toggle:hover {
  background: var(--vp-c-brand-soft);
}

.recent-arrow {
  font-size: 12px;
  color: var(--vp-c-brand-1);
  transition: transform 0.2s ease;
}

.recent-arrow.open {
  transform: rotate(180deg);
}

.recent-list {
  margin-top: 8px;
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.recent-link {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 7px 9px;
  border-radius: 8px;
  text-decoration: none;
  color: var(--vp-c-text-2);
  font-size: 12.5px;
  transition: background-color 0.2s ease, color 0.2s ease;
}

.recent-link:hover {
  background: var(--vp-c-brand-soft);
  color: var(--vp-c-text-1);
}

.recent-cat {
  flex-shrink: 0;
  font-size: 11px;
  font-weight: 600;
  padding: 1px 6px;
  border-radius: 6px;
  background: var(--vp-c-brand-soft);
  color: var(--vp-c-brand-1);
}

.recent-text {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

/* 右栏：六大知识库书架（2 列 × 3 行） */
.bookshelf-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 18px;
}

.category-card {
  background: rgba(35, 32, 46, 0.84);
  backdrop-filter: blur(14px);
  -webkit-backdrop-filter: blur(14px);
  border: 1px solid var(--vp-c-divider);
  border-radius: 16px;
  padding: 22px 22px 20px;
  box-shadow: var(--anime-card-shadow);
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  min-height: 176px;
  cursor: pointer;
  transition: transform 0.24s ease, border-color 0.24s ease, box-shadow 0.24s ease;
}

:global(html:not(.dark)) .category-card {
  background: rgba(251, 247, 244, 0.86);
}

.category-card:hover {
  transform: translateY(-4px);
  border-color: var(--vp-c-brand-1);
  box-shadow: var(--anime-card-hover-shadow);
}

.category-card:hover .card-title {
  color: var(--vp-c-brand-1);
}

.card-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
}

.card-title-group {
  display: inline-flex;
  align-items: center;
  gap: 12px;
  text-decoration: none;
  color: var(--vp-c-text-1);
}

.card-title-group:hover .card-title {
  color: var(--vp-c-brand-1);
}

.card-icon {
  width: 38px;
  height: 38px;
  border-radius: 10px;
  background: var(--vp-c-brand-soft);
  color: var(--vp-c-brand-1);
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}

.card-icon svg {
  width: 20px;
  height: 20px;
}

.card-title {
  margin: 0;
  font-size: 19px;
  font-weight: 700;
  letter-spacing: 0.02em;
  transition: color 0.2s ease;
}

.card-badge {
  font-size: 12px;
  font-weight: 600;
  padding: 3px 9px;
  border-radius: 8px;
  background: var(--vp-c-bg-mute);
  color: var(--vp-c-text-2);
  white-space: nowrap;
}

.card-desc {
  margin: 12px 0 16px;
  font-size: 13.5px;
  line-height: 1.65;
  color: var(--vp-c-text-2);
}

.card-tags {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.card-tag {
  font-size: 12px;
  font-weight: 500;
  padding: 4px 10px;
  border-radius: 8px;
  background: var(--vp-c-bg-mute);
  border: 1px solid transparent;
  color: var(--vp-c-text-1);
  text-decoration: none;
  transition: all 0.2s ease;
}

.card-tag:hover {
  border-color: var(--vp-c-brand-1);
  background: var(--vp-c-brand-soft);
  color: var(--vp-c-brand-1);
}

/* 响应式适配：平板/移动端 */
@media (max-width: 900px) {
  .home-main-grid {
    margin: -44px auto 48px;
    grid-template-columns: 1fr;
    gap: 20px;
  }

  .profile-column {
    position: static;
  }
}

@media (max-width: 640px) {
  .home-banner-inner {
    padding: 0 20px 64px;
  }

  .bookshelf-grid {
    grid-template-columns: 1fr;
  }
}
</style>
