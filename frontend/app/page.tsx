'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuthStore } from '@/store/auth';
import toast from 'react-hot-toast';
import { ArrowRight, Zap, BarChart3, Code2, Shield, TrendingUp, CheckCircle, Sparkles, Play, Search, MessageSquare } from 'lucide-react';

const FEATURES = [
  { icon: Search, label: 'AI Store Audit', desc: 'Deep scan across 6 categories — SEO, UX, speed, conversion, accessibility, and trust — with a ranked action plan.', color: '#2563eb', bg: '#eff6ff' },
  { icon: MessageSquare, label: 'Smart Assistant', desc: 'Ask anything. Get answers grounded in your actual audit data, not generic advice.', color: '#7c3aed', bg: '#f5f3ff' },
  { icon: Code2, label: 'Coding Agent', desc: 'Every issue comes with production-ready Liquid, CSS, and JavaScript. Copy, deploy, done.', color: '#0369a1', bg: '#f0f9ff' },
  { icon: TrendingUp, label: 'Competitor Intel', desc: 'See how rivals position, price, and convert — and find exactly where you can win.', color: '#059669', bg: '#ecfdf5' },
  { icon: BarChart3, label: 'Score Tracking', desc: 'Watch your store health improve over time with audit history and trend charts.', color: '#d97706', bg: '#fffbeb' },
  { icon: Shield, label: 'Issue Management', desc: 'Track every problem from open to fixed. Measure real progress with your team.', color: '#dc2626', bg: '#fef2f2' },
];

const PLANS = [
  { id:'free', name:'Free', price:0, desc:'For exploring Flovix', features:['1 audit/month','Basic assistant','5 issues tracked','Community support'] },
  { id:'growth', name:'Growth', price:29, desc:'For growing stores', features:['30 audits/month','Full AI assistant','Unlimited issues','Weekly reports','Coding agent'], popular:true },
  { id:'pro', name:'Pro', price:79, desc:'For serious merchants', features:['Unlimited audits','Advanced assistant','Competitor intel','Monthly reports','Priority support'] },
  { id:'agency', name:'Agency', price:199, desc:'For teams & agencies', features:['Multi-store','Team accounts','White-label reports','API access','Dedicated manager'] },
];

const METRICS = [
  { value: '2,400+', label: 'Shopify stores' },
  { value: '18%', label: 'Avg conversion lift' },
  { value: '94%', label: 'Satisfaction rate' },
  { value: '4 min', label: 'Avg first insight' },
];

