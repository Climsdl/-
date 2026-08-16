import html2pdf from 'html2pdf.js'

function safeFilename(title) {
  const base = (title || '我的简历').replace(/[\\/:*?"<>|]/g, '-')
  return `${base || '我的简历'}.pdf`
}

export async function exportPdf(node, title) {
  if (!node) return
  const options = {
    margin: 0,
    filename: safeFilename(title),
    image: { type: 'jpeg', quality: 0.98 },
    html2canvas: { scale: 2, useCORS: true, backgroundColor: '#ffffff' },
    jsPDF: { unit: 'mm', format: 'a4', orientation: 'portrait' },
    pagebreak: { mode: ['css', 'legacy'], avoid: ['.rv-entry', '.wps-photo-wrap'] }
  }
  await html2pdf().set(options).from(node).save()
}

export function exportWord(node, title) {
  if (!node) return
  const html = `<!doctype html>
<html lang="zh-CN">
<head>
<meta charset="utf-8">
<title>${title || '我的简历'}</title>
<style>
  body { font-family: "Microsoft YaHei", "PingFang SC", sans-serif; color: #1f2937; }
  .resume-sheet { width: 100%; max-width: 794px; margin: 0 auto; }
  .resume-section-title { font-weight: 700; }
  .resume-line { margin: 4px 0; }
</style>
</head>
<body>${node.outerHTML}</body>
</html>`
  const blob = new Blob(['\ufeff', html], { type: 'application/msword' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = `${(title || '我的简历').replace(/[\\/:*?"<>|]/g, '-')}.doc`
  document.body.appendChild(link)
  link.click()
  link.remove()
  URL.revokeObjectURL(url)
}
