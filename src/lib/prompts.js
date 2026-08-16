export const PARSE_SCHEMA = {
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
    summary: ''
  },
  education: [],
  experience: [],
  projects: [],
  skills: [],
  certificates: [],
  evaluation: '',
  pendingFlags: []
}

export function buildParsePrompt(sourceText) {
  return [
    '你是资深简历顾问。请从下面的客户原始资料中提取结构化简历数据。',
    '规则：',
    '1. 只输出 JSON，不要输出解释文字。',
    '2. 项目经历中若出现作品集、项目网址、GitHub，放入对应项目的 link 字段。',
    '3. 资料不足时可以补写合理内容，但必须在 pendingFlags 中记录对应字段路径，如 "basic.summary" 或 "experience.0.bullets.0"。',
    '4. 禁止编造姓名、电话、邮箱、学校、公司等硬性事实；硬性事实缺失时留空并加入 pendingFlags。',
    `JSON 结构：${JSON.stringify(PARSE_SCHEMA)}`,
    '原始资料：',
    sourceText
  ].join('\n')
}

export function buildOptimizePrompt(sectionKind, text, target) {
  return [
    '你是简历优化专家。请优化下面的简历内容。',
    '规则：',
    '1. 使用 STAR 结构，保留用户提供的硬性事实。',
    '2. 可以补充合理量化表达，但补写的数字必须加上“约”字。',
    '3. 结合目标岗位、行业、JD 调整关键词。',
    '4. 只返回优化后的正文，不要解释。',
    `目标岗位：${target?.role || ''}`,
    `目标行业：${target?.industry || ''}`,
    `岗位 JD：${target?.jd || ''}`,
    '原文：',
    text
  ].join('\n')
}
