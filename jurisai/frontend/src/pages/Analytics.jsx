import { useEffect, useState } from 'react'
import { casesAPI } from '../services/api'
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell, LineChart, Line, Legend
} from 'recharts'
import { TrendingUp, Scale, BookOpen, Hash, Loader2 } from 'lucide-react'
import toast from 'react-hot-toast'

const COLORS = ['#6366F1','#8B5CF6','#EC4899','#F59E0B','#10B981','#3B82F6','#EF4444']

export default function Analytics() {
  const [stats,   setStats]   = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    casesAPI.stats()
      .then(r => setStats(r.data))
      .catch(() => toast.error('Could not load analytics'))
      .finally(() => setLoading(false))
  }, [])

  if (loading) return (
    <div style={{ display: 'flex', justifyContent: 'center', padding: 60 }}>
      <Loader2 size={32} color="#6366F1" style={{ animation: 'spin 1s linear infinite' }} />
      <style>{`@keyframes spin{from{transform:rotate(0deg)}to{transform:rotate(360deg)}}`}</style>
    </div>
  )
  if (!stats) return null

  const yearData   = stats.by_year  || []
  const topicData  = stats.by_topic || []
  const sectionData = stats.top_sections?.slice(0, 8) || []

  return (
    <div>
      <h1 style={{ fontSize: 24, fontWeight: 700, color: '#0F172A', marginBottom: 6 }}>Analytics</h1>
      <p style={{ color: '#64748B', marginBottom: 24, fontSize: 14 }}>
        Insights derived from {stats.total_cases} indexed Supreme Court judgments
      </p>

      {/* KPI row */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4,1fr)', gap: 16, marginBottom: 28 }}>
        {[
          { label: 'Total Cases',    value: stats.total_cases, icon: Scale,    color: '#6366F1' },
          { label: 'Legal Topics',   value: topicData.length,  icon: BookOpen, color: '#8B5CF6' },
          { label: 'Sections Found', value: stats.top_sections?.length || 0, icon: Hash, color: '#F59E0B' },
          { label: 'Year Span',      value: `${yearData[0]?.year || '—'}–${yearData.at(-1)?.year || '—'}`, icon: TrendingUp, color: '#10B981' },
        ].map(({ label, value, icon: Icon, color }) => (
          <div key={label} style={{ background: 'white', borderRadius: 12, padding: 20, border: '1px solid #E2E8F0' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
              <div>
                <p style={{ fontSize: 12, color: '#64748B', fontWeight: 500, marginBottom: 6 }}>{label}</p>
                <p style={{ fontSize: 24, fontWeight: 700, color: '#0F172A' }}>{value}</p>
              </div>
              <div style={{ background: `${color}15`, borderRadius: 10, padding: 10 }}>
                <Icon size={20} color={color} />
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Row 2 */}
      <div style={{ display: 'grid', gridTemplateColumns: '1.6fr 1fr', gap: 20, marginBottom: 20 }}>
        {/* Year trend */}
        <div style={{ background: 'white', borderRadius: 14, padding: 22, border: '1px solid #E2E8F0' }}>
          <h3 style={{ fontWeight: 600, color: '#0F172A', marginBottom: 18, fontSize: 14 }}>Cases by Year</h3>
          <ResponsiveContainer width="100%" height={220}>
            <LineChart data={yearData} margin={{ left: -20 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#F1F5F9" />
              <XAxis dataKey="year" tick={{ fontSize: 11, fill: '#94A3B8' }} />
              <YAxis tick={{ fontSize: 11, fill: '#94A3B8' }} />
              <Tooltip contentStyle={{ borderRadius: 8, border: '1px solid #E2E8F0', fontSize: 12 }} />
              <Line type="monotone" dataKey="count" stroke="#6366F1" strokeWidth={2.5} dot={{ r: 4, fill: '#6366F1' }} />
            </LineChart>
          </ResponsiveContainer>
        </div>

        {/* Topic pie */}
        <div style={{ background: 'white', borderRadius: 14, padding: 22, border: '1px solid #E2E8F0' }}>
          <h3 style={{ fontWeight: 600, color: '#0F172A', marginBottom: 18, fontSize: 14 }}>Topic Distribution</h3>
          <ResponsiveContainer width="100%" height={220}>
            <PieChart>
              <Pie data={topicData} dataKey="count" nameKey="topic" cx="50%" cy="50%" outerRadius={80} label={({ topic, percent }) => `${percent > 8 ? topic?.split(' ')[0] : ''}`}>
                {topicData.map((_, i) => (
                  <Cell key={i} fill={COLORS[i % COLORS.length]} />
                ))}
              </Pie>
              <Tooltip formatter={(v, n) => [v, n]} contentStyle={{ borderRadius: 8, border: '1px solid #E2E8F0', fontSize: 12 }} />
            </PieChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Row 3 */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20 }}>
        {/* Top sections bar */}
        <div style={{ background: 'white', borderRadius: 14, padding: 22, border: '1px solid #E2E8F0' }}>
          <h3 style={{ fontWeight: 600, color: '#0F172A', marginBottom: 18, fontSize: 14 }}>Most Cited Sections</h3>
          <ResponsiveContainer width="100%" height={220}>
            <BarChart data={sectionData} layout="vertical" margin={{ left: 20, right: 10 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#F1F5F9" horizontal={false} />
              <XAxis type="number" tick={{ fontSize: 11, fill: '#94A3B8' }} />
              <YAxis dataKey="section" type="category" tick={{ fontSize: 10, fill: '#64748B' }} width={80} />
              <Tooltip contentStyle={{ borderRadius: 8, border: '1px solid #E2E8F0', fontSize: 12 }} />
              <Bar dataKey="count" fill="#6366F1" radius={[0, 4, 4, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>

        {/* Status breakdown */}
        <div style={{ background: 'white', borderRadius: 14, padding: 22, border: '1px solid #E2E8F0' }}>
          <h3 style={{ fontWeight: 600, color: '#0F172A', marginBottom: 18, fontSize: 14 }}>Case Status Breakdown</h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14, paddingTop: 12 }}>
            {(stats.by_status || []).map(({ status, count }, i) => {
              const total = stats.by_status.reduce((a, b) => a + b.count, 0)
              const pct   = Math.round((count / total) * 100)
              const color = COLORS[i % COLORS.length]
              return (
                <div key={status}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6, fontSize: 13 }}>
                    <span style={{ fontWeight: 500, color: '#374151' }}>{status}</span>
                    <span style={{ color: '#64748B' }}>{count} ({pct}%)</span>
                  </div>
                  <div style={{ background: '#F1F5F9', borderRadius: 4, height: 8 }}>
                    <div style={{ width: `${pct}%`, height: '100%', background: color, borderRadius: 4, transition: 'width 0.5s' }} />
                  </div>
                </div>
              )
            })}
          </div>

          {/* Top topics list */}
          <h3 style={{ fontWeight: 600, color: '#0F172A', margin: '24px 0 14px', fontSize: 14 }}>Top Topics</h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {topicData.slice(0, 5).map(({ topic, count }, i) => (
              <div key={topic} style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <span style={{ width: 8, height: 8, borderRadius: '50%', background: COLORS[i % COLORS.length], flexShrink: 0 }} />
                  <span style={{ color: '#374151', fontWeight: 500 }}>{topic}</span>
                </div>
                <span style={{ color: '#64748B', fontWeight: 500 }}>{count}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}
