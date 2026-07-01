'use client';
import { useEffect, useState, useCallback } from 'react';
import { dashboardApi, auditsApi } from '@/lib/api';
import { useAuthStore } from '@/store/auth';
import { AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer } from 'recharts';
import { Zap, TrendingUp, TrendingDown, AlertTriangle, CheckCircle, BarChart3, ArrowRight, RefreshCw, Clock } from 'lucide-react';
import Link from 'next/link';
import toast from 'react-hot-toast';

const ScoreRing = ({ score, size = 140 }: { score: number; size?: number }) => {
  const r = size / 2 - 10;
  const circ = 2 * Math.PI * r;
  const offset = circ - (score / 100) * circ;
  const color = score >= 75 ? '#16a34a' : score >= 60 ? '#ca8a04' : '#dc2626';
  return (
    <div style={{ position: 'relative', width: size, height: size, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
      <svg width={size} height={size} style={{ transform: 'rotate(-90deg)', position: 'absolute' }}>
        <circle cx={size/2} cy={size/2} r={r} fill="none" stroke="#f0efe9" strokeWidth={9} />
        <circle cx={size/2} cy={size/2} r={r} fill="none" stroke={color} strokeWidth={9}
          strokeDasharray={circ} strokeDashoffset={offset} strokeLinecap="round"
          style={{ transition: 'stroke-dashoffset 1.2s cubic-bezier(0.16,1,0.3,1)' }} />
      </svg>
      <div style={{ textAlign: 'center' }}>
        <div style={{ fontSize: size === 140 ? 34 : 24, fontWeight: 800, color: '#0a0a0a', letterSpacing: '-0.04em', lineHeight: 1 }}>{score}</div>
        <div style={{ fontSize: 11, color: '#9b9890', marginTop: 2 }}>/ 100</div>
      </div>
    </div>
  );
};

const StatCard = ({ label, value, suffix='', trend, icon: Icon, color='#0a0a0a', bg='#f3f2ef', delay=0 }: any) => (
  <div className="card animate-fade-up" style={{ padding: 22, animationDelay: `${delay}ms` }}>
    <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between' }}>
      <div>
        <p style={{ fontSize: 12, fontWeight: 600, color: '#9b9890', marginBottom: 8, textTransform: 'uppercase', letterSpacing: '0.05em' }}>{label}</p>
        <p style={{ fontSize: 32, fontWeight: 800, color, letterSpacing: '-0.04em', lineHeight: 1 }}>{value}<span style={{ fontSize: 14, fontWeight: 500, color: '#9b9890' }}>{suffix}</span></p>
        {trend !== undefined && trend !== 0 && (
          <div style={{ display: 'flex', alignItems: 'center', gap: 4, marginTop: 6, fontSize: 12, color: trend > 0 ? '#16a34a' : '#dc2626' }}>
            {trend > 0 ? <TrendingUp size={12} /> : <TrendingDown size={12} />}
            {Math.abs(trend)} pts vs last audit
          </div>
        )}
      </div>
      <div style={{ width: 38, height: 38, background: bg, borderRadius: 10, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
        <Icon size={17} style={{ color }} />
      </div>
    </div>
  </div>
);

const CategoryBar = ({ label, score, color }: { label: string; score: number; color: string }) => (
  <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
    <span style={{ fontSize: 12, color: '#9b9890', width: 90, flexShrink: 0 }}>{label}</span>
    <div style={{ flex: 1, height: 5, background: '#f0efe9', borderRadius: 99, overflow: 'hidden' }}>
      <div style={{ height: '100%', width: `${score}%`, background: color, borderRadius: 99, transition: 'width 0.8s cubic-bezier(0.16,1,0.3,1)' }} />
    </div>
    <span style={{ fontSize: 12, fontWeight: 700, color: '#0a0a0a', width: 26, textAlign: 'right' }}>{score}</span>
  </div>
);

const CustomTooltip = ({ active, payload, label }: any) => {
  if (!active || !payload?.length) return null;
  return (
    <div style={{ background: '#0a0a0a', border: 'none', borderRadius: 10, padding: '10px 14px', boxShadow: '0 8px 24px rgba(0,0,0,0.2)' }}>
      <p style={{ color: '#999', fontSize: 11, marginBottom: 4 }}>{label}</p>
      <p style={{ color: '#fff', fontSize: 18, fontWeight: 700 }}>{payload[0].value}<span style={{ fontSize: 12, fontWeight: 400, color: '#666', marginLeft: 2 }}>/100</span></p>
    </div>
  );
};

export default function DashboardPage() {
  const { merchant } = useAuthStore();
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [running, setRunning] = useState(false);

  const load = useCallback(() => {
    dashboardApi.getSummary().then(r => setData(r.data)).catch(() => {}).finally(() => setLoading(false));
  }, []);

  useEffect(() => { load(); }, [load]);

  // Poll if audit is running
  useEffect(() => {
    if (!running) return;
    const iv = setInterval(() => {
      dashboardApi.getSummary().then(r => {
        setData(r.data);
        if ((r.data.overview?.totalAudits || 0) > (data?.overview?.totalAudits || 0) || r.data.latestAudit?.status === 'completed') {
          setRunning(false);
          clearInterval(iv);
        }
      }).catch(() => {});
    }, 4000);
    return () => clearInterval(iv);
  }, [running]);

  const runAudit = async () => {
    setRunning(true);
    try {
      await auditsApi.run();
      toast.success('Audit started! Results in ~30 seconds.');
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Failed to start audit');
      setRunning(false);
    }
  };

  if (loading) return (
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: 300, gap: 12, color: '#9b9890' }}>
      <div style={{ width: 20, height: 20, border: '2px solid #0a0a0a', borderTopColor: 'transparent', borderRadius: '50%' }} className="animate-spin" />
      Loading dashboard...
    </div>
  );

  const ov = data?.overview || {};
  const latest = data?.latestAudit;
  const scoreHistory = data?.scoreHistory || [];
  const topIssues = data?.topIssues || [];
  const issuesByCategory = data?.issuesByCategory || {};
  const storeName = merchant?.name || merchant?.shop_domain || merchant?.shopDomain || 'Your Store';

  return (
    <div style={{ maxWidth: 1100 }}>
      {/* Header */}
      <div className="animate-fade-up" style={{ display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between', marginBottom: 28, flexWrap: 'wrap', gap: 16 }}>
        <div>
          <p style={{ fontSize: 12, color: '#9b9890', marginBottom: 4, fontWeight: 500 }}>
            {new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })}
          </p>
          <h1 style={{ fontSize: 26, fontWeight: 800, color: '#0a0a0a', letterSpacing: '-0.03em', lineHeight: 1.1 }}>
            {storeName}
          </h1>
          <p style={{ fontSize: 13, color: '#9b9890', marginTop: 4 }}>
            {latest ? `Last audit: ${new Date(latest.created_at || latest.createdAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}` : 'No audits yet — run your first below'}
          </p>
        </div>
        <button onClick={runAudit} disabled={running}
          style={{ display: 'flex', alignItems: 'center', gap: 8, background: '#0a0a0a', color: '#fff', padding: '11px 22px', borderRadius: 11, border: 'none', cursor: running ? 'not-allowed' : 'pointer', fontSize: 14, fontWeight: 600, opacity: running ? 0.7 : 1, letterSpacing: '-0.01em', boxShadow: '0 4px 12px rgba(0,0,0,0.15)', transition: 'all 0.15s ease' }}>
          {running ? (
            <><div style={{ width: 15, height: 15, border: '2px solid #fff', borderTopColor: 'transparent', borderRadius: '50%' }} className="animate-spin" />Running audit...</>
          ) : (
            <><Zap size={15} />Run AI Audit</>
          )}
        </button>
      </div>

      {/* Stat cards */}
      <div className="stagger" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 14, marginBottom: 24 }}>
        <StatCard label="Store Score" value={ov.storeScore || 0} suffix="/100" trend={ov.scoreTrend} icon={BarChart3}
          color={ov.storeScore >= 75 ? '#16a34a' : ov.storeScore >= 60 ? '#ca8a04' : '#dc2626'}
          bg={ov.storeScore >= 75 ? '#dcfce7' : ov.storeScore >= 60 ? '#fef3c7' : '#fee2e2'} delay={0} />
        <StatCard label="Open Issues" value={ov.openIssues || 0} icon={AlertTriangle}
          color={(ov.openIssues || 0) > 5 ? '#dc2626' : '#0a0a0a'} bg={(ov.openIssues || 0) > 5 ? '#fee2e2' : '#f3f2ef'} delay={60} />
        <StatCard label="Issues Fixed" value={ov.fixedIssues || 0} icon={CheckCircle}
          color="#16a34a" bg="#dcfce7" delay={120} />
        <StatCard label="Audits Run" value={ov.totalAudits || 0} icon={RefreshCw} delay={180} />
      </div>

      {/* Main grid */}
      <div style={{ display: 'grid', gridTemplateColumns: '280px 1fr', gap: 20, marginBottom: 20 }}>
        {/* Score ring card */}
        <div className="card animate-fade-up" style={{ padding: 24, animationDelay: '200ms' }}>
          <p style={{ fontSize: 12, fontWeight: 700, color: '#9b9890', textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: 20 }}>Store Health</p>
          <div style={{ display: 'flex', justifyContent: 'center', marginBottom: 24 }}>
            <ScoreRing score={ov.storeScore || 0} />
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {latest && [
              { label: 'SEO', score: latest.seo_score || latest.seoScore || 0, color: '#2563eb' },
              { label: 'UX', score: latest.ux_score || latest.uxScore || 0, color: '#7c3aed' },
              { label: 'Speed', score: latest.speed_score || latest.speedScore || 0, color: '#ca8a04' },
              { label: 'Conversion', score: latest.conv_score || latest.convScore || 0, color: '#059669' },
              { label: 'Accessibility', score: latest.a11y_score || latest.a11yScore || 0, color: '#dc2626' },
              { label: 'Trust', score: latest.trust_score || latest.trustScore || 0, color: '#0369a1' },
            ].map(c => <CategoryBar key={c.label} {...c} />)}
            {!latest && (
              <div style={{ textAlign: 'center', padding: '24px 0', color: '#9b9890', fontSize: 13 }}>
                Run an audit to see scores
              </div>
            )}
          </div>
        </div>

        {/* Score trend */}
        <div className="card animate-fade-up" style={{ padding: 24, animationDelay: '240ms' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 24 }}>
            <p style={{ fontSize: 12, fontWeight: 700, color: '#9b9890', textTransform: 'uppercase', letterSpacing: '0.06em' }}>Score History</p>
            {scoreHistory.length > 0 && (
              <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12, color: ov.scoreTrend > 0 ? '#16a34a' : ov.scoreTrend < 0 ? '#dc2626' : '#9b9890' }}>
                {ov.scoreTrend > 0 ? <TrendingUp size={13} /> : ov.scoreTrend < 0 ? <TrendingDown size={13} /> : null}
                {ov.scoreTrend !== 0 ? `${ov.scoreTrend > 0 ? '+' : ''}${ov.scoreTrend} pts` : 'No change'}
              </div>
            )}
          </div>
          {scoreHistory.length > 1 ? (
            <ResponsiveContainer width="100%" height={200}>
              <AreaChart data={scoreHistory} margin={{ top: 5, right: 5, bottom: 0, left: -20 }}>
                <defs>
                  <linearGradient id="grad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#0a0a0a" stopOpacity={0.08} />
                    <stop offset="100%" stopColor="#0a0a0a" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <XAxis dataKey="date" tick={{ fontSize: 11, fill: '#9b9890' }} axisLine={false} tickLine={false} />
                <YAxis domain={[0, 100]} tick={{ fontSize: 11, fill: '#9b9890' }} axisLine={false} tickLine={false} />
                <Tooltip content={<CustomTooltip />} />
                <Area type="monotone" dataKey="score" stroke="#0a0a0a" strokeWidth={2.5}
                  fill="url(#grad)" dot={{ fill: '#0a0a0a', r: 4, strokeWidth: 0 }} activeDot={{ r: 6, fill: '#0a0a0a', strokeWidth: 0 }} />
              </AreaChart>
            </ResponsiveContainer>
          ) : (
            <div style={{ height: 200, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 10 }}>
              <BarChart3 size={36} style={{ color: '#e5e4de' }} />
              <p style={{ color: '#9b9890', fontSize: 13 }}>Run multiple audits to see your score trend</p>
              <button onClick={runAudit} disabled={running} className="btn-primary" style={{ padding: '8px 18px', fontSize: 12.5 }}>
                <Zap size={13} />Run First Audit
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Bottom grid */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20 }}>
        {/* Top issues */}
        <div className="card animate-fade-up" style={{ padding: 24, animationDelay: '280ms' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 18 }}>
            <p style={{ fontSize: 12, fontWeight: 700, color: '#9b9890', textTransform: 'uppercase', letterSpacing: '0.06em' }}>High Priority Issues</p>
            <Link href="/dashboard/issues" style={{ fontSize: 12, color: '#9b9890', textDecoration: 'none', display: 'flex', alignItems: 'center', gap: 3 }}
              onMouseEnter={e => (e.currentTarget.style.color='#0a0a0a')} onMouseLeave={e => (e.currentTarget.style.color='#9b9890')}>
              View all <ArrowRight size={11} />
            </Link>
          </div>
          {topIssues.length > 0 ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {topIssues.map((issue: any) => (
                <div key={issue.id || issue._id} style={{ display: 'flex', alignItems: 'flex-start', gap: 10, padding: '11px 13px', background: '#fef2f2', borderRadius: 10 }}>
                  <AlertTriangle size={14} style={{ color: '#dc2626', marginTop: 1, flexShrink: 0 }} />
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <p style={{ fontSize: 13, fontWeight: 600, color: '#0a0a0a', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{issue.title}</p>
                    <p style={{ fontSize: 11.5, color: '#9b9890', marginTop: 2, textTransform: 'capitalize' }}>{issue.category}</p>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div style={{ textAlign: 'center', padding: '28px 0', color: '#9b9890', fontSize: 13 }}>
              {latest ? '🎉 No high-priority issues!' : 'Run an audit to find issues'}
            </div>
          )}
        </div>

        {/* Issues by category */}
        <div className="card animate-fade-up" style={{ padding: 24, animationDelay: '320ms' }}>
          <p style={{ fontSize: 12, fontWeight: 700, color: '#9b9890', textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: 18 }}>Issues by Category</p>
          {Object.keys(issuesByCategory).length > 0 ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {Object.entries(issuesByCategory).map(([cat, count]: any) => {
                const total = Object.values(issuesByCategory).reduce((a: any, b: any) => a + b, 0) as number;
                const pct = Math.round((count / total) * 100);
                return (
                  <div key={cat}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 5 }}>
                      <span style={{ fontSize: 13, color: '#0a0a0a', textTransform: 'capitalize', fontWeight: 500 }}>{cat}</span>
                      <span style={{ fontSize: 13, fontWeight: 700, color: '#0a0a0a' }}>{count}</span>
                    </div>
                    <div style={{ height: 4, background: '#f0efe9', borderRadius: 99 }}>
                      <div style={{ height: '100%', width: `${pct}%`, background: '#0a0a0a', borderRadius: 99, transition: 'width 0.8s ease' }} />
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div style={{ textAlign: 'center', padding: '28px 0', color: '#9b9890', fontSize: 13 }}>No open issues</div>
          )}
          <Link href="/dashboard/issues" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6, marginTop: 20, padding: '10px 0', background: '#f3f2ef', borderRadius: 10, fontSize: 13, fontWeight: 600, color: '#0a0a0a', textDecoration: 'none', transition: 'background 0.15s ease' }}
            onMouseEnter={e => (e.currentTarget.style.background='#e5e4de')} onMouseLeave={e => (e.currentTarget.style.background='#f3f2ef')}>
            Manage All Issues <ArrowRight size={13} />
          </Link>
        </div>
      </div>
    </div>
  );
}
