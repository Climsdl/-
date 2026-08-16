# AI 简历工坊 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 将现有前端原型改造成本机运行的代客简历工具，支持文字/Word/PDF 导入、AI 解析、三套 WPS 风格模板、照片、AI 优化和 PDF 导出。

**Architecture:** 纯前端 React + Vite 单页应用。资料解析、AI 调用和导出全部在浏览器完成，数据存 IndexedDB；DeepSeek 通过 Vite 本地代理调用，API Key 以 `VITE_DEEPSEEK_API_KEY` 放在 `.env.local`；本工具仅本机私有使用，允许 Key 在本地前端可见。

**Tech Stack:** React 18、Vite、mammoth、pdfjs-dist、html2pdf.js、IndexedDB、Vitest、fake-indexeddb。

---

## 文件结构

```text
src/
  lib/
    resumeModel.js          # 简历数据模型与待确认标记工具
    idb.js                  # IndexedDB 封装
    parsers.js              # 文字/Word/PDF 解析
    prompts.js              # DeepSeek Prompt 与 JSON Schema
    deepseek.js             # DeepSeek 客户端与 AI 解析/优化
    exporters.js            # PDF/Word 导出
    __tests__/
      resumeModel.test.js
      idb.test.js
      parsers.test.js
      deepseek.test.js
  data/
    templates.js            # 模板注册表
  components/
    Dashboard.jsx           # 首页客户列表
    ImportPage.jsx          # 资料与照片导入
    ParseReview.jsx         # AI 解析结果确认
    ResumeDocument.jsx      # 三套 WPS 风格模板
    Builder.jsx             # 编辑器
    AiPanel.jsx             # AI 优化面板
  App.jsx                   # 页面状态流转
  styles.css                # 全站与简历模板样式
```

现有原型文件将被改造复用；以下任务按可独立提交的顺序执行。

---

## Task 1: 测试基础设施与 DeepSeek 本地代理

**Files:**
- Modify: `package.json`
- Modify: `vite.config.js`
- Create: `.env.local`

- [ ] **Step 1: 添加测试与解析依赖**

修改 `package.json` 的 `devDependencies` 与 `scripts`：

```json
{
  "scripts": {
    "dev": "vite",
    "build": "vite build",
    "preview": "vite preview",
    "test": "vitest run",
    "test:watch": "vitest"
  },
  "dependencies": {
    "html2pdf.js": "^0.10.2",
    "lucide-react": "^0.468.0",
    "mammoth": "^1.8.0",
    "pdfjs-dist": "^4.10.38",
    "react": "^18.3.1",
    "react-dom": "^18.3.1"
  },
  "devDependencies": {
    "@testing-library/jest-dom": "^6.6.3",
    "@vitejs/plugin-react": "^4.3.4",
    "fake-indexeddb": "^6.0.0",
    "vite": "^6.0.5",
    "vitest": "^3.0.0"
  }
}
```

运行：`npm install`
预期：安装成功，`npm test` 可识别 Vitest。

- [ ] **Step 2: 配置 DeepSeek 代理**

修改 `vite.config.js`：

```js
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  server: {
    host: true,
    port: 5173,
    proxy: {
      '/api/deepseek': {
        target: 'https://api.deepseek.com',
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/api\/deepseek/, '')
      }
    }
  },
  preview: {
    host: true,
    port: 4173,
    proxy: {
      '/api/deepseek': {
        target: 'https://api.deepseek.com',
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/api\/deepseek/, '')
      }
    }
  }
})
```

- [ ] **Step 3: 创建本地环境变量**

创建 `.env.local`，内容为：

```text
VITE_DEEPSEEK_API_KEY=填写本机可用的 DeepSeek Key
```

注意：真实 Key 只写入本机 `.env.local` 的 `VITE_DEEPSEEK_API_KEY`，不提交 git；本工具仅本机私有使用，允许 Key 在本地前端可见。

- [ ] **Step 4: 验证代理配置**

运行：`npm run dev`
预期：Vite 在 `http://localhost:5173` 启动，无代理配置错误。

- [ ] **Step 5: 提交**

```bash
git add package.json package-lock.json vite.config.js
git commit -m "chore: add test stack and deepseek local proxy"
```

---

## Task 2: 简历数据模型

**Files:**
- Create: `src/lib/resumeModel.js`
- Test: `src/lib/__tests__/resumeModel.test.js`

- [ ] **Step 1: 编写失败测试**

创建 `src/lib/__tests__/resumeModel.test.js`：

