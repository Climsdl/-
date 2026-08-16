export function parseText(text) {
  return String(text || '')
    .replace(/\r\n/g, '\n')
    .replace(/\u3000/g, ' ')
    .trim()
}

export async function parseWord(file) {
  const name = String(file?.name || '')
  if (/\.doc$/i.test(name)) {
    throw new Error('暂不支持旧版 .doc 文件，请转换为 .docx 后再上传')
  }
  const mammoth = await import('mammoth/mammoth.browser')
  const arrayBuffer = await file.arrayBuffer()
  const result = await mammoth.extractRawText({ arrayBuffer })
  return parseText(result.value)
}

export async function parsePdf(file) {
  const pdfjs = await import('pdfjs-dist')
  const worker = await import('pdfjs-dist/build/pdf.worker.min.mjs?url')
  pdfjs.GlobalWorkerOptions.workerSrc = worker.default
  const arrayBuffer = await file.arrayBuffer()
  const loadingTask = pdfjs.getDocument({ data: arrayBuffer })
  try {
    const doc = await loadingTask.promise
    const pages = []
    for (let i = 1; i <= doc.numPages; i += 1) {
      const page = await doc.getPage(i)
      const content = await page.getTextContent()
      pages.push(content.items.map((item) => item.str).join(' '))
    }
    return parseText(pages.join('\n'))
  } finally {
    try {
      await loadingTask.destroy()
    } catch {
      // Cleanup failure should not mask the original parse error.
    }
  }
}
