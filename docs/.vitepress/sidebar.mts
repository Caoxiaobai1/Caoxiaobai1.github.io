import fs from 'node:fs'
import path from 'node:path'
import type { DefaultTheme } from 'vitepress'

const DOCS_ROOT = path.resolve(import.meta.dirname, '..')

export interface CategorySummary {
  key: string
  title: string
  link: string
  docCount: number
  quickLinks: { text: string; link: string }[]
}

export interface PortalStats {
  totalDocs: number
  categoryCount: number
  categories: CategorySummary[]
  recentLinks: { text: string; category: string; link: string }[]
}

interface FrontmatterMeta {
  title?: string
  date?: string
  tags?: string[]
}

function parseFrontmatter(content: string): FrontmatterMeta {
  const match = content.match(/^---\r?\n([\s\S]*?)\r?\n---/)
  if (!match) return {}
  const meta: FrontmatterMeta = {}
  for (const line of match[1].split(/\r?\n/)) {
    const kv = line.match(/^([a-zA-Z0-9_-]+)\s*:\s*(.*)$/)
    if (!kv) continue
    const [, key, rawVal] = kv
    const val = rawVal.trim().replace(/^['"]|['"]$/g, '')
    if (key === 'title' && val) meta.title = val
    if (key === 'date' && val) meta.date = val
    if (key === 'tags' && val) {
      meta.tags = val
        .replace(/^\[|\]$/g, '')
        .split(/[,，]/)
        .map((s) => s.trim())
        .filter(Boolean)
    }
  }
  return meta
}

/**
 * 判断 Markdown 除去 Frontmatter 后是否有实质正文（过滤空占位文件）
 */
function hasMarkdownBody(content: string): boolean {
  const body = content.replace(/^---\r?\n[\s\S]*?\r?\n---/, '').trim()
  return body.length > 0
}

function normalizeSortKey(name: string): string {
  const cnMap: Record<string, string> = {
    一: '01',
    二: '02',
    三: '03',
    四: '04',
    五: '05',
    六: '06',
    七: '07',
    八: '08',
    九: '09',
    十: '10',
  }
  return name.replace(/[一二三四五六七八九十]/g, (ch) => cnMap[ch] ?? ch)
}

/**
 * 清洗文件名与目录名中冗余的前缀数字和下划线，输出干净中文层级标题
 */
export function cleanDisplayTitle(rawName: string): string {
  const base = rawName.replace(/\.md$/i, '')
  if (/^\d+_README_/i.test(base)) {
    return base.replace(/^\d+_README_/i, '').replace(/_/g, ' ')
  }
  if (/^\d+_/.test(base)) {
    return base.replace(/^\d+_/, '').replace(/_/g, ' ')
  }
  return base.replace(/_/g, ' ')
}

function getFileDisplayTitle(content: string, filename: string): string {
  // 对编号课次或日语体系文件保持简洁文件名标题，避免超长 title 撑破侧边栏
  if (/^(\d+_|L\d+_)/.test(filename)) {
    return cleanDisplayTitle(filename)
  }
  const meta = parseFrontmatter(content)
  if (meta.title && filename !== 'index.md') {
    return meta.title
  }
  return cleanDisplayTitle(filename)
}

export function generateCategorySidebar(
  categoryDir: string,
  overviewTitle: string
): DefaultTheme.SidebarItem[] {
  const baseDir = path.join(DOCS_ROOT, categoryDir)
  if (!fs.existsSync(baseDir)) return []

  const items: DefaultTheme.SidebarItem[] = []
  const indexPath = path.join(baseDir, 'index.md')
  if (fs.existsSync(indexPath) && hasMarkdownBody(fs.readFileSync(indexPath, 'utf8'))) {
    items.push({ text: overviewTitle, link: `/${categoryDir}/` })
  }

  const entries = fs
    .readdirSync(baseDir, { withFileTypes: true })
    .filter((e) => !e.name.startsWith('.'))
    .sort((a, b) =>
      normalizeSortKey(a.name).localeCompare(normalizeSortKey(b.name), 'zh-CN', { numeric: true })
    )

  const rootFiles: DefaultTheme.SidebarItem[] = []
  const dirGroups: DefaultTheme.SidebarItem[] = []
  const taggedGroups = new Map<string, DefaultTheme.SidebarItem[]>()

  for (const entry of entries) {
    const fullPath = path.join(baseDir, entry.name)
    if (entry.isFile() && entry.name.endsWith('.md')) {
      if (entry.name.toLowerCase() === 'index.md') continue
      const content = fs.readFileSync(fullPath, 'utf8')
      if (!hasMarkdownBody(content)) continue

      const slug = entry.name.replace(/\.md$/i, '')
      const meta = parseFrontmatter(content)
      const label = getFileDisplayTitle(content, entry.name)
      const navItem: DefaultTheme.SidebarItem = {
        text: label,
        link: `/${categoryDir}/${slug}`,
      }

      if (meta.tags && meta.tags.length > 0 && categoryDir === 'civil-service') {
        const tag = `${meta.tags[0]}专项`
        if (!taggedGroups.has(tag)) taggedGroups.set(tag, [])
        taggedGroups.get(tag)!.push(navItem)
      } else {
        rootFiles.push(navItem)
      }
    } else if (entry.isDirectory()) {
      const subFiles = fs
        .readdirSync(fullPath, { withFileTypes: true })
        .filter((f) => f.isFile() && f.name.endsWith('.md'))
        .filter((f) => hasMarkdownBody(fs.readFileSync(path.join(fullPath, f.name), 'utf8')))
        .sort((a, b) =>
          normalizeSortKey(a.name).localeCompare(normalizeSortKey(b.name), 'zh-CN', {
            numeric: true,
          })
        )

      if (subFiles.length === 0) continue

      dirGroups.push({
        text: cleanDisplayTitle(entry.name),
        collapsed: false,
        items: subFiles.map((f) => ({
          text: cleanDisplayTitle(f.name),
          link: `/${categoryDir}/${entry.name}/${f.name.replace(/\.md$/i, '')}`,
        })),
      })
    }
  }

  for (const [groupTitle, groupItems] of taggedGroups.entries()) {
    dirGroups.push({
      text: groupTitle,
      collapsed: false,
      items: groupItems,
    })
  }

  return [...items, ...rootFiles, ...dirGroups]
}

export function generateFitnessSidebar(): DefaultTheme.SidebarItem[] {
  return [
    { text: '健身总览', link: '/fitness/' },
    { text: '长期健身路线图（路径 B）', link: '/fitness/roadmap' },
    {
      text: 'Phase 1：体态与功能重置',
      collapsed: false,
      items: [
        { text: '第一阶段执行手册', link: '/fitness/phase1-recovery/' },
        { text: '24 小时减压与体态习惯', link: '/fitness/phase1-recovery/daily-habits' },
        { text: '评估记录与负荷红绿灯', link: '/fitness/phase1-recovery/rehab-protocol' },
        { text: '初始快照与周度复盘', link: '/fitness/phase1-recovery/weekly-checkin' },
      ],
    },
    {
      text: '通用饮食与备餐系统',
      collapsed: false,
      items: [
        { text: '营养框架与三档换算尺', link: '/fitness/diet/' },
        { text: '备餐流程与采购清单', link: '/fitness/diet/meal-prep' },
        {
          text: '健身食谱库',
          collapsed: false,
          items: [
            { text: '食谱索引', link: '/fitness/diet/recipes/' },
            { text: '工作日 10–15 分钟快手菜', link: '/fitness/diet/recipes/quick-weekday' },
            { text: '周末批量分装食谱', link: '/fitness/diet/recipes/weekend-prep' },
          ],
        },
      ],
    },
    { text: 'Phase 2：温和减脂塑形', link: '/fitness/phase2-cut' },
    { text: 'Phase 3：长周期干净增肌', link: '/fitness/phase3-bulk' },
    {
      text: '训练模板（预留草稿）',
      collapsed: true,
      items: [
        { text: '训练周期总览', link: '/fitness/training/' },
        { text: '热身与体态矫正', link: '/fitness/training/warmup-posture' },
        { text: '周分化动作表', link: '/fitness/training/split-plan' },
        { text: '训练日志模板', link: '/fitness/training/log-template' },
      ],
    },
  ]
}

export function generateAllSidebars(): DefaultTheme.Sidebar {
  return {
    '/japanese/': generateCategorySidebar('japanese', '日语总览'),
    '/english/': generateCategorySidebar('english', '英语总览'),
    '/finance/': generateCategorySidebar('finance', '金融总览'),
    '/civil-service/': generateCategorySidebar('civil-service', '公考总览'),
    '/tech/': generateCategorySidebar('tech', '技术总览'),
    '/fitness/': generateFitnessSidebar(),
    '/personal/': generateCategorySidebar('personal', '个人文档总览'),
  }
}

function collectNonEmptyDocs(dirPath: string, prefix: string): { text: string; link: string }[] {
  if (!fs.existsSync(dirPath)) return []
  const results: { text: string; link: string }[] = []
  const entries = fs
    .readdirSync(dirPath, { withFileTypes: true })
    .sort((a, b) =>
      normalizeSortKey(a.name).localeCompare(normalizeSortKey(b.name), 'zh-CN', { numeric: true })
    )

  for (const entry of entries) {
    const fullPath = path.join(dirPath, entry.name)
    if (entry.isFile() && entry.name.endsWith('.md')) {
      if (entry.name.toLowerCase() === 'index.md') continue
      const content = fs.readFileSync(fullPath, 'utf8')
      if (!hasMarkdownBody(content)) continue
      const slug = entry.name.replace(/\.md$/i, '')
      results.push({
        text: getFileDisplayTitle(content, entry.name),
        link: `${prefix}/${slug}`,
      })
    } else if (entry.isDirectory() && !entry.name.startsWith('.')) {
      results.push(...collectNonEmptyDocs(fullPath, `${prefix}/${entry.name}`))
    }
  }
  return results
}

export function getPortalStats(): PortalStats {
  const defs = [
    { key: 'japanese', title: '日语' },
    { key: 'english', title: '英语' },
    { key: 'finance', title: '金融' },
    { key: 'civil-service', title: '公考' },
    { key: 'tech', title: '编程技术' },
    { key: 'personal', title: '个人文档' },
  ]

  const categories: CategorySummary[] = defs.map((d) => {
    const docs = collectNonEmptyDocs(path.join(DOCS_ROOT, d.key), `/${d.key}`)
    let quickLinks = docs.slice(0, 3)

    if (d.key === 'japanese') {
      quickLinks = [
        { text: '五十音速查', link: '/japanese/01_五十音图与假名速查' },
        { text: '语音声调', link: '/japanese/02_语音与声调底层架构' },
        { text: '发音自修', link: '/japanese/03_发音纠偏与12周自修手册' },
      ]
    } else if (d.key === 'finance') {
      quickLinks = [
        { text: '小狗钱钱', link: '/finance/小狗钱钱' },
        { text: '利率传导框架', link: '/finance/01_宏观经济与利率传导框架' },
        { text: '财报与估值', link: '/finance/02_财务报表分析与估值基础' },
      ]
    } else if (d.key === 'civil-service') {
      quickLinks = [
        { text: '言语理解', link: '/civil-service/言语' },
        { text: '图形推理', link: '/civil-service/图形推理' },
        { text: '申论作文', link: '/civil-service/申论-作文' },
      ]
    } else if (d.key === 'tech') {
      quickLinks = [
        { text: 'Claude Code', link: '/tech/Claude%20Code官网教程' },
        { text: 'Flink基础入门', link: '/tech/Flink基础入门' },
        { text: 'spring-ai实践', link: '/tech/spring-ai实践' },
      ]
    } else if (d.key === 'personal') {
      quickLinks = [
        { text: '从零吉他教程一', link: '/personal/从零吉他教程一' },
        { text: '行楷字帖一', link: '/personal/行楷字帖一' },
        { text: '年度阅读清单', link: '/personal/01_年度阅读清单与复盘模板' },
      ]
    }

    return {
      key: d.key,
      title: d.title,
      link: `/${d.key}/`,
      docCount: docs.length,
      quickLinks,
    }
  })

  const totalDocs = categories.reduce((sum, c) => sum + c.docCount, 0)

  const recentLinks = [
    { text: '小狗钱钱读书笔记', category: '金融', link: '/finance/小狗钱钱' },
    { text: 'Claude Code官网教程', category: '编程技术', link: '/tech/Claude%20Code官网教程' },
    { text: '图形推理图解汇总', category: '公考', link: '/civil-service/图形推理' },
    { text: 'L04 存在句与はが启蒙', category: '日语', link: '/japanese/Unit01_静态世界与存在定位/L04_存在句与はが启蒙' },
    { text: '从零吉他教程一', category: '个人文档', link: '/personal/从零吉他教程一' },
  ]

  return {
    totalDocs,
    categoryCount: categories.length,
    categories,
    recentLinks,
  }
}