```js
import { describe, expect, it } from 'vitest'
import { createBlankResume, markPending, clearPending } from '../resumeModel.js'

describe('resumeModel', () => {
  it('creates a blank resume with required sections', () => {
    const resume = createBlankResume()
    expect(resume.basic.name).toBe('')
    expect(resume.projects[0].link).toBe('')
    expect(resume.target.jobType).toBe('全职')
    expect(resume.pendingFlags).toEqual([])
  })

  it('marks and clears pending fields', () => {
    const resume = createBlankResume()
    markPending(resume, 'experience.0.bullets.0')
    expect(resume.pendingFlags).toContain('experience.0.bullets.0')
    clearPending(resume, 'experience.0.bullets.0')
    expect(resume.pendingFlags).not.toContain('experience.0.bullets.0')
  })
})
```

- [ ] **Step 2: 运行测试确认失败**

运行：`npx vitest run src/lib/__tests__/resumeModel.test.js`
预期：FAIL，`resumeModel` 不存在。

- [ ] **Step 3: 实现数据模型**

创建 `src/lib/resumeModel.js`：

```js
export function uid() {
  return `r_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`
}

export function createBlankResume(overrides = {}) {
  return {
    id: uid(),
    title: '未命名简历',
    templateId: 'wps-blue',
    updatedAt: Date.now(),
    basic: {
      name: '',
      gender: '',
      birthday: '',
      headline: '',
      phone: '',
      email: '',
      location: '',
      years: '',
      website: '',
      summary: '',
      photoDataUrl: ''
    },
    education: [
      { id: uid(), school: '', degree: '', major: '', start: '', end: '', gpa: '', note: '' }
    ],
    experience: [
      { id: uid(), company: '', role: '', location: '', start: '', end: '', salary: '', bullets: [''] }
    ],
    projects: [
      { id: uid(), name: '', role: '', start: '', end: '', link: '', bullets: [''] }
    ],
    skills: [
      { id: uid(), name: '', level: 80 }
    ],
    certificates: [''],
    evaluation: '',
    target: {
      role: '',
      industry: '',
      city: '',
      salary: '',
      jobType: '全职',
      jd: '',
      notes: ''
    },
    pendingFlags: [],
    ...overrides
  }
}

export function markPending(resume, path) {
  if (!resume.pendingFlags.includes(path)) {
    resume.pendingFlags.push(path)
  }
  return resume
}

export function clearPending(resume, path) {
  resume.pendingFlags = resume.pendingFlags.filter((item) => item !== path)
  return resume
}

export function setAtPath(obj, dottedPath, value) {
  const parts = dottedPath.split('.')
  let target = obj
  for (let i = 0; i < parts.length - 1; i += 1) {
    target = target[parts[i]]
  }
  target[parts[parts.length - 1]] = value
  return obj
}
```

- [ ] **Step 4: 运行测试确认通过**

运行：`npx vitest run src/lib/__tests__/resumeModel.test.js`
预期：PASS。

- [ ] **Step 5: 提交**

```bash
git add src/lib/resumeModel.js src/lib/__tests__/resumeModel.test.js
git commit -m "feat: add resume data model"
```

---

## Task 3: IndexedDB 存储

**Files:**
- Create: `src/lib/idb.js`
- Test: `src/lib/__tests__/idb.test.js`

- [ ] **Step 1: 编写失败测试**

创建 `src/lib/__tests__/idb.test.js`：

```js
import 'fake-indexeddb/auto'
import { beforeEach, describe, expect, it } from 'vitest'
import { listResumes, saveResume, getResume, deleteResume, duplicateResume } from '../idb.js'
import { createBlankResume } from '../resumeModel.js'

describe('idb', () => {
  beforeEach(async () => {
    indexedDB.deleteDatabase('jianli-ai')
  })

  it('saves and lists resumes', async () => {
    const resume = createBlankResume({ title: '测试客户' })
    await saveResume(resume)
    const list = await listResumes()
    expect(list[0].title).toBe('测试客户')
  })

  it('gets and deletes a resume', async () => {
    const resume = createBlankResume({ title: '客户A' })
    await saveResume(resume)
    const found = await getResume(resume.id)
    expect(found.title).toBe('客户A')
    await deleteResume(resume.id)
    expect(await getResume(resume.id)).toBeNull()
  })

  it('duplicates a resume', async () => {
    const resume = createBlankResume({ title: '客户B' })
    await saveResume(resume)
    const copy = await duplicateResume(resume.id)
    expect(copy.id).not.toBe(resume.id)
    expect(copy.title).toBe('客户B 副本')
  })
})
```

- [ ] **Step 2: 运行测试确认失败**

运行：`npx vitest run src/lib/__tests__/idb.test.js`
预期：FAIL，`idb` 不存在。

