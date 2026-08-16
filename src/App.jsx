import { useEffect, useState } from 'react'
import Builder from './components/Builder.jsx'
import Dashboard from './components/Dashboard.jsx'
import ImportPage from './components/ImportPage.jsx'
import ParseReview from './components/ParseReview.jsx'
import { createResume } from './data/sample.js'
import { deleteResume, listResumes, saveResume } from './lib/idb.js'
import { uid } from './lib/resumeModel.js'
import { clearStoredResumes, loadResumes } from './lib/storage.js'

export default function App() {
  const [resumes, setResumes] = useState(() => loadResumes())
  const [activeId, setActiveId] = useState(null)
  const [view, setView] = useState('dashboard')
  const [parsed, setParsed] = useState(null)

  useEffect(() => {
    let cancelled = false
    ;(async () => {
      const idbRows = await listResumes()
      if (cancelled) return
      if (idbRows.length > 0) {
        clearStoredResumes()
        setResumes(idbRows)
        return
      }
      const localRows = loadResumes()
      if (localRows.length > 0) {
        for (const row of localRows) {
          await saveResume(row)
        }
        clearStoredResumes()
        if (!cancelled) setResumes(localRows)
      }
    })()
    return () => {
      cancelled = true
    }
  }, [])

  const activeResume = resumes.find((r) => r.id === activeId) || null

  const handleCreate = (templateId) => {
    const resume = createResume({ templateId: templateId || 'wps-blue', title: '未命名简历' })
    saveResume(resume).catch(() => window.alert('本地保存失败，请检查浏览器存储'))
    setResumes((list) => [resume, ...list])
    setActiveId(resume.id)
  }

  const handleParsed = (data) => {
    setParsed(data)
    setView('review')
  }

  const handleReviewSave = (resume) => {
    setResumes((list) => [resume, ...list])
    setActiveId(resume.id)
    setView('builder')
  }

  const handleUpdate = (updated) => {
    saveResume(updated).catch(() => window.alert('本地保存失败，请检查浏览器存储'))
    setResumes((list) => list.map((r) => (r.id === updated.id ? updated : r)))
  }

  const handleDelete = (id) => {
    if (!window.confirm('确定删除这份简历吗？')) return
    deleteResume(id).catch(() => window.alert('本地删除失败，请重试'))
    setResumes((list) => list.filter((r) => r.id !== id))
    if (activeId === id) setActiveId(null)
  }

  const handleDuplicate = async (id) => {
    const source = resumes.find((r) => r.id === id)
    if (!source) return
    const copy = structuredClone(source)
    copy.id = uid()
    copy.title = `${source.title || '未命名简历'} 副本`
    copy.updatedAt = Date.now()
    try {
      await saveResume(copy)
      setResumes((list) => [copy, ...list])
    } catch {
      window.alert('复制失败，请重试')
    }
  }

  return (
    <>
      <div className={view === 'import' ? '' : 'hidden-view'}>
        <ImportPage
          onCancel={() => setView('dashboard')}
          onParsed={handleParsed}
        />
      </div>
      {view === 'review' && parsed && (
        <ParseReview
          parsed={parsed}
          onBack={() => setView('import')}
          onSave={handleReviewSave}
        />
      )}
      {view !== 'import' && view !== 'review' && (
        activeResume ? (
          <Builder
            key={activeResume.id}
            resume={activeResume}
            onUpdate={handleUpdate}
            onBack={() => {
              setActiveId(null)
              setView('dashboard')
            }}
          />
        ) : (
          <Dashboard
            resumes={resumes}
            onImport={() => setView('import')}
            onCreate={() => { handleCreate(); setView('builder') }}
            onOpen={setActiveId}
            onDelete={handleDelete}
            onDuplicate={handleDuplicate}
          />
        )
      )}
    </>
  )
}
