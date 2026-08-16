import { describe, expect, it } from 'vitest'
import { createBlankResume, markPending, clearPending, setAtPath } from '../resumeModel.js'

describe('resumeModel', () => {
  it('creates a blank resume with required sections', () => {
    const resume = createBlankResume()
    expect(resume).toMatchObject({
      templateId: 'wps-blue',
      basic: {
        gender: '',
        birthday: '',
        photoDataUrl: '',
        summary: '',
        website: ''
      },
      experience: [{ salary: '', bullets: [''] }],
      projects: [{ link: '' }],
      certificates: [''],
      target: {
        city: '',
        salary: '',
        jobType: '全职',
        notes: ''
      },
      pendingFlags: []
    })
    expect(resume.education).toHaveLength(1)
    expect(resume.experience).toHaveLength(1)
    expect(resume.projects).toHaveLength(1)
    expect(resume.skills).toHaveLength(1)
  })

  it('marks and clears pending fields', () => {
    const resume = createBlankResume()
    markPending(resume, 'experience.0.bullets.0')
    expect(resume.pendingFlags).toContain('experience.0.bullets.0')
    clearPending(resume, 'experience.0.bullets.0')
    expect(resume.pendingFlags).not.toContain('experience.0.bullets.0')
  })

  it('marks a pending field only once', () => {
    const resume = createBlankResume()
    markPending(resume, 'experience.0.bullets.0')
    markPending(resume, 'experience.0.bullets.0')
    expect(resume.pendingFlags).toEqual(['experience.0.bullets.0'])
  })

  it('sets values at dotted paths', () => {
    const resume = createBlankResume()
    setAtPath(resume, 'basic.name', '张三')
    setAtPath(resume, 'experience.0.company', '云帆科技')
    setAtPath(resume, 'experience.0.bullets.0', '主导产品规划')
    setAtPath(resume, 'certificates.0', 'PMP')
    expect(resume.basic.name).toBe('张三')
    expect(resume.experience[0].company).toBe('云帆科技')
    expect(resume.experience[0].bullets[0]).toBe('主导产品规划')
    expect(resume.certificates[0]).toBe('PMP')
  })

  it('throws when an intermediate path is missing', () => {
    const resume = createBlankResume()
    expect(() => setAtPath(resume, 'missing.deep.value', 1)).toThrow()
  })
})