- [ ] **Step 3: 实现 IndexedDB 封装**

创建 `src/lib/idb.js`：

```js
import { uid } from './resumeModel.js'

const DB_NAME = 'jianli-ai'
const STORE = 'resumes'

function openDb() {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, 1)
    request.onupgradeneeded = () => {
      const db = request.result
      if (!db.objectStoreNames.contains(STORE)) {
        db.createObjectStore(STORE, { keyPath: 'id' })
      }
    }
    request.onsuccess = () => resolve(request.result)
    request.onerror = () => reject(request.error)
  })
}

function requestResult(request) {
  return new Promise((resolve, reject) => {
    request.onsuccess = () => resolve(request.result)
    request.onerror = () => reject(request.error)
  })
}

function transactionDone(tx) {
  return new Promise((resolve, reject) => {
    tx.oncomplete = () => resolve()
    tx.onerror = () => reject(tx.error)
    tx.onabort = () => reject(tx.error)
  })
}

async function withStore(mode, fn) {
  const db = await openDb()
  const tx = db.transaction(STORE, mode)
  const store = tx.objectStore(STORE)
  const result = fn(store)
  await transactionDone(tx)
  return result
}

export async function listResumes() {
  return withStore('readonly', (store) => {
    const rows = []
    const cursorRequest = store.openCursor()
    cursorRequest.onsuccess = () => {
      const cursor = cursorRequest.result
      if (cursor) {
        rows.push(cursor.value)
        cursor.continue()
      }
    }
    return rows
  }).then((rows) => rows.sort((a, b) => b.updatedAt - a.updatedAt))
}

export async function getResume(id) {
  const db = await openDb()
  const tx = db.transaction(STORE, 'readonly')
  const store = tx.objectStore(STORE)
  const value = await requestResult(store.get(id))
  await transactionDone(tx)
  return value
}

export async function saveResume(resume) {
  const db = await openDb()
  const tx = db.transaction(STORE, 'readwrite')
  const store = tx.objectStore(STORE)
  await requestResult(store.put({ ...resume, updatedAt: Date.now() }))
  await transactionDone(tx)
}

export async function deleteResume(id) {
  const db = await openDb()
  const tx = db.transaction(STORE, 'readwrite')
  const store = tx.objectStore(STORE)
  await requestResult(store.delete(id))
  await transactionDone(tx)
}

export async function clearAllResumes() {
  const db = await openDb()
  const tx = db.transaction(STORE, 'readwrite')
  const store = tx.objectStore(STORE)
  await requestResult(store.clear())
  await transactionDone(tx)
}

export async function duplicateResume(id) {
  const source = await getResume(id)
  if (!source) return null
  const copy = structuredClone(source)
  copy.id = uid()
  copy.title = `${source.title || '未命名简历'} 副本`
  copy.updatedAt = Date.now()
  await saveResume(copy)
  return copy
}
```

- [ ] **Step 4: 运行测试确认通过**

运行：`npx vitest run src/lib/__tests__/idb.test.js`
预期：PASS。

- [ ] **Step 5: 提交**

```bash
git add src/lib/idb.js src/lib/__tests__/idb.test.js
git commit -m "feat: add indexeddb resume storage"
```

---

## Task 4: 文字/Word/PDF 解析器

**Files:**
- Create: `src/lib/parsers.js`
- Test: `src/lib/__tests__/parsers.test.js`

- [ ] **Step 1: 编写失败测试**

创建 `src/lib/__tests__/parsers.test.js`：

```js
import { describe, expect, it, vi } from 'vitest'
import { parseText } from '../parsers.js'

describe('parsers', () => {
  it('normalizes pasted text', () => {
    const text = '  姓名：张三\n电话：13800000000\n\n教育经历：清华大学'
    const result = parseText(text)
    expect(result).toContain('姓名：张三')
    expect(result).toContain('教育经历：清华大学')
  })
})
```

- [ ] **Step 2: 运行测试确认失败**

运行：`npx vitest run src/lib/__tests__/parsers.test.js`
预期：FAIL，`parsers` 不存在。

- [ ] **Step 3: 实现解析器**

创建 `src/lib/parsers.js`：

