import { listResumes, saveResume } from './idb.js'
import { createBlankResume, uid } from './resumeModel.js'
import { clearStoredResumes, loadResumes } from './storage.js'

function normalizeEducation(item) {
  if (!item || typeof item !== 'object') return null
  return {
    school: '',
    degree: '',
    major: '',
    start: '',
    end: '',
    gpa: '',
    note: '',
    ...item,
    id: item.id || uid()
  }
}

function normalizeExperience(item) {
  if (!item || typeof item !== 'object') return null
  return {
    company: '',
    role: '',
    location: '',
    start: '',
    end: '',
    salary: '',
    bullets: [''],
    ...item,
    id: item.id || uid(),
    bullets: Array.isArray(item.bullets) ? item.bullets : ['']
  }
}

function normalizeProject(item) {
  if (!item || typeof item !== 'object') return null
  return {
    name: '',
    role: '',
    start: '',
    end: '',
    link: '',
    bullets: [''],
    ...item,
    id: item.id || uid(),
    bullets: Array.isArray(item.bullets) ? item.bullets : ['']
  }
}

function normalizeSkill(item) {
  if (!item || typeof item !== 'object') return null
  const rawLevel = Number(item.level)
  return {
    name: '',
    level: 80,
    ...item,
    id: item.id || uid(),
    level: Number.isFinite(rawLevel) ? Math.max(0, Math.min(100, rawLevel)) : 80
  }
}

function normalizeList(items, normalize, fallback) {
  const list = Array.isArray(items) ? items.map(normalize).filter(Boolean) : []
  return list.length ? list : fallback
}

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
    education: normalizeList(row.education, normalizeEducation, blank.education),
    experience: normalizeList(row.experience, normalizeExperience, blank.experience),
    projects: normalizeList(row.projects, normalizeProject, blank.projects),
    skills: normalizeList(row.skills, normalizeSkill, blank.skills),
    certificates: (() => {
      const list = Array.isArray(row.certificates)
        ? row.certificates.map((item) => String(item || '')).filter(Boolean)
        : []
      return list.length ? list : blank.certificates
    })(),
    languages: (() => {
      const list = Array.isArray(row.languages)
        ? row.languages.map((item) => String(item || '')).filter(Boolean)
        : []
      return list.length ? list : blank.languages
    })(),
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
