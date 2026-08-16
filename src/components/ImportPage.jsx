import { useState } from 'react'
import { ArrowLeft, FileUp, ImagePlus, Sparkles } from 'lucide-react'
import { parsePdf, parseText, parseWord } from '../lib/parsers.js'
import { parseResumeWithAI } from '../lib/deepseek.js'

const MAX_PHOTO_BYTES = 2 * 1024 * 1024
const ALLOWED_PHOTO_TYPES = ['image/jpeg', 'image/png', 'image/webp']

export default function ImportPage({ onParsed, onCancel }) {
  const [mode, setMode] = useState('text')
  const [sourceText, setSourceText] = useState('')
  const [file, setFile] = useState(null)
  const [photoDataUrl, setPhotoDataUrl] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  const readPhoto = (event) => {
    const selected = event.target.files?.[0]
    if (!selected) return
    if (!ALLOWED_PHOTO_TYPES.includes(selected.type)) {
      setPhotoDataUrl('')
      setError('请选择图片文件')
      return
    }
    if (selected.size > MAX_PHOTO_BYTES) {
      setPhotoDataUrl('')
      setError('照片不能超过 2MB')
      return
    }
    const reader = new FileReader()
    reader.onload = () => {
      setPhotoDataUrl(reader.result)
      setError('')
    }
    reader.onerror = () => setError('照片读取失败，请重试')
    reader.readAsDataURL(selected)
  }

  const extract = async () => {
    setError('')
    setBusy(true)
    try {
      if (mode !== 'text' && !file) {
        throw new Error('请先选择文件')
      }
      if (mode === 'pdf' && !/\.pdf$/i.test(file.name)) {
        throw new Error('请选择 PDF 文件')
      }
      if (mode === 'word' && /\.pdf$/i.test(file.name)) {
        throw new Error('请选择 Word 文件')
      }
      const text =
        mode === 'text'
          ? parseText(sourceText)
          : await (mode === 'pdf' ? parsePdf(file) : parseWord(file))
      if (!text) throw new Error('没有可解析的内容')
      const parsed = await parseResumeWithAI(text)
      onParsed({ ...parsed, basic: { ...parsed.basic, photoDataUrl } })
    } catch (err) {
      setError(err instanceof Error ? err.message : '解析失败，请检查资料后重试')
    } finally {
      setBusy(false)
    }
  }

  return (
    <main className="import-page">
      <button className="back-btn" onClick={onCancel} disabled={busy}>
        <ArrowLeft size={17} />
        返回
      </button>
      <section className="import-panel">
        <div className="import-tabs" role="tablist" aria-label="资料类型">
          {['text', 'word', 'pdf'].map((item) => (
            <button
              key={item}
              className={mode === item ? 'active' : ''}
              role="tab"
              aria-selected={mode === item}
              aria-controls="import-panel"
              disabled={busy}
              onClick={() => {
                if (busy) return
                setMode(item)
                setFile(null)
                setError('')
              }}
            >
              {item === 'text' ? '粘贴文字' : item === 'word' ? 'Word' : 'PDF'}
            </button>
          ))}
        </div>
        <div id="import-panel" role="tabpanel">
          {mode === 'text' ? (
            <textarea
              className="import-textarea"
              value={sourceText}
              onChange={(e) => setSourceText(e.target.value)}
              placeholder="粘贴客户发来的资料"
              rows={10}
              disabled={busy}
            />
          ) : (
            <label className="upload-drop">
              <FileUp size={22} />
              <span>{file ? file.name : mode === 'pdf' ? '选择 PDF 文件' : '选择 Word 文件'}</span>
              <input
                type="file"
                accept={mode === 'word' ? '.doc,.docx' : '.pdf'}
                disabled={busy}
                onChange={(e) => {
                  setFile(e.target.files?.[0] || null)
                  setError('')
                }}
              />
            </label>
          )}
        </div>
        <label className="photo-upload">
          <ImagePlus size={18} />
          <span>一寸照片</span>
          <input type="file" accept="image/jpeg,image/png,image/webp" disabled={busy} onChange={readPhoto} />
        </label>
        {photoDataUrl && <img className="photo-preview" src={photoDataUrl} alt="一寸照片预览" />}
        {error && <p className="import-error" role="alert">{error}</p>}
        <button className="btn btn-primary" disabled={busy} onClick={extract}>
          <Sparkles size={16} />
          {busy ? '解析中' : 'AI 解析'}
        </button>
      </section>
    </main>
  )
}
