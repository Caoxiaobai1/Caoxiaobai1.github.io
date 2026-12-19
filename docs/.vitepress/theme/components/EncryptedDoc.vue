<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { withBase } from 'vitepress'
import MarkdownIt from 'markdown-it'

interface EncryptedEnvelope {
  version: number
  alg: string
  kdf: string
  iterations: number
  salt: string
  iv: string
  data: string
  updatedAt?: string
}

const props = defineProps<{
  src: string
}>()

const SESSION_KEY = 'vp-personal-doc-pwd'

const password = ref('')
const showPassword = ref(false)
const unlocked = ref(false)
const loading = ref(false)
const errorMsg = ref('')
const decryptedHtml = ref('')
const updatedAt = ref('')

let cachedEnvelope: EncryptedEnvelope | null = null

const SAFE_DATA_IMAGE_RE = /^data:image\/(?:jpeg|jpg|png|webp|gif);base64,[A-Za-z0-9+/=]+$/i

const md = new MarkdownIt({
  html: false,
  linkify: true,
  typographer: false,
})

const defaultValidateLink = md.validateLink.bind(md)
md.validateLink = (url: string) => {
  if (SAFE_DATA_IMAGE_RE.test(url.trim())) return true
  return defaultValidateLink(url)
}

function base64ToBytes(b64: string): Uint8Array {
  const binary = atob(b64)
  const bytes = new Uint8Array(binary.length)
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i)
  }
  return bytes
}

function stripFrontmatter(raw: string): string {
  return raw.replace(/^---\r?\n[\s\S]*?\r?\n---\r?\n*/, '')
}

function formatDate(iso?: string): string {
  if (!iso) return ''
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return ''
  return d.toLocaleString('zh-CN', { hour12: false })
}

async function fetchEnvelope(): Promise<EncryptedEnvelope> {
  if (cachedEnvelope) return cachedEnvelope
  const url = withBase(props.src)
  const res = await fetch(url, { cache: 'no-cache' })
  if (!res.ok) {
    if (res.status === 404) {
      throw new Error('NOT_FOUND')
    }
    throw new Error('FETCH_FAILED')
  }
  const json = (await res.json()) as EncryptedEnvelope
  if (!json || !json.salt || !json.iv || !json.data || !json.iterations) {
    throw new Error('CORRUPTED')
  }
  cachedEnvelope = json
  return json
}

async function decryptEnvelope(envelope: EncryptedEnvelope, pwd: string): Promise<string> {
  if (typeof window === 'undefined' || !window.crypto?.subtle) {
    throw new Error('NO_WEB_CRYPTO')
  }
  const enc = new TextEncoder()
  const salt = base64ToBytes(envelope.salt)
  const iv = base64ToBytes(envelope.iv)
  const ciphertext = base64ToBytes(envelope.data)

  const keyMaterial = await window.crypto.subtle.importKey(
    'raw',
    enc.encode(pwd),
    'PBKDF2',
    false,
    ['deriveKey'],
  )

  const aesKey = await window.crypto.subtle.deriveKey(
    {
      name: 'PBKDF2',
      salt: salt as BufferSource,
      iterations: envelope.iterations,
      hash: 'SHA-256',
    },
    keyMaterial,
    {
      name: 'AES-GCM',
      length: 256,
    },
    false,
    ['decrypt'],
  )

  const plainBuffer = await window.crypto.subtle.decrypt(
    {
      name: 'AES-GCM',
      iv: iv as BufferSource,
    },
    aesKey,
    ciphertext as BufferSource,
  )

  return new TextDecoder().decode(plainBuffer)
}

