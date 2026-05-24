import { useState, useEffect, useRef } from 'react'
import { chatAPI } from '../services/api'
import { Send, Bot, User, Trash2, Loader2, MessageSquare, Sparkles } from 'lucide-react'
import toast from 'react-hot-toast'

const SESSION_KEY = 'jurisai_session'

export default function AIChat() {
  const [messages,   setMessages]   = useState([])
  const [input,      setInput]      = useState('')
  const [loading,    setLoading]    = useState(false)
  const [sessionId,  setSessionId]  = useState(() => localStorage.getItem(SESSION_KEY) || '')
  const [context,    setContext]    = useState([])
  const bottomRef = useRef(null)

  // Load history on mount
  useEffect(() => {
    if (sessionId) {
      chatAPI.history(sessionId).then(r => {
        setMessages(r.data.messages || [])
      }).catch(() => {})
    }
  }, [sessionId])

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages, loading])

  const send = async () => {
    const msg = input.trim()
    if (!msg || loading) return
    setInput('')

    const userMsg = { role: 'user', content: msg }
    setMessages(prev => [...prev, userMsg])
    setLoading(true)

    try {
      const r = await chatAPI.send(msg, sessionId || undefined)
      const { answer, session_id, context_cases } = r.data
      if (!sessionId) {
        setSessionId(session_id)
        localStorage.setItem(SESSION_KEY, session_id)
      }
      setMessages(prev => [...prev, { role: 'assistant', content: answer }])
      setContext(context_cases || [])
    } catch {
      toast.error('Chat failed. Check backend.')
      setMessages(prev => prev.slice(0, -1))
    } finally {
      setLoading(false)
    }
  }

  const clearChat = async () => {
    if (sessionId) {
      await chatAPI.clearSession(sessionId).catch(() => {})
      localStorage.removeItem(SESSION_KEY)
      setSessionId('')
    }
    setMessages([])
    setContext([])
    toast.success('Chat cleared')
  }

  const onKey = e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); send() } }

  const STARTERS = [
    'Explain the doctrine of mens rea in Indian criminal law',
    'What is the "rarest of rare" doctrine for death penalty?',
    'Summarize Bachan Singh vs State of Punjab',
    'Cases involving Section 302 IPC',
  ]

  return (
    <div style={{ display: 'flex', height: 'calc(100vh - 120px)', gap: 20 }}>
      {/* Chat main */}
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', background: 'white', borderRadius: 14, border: '1px solid #E2E8F0', overflow: 'hidden' }}>
        {/* Header */}
        <div style={{ padding: '16px 20px', borderBottom: '1px solid #F1F5F9', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <div style={{ background: 'linear-gradient(135deg,#6366F1,#8B5CF6)', borderRadius: 9, padding: 8, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <Sparkles size={15} color="white" />
            </div>
            <div>
              <div style={{ fontWeight: 600, color: '#0F172A', fontSize: 14 }}>JurisAI Legal Assistant</div>
              <div style={{ fontSize: 11.5, color: '#22C55E', display: 'flex', alignItems: 'center', gap: 4 }}>
                <span style={{ width: 6, height: 6, borderRadius: '50%', background: '#22C55E', display: 'inline-block' }} /> Connected · RAG enabled
              </div>
            </div>
          </div>
          <button onClick={clearChat} style={{ display: 'flex', alignItems: 'center', gap: 6, color: '#64748B', background: 'none', border: '1px solid #E2E8F0', borderRadius: 8, padding: '6px 12px', cursor: 'pointer', fontSize: 12 }}>
            <Trash2 size={13} /> Clear
          </button>
        </div>

        {/* Messages */}
        <div style={{ flex: 1, overflowY: 'auto', padding: 20, display: 'flex', flexDirection: 'column', gap: 16 }}>
          {messages.length === 0 && (
            <div style={{ margin: 'auto', textAlign: 'center', maxWidth: 420, padding: '40px 0' }}>
              <div style={{ background: '#EEF2FF', borderRadius: 16, padding: 16, display: 'inline-flex', marginBottom: 16 }}>
                <MessageSquare size={28} color="#6366F1" />
              </div>
              <h3 style={{ fontWeight: 600, color: '#0F172A', marginBottom: 8 }}>Ask about Indian case law</h3>
              <p style={{ color: '#64748B', fontSize: 13, marginBottom: 20, lineHeight: 1.6 }}>
                Powered by {'{'}58{'}'} Supreme Court judgments + semantic search + Gemini AI
              </p>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                {STARTERS.map(s => (
                  <button key={s} onClick={() => { setInput(s); }} style={{ background: '#F8FAFC', border: '1px solid #E2E8F0', borderRadius: 9, padding: '9px 14px', textAlign: 'left', cursor: 'pointer', fontSize: 12.5, color: '#374151', transition: 'all 0.15s' }}
                    onMouseEnter={e => e.currentTarget.style.borderColor = '#6366F1'}
                    onMouseLeave={e => e.currentTarget.style.borderColor = '#E2E8F0'}
                  >
                    {s}
                  </button>
                ))}
              </div>
            </div>
          )}

          {messages.map((m, i) => (
            <div key={i} style={{ display: 'flex', gap: 12, justifyContent: m.role === 'user' ? 'flex-end' : 'flex-start' }}>
              {m.role === 'assistant' && (
                <div style={{ width: 32, height: 32, borderRadius: '50%', background: 'linear-gradient(135deg,#6366F1,#8B5CF6)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0, marginTop: 2 }}>
                  <Bot size={15} color="white" />
                </div>
              )}
              <div style={{
                maxWidth: '75%',
                background: m.role === 'user' ? '#6366F1' : '#F8FAFC',
                color: m.role === 'user' ? 'white' : '#0F172A',
                padding: '12px 16px',
                borderRadius: m.role === 'user' ? '12px 12px 4px 12px' : '12px 12px 12px 4px',
                fontSize: 14, lineHeight: 1.7,
                border: m.role === 'assistant' ? '1px solid #E2E8F0' : 'none',
                whiteSpace: 'pre-wrap'
              }}>
                {m.content}
              </div>
              {m.role === 'user' && (
                <div style={{ width: 32, height: 32, borderRadius: '50%', background: '#F1F5F9', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0, marginTop: 2 }}>
                  <User size={15} color="#64748B" />
                </div>
              )}
            </div>
          ))}

          {loading && (
            <div style={{ display: 'flex', gap: 12 }}>
              <div style={{ width: 32, height: 32, borderRadius: '50%', background: 'linear-gradient(135deg,#6366F1,#8B5CF6)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <Bot size={15} color="white" />
              </div>
              <div style={{ background: '#F8FAFC', border: '1px solid #E2E8F0', borderRadius: '12px 12px 12px 4px', padding: '14px 18px', display: 'flex', gap: 6, alignItems: 'center' }}>
                {[0,1,2].map(i => (
                  <span key={i} style={{ width: 7, height: 7, borderRadius: '50%', background: '#6366F1', animation: `bounce 1.2s ${i*0.2}s infinite` }} />
                ))}
              </div>
            </div>
          )}
          <div ref={bottomRef} />
        </div>

        {/* Input */}
        <div style={{ padding: '16px 20px', borderTop: '1px solid #F1F5F9' }}>
          <div style={{ display: 'flex', gap: 10 }}>
            <textarea
              value={input}
              onChange={e => setInput(e.target.value)}
              onKeyDown={onKey}
              placeholder="Ask about a case, legal section, or concept…"
              rows={2}
              style={{ flex: 1, resize: 'none', border: '1px solid #E2E8F0', borderRadius: 10, padding: '10px 14px', fontSize: 14, outline: 'none', fontFamily: 'inherit', color: '#0F172A', lineHeight: 1.6 }}
              onFocus={e => e.target.style.borderColor = '#6366F1'}
              onBlur={e => e.target.style.borderColor = '#E2E8F0'}
            />
            <button
              onClick={send}
              disabled={loading || !input.trim()}
              style={{ padding: '10px 18px', background: '#6366F1', color: 'white', border: 'none', borderRadius: 10, cursor: 'pointer', opacity: loading || !input.trim() ? 0.5 : 1, display: 'flex', alignItems: 'center', justifyContent: 'center' }}
            >
              {loading ? <Loader2 size={18} style={{ animation: 'spin 1s linear infinite' }} /> : <Send size={18} />}
            </button>
          </div>
          <p style={{ fontSize: 11, color: '#94A3B8', marginTop: 8 }}>Enter to send · Shift+Enter for new line</p>
        </div>
      </div>

      {/* Context sidebar */}
      <div style={{ width: 220, background: 'white', borderRadius: 14, border: '1px solid #E2E8F0', padding: 16, height: 'fit-content', flexShrink: 0 }}>
        <h4 style={{ fontWeight: 600, color: '#0F172A', fontSize: 13, marginBottom: 12 }}>Referenced Cases</h4>
        {context.length === 0 ? (
          <p style={{ fontSize: 12, color: '#94A3B8', lineHeight: 1.6 }}>Cases used as context will appear here after your first query.</p>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {context.map((name, i) => (
              <div key={i} style={{ background: '#F8FAFC', borderRadius: 8, padding: '8px 10px', border: '1px solid #E2E8F0' }}>
                <div style={{ fontSize: 11.5, color: '#374151', fontWeight: 500, lineHeight: 1.4 }}>{name}</div>
              </div>
            ))}
          </div>
        )}
      </div>

      <style>{`
        @keyframes bounce{0%,100%{transform:translateY(0)}50%{transform:translateY(-4px)}}
        @keyframes spin{from{transform:rotate(0deg)}to{transform:rotate(360deg)}}
      `}</style>
    </div>
  )
}
