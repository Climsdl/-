export async function analyzeJdImage(dataUrl) {
  const apiKey = import.meta.env.VITE_ZHIPU_API_KEY
  if (!apiKey) {
    throw new Error('未配置视觉识别 API Key，请检查 .env.local')
  }
  const response = await fetch('/api/zhipu/chat/completions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${apiKey}`
    },
    body: JSON.stringify({
      model: import.meta.env.VITE_ZHIPU_VISION_MODEL || 'glm-4v-plus',
      temperature: 0.2,
      messages: [
        {
          role: 'user',
          content: [
            {
              type: 'image_url',
              image_url: { url: dataUrl }
            },
            {
              type: 'text',
              text: '请识别这张图片中的岗位 JD 内容，提取岗位名称、职责要求、技能要求、关键词，并整理成清晰的文本。不要编造图片中没有的内容。'
            }
          ]
        }
      ]
    })
  })
  if (!response.ok) {
    throw new Error(`视觉识别失败：${response.status}`)
  }
  const data = await response.json()
  return data.choices?.[0]?.message?.content || ''
}
