import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import api from '../services/api'
import { User, Search, Bookmark, LogOut, Trash2, Clock, Loader2, Shield } from 'lucide-react'
import toast from 'react-hot-toast'
import { useAuthStore } from '../hooks/useAuth'

export default function Profile() {
  const [profile, setProfile]   = useState(null)
  const [history, setHistory]   = useState([])
  const [loading, setLoading]   = useState(true)
  const { user, logout }        = useAuthStore()
  const navigate                = useNavigate()

  useEffect(() => {
    if (!user) { setLoading(false); return }
    Promise.all([
      api.get('/user/profile'),
      api.get('/user/search-history'),
    ]).then(([p, h]) => {
      setProfile(p.data)
      setHistory(h.data)
    }).catch(() => {}).finally(() => setLoading(false))
  }, [user])

  const clearHistory = async () => {
    try {
      await api.delete('/user/search-history')
      setHistory([])
      toast.success('Search history cleared')
    } catch { toast.error('Failed') }
  }

  const handleLogout = () => { logout(); navigate('/login') }

  if (!user) return (
    <div style={{ textAlign: 'center', padding: 60 }}>
      <p style={{ color: '#64748B', fontSize: 15 }}>
        Please <button onClick={() => navigate('/login')} style={{ color: '#6366F1', background: 'none', border: 'none', cursor: 'pointer', fontWeight: 500 }}>sign in</button> to view your profile
      </p>
    </div>
  )

  if (loading) return (
    <div style={{ display: 'flex', justifyContent: 'center', padding: 60 }}>
      <Loader2 size={28} color="#6366F1" style={{ animation: 'spin 1s linear infinite' }} />
    </div>
  )

  return (
    <div style={{ maxWidth: 760, margin: '0 auto' }}>
      <h1 style={{ fontSize: 24, fontWeight: 700, color: '#0F172A', marginBottom: 24 }}>Profile & Settings</h1>

      {/* Profile card */}
      <div style={{ background: 'white', borderRadius: 14, border: '1px solid #E2E8F0', padding: 28, marginBottom: 20, display: 'flex', alignItems: 'flex-start', gap: 20 }}>
        <div style={{ width: 64, height: 64, borderRadius: '50%', background: 'linear-gradient(135deg,#6366F1,#8B5CF6)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
          <User size={28} color="white" />
        </div>
        <div style={{ flex: 1 }}>
          <div style={{ fontWeight: 700, fontSize: 18, color: '#0F172A', marginBottom: 4 }}>{profile?.full_name || user?.full_name}</div>
          <div style={{ color: '#64748B', fontSize: 13.5, marginBottom: 12 }}>@{profile?.username || user?.username} · {profile?.email}</div>
          <div style={{ display: 'flex', gap: 8 }}>
            <span style={{ background: '#EEF2FF', color: '#6366F1', fontSize: 11.5, fontWeight: 600, padding: '3px 10px', borderRadius: 20 }}>
              {profile?.role?.toUpperCase() || 'USER'}
            </span>
            <span style={{ background: '#F0FDF4', color: '#16A34A', fontSize: 11.5, fontWeight: 600, padding: '3px 10px', borderRadius: 20 }}>
              Active
            </span>
          </div>
        </div>
        <button onClick={handleLogout} style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '8px 16px', background: '#FEF2F2', color: '#EF4444', border: 'none', borderRadius: 9, cursor: 'pointer', fontSize: 13, fontWeight: 500, flexShrink: 0 }}>
          <LogOut size={14} /> Logout
        </button>
      </div>

      {/* Stats row */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3,1fr)', gap: 14, marginBottom: 20 }}>
        {[
          { label: 'Cases Bookmarked', value: profile?.stats?.bookmarks || 0, icon: Bookmark, color: '#6366F1' },
          { label: 'Searches Run',     value: profile?.stats?.searches  || 0, icon: Search,   color: '#8B5CF6' },
          { label: 'Joined',           value: profile?.joined ? new Date(profile.joined).toLocaleDateString('en-IN', { month: 'short', year: 'numeric' }) : '—', icon: Shield, color: '#10B981' },
        ].map(({ label, value, icon: Icon, color }) => (
          <div key={label} style={{ background: 'white', borderRadius: 12, border: '1px solid #E2E8F0', padding: 18, display: 'flex', alignItems: 'center', gap: 14 }}>
            <div style={{ background: `${color}15`, borderRadius: 10, padding: 10, flexShrink: 0 }}>
              <Icon size={18} color={color} />
            </div>
            <div>
              <div style={{ fontSize: 22, fontWeight: 700, color: '#0F172A' }}>{value}</div>
              <div style={{ fontSize: 12, color: '#64748B' }}>{label}</div>
            </div>
          </div>
        ))}
      </div>

      {/* Search history */}
      <div style={{ background: 'white', borderRadius: 14, border: '1px solid #E2E8F0', overflow: 'hidden' }}>
        <div style={{ padding: '14px 20px', borderBottom: '1px solid #F1F5F9', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <Clock size={15} color="#6366F1" />
            <span style={{ fontWeight: 600, color: '#0F172A', fontSize: 14 }}>Search History</span>
          </div>
          {history.length > 0 && (
            <button onClick={clearHistory} style={{ display: 'flex', alignItems: 'center', gap: 5, color: '#EF4444', background: 'none', border: 'none', cursor: 'pointer', fontSize: 12.5, fontWeight: 500 }}>
              <Trash2 size={13} /> Clear all
            </button>
          )}
        </div>

        {history.length === 0 ? (
          <div style={{ padding: 40, textAlign: 'center', color: '#94A3B8', fontSize: 13 }}>No search history yet</div>
        ) : (
          <div>
            {history.slice(0, 20).map((h, i) => (
              <div key={h.id} style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '10px 20px', borderBottom: i < history.length - 1 ? '1px solid #F8FAFC' : 'none' }}>
                <div style={{ background: h.type === 'semantic' ? '#EEF2FF' : '#F1F5F9', borderRadius: 6, padding: 7, flexShrink: 0 }}>
                  {h.type === 'semantic' ? <Search size={13} color="#6366F1" /> : <Search size={13} color="#64748B" />}
                </div>
                <div style={{ flex: 1 }}>
                  <span style={{ fontWeight: 500, color: '#0F172A', fontSize: 13 }}>{h.query}</span>
                </div>
                <span style={{ fontSize: 11, color: '#94A3B8', background: '#F8FAFC', padding: '2px 8px', borderRadius: 6 }}>
                  {h.type}
                </span>
                <span style={{ fontSize: 11, color: '#94A3B8' }}>
                  {h.results} result{h.results !== 1 ? 's' : ''}
                </span>
                <span style={{ fontSize: 11, color: '#CBD5E1', whiteSpace: 'nowrap' }}>
                  {new Date(h.searched_at).toLocaleDateString()}
                </span>
                <button
                  onClick={() => navigate(`/search?q=${encodeURIComponent(h.query)}`)}
                  style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#6366F1', fontSize: 12, fontWeight: 500 }}
                >
                  Redo
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
      <style>{`@keyframes spin{from{transform:rotate(0deg)}to{transform:rotate(360deg)}}`}</style>
    </div>
  )
}
