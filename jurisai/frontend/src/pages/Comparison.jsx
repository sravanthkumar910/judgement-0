import { useState } from 'react'
import { casesAPI } from '../services/api'
import { Search, ArrowLeftRight, Scale, Tag, X, Loader2, GitCompare } from 'lucide-react'
import toast from 'react-hot-toast'

export default function Comparison() {
  const [caseA, setCaseA] = useState(null)
  const [caseB, setCaseB] = useState(null)
  const [queryA, setQueryA] = useState('')
  const [queryB, setQueryB] = useState('')
  const [resultsA, setResultsA] = useState([])
  const [resultsB, setResultsB] = useState([])
  const [loadA, setLoadA] = useState(false)
  const [loadB, setLoadB] = useState(false)

  const searchFor = async (side, query) => {
    if (!query.trim()) return
    const setter = side === 'A' ? setLoadA : setLoadB
    const resSetter = side === 'A' ? setResultsA : setResultsB
    setter(true)
    try {
      const r = await casesAPI.search(query)
      resSetter(r.data.cases?.slice(0, 6) || [])
    } catch {
      toast.error('Search failed')
    } finally {
      setter(false)
    }
  }

  const pick = (side, caseData) => {
    if (side === 'A') { setCaseA(caseData); setResultsA([]) }
    else              { setCaseB(caseData); setResultsB([]) }
  }

  const sharedSections = caseA && caseB
    ? (caseA.sections || []).filter(s => (caseB.sections || []).includes(s))
    : []

  return (
    <div>
      <h1 style={{ fontSize: 24, fontWeight: 700, color: '#0F172A', marginBottom: 6 }}>Case Comparison</h1>
      <p style={{ color: '#64748B', marginBottom: 24, fontSize: 14 }}>
        Compare two judgments side-by-side — topics, sections, bench, and AI summaries
      </p>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr auto 1fr', gap: 0, alignItems: 'flex-start' }}>
        {/* Case A */}
        <CaseSlot
          label="Case A"
          color="#6366F1"
          selectedCase={caseA}
          onClear={() => setCaseA(null)}
          query={queryA}
          setQuery={setQueryA}
          onSearch={() => searchFor('A', queryA)}
          results={resultsA}
          loading={loadA}
          onPick={c => pick('A', c)}
        />

        {/* Divider */}
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'flex-start', padding: '60px 12px 0', gap: 12 }}>
          <div style={{ background: '#EEF2FF', borderRadius: '50%', padding: 12 }}>
            <ArrowLeftRight size={20} color="#6366F1" />
          </div>
          {sharedSections.length > 0 && (
            <div style={{ textAlign: 'center' }}>
              <div style={{ fontSize: 11, fontWeight: 600, color: '#6366F1', marginBottom: 6 }}>SHARED</div>
              {sharedSections.map(s => (
                <div key={s} style={{ background: '#EEF2FF', color: '#4338CA', fontSize: 10.5, padding: '3px 8px', borderRadius: 6, marginBottom: 4, whiteSpace: 'nowrap' }}>{s}</div>
              ))}
            </div>
          )}
        </div>

        {/* Case B */}
        <CaseSlot
          label="Case B"
          color="#8B5CF6"
          selectedCase={caseB}
          onClear={() => setCaseB(null)}
          query={queryB}
          setQuery={setQueryB}
          onSearch={() => searchFor('B', queryB)}
          results={resultsB}
          loading={loadB}
          onPick={c => pick('B', c)}
        />
      </div>

      {/* Side-by-side comparison table */}
      {caseA && caseB && (
        <div style={{ marginTop: 28, background: 'white', borderRadius: 14, border: '1px solid #E2E8F0', overflow: 'hidden' }}>
          <div style={{ padding: '14px 20px', borderBottom: '1px solid #F1F5F9', display: 'flex', alignItems: 'center', gap: 8 }}>
            <GitCompare size={16} color="#6366F1" />
            <span style={{ fontWeight: 600, color: '#0F172A', fontSize: 14 }}>Comparison Matrix</span>
          </div>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
            <thead>
              <tr style={{ background: '#F8FAFC' }}>
                <th style={{ padding: '10px 16px', textAlign: 'left', color: '#64748B', fontWeight: 600, width: '20%', borderBottom: '1px solid #F1F5F9' }}>Field</th>
                <th style={{ padding: '10px 16px', textAlign: 'left', color: '#6366F1', fontWeight: 600, borderBottom: '1px solid #F1F5F9' }}>Case A</th>
                <th style={{ padding: '10px 16px', textAlign: 'left', color: '#8B5CF6', fontWeight: 600, borderBottom: '1px solid #F1F5F9' }}>Case B</th>
              </tr>
            </thead>
            <tbody>
              {[
                ['Case Name',  caseA.case_name,  caseB.case_name],
                ['Court',      caseA.court,       caseB.court],
                ['Year',       caseA.year,        caseB.year],
                ['Topic',      caseA.topic,       caseB.topic],
                ['Status',     caseA.status,      caseB.status],
                ['Citation',   caseA.citation,    caseB.citation],
                ['Sections',   (caseA.sections||[]).join(', ') || '—', (caseB.sections||[]).join(', ') || '—'],
              ].map(([field, valA, valB], i) => {
                const same = String(valA||'') === String(valB||'') && valA
                return (
                  <tr key={field} style={{ background: i % 2 === 0 ? 'white' : '#FAFAFA' }}>
                    <td style={{ padding: '10px 16px', color: '#64748B', fontWeight: 500, borderBottom: '1px solid #F1F5F9' }}>{field}</td>
                    <td style={{ padding: '10px 16px', color: '#0F172A', borderBottom: '1px solid #F1F5F9', borderRight: '1px solid #F1F5F9' }}>{valA || '—'}</td>
                    <td style={{ padding: '10px 16px', color: '#0F172A', borderBottom: '1px solid #F1F5F9', background: same ? '#F0FDF4' : 'inherit' }}>
                      {valB || '—'}
                      {same && <span style={{ marginLeft: 8, color: '#16A34A', fontSize: 11, fontWeight: 600 }}>✓ MATCH</span>}
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
          {/* Summaries */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', borderTop: '1px solid #F1F5F9' }}>
            {[caseA, caseB].map((c, i) => (
              <div key={i} style={{ padding: 20, borderRight: i === 0 ? '1px solid #F1F5F9' : 'none' }}>
                <div style={{ fontSize: 11, fontWeight: 700, color: i === 0 ? '#6366F1' : '#8B5CF6', marginBottom: 8, textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                  Case {i === 0 ? 'A' : 'B'} Summary
                </div>
                <p style={{ fontSize: 13, color: '#374151', lineHeight: 1.7 }}>{c.summary || 'No summary available.'}</p>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}

function CaseSlot({ label, color, selectedCase, onClear, query, setQuery, onSearch, results, loading, onPick }) {
  return (
    <div style={{ background: 'white', borderRadius: 14, border: `1px solid ${color}30`, padding: 20 }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 16 }}>
        <div style={{ width: 28, height: 28, borderRadius: '50%', background: `${color}15`, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <Scale size={14} color={color} />
        </div>
        <span style={{ fontWeight: 600, color: '#0F172A', fontSize: 14 }}>{label}</span>
      </div>

      {selectedCase ? (
        <div style={{ background: '#F8FAFC', borderRadius: 10, padding: 16, border: '1px solid #E2E8F0', position: 'relative' }}>
          <button onClick={onClear} style={{ position: 'absolute', top: 10, right: 10, background: 'none', border: 'none', cursor: 'pointer', color: '#94A3B8' }}>
            <X size={15} />
          </button>
          <div style={{ fontWeight: 600, fontSize: 13.5, color: '#0F172A', marginBottom: 6, paddingRight: 20 }}>{selectedCase.case_name}</div>
          <div style={{ fontSize: 12, color: '#64748B', marginBottom: 8 }}>{selectedCase.court} · {selectedCase.year}</div>
          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
            {(selectedCase.sections || []).slice(0, 3).map(s => (
              <span key={s} style={{ background: `${color}10`, color, fontSize: 10.5, padding: '2px 8px', borderRadius: 6, border: `1px solid ${color}30` }}>{s}</span>
            ))}
          </div>
        </div>
      ) : (
        <div>
          <div style={{ display: 'flex', gap: 8, marginBottom: 10 }}>
            <input
              value={query}
              onChange={e => setQuery(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && onSearch()}
              placeholder="Search a case name…"
              style={{ flex: 1, padding: '9px 12px', border: '1px solid #E2E8F0', borderRadius: 8, fontSize: 13, outline: 'none' }}
              onFocus={e => e.target.style.borderColor = color}
              onBlur={e => e.target.style.borderColor = '#E2E8F0'}
            />
            <button onClick={onSearch} disabled={loading} style={{ padding: '9px 14px', background: color, color: 'white', border: 'none', borderRadius: 8, cursor: 'pointer', display: 'flex', alignItems: 'center' }}>
              {loading ? <Loader2 size={15} style={{ animation: 'spin 1s linear infinite' }} /> : <Search size={15} />}
            </button>
          </div>
          {results.length > 0 && (
            <div style={{ border: '1px solid #E2E8F0', borderRadius: 8, overflow: 'hidden', maxHeight: 260, overflowY: 'auto' }}>
              {results.map((r, i) => (
                <button
                  key={r.id}
                  onClick={() => onPick(r)}
                  style={{ width: '100%', textAlign: 'left', padding: '10px 14px', background: 'white', border: 'none', borderBottom: i < results.length - 1 ? '1px solid #F1F5F9' : 'none', cursor: 'pointer', fontSize: 13 }}
                  onMouseEnter={e => e.currentTarget.style.background = '#F8FAFC'}
                  onMouseLeave={e => e.currentTarget.style.background = 'white'}
                >
                  <div style={{ fontWeight: 500, color: '#0F172A', marginBottom: 2 }}>{r.case_name}</div>
                  <div style={{ fontSize: 11.5, color: '#64748B' }}>{r.year} · {r.topic}</div>
                </button>
              ))}
            </div>
          )}
          {!results.length && (
            <div style={{ textAlign: 'center', padding: '24px 0', color: '#94A3B8', fontSize: 13 }}>
              Search for a case to compare
            </div>
          )}
        </div>
      )}
      <style>{`@keyframes spin{from{transform:rotate(0deg)}to{transform:rotate(360deg)}}`}</style>
    </div>
  )
}