```js
export function parseText(text) {
  return String(text || '')
    .replace(/\r\n/g, '\n')
    .replace(/\u3000/g, ' ')
    .trim()
}

export async function parseWord(file) {
  const mammoth = await import('mammoth/mammoth.browser')
  const arrayBuffer = await file.arrayBuffer()
  const result = await mammoth.extractRawText({ arrayBuffer })
  return parseText(result.value)
}

export async function parsePdf(file) {
  const pdfjs = await import('pdfjs-dist')
  const worker = await import('pdfjs-dist/build/pdf.worker.min.mjs?url')
  pdfjs.GlobalWorkerOptions.workerSrc = worker.default
  const arrayBuffer = await file.arrayBuffer()
  const doc = await pdfjs.getDocument({ data: arrayBuffer }).promise
  const pages = []
  for (let i = 1; i <= doc.numPages; i += 1) {
    const page = await doc.getPage(i)
    const content = await page.getTextContent()
    pages.push(content.items.map((item) => item.str).join(' '))
  }
  return parseText(pages.join('\n'))
}
```

- [ ] **Step 4: 运行测试确认通过**

运行：`npx vitest run src/lib/__tests__/parsers.test.js`
预期：PASS。

- [ ] **Step 5: 提交**

```bash
git add src/lib/parsers.js src/lib/__tests__/parsers.test.js
git commit -m "feat: add text word pdf parsers"
```

---

## Task 5: DeepSeek AI 客户端

> **Review amendment:** The committed implementation was hardened after review. Treat `src/lib/deepseek.js` and `src/lib/prompts.js` as the source of truth; the snippets below are the original plan and may differ (normalization, error handling, section-aware prompts, data boundary markers).

**Files:**
- Create: `src/lib/prompts.js`
- Create: `src/lib/deepseek.js`
- Test: `src/lib/__tests__/deepseek.test.js`

- [ ] **Step 1: 编写失败测试**

创建 `src/lib/__tests__/deepseek.test.js`：

```js
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { parseResumeWithAI } from '../deepseek.js'

describe('deepseek', () => {
  beforeEach(() => {
    vi.stubGlobal('fetch', vi.fn(async () => ({
      ok: true,
      json: async () => ({
        choices: [
          {
            message: {
              content: JSON.stringify({
                basic: { name: '张三' },
                education: [],
                experience: [],
                projects: [],
                skills: [],
                certificates: [],
                evaluation: '',
                pendingFlags: ['basic.summary']
              })
            }
          }
        ]
      })
    })))
  })

  it('calls the local proxy and returns parsed fields', async () => {
    const result = await parseResumeWithAI('姓名：张三')
    expect(result.basic.name).toBe('张三')
    expect(result.pendingFlags).toContain('basic.summary')
    expect(fetch).toHaveBeenCalledWith('/api/deepseek/chat/completions', expect.any(Object))
  })
})
```

- [ ] **Step 2: 运行测试确认失败**

运行：`npx vitest run src/lib/__tests__/deepseek.test.js`
预期：FAIL，`deepseek` 不存在。

- [ ] **Step 3: 实现 Prompt**

创建 `src/lib/prompts.js`：

```js
export const PARSE_SCHEMA = {
  basic: {
    name: '',
    gender: '',
    birthday: '',
    headline: '',
    phone: '',
    email: '',
    location: '',
    years: '',
    website: '',
    summary: ''
  },
  education: [],
  experience: [],
  projects: [],
  skills: [],
  certificates: [],
  evaluation: '',
  pendingFlags: []
}

export function buildParsePrompt(sourceText) {
  return [
    '你是资深简历顾问。请从下面的客户原始资料中提取结构化简历数据。',
    '规则：',
    '1. 只输出 JSON，不要输出解释文字。',
    '2. 项目经历中若出现作品集、项目网址、GitHub，放入对应项目的 link 字段。',
    '3. 资料不足时可以补写合理内容，但必须在 pendingFlags 中记录对应字段路径，如 "basic.summary" 或 "experience.0.bullets.0"。',
    '4. 禁止编造姓名、电话、邮箱、学校、公司等硬性事实；硬性事实缺失时留空并加入 pendingFlags。',
    `JSON 结构：${JSON.stringify(PARSE_SCHEMA)}`,
    '原始资料：',
    sourceText
  ].join('\n')
}

export function buildOptimizePrompt(sectionKind, text, target) {
  return [
    '你是简历优化专家。请优化下面的简历内容。',
    '规则：',
    '1. 使用 STAR 结构，保留用户提供的硬性事实。',
    '2. 可以补充合理量化表达，但补写的数字必须加上“约”字。',
    '3. 结合目标岗位、行业、JD 调整关键词。',
    '4. 只返回优化后的正文，不要解释。',
    `目标岗位：${target?.role || ''}`,
    `目标行业：${target?.industry || ''}`,
    `岗位 JD：${target?.jd || ''}`,
    '原文：',
    text
  ].join('\n')
}
```

> 说明：客户端从 `import.meta.env.VITE_DEEPSEEK_API_KEY` 读取 Key；本工具仅本机私有使用，允许 Key 在本地前端可见，但不得提交 git。

