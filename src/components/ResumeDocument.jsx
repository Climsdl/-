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
  const {
    basic,
    education = [],
    experience = [],
    projects = [],
    skills = [],
    certificates = [],
    languages = [],
    evaluation = '',
    target = {}
  } = resume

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

  const renderEntries = (items, prefix, bulletsKey, withLink = false) =>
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
        {withLink && item.link ? (
          <div className="rv-project-link">
            <a
              href={item.link}
              target="_blank"
              rel="noreferrer"
              onClick={(e) => editable && e.preventDefault()}
            >
              {field(`${prefix}.${idx}.link`, item.link)}
            </a>
          </div>
        ) : null}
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

  const renderWpsSkills = () => (
    <div className="wps-skill-block">
      <div className="wps-skill-column">
        <strong>技能</strong>
        <ul>
          {skills.filter((skill) => skill.name).map((skill, idx) => (
            <li key={skill.id}>
              <span className="wps-skill-dot" />
              {field(`skills.${idx}.name`, skill.name)}
            </li>
          ))}
        </ul>
      </div>
      <div className="wps-skill-column">
        <strong>语言</strong>
        <ul>
          {languages.filter(Boolean).map((lang, idx) => (
            <li key={`${idx}`}>
              <span className="wps-skill-dot" />
              {field(`languages.${idx}`, lang)}
            </li>
          ))}
        </ul>
      </div>
      <span className="wps-skill-note">技能要求和岗位所匹配</span>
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

  const renderPhoto = () =>
    basic.photoDataUrl ? (
      <img className="wps-photo" src={basic.photoDataUrl} alt={`${basic.name || '简历'}照片`} />
    ) : (
      <div className="wps-photo-placeholder">{(basic.name || '?').slice(0, 1).toUpperCase()}</div>
    )

  const renderInfoPair = (label, node) => (
    <div className="wps-design-info-item">
      <span className="wps-design-info-label">{label}</span>
      {node}
    </div>
  )

  const renderWpsBlue = () => {
    const showAside =
      skills.some((s) => s.name) ||
      languages.some((lang) => lang) ||
      certificates.some((c) => c)

    return (
      <>
        <header className="wps-blue-header">
          <div className="wps-photo-wrap">{renderPhoto()}</div>
          <div className="wps-blue-id">
            <h1 className="rv-name">{field('basic.name', basic.name)}</h1>
            <p className="rv-headline">{field('basic.headline', basic.headline)}</p>
            {contactBlock()}
          </div>
        </header>
        <div className={`wps-blue-body ${showAside ? '' : 'wps-blue-body-solo'}`}>
          <main className="wps-blue-main">
            {basic.summary ? (
              <Section title="个人概述">
                <div className="rv-summary">{field('basic.summary', basic.summary)}</div>
              </Section>
            ) : null}
            {education.some((e) => e.school || e.major) ? (
              <Section title="教育经历">{renderEducation()}</Section>
            ) : null}
            {experience.some((e) => e.company || e.role || e.bullets.join('')) ? (
              <Section title="工作经历">{renderEntries(experience, 'experience', 'bullets')}</Section>
            ) : null}
            {projects.some((p) => p.name || p.link || p.bullets.join('')) ? (
              <Section title="项目经历">{renderEntries(projects, 'projects', 'bullets', true)}</Section>
            ) : null}
            {evaluation ? (
              <Section title="自我评价">
                <div className="rv-summary">{field('evaluation', evaluation)}</div>
              </Section>
            ) : null}
          </main>
          {showAside ? (
            <aside className="wps-blue-aside">
              {(skills.some((s) => s.name) || languages.some((lang) => lang)) ? (
                <Section title="技能" className="rv-section-centered">{renderWpsSkills()}</Section>
              ) : null}
              {certificates.some((c) => c) ? (
                <Section title="证书荣誉">{renderCertificates()}</Section>
              ) : null}
            </aside>
          ) : null}
        </div>
      </>
    )
  }

  const renderWpsClassic = () => (
    <>
      <header className="wps-classic-header">
        <div className="wps-photo-wrap">{renderPhoto()}</div>
        <div className="wps-classic-id">
          <h1 className="rv-name">{field('basic.name', basic.name)}</h1>
          <p className="rv-headline">{field('basic.headline', basic.headline)}</p>
          {contactBlock()}
        </div>
      </header>
      <main className="wps-classic-main">
        {evaluation ? (
          <Section title="自我评价">
            <div className="rv-summary">{field('evaluation', evaluation)}</div>
          </Section>
        ) : null}
        {(skills.some((s) => s.name) || languages.some((lang) => lang)) ? (
          <Section title="技能" className="rv-section-centered">{renderWpsSkills()}</Section>
        ) : null}
        {education.some((e) => e.school || e.major) ? (
          <Section title="教育经历">{renderEducation()}</Section>
        ) : null}
        {experience.some((e) => e.company || e.role || e.bullets.join('')) ? (
          <Section title="工作经历">{renderEntries(experience, 'experience', 'bullets')}</Section>
        ) : null}
        {projects.some((p) => p.name || p.link || p.bullets.join('')) ? (
          <Section title="项目经历">{renderEntries(projects, 'projects', 'bullets', true)}</Section>
        ) : null}
        {certificates.some((c) => c) ? (
          <Section title="荣誉证书">{renderCertificates()}</Section>
        ) : null}
      </main>
    </>
  )

  const renderWpsDesign = () => (
    <>
      <header className="wps-design-header">
        <div className="wps-design-title">
          <h1 className="wps-design-heading">PERSONAL RESUME</h1>
          <p className="wps-design-name">{field('basic.name', basic.name)}</p>
        </div>
        <div className="wps-photo-wrap">{renderPhoto()}</div>
      </header>
      <div className="wps-design-info">
        {renderInfoPair('姓名', field('basic.name', basic.name))}
        {renderInfoPair('生日', field('basic.birthday', basic.birthday))}
        {renderInfoPair('现居', field('basic.location', basic.location))}
        {renderInfoPair('学校', field('education.0.school', education[0]?.school))}
        {renderInfoPair('电话', field('basic.phone', basic.phone))}
        {renderInfoPair('邮箱', field('basic.email', basic.email))}
      </div>
      <main className="wps-design-main">
        <div className="rv-job-intention">
          <strong>求职意向</strong>
          <span className="rv-job-item">
            <span className="rv-job-label">目标岗位</span>
            {field('target.role', target.role)}
          </span>
          <span className="rv-job-item">
            <span className="rv-job-label">目标城市</span>
            {field('target.city', target.city)}
          </span>
          <span className="rv-job-item">
            <span className="rv-job-label">期望薪资</span>
            {field('target.salary', target.salary)}
          </span>
          <span className="rv-job-item">
            <span className="rv-job-label">工作性质</span>
            {field('target.jobType', target.jobType)}
          </span>
        </div>
        {education.some((e) => e.school || e.major) ? (
          <Section title="教育经历">{renderEducation()}</Section>
        ) : null}
        {(skills.some((s) => s.name) || languages.some((lang) => lang)) ? (
          <Section title="技能" className="rv-section-centered">{renderWpsSkills()}</Section>
        ) : null}
        {projects.some((p) => p.name || p.link || p.bullets.join('')) ? (
          <Section title="项目经历">{renderEntries(projects, 'projects', 'bullets', true)}</Section>
        ) : null}
        {basic.summary || evaluation ? (
          <Section title="自我介绍">
            <div className="rv-summary">
              {basic.summary ? field('basic.summary', basic.summary) : field('evaluation', evaluation)}
            </div>
          </Section>
        ) : null}
        {certificates.some((c) => c) ? (
          <Section title="荣誉奖项">{renderCertificates()}</Section>
        ) : null}
      </main>
    </>
  )

  return (
    <div
      className={`resume-sheet sheet-${template.id} ${className}`}
      style={{ '--accent': template.accent, '--accent-soft': template.soft }}
      aria-hidden={ariaHidden}
    >
      {template.id === 'wps-blue' && renderWpsBlue()}
      {template.id === 'wps-classic' && renderWpsClassic()}
      {template.id === 'wps-design' && renderWpsDesign()}
    </div>
  )
}
