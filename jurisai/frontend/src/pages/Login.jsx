import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuthStore } from '../hooks/useAuth'
import { Scale, Eye, EyeOff, Loader2 } from 'lucide-react'
import toast from 'react-hot-toast'

export default function Login() {
  const [mode, setMode]     = useState('login')
  const [form, setForm]     = useState({ username: '', password: '', full_name: '', email: '' })
  const [show, setShow]     = useState(false)
  const [loading, setLoad]  = useState(false)
  const { login, register } = useAuthStore()
  const navigate            = useNavigate()

  const submit = async (e) => {
    e.preventDefault()
    setLoad(true)
    try {
      if (mode === 'login') {
        await login(form.username, form.password)
      } else {
        await register(form)
      }
      toast.success('Welcome to JurisAI')
      navigate('/')
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Authentication failed')
    } finally {
      setLoad(false)
    }
  }

  const inp = (field) => ({
    value: form[field],
    onChange: e => setForm(p => ({ ...p, [field]: e.target.value })),
    style: {
      width: '100%', padding: '11px 14px', border: '1px solid #E2E8F0', borderRadius: 9,
      fontSize: 14, outline: 'none', boxSizing: 'border-box', color: '#0F172A',
      fontFamily: 'inherit'
    },
    onFocus: e => e.target.style.borderColor = '#6366F1',
    onBlur:  e => e.target.style.borderColor = '#E2E8F0',
  })

  return (
    <div style={{ minHeight: '100vh', background: 'linear-gradient(135deg, #0B1426 0%, #1E1B4B 50%, #0B1426 100%)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: "'DM Sans', sans-serif" }}>
      <div style={{ width: 420, background: 'white', borderRadius: 20, padding: 36, boxShadow: '0 25px 60px rgba(0,0,0,0.4)' }}>
        {/* Logo */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 28 }}>
          <div style={{ background: 'linear-gradient(135deg, #6366F1, #8B5CF6)', borderRadius: 12, padding: 10, display: 'flex' }}>
            <Scale size={22} color="white" />
          </div>
          <div>
            <div style={{ fontWeight: 700, fontSize: 18, color: '#0F172A' }}>JurisAI</div>
            <div style={{ fontSize: 12, color: '#64748B' }}>Legal Intelligence Platform</div>
          </div>
        </div>

        {/* Toggle */}
        <div style={{ display: 'flex', background: '#F1F5F9', borderRadius: 10, padding: 4, marginBottom: 24 }}>
          {['login', 'register'].map(m => (
            <button key={m} onClick={() => setMode(m)} style={{
              flex: 1, padding: '8px 0', border: 'none', borderRadius: 7, cursor: 'pointer',
              background: mode === m ? 'white' : 'transparent',
              color: mode === m ? '#0F172A' : '#64748B',
              fontWeight: mode === m ? 600 : 400,
              fontSize: 13.5, transition: 'all 0.15s',
              boxShadow: mode === m ? '0 1px 4px rgba(0,0,0,0.1)' : 'none'
            }}>
              {m === 'login' ? 'Sign In' : 'Register'}
            </button>
          ))}
        </div>

        <form onSubmit={submit} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          {mode === 'register' && (
            <>
              <div>
                <label style={{ fontSize: 12.5, fontWeight: 500, color: '#374151', marginBottom: 6, display: 'block' }}>Full Name</label>
                <input {...inp('full_name')} required placeholder="Your full name" />
              </div>
              <div>
                <label style={{ fontSize: 12.5, fontWeight: 500, color: '#374151', marginBottom: 6, display: 'block' }}>Email</label>
                <input {...inp('email')} type="email" required placeholder="you@firm.com" />
              </div>
            </>
          )}

          <div>
            <label style={{ fontSize: 12.5, fontWeight: 500, color: '#374151', marginBottom: 6, display: 'block' }}>Username</label>
            <input {...inp('username')} required placeholder="your_username" />
          </div>

          <div>
            <label style={{ fontSize: 12.5, fontWeight: 500, color: '#374151', marginBottom: 6, display: 'block' }}>Password</label>
            <div style={{ position: 'relative' }}>
              <input {...inp('password')} type={show ? 'text' : 'password'} required placeholder="••••••••" style={{ ...inp('password').style, paddingRight: 42 }} />
              <button type="button" onClick={() => setShow(s => !s)} style={{ position: 'absolute', right: 12, top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', cursor: 'pointer', color: '#94A3B8', display: 'flex' }}>
                {show ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>
          </div>

          <button type="submit" disabled={loading} style={{ marginTop: 4, padding: '12px 0', background: 'linear-gradient(135deg, #6366F1, #8B5CF6)', color: 'white', border: 'none', borderRadius: 10, cursor: 'pointer', fontWeight: 600, fontSize: 14.5, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8, opacity: loading ? 0.7 : 1 }}>
            {loading && <Loader2 size={16} style={{ animation: 'spin 1s linear infinite' }} />}
            {mode === 'login' ? 'Sign In' : 'Create Account'}
          </button>
        </form>

        {/* Guest access */}
        <div style={{ marginTop: 16, textAlign: 'center' }}>
          <button onClick={() => navigate('/')} style={{ color: '#6366F1', background: 'none', border: 'none', cursor: 'pointer', fontSize: 13, fontWeight: 500 }}>
            Continue as guest →
          </button>
        </div>
      </div>
      <style>{`@keyframes spin{from{transform:rotate(0deg)}to{transform:rotate(360deg)}}`}</style>
    </div>
  )
}
