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
