import { describe, expect, it } from 'vitest'
import { parseText, parseWord } from '../parsers.js'

describe('parsers', () => {
  it('normalizes pasted text', () => {
    const text = '  姓名：张三\n电话：13800000000\n\n教育经历：清华大学'
    const result = parseText(text)
    expect(result).toContain('姓名：张三')
    expect(result).toContain('教育经历：清华大学')
  })

  it('normalizes line endings and full-width spaces exactly', () => {
    expect(parseText('\u3000a\r\nb\u3000 ')).toBe('a\nb')
  })

  it('returns empty string for blank input', () => {
    expect(parseText('   \u3000 \r\n')).toBe('')
  })

  it('rejects legacy doc files with a clear message', async () => {
    await expect(parseWord({ name: 'a.doc' })).rejects.toThrow(/docx/)
  })
})
