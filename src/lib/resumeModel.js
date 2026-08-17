export function uid() {
  return `r_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`
}

export function createBlankResume(overrides = {}) {
  return {
    id: uid(),
    title: '未命名简历',
    templateId: 'wps-blue',
    updatedAt: Date.now(),
    basic: {
      name: '',
      gender: '',
      birthday: '',
      headline: '',
      phone: '',
      email: '',
      location: '',
      years: '',
      website: '',
      summary: '',
      photoDataUrl: ''
    },
    education: [
      { id: uid(), school: '', degree: '', major: '', start: '', end: '', gpa: '', note: '' }
    ],
    experience: [
      { id: uid(), company: '', role: '', location: '', start: '', end: '', salary: '', bullets: [''] }
    ],
    projects: [
      { id: uid(), name: '', role: '', start: '', end: '', link: '', bullets: [''] }
    ],
    skills: [
      { id: uid(), name: '', level: 80 }
    ],
    certificates: [''],
    languages: [''],
    evaluation: '',
    target: {
      role: '',
      industry: '',
      city: '',
      salary: '',
      jobType: '全职',
      jd: '',
      jdImageDataUrl: '',
      notes: ''
    },
    pendingFlags: [],
    ...overrides
  }
}

export function markPending(resume, path) {
  if (!resume.pendingFlags.includes(path)) {
    resume.pendingFlags.push(path)
  }
  return resume
}

export function clearPending(resume, path) {
  resume.pendingFlags = resume.pendingFlags.filter((item) => item !== path)
  return resume
}

export function setAtPath(obj, dottedPath, value) {
  const parts = dottedPath.split('.')
  let target = obj
  for (let i = 0; i < parts.length - 1; i += 1) {
    target = target[parts[i]]
  }
  target[parts[parts.length - 1]] = value
  return obj
}