- [ ] **Step 4: 实现 DeepSeek 客户端**

创建 `src/lib/deepseek.js`：

```js
import { buildOptimizePrompt, buildParsePrompt } from './prompts.js'

async function chat(prompt, temperature = 0.2) {
  const response = await fetch('/api/deepseek/chat/completions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${import.meta.env.VITE_DEEPSEEK_API_KEY}`
    },
    body: JSON.stringify({
      model: 'deepseek-chat',
      temperature,
      messages: [{ role: 'user', content: prompt }]
    })
  })
  if (!response.ok) {
    throw new Error(`DeepSeek 请求失败：${response.status}`)
  }
  const data = await response.json()
  return data.choices?.[0]?.message?.content || ''
}

function extractJson(text) {
  const match = String(text).match(/\{[\s\S]*\}/)
  if (!match) throw new Error('AI 返回内容无法解析')
  return JSON.parse(match[0])
}

export async function parseResumeWithAI(sourceText) {
  const content = await chat(buildParsePrompt(sourceText))
  return extractJson(content)
}

export async function optimizeWithAI({ kind, text, resume }) {
  const prompt = buildOptimizePrompt(kind, text, resume.target)
  const content = await chat(prompt, 0.4)
  return content.trim()
}
```

- [ ] **Step 5: 运行测试确认通过**

运行：`npx vitest run src/lib/__tests__/deepseek.test.js`
预期：PASS。

- [ ] **Step 6: 提交**

```bash
git add src/lib/prompts.js src/lib/deepseek.js src/lib/__tests__/deepseek.test.js
git commit -m "feat: add deepseek ai client"
```

---

## Task 6: 导入页

**Files:**
- Create: `src/components/ImportPage.jsx`
- Modify: `src/styles.css`

> **Review amendment:** App routing is deferred to Task 7 so the intermediate commit stays buildable and no placeholder review view is needed.

- [ ] **Step 1: 创建导入页组件**

创建 `src/components/ImportPage.jsx`：

```jsx
import { useState } from 'react'
import { ArrowLeft, FileUp, ImagePlus, Sparkles } from 'lucide-react'
import { parsePdf, parseText, parseWord } from '../lib/parsers.js'
import { parseResumeWithAI } from '../lib/deepseek.js'

export default function ImportPage({ onParsed, onCancel }) {
  const [mode, setMode] = useState('text')
  const [sourceText, setSourceText] = useState('')
  const [file, setFile] = useState(null)
  const [photoDataUrl, setPhotoDataUrl] = useState('')
  const [busy, setBusy] = useState(false)

  const readPhoto = (event) => {
    const selected = event.target.files?.[0]
    if (!selected) return
    const reader = new FileReader()
    reader.onload = () => setPhotoDataUrl(reader.result)
    reader.readAsDataURL(selected)
  }

  const extract = async () => {
    setBusy(true)
    try {
      const text = file
        ? file.name.toLowerCase().endsWith('.pdf')
          ? await parsePdf(file)
          : await parseWord(file)
        : parseText(sourceText)
      if (!text) throw new Error('没有可解析的内容')
      const parsed = await parseResumeWithAI(text)
      onParsed({ ...parsed, basic: { ...parsed.basic, photoDataUrl } })
    } finally {
      setBusy(false)
    }
  }

  return (
    <main className="import-page">
      <button className="back-btn" onClick={onCancel}>
        <ArrowLeft size={17} />
        返回
      </button>
      <section className="import-panel">
        <div className="import-tabs" role="tablist">
          {['text', 'word', 'pdf'].map((item) => (
            <button
              key={item}
              className={mode === item ? 'active' : ''}
              onClick={() => setMode(item)}
            >
              {item === 'text' ? '粘贴文字' : item === 'word' ? 'Word' : 'PDF'}
            </button>
          ))}
        </div>
        {mode === 'text' ? (
          <textarea
            className="import-textarea"
            value={sourceText}
            onChange={(e) => setSourceText(e.target.value)}
            placeholder="粘贴客户发来的资料"
            rows={10}
          />
        ) : (
          <label className="upload-drop">
            <FileUp size={22} />
            <span>{file ? file.name : '选择 Word 或 PDF 文件'}</span>
            <input
              type="file"
              accept={mode === 'word' ? '.doc,.docx' : '.pdf'}
              onChange={(e) => setFile(e.target.files?.[0] || null)}
            />
          </label>
        )}
        <label className="photo-upload">
          <ImagePlus size={18} />
          <span>一寸照片</span>
          <input type="file" accept="image/*" onChange={readPhoto} />
        </label>
        {photoDataUrl && <img className="photo-preview" src={photoDataUrl} alt="一寸照片预览" />}
        <button className="btn btn-primary" disabled={busy} onClick={extract}>
          <Sparkles size={16} />
          {busy ? '解析中' : 'AI 解析'}
        </button>
      </section>
    </main>
  )
}
```

注意：`import-textarea`、`upload-drop`、`photo-upload`、`photo-preview` 样式在 Task 6 Step 3 中实现。

- [ ] **Step 2: 添加导入页样式**

在 `src/styles.css` 增加 `.import-page`、`.import-tabs`、`.upload-drop`、`.photo-preview` 等类，沿用现有 8px 圆角与按钮体系。

- [ ] **Step 3: 验证**

运行：`npm run build`
预期：构建成功。

- [ ] **Step 4: 提交**

```bash
git add src/components/ImportPage.jsx src/styles.css
git commit -m "feat: add resume import page"
```

---

## Task 7: 解析确认页

> **Review amendment:** The snippet below is a compact illustration. The committed implementation must cover all parsed modules (基本信息、教育、工作、项目、技能、证书、自我评价、客户需求), pending flags, photo preview, save to IndexedDB, and App wiring for `import` / `review` / `builder` views.

**Files:**
- Create: `src/components/ParseReview.jsx`
- Modify: `src/App.jsx`
- Modify: `src/styles.css`

> **Review amendment:** Task 7 is also responsible for wiring the `import` and `review` views into `App.jsx`.

- [ ] **Step 1: 创建解析确认页**

创建 `src/components/ParseReview.jsx`：

```jsx
import { useState } from 'react'
import { ArrowLeft, Check, Save } from 'lucide-react'
import { createBlankResume, setAtPath } from '../lib/resumeModel.js'
import { saveResume } from '../lib/idb.js'

