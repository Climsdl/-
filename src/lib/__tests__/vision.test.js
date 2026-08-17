import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { analyzeJdImage } from '../vision.js'

describe('analyzeJdImage', () => {
  beforeEach(() => {
    vi.stubEnv('VITE_ZHIPU_API_KEY', 'test-key')
    vi.stubGlobal('fetch', vi.fn())
  })

  afterEach(() => {
    vi.unstubAllEnvs()
    vi.unstubAllGlobals()
  })

  it('calls the zhipu proxy and returns the recognized text', async () => {
    fetch.mockResolvedValue({
      ok: true,
      json: async () => ({
        choices: [{ message: { content: '岗位名称：产品经理' } }]
      })
    })
    const result = await analyzeJdImage('data:image/png;base64,abc')
    expect(result).toBe('岗位名称：产品经理')
    expect(fetch).toHaveBeenCalledWith('/api/zhipu/chat/completions', expect.any(Object))
    const request = fetch.mock.calls[0][1]
    expect(request.headers.Authorization).toBe('Bearer test-key')
    const body = JSON.parse(request.body)
    expect(body.model).toBe('glm-4v-plus')
  })

  it('throws a clear error when the zhipu key is missing', async () => {
    vi.stubEnv('VITE_ZHIPU_API_KEY', '')
    await expect(analyzeJdImage('data:image/png;base64,abc')).rejects.toThrow(/API Key/)
  })
})