async function unlockWithPassword(pwd: string, fromCache = false) {
  if (!pwd) {
    errorMsg.value = '请输入访问密码'
    return
  }
  loading.value = true
  errorMsg.value = ''

  try {
    const envelope = await fetchEnvelope()
    const rawMd = await decryptEnvelope(envelope, pwd)
    const body = stripFrontmatter(rawMd)
    decryptedHtml.value = md.render(body)
    updatedAt.value = formatDate(envelope.updatedAt)
    unlocked.value = true
    password.value = ''
    if (typeof window !== 'undefined') {
      window.sessionStorage.setItem(SESSION_KEY, pwd)
    }
  } catch (err) {
    const msg = err instanceof Error ? err.message : ''
    if (msg === 'NOT_FOUND') {
      errorMsg.value = '尚未找到密文文件，请先在本地运行 npm run encrypt:personal 生成。'
    } else if (msg === 'NO_WEB_CRYPTO') {
      errorMsg.value = '当前浏览环境不支持 Web Crypto API（请使用 HTTPS 或 localhost 访问）。'
    } else {
      errorMsg.value = '密码错误或密文损坏'
      if (fromCache && typeof window !== 'undefined') {
        window.sessionStorage.removeItem(SESSION_KEY)
      }
    }
    unlocked.value = false
    decryptedHtml.value = ''
  } finally {
    loading.value = false
  }
}

function handleSubmit() {
  void unlockWithPassword(password.value, false)
}

function lockDocument() {
  unlocked.value = false
  decryptedHtml.value = ''
  password.value = ''
  errorMsg.value = ''
  updatedAt.value = ''
  if (typeof window !== 'undefined') {
    window.sessionStorage.removeItem(SESSION_KEY)
  }
}

onMounted(() => {
  if (typeof window === 'undefined') return
  const saved = window.sessionStorage.getItem(SESSION_KEY)
  if (saved) {
    void unlockWithPassword(saved, true)
  }
})
</script>

<template>
  <div class="encrypted-doc">
    <div v-if="!unlocked" class="encrypted-gate">
      <div class="encrypted-badge">
        <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
          <rect x="4" y="11" width="16" height="10" rx="2" />
          <path d="M8 11V7a4 4 0 0 1 8 0v4" />
        </svg>
        <span>AES-256-GCM 端侧加密文档</span>
      </div>
      <p class="encrypted-desc">
        正文与内嵌图片均已使用 PBKDF2 + AES-256-GCM 加密，仅在当前浏览器内存中解密还原，关闭标签页后自动清除授权。
      </p>

      <form class="encrypted-form" @submit.prevent="handleSubmit">
        <div class="encrypted-input-wrap">
          <input
            v-model="password"
            :type="showPassword ? 'text' : 'password'"
            class="encrypted-input"
            placeholder="请输入解锁密码"
            autocomplete="current-password"
            :disabled="loading"
          />
          <button
            type="button"
            class="encrypted-eye"
            :title="showPassword ? '隐藏密码' : '显示密码'"
            :aria-label="showPassword ? '隐藏密码' : '显示密码'"
            @click="showPassword = !showPassword"
          >
            {{ showPassword ? '隐藏' : '显示' }}
          </button>
        </div>

        <button type="submit" class="encrypted-submit" :disabled="loading || !password">
          {{ loading ? '解密中...' : '解锁查看' }}
        </button>
      </form>

      <p v-if="errorMsg" class="encrypted-error" role="alert">
        {{ errorMsg }}
      </p>
    </div>

    <div v-else class="encrypted-unlocked">
      <div class="encrypted-toolbar">
        <div class="encrypted-meta">
          <span class="meta-dot" aria-hidden="true" />
          <span>已在本机内存解密</span>
          <span v-if="updatedAt" class="meta-time">· 密文更新于 {{ updatedAt }}</span>
        </div>
        <button type="button" class="encrypted-lock-btn" @click="lockDocument">
          <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <rect x="4" y="11" width="16" height="10" rx="2" />
            <path d="M8 11V7a4 4 0 0 1 8 0v4" />
          </svg>
          <span>锁定</span>
        </button>
      </div>

      <!-- eslint-disable-next-line vue/no-v-html -->
      <div class="encrypted-content vp-doc" v-html="decryptedHtml" />
    </div>
  </div>
