import { describe, expect, it } from 'vitest'
import { parseText } from '../parsers.js'

describe('parsers', () => {
  it('normalizes pasted text', () => {
    const text = '  姓名：张三\n电话：13800000000\n\n教育经历：清华大学'
    const result = parseText(text)
    expect(result).toContain('姓名：张三')
    expect(result).toContain('教育经历：清华大学')
  })
})
