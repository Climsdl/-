export const templates = [
  {
    id: 'classic',
    name: '经典商务',
    category: '通用 / 国企',
    accent: '#1E3A5F',
    soft: '#E9EEF5'
  },
  {
    id: 'modern',
    name: '现代科技',
    category: '互联网',
    accent: '#2563EB',
    soft: '#E8F0FE'
  },
  {
    id: 'formal',
    name: '稳重大气',
    category: '金融 / 管理',
    accent: '#0F766E',
    soft: '#E6F4F2'
  },
  {
    id: 'creative',
    name: '创意设计',
    category: '设计 / 营销',
    accent: '#6D28D9',
    soft: '#F1EBFF'
  }
]

export function getTemplate(id) {
  return templates.find((t) => t.id === id) || templates[0]
}