export default function Home() {
  const [shop, setShop] = useState('');
  const [loading, setLoading] = useState(false);
  const { demoLogin } = useAuthStore();
  const router = useRouter();

  const handleConnect = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try { await demoLogin(shop || undefined); router.push('/dashboard'); }
    catch { toast.error('Connection failed. Try again.'); }
    finally { setLoading(false); }
  };

  const tryDemo = async () => {
    setLoading(true);
    try { await demoLogin('demo-store.myshopify.com'); router.push('/dashboard'); }
    catch { toast.error('Failed to load demo'); }
    finally { setLoading(false); }
  };

  return (
    <div className="min-h-screen" style={{ background: '#f8f7f4' }}>
      {/* Nav */}
      <nav style={{ background: 'rgba(248,247,244,0.85)', backdropFilter: 'blur(16px)', borderBottom: '1px solid #e5e4de' }}
        className="sticky top-0 z-50">
        <div className="max-w-6xl mx-auto px-6 h-15 flex items-center justify-between" style={{ height: 60 }}>
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl flex items-center justify-center" style={{ background: '#0a0a0a' }}>
              <Zap size={15} className="text-white" />
            </div>
            <span className="font-bold text-lg tracking-tight" style={{ color: '#0a0a0a', letterSpacing: '-0.02em' }}>Flovix</span>
          </div>
          <div className="hidden md:flex items-center gap-8">
            {['Features','Pricing'].map(l => (
              <a key={l} href={`#${l.toLowerCase()}`} className="text-sm font-medium transition-colors" style={{ color: '#9b9890' }}
                onMouseEnter={e => (e.target as HTMLElement).style.color = '#0a0a0a'}
                onMouseLeave={e => (e.target as HTMLElement).style.color = '#9b9890'}>
                {l}
              </a>
            ))}
          </div>
          <button onClick={tryDemo} disabled={loading} className="btn-primary" style={{ padding: '8px 18px', fontSize: 13 }}>
            {loading ? <><span className="inline-block w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin"/>Loading</> : <>View Demo<ArrowRight size={13}/></>}
          </button>
        </div>
      </nav>

      {/* Hero */}
      <section className="max-w-6xl mx-auto px-6 pt-24 pb-20 text-center">
        <div className="animate-fade-up" style={{ animationDelay: '0ms' }}>
          <div className="inline-flex items-center gap-2 rounded-full px-4 py-2 mb-10 text-sm font-medium"
            style={{ background: '#fff', border: '1px solid #e5e4de', color: '#9b9890', boxShadow: '0 1px 3px rgba(0,0,0,0.04)' }}>
            <Sparkles size={13} style={{ color: '#ca8a04' }} />
            Trusted by 2,400+ Shopify merchants
          </div>
          <h1 className="font-bold leading-none mb-6" style={{ fontSize: 'clamp(44px,7vw,80px)', letterSpacing: '-0.04em', color: '#0a0a0a', lineHeight: 1.0 }}>
            The AI growth<br />
            <span style={{ color: '#9b9890', fontWeight: 300, fontStyle: 'italic' }}>engine for Shopify</span>
          </h1>
          <p className="mx-auto mb-12 leading-relaxed" style={{ fontSize: 18, color: '#9b9890', maxWidth: 520, fontWeight: 400 }}>
            Flovix audits your store, finds revenue leaks, and delivers exact fixes with code — in minutes, not months.
          </p>
        </div>

        {/* CTA */}
        <div className="animate-fade-up" style={{ animationDelay: '100ms' }}>
          <form onSubmit={handleConnect} className="flex gap-3 mx-auto mb-5" style={{ maxWidth: 480 }}>
            <input value={shop} onChange={e => setShop(e.target.value)} placeholder="your-store.myshopify.com"
              className="input flex-1" style={{ height: 48, fontSize: 14 }} />
            <button type="submit" disabled={loading} className="btn-primary" style={{ height: 48, whiteSpace: 'nowrap', padding: '0 24px' }}>
              {loading ? <span className="inline-block w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"/> : <>Connect <ArrowRight size={15}/></>}
            </button>
          </form>
          <button onClick={tryDemo} disabled={loading} className="flex items-center gap-2 mx-auto text-sm transition-colors"
            style={{ color: '#9b9890', background: 'none', border: 'none', cursor: 'pointer' }}
            onMouseEnter={e => (e.currentTarget.style.color='#0a0a0a')}
            onMouseLeave={e => (e.currentTarget.style.color='#9b9890')}>
            <div className="w-7 h-7 rounded-full flex items-center justify-center" style={{ background: '#0a0a0a' }}>
              <Play size={10} className="text-white" style={{ marginLeft: 1 }} />
            </div>
            Try with a demo store — no account needed
          </button>
        </div>

        {/* Score preview strip */}
        <div className="animate-fade-up mt-16" style={{ animationDelay: '200ms' }}>
          <div className="flex items-center justify-center gap-3 flex-wrap">
            {[
              { label:'SEO', score:68, color:'#2563eb' }, { label:'Speed', score:52, color:'#ca8a04' },
              { label:'UX', score:74, color:'#7c3aed' }, { label:'Conversion', score:61, color:'#059669' },
              { label:'A11y', score:58, color:'#dc2626' }, { label:'Trust', score:71, color:'#0369a1' },
            ].map(({ label, score, color }) => (
              <div key={label} className="card" style={{ padding: '16px 20px', minWidth: 90, textAlign: 'center' }}>
                <div className="font-bold" style={{ fontSize: 26, color, letterSpacing: '-0.03em' }}>{score}</div>
                <div className="text-xs font-medium mt-0.5" style={{ color: '#9b9890' }}>{label}</div>
              </div>
            ))}
          </div>
          <p className="mt-4 text-xs" style={{ color: '#9b9890' }}>Example audit scores — before Flovix optimisation</p>
        </div>
      </section>

      {/* Metrics */}
      <section style={{ borderTop: '1px solid #e5e4de', borderBottom: '1px solid #e5e4de', background: '#fff' }}>
        <div className="max-w-6xl mx-auto px-6 py-12 grid grid-cols-2 md:grid-cols-4 gap-8">
          {METRICS.map(({ value, label }) => (
            <div key={label} className="text-center">
              <div className="font-bold" style={{ fontSize: 36, letterSpacing: '-0.04em', color: '#0a0a0a' }}>{value}</div>
              <div className="text-sm mt-1" style={{ color: '#9b9890' }}>{label}</div>
            </div>
          ))}
        </div>
      </section>

      {/* Features */}
      <section id="features" className="max-w-6xl mx-auto px-6 py-24">
        <div className="mb-16 text-center">
          <p className="text-xs font-semibold uppercase tracking-widest mb-4" style={{ color: '#9b9890', letterSpacing: '0.1em' }}>Platform</p>
          <h2 className="font-bold" style={{ fontSize: 'clamp(28px,4vw,42px)', letterSpacing: '-0.03em', color: '#0a0a0a' }}>
            Everything your store needs
          </h2>
        </div>
        <div className="grid md:grid-cols-3 gap-5">
          {FEATURES.map(({ icon: Icon, label, desc, color, bg }) => (
            <div key={label} className="card" style={{ padding: 28 }}>
              <div className="w-10 h-10 rounded-xl flex items-center justify-center mb-5" style={{ background: bg }}>
                <Icon size={19} style={{ color }} />
              </div>
              <h3 className="font-semibold mb-2" style={{ fontSize: 15, color: '#0a0a0a', letterSpacing: '-0.01em' }}>{label}</h3>
              <p className="leading-relaxed" style={{ fontSize: 13.5, color: '#9b9890' }}>{desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Pricing */}
      <section id="pricing" style={{ background: '#fff', borderTop: '1px solid #e5e4de', borderBottom: '1px solid #e5e4de' }}>
        <div className="max-w-6xl mx-auto px-6 py-24">
          <div className="mb-16 text-center">
            <p className="text-xs font-semibold uppercase tracking-widest mb-4" style={{ color: '#9b9890', letterSpacing: '0.1em' }}>Pricing</p>
            <h2 className="font-bold" style={{ fontSize: 'clamp(28px,4vw,42px)', letterSpacing: '-0.03em', color: '#0a0a0a' }}>Simple, transparent pricing</h2>
            <p className="mt-3" style={{ color: '#9b9890', fontSize: 15 }}>Start free. Upgrade when you're ready.</p>
          </div>
          <div className="grid md:grid-cols-4 gap-5">
            {PLANS.map(plan => (
              <div key={plan.id} className="rounded-2xl overflow-hidden"
                style={{ border: plan.popular ? '1.5px solid #0a0a0a' : '1.5px solid #e5e4de', background: plan.popular ? '#0a0a0a' : '#fff' }}>
                {plan.popular && (
                  <div className="text-center py-2" style={{ background: '#fff', borderBottom: '1px solid #1c1c1c' }}>
                    <span className="text-xs font-bold uppercase tracking-widest" style={{ color: '#0a0a0a' }}>Most Popular</span>
                  </div>
                )}
                <div style={{ padding: 24 }}>
                  <h3 className="font-bold mb-1" style={{ fontSize: 17, color: plan.popular ? '#fff' : '#0a0a0a', letterSpacing: '-0.02em' }}>{plan.name}</h3>
                  <p className="text-xs mb-5" style={{ color: plan.popular ? '#666' : '#9b9890' }}>{plan.desc}</p>
                  <div className="flex items-end gap-1 mb-6">
                    <span className="font-bold" style={{ fontSize: 36, letterSpacing: '-0.04em', color: plan.popular ? '#fff' : '#0a0a0a' }}>${plan.price}</span>
                    <span className="mb-1.5 text-sm" style={{ color: plan.popular ? '#555' : '#9b9890' }}>/mo</span>
                  </div>
                  <ul className="space-y-2.5 mb-8">
                    {plan.features.map(f => (
                      <li key={f} className="flex items-start gap-2.5" style={{ fontSize: 13 }}>
                        <CheckCircle size={13} style={{ color: plan.popular ? '#4ade80' : '#16a34a', marginTop: 2, flexShrink: 0 }} />
                        <span style={{ color: plan.popular ? '#ccc' : '#555' }}>{f}</span>
                      </li>
                    ))}
                  </ul>
                  <button onClick={tryDemo}
                    className="w-full rounded-xl py-2.5 text-sm font-semibold transition-all"
                    style={{ background: plan.popular ? '#fff' : '#0a0a0a', color: plan.popular ? '#0a0a0a' : '#fff', border: 'none', cursor: 'pointer' }}>
                    {plan.price === 0 ? 'Start Free' : `Get ${plan.name}`}
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="max-w-6xl mx-auto px-6 py-10 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="w-6 h-6 rounded-lg flex items-center justify-center" style={{ background: '#0a0a0a' }}>
            <Zap size={11} className="text-white" />
          </div>
          <span className="font-bold text-sm" style={{ letterSpacing: '-0.02em' }}>Flovix</span>
        </div>
        <p className="text-xs" style={{ color: '#9b9890' }}>© 2024 Flovix. AI growth studio for Shopify merchants.</p>
      </footer>
    </div>
  );
}
