import { useMemo, useRef, useState } from 'react'
import {
  ArrowLeft,
  ArrowRight,
  Award,
  Briefcase,
  Check,
  Download,
  Eye,
  FileText,
  Folder,
  GraduationCap,
  ImagePlus,
  LayoutTemplate,
  PenLine,
  Plus,
  Printer,
  Save,
  Smile,
  Sparkles,
  Trash2,
  User,
  X
} from 'lucide-react'
import { templates } from '../data/templates.js'
import { optimizeAll, optimizeSection } from '../lib/aiEngine.js'
import { optimizeWithAI } from '../lib/deepseek.js'
import { exportPdf, exportWord } from '../lib/exporters.js'
import { analyzeJdImage } from '../lib/vision.js'
import AiPanel from './AiPanel.jsx'
import ResumeDocument from './ResumeDocument.jsx'

const steps = [
  { id: 'basic', label: '基本信息', icon: User },
  { id: 'education', label: '教育经历', icon: GraduationCap },
  { id: 'experience', label: '工作经历', icon: Briefcase },
  { id: 'projects', label: '项目经历', icon: Folder },
  { id: 'skills', label: '技能证书', icon: Award },
  { id: 'evaluation', label: '自我评价', icon: Smile }
]

function setAtPath(obj, dottedPath, value) {
  const parts = dottedPath.split('.')
  let target = obj
  for (let i = 0; i < parts.length - 1; i += 1) {
    target = target[parts[i]]
  }
  target[parts[parts.length - 1]] = value
  return obj
}

function splitBullets(text) {
  return String(text || '')
    .split('\n')
    .map((line) => line.replace(/^[-*•]\s*/, '').trim())
    .filter(Boolean)
}

function clearPendingForPath(resume, path) {
  if (!resume.pendingFlags) return
  if (path.includes('.bullets')) {
    const prefix = path.split('.').slice(0, -1).join('.')
    resume.pendingFlags = resume.pendingFlags.filter(
      (flag) => flag !== path && !flag.startsWith(`${prefix}.bullets`)
    )
  } else {
    resume.pendingFlags = resume.pendingFlags.filter((flag) => flag !== path)
  }
}

function estimateMatchScore(resume, summary, evaluation, experience, projects) {
  const fields = [
    resume.basic.name,
    resume.basic.headline,
    summary,
    ...experience.flatMap((item) => [item.company, item.role, ...item.bullets]),
    ...projects.flatMap((item) => [item.name, ...item.bullets]),
    evaluation
  ]
  const filled = fields.filter((value) => value && String(value).trim().length > 1).length
  const quantified = fields.filter((value) => /\d/.test(String(value || ''))).length
  const keywordLines = resume.target.jd
    ? resume.target.jd.split(/[，。；,\n]/).filter(Boolean).length
    : 0
  return Math.min(96, Math.max(62, Math.round(58 + filled * 1.2 + quantified * 0.9 + keywordLines)))
}

function Field({ label, value, onChange, placeholder = '', type = 'text', textarea = false, rows = 3, pendingLabel = '', ...rest }) {
  return (
    <label className="field" data-pending={pendingLabel || undefined} {...rest}>
      <span>
        {label}
        {pendingLabel && <em className="pending-chip">待确认</em>}
      </span>
      {textarea ? (
        <textarea value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} rows={rows} />
      ) : (
        <input type={type} value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} />
      )}
    </label>
  )
}

function EntryCard({ index, onRemove, children }) {
  return (
    <div className="entry-card">
      <div className="entry-card-head">
        <span className="entry-index">{index}</span>
        <button className="icon-btn danger" onClick={onRemove} aria-label="删除">
          <Trash2 size={16} />
        </button>
      </div>
      {children}
    </div>
  )
}

