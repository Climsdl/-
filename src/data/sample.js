import { createBlankResume } from '../lib/resumeModel.js'

export function createResume(overrides = {}) {
  const blank = createBlankResume({ title: '未命名简历', templateId: 'wps-blue' })
  return {
    ...blank,
    ...overrides,
    id: overrides.id || blank.id,
    basic: { ...blank.basic, ...(overrides.basic || {}) },
    target: { ...blank.target, ...(overrides.target || {}) }
  }
}
