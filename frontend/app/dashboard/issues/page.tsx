'use client';
import { useEffect, useState } from 'react';
import { issuesApi } from '@/lib/api';
import { AlertTriangle, CheckCircle, Code2, ChevronDown, ChevronUp, Sparkles } from 'lucide-react';
import toast from 'react-hot-toast';

const CATS = ['all','seo','ux','speed','conversion','accessibility','trust'];
const SEVS = ['all','high','medium','low'];
const STATS_S = ['all','open','in_progress','fixed','ignored'];

const SEV_STYLE: Record<string,React.CSSProperties> = {
  high:   { background:'#fee2e2', color:'#991b1b', border:'1px solid #fca5a5' },
  medium: { background:'#fef3c7', color:'#92400e', border:'1px solid #fcd34d' },
  low:    { background:'#dbeafe', color:'#1e3a8a', border:'1px solid #93c5fd' },
};

const CAT_COLOR: Record<string,string> = {
  seo:'#2563eb', ux:'#7c3aed', speed:'#ca8a04', conversion:'#059669', accessibility:'#dc2626', trust:'#0369a1'
};

export default function IssuesPage() {
  const [issues, setIssues] = useState<any[]>([]);
  const [stats, setStats] = useState<any>({});
  const [loading, setLoading] = useState(true);
  const [cat, setCat] = useState('all');
  const [sev, setSev] = useState('all');
  const [status, setStatus] = useState('open');
  const [expanded, setExpanded] = useState<string|null>(null);
  const [codeOut, setCodeOut] = useState<Record<string,any>>({});
  const [genning, setGenning] = useState<string|null>(null);
  const [updatingId, setUpdatingId] = useState<string|null>(null);

  const load = async () => {
    setLoading(true);
    const params: any = {};
    if (cat !== 'all') params.category = cat;
    if (sev !== 'all') params.severity = sev;
    if (status !== 'all') params.status = status;
    const [ir, sr] = await Promise.all([issuesApi.getAll(params), issuesApi.getStats()]);
    setIssues(ir.data);
    setStats(sr.data);
    setLoading(false);
  };

  useEffect(() => { load(); }, [cat, sev, status]);

  const updateStatus = async (id: string, newStatus: string) => {
    setUpdatingId(id);
    await issuesApi.updateStatus(id, newStatus);
    toast.success(`Marked as ${newStatus}`);
    await load();
    setUpdatingId(null);
  };

  const genCode = async (issue: any) => {
    setGenning(issue.id);
    try {
      const res = await issuesApi.generateCode(issue.id);
      setCodeOut(p => ({ ...p, [issue.id]: res.data }));
      setExpanded(issue.id);
    } catch { toast.error('Failed to generate code'); }
    finally { setGenning(null); }
  };

  const FilterPill = ({ val, active, onClick }: any) => (
    <button onClick={onClick}
      style={{ padding: '5px 13px', borderRadius: 99, border: active ? '1.5px solid #0a0a0a' : '1.5px solid #e5e4de', background: active ? '#0a0a0a' : '#fff', color: active ? '#fff' : '#9b9890', fontSize: 12.5, fontWeight: 500, cursor: 'pointer', transition: 'all 0.12s ease', textTransform: 'capitalize' }}>
      {val.replace('_',' ')}
    </button>
  );

  return (
    <div style={{ maxWidth: 960 }}>
      {/* Header */}
      <div className="animate-fade-up" style={{ marginBottom: 24 }}>
        <h1 style={{ fontSize: 24, fontWeight: 800, color: '#0a0a0a', letterSpacing: '-0.03em', marginBottom: 4 }}>Issues</h1>
        <p style={{ color: '#9b9890', fontSize: 13.5 }}>Track and resolve store optimisation issues</p>
      </div>

      {/* Stats */}
      <div className="stagger" style={{ display: 'grid', gridTemplateColumns: 'repeat(4,1fr)', gap: 12, marginBottom: 24 }}>
        {[
          { label:'Open', val: stats.open||0, color:'#0a0a0a', bg:'#f3f2ef' },
          { label:'High Priority', val: stats.high||0, color:'#dc2626', bg:'#fee2e2' },
          { label:'Medium', val: stats.medium||0, color:'#ca8a04', bg:'#fef3c7' },
          { label:'Fixed', val: stats.fixed||0, color:'#16a34a', bg:'#dcfce7' },
        ].map(s => (
          <div key={s.label} className="card animate-fade-up" style={{ padding: '16px 20px' }}>
            <p style={{ fontSize: 11, fontWeight: 700, color:'#9b9890', textTransform:'uppercase', letterSpacing:'0.06em', marginBottom:6 }}>{s.label}</p>
            <p style={{ fontSize: 28, fontWeight: 800, color: s.color, letterSpacing: '-0.04em' }}>{s.val}</p>
          </div>
        ))}
      </div>

      {/* Filters */}
      <div className="card animate-fade-up" style={{ padding: '16px 20px', marginBottom: 20 }}>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 16, alignItems: 'center' }}>
          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
            {CATS.map(c => <FilterPill key={c} val={c} active={cat===c} onClick={() => setCat(c)} />)}
          </div>
          <div style={{ width: 1, height: 24, background: '#e5e4de' }} />
          <div style={{ display: 'flex', gap: 6 }}>
            {SEVS.map(s => <FilterPill key={s} val={s} active={sev===s} onClick={() => setSev(s)} />)}
          </div>
          <div style={{ width: 1, height: 24, background: '#e5e4de' }} />
          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
            {STATS_S.map(s => <FilterPill key={s} val={s} active={status===s} onClick={() => setStatus(s)} />)}
          </div>
        </div>
      </div>

      {/* Issue list */}
      {loading ? (
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: 120, gap: 10, color: '#9b9890' }}>
          <div style={{ width: 18, height: 18, border: '2px solid #0a0a0a', borderTopColor:'transparent', borderRadius:'50%' }} className="animate-spin" />
          Loading issues...
        </div>
      ) : issues.length === 0 ? (
        <div className="card" style={{ padding: 56, textAlign: 'center' }}>
          <CheckCircle size={40} style={{ color: '#16a34a', margin: '0 auto 16px' }} />
          <h3 style={{ fontSize: 16, fontWeight: 700, color: '#0a0a0a', marginBottom: 6 }}>No issues found</h3>
          <p style={{ color: '#9b9890', fontSize: 13.5 }}>Adjust your filters or run a new audit.</p>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          {issues.map(issue => (
            <div key={issue.id} className="card" style={{ overflow: 'hidden', padding: 0 }}>
              <div style={{ padding: '16px 20px', display: 'flex', alignItems: 'flex-start', gap: 14 }}>
                {/* Severity indicator */}
                <div style={{ width: 4, alignSelf: 'stretch', borderRadius: 4, background: issue.severity==='high'?'#dc2626':issue.severity==='medium'?'#ca8a04':'#2563eb', flexShrink: 0 }} />

                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 5, flexWrap: 'wrap' }}>
                    <span style={{ fontSize: 14, fontWeight: 600, color: '#0a0a0a', letterSpacing: '-0.01em' }}>{issue.title}</span>
                    <span style={{ fontSize: 11, fontWeight: 700, padding: '2px 8px', borderRadius: 99, textTransform: 'capitalize', ...SEV_STYLE[issue.severity] }}>{issue.severity}</span>
                    <span style={{ fontSize: 11, fontWeight: 600, padding: '2px 8px', borderRadius: 99, background: '#f3f2ef', color: '#555', textTransform: 'capitalize' }}>{issue.category}</span>
                  </div>
                  <p style={{ fontSize: 12.5, color: '#9b9890', lineHeight: 1.5, overflow: 'hidden', display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical' as any }}>{issue.description}</p>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexShrink: 0 }}>
                  {issue.status === 'open' && (
                    <>
                      <button onClick={() => updateStatus(issue.id, 'fixed')} disabled={updatingId === issue.id}
                        style={{ display: 'flex', alignItems: 'center', gap: 5, padding: '6px 12px', background: '#dcfce7', color: '#166534', border: '1px solid #bbf7d0', borderRadius: 8, fontSize: 12.5, fontWeight: 600, cursor: 'pointer', transition: 'all 0.12s ease' }}>
                        <CheckCircle size={12} />Fix
                      </button>
                      <button onClick={() => updateStatus(issue.id, 'ignored')} disabled={updatingId === issue.id}
                        style={{ padding: '6px 10px', background: '#f3f2ef', color: '#9b9890', border: '1px solid #e5e4de', borderRadius: 8, fontSize: 12.5, fontWeight: 600, cursor: 'pointer', transition: 'all 0.12s ease' }}>
                        Ignore
                      </button>
                    </>
                  )}
                  {issue.status !== 'open' && (
                    <span style={{ fontSize: 11.5, padding: '4px 10px', borderRadius: 99, background: issue.status==='fixed'?'#dcfce7':'#f3f2ef', color: issue.status==='fixed'?'#166534':'#9b9890', fontWeight: 600, textTransform: 'capitalize' }}>
                      {issue.status.replace('_',' ')}
                    </span>
                  )}
                  <button onClick={() => setExpanded(expanded === issue.id ? null : issue.id)}
                    style={{ width: 32, height: 32, display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#f3f2ef', border: 'none', borderRadius: 8, cursor: 'pointer', color: '#9b9890', transition: 'all 0.12s ease' }}>
                    {expanded === issue.id ? <ChevronUp size={15} /> : <ChevronDown size={15} />}
                  </button>
                </div>
              </div>

              {expanded === issue.id && (
                <div style={{ borderTop: '1px solid #f0efe9', padding: '18px 20px 20px 40px', background: '#fafaf8' }}>
                  <div style={{ marginBottom: 16 }}>
                    <p style={{ fontSize: 11, fontWeight: 700, color: '#9b9890', textTransform: 'uppercase', letterSpacing: '0.07em', marginBottom: 6 }}>Recommended Fix</p>
                    <p style={{ fontSize: 13.5, color: '#0a0a0a', lineHeight: 1.65 }}>{issue.fix_suggestion || issue.fixSuggestion}</p>
                  </div>

                  {codeOut[issue.id] ? (
                    <div>
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 }}>
                        <p style={{ fontSize: 11, fontWeight: 700, color: '#9b9890', textTransform: 'uppercase', letterSpacing: '0.07em' }}>
                          Code Solution · <span style={{ color: CAT_COLOR[issue.category] || '#0a0a0a', textTransform: 'lowercase' }}>{codeOut[issue.id].language}</span>
                        </p>
                        <button onClick={() => { navigator.clipboard.writeText(codeOut[issue.id].code); toast.success('Copied!'); }}
                          style={{ padding: '5px 14px', background: '#0a0a0a', color: '#fff', border: 'none', borderRadius: 7, fontSize: 12, fontWeight: 600, cursor: 'pointer' }}>
                          Copy Code
                        </button>
                      </div>
                      <div className="code-panel">{codeOut[issue.id].code}</div>
                      {codeOut[issue.id].notes && (
                        <p style={{ fontSize: 12, color: '#9b9890', marginTop: 10 }}>💡 {codeOut[issue.id].notes}</p>
                      )}
                    </div>
                  ) : (
                    <button onClick={() => genCode(issue)} disabled={genning === issue.id}
                      style={{ display: 'flex', alignItems: 'center', gap: 7, padding: '9px 18px', background: '#0a0a0a', color: '#fff', border: 'none', borderRadius: 9, fontSize: 13, fontWeight: 600, cursor: genning ? 'not-allowed' : 'pointer', opacity: genning === issue.id ? 0.6 : 1, transition: 'all 0.15s ease' }}>
                      {genning === issue.id
                        ? <><div style={{ width: 14, height: 14, border: '2px solid #fff', borderTopColor:'transparent', borderRadius:'50%' }} className="animate-spin" />Generating with AI...</>
                        : <><Sparkles size={14} />Generate Fix Code</>}
                    </button>
                  )}
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