export default function Builder({ resume, onUpdate, onBack }) {
  const [activeStep, setActiveStep] = useState(0)
  const [mobileView, setMobileView] = useState('edit')
  const [inlineEdit, setInlineEdit] = useState(false)
  const [templateMenu, setTemplateMenu] = useState(false)
  const [ai, setAi] = useState(null)
  const aiRunIdRef = useRef(0)
  const [exporting, setExporting] = useState('')
  const [saving, setSaving] = useState(false)
  const [photoError, setPhotoError] = useState('')
  const [jdBusy, setJdBusy] = useState(false)
  const [jdError, setJdError] = useState('')
  const exportNodeRef = useRef(null)

  const commit = (nextResume) => {
    setSaving(true)
    onUpdate({ ...nextResume, updatedAt: Date.now() })
    window.setTimeout(() => setSaving(false), 500)
  }

  const updateField = (path, value) => {
    const next = structuredClone(resume)
    setAtPath(next, path, value)
    clearPendingForPath(next, path)
    commit(next)
  }

  const handlePhotoUpload = (event) => {
    const selected = event.target.files?.[0]
    event.target.value = ''
    if (!selected) return
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(selected.type)) {
      setPhotoError('请选择 JPG、PNG 或 WebP 格式的一寸照片')
      return
    }
    if (selected.size > 2 * 1024 * 1024) {
      setPhotoError('一寸照片不能超过 2MB')
      return
    }
    const reader = new FileReader()
    reader.onload = () => {
      updateField('basic.photoDataUrl', reader.result)
      setPhotoError('')
    }
    reader.onerror = () => setPhotoError('照片读取失败，请重试')
    reader.readAsDataURL(selected)
  }

  const handleJdImageUpload = (event) => {
    const selected = event.target.files?.[0]
    event.target.value = ''
    if (!selected) return
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(selected.type)) {
      setJdError('请选择 JPG、PNG 或 WebP 格式的岗位 JD 图片')
      return
    }
    const reader = new FileReader()
    reader.onload = () => {
      updateField('target.jdImageDataUrl', reader.result)
      setJdError('')
    }
    reader.onerror = () => setJdError('岗位 JD 图片读取失败')
    reader.readAsDataURL(selected)
  }

  const analyzeJd = async () => {
    if (!resume.target.jdImageDataUrl) {
      setJdError('请先上传岗位 JD 图片')
      return
    }
    setJdBusy(true)
    setJdError('')
    try {
      const text = await analyzeJdImage(resume.target.jdImageDataUrl)
      updateField('target.jd', text)
    } catch (err) {
      setJdError(err instanceof Error ? err.message : '岗位 JD 识别失败')
    } finally {
      setJdBusy(false)
    }
  }

  const pendingFor = (path) => {
    if (resume.pendingFlags.includes(path)) return path
    if (path.endsWith('.bullets')) {
      return resume.pendingFlags.find((flag) => flag.startsWith(`${path}.`)) || ''
    }
    return ''
  }

  const pendingModuleToStep = {
    basic: 0,
    education: 1,
    experience: 2,
    projects: 3,
    skills: 4,
    certificates: 4,
    evaluation: 5,
    target: 5
  }
  const firstPendingFlag = resume.pendingFlags[0] || ''
  const pendingStepIndex = firstPendingFlag
    ? pendingModuleToStep[firstPendingFlag.split('.')[0]] ?? 0
    : -1
  const handlePendingClick = () => {
    if (pendingStepIndex >= 0) setActiveStep(pendingStepIndex)
    window.setTimeout(
      () => {
        const exact = document.querySelector(`[data-pending="${firstPendingFlag}"]`)
        const prefixed = document.querySelector(`[data-pending^="${firstPendingFlag}"]`)
        const fallback = document.querySelector('[data-pending]')
        ;(exact || prefixed || fallback)?.scrollIntoView({ behavior: 'smooth' })
      },
      60
    )
  }

  const completion = useMemo(() => {
    const checks = [
      resume.basic.name,
      resume.basic.headline,
      resume.basic.phone,
      resume.basic.email,
      resume.basic.summary,
      resume.education[0]?.school,
      resume.experience[0]?.company,
      resume.experience[0]?.bullets.join(''),
      resume.projects[0]?.name,
      resume.skills.filter((s) => s.name).length,
      resume.evaluation,
      resume.target.jd
    ]
    const filled = checks.filter((v) => v && String(v).trim()).length
    return Math.round((filled / checks.length) * 100)
  }, [resume])

  const wait = (ms) => new Promise((resolve) => window.setTimeout(resolve, ms))

  const runSectionAi = async (kind, path, text, title) => {
    const runId = aiRunIdRef.current + 1
    aiRunIdRef.current = runId
    const applyAi = (patch) =>
      setAi((cur) => (aiRunIdRef.current === runId ? { ...(cur || {}), ...patch } : cur))
    let fallbackUsed = false
    applyAi({
      mode: 'section',
      busy: true,
      title,
      path,
      original: text,
      optimized: '',
      steps: ['读取内容', '识别薄弱表达', '重写结构', '生成结果'],
      progress: 0
    })
    await wait(500)
    if (aiRunIdRef.current !== runId) return
    applyAi({ progress: 1 })
    await wait(700)
    if (aiRunIdRef.current !== runId) return
    let optimized
    try {
      optimized = await optimizeWithAI({ kind, text, resume })
    } catch {
      optimized = optimizeSection({ kind, text, resume })
      fallbackUsed = true
    }
    applyAi({
      busy: false,
      progress: 4,
      optimized,
      fallback: fallbackUsed,
      onChangeOptimized: (value) => applyAi({ optimized: value })
    })
  }

  const runAllAi = async () => {
    const runId = aiRunIdRef.current + 1
    aiRunIdRef.current = runId
    const applyAi = (patch) =>
      setAi((cur) => (aiRunIdRef.current === runId ? { ...(cur || {}), ...patch } : cur))
    applyAi({
      mode: 'all',
      busy: true,
      steps: ['分析结构', '重写经历', '量化成果', '生成报告'],
      progress: 0,
      report: null
    })
    await wait(650)
    if (aiRunIdRef.current !== runId) return
    applyAi({ progress: 1 })
    await wait(650)
    if (aiRunIdRef.current !== runId) return
    applyAi({ progress: 2 })
    await wait(650)
    if (aiRunIdRef.current !== runId) return
    let fallbackUsed = false
    let report
    try {
      if (aiRunIdRef.current !== runId) return
      const summary = await optimizeWithAI({ kind: 'summary', text: resume.basic.summary, resume })
      if (aiRunIdRef.current !== runId) return
      const evaluation = await optimizeWithAI({ kind: 'evaluation', text: resume.evaluation, resume })
      const optimizedExperience = []
      for (const item of resume.experience) {
        if (aiRunIdRef.current !== runId) return
        const optimized = await optimizeWithAI({
          kind: 'experience',
          text: item.bullets.join('\n'),
          resume
        })
        optimizedExperience.push({ ...item, bullets: splitBullets(optimized) })
        applyAi({ progress: 2 })
      }
      const optimizedProjects = []
      for (const item of resume.projects) {
        if (aiRunIdRef.current !== runId) return
        const optimized = await optimizeWithAI({
          kind: 'project',
          text: item.bullets.join('\n'),
          resume
        })
        optimizedProjects.push({ ...item, bullets: splitBullets(optimized) })
        applyAi({ progress: 3 })
      }
      if (aiRunIdRef.current !== runId) return
      report = {
        summary,
        evaluation,
        experience: optimizedExperience,
        projects: optimizedProjects,
        score: estimateMatchScore(resume, summary, evaluation, optimizedExperience, optimizedProjects),
        highlights: ['经历已按 STAR 结构重组', '关键成果已补充量化表达'],
        suggestions: ['请核对 AI 补写的量化数据与硬性事实']
      }
    } catch {
      report = optimizeAll(resume)
      fallbackUsed = true
    }
    const sections = [
      {
        key: 'summary',
        label: '个人概述',
        detail: report.summary || '优化后的概述'
      },
      {
        key: 'experience',
        label: '工作经历',
        detail: `${report.experience.length} 段经历已按 STAR 重写`
      },
      {
        key: 'projects',
        label: '项目经历',
        detail: `${report.projects.length} 个项目已量化表达`
      },
      {
        key: 'evaluation',
        label: '自我评价',
        detail: report.evaluation || '优化后的自我评价'
      }
    ]
    applyAi({
      progress: 4,
      busy: false,
      report: { ...report, sections },
      fallback: fallbackUsed
    })
  }

  const replaceAi = (key, value) => {
    if (ai.mode === 'section') {
      const isBulletsPath = key.endsWith('.bullets') || key.includes('.bullets.')
      const nextValue = isBulletsPath ? splitBullets(value) : value
      const next = structuredClone(resume)
      setAtPath(next, key, nextValue)
      if (!next.pendingFlags.includes(key)) next.pendingFlags.push(key)
      commit(next)
      setAi(null)
      return
    }
    if (!ai.report) return
    const report = ai.report
    const next = structuredClone(resume)
    if (key === 'summary') next.basic.summary = report.summary
    if (key === 'evaluation') next.evaluation = report.evaluation
    if (key === 'experience') {
      report.experience.forEach((item, idx) => {
        if (next.experience[idx]) next.experience[idx].bullets = item.bullets
      })
    }
    if (key === 'projects') {
      report.projects.forEach((item, idx) => {
        if (next.projects[idx]) next.projects[idx].bullets = item.bullets
      })
    }
    if (key === 'summary') {
      if (!next.pendingFlags.includes('basic.summary')) next.pendingFlags.push('basic.summary')
    } else if (key === 'evaluation') {
      if (!next.pendingFlags.includes('evaluation')) next.pendingFlags.push('evaluation')
    } else if (key === 'experience') {
      report.experience.forEach((item, idx) => {
        const path = `experience.${idx}.bullets`
        if (!next.pendingFlags.includes(path)) next.pendingFlags.push(path)
      })
    } else if (key === 'projects') {
      report.projects.forEach((item, idx) => {
        const path = `projects.${idx}.bullets`
        if (!next.pendingFlags.includes(path)) next.pendingFlags.push(path)
      })
    }
    commit(next)
  }

  const replaceAllAi = () => {
    if (!ai?.report) return
    const report = ai.report
    const next = structuredClone(resume)
    next.basic.summary = report.summary
    next.evaluation = report.evaluation
    report.experience.forEach((item, idx) => {
      if (next.experience[idx]) next.experience[idx].bullets = item.bullets
    })
    report.projects.forEach((item, idx) => {
      if (next.projects[idx]) next.projects[idx].bullets = item.bullets
    })
    if (!next.pendingFlags.includes('basic.summary')) next.pendingFlags.push('basic.summary')
    if (!next.pendingFlags.includes('evaluation')) next.pendingFlags.push('evaluation')
    report.experience.forEach((item, idx) => {
      const path = `experience.${idx}.bullets`
      if (!next.pendingFlags.includes(path)) next.pendingFlags.push(path)
    })
    report.projects.forEach((item, idx) => {
      const path = `projects.${idx}.bullets`
      if (!next.pendingFlags.includes(path)) next.pendingFlags.push(path)
    })
    commit(next)
    setAi(null)
  }

  const handleExportPdf = async () => {
    if (exporting) return
    setExporting('pdf')
    try {
      await exportPdf(exportNodeRef.current, resume.title)
    } catch (err) {
      console.error(err)
      window.alert('PDF 导出失败，请重试')
    } finally {
      setExporting('')
    }
  }

  const handleExportWord = () => {
    if (exporting) return
    setExporting('word')
    window.setTimeout(() => {
      try {
        exportWord(exportNodeRef.current, resume.title)
      } catch (err) {
        console.error(err)
        window.alert('Word 导出失败，请重试')
      } finally {
        setExporting('')
      }
    }, 60)
  }

  const updateNestedList = (kind, idx, patch) => {
    const next = structuredClone(resume)
    Object.assign(next[kind][idx], patch)
    const key = Object.keys(patch)[0]
    if (key === 'bullets') {
      next.pendingFlags = (next.pendingFlags || []).filter(
        (flag) => !flag.startsWith(`${kind}.${idx}.bullets`)
      )
    } else if (key) {
      next.pendingFlags = (next.pendingFlags || []).filter(
        (flag) => flag !== `${kind}.${idx}.${key}`
      )
    }
    commit(next)
  }

  const addItem = (kind) => {
    const next = structuredClone(resume)
    const newId = `r_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`
    if (kind === 'education') {
      next.education.push({ id: newId, school: '', degree: '', major: '', start: '', end: '', gpa: '', note: '' })
    }
    if (kind === 'experience') {
      next.experience.push({ id: newId, company: '', role: '', location: '', start: '', end: '', salary: '', bullets: [''] })
    }
    if (kind === 'projects') {
      next.projects.push({ id: newId, name: '', role: '', start: '', end: '', link: '', bullets: [''] })
    }
    if (kind === 'skills') {
      next.skills.push({ id: newId, name: '', level: 70 })
    }
    if (kind === 'certificates') {
      next.certificates.push('')
    }
    if (kind === 'languages') {
      if (!next.languages) next.languages = ['']
      next.languages.push('')
    }
    commit(next)
  }

  const removeItem = (kind, idx) => {
    const next = structuredClone(resume)
    next[kind].splice(idx, 1)
    next.pendingFlags = (next.pendingFlags || [])
      .map((flag) => {
        if (!flag.startsWith(`${kind}.`)) return flag
        const match = flag.match(new RegExp(`^${kind}\\.(\\d+)(.*)$`))
        if (!match) return flag
        const itemIndex = Number(match[1])
        if (itemIndex === idx) return null
        if (itemIndex > idx) return `${kind}.${itemIndex - 1}${match[2]}`
        return flag
      })
      .filter(Boolean)
    if (next[kind].length === 0) {
      const newId = `r_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`
      if (kind === 'skills') {
        next.skills.push({ id: newId, name: '', level: 70 })
      } else if (kind === 'education') {
        next.education.push({ id: newId, school: '', degree: '', major: '', start: '', end: '', gpa: '', note: '' })
      } else if (kind === 'experience') {
        next.experience.push({ id: newId, company: '', role: '', location: '', start: '', end: '', salary: '', bullets: [''] })
      } else if (kind === 'projects') {
        next.projects.push({ id: newId, name: '', role: '', start: '', end: '', link: '', bullets: [''] })
      } else {
        next[kind].push('')
      }
    }
    commit(next)
  }

  const renderBasic = () => (
    <div className="fields-grid">
      <Field
        pendingLabel={pendingFor('basic.name')}
        label="姓名"
        value={resume.basic.name}
        onChange={(v) => updateField('basic.name', v)}
      />
      <Field pendingLabel={pendingFor('basic.gender')} label="性别" value={resume.basic.gender} onChange={(v) => updateField('basic.gender', v)} />
      <Field pendingLabel={pendingFor('basic.birthday')} label="生日" value={resume.basic.birthday} onChange={(v) => updateField('basic.birthday', v)} />
      <Field pendingLabel={pendingFor('basic.headline')} label="目标职位" value={resume.basic.headline} onChange={(v) => updateField('basic.headline', v)} />
      <Field pendingLabel={pendingFor('basic.phone')} label="手机" value={resume.basic.phone} onChange={(v) => updateField('basic.phone', v)} />
      <Field pendingLabel={pendingFor('basic.email')} label="邮箱" value={resume.basic.email} onChange={(v) => updateField('basic.email', v)} />
      <Field pendingLabel={pendingFor('basic.location')} label="城市" value={resume.basic.location} onChange={(v) => updateField('basic.location', v)} />
      <Field pendingLabel={pendingFor('basic.years')} label="工作年限" value={resume.basic.years} onChange={(v) => updateField('basic.years', v)} />
      <Field pendingLabel={pendingFor('basic.website')} label="个人主页" value={resume.basic.website} onChange={(v) => updateField('basic.website', v)} />
      <Field
        pendingLabel={pendingFor('basic.summary')}
        label="个人概述"
        textarea
        rows={4}
        value={resume.basic.summary}
        onChange={(v) => updateField('basic.summary', v)}
      />
      <button className="ai-inline-btn" onClick={() => runSectionAi('summary', 'basic.summary', resume.basic.summary, '个人概述')}>
        <Sparkles size={14} />
        AI 优化
      </button>
      <div className="field-wide photo-field">
        {resume.basic.photoDataUrl && (
          <img className="photo-preview" src={resume.basic.photoDataUrl} alt="一寸照片预览" />
        )}
        <label className="photo-upload">
          <ImagePlus size={16} />
          <span>{resume.basic.photoDataUrl ? '更换一寸照片' : '上传一寸照片'}</span>
          <input type="file" accept="image/jpeg,image/png,image/webp" onChange={handlePhotoUpload} />
        </label>
        {photoError && <p className="import-error" role="alert">{photoError}</p>}
      </div>
    </div>
  )

  const renderEducation = () =>
    resume.education.map((item, idx) => (
      <EntryCard key={item.id} index={idx + 1} onRemove={() => removeItem('education', idx)}>
        <div className="fields-grid">
          <Field
            pendingLabel={pendingFor(`education.${idx}.school`)}
            label="学校"
            value={item.school}
            onChange={(v) => updateNestedList('education', idx, { school: v })}
          />
          <Field pendingLabel={pendingFor(`education.${idx}.degree`)} label="学历" value={item.degree} onChange={(v) => updateNestedList('education', idx, { degree: v })} />
          <Field pendingLabel={pendingFor(`education.${idx}.major`)} label="专业" value={item.major} onChange={(v) => updateNestedList('education', idx, { major: v })} />
          <Field pendingLabel={pendingFor(`education.${idx}.gpa`)} label="GPA" value={item.gpa} onChange={(v) => updateNestedList('education', idx, { gpa: v })} />
          <Field pendingLabel={pendingFor(`education.${idx}.start`)} label="开始时间" value={item.start} onChange={(v) => updateNestedList('education', idx, { start: v })} />
          <Field pendingLabel={pendingFor(`education.${idx}.end`)} label="结束时间" value={item.end} onChange={(v) => updateNestedList('education', idx, { end: v })} />
          <div className="field-wide">
            <Field pendingLabel={pendingFor(`education.${idx}.note`)} label="补充说明" textarea rows={2} value={item.note} onChange={(v) => updateNestedList('education', idx, { note: v })} />
          </div>
        </div>
      </EntryCard>
    ))

  const renderExperience = (kind) =>
    resume[kind].map((item, idx) => (
      <EntryCard key={item.id} index={idx + 1} onRemove={() => removeItem(kind, idx)}>
        <div className="fields-grid">
          <Field
            pendingLabel={pendingFor(`${kind}.${idx}.${kind === 'experience' ? 'company' : 'name'}`)}
            label={kind === 'experience' ? '公司' : '项目名称'}
            value={kind === 'experience' ? item.company : item.name}
            onChange={(v) => updateNestedList(kind, idx, { [kind === 'experience' ? 'company' : 'name']: v })}
          />
          <Field
            pendingLabel={pendingFor(`${kind}.${idx}.role`)}
            label={kind === 'experience' ? '职位' : '担任角色'}
            value={item.role}
            onChange={(v) => updateNestedList(kind, idx, { role: v })}
          />
          <Field pendingLabel={pendingFor(`${kind}.${idx}.location`)} label="地点" value={item.location} onChange={(v) => updateNestedList(kind, idx, { location: v })} />
          <Field pendingLabel={pendingFor(`${kind}.${idx}.start`)} label="开始时间" value={item.start} onChange={(v) => updateNestedList(kind, idx, { start: v })} />
          <Field pendingLabel={pendingFor(`${kind}.${idx}.end`)} label="结束时间" value={item.end} onChange={(v) => updateNestedList(kind, idx, { end: v })} />
          {kind === 'experience' && (
            <Field
              pendingLabel={pendingFor(`${kind}.${idx}.salary`)}
              label="月薪"
              value={item.salary || ''}
              onChange={(v) => updateNestedList(kind, idx, { salary: v })}
            />
          )}
          {kind === 'projects' && (
            <Field pendingLabel={pendingFor(`${kind}.${idx}.link`)} label="项目链接" value={item.link} onChange={(v) => updateNestedList(kind, idx, { link: v })} />
          )}
          <div className="field-wide">
            <Field
              pendingLabel={pendingFor(`${kind}.${idx}.bullets`)}
              label="成果描述"
              textarea
              rows={4}
              value={item.bullets.join('\n')}
              onChange={(v) =>
                updateNestedList(kind, idx, {
                  bullets: v.split('\n')
                })
              }
            />
            <button
              className="ai-inline-btn"
              onClick={() =>
                runSectionAi(
                  kind === 'experience' ? 'experience' : 'project',
                  `${kind}.${idx}.bullets`,
                  item.bullets.join('\n'),
                  kind === 'experience' ? `${item.company || '工作'}经历` : `${item.name || '项目'}经历`
                )
              }
            >
              <Sparkles size={14} />
              AI 优化
            </button>
          </div>
        </div>
      </EntryCard>
    ))

  const renderSkills = () => (
    <>
      <div className="skill-editor-list">
        {resume.skills.map((skill, idx) => (
          <div className="skill-editor-row" key={skill.id}>
            <Field
              pendingLabel={pendingFor(`skills.${idx}.name`)}
              label="技能名称"
              value={skill.name}
              onChange={(v) => updateNestedList('skills', idx, { name: v })}
            />
            <label className="field skill-level" data-pending={pendingFor(`skills.${idx}.level`) || undefined}>
              <span>
                熟练度 {skill.level}%
                {pendingFor(`skills.${idx}.level`) && <em className="pending-chip">待确认</em>}
              </span>
              <input
                type="range"
                min="0"
                max="100"
                value={skill.level}
                onChange={(e) => updateNestedList('skills', idx, { level: Number(e.target.value) })}
              />
            </label>
            <button className="icon-btn danger" onClick={() => removeItem('skills', idx)} aria-label="删除技能">
              <Trash2 size={16} />
            </button>
          </div>
        ))}
      </div>
      <button className="btn btn-ghost btn-sm" onClick={() => addItem('skills')}>
        <Plus size={15} />
        添加技能
      </button>
      <div className="cert-editor">
        <strong>证书荣誉</strong>
        {resume.certificates.map((cert, idx) => (
          <div className="cert-row" key={idx}>
            <Field
              pendingLabel={pendingFor(`certificates.${idx}`)}
              label={`证书 ${idx + 1}`}
              value={cert}
              onChange={(v) => updateField(`certificates.${idx}`, v)}
            />
            <button className="icon-btn danger" onClick={() => removeItem('certificates', idx)} aria-label="删除证书">
              <Trash2 size={16} />
            </button>
          </div>
        ))}
        <button className="btn btn-ghost btn-sm" onClick={() => addItem('certificates')}>
          <Plus size={15} />
          添加证书
        </button>
      </div>
      <div className="cert-editor">
        <strong>语言</strong>
        {(resume.languages || []).map((lang, idx) => (
          <div className="cert-row" key={idx}>
            <Field
              pendingLabel={pendingFor(`languages.${idx}`)}
              label={`语言 ${idx + 1}`}
              value={lang}
              onChange={(v) => updateField(`languages.${idx}`, v)}
            />
            <button className="icon-btn danger" onClick={() => removeItem('languages', idx)} aria-label="删除语言">
              <Trash2 size={16} />
            </button>
          </div>
        ))}
        <button className="btn btn-ghost btn-sm" onClick={() => addItem('languages')}>
          <Plus size={15} />
          添加语言
        </button>
      </div>
    </>
  )

  const renderEvaluation = () => (
    <div className="fields-grid">
      <Field
        pendingLabel={pendingFor('evaluation')}
        label="自我评价"
        textarea
        rows={5}
        value={resume.evaluation}
        onChange={(v) => updateField('evaluation', v)}
      />
      <button className="ai-inline-btn" onClick={() => runSectionAi('evaluation', 'evaluation', resume.evaluation, '自我评价')}>
        <Sparkles size={14} />
        AI 优化
      </button>
      <Field pendingLabel={pendingFor('target.role')} label="目标岗位" value={resume.target.role} onChange={(v) => updateField('target.role', v)} />
      <Field pendingLabel={pendingFor('target.industry')} label="目标行业" value={resume.target.industry} onChange={(v) => updateField('target.industry', v)} />
      <Field pendingLabel={pendingFor('target.city')} label="意向城市" value={resume.target.city} onChange={(v) => updateField('target.city', v)} />
      <Field pendingLabel={pendingFor('target.salary')} label="期望月薪" value={resume.target.salary} onChange={(v) => updateField('target.salary', v)} />
      <Field pendingLabel={pendingFor('target.jobType')} label="求职类型" value={resume.target.jobType} onChange={(v) => updateField('target.jobType', v)} />
      <div className="field-wide">
        <Field
          pendingLabel={pendingFor('target.jd')}
          label="岗位 JD"
          textarea
          rows={5}
          value={resume.target.jd}
          onChange={(v) => updateField('target.jd', v)}
        />
      </div>
      <div className="field-wide">
        <label className="photo-upload">
          <span>岗位 JD 图片</span>
          <input type="file" accept="image/jpeg,image/png,image/webp" onChange={handleJdImageUpload} />
        </label>
        {resume.target.jdImageDataUrl && (
          <img className="photo-preview" src={resume.target.jdImageDataUrl} alt="岗位 JD 图片预览" />
        )}
        <button className="btn btn-ghost btn-sm" disabled={jdBusy} onClick={analyzeJd}>
          {jdBusy ? '识别中' : 'AI 识别 JD 图片'}
        </button>
        {jdError && <p className="import-error" role="alert">{jdError}</p>}
      </div>
      <div className="field-wide">
        <Field
          pendingLabel={pendingFor('target.notes')}
          label="客户备注"
          textarea
          rows={3}
          value={resume.target.notes}
          onChange={(v) => updateField('target.notes', v)}
        />
      </div>
    </div>
  )

  const stepContent = [renderBasic, renderEducation, () => renderExperience('experience'), () => renderExperience('projects'), renderSkills, renderEvaluation]

  const template = templates.find((t) => t.id === resume.templateId) || templates[0]

  return (
    <div className={`builder ${mobileView === 'preview' ? 'preview-mode' : 'edit-mode'}`}>
      <header className="builder-topbar">
        <button className="back-btn" onClick={onBack}>
          <ArrowLeft size={17} />
          <span>返回</span>
        </button>
        <div className="builder-title">
          <strong>{resume.title}</strong>
          <span className={`save-state ${saving ? 'saving' : ''}`}>
            <Save size={13} />
            {saving ? '保存中' : '已自动保存'}
          </span>
        </div>
        <div className="builder-actions">
          <button className="btn btn-primary" onClick={runAllAi}>
            <Sparkles size={16} />
            AI 全文优化
          </button>
          <button className="btn" onClick={handleExportPdf} disabled={exporting !== ''}>
            <Download size={16} />
            {exporting === 'pdf' ? '生成中' : 'PDF'}
          </button>
          <button className="btn" onClick={handleExportWord} disabled={exporting !== ''}>
            <FileText size={16} />
            {exporting === 'word' ? '生成中' : 'Word'}
          </button>
          <button className="btn btn-icon" onClick={() => window.print()} disabled={exporting !== ''} aria-label="打印">
            <Printer size={16} />
          </button>
        </div>
      </header>

      <div className="mobile-switch" role="tablist">
        <button className={mobileView === 'edit' ? 'active' : ''} onClick={() => setMobileView('edit')}>
          <PenLine size={15} />
          编辑
        </button>
        <button className={mobileView === 'preview' ? 'active' : ''} onClick={() => setMobileView('preview')}>
          <Eye size={15} />
          预览
        </button>
      </div>

      <div className="builder-body">
        <aside className="builder-editor">
          <div className="step-nav">
            {steps.map((step, idx) => {
              const Icon = step.icon
              return (
                <button
                  key={step.id}
                  className={`step-item ${activeStep === idx ? 'active' : ''} ${idx < activeStep ? 'done' : ''}`}
                  onClick={() => setActiveStep(idx)}
                >
                  <span className="step-icon">{idx < activeStep ? <Check size={14} /> : <Icon size={14} />}</span>
                  <span>{step.label}</span>
                </button>
              )
            })}
          </div>
          <div className="completion">
            <div className="completion-label">
              <span>完成度</span>
              <strong>{completion}%</strong>
            </div>
            <div className="progress-track">
              <span style={{ width: `${completion}%` }} />
            </div>
          </div>
          {resume.pendingFlags.length > 0 && (
            <button
              className="pending-banner"
              onClick={handlePendingClick}
            >
              {resume.pendingFlags.length} 项内容待确认
            </button>
          )}
          <div className="step-panel">
            <div className="step-panel-head">
              <h2>{steps[activeStep].label}</h2>
              <button className="add-btn" onClick={() => {
                if (activeStep === 1) addItem('education')
                if (activeStep === 2) addItem('experience')
                if (activeStep === 3) addItem('projects')
              }}>
                <Plus size={15} />
                添加
              </button>
            </div>
            {stepContent[activeStep]()}
            <div className="step-actions">
              <button className="btn btn-ghost" disabled={activeStep === 0} onClick={() => setActiveStep(activeStep - 1)}>
                <ArrowLeft size={15} />
                上一步
              </button>
              <button
                className="btn btn-primary"
                onClick={() => (activeStep < 5 ? setActiveStep(activeStep + 1) : setMobileView('preview'))}
              >
                {activeStep < 5 ? '下一步' : '查看简历'}
                <ArrowRight size={15} />
              </button>
            </div>
          </div>
        </aside>

        <section className="builder-preview">
          <div className="preview-toolbar">
            <div className="template-select">
              <button className="btn" onClick={() => setTemplateMenu(true)}>
                <LayoutTemplate size={16} />
                {template.name}
              </button>
              {templateMenu && (
                <>
                  <div className="menu-backdrop" onClick={() => setTemplateMenu(false)} />
                  <div className="template-menu">
                    {templates.map((t) => (
                      <button
                        key={t.id}
                        className={resume.templateId === t.id ? 'active' : ''}
                        onClick={() => {
                          updateField('templateId', t.id)
                          setTemplateMenu(false)
                        }}
                      >
                        <span className="template-swatch" style={{ background: t.accent }} />
                        <span>
                          <strong>{t.name}</strong>
                          <small>{t.category}</small>
                        </span>
                        {resume.templateId === t.id && <Check size={15} />}
                      </button>
                    ))}
                  </div>
                </>
              )}
            </div>
            <button className={`btn ${inlineEdit ? 'btn-primary' : ''}`} onClick={() => setInlineEdit(!inlineEdit)}>
              <PenLine size={16} />
              在线编辑
            </button>
          </div>
          <div className="preview-scroll">
            <div className="preview-canvas print-area">
              <ResumeDocument
                resume={resume}
                templateId={resume.templateId}
                editable={inlineEdit}
                onFieldChange={updateField}
              />
            </div>
          </div>
        </section>
      </div>

      <div className="export-stage" aria-hidden="true">
        <div ref={exportNodeRef} className="export-sheet">
          <ResumeDocument resume={resume} templateId={resume.templateId} />
        </div>
      </div>

      <AiPanel
        ai={ai}
        onClose={() => {
          aiRunIdRef.current += 1
          setAi(null)
        }}
        onReplace={replaceAi}
        onReplaceAll={replaceAllAi}
      />
    </div>
  )
}
