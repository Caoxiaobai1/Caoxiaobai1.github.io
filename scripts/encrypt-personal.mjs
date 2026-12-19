import crypto from 'node:crypto'
import fs from 'node:fs'
import path from 'node:path'

const ROOT = process.cwd()
const ENV_FILE = path.join(ROOT, '.env.local')
const SRC_DIR = path.join(ROOT, 'private-src', 'personal')
const OUT_DIR = path.join(ROOT, 'docs', 'public', 'encrypted', 'personal')
const PBKDF2_ITERATIONS = 310000
const SALT_BYTES = 16
const IV_BYTES = 12
const KEY_BYTES = 32

function loadEnvPassword() {
  if (!fs.existsSync(ENV_FILE)) {
    console.error('[encrypt-personal] 未找到项目根目录的 .env.local 文件。')
    console.error('请在根目录创建 .env.local，并写入：')
    console.error('  PERSONAL_DOC_PASSWORD=你的强密码')
    process.exit(1)
  }

  const content = fs.readFileSync(ENV_FILE, 'utf8')
  for (const rawLine of content.split(/\r?\n/)) {
    const line = rawLine.trim()
    if (!line || line.startsWith('#')) continue
    const eqIdx = line.indexOf('=')
    if (eqIdx === -1) continue
    const key = line.slice(0, eqIdx).trim()
    let val = line.slice(eqIdx + 1).trim()
    if (
      (val.startsWith('"') && val.endsWith('"')) ||
      (val.startsWith("'") && val.endsWith("'"))
    ) {
      val = val.slice(1, -1)
    }
    if (key === 'PERSONAL_DOC_PASSWORD') {
      if (!val) {
        console.error('[encrypt-personal] .env.local 中的 PERSONAL_DOC_PASSWORD 为空，请填入密码后重试。')
        process.exit(1)
      }
      return val
    }
  }

  console.error('[encrypt-personal] .env.local 中未定义 PERSONAL_DOC_PASSWORD。')
  console.error('请在 .env.local 中添加：PERSONAL_DOC_PASSWORD=你的强密码')
  process.exit(1)
}

function getMimeType(filePath) {
  const ext = path.extname(filePath).toLowerCase()
  switch (ext) {
    case '.jpg':
    case '.jpeg':
      return 'image/jpeg'
    case '.png':
      return 'image/png'
    case '.webp':
      return 'image/webp'
    case '.gif':
      return 'image/gif'
    default:
      return null
  }
}

function embedLocalImages(markdown, docDir, docName) {
  let embeddedCount = 0
  let missingCount = 0

  function toDataUri(rawSrc) {
    const trimmed = rawSrc.trim()
    if (/^(https?:|data:|\/\/|#)/i.test(trimmed)) return null

    const cleanSrc = decodeURIComponent(trimmed.split('#')[0].split('?')[0])
    const absPath = path.resolve(docDir, cleanSrc)
    const relToPrivate = path.relative(path.join(ROOT, 'private-src'), absPath)
    if (relToPrivate.startsWith('..') || path.isAbsolute(relToPrivate)) {
      console.warn(`[warn] ${docName}: 跳过越界路径图片引用 -> ${rawSrc}`)
      return null
    }
    if (!fs.existsSync(absPath)) {
      console.warn(`[warn] ${docName}: 找不到本地图片 -> ${rawSrc} (${absPath})`)
      missingCount++
      return null
    }
    const mime = getMimeType(absPath)
    if (!mime) {
      console.warn(`[warn] ${docName}: 不支持的图片格式 -> ${rawSrc}`)
      return null
    }
    const base64 = fs.readFileSync(absPath).toString('base64')
    embeddedCount++
    return `data:${mime};base64,${base64}`
  }

  // Markdown image syntax: ![alt](path "optional title")
  let result = markdown.replace(
    /!\[([^\]]*)\]\(([^)\s]+)(\s+"[^"]*")?\)/g,
    (full, alt, src, titlePart = '') => {
      const dataUri = toDataUri(src)
      if (!dataUri) return full
      return `![${alt}](${dataUri}${titlePart})`
    },
  )

  // HTML <img src="..."> syntax
  result = result.replace(
    /(<img\b[^>]*?\bsrc=["'])([^"']+)(["'][^>]*>)/gi,
    (full, prefix, src, suffix) => {
      const dataUri = toDataUri(src)
      if (!dataUri) return full
      return `${prefix}${dataUri}${suffix}`
    },
  )

  return { markdown: result, embeddedCount, missingCount }
}

function encryptText(plaintext, password) {
  const salt = crypto.randomBytes(SALT_BYTES)
  const iv = crypto.randomBytes(IV_BYTES)
  const key = crypto.pbkdf2Sync(
    Buffer.from(password, 'utf8'),
    salt,
    PBKDF2_ITERATIONS,
    KEY_BYTES,
    'sha256',
  )

  const cipher = crypto.createCipheriv('aes-256-gcm', key, iv)
  const encrypted = Buffer.concat([
    cipher.update(Buffer.from(plaintext, 'utf8')),
    cipher.final(),
  ])
  const authTag = cipher.getAuthTag()
  // Web Crypto API AES-GCM expects ciphertext and 16-byte tag concatenated together
  const payload = Buffer.concat([encrypted, authTag])

  return {
    version: 1,
    alg: 'AES-256-GCM',
    kdf: 'PBKDF2-SHA256',
    iterations: PBKDF2_ITERATIONS,
    salt: salt.toString('base64'),
    iv: iv.toString('base64'),
    data: payload.toString('base64'),
    updatedAt: new Date().toISOString(),
  }
}

function main() {
  const password = loadEnvPassword()

  if (!fs.existsSync(SRC_DIR)) {
    console.error(`[encrypt-personal] 源目录不存在: ${SRC_DIR}`)
    process.exit(1)
  }

  fs.mkdirSync(OUT_DIR, { recursive: true })

  const entries = fs
    .readdirSync(SRC_DIR, { withFileTypes: true })
    .filter((e) => e.isFile() && e.name.endsWith('.md'))
    .sort((a, b) => a.name.localeCompare(b.name, 'zh-CN'))

  if (entries.length === 0) {
    console.log('[encrypt-personal] private-src/personal/ 下没有找到 .md 文件。')
    return
  }

  let totalMissing = 0
  for (const entry of entries) {
    const slug = entry.name.replace(/\.md$/i, '')
    const srcPath = path.join(SRC_DIR, entry.name)
    const rawMd = fs.readFileSync(srcPath, 'utf8')
    const { markdown, embeddedCount, missingCount } = embedLocalImages(
      rawMd,
      SRC_DIR,
      entry.name,
    )
    totalMissing += missingCount

    const envelope = encryptText(markdown, password)
    const outPath = path.join(OUT_DIR, `${slug}.json`)
    fs.writeFileSync(outPath, JSON.stringify(envelope), 'utf8')

    const sizeKB = (Buffer.byteLength(JSON.stringify(envelope), 'utf8') / 1024).toFixed(1)
    console.log(
      `[ok] ${entry.name} -> docs/public/encrypted/personal/${slug}.json (${sizeKB} KB, 内嵌图片 ${embeddedCount} 张${missingCount > 0 ? `, 缺失 ${missingCount} 张` : ''})`,
    )
  }

  if (totalMissing > 0) {
    console.warn(`[warn] 共有 ${totalMissing} 张本地图片未找到，补齐后请重新运行 npm run encrypt:personal。`)
  }
}

main()
