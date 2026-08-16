import { uid } from './resumeModel.js'

const DB_NAME = 'jianli-ai'
const STORE = 'resumes'

function openDb() {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, 1)
    request.onupgradeneeded = () => {
      const db = request.result
      if (!db.objectStoreNames.contains(STORE)) {
        db.createObjectStore(STORE, { keyPath: 'id' })
      }
    }
    request.onsuccess = () => resolve(request.result)
    request.onerror = () => reject(request.error)
  })
}

function requestResult(request) {
  return new Promise((resolve, reject) => {
    request.onsuccess = () => resolve(request.result)
    request.onerror = () => reject(request.error)
  })
}

function transactionDone(tx) {
  return new Promise((resolve, reject) => {
    tx.oncomplete = () => resolve()
    tx.onerror = () => reject(tx.error)
    tx.onabort = () => reject(tx.error)
  })
}

async function withStore(mode, fn) {
  const db = await openDb()
  try {
    const tx = db.transaction(STORE, mode)
    const store = tx.objectStore(STORE)
    const result = fn(store)
    await transactionDone(tx)
    return result
  } finally {
    db.close()
  }
}

export async function listResumes() {
  return withStore('readonly', (store) => {
    const rows = []
    const cursorRequest = store.openCursor()
    cursorRequest.onsuccess = () => {
      const cursor = cursorRequest.result
      if (cursor) {
        rows.push(cursor.value)
        cursor.continue()
      }
    }
    return rows
  }).then((rows) => rows.sort((a, b) => b.updatedAt - a.updatedAt))
}

export async function getResume(id) {
  const db = await openDb()
  try {
    const tx = db.transaction(STORE, 'readonly')
    const store = tx.objectStore(STORE)
    const value = await requestResult(store.get(id))
    await transactionDone(tx)
    return value ?? null
  } finally {
    db.close()
  }
}

export async function saveResume(resume) {
  const db = await openDb()
  try {
    const tx = db.transaction(STORE, 'readwrite')
    const store = tx.objectStore(STORE)
    await requestResult(store.put({ ...resume, updatedAt: Date.now() }))
    await transactionDone(tx)
  } finally {
    db.close()
  }
}

export async function deleteResume(id) {
  const db = await openDb()
  try {
    const tx = db.transaction(STORE, 'readwrite')
    const store = tx.objectStore(STORE)
    await requestResult(store.delete(id))
    await transactionDone(tx)
  } finally {
    db.close()
  }
}

export async function clearAllResumes() {
  const db = await openDb()
  try {
    const tx = db.transaction(STORE, 'readwrite')
    const store = tx.objectStore(STORE)
    await requestResult(store.clear())
    await transactionDone(tx)
  } finally {
    db.close()
  }
}

export async function duplicateResume(id) {
  const source = await getResume(id)
  if (!source) return null
  const copy = structuredClone(source)
  copy.id = uid()
  copy.title = `${source.title || '未命名简历'} 副本`
  copy.updatedAt = Date.now()
  await saveResume(copy)
  return copy
}
