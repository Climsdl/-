import { listResumes, saveResume } from './idb.js'
import { clearStoredResumes, loadResumes } from './storage.js'

export async function hydrateResumes() {
  const idbRows = await listResumes()
  const localRows = loadResumes()
  if (idbRows.length > 0) {
    const idbIds = new Set(idbRows.map((row) => row.id))
    const missing = localRows.filter((row) => !idbIds.has(row.id))
    for (const row of missing) {
      await saveResume(row)
    }
    clearStoredResumes()
    return listResumes()
  }
  if (localRows.length > 0) {
    for (const row of localRows) {
      await saveResume(row)
    }
    clearStoredResumes()
    return localRows
  }
  return []
}
