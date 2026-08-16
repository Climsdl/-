import { useState } from 'react'
import { ArrowLeft, FileUp, ImagePlus, Sparkles } from 'lucide-react'
import { parsePdf, parseText, parseWord } from '../lib/parsers.js'
import { parseResumeWithAI } from '../lib/deepseek.js'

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
    const reader = new FileReader()
    reader.onload = () => setPhotoDataUrl(reader.result)
    reader.readAsDataURL(selected)
  }

  const extract = async () => {
    setError('')
    setBusy(true)
    try {
      const text = file
        ? file.name.toLowerCase().endsWith('.pdf')
          ? await parsePdf(file)
          : await parseWord(file)
        : parseText(sourceText)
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
      <button className="back-btn" onClick={onCancel}>
        <ArrowLeft size={17} />
        返回
      </button>
      <section className="import-panel">
        <div className="import-tabs" role="tablist">
          {['text', 'word', 'pdf'].map((item) => (
            <button
              key={item}
              className={mode === item ? 'active' : ''}
              onClick={() => {
                setMode(item)
                setFile(null)
                setError('')
              }}
            >
              {item === 'text' ? '粘贴文字' : item === 'word' ? 'Word' : 'PDF'}
            </button>
          ))}
        </div>
        {mode === 'text' ? (
          <textarea
            className="import-textarea"
            value={sourceText}
            onChange={(e) => setSourceText(e.target.value)}
            placeholder="粘贴客户发来的资料"
            rows={10}
          />
        ) : (
          <label className="upload-drop">
            <FileUp size={22} />
            <span>{file ? file.name : '选择 Word 或 PDF 文件'}</span>
            <input
              type="file"
              accept={mode === 'word' ? '.doc,.docx' : '.pdf'}
              onChange={(e) => {
                setFile(e.target.files?.[0] || null)
                setError('')
              }}
            />
          </label>
        )}
        <label className="photo-upload">
          <ImagePlus size={18} />
          <span>一寸照片</span>
          <input type="file" accept="image/*" onChange={readPhoto} />
        </label>
        {photoDataUrl && <img className="photo-preview" src={photoDataUrl} alt="一寸照片预览" />}
        {error && <p className="import-error">{error}</p>}
        <button className="btn btn-primary" disabled={busy} onClick={extract}>
          <Sparkles size={16} />
          {busy ? '解析中' : 'AI 解析'}
        </button>
      </section>
    </main>
  )
}
