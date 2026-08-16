import { getTemplate } from '../data/templates.js'

function Section({ title, children, className = '' }) {
  return (
    <section className={`rv-section ${className}`}>
      <h2 className="rv-section-title">{title}</h2>
      {children}
    </section>
  )
}

export default function ResumeDocument({
  resume,
  templateId,
  editable = false,
  onFieldChange,
  className = '',
  ariaHidden = false
}) {
  const template = getTemplate(templateId)
  const { basic, education, experience, projects, skills, certificates, evaluation } = resume

  const field = (path, value, extraClass = '') => (
    <span
      className={`rv-text ${extraClass} ${editable ? 'rv-editable' : ''}`}
      contentEditable={editable}
      suppressContentEditableWarning
      onBlur={(e) => onFieldChange && onFieldChange(path, e.currentTarget.innerText)}
    >
      {value || (editable ? '\u00A0' : '')}
    </span>
  )

  const bulletField = (path, value) => (
    <div
      className={`rv-bullet ${editable ? 'rv-editable' : ''}`}
      contentEditable={editable}
      suppressContentEditableWarning
      onBlur={(e) => onFieldChange && onFieldChange(path, e.currentTarget.innerText)}
    >
      {value || (editable ? '\u00A0' : '')}
    </div>
  )

  const renderEducation = () =>
    education.map((item, idx) => (
      <div className="rv-entry" key={item.id}>
        <div className="rv-entry-head">
          <div className="rv-entry-title-group">
            <span className="rv-entry-role">{field(`education.${idx}.school`, item.school)}</span>
            <span className="rv-entry-sub">
              {field(`education.${idx}.degree`, item.degree, 'rv-sep')}
              {field(`education.${idx}.major`, item.major, 'rv-sep')}
            </span>
          </div>
          <span className="rv-entry-date">
            {field(`education.${idx}.start`, item.start)}
            {item.start || item.end ? ' - ' : ''}
            {field(`education.${idx}.end`, item.end)}
          </span>
        </div>
        {(item.gpa || item.note) && (
          <div className="rv-entry-meta">
            {field(`education.${idx}.gpa`, item.gpa, 'rv-meta-item')}
            {field(`education.${idx}.note`, item.note, 'rv-meta-item')}
          </div>
        )}
      </div>
    ))

  const renderEntries = (items, prefix, bulletsKey) =>
    items.map((item, idx) => (
      <div className="rv-entry" key={item.id}>
        <div className="rv-entry-head">
          <div className="rv-entry-title-group">
            <span className="rv-entry-role">{field(`${prefix}.${idx}.role`, item.role)}</span>
            <span className="rv-entry-sub">
              {field(`${prefix}.${idx}.company`, item.company, 'rv-sep')}
              {item.location ? field(`${prefix}.${idx}.location`, item.location, 'rv-sep') : null}
            </span>
          </div>
          <span className="rv-entry-date">
            {field(`${prefix}.${idx}.start`, item.start)}
            {item.start || item.end ? ' - ' : ''}
            {field(`${prefix}.${idx}.end`, item.end)}
          </span>
        </div>
        <div className="rv-bullets">
          {item[bulletsKey].map((line, lineIdx) => (
            <div className="rv-bullet-row" key={`${item.id}-${lineIdx}`}>
              <span className="rv-bullet-mark" />
              {bulletField(`${prefix}.${idx}.${bulletsKey}.${lineIdx}`, line)}
            </div>
          ))}
        </div>
      </div>
    ))

  const renderSkills = () => (
    <div className="rv-skills">
      {skills.map((skill, idx) => (
        <div className="rv-skill" key={skill.id}>
          <span className="rv-skill-name">{field(`skills.${idx}.name`, skill.name)}</span>
          <span className="rv-skill-track">
            <span className="rv-skill-fill" style={{ width: `${Math.max(0, Math.min(100, skill.level))}%` }} />
          </span>
        </div>
      ))}
    </div>
  )

  const renderCertificates = () => (
    <div className="rv-cert-list">
      {certificates.map((cert, idx) => (
        <div className="rv-cert-item" key={`${idx}`}>
          <span className="rv-bullet-mark" />
          {field(`certificates.${idx}`, cert)}
        </div>
      ))}
    </div>
  )

  const contactBlock = (compact = false) => (
    <div className={compact ? 'rv-contact rv-contact-compact' : 'rv-contact'}>
      <span>{field('basic.phone', basic.phone)}</span>
      <span>{field('basic.email', basic.email)}</span>
      <span>{field('basic.location', basic.location)}</span>
      <span>{field('basic.years', basic.years)}</span>
      {basic.website ? <span>{field('basic.website', basic.website)}</span> : null}
    </div>
  )

  const sharedMain = () => (
    <>
      {basic.summary ? (
        <Section title="个人概述">
          <div className="rv-summary">{field('basic.summary', basic.summary)}</div>
        </Section>
      ) : null}
      {experience.some((e) => e.company || e.role || e.bullets.join('')) ? (
        <Section title="工作经历">
          {renderEntries(experience, 'experience', 'bullets')}
        </Section>
      ) : null}
      {projects.some((p) => p.name || p.bullets.join('')) ? (
        <Section title="项目经历">
          {renderEntries(projects, 'projects', 'bullets')}
        </Section>
      ) : null}
      {education.some((e) => e.school || e.major) ? (
        <Section title="教育经历">
          {renderEducation()}
        </Section>
      ) : null}
    </>
  )

  const sideBlock = () => (
    <>
      {skills.some((s) => s.name) ? <Section title="核心技能">{renderSkills()}</Section> : null}
      {certificates.some((c) => c) ? (
        <Section title="证书荣誉">{renderCertificates()}</Section>
      ) : null}
      {evaluation ? (
        <Section title="自我评价">
          <div className="rv-summary">{field('evaluation', evaluation)}</div>
        </Section>
      ) : null}
    </>
  )

  return (
    <div
      className={`resume-sheet sheet-${templateId} ${className}`}
      style={{ '--accent': template.accent, '--accent-soft': template.soft }}
      aria-hidden={ariaHidden}
    >
      {templateId === 'classic' && (
        <>
          <header className="rv-classic-header">
            <div className="rv-classic-id">
              <h1 className="rv-name">{field('basic.name', basic.name)}</h1>
              <p className="rv-headline">{field('basic.headline', basic.headline)}</p>
            </div>
            {contactBlock(true)}
          </header>
          <div className="rv-classic-body">
            <main className="rv-main">{sharedMain()}</main>
            <aside className="rv-aside">{sideBlock()}</aside>
          </div>
        </>
      )}

      {templateId === 'modern' && (
        <div className="rv-modern-grid">
          <aside className="rv-modern-side">
            <div className="rv-avatar" style={{ background: basic.avatarColor || template.accent }}>
              {(basic.name || '?').slice(0, 1).toUpperCase()}
            </div>
            {contactBlock(true)}
            {sideBlock()}
          </aside>
          <main className="rv-modern-main">
            <header className="rv-modern-header">
              <h1 className="rv-name">{field('basic.name', basic.name)}</h1>
              <p className="rv-headline">{field('basic.headline', basic.headline)}</p>
            </header>
            {sharedMain()}
          </main>
        </div>
      )}

      {templateId === 'formal' && (
        <>
          <header className="rv-formal-header">
            <p className="rv-formal-overline">{field('basic.years', basic.years)}</p>
            <h1 className="rv-name">{field('basic.name', basic.name)}</h1>
            <p className="rv-headline">{field('basic.headline', basic.headline)}</p>
            {contactBlock(true)}
          </header>
          <main className="rv-main rv-formal-main">{sharedMain()}</main>
          {evaluation ? (
            <div className="rv-formal-footer">
              <Section title="自我评价">
                <div className="rv-summary">{field('evaluation', evaluation)}</div>
              </Section>
            </div>
          ) : null}
        </>
      )}

      {templateId === 'creative' && (
        <>
          <header className="rv-creative-header">
            <div>
              <h1 className="rv-name">{field('basic.name', basic.name)}</h1>
              <p className="rv-headline">{field('basic.headline', basic.headline)}</p>
            </div>
            <div className="rv-creative-mark" />
          </header>
          <div className="rv-creative-grid">
            <main className="rv-main">{sharedMain()}</main>
            <aside className="rv-aside rv-creative-side">{sideBlock()}</aside>
          </div>
        </>
      )}
    </div>
  )
}
