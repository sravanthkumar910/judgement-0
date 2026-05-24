import { useState } from 'react'
import { Outlet, NavLink, useNavigate } from 'react-router-dom'
import { Scale, LayoutDashboard, Search, MessageSquare, Upload, BarChart3,
         LogOut, User, Bell, ChevronRight, Menu, Bookmark, GitCompare, Settings } from 'lucide-react'
import { useAuthStore } from '../hooks/useAuth'

const NAV = [
  { to: '/',           label: 'Dashboard',    icon: LayoutDashboard, end: true },
  { to: '/search',     label: 'Search Cases', icon: Search },
  { to: '/chat',       label: 'AI Assistant', icon: MessageSquare },
  { to: '/upload',     label: 'Upload PDFs',  icon: Upload },
  { to: '/analytics',  label: 'Analytics',    icon: BarChart3 },
  { to: '/comparison', label: 'Compare Cases',icon: GitCompare },
  { to: '/bookmarks',  label: 'Bookmarks',    icon: Bookmark },
]

export default function Layout() {
  const [collapsed, setCollapsed] = useState(false)
  const { user, logout } = useAuthStore()
  const navigate = useNavigate()

  const handleLogout = () => { logout(); navigate('/login') }

  return (
    <div style={{ display: 'flex', height: '100vh', overflow: 'hidden', background: '#F1F5F9', fontFamily: "'DM Sans', 'Segoe UI', sans-serif" }}>
      {/* Sidebar */}
      <aside style={{
        width: collapsed ? 72 : 248,
        flexShrink: 0,
        background: '#0B1426',
        display: 'flex',
        flexDirection: 'column',
        height: '100vh',
        transition: 'width 0.22s ease',
        borderRight: '1px solid rgba(99,102,241,0.12)',
        overflow: 'hidden',
      }}>
        {/* Logo */}
        <div style={{ padding: '18px 14px', borderBottom: '1px solid rgba(255,255,255,0.05)', display: 'flex', alignItems: 'center', gap: 10, minHeight: 68, flexShrink: 0 }}>
          <div style={{ background: 'linear-gradient(135deg, #6366F1, #8B5CF6)', borderRadius: 9, padding: 8, flexShrink: 0, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <Scale size={18} color="white" />
          </div>
          {!collapsed && (
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ color: 'white', fontWeight: 700, fontSize: 15.5, letterSpacing: '-0.3px', whiteSpace: 'nowrap' }}>JurisAI</div>
              <div style={{ color: '#475569', fontSize: 10.5, fontWeight: 500, whiteSpace: 'nowrap' }}>Legal Intelligence</div>
            </div>
          )}
          <button
            onClick={() => setCollapsed(!collapsed)}
            style={{ background: 'none', border: 'none', color: '#334155', cursor: 'pointer', padding: 4, borderRadius: 6, display: 'flex', flexShrink: 0, marginLeft: collapsed ? 'auto' : 0 }}
          >
            <ChevronRight size={15} style={{ transform: collapsed ? 'rotate(0deg)' : 'rotate(180deg)', transition: 'transform 0.22s' }} />
          </button>
        </div>

        {/* Nav */}
        <nav style={{ flex: 1, padding: '12px 8px', overflowY: 'auto', overflowX: 'hidden' }}>
          {NAV.map(({ to, label, icon: Icon, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              title={collapsed ? label : undefined}
              style={({ isActive }) => ({
                display: 'flex',
                alignItems: 'center',
                gap: 11,
                padding: '9px 14px',
                borderRadius: 8,
                marginBottom: 1,
                textDecoration: 'none',
                color: isActive ? '#A5B4FC' : '#4B5563',
                background: isActive ? 'rgba(99,102,241,0.14)' : 'transparent',
                fontWeight: isActive ? 600 : 400,
                fontSize: 13,
                transition: 'all 0.15s',
                justifyContent: collapsed ? 'center' : 'flex-start',
                whiteSpace: 'nowrap',
                overflow: 'hidden',
              })}
            >
              <Icon size={17} style={{ flexShrink: 0 }} />
              {!collapsed && label}
            </NavLink>
          ))}
        </nav>

        {/* Bottom */}
        <div style={{ padding: '10px 8px', borderTop: '1px solid rgba(255,255,255,0.04)', flexShrink: 0 }}>
          <NavLink
            to="/profile"
            title={collapsed ? 'Profile' : undefined}
            style={({ isActive }) => ({
              display: 'flex', alignItems: 'center', gap: 11,
              padding: '9px 14px', borderRadius: 8, marginBottom: 1,
              textDecoration: 'none',
              color: isActive ? '#A5B4FC' : '#4B5563',
              background: isActive ? 'rgba(99,102,241,0.14)' : 'transparent',
              fontWeight: isActive ? 600 : 400, fontSize: 13,
              justifyContent: collapsed ? 'center' : 'flex-start',
              whiteSpace: 'nowrap', overflow: 'hidden',
            })}
          >
            <Settings size={17} style={{ flexShrink: 0 }} />
            {!collapsed && 'Profile & Settings'}
          </NavLink>

          {!collapsed && (
            <div style={{ display: 'flex', alignItems: 'center', gap: 9, padding: '10px 14px', marginTop: 4 }}>
              <div style={{ width: 30, height: 30, borderRadius: '50%', background: 'linear-gradient(135deg,#6366F1,#8B5CF6)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                <User size={13} color="white" />
              </div>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ color: '#CBD5E1', fontSize: 12, fontWeight: 600, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                  {user?.full_name || 'Guest'}
                </div>
                <div style={{ color: '#374151', fontSize: 10.5 }}>Researcher</div>
              </div>
              <button onClick={handleLogout} style={{ background: 'none', border: 'none', color: '#374151', cursor: 'pointer', padding: 3, flexShrink: 0 }}>
                <LogOut size={13} />
              </button>
            </div>
          )}
        </div>
      </aside>

      {/* Main */}
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden', minWidth: 0 }}>
        {/* Top bar */}
        <header style={{ height: 60, background: 'white', borderBottom: '1px solid #E2E8F0', display: 'flex', alignItems: 'center', paddingInline: 24, gap: 16, flexShrink: 0 }}>
          <div style={{ flex: 1 }} />
          <div style={{ display: 'flex', alignItems: 'center', gap: 6, background: '#F0FDF4', padding: '5px 12px', borderRadius: 20, border: '1px solid #BBF7D0' }}>
            <span style={{ width: 6, height: 6, borderRadius: '50%', background: '#22C55E', display: 'inline-block', animation: 'pulse 2s infinite' }} />
            <span style={{ fontSize: 11, fontWeight: 600, color: '#16A34A' }}>Live System</span>
          </div>
          <button style={{ background: 'none', border: 'none', color: '#64748B', cursor: 'pointer', padding: 7, borderRadius: 8 }}>
            <Bell size={17} />
          </button>
          <div
            onClick={() => navigate('/profile')}
            style={{ width: 34, height: 34, borderRadius: '50%', background: 'linear-gradient(135deg,#6366F1,#8B5CF6)', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer' }}
          >
            <User size={14} color="white" />
          </div>
        </header>

        {/* Page content */}
        <main style={{ flex: 1, overflowY: 'auto', padding: 26 }}>
          <Outlet />
        </main>
      </div>

      <style>{`
        @keyframes pulse { 0%,100%{opacity:1} 50%{opacity:0.5} }
        * { box-sizing: border-box; margin: 0; padding: 0; }
        body { margin: 0; }
        ::-webkit-scrollbar { width: 5px; }
        ::-webkit-scrollbar-track { background: transparent; }
        ::-webkit-scrollbar-thumb { background: #CBD5E1; border-radius: 3px; }
      `}</style>
    </div>
  )
}
