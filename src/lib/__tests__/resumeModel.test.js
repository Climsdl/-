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
