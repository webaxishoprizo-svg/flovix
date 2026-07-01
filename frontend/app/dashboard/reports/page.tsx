'use client';
import { useEffect, useState } from 'react';
import { reportsApi } from '@/lib/api';
import { FileText, Download, Plus, TrendingUp, TrendingDown, AlertTriangle, CheckCircle, BarChart3 } from 'lucide-react';
import toast from 'react-hot-toast';

export default function ReportsPage() {
  const [reports, setReports] = useState<any[]>([]);
  const [selected, setSelected] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);

  const load = () => reportsApi.getAll().then(r => setReports(r.data)).finally(() => setLoading(false));
  useEffect(() => { load(); }, []);

  const generate = async (type: string) => {
    setGenerating(true);
    try {
      const res = await reportsApi.generate(type);
      toast.success('Report generated!');
      load();
      setSelected(res.data);
    } catch { toast.error('Failed to generate report'); }
    finally { setGenerating(false); }
  };

  const view = async (id: string) => {
    const res = await reportsApi.getOne(id);
    setSelected(res.data);
  };

  const exportReport = (report: any) => {
    const data = report.data || report.payload;
    const content = JSON.stringify(data, null, 2);
    const blob = new Blob([content], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a'); a.href = url;
    a.download = `${report.title || 'report'}.json`; a.click();
  };

  return (
    <div style={{ maxWidth: 1060 }}>
      <div className="animate-fade-up" style={{ display:'flex', alignItems:'flex-end', justifyContent:'space-between', marginBottom:28, gap:16 }}>
        <div>
          <h1 style={{ fontSize:24, fontWeight:800, color:'#0a0a0a', letterSpacing:'-0.03em', marginBottom:4 }}>Reports</h1>
          <p style={{ color:'#9b9890', fontSize:13.5 }}>Store health summaries and trend analysis</p>
        </div>
        <div style={{ display:'flex', gap:8 }}>
          <button onClick={() => generate('weekly')} disabled={generating} className="btn-primary">
            {generating ? <div style={{ width:14, height:14, border:'2px solid #fff', borderTopColor:'transparent', borderRadius:'50%' }} className="animate-spin" /> : <Plus size={14}/>}
            Weekly Report
          </button>
          <button onClick={() => generate('monthly')} disabled={generating}
            style={{ display:'flex', alignItems:'center', gap:7, padding:'10px 18px', background:'#fff', color:'#0a0a0a', border:'1.5px solid #e5e4de', borderRadius:10, fontSize:13.5, fontWeight:600, cursor:'pointer', transition:'all 0.15s ease' }}>
            Monthly
          </button>
        </div>
      </div>

      <div style={{ display:'grid', gridTemplateColumns:'260px 1fr', gap:20 }}>
        {/* List */}
        <div style={{ display:'flex', flexDirection:'column', gap:8 }}>
          {loading ? (
            <div style={{ padding:32, textAlign:'center', color:'#9b9890', fontSize:13 }}>Loading...</div>
          ) : reports.length === 0 ? (
            <div className="card" style={{ padding:40, textAlign:'center' }}>
              <FileText size={32} style={{ color:'#e5e4de', margin:'0 auto 12px' }} />
              <p style={{ color:'#9b9890', fontSize:13 }}>No reports yet.</p>
              <button onClick={() => generate('weekly')} style={{ marginTop:14, padding:'8px 16px', background:'#0a0a0a', color:'#fff', border:'none', borderRadius:8, fontSize:12.5, fontWeight:600, cursor:'pointer' }}>Generate First</button>
            </div>
          ) : reports.map(r => (
            <button key={r.id} onClick={() => view(r.id)}
              style={{ textAlign:'left', padding:16, background:'#fff', border: selected?.id===r.id ? '1.5px solid #0a0a0a' : '1.5px solid #e5e4de', borderRadius:12, cursor:'pointer', transition:'all 0.12s ease', boxShadow: selected?.id===r.id ? '0 0 0 3px rgba(10,10,10,0.06)' : 'none' }}>
              <div style={{ display:'flex', alignItems:'flex-start', gap:10 }}>
                <div style={{ width:34, height:34, background: r.type==='monthly'?'#dbeafe':'#f3f2ef', borderRadius:9, display:'flex', alignItems:'center', justifyContent:'center', flexShrink:0 }}>
                  <FileText size={15} style={{ color: r.type==='monthly'?'#2563eb':'#9b9890' }} />
                </div>
                <div style={{ flex:1, minWidth:0 }}>
                  <p style={{ fontSize:13, fontWeight:600, color:'#0a0a0a', overflow:'hidden', textOverflow:'ellipsis', whiteSpace:'nowrap', marginBottom:3 }}>{r.title}</p>
                  <p style={{ fontSize:11.5, color:'#9b9890', textTransform:'capitalize' }}>
                    {r.type} · {new Date(r.generated_at||r.generatedAt).toLocaleDateString('en-US', { month:'short', day:'numeric', year:'numeric' })}
                  </p>
                </div>
              </div>
            </button>
          ))}
        </div>

        {/* Detail */}
        {selected?.data ? (
          <div className="card animate-fade-in" style={{ padding:0, overflow:'hidden' }}>
            <div style={{ padding:'20px 24px', borderBottom:'1px solid #f0efe9', display:'flex', alignItems:'center', justifyContent:'space-between' }}>
              <div>
                <h2 style={{ fontSize:15, fontWeight:700, color:'#0a0a0a', letterSpacing:'-0.01em', marginBottom:3 }}>{selected.title}</h2>
                <p style={{ fontSize:12, color:'#9b9890' }}>Generated {new Date(selected.generated_at||selected.generatedAt).toLocaleDateString('en-US', { month:'long', day:'numeric', year:'numeric' })}</p>
              </div>
              <button onClick={() => exportReport(selected)}
                style={{ display:'flex', alignItems:'center', gap:6, padding:'7px 14px', background:'#f3f2ef', border:'1px solid #e5e4de', borderRadius:9, fontSize:12.5, fontWeight:600, color:'#0a0a0a', cursor:'pointer' }}>
                <Download size={13}/>Export
              </button>
            </div>

            <div style={{ padding:24, display:'flex', flexDirection:'column', gap:24 }}>
              {/* Metrics */}
              <div style={{ display:'grid', gridTemplateColumns:'repeat(3,1fr)', gap:12 }}>
                {[
                  { label:'Store Score', value:`${selected.data.summary?.storeScore}/100`, icon:BarChart3, color:'#2563eb', bg:'#dbeafe' },
                  { label:'Open Issues', value: selected.data.summary?.openIssues, icon:AlertTriangle, color:'#dc2626', bg:'#fee2e2' },
                  { label:'Fixed Issues', value: selected.data.summary?.fixedIssues, icon:CheckCircle, color:'#16a34a', bg:'#dcfce7' },
                ].map(({ label, value, icon:Icon, color, bg }) => (
                  <div key={label} style={{ background:bg, borderRadius:12, padding:'16px 14px', textAlign:'center' }}>
                    <Icon size={18} style={{ color, margin:'0 auto 8px' }} />
                    <div style={{ fontSize:24, fontWeight:800, color:'#0a0a0a', letterSpacing:'-0.03em' }}>{value}</div>
                    <div style={{ fontSize:11.5, color:'#9b9890', marginTop:3 }}>{label}</div>
                  </div>
                ))}
              </div>

              {/* Score trend */}
              {selected.data.summary?.scoreTrend !== undefined && selected.data.summary.scoreTrend !== 0 && (
                <div style={{ display:'flex', alignItems:'center', gap:10, padding:'12px 16px', background: selected.data.summary.scoreTrend > 0 ? '#dcfce7' : '#fee2e2', borderRadius:10 }}>
                  {selected.data.summary.scoreTrend > 0 ? <TrendingUp size={16} style={{ color:'#16a34a' }}/> : <TrendingDown size={16} style={{ color:'#dc2626' }}/>}
                  <p style={{ fontSize:13.5, fontWeight:600, color:'#0a0a0a' }}>
                    Score {selected.data.summary.scoreTrend > 0 ? 'improved' : 'decreased'} by {Math.abs(selected.data.summary.scoreTrend)} points since last audit
                  </p>
                </div>
              )}

              {/* Top issues */}
              {selected.data.topIssues?.length > 0 && (
                <div>
                  <p style={{ fontSize:12, fontWeight:700, color:'#9b9890', textTransform:'uppercase', letterSpacing:'0.06em', marginBottom:12 }}>High Priority Issues</p>
                  <div style={{ display:'flex', flexDirection:'column', gap:7 }}>
                    {selected.data.topIssues.map((issue: any, i: number) => (
                      <div key={i} style={{ display:'flex', alignItems:'center', gap:10, padding:'11px 14px', background:'#fef2f2', borderRadius:9 }}>
                        <AlertTriangle size={13} style={{ color:'#dc2626', flexShrink:0 }}/>
                        <span style={{ fontSize:13, color:'#0a0a0a', flex:1 }}>{issue.title}</span>
                        <span style={{ fontSize:11, padding:'2px 8px', background:'#fee2e2', color:'#991b1b', borderRadius:99, border:'1px solid #fca5a5', fontWeight:700, textTransform:'capitalize' }}>{issue.severity}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Recommendations */}
              {selected.data.recommendations?.length > 0 && (
                <div>
                  <p style={{ fontSize:12, fontWeight:700, color:'#9b9890', textTransform:'uppercase', letterSpacing:'0.06em', marginBottom:12 }}>Recommendations</p>
                  <div style={{ display:'flex', flexDirection:'column', gap:7 }}>
                    {selected.data.recommendations.map((rec: string, i: number) => (
                      <div key={i} style={{ display:'flex', alignItems:'flex-start', gap:10, padding:'11px 14px', background:'#f0fdf4', borderRadius:9 }}>
                        <CheckCircle size={13} style={{ color:'#16a34a', flexShrink:0, marginTop:1 }}/>
                        <span style={{ fontSize:13, color:'#0a0a0a', lineHeight:1.5 }}>{rec}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        ) : (
          <div className="card" style={{ display:'flex', alignItems:'center', justifyContent:'center', flexDirection:'column', gap:12 }}>
            <FileText size={40} style={{ color:'#e5e4de' }} />
            <p style={{ color:'#9b9890', fontSize:13.5 }}>Select a report to view details</p>
          </div>
        )}
      </div>
    </div>
  );
}
