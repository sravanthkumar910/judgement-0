import { AlertCircle, ChevronRight, Loader2, Scale, Search, Sparkles, Zap } from 'lucide-react'
import { useCallback, useEffect, useState } from 'react'
import toast from 'react-hot-toast'
import { useLocation, useNavigate } from 'react-router-dom'
import { casesAPI, chatAPI } from '../services/api'

export default function SearchPage() {
  const [query,    setQuery]    = useState('')
  const [mode,     setMode]     = useState('keyword')  // 'keyword' | 'semantic'
  const [results,  setResults]  = useState(null)
  const [loading,  setLoading]  = useState(false)
  const [aiInsight, setAiInsight] = useState(null)
  const [loadingInsight, setLoadingInsight] = useState(false)
  const [page,     setPage]     = useState(1)
  const navigate = useNavigate()
  const location = useLocation()

  // Handle search query from URL (e.g. from Profile redo)
  useEffect(() => {
    const params = new URLSearchParams(location.search)
    const q = params.get('q')
    if (q) {
      setQuery(q)
      // We use a small timeout to ensure state is set before running
      setTimeout(() => {
        runSearch(1, q)
      }, 100)
    }
  }, [location.search])

  const runSearch = useCallback(async (p = 1, overrideQuery = null) => {
    const activeQuery = overrideQuery || query
    if (!activeQuery.trim()) return

    setLoading(true)
    setAiInsight(null)

    try {
      let data
      if (mode === 'semantic') {
        const r = await casesAPI.semanticSearch(activeQuery, 15)
        data = { cases: r.data.results, total: r.data.total, page: 1, query: r.data.query }

        // Generate AI Insight for Semantic searches
        setLoadingInsight(true)
        chatAPI.send(`Summarize the legal significance of the following query based on search results: "${activeQuery}"`)
          .then(res => setAiInsight(res.data.answer))
          .catch(() => {})
          .finally(() => setLoadingInsight(false))
      } else {
        const r = await casesAPI.search(activeQuery, p)
        data = r.data
        setPage(p)
      }
      setResults(data)
    } catch (e) {
      toast.error('Search failed. Is the backend running?')
    } finally {
      setLoading(false)
    }
  }, [query, mode, navigate])

  const onKey = e => { if (e.key === 'Enter') runSearch(1) }

  return (
    <div>
      <h1 style={{ fontSize: 24, fontWeight: 700, color: '#0F172A', marginBottom: 6 }}>Search Judgments</h1>
      <p style={{ color: '#64748B', marginBottom: 24, fontSize: 14 }}>
        Search {mode === 'semantic' ? 'by meaning using AI embeddings' : 'by keyword across case names and text'}
      </p>

      {/* Search bar */}
      <div style={{ background: 'white', borderRadius: 14, padding: 20, border: '1px solid #E2E8F0', marginBottom: 24 }}>
        <div style={{ display: 'flex', gap: 12, marginBottom: 16 }}>
          {[
            { id: 'keyword',  label: 'Keyword Search', icon: Search },
            { id: 'semantic', label: 'Semantic / AI',  icon: Zap },
          ].map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              onClick={() => { setMode(id); setResults(null) }}
              style={{
                display: 'flex', alignItems: 'center', gap: 7,
                padding: '8px 16px', borderRadius: 8, border: 'none', cursor: 'pointer',
                background: mode === id ? '#6366F1' : '#F1F5F9',
                color: mode === id ? 'white' : '#64748B',
                fontWeight: 500, fontSize: 13, transition: 'all 0.15s'
              }}
            >
              <Icon size={15} /> {label}
            </button>
          ))}
        </div>

        <div style={{ display: 'flex', gap: 10 }}>
          <div style={{ flex: 1, position: 'relative' }}>
            <Search size={17} style={{ position: 'absolute', left: 14, top: '50%', transform: 'translateY(-50%)', color: '#94A3B8' }} />
            <input
              value={query}
              onChange={e => setQuery(e.target.value)}
              onKeyDown={onKey}
              placeholder={mode === 'semantic'
                ? 'e.g. "murder convict appeal Supreme Court rarest of rare"'
                : 'e.g. "Bachan Singh" or "Section 302"'}
              style={{
                width: '100%', padding: '11px 14px 11px 42px',
                border: '1px solid #E2E8F0', borderRadius: 9, fontSize: 14,
                outline: 'none', color: '#0F172A', background: '#F8FAFC',
                boxSizing: 'border-box'
              }}
              onFocus={e => e.target.style.borderColor = '#6366F1'}
              onBlur={e => e.target.style.borderColor = '#E2E8F0'}
            />
          </div>
          <button
            onClick={() => runSearch(1)}
            disabled={loading || !query.trim()}
            style={{
              padding: '11px 24px', background: '#6366F1', color: 'white',
              border: 'none', borderRadius: 9, cursor: 'pointer', fontWeight: 600,
              fontSize: 14, display: 'flex', alignItems: 'center', gap: 8,
              opacity: loading || !query.trim() ? 0.6 : 1
            }}
          >
            {loading ? <Loader2 size={16} style={{ animation: 'spin 1s linear infinite' }} /> : <Search size={16} />}
            Search
          </button>
        </div>

        {mode === 'semantic' && (
          <p style={{ marginTop: 10, fontSize: 12, color: '#64748B', display: 'flex', alignItems: 'center', gap: 6 }}>
            <AlertCircle size={13} /> Semantic search uses FAISS vector index — finds conceptually similar cases even without exact keywords
          </p>
        )}
      </div>

      {/* Results */}
      {results && (
        <div>
          {/* AI Insight Section */}
          {(aiInsight || loadingInsight) && (
            <div style={{ background: 'linear-gradient(to right, #F8FAFC, #EFF6FF)', borderRadius: 14, border: '1px solid #DBEAFE', padding: 20, marginBottom: 24 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 12 }}>
                <Sparkles size={18} color="#3B82F6" />
                <h3 style={{ fontSize: 14, fontWeight: 600, color: '#1E40AF' }}>AI Quick Insight</h3>
              </div>
              {loadingInsight ? (
                <div style={{ display: 'flex', alignItems: 'center', gap: 10, color: '#64748B', fontSize: 13 }}>
                  <Loader2 size={14} className="spin" /> Synthesizing search results...
                </div>
              ) : (
                <p style={{ fontSize: 13.5, color: '#334155', lineHeight: 1.6 }}>{aiInsight}</p>
              )}
            </div>
          )}

          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
            <p style={{ color: '#374151', fontSize: 14, fontWeight: 500 }}>
              {results.total} result{results.total !== 1 ? 's' : ''} for <strong>"{results.query || query}"</strong>
            </p>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            {results.cases?.map((c, i) => (
              <CaseCard key={c.id || i} caseData={c} onClick={() => c.id && navigate(`/cases/${c.id}`)} showScore={mode === 'semantic'} />
            ))}
          </div>

          {/* Pagination (keyword only) */}
          {mode === 'keyword' && results.total > 20 && (
            <div style={{ display: 'flex', justifyContent: 'center', gap: 8, marginTop: 24 }}>
              {[...Array(Math.min(5, Math.ceil(results.total / 20)))].map((_, i) => (
                <button
                  key={i}
                  onClick={() => runSearch(i + 1)}
                  style={{
                    width: 36, height: 36, borderRadius: 8, border: '1px solid #E2E8F0',
                    background: page === i + 1 ? '#6366F1' : 'white',
                    color: page === i + 1 ? 'white' : '#374151',
                    cursor: 'pointer', fontWeight: 500, fontSize: 13
                  }}
                >{i + 1}</button>
              ))}
            </div>
          )}
        </div>
      )}

      {results && results.cases?.length === 0 && (
        <div style={{ textAlign: 'center', padding: 60, color: '#94A3B8' }}>
          <Scale size={40} style={{ marginBottom: 12, opacity: 0.3 }} />
          <p style={{ fontSize: 15, fontWeight: 500 }}>No cases found for "{query}"</p>
          <p style={{ fontSize: 13, marginTop: 6 }}>Try different keywords or switch to Semantic search</p>
        </div>
      )}

      <style>{`@keyframes spin{from{transform:rotate(0deg)}to{transform:rotate(360deg)}} .spin { animation: spin 1s linear infinite; }`}</style>
    </div>
  )
}

