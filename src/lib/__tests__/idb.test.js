import 'fake-indexeddb/auto'
import { beforeEach, describe, expect, it } from 'vitest'
import { listResumes, saveResume, getResume, deleteResume, duplicateResume } from '../idb.js'
import { createBlankResume } from '../resumeModel.js'

describe('idb', () => {
  beforeEach(async () => {
    indexedDB.deleteDatabase('jianli-ai')
  })

  it('saves and lists resumes', async () => {
    const resume = createBlankResume({ title: '测试客户' })
    await saveResume(resume)
    const list = await listResumes()
    expect(list[0].title).toBe('测试客户')
  })

  it('gets and deletes a resume', async () => {
    const resume = createBlankResume({ title: '客户A' })
    await saveResume(resume)
    const found = await getResume(resume.id)
    expect(found.title).toBe('客户A')
    await deleteResume(resume.id)
    expect(await getResume(resume.id)).toBeNull()
  })

  it('duplicates a resume', async () => {
    const resume = createBlankResume({ title: '客户B' })
    await saveResume(resume)
    const copy = await duplicateResume(resume.id)
    expect(copy.id).not.toBe(resume.id)
    expect(copy.title).toBe('客户B 副本')
  })
})
