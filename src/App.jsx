import { useEffect, useState } from 'react'
import Builder from './components/Builder.jsx'
import Dashboard from './components/Dashboard.jsx'
import ImportPage from './components/ImportPage.jsx'
import ParseReview from './components/ParseReview.jsx'
import { createResume, createSampleResume } from './data/sample.js'
import { loadResumes, saveResumes, uid } from './lib/storage.js'

export default function App() {
  const [resumes, setResumes] = useState(() => {
    const stored = loadResumes()
    return stored.length > 0 ? stored : [createSampleResume()]
  })
  const [activeId, setActiveId] = useState(null)
  const [view, setView] = useState('dashboard')
  const [parsed, setParsed] = useState(null)

  useEffect(() => {
    saveResumes(resumes)
  }, [resumes])

  const activeResume = resumes.find((r) => r.id === activeId) || null

  const handleCreate = (templateId) => {
    const resume = createResume({ templateId: templateId || 'classic', title: '未命名简历' })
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
    setResumes((list) => list.map((r) => (r.id === updated.id ? updated : r)))
  }

  const handleDelete = (id) => {
    if (!window.confirm('确定删除这份简历吗？')) return
    setResumes((list) => list.filter((r) => r.id !== id))
    if (activeId === id) setActiveId(null)
  }

  const handleDuplicate = (id) => {
    const source = resumes.find((r) => r.id === id)
    if (!source) return
    const copy = structuredClone(source)
    copy.id = uid()
    copy.title = `${source.title || '未命名简历'} 副本`
    copy.updatedAt = Date.now()
    setResumes((list) => [copy, ...list])
  }

  if (view === 'import') {
    return (
      <ImportPage
        onCancel={() => setView('dashboard')}
        onParsed={handleParsed}
      />
    )
  }

  if (view === 'review' && parsed) {
    return (
      <ParseReview
        parsed={parsed}
        onBack={() => setView('import')}
        onSave={handleReviewSave}
      />
    )
  }

  if (!activeResume) {
    return (
      <Dashboard
        resumes={resumes}
        onCreate={() => { handleCreate(); setView('builder') }}
        onOpen={setActiveId}
        onDelete={handleDelete}
        onDuplicate={handleDuplicate}
      />
    )
  }

  return (
    <Builder
      key={activeResume.id}
      resume={activeResume}
      onUpdate={handleUpdate}
      onBack={() => {
        setActiveId(null)
        setView('dashboard')
      }}
    />
  )
}
