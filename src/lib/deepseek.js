import { uid } from './resumeModel.js'
import { buildOptimizePrompt, buildParsePrompt } from './prompts.js'

async function chat(prompt, temperature = 0.2) {
  const apiKey = import.meta.env.VITE_DEEPSEEK_API_KEY
  if (!apiKey) {
    throw new Error('未配置 DeepSeek API Key，请检查 .env.local')
  }
  const response = await fetch('/api/deepseek/chat/completions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${apiKey}`
    },
    body: JSON.stringify({
      model: 'deepseek-chat',
      temperature,
      messages: [{ role: 'user', content: prompt }]
    })
  })
  if (!response.ok) {
    let detail = ''
    try {
      const body = await response.json()
      detail = body?.error?.message || ''
    } catch {
      detail = ''
    }
    throw new Error(`DeepSeek 请求失败：${response.status}${detail ? `：${detail}` : ''}`)
  }
  const data = await response.json()
  return data.choices?.[0]?.message?.content || ''
}

function extractJson(text) {
  const cleaned = String(text).replace(/```json|```/g, '').trim()
  const start = cleaned.indexOf('{')
  if (start === -1) throw new Error('AI 返回内容无法解析')
  let depth = 0
  let inString = false
  let escaped = false
  for (let i = start; i < cleaned.length; i += 1) {
    const char = cleaned[i]
    if (inString) {
      if (escaped) {
        escaped = false
      } else if (char === '\\') {
        escaped = true
      } else if (char === '"') {
        inString = false
      }
      continue
    }
    if (char === '"') {
      inString = true
    } else if (char === '{') {
      depth += 1
    } else if (char === '}') {
      depth -= 1
      if (depth === 0) {
        return JSON.parse(cleaned.slice(start, i + 1))
      }
    }
  }
  throw new Error('AI 返回内容无法解析')
}

function normalizeParsed(raw) {
  const safe = raw && typeof raw === 'object' ? raw : {}
  const basic = {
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
    photoDataUrl: '',
    ...(safe.basic || {})
  }
  const education = Array.isArray(safe.education)
    ? safe.education.map((item) => ({
        id: uid(),
        school: item?.school || '',
        degree: item?.degree || '',
        major: item?.major || '',
        start: item?.start || '',
        end: item?.end || '',
        gpa: item?.gpa || '',
        note: item?.note || ''
      }))
    : []
  const experience = Array.isArray(safe.experience)
    ? safe.experience.map((item) => ({
        id: uid(),
        company: item?.company || '',
        role: item?.role || '',
        location: item?.location || '',
        start: item?.start || '',
        end: item?.end || '',
        salary: item?.salary || '',
        bullets: Array.isArray(item?.bullets) ? item.bullets : ['']
      }))
    : []
  const projects = Array.isArray(safe.projects)
    ? safe.projects.map((item) => ({
        id: uid(),
        name: item?.name || '',
        role: item?.role || '',
        start: item?.start || '',
        end: item?.end || '',
        link: item?.link || '',
        bullets: Array.isArray(item?.bullets) ? item.bullets : ['']
      }))
    : []
  const skills = Array.isArray(safe.skills)
    ? safe.skills.map((item) => ({
        id: uid(),
        name: item?.name || '',
        level: item?.level == null ? 80 : Math.max(0, Math.min(100, Number(item.level) || 0))
      }))
    : []
  const certificates = Array.isArray(safe.certificates)
    ? safe.certificates.map((item) => String(item || ''))
    : []
  const languages = Array.isArray(safe.languages)
    ? safe.languages.map((item) => String(item || ''))
    : []

  return {
    id: uid(),
    title: basic.name ? `${basic.name}的简历` : '未命名简历',
    templateId: 'wps-blue',
    updatedAt: Date.now(),
    basic,
    education: education.length ? education : [],
    experience: experience.length ? experience : [],
    projects: projects.length ? projects : [],
    skills: skills.length ? skills : [],
    certificates,
    languages,
    evaluation: safe.evaluation || '',
    target: {
      role: safe.target?.role || '',
      industry: safe.target?.industry || '',
      city: safe.target?.city || '',
      salary: safe.target?.salary || '',
      jobType: safe.target?.jobType || '全职',
      jd: safe.target?.jd || '',
      jdImageDataUrl: safe.target?.jdImageDataUrl || '',
      notes: safe.target?.notes || ''
    },
    pendingFlags: Array.isArray(safe.pendingFlags) ? safe.pendingFlags : []
  }
}

export async function parseResumeWithAI(sourceText) {
  const content = await chat(buildParsePrompt(sourceText))
  return normalizeParsed(extractJson(content))
}

export async function optimizeWithAI({ kind, text, resume }) {
  const prompt = buildOptimizePrompt(kind, text, resume.target)
  const content = await chat(prompt, 0.4)
  return content.trim()
}