export default function ParseReview({ parsed, onSave, onBack }) {
  const [draft, setDraft] = useState(parsed)
  const pending = new Set(parsed.pendingFlags || [])

  const getAtPath = (obj, dottedPath) =>
    dottedPath.split('.').reduce((acc, key) => (acc ? acc[key] : ''), obj)

  const updateField = (path, value) => {
    const next = structuredClone(draft)
    setAtPath(next, path, value)
    setDraft(next)
  }

  const save = async () => {
    const resume = {
      ...createBlankResume(),
      ...draft,
      id: draft.id || createBlankResume().id,
      title: draft.basic?.name ? `${draft.basic.name}的简历` : '未命名简历'
    }
    await saveResume(resume)
    onSave(resume)
  }

  const fields = [
    ['basic.name', '姓名'],
    ['basic.gender', '性别'],
    ['basic.birthday', '生日'],
    ['basic.headline', '目标职位'],
    ['basic.phone', '电话'],
    ['basic.email', '邮箱'],
    ['basic.location', '现居'],
    ['basic.website', '个人主页']
  ]

  return (
    <main className="review-page">
      <button className="back-btn" onClick={onBack}>
        <ArrowLeft size={17} />
        返回
      </button>
      <section className="review-panel">
        <header>
          <h2>确认解析结果</h2>
          <span>{pending.size} 项待确认</span>
        </header>
        <div className="review-grid">
          {fields.map(([path, label]) => (
            <label className="field" key={path}>
              <span>
                {label}
                {pending.has(path) && <em className="pending-chip">待确认</em>}
              </span>
              <input
                value={getAtPath(draft, path)}
                onChange={(e) => updateField(path, e.target.value)}
              />
            </label>
          ))}
        </div>
        <div className="review-section">
          <h3>项目经历</h3>
          {draft.projects.map((project, idx) => (
            <div className="review-project" key={idx}>
              <input
                placeholder="项目名称"
                value={project.name}
                onChange={(e) => updateField(`projects.${idx}.name`, e.target.value)}
              />
              <input
                placeholder="项目/作品网址"
                value={project.link}
                onChange={(e) => updateField(`projects.${idx}.link`, e.target.value)}
              />
            </div>
          ))}
        </div>
        <footer className="review-actions">
          <button className="btn btn-primary" onClick={save}>
            <Save size={16} />
            保存并进入编辑
          </button>
        </footer>
      </section>
    </main>
  )
}
```

`createBlankResume` 的 `id` 使用方式会在后续 Task 10 中统一调整为“新建时创建一次，解析页只补充数据”；本任务保持可运行。

- [ ] **Step 2: 接入 App 流程**

在 `src/App.jsx` 中，`review` 视图保存后进入 `builder`。

- [ ] **Step 3: 添加解析确认页样式**

在 `src/styles.css` 增加 `.review-grid`、`.pending-chip`、`.review-section`。

- [ ] **Step 4: 验证**

运行：`npm run build`
预期：构建成功。

- [ ] **Step 5: 提交**

```bash
git add src/components/ParseReview.jsx src/App.jsx src/styles.css
git commit -m "feat: add ai parse review page"
```

---

## Task 8: 三套 WPS 风格模板

> **Review amendment:** The committed implementation may differ from the sketch below. Requirements: three templates (`wps-blue`, `wps-classic`, `wps-design`), photo on all templates, project `link` rendered, job intention fields usable, inline editing preserved, and A4 preview/export styles consistent.

**Files:**
- Modify: `src/data/templates.js`
- Modify: `src/components/ResumeDocument.jsx`
- Modify: `src/styles.css`

- [ ] **Step 1: 更新模板注册表**

修改 `src/data/templates.js`：

```js
export const templates = [
  {
    id: 'wps-blue',
    name: '深蓝简约',
    category: '通用',
    accent: '#1E3A5F',
    soft: '#E9EEF5',
    photoPosition: 'left'
  },
  {
    id: 'wps-classic',
    name: '黑白商务',
    category: '商务',
    accent: '#111827',
    soft: '#F3F4F6',
    photoPosition: 'left'
  },
  {
    id: 'wps-design',
    name: '蓝白设计',
    category: '设计',
    accent: '#2563EB',
    soft: '#EFF6FF',
    photoPosition: 'right'
  }
]
```

- [ ] **Step 2: 更新模板渲染组件**

修改 `src/components/ResumeDocument.jsx`：

- 所有模板顶部展示 `basic.photoDataUrl`，照片裁剪为 `aspect-ratio: 25 / 35`
- `wps-blue`：照片左上，顶部个人信息横排，模块为教育、工作、项目、自我评价
- `wps-classic`：照片左上，模块为自我评价、相关技能、教育、工作、项目、荣誉证书
- `wps-design`：顶部 `PERSONAL RESUME`，照片右上，含求职意向、教育、自我介绍、荣誉奖项
- 项目条目展示 `link`，可点击
- 保持 `contentEditable` 在线编辑能力

- [ ] **Step 3: 更新模板样式**

在 `src/styles.css` 增加 `.wps-photo`、`.rv-job-intention`、`.sheet-wps-blue`、`.sheet-wps-classic`、`.sheet-wps-design` 等样式，A4 预览与打印保持一致。

- [ ] **Step 4: 验证**

运行：`npm run build`
预期：构建成功，三套模板切换无样式报错。

- [ ] **Step 5: 提交**

```bash
git add src/data/templates.js src/components/ResumeDocument.jsx src/styles.css
git commit -m "feat: add three wps style resume templates"
```

---

## Task 9: 编辑器升级

> **Review amendment:** The committed implementation may differ from the sketch. Required: new fields (性别、生日、照片、月薪、城市、期望月薪、求职类型、备注), pending banner, DeepSeek-backed section optimization with local fallback, and full-resume optimization built from per-section DeepSeek calls (or local fallback) with replace/replace-all behavior preserved.

**Files:**
- Modify: `src/components/Builder.jsx`
- Modify: `src/components/AiPanel.jsx`
- Modify: `src/styles.css`

- [ ] **Step 1: 补充新字段**

在 `Builder.jsx` 基本信息步骤增加：性别、生日、照片上传；客户需求步骤增加：城市、期望月薪、求职类型、备注；工作经历增加月薪字段；项目经历展示并编辑 `link`。

```jsx
const readPhoto = (event) => {
  const file = event.target.files?.[0]
  if (!file) return
  const reader = new FileReader()
  reader.onload = () => updateField('basic.photoDataUrl', reader.result)
  reader.readAsDataURL(file)
}

