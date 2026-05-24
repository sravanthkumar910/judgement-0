import { useState, useEffect, useRef } from 'react'
import { uploadAPI } from '../services/api'
import { UploadCloud, FileText, CheckCircle2, AlertCircle, Clock, Loader2, RefreshCw } from 'lucide-react'
import toast from 'react-hot-toast'

const STATUS_CONFIG = {
  uploading:  { color: '#F59E0B', bg: '#FFFBEB', icon: Loader2,      label: 'Uploading' },
  processing: { color: '#6366F1', bg: '#EEF2FF', icon: Clock,        label: 'Processing' },
  indexed:    { color: '#10B981', bg: '#F0FDF4', icon: CheckCircle2, label: 'Indexed' },
  failed:     { color: '#EF4444', bg: '#FEF2F2', icon: AlertCircle,  label: 'Failed' },
}

export default function Upload() {
  const [uploads,   setUploads]   = useState([])
  const [dragging,  setDragging]  = useState(false)
  const [uploading, setUploading] = useState(false)
  const inputRef = useRef()

  const fetchUploads = () => {
    uploadAPI.list().then(r => setUploads(r.data)).catch(() => {})
  }

  useEffect(() => {
    fetchUploads()
  }, [])

  const handleFiles = async (files) => {
    const pdfs = [...files].filter(f => f.name.toLowerCase().endsWith('.pdf'))
    if (!pdfs.length) { toast.error('Only PDF files allowed'); return }

    setUploading(true)
    for (const file of pdfs) {
      try {
        await uploadAPI.upload(file)
        toast.success(`${file.name} uploaded & indexed`)
      } catch {
        toast.error(`Failed to upload ${file.name}`)
      }
    }
    setUploading(false)
    fetchUploads()
  }

  const onDrop = (e) => {
    e.preventDefault()
    setDragging(false)
    handleFiles(e.dataTransfer.files)
  }

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 24 }}>
        <div>
          <h1 style={{ fontSize: 24, fontWeight: 700, color: '#0F172A', marginBottom: 6 }}>Upload Judgments</h1>
          <p style={{ color: '#64748B', fontSize: 14 }}>Upload PDF judgments to extract text, generate embeddings, and add to search index</p>
        </div>
        <button onClick={fetchUploads} style={{ display: 'flex', alignItems: 'center', gap: 6, color: '#6366F1', background: '#EEF2FF', border: 'none', borderRadius: 9, padding: '8px 14px', cursor: 'pointer', fontSize: 13, fontWeight: 500 }}>
          <RefreshCw size={14} /> Refresh
        </button>
      </div>

      {/* Drop zone */}
      <div
        onDragOver={e => { e.preventDefault(); setDragging(true) }}
        onDragLeave={() => setDragging(false)}
        onDrop={onDrop}
        onClick={() => inputRef.current?.click()}
        style={{
          border: `2px dashed ${dragging ? '#6366F1' : '#CBD5E1'}`,
          borderRadius: 16,
          padding: 48,
          textAlign: 'center',
          cursor: 'pointer',
          background: dragging ? '#EEF2FF' : 'white',
          marginBottom: 24,
          transition: 'all 0.2s'
        }}
      >
        <input
          ref={inputRef}
          type="file"
          accept=".pdf"
          multiple
          style={{ display: 'none' }}
          onChange={e => handleFiles(e.target.files)}
        />
        <div style={{ display: 'inline-flex', background: dragging ? '#6366F1' : '#F1F5F9', borderRadius: 16, padding: 16, marginBottom: 16, transition: 'all 0.2s' }}>
          <UploadCloud size={32} color={dragging ? 'white' : '#94A3B8'} />
        </div>
        <h3 style={{ fontWeight: 600, color: '#0F172A', marginBottom: 8, fontSize: 15 }}>
          {uploading ? 'Processing files…' : 'Drop PDF judgment files here'}
        </h3>
        <p style={{ color: '#64748B', fontSize: 13, marginBottom: 12 }}>
          or click to browse · Multiple files supported
        </p>
        <div style={{ display: 'flex', gap: 8, justifyContent: 'center', flexWrap: 'wrap' }}>
          {['Text extraction', 'Embedding generation', 'Full-text indexing'].map(f => (
            <span key={f} style={{ background: '#F8FAFC', border: '1px solid #E2E8F0', color: '#475569', fontSize: 12, padding: '4px 10px', borderRadius: 20 }}>✓ {f}</span>
          ))}
        </div>
      </div>

      {/* Upload history */}
      {uploads.length > 0 && (
        <div style={{ background: 'white', borderRadius: 14, border: '1px solid #E2E8F0', overflow: 'hidden' }}>
          <div style={{ padding: '16px 20px', borderBottom: '1px solid #F1F5F9' }}>
            <h3 style={{ fontWeight: 600, color: '#0F172A', fontSize: 14 }}>Upload History</h3>
          </div>
          <div>
            {uploads.map((u, i) => {
              const cfg = STATUS_CONFIG[u.status] || STATUS_CONFIG.processing
              const Icon = cfg.icon
              const isAnim = u.status === 'uploading' || u.status === 'processing'
              return (
                <div key={u.id} style={{
                  display: 'flex', alignItems: 'center', gap: 14, padding: '14px 20px',
                  borderBottom: i < uploads.length - 1 ? '1px solid #F8FAFC' : 'none',
                }}>
                  <div style={{ background: '#F1F5F9', borderRadius: 9, padding: 10, flexShrink: 0 }}>
                    <FileText size={18} color="#64748B" />
                  </div>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontWeight: 500, fontSize: 13.5, color: '#0F172A', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      {u.filename}
                    </div>
                    <div style={{ fontSize: 12, color: '#94A3B8', marginTop: 2 }}>
                      {u.size ? `${(u.size / 1024).toFixed(1)} KB` : '—'}
                    </div>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6, background: cfg.bg, color: cfg.color, padding: '5px 12px', borderRadius: 20, fontSize: 12, fontWeight: 600, flexShrink: 0 }}>
                    <Icon size={13} style={{ animation: isAnim ? 'spin 1.5s linear infinite' : 'none' }} />
                    {cfg.label}
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      )}

      {/* Supported formats */}
      <div style={{ marginTop: 24, display: 'grid', gridTemplateColumns: 'repeat(3,1fr)', gap: 14 }}>
        {[
          { title: 'PDF Judgments',     ext: 'PDF',         desc: 'Full text extraction with pdfplumber. OCR ready.' },
          { title: 'Multi-file Upload', ext: 'Multiple',    desc: 'Drag & drop batch uploads supported.' },
          { title: 'Auto-indexing',     ext: 'Instant',     desc: 'Embedded into FAISS immediately after upload.' },
        ].map(({ title, ext, desc }) => (
          <div key={title} style={{ background: 'white', borderRadius: 12, padding: 18, border: '1px solid #E2E8F0' }}>
            <div style={{ background: '#EEF2FF', color: '#6366F1', fontSize: 10.5, fontWeight: 700, padding: '3px 8px', borderRadius: 6, display: 'inline-block', marginBottom: 10, letterSpacing: '0.5px' }}>
              {ext}
            </div>
            <div style={{ fontWeight: 600, color: '#0F172A', fontSize: 13.5, marginBottom: 6 }}>{title}</div>
            <div style={{ color: '#64748B', fontSize: 12.5, lineHeight: 1.6 }}>{desc}</div>
          </div>
        ))}
      </div>

      <style>{`@keyframes spin{from{transform:rotate(0deg)}to{transform:rotate(360deg)}}`}</style>
    </div>
  )
}
