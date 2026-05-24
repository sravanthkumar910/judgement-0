import { useEffect } from 'react'
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { Toaster } from 'react-hot-toast'
import { useAuthStore } from './hooks/useAuth'
import Layout     from './components/Layout'
import Dashboard  from './pages/Dashboard'
import Search     from './pages/Search'
import CaseDetail from './pages/CaseDetail'
import AIChat     from './pages/AIChat'
import Upload     from './pages/Upload'
import Analytics  from './pages/Analytics'
import Comparison from './pages/Comparison'
import Bookmarks  from './pages/Bookmarks'
import Profile    from './pages/Profile'
import Login      from './pages/Login'

export default function App() {
  const { token, fetchMe } = useAuthStore()

  useEffect(() => {
    if (token) fetchMe()
  }, [token])

  return (
    <BrowserRouter>
      <Toaster
        position="top-right"
        toastOptions={{
          style: { background: '#0F172A', color: '#E2E8F0', border: '1px solid #1E293B' },
          success: { iconTheme: { primary: '#6366F1', secondary: '#fff' } },
        }}
      />
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route path="/" element={<Layout />}>
          <Route index                element={<Dashboard />} />
          <Route path="search"        element={<Search />} />
          <Route path="cases/:id"     element={<CaseDetail />} />
          <Route path="chat"          element={<AIChat />} />
          <Route path="upload"        element={<Upload />} />
          <Route path="analytics"     element={<Analytics />} />
          <Route path="comparison"    element={<Comparison />} />
          <Route path="bookmarks"     element={<Bookmarks />} />
          <Route path="profile"       element={<Profile />} />
        </Route>
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  )
}
