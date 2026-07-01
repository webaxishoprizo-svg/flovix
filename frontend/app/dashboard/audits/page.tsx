'use client';
import { useEffect, useState } from 'react';
import { auditsApi } from '@/lib/api';
import { Zap, CheckCircle, Clock, AlertTriangle, ChevronRight, BarChart3 } from 'lucide-react';
import Link from 'next/link';
import toast from 'react-hot-toast';

const STATUS_STYLE: Record<string, React.CSSProperties> = {
  completed: { background: '#dcfce7', color: '#166534', border: '1px solid #bbf7d0' },
  running:   { background: '#dbeafe', color: '#1e40af', border: '1px solid #93c5fd' },
  pending:   { background: '#fef3c7', color: '#92400e', border: '1px solid #fcd34d' },
  failed:    { background: '#fee2e2', color: '#991b1b', border: '1px solid #fca5a5' },
};

export default function AuditsPage() {
  const [audits, setAudits] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [running, setRunning] = useState(false);

  const load = () => auditsApi.getAll().then(r => setAudits(r.data)).finally(() => setLoading(false));
  useEffect(() => { load(); }, []);

  // Poll for running audits
  useEffect(() => {
    if (!running) return;
    const iv = setInterval(() => {
      auditsApi.getAll().then(r => {
        setAudits(r.data);
        const anyRunning = r.data.some((a: any) => a.status === 'running' || a.status === 'pending');
        if (!anyRunning) { setRunning(false); clearInterval(iv); toast.success('Audit complete!'); }
      });
    }, 3000);
    return () => clearInterval(iv);
  }, [running]);

  const runAudit = async () => {
    setRunning(true);
    try {
      await auditsApi.run();
      toast.success('Audit started!');
      setTimeout(load, 1000);
    } catch (err: any) {
      if (err.response?.data?.upgradeRequired) toast.error('Upgrade plan to run more audits');
      else toast.error('Failed to start audit');
      setRunning(false);
    }
  };

  const scoreColor = (s: number) => s >= 75 ? '#16a34a' : s >= 60 ? '#ca8a04' : '#dc2626';

  return (
    <div style={{ maxWidth: 900 }}>
      <div className="animate-fade-up" style={{ display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between', marginBottom: 28, gap: 16 }}>
        <div>
          <h1 style={{ fontSize: 24, fontWeight: 800, color: '#0a0a0a', letterSpacing: '-0.03em', marginBottom: 4 }}>Audits</h1>
          <p style={{ color: '#9b9890', fontSize: 13.5 }}>AI-powered full store health scans</p>
        </div>
        <button onClick={runAudit} disabled={running} className="btn-primary">
          {running ? <><div style={{ width: 14, height: 14, border: '2px solid #fff', borderTopColor: 'transparent', borderRadius: '50%' }} className="animate-spin" />Running...</> : <><Zap size={15} />Run New Audit</>}
        </button>
      </div>

      {loading ? (
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: 120, gap: 10, color: '#9b9890' }}>
          <div style={{ width: 18, height: 18, border: '2px solid #0a0a0a', borderTopColor: 'transparent', borderRadius: '50%' }} className="animate-spin" />Loading...
        </div>
      ) : audits.length === 0 ? (
        <div className="card" style={{ padding: 64, textAlign: 'center' }}>
          <div style={{ width: 56, height: 56, background: '#f3f2ef', borderRadius: 16, display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 20px' }}>
            <Zap size={26} style={{ color: '#9b9890' }} />
          </div>
          <h3 style={{ fontSize: 17, fontWeight: 700, color: '#0a0a0a', marginBottom: 8, letterSpacing: '-0.02em' }}>No audits yet</h3>
          <p style={{ color: '#9b9890', fontSize: 13.5, marginBottom: 24 }}>Run your first audit to get actionable insights</p>
          <button onClick={runAudit} className="btn-primary" style={{ margin: '0 auto' }}>
            <Zap size={15} />Run First Audit
          </button>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          {audits.map((audit, i) => (
            <div key={audit.id} className="card animate-fade-up" style={{ padding: 20, animationDelay: `${i * 40}ms` }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
                {/* Score */}
                <div style={{ width: 60, height: 60, borderRadius: 14, background: '#f3f2ef', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                  <span style={{ fontSize: 22, fontWeight: 800, color: scoreColor(audit.score), letterSpacing: '-0.03em', lineHeight: 1 }}>{audit.score || '—'}</span>
                  {audit.score > 0 && <span style={{ fontSize: 10, color: '#9b9890' }}>/ 100</span>}
                </div>

                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 5 }}>
                    <span style={{ fontSize: 11.5, fontWeight: 700, padding: '3px 9px', borderRadius: 99, textTransform: 'capitalize', ...STATUS_STYLE[audit.status] }}>
                      {audit.status === 'running' && '● '}{audit.status}
                    </span>
                    <span style={{ fontSize: 12, color: '#9b9890' }}>
                      {new Date(audit.created_at || audit.createdAt).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric', hour: '2-digit', minute: '2-digit' })}
                    </span>
                  </div>
                  <p style={{ fontSize: 13, color: '#555', lineHeight: 1.4, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                    {audit.summary || 'Analysing your store...'}
                  </p>
                </div>

                {/* Category mini scores */}
                {audit.status === 'completed' && (
                  <div style={{ display: 'flex', gap: 12, flexShrink: 0 }}>
                    {[
                      { l: 'SEO', v: audit.seo_score || audit.seoScore },
                      { l: 'UX', v: audit.ux_score || audit.uxScore },
                      { l: 'Speed', v: audit.speed_score || audit.speedScore },
                      { l: 'Conv', v: audit.conv_score || audit.convScore },
                    ].map(({ l, v }) => (
                      <div key={l} style={{ textAlign: 'center' }}>
                        <div style={{ fontSize: 14, fontWeight: 700, color: scoreColor(v), letterSpacing: '-0.02em' }}>{v}</div>
                        <div style={{ fontSize: 10, color: '#9b9890' }}>{l}</div>
                      </div>
                    ))}
                  </div>
                )}

                {audit.status === 'completed' && (
                  <Link href={`/dashboard/audits/${audit.id}`}
                    style={{ display: 'flex', alignItems: 'center', gap: 4, padding: '7px 14px', background: '#f3f2ef', borderRadius: 9, textDecoration: 'none', fontSize: 13, fontWeight: 600, color: '#0a0a0a', flexShrink: 0, transition: 'all 0.12s ease' }}
                    onMouseEnter={e => (e.currentTarget.style.background = '#e5e4de')}
                    onMouseLeave={e => (e.currentTarget.style.background = '#f3f2ef')}>
                    View <ChevronRight size={14} />
                  </Link>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
