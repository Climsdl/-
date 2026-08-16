import { Check, Copy, LoaderCircle, Sparkles, X } from 'lucide-react'
import { useState } from 'react'

export default function AiPanel({
  ai,
  onClose,
  onReplace,
  onReplaceAll,
  onCopy
}) {
  const [copied, setCopied] = useState(false)
  if (!ai) return null

  const copyText = async (text) => {
    try {
      await navigator.clipboard.writeText(text)
      setCopied(true)
      setTimeout(() => setCopied(false), 1200)
    } catch {
      setCopied(false)
    }
  }

  return (
    <div className="ai-overlay" role="dialog" aria-modal="true">
      <div className="ai-panel">
        <header className="ai-header">
          <div className="ai-header-title">
            <Sparkles size={18} />
            <div>
              <strong>{ai.mode === 'all' ? '全文优化结果' : 'AI 优化'}</strong>
              <span>{ai.mode === 'all' ? '逐段对比后一键替换' : ai.title}</span>
              {ai.fallback && <span className="ai-fallback-chip">AI 请求失败，已使用本地演示结果</span>}
            </div>
          </div>
          <button className="icon-btn" onClick={onClose} aria-label="关闭">
            <X size={18} />
          </button>
        </header>

        {ai.busy ? (
          <div className="ai-busy">
            <LoaderCircle className="spin" size={28} />
            <strong>正在优化</strong>
            <div className="ai-steps">
              {ai.steps.map((step, idx) => (
                <span key={step} className={idx < ai.progress ? 'done' : ''}>
                  {step}
                </span>
              ))}
            </div>
          </div>
        ) : ai.mode === 'section' ? (
          <div className="ai-compare">
            <div className="ai-column">
              <span className="ai-column-label">原文</span>
              <textarea readOnly value={ai.original} />
            </div>
            <div className="ai-column">
              <span className="ai-column-label">优化后</span>
              <textarea value={ai.optimized} onChange={(e) => ai.onChangeOptimized?.(e.target.value)} />
            </div>
          </div>
        ) : (
          <div className="ai-report">
            <div className="ai-score-row">
              <div className="ai-score" style={{ '--score': `${ai.report.score * 3.6}deg` }}>
                <strong>{ai.report.score}</strong>
                <span>匹配度</span>
              </div>
              <div className="ai-report-highlights">
                <strong>优化要点</strong>
                {ai.report.highlights.map((item) => (
                  <span key={item}>
                    <Check size={14} />
                    {item}
                  </span>
                ))}
              </div>
            </div>
            <div className="ai-report-body">
              <div className="ai-suggestions">
                <strong>建议</strong>
                {ai.report.suggestions.map((item) => (
                  <span key={item}>{item}</span>
                ))}
              </div>
              <div className="ai-section-list">
                {ai.report.sections.map((section) => (
                  <div className="ai-section-row" key={section.key}>
                    <div>
                      <strong>{section.label}</strong>
                      <span>{section.detail}</span>
                    </div>
                    <button className="btn btn-ghost btn-sm" onClick={() => onReplace(section.key)}>
                      替换
                    </button>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {!ai.busy && (
          <footer className="ai-footer">
            {ai.mode === 'section' ? (
              <>
                <button
                  className="btn btn-ghost"
                  onClick={() => copyText(ai.optimized)}
                >
                  {copied ? <Check size={16} /> : <Copy size={16} />}
                  {copied ? '已复制' : '复制'}
                </button>
                <button className="btn btn-primary" onClick={() => onReplace(ai.path, ai.optimized)}>
                  替换原文
                </button>
              </>
            ) : (
              <>
                <button className="btn btn-ghost" onClick={onClose}>
                  稍后处理
                </button>
                <button className="btn btn-primary" onClick={onReplaceAll}>
                  一键替换全部
                </button>
              </>
            )}
          </footer>
        )}
      </div>
    </div>
  )
}
