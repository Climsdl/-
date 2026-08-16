import { uid } from '../lib/storage.js'

export function createResume(overrides = {}) {
  return {
    id: uid(),
    title: '未命名简历',
    templateId: 'classic',
    updatedAt: Date.now(),
    basic: {
      name: '',
      headline: '',
      phone: '',
      email: '',
      location: '',
      years: '',
      website: '',
      summary: '',
      avatarColor: '#1E3A5F'
    },
    education: [
      {
        id: uid(),
        school: '',
        degree: '',
        major: '',
        start: '',
        end: '',
        gpa: '',
        note: ''
      }
    ],
    experience: [
      {
        id: uid(),
        company: '',
        role: '',
        location: '',
        start: '',
        end: '',
        bullets: ['']
      }
    ],
    projects: [
      {
        id: uid(),
        name: '',
        role: '',
        start: '',
        end: '',
        link: '',
        bullets: ['']
      }
    ],
    skills: [
      { id: uid(), name: '', level: 80 },
      { id: uid(), name: '', level: 60 }
    ],
    certificates: [''],
    evaluation: '',
    target: {
      role: '',
      industry: '',
      jd: ''
    },
    ...overrides
  }
}

export function createSampleResume() {
  return createResume({
    title: '产品经理示例',
    templateId: 'modern',
    updatedAt: Date.now(),
    basic: {
      name: '林晓',
      headline: '高级产品经理',
      phone: '138 0000 1234',
      email: 'lin.xiao@example.com',
      location: '上海',
      years: '6 年',
      website: 'linxiao.design',
      summary:
        '6 年 B 端 SaaS 产品经验，专注企业协作与数据产品方向。主导 0-1 产品孵化与商业化增长，擅长需求洞察、方案设计、跨团队推进与数据驱动决策。',
      avatarColor: '#2563EB'
    },
    education: [
      {
        id: uid(),
        school: '同济大学',
        degree: '本科',
        major: '软件工程',
        start: '2014.09',
        end: '2018.06',
        gpa: '3.7 / 4.0',
        note: '校优秀学生干部，一等奖学金'
      }
    ],
    experience: [
      {
        id: uid(),
        company: '云帆科技',
        role: '高级产品经理',
        location: '上海',
        start: '2021.07',
        end: '至今',
        bullets: [
          '负责企业协作 SaaS 产品线规划，覆盖需求分析、版本迭代与商业化设计，年度 ARR 增长 68%',
          '搭建客户成功数据看板，将续费率从 82% 提升至 93%，缩短客户决策周期约 30%',
          '主导 5 人产品小组，推动跨部门协同机制，版本准时交付率提升至 96%'
        ]
      },
      {
        id: uid(),
        company: '星图信息',
        role: '产品经理',
        location: '杭州',
        start: '2018.07',
        end: '2021.06',
        bullets: [
          '负责数据分析平台从 0 到 1 的搭建，3 个月内完成首版上线并获取 200 家试用企业',
          '通过用户访谈与埋点分析优化核心漏斗，注册转化率提升 24%'
        ]
      }
    ],
    projects: [
      {
        id: uid(),
        name: '智能报表助手',
        role: '产品负责人',
        start: '2023.03',
        end: '2024.01',
        link: '',
        bullets: [
          '定义自然语言生成报表的产品方案，联动算法团队落地 12 类图表模板',
          '上线 3 个月月活突破 1.2 万，报告制作平均耗时下降 45%'
        ]
      }
    ],
    skills: [
      { id: uid(), name: '产品规划', level: 92 },
      { id: uid(), name: '用户研究', level: 86 },
      { id: uid(), name: '数据分析', level: 84 },
      { id: uid(), name: '项目管理', level: 88 }
    ],
    certificates: ['PMP 项目管理认证', 'NPDP 产品经理认证'],
    evaluation:
      '逻辑清晰、目标感强，擅长把复杂业务转化为可落地的产品方案。希望在 SaaS 与 AI 应用方向持续深耕，用产品能力创造可量化的业务价值。',
    target: {
      role: '高级产品经理',
      industry: '互联网 / SaaS',
      jd: '负责企业级 SaaS 产品规划与商业化增长，深入理解客户场景，推动跨团队协作并持续优化核心指标。'
    }
  })
}
