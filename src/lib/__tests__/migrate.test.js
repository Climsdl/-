import 'fake-indexeddb/auto'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { listResumes, saveResume } from '../idb.js'
import { hydrateResumes } from '../migrate.js'
import { createBlankResume } from '../resumeModel.js'

function mockLocalStorage(initial = {}) {
  const store = { ...initial }
  return {
    getItem: (key) => (key in store ? store[key] : null),
    setItem: (key, value) => {
      store[key] = String(value)
    },
    removeItem: (key) => {
      delete store[key]
    }
  }
}

async function resetDb() {
  await new Promise((resolve, reject) => {
    const request = indexedDB.deleteDatabase('jianli-ai')
    request.onsuccess = () => resolve()
    request.onerror = () => reject(request.error)
    request.onblocked = () => reject(new Error('database deletion blocked'))
  })
}

const STORAGE_KEY = 'jianli-ai-resumes-v1'

describe('hydrateResumes', () => {
  beforeEach(resetDb)
  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('migrates localStorage rows into indexeddb once and clears the legacy key', async () => {
    const local = createBlankResume({ title: '旧客户' })
    vi.stubGlobal('localStorage', mockLocalStorage({ [STORAGE_KEY]: JSON.stringify([local]) }))
    const rows = await hydrateResumes()
    expect(rows).toHaveLength(1)
    expect(await listResumes()).toHaveLength(1)
    expect(localStorage.getItem(STORAGE_KEY)).toBeNull()
  })

  it('skips malformed legacy rows and migrates valid ones', async () => {
    const valid = createBlankResume({ title: '有效客户' })
    vi.stubGlobal(
      'localStorage',
      mockLocalStorage({
        [STORAGE_KEY]: JSON.stringify([
          { id: 'missing-fields' },
          { id: 'nested-bad', basic: {}, experience: [{ company: 'X' }] },
          valid
        ])
      })
    )
    const rows = await hydrateResumes()
    expect(rows).toHaveLength(2)
    const nested = rows.find((row) => row.id === 'nested-bad')
    expect(nested.experience[0].bullets).toEqual([''])
    const migratedValid = rows.find((row) => row.title === '有效客户')
    expect(migratedValid.basic.name).toBe('')
    expect(localStorage.getItem(STORAGE_KEY)).toBeNull()
  })

  it('keeps indexeddb rows and migrates missing localStorage rows', async () => {
    const idbResume = createBlankResume({ title: 'IDB 客户' })
    const localResume = createBlankResume({ title: '本地客户' })
    await saveResume(idbResume)
    vi.stubGlobal('localStorage', mockLocalStorage({ [STORAGE_KEY]: JSON.stringify([localResume]) }))
    const rows = await hydrateResumes()
    expect(rows.map((row) => row.title).sort()).toEqual(['IDB 客户', '本地客户'].sort())
    expect(localStorage.getItem(STORAGE_KEY)).toBeNull()
  })

  it('returns an empty list when both stores are empty', async () => {
    vi.stubGlobal('localStorage', mockLocalStorage())
    expect(await hydrateResumes()).toEqual([])
  })
})
