import { useEffect, useState } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { casesAPI } from '../services/api'
import api from '../services/api'
import { ArrowLeft, Bookmark, Sparkles, Scale, Calendar, BookOpen, Tag, Loader2, Download, ChevronRight } from 'lucide-react'
import toast from 'react-hot-toast'

export default function CaseDetail() {
  const { id }  = useParams()
  const navigate = useNavigate()
  const [caseData, setCaseData] = useState(null)
  const [loading,  setLoading]  = useState(true)
  const [summarizing, setSummarizing] = useState(false)
  const [bookmarked, setBookmarked]   = useState(false)
  const [similar,  setSimilar]  = useState([])

  useEffect(() => {
    casesAPI.get(id)
      .then(r => {
        setCaseData(r.data)
        // Load similar cases
        api.get(`/cases/${id}/similar?top_k=4`)
          .then(s => setSimilar(s.data.similar || []))
          .catch(() => {})
      })
      .catch(() => toast.error('Case not found'))
      .finally(() => setLoading(false))
  }, [id])

  const exportCase = () => {
    window.open(`/api/cases/${id}/export`, '_blank')
    toast.success('Downloading report…')
  }

  const aiSummarize = async () => {
    setSummarizing(true)
    try {
      const r = await casesAPI.summarize(id)
      setCaseData(prev => ({ ...prev, summary: r.data.summary }))
      toast.success('Summary generated')
    } catch {
      toast.error('Summary failed')
    } finally {
      setSummarizing(false)
    }
  }

  const toggleBookmark = async () => {
    try {
      await casesAPI.bookmark(id)
      setBookmarked(b => !b)
      toast.success(bookmarked ? 'Bookmark removed' : 'Case bookmarked')
    } catch {
      toast.error('Login required to bookmark')
    }
  }

  if (loading) return (
    <div style={{ display: 'flex', justifyContent: 'center', padding: 60 }}>
      <Loader2 size={32} color="#6366F1" style={{ animation: 'spin 1s linear infinite' }} />
      <style>{`@keyframes spin{from{transform:rotate(0deg)}to{transform:rotate(360deg)}}`}</style>
    </div>
  )
  if (!caseData) return <div style={{ padding: 40, color: '#64748B' }}>Case not found.</div>

  const c = caseData
  const sc = { Precedent: '#6366F1', Leading: '#16A34A', Overruled: '#EF4444' }[c.status] || '#64748B'

  return (
    <div style={{ maxWidth: 860, margin: '0 auto' }}>
      {/* Back */}
      <button onClick={() => navigate(-1)} style={{ display: 'flex', alignItems: 'center', gap: 6, color: '#6366F1', background: 'none', border: 'none', cursor: 'pointer', fontSize: 13.5, fontWeight: 500, marginBottom: 20 }}>
        <ArrowLeft size={16} /> Back to search
      </button>

      {/* Header card */}
      <div style={{ background: 'white', borderRadius: 14, padding: 28, border: '1px solid #E2E8F0', marginBottom: 20 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 16 }}>
          <div style={{ flex: 1 }}>
            <div style={{ display: 'flex', gap: 8, marginBottom: 12, flexWrap: 'wrap' }}>
              <span style={{ background: `${sc}15`, color: sc, fontSize: 11, fontWeight: 700, padding: '3px 10px', borderRadius: 20, letterSpacing: '0.5px' }}>
                {c.status}
              </span>
              {c.topic && (
                <span style={{ background: '#F1F5F9', color: '#475569', fontSize: 11, fontWeight: 500, padding: '3px 10px', borderRadius: 20 }}>
                  {c.topic}
                </span>
              )}
            </div>
            <h1 style={{ fontSize: 20, fontWeight: 700, color: '#0F172A', lineHeight: 1.4, marginBottom: 10 }}>{c.case_name}</h1>
            <div style={{ display: 'flex', gap: 18, flexWrap: 'wrap' }}>
              {[
                [Scale, c.court],
                [Calendar, c.date || c.year],
                [BookOpen, c.citation],
              ].filter(([, v]) => v).map(([Icon, val]) => (
                <div key={val} style={{ display: 'flex', alignItems: 'center', gap: 6, color: '#64748B', fontSize: 13 }}>
                  <Icon size={14} />
                  {val}
                </div>
              ))}
            </div>
          </div>
          <div style={{ display: 'flex', gap: 8, flexShrink: 0 }}>
            <button onClick={toggleBookmark} style={{ padding: '9px 16px', borderRadius: 9, border: `1px solid ${bookmarked ? '#6366F1' : '#E2E8F0'}`, background: bookmarked ? '#EEF2FF' : 'white', color: bookmarked ? '#6366F1' : '#64748B', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 7, fontSize: 13, fontWeight: 500 }}>
              <Bookmark size={15} fill={bookmarked ? '#6366F1' : 'none'} /> {bookmarked ? 'Saved' : 'Save'}
            </button>
            <button onClick={exportCase} style={{ padding: '9px 16px', borderRadius: 9, border: '1px solid #E2E8F0', background: 'white', color: '#64748B', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 7, fontSize: 13, fontWeight: 500 }}>
              <Download size={15} /> Export
            </button>
            <button onClick={aiSummarize} disabled={summarizing} style={{ padding: '9px 16px', borderRadius: 9, border: 'none', background: '#6366F1', color: 'white', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 7, fontSize: 13, fontWeight: 500, opacity: summarizing ? 0.7 : 1 }}>
              {summarizing ? <Loader2 size={15} style={{ animation: 'spin 1s linear infinite' }} /> : <Sparkles size={15} />}
              AI Summary
            </button>
          </div>
        </div>
      </div>

      {/* Summary */}
      {c.summary && (
        <div style={{ background: '#FAFAFA', border: '1px solid #E2E8F0', borderLeft: '4px solid #6366F1', borderRadius: '0 12px 12px 0', padding: 22, marginBottom: 20 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 10, color: '#6366F1', fontSize: 12, fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.5px' }}>
            <Sparkles size={13} /> AI Summary
          </div>
          <p style={{ color: '#374151', lineHeight: 1.75, fontSize: 14 }}>{c.summary}</p>
        </div>
      )}

      {/* Sections & Articles */}
      {(c.sections?.length > 0 || c.articles?.length > 0) && (
        <div style={{ background: 'white', borderRadius: 14, padding: 22, border: '1px solid #E2E8F0', marginBottom: 20 }}>
          <h3 style={{ fontWeight: 600, color: '#0F172A', marginBottom: 14, fontSize: 14, display: 'flex', alignItems: 'center', gap: 8 }}>
            <Tag size={15} color="#6366F1" /> Legal Provisions
          </h3>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            {[...(c.sections || []), ...(c.articles || [])].map(s => (
              <span key={s} style={{ background: '#EEF2FF', color: '#4338CA', fontSize: 12, fontWeight: 500, padding: '5px 12px', borderRadius: 8, border: '1px solid #C7D2FE' }}>
                {s}
              </span>
            ))}
          </div>
        </div>
      )}

      {/* Full text */}
      {c.full_text && (
        <div style={{ background: 'white', borderRadius: 14, padding: 22, border: '1px solid #E2E8F0' }}>
          <h3 style={{ fontWeight: 600, color: '#0F172A', marginBottom: 14, fontSize: 14 }}>Judgment Text</h3>
          <div style={{ maxHeight: 480, overflowY: 'auto', fontSize: 13, color: '#374151', lineHeight: 1.8, whiteSpace: 'pre-wrap', fontFamily: 'Georgia, serif', padding: '0 4px' }}>
            {c.full_text}
          </div>
        </div>
      )}

      {/* Similar cases */}
      {similar.length > 0 && (
        <div style={{ background: 'white', borderRadius: 14, padding: 22, border: '1px solid #E2E8F0', marginTop: 20 }}>
          <h3 style={{ fontWeight: 600, color: '#0F172A', marginBottom: 16, fontSize: 14, display: 'flex', alignItems: 'center', gap: 8 }}>
            <Scale size={15} color="#6366F1" /> Similar Cases
          </h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {similar.map(s => (
              <button
                key={s.id}
                onClick={() => navigate(`/cases/${s.id}`)}
                style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '10px 12px', borderRadius: 9, border: '1px solid #E2E8F0', background: 'white', cursor: 'pointer', textAlign: 'left', width: '100%', transition: 'all 0.15s' }}
                onMouseEnter={e => { e.currentTarget.style.borderColor = '#6366F1'; e.currentTarget.style.background = '#FAFAFE' }}
                onMouseLeave={e => { e.currentTarget.style.borderColor = '#E2E8F0'; e.currentTarget.style.background = 'white' }}
              >
                <div style={{ background: '#EEF2FF', borderRadius: 7, padding: 8, flexShrink: 0 }}>
                  <Scale size={14} color="#6366F1" />
                </div>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontWeight: 500, fontSize: 13.5, color: '#0F172A', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{s.case_name}</div>
                  <div style={{ fontSize: 12, color: '#64748B', marginTop: 2 }}>{s.topic} · {s.year}</div>
                </div>
                {s.score != null && (
                  <span style={{ background: '#FFF7ED', color: '#EA580C', fontSize: 10.5, fontWeight: 600, padding: '2px 8px', borderRadius: 10, flexShrink: 0 }}>
                    {Math.round(s.score * 100)}%
                  </span>
                )}
                <ChevronRight size={14} color="#94A3B8" />
              </button>
            ))}
          </div>
        </div>
      )}

      <style>{`@keyframes spin{from{transform:rotate(0deg)}to{transform:rotate(360deg)}}`}</style>
    </div>
  )
}
