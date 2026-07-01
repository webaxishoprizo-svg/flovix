'use client';
import { useEffect, useState } from 'react';
import { competitorsApi } from '@/lib/api';
import { Users, Plus, Trash2, ExternalLink, TrendingUp, TrendingDown, Target, X } from 'lucide-react';
import toast from 'react-hot-toast';

export default function CompetitorsPage() {
  const [competitors, setCompetitors] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [adding, setAdding] = useState(false);
  const [form, setForm] = useState({ name:'', url:'' });
  const [showForm, setShowForm] = useState(false);
  const [selected, setSelected] = useState<any>(null);

  const load = () => competitorsApi.getAll().then(r => setCompetitors(r.data)).finally(() => setLoading(false));
  useEffect(() => { load(); }, []);

  const add = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name || !form.url) return;
    setAdding(true);
    try {
      const res = await competitorsApi.add(form.name, form.url);
      toast.success('Competitor analysed!');
      setCompetitors(p => [res.data, ...p]);
      setSelected(res.data);
      setForm({ name:'', url:'' });
      setShowForm(false);
    } catch { toast.error('Failed to add competitor'); }
    finally { setAdding(false); }
  };

  const remove = async (id: string) => {
    await competitorsApi.remove(id);
    toast.success('Removed');
    setCompetitors(p => p.filter(c => c.id !== id));
    if (selected?.id === id) setSelected(null);
  };

  const getAnalysis = (c: any) => {
    try { return typeof c.analysisData === 'object' && c.analysisData ? c.analysisData : JSON.parse(c.analysis || '{}'); }
    catch { return {}; }
  };

  const scoreColor = (s: number) => s>=70?'#16a34a':s>=60?'#ca8a04':'#dc2626';

  return (
    <div style={{ maxWidth:1060 }}>
      <div className="animate-fade-up" style={{ display:'flex', alignItems:'flex-end', justifyContent:'space-between', marginBottom:28, gap:16 }}>
        <div>
          <h1 style={{ fontSize:24, fontWeight:800, color:'#0a0a0a', letterSpacing:'-0.03em', marginBottom:4 }}>Competitor Intelligence</h1>
          <p style={{ color:'#9b9890', fontSize:13.5 }}>Analyse competitors and find your strategic edge</p>
        </div>
        <button onClick={() => setShowForm(!showForm)} className="btn-primary">
          {showForm ? <><X size={14}/>Cancel</> : <><Plus size={14}/>Add Competitor</>}
        </button>
      </div>

      {showForm && (
        <div className="card animate-fade-up" style={{ padding:22, marginBottom:20 }}>
          <form onSubmit={add} style={{ display:'flex', gap:10 }}>
            <input value={form.name} onChange={e => setForm({...form, name:e.target.value})} placeholder="Brand name (e.g. Allbirds)" className="input" style={{ maxWidth:240 }} />
            <input value={form.url} onChange={e => setForm({...form, url:e.target.value})} placeholder="https://competitor.com" className="input" />
            <button type="submit" disabled={adding} className="btn-primary" style={{ whiteSpace:'nowrap' }}>
              {adding ? 'Analysing...' : 'Analyse'}
            </button>
          </form>
        </div>
      )}

      <div style={{ display:'grid', gridTemplateColumns:'260px 1fr', gap:20 }}>
        {/* List */}
        <div style={{ display:'flex', flexDirection:'column', gap:8 }}>
          {loading ? <div style={{ padding:32, textAlign:'center', color:'#9b9890', fontSize:13 }}>Loading...</div>
          : competitors.length === 0 ? (
            <div className="card" style={{ padding:40, textAlign:'center' }}>
              <Users size={32} style={{ color:'#e5e4de', margin:'0 auto 12px' }} />
              <p style={{ color:'#9b9890', fontSize:13, marginBottom:16 }}>No competitors added yet</p>
              <button onClick={() => setShowForm(true)} style={{ padding:'7px 16px', background:'#0a0a0a', color:'#fff', border:'none', borderRadius:8, fontSize:12.5, fontWeight:600, cursor:'pointer' }}>Add First</button>
            </div>
          ) : competitors.map(c => (
            <div key={c.id}
              onClick={() => setSelected(c)}
              style={{ padding:14, background:'#fff', border: selected?.id===c.id ? '1.5px solid #0a0a0a' : '1.5px solid #e5e4de', borderRadius:12, cursor:'pointer', transition:'all 0.12s ease', boxShadow: selected?.id===c.id ? '0 0 0 3px rgba(10,10,10,0.06)' : 'none' }}>
              <div style={{ display:'flex', alignItems:'center', justifyContent:'space-between' }}>
                <div style={{ flex:1, minWidth:0 }}>
                  <p style={{ fontSize:13.5, fontWeight:700, color:'#0a0a0a', marginBottom:3 }}>{c.name}</p>
                  <p style={{ fontSize:11.5, color:'#9b9890', overflow:'hidden', textOverflow:'ellipsis', whiteSpace:'nowrap' }}>{c.url.replace('https://','')}</p>
                </div>
                <div style={{ display:'flex', alignItems:'center', gap:8, flexShrink:0 }}>
                  <span style={{ fontSize:18, fontWeight:800, color:scoreColor(c.score), letterSpacing:'-0.03em' }}>{c.score}</span>
                  <button onClick={e => { e.stopPropagation(); remove(c.id); }}
                    style={{ width:28, height:28, display:'flex', alignItems:'center', justifyContent:'center', background:'none', border:'none', cursor:'pointer', color:'#9b9890', borderRadius:7, transition:'all 0.12s ease' }}
                    onMouseEnter={e => { (e.currentTarget as HTMLElement).style.background='#fee2e2'; (e.currentTarget as HTMLElement).style.color='#dc2626'; }}
                    onMouseLeave={e => { (e.currentTarget as HTMLElement).style.background='none'; (e.currentTarget as HTMLElement).style.color='#9b9890'; }}>
                    <Trash2 size={13}/>
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Analysis */}
        {selected ? (() => {
          const a = getAnalysis(selected);
          return (
            <div className="card animate-fade-in" style={{ padding:0, overflow:'hidden' }}>
              <div style={{ padding:'20px 24px', borderBottom:'1px solid #f0efe9', display:'flex', alignItems:'center', justifyContent:'space-between' }}>
                <div>
                  <h2 style={{ fontSize:16, fontWeight:700, color:'#0a0a0a', letterSpacing:'-0.02em', marginBottom:3 }}>{selected.name}</h2>
                  <a href={selected.url} target="_blank" rel="noreferrer"
                    style={{ display:'flex', alignItems:'center', gap:4, fontSize:12, color:'#9b9890', textDecoration:'none' }}>
                    {selected.url} <ExternalLink size={11}/>
                  </a>
                </div>
                <div style={{ fontSize:32, fontWeight:800, color:scoreColor(selected.score), letterSpacing:'-0.04em' }}>{selected.score}</div>
              </div>

              <div style={{ padding:24, display:'flex', flexDirection:'column', gap:20 }}>
                {/* Quick stats */}
                <div style={{ display:'grid', gridTemplateColumns:'repeat(3,1fr)', gap:10 }}>
                  {[
                    { label:'Position', value: a.pricingPosition || 'Unknown' },
                    { label:'Page Speed', value: `${a.pageSpeed || 0}/100` },
                    { label:'Products', value: a.productCount || '—' },
                  ].map(({ label, value }) => (
                    <div key={label} style={{ background:'#f8f7f4', borderRadius:10, padding:'14px 0', textAlign:'center' }}>
                      <div style={{ fontSize:18, fontWeight:800, color:'#0a0a0a', letterSpacing:'-0.02em' }}>{value}</div>
                      <div style={{ fontSize:11.5, color:'#9b9890', marginTop:4 }}>{label}</div>
                    </div>
                  ))}
                </div>

                {/* Signals */}
                <div style={{ display:'flex', gap:8 }}>
                  {[
                    { label:'Reviews', val: a.hasReviews },
                    { label:'Mobile Ready', val: a.mobileOptimized },
                    { label:'Trust Badges', val: a.trustBadges },
                  ].map(({ label, val }) => (
                    <span key={label} style={{ fontSize:12, fontWeight:600, padding:'4px 12px', borderRadius:99, background: val?'#dcfce7':'#fee2e2', color: val?'#166534':'#991b1b' }}>
                      {val ? '✓' : '✗'} {label}
                    </span>
                  ))}
                </div>

                {a.heroMessage && (
                  <div style={{ padding:'14px 18px', background:'#f8f7f4', borderRadius:10, borderLeft:'3px solid #e5e4de' }}>
                    <p style={{ fontSize:11.5, color:'#9b9890', marginBottom:4, fontWeight:600 }}>HERO MESSAGE</p>
                    <p style={{ fontSize:13.5, color:'#0a0a0a', fontStyle:'italic' }}>"{a.heroMessage}"</p>
                  </div>
                )}

                {/* SWOT */}
                <div style={{ display:'grid', gridTemplateColumns:'repeat(3,1fr)', gap:12 }}>
                  {[
                    { label:'Their Strengths', items: a.strengths, icon:TrendingUp, color:'#16a34a', bg:'#f0fdf4' },
                    { label:'Their Weaknesses', items: a.weaknesses, icon:TrendingDown, color:'#dc2626', bg:'#fef2f2' },
                    { label:'Your Opportunities', items: a.opportunities, icon:Target, color:'#2563eb', bg:'#eff6ff' },
                  ].map(({ label, items, icon:Icon, color, bg }) => (
                    <div key={label} style={{ background:bg, borderRadius:12, padding:16 }}>
                      <div style={{ display:'flex', alignItems:'center', gap:6, marginBottom:12 }}>
                        <Icon size={13} style={{ color }}/>
                        <p style={{ fontSize:11, fontWeight:700, color:'#9b9890', textTransform:'uppercase', letterSpacing:'0.06em' }}>{label}</p>
                      </div>
                      <div style={{ display:'flex', flexDirection:'column', gap:6 }}>
                        {(items||[]).map((item: string, i: number) => (
                          <p key={i} style={{ fontSize:12.5, color:'#0a0a0a', lineHeight:1.4 }}>{item}</p>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          );
        })() : (
          <div className="card" style={{ display:'flex', alignItems:'center', justifyContent:'center', flexDirection:'column', gap:12 }}>
            <Users size={40} style={{ color:'#e5e4de' }}/>
            <p style={{ color:'#9b9890', fontSize:13.5 }}>Select a competitor to view analysis</p>
          </div>
        )}
      </div>
    </div>
  );
}
