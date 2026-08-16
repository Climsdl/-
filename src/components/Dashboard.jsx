import { FileText, FolderOpen, LayoutTemplate, MoreHorizontal, Plus, Sparkles, Trash2 } from 'lucide-react'
import { templates } from '../data/templates.js'

function MiniSheet({ templateId }) {
  const template = templates.find((t) => t.id === templateId) || templates[0]
  return (
    <div className="mini-sheet" style={{ '--accent': template.accent, '--soft': template.soft }}>
      <div className="mini-head" />
      <div className="mini-line long" />
      <div className="mini-line" />
      <div className="mini-block">
        <span />
        <span />
        <span />
      </div>
      <div className="mini-block short">
        <span />
        <span />
      </div>
    </div>
  )
}

function completionOf(resume) {
  const checks = [
    resume.basic.name,
    resume.basic.headline,
    resume.basic.summary,
    resume.experience[0]?.company,
    resume.experience[0]?.bullets.join(''),
    resume.projects[0]?.name,
    resume.skills.filter((s) => s.name).length,
    resume.evaluation
  ]
  const filled = checks.filter((v) => v && String(v).trim()).length
  return Math.round((filled / checks.length) * 100)
}

function formatTime(ts) {
  if (!ts) return ''
  const date = new Date(ts)
  const now = new Date()
  if (date.toDateString() === now.toDateString()) {
    return `今天 ${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`
  }
  return `${date.getMonth() + 1}月${date.getDate()}日`
}

export default function Dashboard({ resumes, onCreate, onImport, onOpen, onDelete, onDuplicate }) {
  const avgCompletion = resumes.length
    ? Math.round(resumes.reduce((sum, r) => sum + completionOf(r), 0) / resumes.length)
    : 0

  return (
    <div className="dashboard">
      <header className="app-header">
        <div className="brand">
          <span className="brand-mark">
            <FileText size={19} />
          </span>
          <strong>简历 AI</strong>
        </div>
        <div className="header-links">
          <button onClick={() => document.getElementById('resume-list')?.scrollIntoView({ behavior: 'smooth' })}>
            我的简历
          </button>
          <button onClick={() => document.getElementById('template-grid')?.scrollIntoView({ behavior: 'smooth' })}>
            模板库
          </button>
        </div>
        <button className="btn btn-primary" onClick={onImport}>
          <Plus size={17} />
          新建简历
        </button>
      </header>

      <main className="dashboard-main">
        <section className="dash-overview">
          <div className="dash-copy">
            <span className="dash-eyebrow">AI Resume Studio</span>
            <h1>让每一份经历都更有说服力</h1>
            <p>
              分步填写、实时排版、AI 优化与一键导出，几分钟内完成一份专业简历。
            </p>
          </div>
          <div className="dash-stats">
            <div className="stat-card">
              <strong>{resumes.length}</strong>
              <span>简历数量</span>
            </div>
            <div className="stat-card">
              <strong>{avgCompletion}%</strong>
              <span>平均完成度</span>
            </div>
            <div className="stat-card accent">
              <Sparkles size={18} />
              <span>AI 优化已就绪</span>
            </div>
          </div>
        </section>

        <section className="dash-section" id="resume-list">
          <div className="section-head">
            <div>
              <h2>我的简历</h2>
              <span>{resumes.length} 份</span>
            </div>
            <button className="btn btn-ghost" onClick={onImport}>
              <Plus size={16} />
              新建
            </button>
          </div>
          {resumes.length === 0 ? (
            <div className="empty-state">
              <FolderOpen size={26} />
              <strong>还没有简历</strong>
              <button className="btn btn-primary" onClick={onImport}>
                创建第一份
              </button>
            </div>
          ) : (
            <div className="resume-grid">
              {resumes.map((resume) => {
                const template = templates.find((t) => t.id === resume.templateId) || templates[0]
                return (
                  <article className="resume-card" key={resume.id}>
                    <button className="mini-sheet-wrap" onClick={() => onOpen(resume.id)}>
                      <MiniSheet templateId={resume.templateId} />
                    </button>
                    <div className="resume-card-body">
                      <div>
                        <strong>{resume.title || '未命名简历'}</strong>
                        <span>{template.name} · {formatTime(resume.updatedAt)}</span>
                      </div>
                      <div className="card-progress">
                        <span style={{ width: `${completionOf(resume)}%` }} />
                      </div>
                      <div className="resume-card-actions">
                        <button className="btn btn-ghost btn-sm" onClick={() => onOpen(resume.id)}>
                          编辑
                        </button>
                        <button className="btn btn-ghost btn-sm" onClick={() => onDuplicate(resume.id)}>
                          复制
                        </button>
                        <button className="icon-btn danger" onClick={() => onDelete(resume.id)} aria-label="删除">
                          <Trash2 size={15} />
                        </button>
                      </div>
                    </div>
                  </article>
                )
              })}
            </div>
          )}
        </section>

        <section className="dash-section" id="template-grid">
          <div className="section-head">
            <div>
              <h2>模板库</h2>
              <span>按行业与场景选择</span>
            </div>
            <LayoutTemplate size={18} />
          </div>
          <div className="template-grid">
            {templates.map((template) => (
              <article className="template-card" key={template.id}>
                <MiniSheet templateId={template.id} />
                <div className="template-card-body">
                  <div>
                    <strong>{template.name}</strong>
                    <span>{template.category}</span>
                  </div>
                  <button
                    className="btn btn-sm"
                    onClick={() => onCreate(template.id)}
                  >
                    使用此模板
                  </button>
                </div>
              </article>
            ))}
          </div>
        </section>
      </main>

      <footer className="app-footer">
        <span>简历 AI</span>
        <MoreHorizontal size={14} />
      </footer>
    </div>
  )
}