<label className="field">
  <span>一寸照片</span>
  <input type="file" accept="image/*" onChange={readPhoto} />
</label>
{resume.basic.photoDataUrl && (
  <img className="photo-preview" src={resume.basic.photoDataUrl} alt="一寸照片预览" />
)}
```

- [ ] **Step 2: 接入待确认提示**

在编辑器顶部展示 `resume.pendingFlags` 数量；点击后滚动到对应字段，并在字段旁显示“待确认”标签。

```jsx
{resume.pendingFlags.length > 0 && (
  <button
    className="pending-banner"
    onClick={() => document.querySelector('[data-pending]')?.scrollIntoView({ behavior: 'smooth' })}
  >
    {resume.pendingFlags.length} 项内容待确认
  </button>
)}
```

- [ ] **Step 3: 替换本地 AI 引擎**

将 `aiEngine.js` 的调用替换为 `optimizeWithAI`；失败时回退到本地演示结果，并在 AI 面板显示提示。

- [ ] **Step 4: 更新 AI 面板**

`AiPanel.jsx` 支持显示“AI 请求失败，已使用本地演示结果”的状态，其余交互保持不变。

- [ ] **Step 5: 验证**

运行：`npm run build`
预期：构建成功。

- [ ] **Step 6: 提交**

```bash
git add src/components/Builder.jsx src/components/AiPanel.jsx src/styles.css
git commit -m "feat: upgrade builder with new fields and ai integration"
```

---

## Task 10: 首页与数据源切换

> **Review amendment:** The committed implementation may differ from the sketch. Required: App loads resumes from IndexedDB on startup, migrates existing localStorage rows into IndexedDB once, stops writing the full resume list to localStorage, removes automatic sample seeding, and keeps create/update/delete/duplicate working through IndexedDB.

**Files:**
- Modify: `src/components/Dashboard.jsx`
- Modify: `src/App.jsx`
- Modify: `src/main.jsx`

- [ ] **Step 1: Dashboard 改为 IndexedDB**

修改 `Dashboard.jsx`，删除 localStorage 依赖；从 `listResumes` 读取列表，新建按钮进入 `import` 视图。

- [ ] **Step 2: 接入复制与删除**

复制调用 `duplicateResume`，删除调用 `deleteResume` 并刷新列表。

- [ ] **Step 3: 移除示例数据自动生成**

修改 `src/main.jsx` 或 `App.jsx`，首次打开不自动创建示例简历；空列表显示“创建第一份”的空状态。

- [ ] **Step 4: 验证**

运行：`npm run build`
预期：构建成功。

- [ ] **Step 5: 提交**

```bash
git add src/components/Dashboard.jsx src/App.jsx src/main.jsx
git commit -m "feat: switch dashboard to indexeddb"
```

---

## Task 11: PDF 导出验证

**Files:**
- Modify: `src/lib/exporters.js`
- Modify: `src/styles.css`

- [ ] **Step 1: 确认导出节点使用当前模板与照片**

检查 `Builder.jsx` 中隐藏导出节点的 `ResumeDocument` 传入了 `resume` 与 `templateId`，确保 `photoDataUrl` 会随导出渲染。

- [ ] **Step 2: 验证 A4 分页**

修改 `exporters.js` 中 `html2pdf` 配置：

```js
const options = {
  margin: 0,
  filename: safeFilename(title),
  image: { type: 'jpeg', quality: 0.98 },
  html2canvas: { scale: 2, useCORS: true, backgroundColor: '#ffffff' },
  jsPDF: { unit: 'mm', format: 'a4', orientation: 'portrait' },
  pagebreak: { mode: ['css', 'legacy'] }
}
```

- [ ] **Step 3: 手动验证**

运行：`npm run dev`
打开 `http://localhost:5173`，导入资料、生成简历、导出 PDF。
预期：PDF 为 A4，三套模板照片、项目链接、求职意向均正常显示，无内容重叠。

