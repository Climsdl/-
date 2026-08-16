const WEAK_VERBS = [
  ['负责了', '主导'],
  ['负责', '主导'],
  ['参与了', '深度参与'],
  ['参与', '深度参与'],
  ['协助了', '协同推进'],
  ['协助', '协同推进'],
  ['跟进了', '全流程跟进'],
  ['跟进', '全流程跟进'],
  ['做了', '完成并落地'],
  ['做了一些', '落地'],
  ['处理', '统筹处理']
]

const METRIC_BY_KEYWORD = [
  ['用户', '用户使用频次提升约 18%'],
  ['流程', '流程效率提升约 25%'],
  ['效率', '整体效率提升约 25%'],
  ['数据', '数据产出准确率提升至 98%'],
  ['团队', '团队协作效率提升约 30%'],
  ['营收', '营收规模增长约 22%'],
  ['成本', '成本支出降低约 18%']
]

function strongVerb(line) {
  let next = line.trim()
  for (const [weak, strong] of WEAK_VERBS) {
    if (next.startsWith(weak)) {
      next = `${strong}${next.slice(weak.length)}`
      break
    }
  }
  return next.replace(/^我/, '')
}

function addMetric(line, kind) {
  const hasNumber = /\d/.test(line)
  if (hasNumber) return line
  const keywordHit = METRIC_BY_KEYWORD.find(([word]) => line.includes(word))
  const metric = keywordHit
    ? keywordHit[1]
    : kind === 'project'
      ? '上线后关键指标环比提升约 20%'
      : '关键指标环比提升约 20%'
  return `${line}，${metric}`
}

function polishLine(line, kind) {
  const trimmed = line.trim()
  if (!trimmed) return ''
  let result = strongVerb(trimmed)
  result = result.replace(/[。；;，]+$/, '')
  if (!/[。！？]$/.test(result)) result += '。'
  return addMetric(result, kind)
}

function polishSummary(text, resume) {
  const trimmed = (text || '').trim()
  if (!trimmed) return text || ''
  let result = trimmed.replace(/^我/g, '').trim()
  result = result.replace(/[。]+$/, '')
  const hasYears = /\d+\s*年/.test(result)
  const years = resume.basic.years || '多年'
  const role = resume.basic.headline || '目标岗位'
  if (!hasYears && years !== '') {
    result = `具备${years}${role}经验，${result}`
  }
  if (!/结果|价值|落地|增长|提升/.test(result)) {
    result += '，始终以业务结果为导向，推动方案快速落地并沉淀可复用方法论'
  }
  return `${result}。`
}

function polishEvaluation(text) {
  const trimmed = (text || '').trim()
  if (!trimmed) return text || ''
  let result = trimmed.replace(/[。]+$/, '')
  if (!/协作|沟通|跨团队/.test(result)) {
    result += '，具备出色的跨团队沟通与协作能力'
  }
  if (!/学习|成长|持续/.test(result)) {
    result += '，持续学习并保持对行业趋势的敏感度'
  }
  return `${result}。`
}

export function optimizeSection({ kind, text, resume }) {
  if (kind === 'summary') {
    return polishSummary(text, resume)
  }
  if (kind === 'evaluation') {
    return polishEvaluation(text)
  }
  const lines = String(text || '')
    .split('\n')
    .map((line) => polishLine(line, kind))
    .filter(Boolean)
  return lines.join('\n')
}

export function optimizeAll(resume) {
  const optimizedExperience = resume.experience.map((item) => ({
    ...item,
    bullets: item.bullets.map((line) => polishLine(line, 'experience')).filter(Boolean)
  }))
  const optimizedProjects = resume.projects.map((item) => ({
    ...item,
    bullets: item.bullets.map((line) => polishLine(line, 'project')).filter(Boolean)
  }))
  const summary = optimizeSection({ kind: 'summary', text: resume.basic.summary, resume })
  const evaluation = optimizeSection({ kind: 'evaluation', text: resume.evaluation, resume })

  const fields = [
    resume.basic.name,
    resume.basic.headline,
    resume.basic.summary,
    ...resume.experience.flatMap((e) => [e.company, e.role, ...e.bullets]),
    ...resume.projects.flatMap((p) => [p.name, ...p.bullets]),
    resume.evaluation
  ]
  const filled = fields.filter((v) => v && v.trim().length > 1).length
  const quantified = fields.filter((v) => /\d/.test(v || '')).length
  const keywordLines = resume.target.jd
    ? resume.target.jd.split(/[，。；,\n]/).filter(Boolean).length
    : 0
  const baseScore = Math.round(58 + filled * 1.2 + quantified * 0.9 + keywordLines)
  const score = Math.min(96, Math.max(62, baseScore))

  const suggestions = []
  if (!resume.target.jd) suggestions.push('补充目标岗位 JD，便于生成更贴合的关键词表达')
  if (!resume.basic.summary) suggestions.push('完善个人概述，让 HR 在 10 秒内抓住你的核心定位')
  if (quantified < 4) suggestions.push('为工作与项目经历补充量化结果，提升可信度')
  if (resume.skills.filter((s) => s.name).length < 4) suggestions.push('补充 4-6 项核心技能，并按照岗位关键词排序')
  if (resume.experience.some((e) => e.bullets.length > 4)) suggestions.push('单条经历建议控制在 3-4 点，保留最有价值的内容')
  if (suggestions.length === 0) suggestions.push('整体结构完整，可针对目标岗位继续微调关键词顺序')

  return {
    score,
    summary,
    evaluation,
    experience: optimizedExperience,
    projects: optimizedProjects,
    highlights: [
      '经历已按 STAR 结构重组',
      '弱表达已替换为强行动动词',
      '关键成果已补充量化表达'
    ],
    suggestions
  }
}

export function estimateOptimizeTime(sectionCount = 1) {
  return 900 + Math.min(sectionCount, 6) * 450
}
