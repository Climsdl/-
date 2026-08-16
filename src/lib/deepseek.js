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
