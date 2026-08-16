import 'fake-indexeddb/auto'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { clearAllResumes, deleteResume, duplicateResume, getResume, listResumes, saveResume } from '../idb.js'
import { createBlankResume } from '../resumeModel.js'

async function resetDb() {
  await new Promise((resolve, reject) => {
    const request = indexedDB.deleteDatabase('jianli-ai')
    request.onsuccess = () => resolve()
    request.onerror = () => reject(request.error)
    request.onblocked = () => reject(new Error('database deletion blocked'))
  })
}

describe('idb', () => {
  beforeEach(resetDb)
  afterEach(() => vi.useRealTimers())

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
    const storedCopy = await getResume(copy.id)
    expect(copy.id).not.toBe(resume.id)
    expect(storedCopy.title).toBe('客户B 副本')
  })

  it('lists resumes by updatedAt descending', async () => {
    vi.useFakeTimers({ toFake: ['Date'] })
    vi.setSystemTime(1000)
    await saveResume(createBlankResume({ title: '旧客户' }))
    vi.setSystemTime(2000)
    await saveResume(createBlankResume({ title: '新客户' }))
    const list = await listResumes()
    expect(list.map((item) => item.title)).toEqual(['新客户', '旧客户'])
  })

  it('refreshes updatedAt when saving an existing resume', async () => {
    vi.useFakeTimers({ toFake: ['Date'] })
    vi.setSystemTime(1000)
    const resume = createBlankResume({ title: '客户' })
    await saveResume(resume)
    vi.setSystemTime(9000)
    await saveResume(resume)
    const stored = await getResume(resume.id)
    expect(stored.updatedAt).toBe(9000)
  })

  it('clears all resumes', async () => {
    await saveResume(createBlankResume({ title: '客户A' }))
    await saveResume(createBlankResume({ title: '客户B' }))
    await clearAllResumes()
    expect(await listResumes()).toHaveLength(0)
  })
})
