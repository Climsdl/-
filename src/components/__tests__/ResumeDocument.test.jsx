import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { createBlankResume, uid } from '../../lib/resumeModel.js'
import ResumeDocument from '../ResumeDocument.jsx'

function resumeWithLinkOnly() {
  const resume = createBlankResume()
  resume.projects = [
    {
      id: uid(),
      name: '',
      role: '',
      start: '',
      end: '',
      link: 'https://example.com/portfolio',
      bullets: ['']
    }
  ]
  return resume
}

describe('ResumeDocument', () => {
  it('renders link-only projects on wps-blue', () => {
    const html = renderToStaticMarkup(
      <ResumeDocument resume={resumeWithLinkOnly()} templateId="wps-blue" />
    )
    expect(html).toContain('项目经历')
    expect(html).toContain('https://example.com/portfolio')
  })

  it('renders link-only projects on wps-classic', () => {
    const html = renderToStaticMarkup(
      <ResumeDocument resume={resumeWithLinkOnly()} templateId="wps-classic" />
    )
    expect(html).toContain('项目经历')
    expect(html).toContain('https://example.com/portfolio')
  })

  it('renders project links and job intention on wps-design', () => {
    const resume = resumeWithLinkOnly()
    resume.target = { role: '设计师', city: '广州', salary: '15k', jobType: '全职' }
    const html = renderToStaticMarkup(
      <ResumeDocument resume={resume} templateId="wps-design" />
    )
    expect(html).toContain('项目经历')
    expect(html).toContain('https://example.com/portfolio')
    expect(html).toContain('设计师')
    expect(html).toContain('广州')
    expect(html).toContain('15k')
    expect(html).toContain('全职')
  })

  it('falls back to wps-blue for unknown template ids', () => {
    const html = renderToStaticMarkup(
      <ResumeDocument resume={createBlankResume()} templateId="classic" />
    )
    expect(html).toContain('sheet-wps-blue')
  })

  it('renders the photo when photoDataUrl is present', () => {
    const resume = createBlankResume()
    resume.basic.photoDataUrl = 'data:image/png;base64,abc'
    const html = renderToStaticMarkup(
      <ResumeDocument resume={resume} templateId="wps-blue" />
    )
    expect(html).toContain('data:image/png;base64,abc')
  })
})
