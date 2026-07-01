'use client';
import { useEffect, useState } from 'react';
import { auditsApi, issuesApi } from '@/lib/api';
import { useParams, useRouter } from 'next/navigation';
import { ArrowLeft, AlertTriangle, Code2, ChevronDown, ChevronUp, Sparkles } from 'lucide-react';
import toast from 'react-hot-toast';

const SEV_STYLE: Record<string, React.CSSProperties> = {
  high:   { background:'#fee2e2', color:'#991b1b', border:'1px solid #fca5a5' },
  medium: { background:'#fef3c7', color:'#92400e', border:'1px solid #fcd34d' },
  low:    { background:'#dbeafe', color:'#1e40af', border:'1px solid #93c5fd' },
};

const ScoreBar = ({ label, score, color }: { label: string; score: number; color: string }) => (
  <div>
    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 5, fontSize: 12 }}>
      <span style={{ color: '#9b9890', fontWeight: 500 }}>{label}</span>
      <span style={{ fontWeight: 700, color: score>=75?'#16a34a':score>=60?'#ca8a04':'#dc2626' }}>{score}</span>
    </div>
    <div style={{ height: 5, background: '#f0efe9', borderRadius: 99, overflow: 'hidden' }}>
      <div style={{ height: '100%', width: `${score}%`, background: color, borderRadius: 99, transition: 'width 0.8s cubic-bezier(0.16,1,0.3,1)' }} />
    </div>
  </div>
);