function CaseCard({ caseData: c, onClick, showScore }) {
  const statusColors = {
    Precedent: { bg: '#EEF2FF', color: '#6366F1' },
    Leading:   { bg: '#F0FDF4', color: '#16A34A' },
    Overruled: { bg: '#FEF2F2', color: '#EF4444' },
  }
  const sc = statusColors[c.status] || { bg: '#F1F5F9', color: '#64748B' }

  return (
    <button
      onClick={onClick}
      style={{
        background: 'white', border: '1px solid #E2E8F0', borderRadius: 12,
        padding: 18, cursor: 'pointer', textAlign: 'left', width: '100%',
        transition: 'all 0.15s', display: 'block'
      }}
      onMouseEnter={e => { e.currentTarget.style.borderColor = '#6366F1'; e.currentTarget.style.boxShadow = '0 2px 12px rgba(99,102,241,0.1)' }}
      onMouseLeave={e => { e.currentTarget.style.borderColor = '#E2E8F0'; e.currentTarget.style.boxShadow = 'none' }}
    >
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 8 }}>
        <div style={{ flex: 1, minWidth: 0, marginRight: 12 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4, flexWrap: 'wrap' }}>
            {c.status && (
              <span style={{ background: sc.bg, color: sc.color, fontSize: 10, fontWeight: 700, padding: '2px 8px', borderRadius: 10, letterSpacing: '0.5px' }}>
                {c.status?.toUpperCase()}
              </span>
            )}
            {c.citation && (
              <span style={{ color: '#64748B', fontSize: 11.5, fontFamily: 'monospace' }}>{c.citation}</span>
            )}
            {showScore && c.score != null && (
              <span style={{ background: '#FFF7ED', color: '#EA580C', fontSize: 10, fontWeight: 600, padding: '2px 8px', borderRadius: 10 }}>
                {Math.round(c.score * 100)}% match
              </span>
            )}
          </div>
          <h3 style={{ fontWeight: 600, fontSize: 14.5, color: '#0F172A', marginBottom: 4, lineHeight: 1.4 }}>{c.case_name}</h3>
          <div style={{ fontSize: 12, color: '#64748B', display: 'flex', alignItems: 'center', gap: 6 }}>
            {c.court} {c.date ? `· ${c.date}` : c.year ? `· ${c.year}` : ''}
            {c.topic && <span style={{ background: '#F1F5F9', padding: '2px 6px', borderRadius: 4, color: '#475569', fontWeight: 500 }}>{c.topic}</span>}
          </div>
        </div>
        <ChevronRight size={16} color="#94A3B8" style={{ flexShrink: 0, marginTop: 4 }} />
      </div>
      {c.summary && (
        <p style={{ fontSize: 12.5, color: '#475569', lineHeight: 1.6, display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>
          {c.summary}
        </p>
      )}
      {c.text_chunk && !c.summary && (
        <p style={{ fontSize: 12.5, color: '#475569', lineHeight: 1.6, display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>
          …{c.text_chunk}
        </p>
      )}
      {c.sections?.length > 0 && (
        <div style={{ marginTop: 10, display: 'flex', gap: 6, flexWrap: 'wrap' }}>
          {c.sections.slice(0, 4).map(s => (
            <span key={s} style={{ background: '#F8FAFC', border: '1px solid #E2E8F0', color: '#475569', fontSize: 10.5, padding: '2px 8px', borderRadius: 6 }}>{s}</span>
          ))}
        </div>
      )}
    </button>
  )
}
