export function uid() {
  return `r_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`
}

const STORAGE_KEY = 'jianli-ai-resumes-v1'

export function loadResumes() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return []
    const parsed = JSON.parse(raw)
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

export function saveResumes(resumes) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(resumes))
  } catch {
    // localStorage unavailable
  }
}

export function clearStoredResumes() {
  try {
    localStorage.removeItem(STORAGE_KEY)
  } catch {
    // localStorage unavailable
  }
}