export default function AuditDetailPage() {
  const { id } = useParams() as { id: string };
  const router = useRouter();
  const [audit, setAudit] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [expanded, setExpanded] = useState<string|null>(null);
  const [codeOut, setCodeOut] = useState<Record<string,any>>({});
  const [genning, setGenning] = useState<string|null>(null);

  useEffect(() => { auditsApi.getOne(id).then(r => setAudit(r.data)).finally(() => setLoading(false)); }, [id]);

  const genCode = async (issue: any) => {
    setGenning(issue.id);
    try {
      const res = await issuesApi.generateCode(issue.id);
      setCodeOut(p => ({ ...p, [issue.id]: res.data }));
    } catch { toast.error('Failed to generate code'); }
    finally { setGenning(null); }
  };

  if (loading) return <div style={{ display:'flex', alignItems:'center', justifyContent:'center', height:200, gap:10, color:'#9b9890' }}>
    <div style={{ width:18, height:18, border:'2px solid #0a0a0a', borderTopColor:'transparent', borderRadius:'50%' }} className="animate-spin" />Loading audit...
  </div>;

  if (!audit) return <div style={{ textAlign:'center', padding:80, color:'#9b9890' }}>Audit not found</div>;

  const sc = audit.score; const color = sc>=75?'#16a34a':sc>=60?'#ca8a04':'#dc2626';
  const r = 52; const circ = 2*Math.PI*r;
  const issues: any[] = audit.issues || [];

  return (
    <div style={{ maxWidth: 960 }}>
      {/* Back */}
      <button onClick={() => router.back()}
        style={{ display:'flex', alignItems:'center', gap:7, background:'none', border:'none', cursor:'pointer', color:'#9b9890', fontSize:13.5, fontWeight:500, marginBottom:20, padding:'6px 0', transition:'color 0.15s ease' }}
        onMouseEnter={e => (e.currentTarget.style.color='#0a0a0a')} onMouseLeave={e => (e.currentTarget.style.color='#9b9890')}>
        <ArrowLeft size={16} />Back to Audits
      </button>

      <div className="animate-fade-up">
        <h1 style={{ fontSize:24, fontWeight:800, color:'#0a0a0a', letterSpacing:'-0.03em', marginBottom:4 }}>Audit Report</h1>
        <p style={{ color:'#9b9890', fontSize:13.5, marginBottom:24 }}>
          {new Date(audit.created_at||audit.createdAt).toLocaleDateString('en-US', { weekday:'long', month:'long', day:'numeric', year:'numeric' })}
        </p>
      </div>

      {/* Overview */}
      <div style={{ display:'grid', gridTemplateColumns:'240px 1fr', gap:20, marginBottom:20 }}>
        <div className="card animate-fade-up" style={{ padding:24, display:'flex', flexDirection:'column', alignItems:'center', gap:16 }}>
          {/* Ring */}
          <div style={{ position:'relative', width:120, height:120, display:'flex', alignItems:'center', justifyContent:'center' }}>
            <svg width={120} height={120} style={{ transform:'rotate(-90deg)', position:'absolute' }}>
              <circle cx={60} cy={60} r={r} fill="none" stroke="#f0efe9" strokeWidth={8} />
              <circle cx={60} cy={60} r={r} fill="none" stroke={color} strokeWidth={8}
                strokeDasharray={circ} strokeDashoffset={circ - (sc/100)*circ} strokeLinecap="round"
                style={{ transition:'stroke-dashoffset 1.2s cubic-bezier(0.16,1,0.3,1)' }} />
            </svg>
            <div style={{ textAlign:'center' }}>
              <div style={{ fontSize:30, fontWeight:800, color:'#0a0a0a', letterSpacing:'-0.04em', lineHeight:1 }}>{sc}</div>
              <div style={{ fontSize:11, color:'#9b9890' }}>/100</div>
            </div>
          </div>
          <p style={{ fontSize:13, color:'#9b9890', textAlign:'center', lineHeight:1.5 }}>{audit.summary}</p>
          <div style={{ display:'flex', gap:12, width:'100%' }}>
            {[
              { l:'High', v: issues.filter(i=>i.severity==='high').length, c:'#dc2626', bg:'#fee2e2' },
              { l:'Med', v: issues.filter(i=>i.severity==='medium').length, c:'#ca8a04', bg:'#fef3c7' },
              { l:'Low', v: issues.filter(i=>i.severity==='low').length, c:'#2563eb', bg:'#dbeafe' },
            ].map(s => (
              <div key={s.l} style={{ flex:1, background:s.bg, borderRadius:10, padding:'10px 0', textAlign:'center' }}>
                <div style={{ fontSize:20, fontWeight:800, color:s.c, letterSpacing:'-0.03em' }}>{s.v}</div>
                <div style={{ fontSize:11, color:'#9b9890', marginTop:2 }}>{s.l}</div>
              </div>
            ))}
          </div>
        </div>

        <div className="card animate-fade-up" style={{ padding:24 }}>
          <p style={{ fontSize:12, fontWeight:700, color:'#9b9890', textTransform:'uppercase', letterSpacing:'0.06em', marginBottom:20 }}>Category Breakdown</p>
          <div style={{ display:'flex', flexDirection:'column', gap:14 }}>
            {[
              { label:'SEO', score: audit.seo_score||audit.seoScore||0, color:'#2563eb' },
              { label:'UX Quality', score: audit.ux_score||audit.uxScore||0, color:'#7c3aed' },
              { label:'Page Speed', score: audit.speed_score||audit.speedScore||0, color:'#ca8a04' },
              { label:'Conversion', score: audit.conv_score||audit.convScore||0, color:'#059669' },
              { label:'Accessibility', score: audit.a11y_score||audit.a11yScore||0, color:'#dc2626' },
              { label:'Trust Signals', score: audit.trust_score||audit.trustScore||0, color:'#0369a1' },
            ].map(s => <ScoreBar key={s.label} {...s} />)}
          </div>
        </div>
      </div>

      {/* Issues */}
      <div className="card animate-fade-up" style={{ overflow:'hidden', padding:0 }}>
        <div style={{ padding:'18px 22px', borderBottom:'1px solid #f0efe9' }}>
          <p style={{ fontSize:14, fontWeight:700, color:'#0a0a0a', letterSpacing:'-0.01em' }}>Issues Found ({issues.length})</p>
        </div>
        <div>
          {issues.map((issue, i) => (
            <div key={issue.id} style={{ borderBottom: i < issues.length-1 ? '1px solid #f8f7f4' : 'none' }}>
              <div style={{ padding:'16px 22px', display:'flex', alignItems:'flex-start', gap:12 }}>
                <div style={{ width:4, alignSelf:'stretch', borderRadius:4, background: issue.severity==='high'?'#dc2626':issue.severity==='medium'?'#ca8a04':'#2563eb', flexShrink:0 }} />
                <div style={{ flex:1, minWidth:0 }}>
                  <div style={{ display:'flex', alignItems:'center', gap:8, marginBottom:4, flexWrap:'wrap' }}>
                    <span style={{ fontSize:13.5, fontWeight:600, color:'#0a0a0a' }}>{issue.title}</span>
                    <span style={{ fontSize:11, fontWeight:700, padding:'2px 8px', borderRadius:99, ...SEV_STYLE[issue.severity] }}>{issue.severity}</span>
                    <span style={{ fontSize:11, padding:'2px 8px', borderRadius:99, background:'#f3f2ef', color:'#555', textTransform:'capitalize' }}>{issue.category}</span>
                  </div>
                  <p style={{ fontSize:12.5, color:'#9b9890', lineHeight:1.5 }}>{issue.description}</p>
                </div>
                <button onClick={() => setExpanded(expanded===issue.id ? null : issue.id)}
                  style={{ width:30, height:30, display:'flex', alignItems:'center', justifyContent:'center', background:'#f3f2ef', border:'none', borderRadius:8, cursor:'pointer', color:'#9b9890', flexShrink:0 }}>
                  {expanded===issue.id ? <ChevronUp size={14}/> : <ChevronDown size={14}/>}
                </button>
              </div>

              {expanded===issue.id && (
                <div style={{ padding:'0 22px 20px 40px', background:'#fafaf8' }}>
                  {(issue.fix_suggestion||issue.fixSuggestion) && (
                    <div style={{ marginBottom:16 }}>
                      <p style={{ fontSize:11, fontWeight:700, color:'#9b9890', textTransform:'uppercase', letterSpacing:'0.07em', marginBottom:6 }}>Recommended Fix</p>
                      <p style={{ fontSize:13.5, color:'#0a0a0a', lineHeight:1.65 }}>{issue.fix_suggestion||issue.fixSuggestion}</p>
                    </div>
                  )}
                  {codeOut[issue.id] ? (
                    <div>
                      <div style={{ display:'flex', justifyContent:'space-between', marginBottom:8 }}>
                        <p style={{ fontSize:11, fontWeight:700, color:'#9b9890', textTransform:'uppercase', letterSpacing:'0.07em' }}>Code Solution</p>
                        <button onClick={() => { navigator.clipboard.writeText(codeOut[issue.id].code); toast.success('Copied!'); }}
                          style={{ padding:'4px 12px', background:'#0a0a0a', color:'#fff', border:'none', borderRadius:7, fontSize:12, fontWeight:600, cursor:'pointer' }}>Copy</button>
                      </div>
                      <div className="code-panel">{codeOut[issue.id].code}</div>
                    </div>
                  ) : (
                    <button onClick={() => genCode(issue)} disabled={genning===issue.id}
                      style={{ display:'flex', alignItems:'center', gap:7, padding:'9px 18px', background:'#0a0a0a', color:'#fff', border:'none', borderRadius:9, fontSize:13, fontWeight:600, cursor:'pointer', opacity: genning===issue.id?0.6:1 }}>
                      {genning===issue.id
                        ? <><div style={{ width:13, height:13, border:'2px solid #fff', borderTopColor:'transparent', borderRadius:'50%' }} className="animate-spin" />Generating...</>
                        : <><Sparkles size={13}/>Generate Fix Code</>}
                    </button>
                  )}
                </div>
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
