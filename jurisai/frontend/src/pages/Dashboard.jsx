import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { casesAPI } from '../services/api'
import { Scale, Search, BarChart3, MessageSquare, TrendingUp, FileText, Clock, Star } from 'lucide-react'
import toast from 'react-hot-toast'

const TOPIC_COLORS = {
  'Criminal Law': '#6366F1',
  'Constitutional Law': '#8B5CF6',
  'Death Penalty': '#EF4444',
  'Criminal Procedure': '#F59E0B',
  'Evidence Law': '#10B981',
  'Sedition / Public Order': '#3B82F6',
  'Gender & Personal Liberty': '#EC4899',
}

export default function Dashboard() {
  const [stats, setStats]   = useState(null)
  const [cases, setCases]   = useState([])
  const [loading, setLoading] = useState(true)
  const navigate = useNavigate()

  useEffect(() => {
    Promise.all([casesAPI.stats(), casesAPI.list({ size: 5 })])
      .then(([s, c]) => {
        setStats(s.data)
        setCases(c.data.cases)
      })
      .catch(e => toast.error('Could not load dashboard data'))
      .finally(() => setLoading(false))
  }, [])

  if (loading) return <LoadingSkeleton />

  const topicData = stats?.by_topic?.slice(0, 6) || []
  const maxCount  = Math.max(...topicData.map(t => t.count), 1)

  return (
    <div>
      {/* Header */}
      <div style={{ marginBottom: 28 }}>
        <h1 style={{ fontSize: 26, fontWeight: 700, color: '#0F172A', letterSpacing: '-0.5px' }}>
          Welcome back, Counselor
        </h1>
        <p style={{ color: '#64748B', marginTop: 4, fontSize: 14 }}>
          {stats?.total_cases} judgments indexed · Real-time legal intelligence
        </p>
      </div>

      {/* KPI row */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4,1fr)', gap: 16, marginBottom: 28 }}>
        {[
          { label: 'Total Cases',    value: stats?.total_cases || 0,    icon: FileText,     color: '#6366F1' },
          { label: 'Topics Covered', value: stats?.by_topic?.length || 0, icon: BarChart3,  color: '#8B5CF6' },
          { label: 'Year Range',     value: `${stats?.by_year?.[0]?.year || '—'} – ${stats?.by_year?.at(-1)?.year || '—'}`, icon: Clock, color: '#F59E0B' },
          { label: 'Top Sections',   value: stats?.top_sections?.length || 0, icon: Star,   color: '#10B981' },
        ].map(({ label, value, icon: Icon, color }) => (
          <div key={label} style={{ background: 'white', borderRadius: 12, padding: 20, border: '1px solid #E2E8F0' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
              <div>
                <p style={{ fontSize: 12, color: '#64748B', fontWeight: 500, marginBottom: 8 }}>{label}</p>
                <p style={{ fontSize: 26, fontWeight: 700, color: '#0F172A' }}>{value}</p>
              </div>
              <div style={{ background: `${color}15`, borderRadius: 10, padding: 10 }}>
                <Icon size={20} color={color} />
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Quick actions */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4,1fr)', gap: 14, marginBottom: 28 }}>
        {[
          { label: 'Search Cases',  desc: 'Keyword & semantic search', icon: Search, to: '/search', color: '#6366F1' },
          { label: 'AI Assistant',  desc: 'Chat with legal AI', icon: MessageSquare, to: '/chat', color: '#8B5CF6' },
          { label: 'Analytics',     desc: 'Courts, trends, sections', icon: BarChart3, to: '/analytics', color: '#F59E0B' },
          { label: 'Upload PDFs',   desc: 'Add new judgments', icon: Scale, to: '/upload', color: '#10B981' },
        ].map(({ label, desc, icon: Icon, to, color }) => (
          <button
            key={label}
            onClick={() => navigate(to)}
            style={{ background: 'white', border: '1px solid #E2E8F0', borderRadius: 12, padding: 20, cursor: 'pointer', textAlign: 'left', transition: 'all 0.15s' }}
            onMouseEnter={e => { e.currentTarget.style.borderColor = color; e.currentTarget.style.boxShadow = `0 0 0 3px ${color}20` }}
            onMouseLeave={e => { e.currentTarget.style.borderColor = '#E2E8F0'; e.currentTarget.style.boxShadow = 'none' }}
          >
            <div style={{ background: `${color}15`, borderRadius: 9, padding: 10, display: 'inline-flex', marginBottom: 12 }}>
              <Icon size={20} color={color} />
            </div>
            <div style={{ fontWeight: 600, fontSize: 14, color: '#0F172A', marginBottom: 4 }}>{label}</div>
            <div style={{ fontSize: 12, color: '#64748B' }}>{desc}</div>
          </button>
        ))}
      </div>

      {/* Topics bar chart + recent cases */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1.3fr', gap: 20 }}>
        {/* Topic distribution */}
        <div style={{ background: 'white', borderRadius: 12, padding: 22, border: '1px solid #E2E8F0' }}>
          <h3 style={{ fontWeight: 600, color: '#0F172A', marginBottom: 16, fontSize: 14 }}>Case Topics Distribution</h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            {topicData.map(({ topic, count }) => (
              <div key={topic}>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12.5, color: '#374151', marginBottom: 5 }}>
                  <span style={{ fontWeight: 500 }}>{topic}</span>
                  <span style={{ color: '#64748B' }}>{count}</span>
                </div>
                <div style={{ background: '#F1F5F9', borderRadius: 4, height: 7, overflow: 'hidden' }}>
                  <div style={{
                    height: '100%',
                    width: `${(count / maxCount) * 100}%`,
                    background: TOPIC_COLORS[topic] || '#6366F1',
                    borderRadius: 4,
                    transition: 'width 0.5s ease'
                  }} />
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Recent cases */}
        <div style={{ background: 'white', borderRadius: 12, padding: 22, border: '1px solid #E2E8F0' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
            <h3 style={{ fontWeight: 600, color: '#0F172A', fontSize: 14 }}>Recent Judgments</h3>
            <button onClick={() => navigate('/search')} style={{ fontSize: 12, color: '#6366F1', background: 'none', border: 'none', cursor: 'pointer', fontWeight: 500 }}>
              View all →
            </button>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
            {cases.map(c => (
              <button
                key={c.id}
                onClick={() => navigate(`/cases/${c.id}`)}
                style={{ display: 'flex', alignItems: 'flex-start', gap: 12, padding: '10px 8px', borderRadius: 8, border: 'none', background: 'none', cursor: 'pointer', textAlign: 'left', width: '100%' }}
                onMouseEnter={e => e.currentTarget.style.background = '#F8FAFC'}
                onMouseLeave={e => e.currentTarget.style.background = 'none'}
              >
                <div style={{ background: '#EEF2FF', borderRadius: 6, padding: 8, flexShrink: 0 }}>
                  <Scale size={14} color="#6366F1" />
                </div>
                <div style={{ minWidth: 0, flex: 1 }}>
                  <div style={{ fontWeight: 500, fontSize: 13, color: '#0F172A', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{c.case_name}</div>
                  <div style={{ fontSize: 11.5, color: '#64748B', marginTop: 2 }}>
                    {c.topic} · {c.year}
                  </div>
                </div>
                <StatusBadge status={c.status} />
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}

function StatusBadge({ status }) {
  const cfg = {
    'Precedent': { bg: '#EEF2FF', color: '#6366F1' },
    'Leading':   { bg: '#F0FDF4', color: '#16A34A' },
    'Overruled': { bg: '#FEF2F2', color: '#EF4444' },
  }[status] || { bg: '#F1F5F9', color: '#64748B' }
  return (
    <span style={{ background: cfg.bg, color: cfg.color, fontSize: 10, fontWeight: 600, padding: '2px 8px', borderRadius: 10, flexShrink: 0, whiteSpace: 'nowrap' }}>
      {status}
    </span>
  )
}

function LoadingSkeleton() {
  return (
    <div>
      <div style={{ height: 60, background: '#F1F5F9', borderRadius: 8, marginBottom: 28 }} />
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4,1fr)', gap: 16, marginBottom: 28 }}>
        {[1,2,3,4].map(i => <div key={i} style={{ height: 100, background: '#F1F5F9', borderRadius: 12, animation: 'pulse 1.5s infinite' }} />)}
      </div>
    </div>
  )
}
