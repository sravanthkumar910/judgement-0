import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import api from '../services/api'
import { Bookmark, Trash2, Scale, ChevronRight, Loader2, BookmarkX } from 'lucide-react'
import toast from 'react-hot-toast'
import { useAuthStore } from '../hooks/useAuth'

export default function Bookmarks() {
  const [bookmarks, setBookmarks] = useState([])
  const [loading,   setLoading]   = useState(true)
  const { user }  = useAuthStore()
  const navigate  = useNavigate()

  const load = () => {
    api.get('/user/bookmarks')
      .then(r => setBookmarks(r.data))
      .catch(() => {})
      .finally(() => setLoading(false))
  }

  useEffect(() => { load() }, [])

  const remove = async (bmId) => {
    try {
      await api.delete(`/user/bookmarks/${bmId}`)
      setBookmarks(prev => prev.filter(b => b.bookmark_id !== bmId))
      toast.success('Bookmark removed')
    } catch {
      toast.error('Failed to remove bookmark')
    }
  }

  if (!user) return (
    <div style={{ textAlign: 'center', padding: 60 }}>
      <BookmarkX size={40} color="#94A3B8" style={{ marginBottom: 12 }} />
      <p style={{ color: '#64748B', fontSize: 15 }}>Please <button onClick={() => navigate('/login')} style={{ color: '#6366F1', background: 'none', border: 'none', cursor: 'pointer', fontWeight: 500 }}>sign in</button> to view bookmarks</p>
    </div>
  )

  return (
    <div>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 24 }}>
        <div>
          <h1 style={{ fontSize: 24, fontWeight: 700, color: '#0F172A', marginBottom: 6 }}>Saved Cases</h1>
          <p style={{ color: '#64748B', fontSize: 14 }}>{bookmarks.length} case{bookmarks.length !== 1 ? 's' : ''} bookmarked</p>
        </div>
        <div style={{ background: '#EEF2FF', borderRadius: '50%', padding: 12 }}>
          <Bookmark size={20} color="#6366F1" fill="#6366F1" />
        </div>
      </div>

      {loading && (
        <div style={{ display: 'flex', justifyContent: 'center', padding: 60 }}>
          <Loader2 size={28} color="#6366F1" style={{ animation: 'spin 1s linear infinite' }} />
        </div>
      )}

      {!loading && bookmarks.length === 0 && (
        <div style={{ textAlign: 'center', padding: 60, background: 'white', borderRadius: 14, border: '1px solid #E2E8F0' }}>
          <Bookmark size={40} color="#CBD5E1" style={{ marginBottom: 12 }} />
          <p style={{ fontSize: 15, color: '#64748B', fontWeight: 500 }}>No bookmarks yet</p>
          <p style={{ fontSize: 13, color: '#94A3B8', marginTop: 6 }}>Save cases from the Search or Case Detail pages</p>
          <button onClick={() => navigate('/search')} style={{ marginTop: 16, padding: '9px 20px', background: '#6366F1', color: 'white', border: 'none', borderRadius: 9, cursor: 'pointer', fontSize: 13, fontWeight: 500 }}>
            Browse Cases
          </button>
        </div>
      )}

      <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        {bookmarks.map(bm => {
          const c = bm.case
          const sc = { Precedent: '#6366F1', Leading: '#16A34A', Overruled: '#EF4444' }[c?.status] || '#64748B'
          return (
            <div key={bm.bookmark_id} style={{ background: 'white', borderRadius: 12, border: '1px solid #E2E8F0', padding: 18, display: 'flex', gap: 14, alignItems: 'flex-start' }}>
              <div style={{ background: '#EEF2FF', borderRadius: 9, padding: 10, flexShrink: 0 }}>
                <Scale size={18} color="#6366F1" />
              </div>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ display: 'flex', gap: 8, marginBottom: 6, flexWrap: 'wrap', alignItems: 'center' }}>
                  <span style={{ background: `${sc}15`, color: sc, fontSize: 10, fontWeight: 700, padding: '2px 8px', borderRadius: 10 }}>{c?.status}</span>
                  <span style={{ color: '#94A3B8', fontSize: 11.5 }}>Saved {new Date(bm.saved_at).toLocaleDateString()}</span>
                </div>
                <h3 style={{ fontWeight: 600, fontSize: 14, color: '#0F172A', marginBottom: 4, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{c?.case_name}</h3>
                <div style={{ fontSize: 12.5, color: '#64748B' }}>{c?.court} · {c?.year} · {c?.topic}</div>
                {bm.note && <div style={{ marginTop: 8, fontSize: 12.5, color: '#475569', background: '#F8FAFC', padding: '6px 10px', borderRadius: 6, border: '1px solid #E2E8F0' }}>📝 {bm.note}</div>}
              </div>
              <div style={{ display: 'flex', gap: 8, flexShrink: 0 }}>
                <button
                  onClick={() => navigate(`/cases/${c?.id}`)}
                  style={{ padding: '7px 14px', background: '#EEF2FF', color: '#6366F1', border: 'none', borderRadius: 8, cursor: 'pointer', fontSize: 12.5, fontWeight: 500, display: 'flex', alignItems: 'center', gap: 5 }}
                >
                  View <ChevronRight size={13} />
                </button>
                <button
                  onClick={() => remove(bm.bookmark_id)}
                  style={{ padding: 8, background: '#FEF2F2', color: '#EF4444', border: 'none', borderRadius: 8, cursor: 'pointer', display: 'flex', alignItems: 'center' }}
                >
                  <Trash2 size={14} />
                </button>
              </div>
            </div>
          )
        })}
      </div>
      <style>{`@keyframes spin{from{transform:rotate(0deg)}to{transform:rotate(360deg)}}`}</style>
    </div>
  )
}
