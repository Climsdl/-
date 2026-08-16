export const templates = [
  {
    id: 'wps-blue',
    name: '深蓝简约',
    category: '通用',
    accent: '#1E3A5F',
    soft: '#E9EEF5',
    photoPosition: 'left'
  },
  {
    id: 'wps-classic',
    name: '黑白商务',
    category: '商务',
    accent: '#111827',
    soft: '#F3F4F6',
    photoPosition: 'left'
  },
  {
    id: 'wps-design',
    name: '蓝白设计',
    category: '设计',
    accent: '#2563EB',
    soft: '#EFF6FF',
    photoPosition: 'right'
  }
]

export function getTemplate(id) {
  return templates.find((t) => t.id === id) || templates[0]
}
