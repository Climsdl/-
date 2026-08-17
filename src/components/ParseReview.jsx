import { useState } from 'react'
import { ArrowLeft, Plus, Save, Trash2 } from 'lucide-react'
import { analyzeJdImage } from '../lib/vision.js'
import { createBlankResume, setAtPath, uid } from '../lib/resumeModel.js'
import { saveResume } from '../lib/idb.js'

function Field({ label, value, onChange, pending = false, textarea = false, rows = 3, className = '' }) {
  return (
    <label className={`field ${className}`}>
      <span>
        {label}
        {pending && <em className="pending-chip">待确认</em>}
      </span>
      {textarea ? (
        <textarea value={value} onChange={(e) => onChange(e.target.value)} rows={rows} />
      ) : (
        <input value={value} onChange={(e) => onChange(e.target.value)} />
      )}
    </label>
  )
}

function Block({ title, children }) {
  return (
    <section className="review-section">
      <h3>{title}</h3>
      {children}
    </section>
  )
}

export default function ParseReview({ parsed, onSave, onBack }) {
  const [draft, setDraft] = useState(() => structuredClone(parsed))
  const [saving, setSaving] = useState(false)
  const [saveError, setSaveError] = useState('')
  const [jdBusy, setJdBusy] = useState(false)
  const [jdError, setJdError] = useState('')
  const pending = new Set(draft.pendingFlags || [])

  const update = (path, value) => {
    const next = structuredClone(draft)
    setAtPath(next, path, value)
    next.pendingFlags = (next.pendingFlags || []).filter((flag) => flag !== path)
    setDraft(next)
  }

  const updateList = (kind, index, patch) => {
    const next = structuredClone(draft)
    next[kind][index] = { ...next[kind][index], ...patch }
    const key = Object.keys(patch)[0]
    if (key === 'bullets') {
      next.pendingFlags = (next.pendingFlags || []).filter(
        (flag) => !flag.startsWith(`${kind}.${index}.bullets`)
      )
    } else if (key) {
      next.pendingFlags = (next.pendingFlags || []).filter(
        (flag) => flag !== `${kind}.${index}.${key}`
      )
    }
    setDraft(next)
  }

  const addItem = (kind) => {
    const next = structuredClone(draft)
    const newId = uid()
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
      next.skills.push({ id: newId, name: '', level: 80 })
    }
    if (kind === 'certificates') {
      next.certificates.push('')
    }
    if (kind === 'languages') {
      next.languages.push('')
    }
    setDraft(next)
  }

  const readJdImage = (event) => {
    const file = event.target.files?.[0]
    if (!file) return
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      setJdError('请选择 JPG、PNG 或 WebP 格式的岗位 JD 图片')
      return
    }
    const reader = new FileReader()
    reader.onload = () => update('target.jdImageDataUrl', reader.result)
    reader.onerror = () => setJdError('岗位 JD 图片读取失败')
    reader.readAsDataURL(file)
  }

  const analyzeJd = async () => {
    const imageUrl = draft.target?.jdImageDataUrl
    if (!imageUrl) {
      setJdError('请先上传岗位 JD 图片')
      return
    }
    setJdBusy(true)
    setJdError('')
    try {
      const text = await analyzeJdImage(imageUrl)
      update('target.jd', text)
    } catch (err) {
      setJdError(err instanceof Error ? err.message : '岗位 JD 识别失败')
    } finally {
      setJdBusy(false)
    }
  }

  const removeItem = (kind, index) => {
    const next = structuredClone(draft)
    next[kind].splice(index, 1)
    const prefix = `${kind}.`
    next.pendingFlags = (next.pendingFlags || [])
      .map((flag) => {
        if (!flag.startsWith(prefix)) return flag
        const match = flag.match(new RegExp(`^${kind}\\.(\\d+)(.*)$`))
        if (!match) return flag
        const itemIndex = Number(match[1])
        if (itemIndex === index) return null
        if (itemIndex > index) return `${kind}.${itemIndex - 1}${match[2]}`
        return flag
      })
      .filter(Boolean)
    setDraft(next)
  }

  const save = async () => {
    setSaveError('')
    setSaving(true)
    try {
      const fallback = createBlankResume()
      const resume = {
        ...fallback,
        ...draft,
        id: draft.id || fallback.id,
        title: draft.basic?.name ? `${draft.basic.name}的简历` : '未命名简历',
        education: draft.education?.length ? draft.education : fallback.education,
        experience: draft.experience?.length ? draft.experience : fallback.experience,
        projects: draft.projects?.length ? draft.projects : fallback.projects,
        skills: draft.skills?.length ? draft.skills : fallback.skills,
        certificates: draft.certificates?.length ? draft.certificates : fallback.certificates,
        languages: draft.languages?.length ? draft.languages : fallback.languages
      }
      await saveResume(resume)
      onSave(resume)
    } catch (err) {
      setSaveError(err instanceof Error ? err.message : '保存失败，请重试')
    } finally {
      setSaving(false)
    }
  }

  const bulletsValue = (items) => (Array.isArray(items) ? items.join('\n') : '')

  return (
    <main className="review-page">
      <button className="back-btn" onClick={onBack} disabled={saving}>
        <ArrowLeft size={17} />
        返回
      </button>
      <fieldset className="review-panel" disabled={saving}>
        <header className="review-head">
          <div>
            <h2>确认解析结果</h2>
            <span>{pending.size} 项待确认</span>
          </div>
          {draft.basic?.photoDataUrl && (
            <img className="photo-preview" src={draft.basic.photoDataUrl} alt="一寸照片预览" />
          )}
        </header>

        <Block title="基本信息">
          <div className="review-grid">
            <Field label="姓名" value={draft.basic?.name || ''} pending={pending.has('basic.name')} onChange={(v) => update('basic.name', v)} />
            <Field label="性别" value={draft.basic?.gender || ''} pending={pending.has('basic.gender')} onChange={(v) => update('basic.gender', v)} />
            <Field label="生日" value={draft.basic?.birthday || ''} pending={pending.has('basic.birthday')} onChange={(v) => update('basic.birthday', v)} />
            <Field label="目标职位" value={draft.basic?.headline || ''} pending={pending.has('basic.headline')} onChange={(v) => update('basic.headline', v)} />
            <Field label="电话" value={draft.basic?.phone || ''} pending={pending.has('basic.phone')} onChange={(v) => update('basic.phone', v)} />
            <Field label="邮箱" value={draft.basic?.email || ''} pending={pending.has('basic.email')} onChange={(v) => update('basic.email', v)} />
            <Field label="现居" value={draft.basic?.location || ''} pending={pending.has('basic.location')} onChange={(v) => update('basic.location', v)} />
            <Field label="工作年限" value={draft.basic?.years || ''} pending={pending.has('basic.years')} onChange={(v) => update('basic.years', v)} />
            <Field label="个人主页" value={draft.basic?.website || ''} pending={pending.has('basic.website')} onChange={(v) => update('basic.website', v)} />
            <Field className="field-wide" label="个人概述" textarea rows={4} value={draft.basic?.summary || ''} pending={pending.has('basic.summary')} onChange={(v) => update('basic.summary', v)} />
          </div>
        </Block>

        <Block title="教育经历">
          {(draft.education || []).map((item, idx) => (
            <div className="review-item-card" key={item.id || idx}>
              <button className="icon-btn danger" onClick={() => removeItem('education', idx)} aria-label="删除教育经历">
                <Trash2 size={15} />
              </button>
              <div className="review-grid">
                <Field label="学校" value={item.school || ''} pending={pending.has(`education.${idx}.school`)} onChange={(v) => updateList('education', idx, { school: v })} />
                <Field label="学历" value={item.degree || ''} pending={pending.has(`education.${idx}.degree`)} onChange={(v) => updateList('education', idx, { degree: v })} />
                <Field label="专业" value={item.major || ''} pending={pending.has(`education.${idx}.major`)} onChange={(v) => updateList('education', idx, { major: v })} />
                <Field label="开始时间" value={item.start || ''} pending={pending.has(`education.${idx}.start`)} onChange={(v) => updateList('education', idx, { start: v })} />
                <Field label="结束时间" value={item.end || ''} pending={pending.has(`education.${idx}.end`)} onChange={(v) => updateList('education', idx, { end: v })} />
                <Field label="GPA" value={item.gpa || ''} pending={pending.has(`education.${idx}.gpa`)} onChange={(v) => updateList('education', idx, { gpa: v })} />
                <Field className="field-wide" label="补充说明" value={item.note || ''} pending={pending.has(`education.${idx}.note`)} onChange={(v) => updateList('education', idx, { note: v })} />
              </div>
            </div>
          ))}
          <button className="btn btn-ghost btn-sm" onClick={() => addItem('education')}>
            <Plus size={15} />
            添加教育经历
          </button>
        </Block>

        <Block title="工作经历">
          {(draft.experience || []).map((item, idx) => (
            <div className="review-item-card" key={item.id || idx}>
              <button className="icon-btn danger" onClick={() => removeItem('experience', idx)} aria-label="删除工作经历">
                <Trash2 size={15} />
              </button>
              <div className="review-grid">
                <Field label="公司" value={item.company || ''} pending={pending.has(`experience.${idx}.company`)} onChange={(v) => updateList('experience', idx, { company: v })} />
                <Field label="职位" value={item.role || ''} pending={pending.has(`experience.${idx}.role`)} onChange={(v) => updateList('experience', idx, { role: v })} />
                <Field label="地点" value={item.location || ''} pending={pending.has(`experience.${idx}.location`)} onChange={(v) => updateList('experience', idx, { location: v })} />
                <Field label="开始时间" value={item.start || ''} pending={pending.has(`experience.${idx}.start`)} onChange={(v) => updateList('experience', idx, { start: v })} />
                <Field label="结束时间" value={item.end || ''} pending={pending.has(`experience.${idx}.end`)} onChange={(v) => updateList('experience', idx, { end: v })} />
                <Field label="月薪" value={item.salary || ''} pending={pending.has(`experience.${idx}.salary`)} onChange={(v) => updateList('experience', idx, { salary: v })} />
                <Field className="field-wide" label="成果描述" textarea rows={4} value={bulletsValue(item.bullets)} pending={Array.from(pending).some((path) => path.startsWith(`experience.${idx}.bullets`))} onChange={(v) => updateList('experience', idx, { bullets: v.split('\n') })} />
              </div>
            </div>
          ))}
          <button className="btn btn-ghost btn-sm" onClick={() => addItem('experience')}>
            <Plus size={15} />
            添加工作经历
          </button>
        </Block>

        <Block title="项目经历">
          {(draft.projects || []).map((item, idx) => (
            <div className="review-item-card" key={item.id || idx}>
              <button className="icon-btn danger" onClick={() => removeItem('projects', idx)} aria-label="删除项目经历">
                <Trash2 size={15} />
              </button>
              <div className="review-grid">
                <Field label="项目名称" value={item.name || ''} pending={pending.has(`projects.${idx}.name`)} onChange={(v) => updateList('projects', idx, { name: v })} />
                <Field label="角色" value={item.role || ''} pending={pending.has(`projects.${idx}.role`)} onChange={(v) => updateList('projects', idx, { role: v })} />
                <Field label="开始时间" value={item.start || ''} pending={pending.has(`projects.${idx}.start`)} onChange={(v) => updateList('projects', idx, { start: v })} />
                <Field label="结束时间" value={item.end || ''} pending={pending.has(`projects.${idx}.end`)} onChange={(v) => updateList('projects', idx, { end: v })} />
                <Field className="field-wide" label="项目/作品网址" value={item.link || ''} pending={pending.has(`projects.${idx}.link`)} onChange={(v) => updateList('projects', idx, { link: v })} />
                <Field className="field-wide" label="项目描述" textarea rows={3} value={bulletsValue(item.bullets)} pending={Array.from(pending).some((path) => path.startsWith(`projects.${idx}.bullets`))} onChange={(v) => updateList('projects', idx, { bullets: v.split('\n') })} />
              </div>
            </div>
          ))}
          <button className="btn btn-ghost btn-sm" onClick={() => addItem('projects')}>
            <Plus size={15} />
            添加项目经历
          </button>
        </Block>

        <Block title="技能证书">
          <div className="review-grid">
            {(draft.skills || []).map((skill, idx) => (
              <div className="skill-editor-row" key={skill.id || idx}>
                <Field label="技能名称" value={skill.name || ''} pending={pending.has(`skills.${idx}.name`)} onChange={(v) => updateList('skills', idx, { name: v })} />
                <label className="field skill-level">
                  <span>
                    熟练度 {skill.level || 0}%
                    {pending.has(`skills.${idx}.level`) && <em className="pending-chip">待确认</em>}
                  </span>
                  <input type="range" min="0" max="100" value={skill.level || 0} onChange={(e) => updateList('skills', idx, { level: Number(e.target.value) })} />
                </label>
                <button className="icon-btn danger" onClick={() => removeItem('skills', idx)} aria-label="删除技能">
                  <Trash2 size={15} />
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
            {(draft.certificates || []).map((cert, idx) => (
              <div className="cert-row" key={idx}>
                <Field label={`证书 ${idx + 1}`} value={cert || ''} pending={pending.has(`certificates.${idx}`)} onChange={(v) => update(`certificates.${idx}`, v)} />
                <button className="icon-btn danger" onClick={() => removeItem('certificates', idx)} aria-label="删除证书">
                  <Trash2 size={15} />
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
            {(draft.languages || []).map((lang, idx) => (
              <div className="cert-row" key={idx}>
                <Field label={`语言 ${idx + 1}`} value={lang || ''} pending={pending.has(`languages.${idx}`)} onChange={(v) => update(`languages.${idx}`, v)} />
                <button className="icon-btn danger" onClick={() => removeItem('languages', idx)} aria-label="删除语言">
                  <Trash2 size={15} />
                </button>
              </div>
            ))}
            <button className="btn btn-ghost btn-sm" onClick={() => addItem('languages')}>
              <Plus size={15} />
              添加语言
            </button>
          </div>
        </Block>

        <Block title="自我评价与客户需求">
          <div className="review-grid">
            <Field className="field-wide" label="自我评价" textarea rows={4} value={draft.evaluation || ''} pending={pending.has('evaluation')} onChange={(v) => update('evaluation', v)} />
            <Field label="目标岗位" value={draft.target?.role || ''} pending={pending.has('target.role')} onChange={(v) => update('target.role', v)} />
            <Field label="目标行业" value={draft.target?.industry || ''} pending={pending.has('target.industry')} onChange={(v) => update('target.industry', v)} />
            <Field label="意向城市" value={draft.target?.city || ''} pending={pending.has('target.city')} onChange={(v) => update('target.city', v)} />
            <Field label="期望月薪" value={draft.target?.salary || ''} pending={pending.has('target.salary')} onChange={(v) => update('target.salary', v)} />
            <Field label="求职类型" value={draft.target?.jobType || '全职'} pending={pending.has('target.jobType')} onChange={(v) => update('target.jobType', v)} />
            <Field className="field-wide" label="岗位 JD" textarea rows={3} value={draft.target?.jd || ''} pending={pending.has('target.jd')} onChange={(v) => update('target.jd', v)} />
            <label className="photo-upload">
              <span>岗位 JD 图片</span>
              <input type="file" accept="image/jpeg,image/png,image/webp" onChange={readJdImage} />
            </label>
            {draft.target?.jdImageDataUrl && (
              <img className="photo-preview" src={draft.target.jdImageDataUrl} alt="岗位 JD 图片预览" />
            )}
            <button className="btn btn-ghost btn-sm" disabled={jdBusy} onClick={analyzeJd}>
              {jdBusy ? '识别中' : 'AI 识别 JD 图片'}
            </button>
            {jdError && <p className="import-error" role="alert">{jdError}</p>}
            <Field className="field-wide" label="客户备注" textarea rows={2} value={draft.target?.notes || ''} pending={pending.has('target.notes')} onChange={(v) => update('target.notes', v)} />
          </div>
        </Block>

        <footer className="review-actions">
          {saveError && <p className="import-error" role="alert">{saveError}</p>}
          <button className="btn btn-primary" disabled={saving} onClick={save}>
            <Save size={16} />
            {saving ? '保存中' : '保存并进入编辑'}
          </button>
        </footer>
      </fieldset>
    </main>
  )
}
