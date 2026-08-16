import { beforeEach, describe, expect, it, vi } from 'vitest'
import { optimizeWithAI, parseResumeWithAI } from '../deepseek.js'

describe('deepseek', () => {
  beforeEach(() => {
    vi.stubGlobal('fetch', vi.fn())
  })

  it('calls the local proxy and returns parsed fields', async () => {
    fetch.mockResolvedValue({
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
    })
    const result = await parseResumeWithAI('姓名：张三')
    expect(result.basic.name).toBe('张三')
    expect(result.pendingFlags).toContain('basic.summary')
    expect(result.id).toBeTruthy()
    expect(fetch).toHaveBeenCalledWith('/api/deepseek/chat/completions', expect.any(Object))
  })

  it('normalizes incomplete AI output', async () => {
    fetch.mockResolvedValue({
      ok: true,
      json: async () => ({
        choices: [{ message: { content: JSON.stringify({ basic: { name: '李四' } }) } }]
      })
    })
    const result = await parseResumeWithAI('不完整资料')
    expect(result.basic.name).toBe('李四')
    expect(result.basic.email).toBe('')
    expect(result.projects).toEqual([])
    expect(result.pendingFlags).toEqual([])
    expect(result.target.jobType).toBe('全职')
  })

  it('throws a useful error for non-ok responses', async () => {
    fetch.mockResolvedValue({
      ok: false,
      status: 401,
      json: async () => ({ error: { message: 'bad key' } })
    })
    await expect(parseResumeWithAI('资料')).rejects.toThrow(/bad key/)
  })

  it('rejects malformed JSON', async () => {
    fetch.mockResolvedValue({
      ok: true,
      json: async () => ({
        choices: [{ message: { content: 'not json at all' } }]
      })
    })
    await expect(parseResumeWithAI('资料')).rejects.toThrow(/无法解析/)
  })

  it('optimizes a section with the section kind in the prompt', async () => {
    fetch.mockResolvedValue({
      ok: true,
      json: async () => ({
        choices: [{ message: { content: '优化后的内容' } }]
      })
    })
    const result = await optimizeWithAI({
      kind: 'experience',
      text: '负责产品',
      resume: { target: { role: '产品经理', industry: 'SaaS', jd: '增长' } }
    })
    expect(result).toBe('优化后的内容')
    const request = fetch.mock.calls[0][1]
    const body = JSON.parse(request.body)
    expect(body.messages[0].content).toContain('优化板块：experience')
  })
})
