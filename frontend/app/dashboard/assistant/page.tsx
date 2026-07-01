'use client';
import { useEffect, useState, useRef } from 'react';
import { chatApi } from '@/lib/api';
import { Send, Plus, MessageSquare, Sparkles, User, Trash2 } from 'lucide-react';
import toast from 'react-hot-toast';

const QUICK = [
  { label: '📈 Boost conversions', msg: 'What are my top 3 conversion opportunities right now?' },
  { label: '🔍 SEO priorities', msg: 'What SEO issues should I fix first for fastest Google ranking improvement?' },
  { label: '⚡ Speed fixes', msg: 'What is causing my slowest page loads and how do I fix them?' },
  { label: '📱 Mobile UX', msg: 'How can I improve my mobile shopping experience?' },
  { label: '🛡️ Trust signals', msg: 'What trust signals am I missing that are hurting my conversion rate?' },
];

const Msg = ({ msg }: { msg: any }) => {
  const isUser = msg.role === 'user';
  return (
    <div style={{ display: 'flex', gap: 12, justifyContent: isUser ? 'flex-end' : 'flex-start', marginBottom: 16 }}>
      {!isUser && (
        <div style={{ width: 32, height: 32, background: '#0a0a0a', borderRadius: 10, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0, marginTop: 2 }}>
          <Sparkles size={14} color="#fff" />
        </div>
      )}
      <div style={{
        maxWidth: '72%', padding: '12px 16px', borderRadius: isUser ? '16px 16px 4px 16px' : '16px 16px 16px 4px',
        background: isUser ? '#0a0a0a' : '#fff', color: isUser ? '#fff' : '#0a0a0a',
        border: isUser ? 'none' : '1px solid #e5e4de', fontSize: 13.5, lineHeight: 1.65,
        boxShadow: isUser ? '0 4px 12px rgba(0,0,0,0.15)' : '0 1px 3px rgba(0,0,0,0.04)',
      }}>
        {msg.content.split('\n').map((line: string, i: number) => {
          const isBold = line.startsWith('**') && line.endsWith('**');
          const isBullet = line.startsWith('• ') || line.startsWith('- ');
          if (isBold) return <p key={i} style={{ fontWeight: 700, marginTop: i > 0 ? 10 : 0 }}>{line.slice(2,-2)}</p>;
          if (isBullet) return <p key={i} style={{ paddingLeft: 12 }}>{line}</p>;
          return <p key={i} style={{ margin: line === '' ? '6px 0' : 0 }}>{line}</p>;
        })}
        <p style={{ fontSize: 11, marginTop: 8, opacity: 0.5 }}>
          {new Date(msg.created_at || msg.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
        </p>
      </div>
      {isUser && (
        <div style={{ width: 32, height: 32, background: '#f3f2ef', borderRadius: 10, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0, marginTop: 2 }}>
          <User size={14} style={{ color: '#9b9890' }} />
        </div>
      )}
    </div>
  );
};

export default function AssistantPage() {
  const [sessions, setSessions] = useState<any[]>([]);
  const [active, setActive] = useState<string|null>(null);
  const [messages, setMessages] = useState<any[]>([]);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const endRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => { chatApi.getSessions().then(r => setSessions(r.data)); }, []);
  useEffect(() => { endRef.current?.scrollIntoView({ behavior: 'smooth' }); }, [messages, sending]);

  const newSession = async (initialMsg?: string) => {
    const res = await chatApi.createSession();
    setSessions(p => [res.data, ...p]);
    setActive(res.data.id);
    setMessages([]);
    if (initialMsg) sendMsg(res.data.id, initialMsg);
  };

  const loadSession = async (id: string) => {
    setActive(id);
    const res = await chatApi.getMessages(id);
    setMessages(res.data);
  };

  const sendMsg = async (sessionId: string, content: string) => {
    if (!content.trim() || sending) return;
    setSending(true);
    setInput('');
    const tmp = { id: 'tmp', role: 'user', content, created_at: new Date().toISOString() };
    setMessages(p => [...p, tmp]);
    try {
      const res = await chatApi.sendMessage(sessionId, content);
      setMessages(p => [...p.filter(m => m.id !== 'tmp'), res.data.userMessage, res.data.assistantMessage]);
      chatApi.getSessions().then(r => setSessions(r.data));
    } catch { toast.error('Failed to send'); setMessages(p => p.filter(m => m.id !== 'tmp')); }
    finally { setSending(false); inputRef.current?.focus(); }
  };

  const handleSend = () => {
    if (!input.trim()) return;
    if (!active) newSession(input);
    else sendMsg(active, input);
  };

  return (
    <div style={{ display: 'flex', gap: 20, height: 'calc(100vh - 116px)', maxWidth: 1100 }}>
      {/* Sidebar */}
      <div style={{ width: 220, flexShrink: 0, display: 'flex', flexDirection: 'column', gap: 8 }}>
        <button onClick={() => newSession()} className="btn-primary" style={{ width: '100%', justifyContent: 'center' }}>
          <Plus size={14} />New Chat
        </button>
        <div style={{ flex: 1, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 2 }}>
          {sessions.map(s => (
            <button key={s.id} onClick={() => loadSession(s.id)}
              style={{
                width: '100%', textAlign: 'left', padding: '10px 12px', borderRadius: 9, border: 'none', cursor: 'pointer', transition: 'all 0.12s ease',
                background: active === s.id ? '#0a0a0a' : 'transparent', color: active === s.id ? '#fff' : '#9b9890', fontSize: 13,
              }}
              onMouseEnter={e => { if (active !== s.id) (e.currentTarget as HTMLElement).style.background='#f3f2ef'; }}
              onMouseLeave={e => { if (active !== s.id) (e.currentTarget as HTMLElement).style.background='transparent'; }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <MessageSquare size={13} />
                <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', flex: 1 }}>{s.title}</span>
              </div>
            </button>
          ))}
        </div>
      </div>

      {/* Chat */}
      <div className="card" style={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden', padding: 0 }}>
        {/* Header */}
        <div style={{ height: 60, display: 'flex', alignItems: 'center', gap: 12, padding: '0 22px', borderBottom: '1px solid #e5e4de', flexShrink: 0 }}>
          <div style={{ width: 34, height: 34, background: '#0a0a0a', borderRadius: 10, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <Sparkles size={15} color="#fff" />
          </div>
          <div>
            <p style={{ fontSize: 14, fontWeight: 700, color: '#0a0a0a', letterSpacing: '-0.01em' }}>Flovix AI Assistant</p>
            <p style={{ fontSize: 11.5, color: '#9b9890' }}>Powered by your audit data</p>
          </div>
          <div style={{ marginLeft: 'auto', width: 8, height: 8, background: '#16a34a', borderRadius: '50%', boxShadow: '0 0 0 3px #dcfce7' }} />
        </div>

        {/* Messages */}
        <div style={{ flex: 1, overflowY: 'auto', padding: 22 }}>
          {!active && (
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', height: '100%', textAlign: 'center' }}>
              <div style={{ width: 60, height: 60, background: '#f3f2ef', borderRadius: 18, display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: 20 }}>
                <Sparkles size={26} style={{ color: '#0a0a0a' }} />
              </div>
              <h3 style={{ fontSize: 18, fontWeight: 700, color: '#0a0a0a', marginBottom: 8, letterSpacing: '-0.02em' }}>Ask your store assistant</h3>
              <p style={{ fontSize: 13.5, color: '#9b9890', marginBottom: 28, maxWidth: 340 }}>Get answers backed by your actual audit data, competitor insights, and store metrics.</p>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, justifyContent: 'center', maxWidth: 480 }}>
                {QUICK.map(q => (
                  <button key={q.label} onClick={() => newSession(q.msg)}
                    style={{ padding: '9px 15px', background: '#fff', border: '1.5px solid #e5e4de', borderRadius: 99, fontSize: 13, color: '#0a0a0a', cursor: 'pointer', transition: 'all 0.12s ease', fontWeight: 500 }}
                    onMouseEnter={e => { (e.currentTarget as HTMLElement).style.borderColor='#0a0a0a'; (e.currentTarget as HTMLElement).style.background='#f3f2ef'; }}
                    onMouseLeave={e => { (e.currentTarget as HTMLElement).style.borderColor='#e5e4de'; (e.currentTarget as HTMLElement).style.background='#fff'; }}>
                    {q.label}
                  </button>
                ))}
              </div>
            </div>
          )}
          {messages.map(m => <Msg key={m.id} msg={m} />)}
          {sending && (
            <div style={{ display: 'flex', gap: 12, marginBottom: 16 }}>
              <div style={{ width: 32, height: 32, background: '#0a0a0a', borderRadius: 10, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                <Sparkles size={14} color="#fff" />
              </div>
              <div style={{ padding: '12px 18px', background: '#fff', border: '1px solid #e5e4de', borderRadius: '16px 16px 16px 4px', display: 'flex', gap: 5, alignItems: 'center' }}>
                {[0,1,2].map(i => (
                  <div key={i} style={{ width: 6, height: 6, background: '#9b9890', borderRadius: '50%', animation: `pulse-dot 1.2s ease ${i*200}ms infinite` }} />
                ))}
              </div>
            </div>
          )}
          <div ref={endRef} />
        </div>

        {/* Input */}
        <div style={{ padding: '14px 18px', borderTop: '1px solid #e5e4de', flexShrink: 0 }}>
          <div style={{ display: 'flex', gap: 10, alignItems: 'flex-end', background: '#f8f7f4', border: '1.5px solid #e5e4de', borderRadius: 14, padding: '10px 14px', transition: 'border-color 0.15s ease' }}
            onFocus={e => (e.currentTarget as HTMLElement).style.borderColor='#0a0a0a'}
            onBlur={e => (e.currentTarget as HTMLElement).style.borderColor='#e5e4de'}>
            <textarea
              ref={inputRef}
              value={input}
              onChange={e => setInput(e.target.value)}
              onKeyDown={e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); handleSend(); } }}
              placeholder="Ask about your store..."
              rows={1}
              style={{ flex: 1, border: 'none', background: 'transparent', resize: 'none', fontSize: 14, fontFamily: 'inherit', color: '#0a0a0a', outline: 'none', maxHeight: 120, lineHeight: 1.5 }}
            />
            <button onClick={handleSend} disabled={sending || !input.trim()}
              style={{ width: 34, height: 34, background: input.trim() ? '#0a0a0a' : '#e5e4de', borderRadius: 9, border: 'none', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: input.trim() ? 'pointer' : 'not-allowed', transition: 'all 0.15s ease', flexShrink: 0 }}>
              <Send size={14} color={input.trim() ? '#fff' : '#9b9890'} />
            </button>
          </div>
          <p style={{ fontSize: 11, color: '#c4c3bc', textAlign: 'center', marginTop: 8 }}>Press Enter to send · Shift+Enter for new line</p>
        </div>
      </div>
    </div>
  );
}