- [ ] **Step 4: 提交**

```bash
git add src/lib/exporters.js src/styles.css
git commit -m "fix: verify a4 pdf export with photos and links"
```

---

## Task 12: 全流程联调与文档

**Files:**
- Create: `README.md`
- Modify: `src/styles.css`

- [ ] **Step 1: 运行全部测试**

运行：`npm test`
预期：所有测试 PASS。

- [ ] **Step 2: 运行构建**

运行：`npm run build`
预期：构建成功，无报错。

- [ ] **Step 3: 手动全流程验证**

使用真实 Word、PDF、文字各一份，验证：

1. 导入成功并解析
2. 待确认标记出现
3. 照片上传成功
4. 三套模板可切换
5. 单段/全文 AI 优化可回填
6. 客户列表可保存、复制、删除
7. PDF 导出正常

- [ ] **Step 4: 编写 README**

创建 `README.md`，写明本地运行方式、DeepSeek Key 配置、目录结构、测试命令。

- [ ] **Step 5: 最终提交**

```bash
git add README.md src
git commit -m "docs: finalize local resume studio"
```

---

## 自检结果

- 设计文档中的资料导入、AI 解析、待确认、照片、三套模板、项目网址、客户列表、PDF 导出均有对应任务
- 未包含云端部署、登录、分享链接，符合已确认的非目标
- 所有引用函数名在对应任务中定义，无 TBD 占位
- 真实 DeepSeek Key 只写入 `.env.local` 的 `VITE_DEEPSEEK_API_KEY`，本机私有工具允许 Key 在本地前端可见；计划文档不包含 Key