</template>

<style scoped>
.encrypted-doc {
  margin: 20px 0;
}

.encrypted-gate {
  max-width: 520px;
  padding: 28px 24px;
  border-radius: 14px;
  border: 1px solid var(--vp-c-divider);
  background: var(--vp-c-bg-soft);
}

.encrypted-badge {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  font-size: 13px;
  font-weight: 600;
  color: var(--vp-c-brand-1);
  background: var(--vp-c-brand-soft);
  padding: 4px 10px;
  border-radius: 8px;
}

.encrypted-desc {
  margin: 14px 0 18px;
  font-size: 13.5px;
  line-height: 1.65;
  color: var(--vp-c-text-2);
}

.encrypted-form {
  display: flex;
  gap: 10px;
  flex-wrap: wrap;
}

.encrypted-input-wrap {
  position: relative;
  flex: 1;
  min-width: 220px;
  display: flex;
  align-items: center;
}

.encrypted-input {
  width: 100%;
  height: 40px;
  padding: 0 54px 0 12px;
  border-radius: 10px;
  border: 1px solid var(--vp-c-divider);
  background: var(--vp-c-bg);
  color: var(--vp-c-text-1);
  font-size: 14px;
  outline: none;
  transition: border-color 0.2s ease, box-shadow 0.2s ease;
}

.encrypted-input:focus {
  border-color: var(--vp-c-brand-1);
  box-shadow: 0 0 0 3px var(--vp-c-brand-soft);
}

.encrypted-eye {
  position: absolute;
  right: 8px;
  padding: 4px 6px;
  font-size: 12px;
  color: var(--vp-c-text-2);
  background: transparent;
  border: none;
  cursor: pointer;
}

.encrypted-eye:hover {
  color: var(--vp-c-brand-1);
}

.encrypted-submit {
  height: 40px;
  padding: 0 18px;
  border-radius: 10px;
  border: 1px solid var(--vp-c-brand-1);
  background: var(--vp-c-brand-1);
  color: #ffffff;
  font-size: 14px;
  font-weight: 600;
  cursor: pointer;
  transition: background-color 0.2s ease, opacity 0.2s ease;
}

.encrypted-submit:hover:not(:disabled) {
  background: var(--vp-c-brand-2);
}

.encrypted-submit:disabled {
  opacity: 0.55;
  cursor: not-allowed;
}

.encrypted-error {
  margin: 12px 0 0;
  font-size: 13px;
  color: #f87171;
}

.encrypted-toolbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  flex-wrap: wrap;
  padding: 10px 14px;
  margin-bottom: 20px;
  border-radius: 10px;
  border: 1px solid var(--vp-c-divider);
  background: var(--vp-c-bg-soft);
}

.encrypted-meta {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  font-size: 12.5px;
  color: var(--vp-c-text-2);
}

.meta-dot {
  width: 7px;
  height: 7px;
  border-radius: 50%;
  background: #34d399;
}

.meta-time {
  opacity: 0.85;
}

.encrypted-lock-btn {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  height: 30px;
  padding: 0 12px;
  border-radius: 8px;
  border: 1px solid var(--vp-c-divider);
  background: var(--vp-c-bg);
  color: var(--vp-c-text-1);
  font-size: 12.5px;
  font-weight: 600;
  cursor: pointer;
  transition: border-color 0.2s ease, color 0.2s ease;
}

.encrypted-lock-btn:hover {
  border-color: var(--vp-c-brand-1);
  color: var(--vp-c-brand-1);
}

.encrypted-content :deep(img) {
  display: block;
  max-width: 100%;
  height: auto;
  margin: 12px 0;
  border-radius: 10px;
  border: 1px solid var(--vp-c-divider);
}
</style>
