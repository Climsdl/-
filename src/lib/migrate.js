import { listResumes, saveResume } from './idb.js'
import { createBlankResume } from './resumeModel.js'
import { clearStoredResumes, loadResumes } from './storage.js'

function normalizeLegacyRow(row) {
  if (!row || typeof row !== 'object' || !row.id || !row.basic || typeof row.basic !== 'object') {
    return null
  }
  const blank = createBlankResume()
  return {
    ...blank,
    ...row,
    id: row.id,
    basic: { ...blank.basic, ...(row.basic || {}) },
    education: Array.isArray(row.education) && row.education.length ? row.education : blank.education,
    experience: Array.isArray(row.experience) && row.experience.length ? row.experience : blank.experience,
    projects: Array.isArray(row.projects) && row.projects.length ? row.projects : blank.projects,
    skills: Array.isArray(row.skills) && row.skills.length ? row.skills : blank.skills,
    certificates: Array.isArray(row.certificates) && row.certificates.length ? row.certificates : blank.certificates,
    target: { ...blank.target, ...(row.target || {}) },
    pendingFlags: Array.isArray(row.pendingFlags) ? row.pendingFlags : []
  }
}

export async function hydrateResumes() {
  const idbRows = await listResumes()
  const localRows = loadResumes().map(normalizeLegacyRow).filter(Boolean)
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
