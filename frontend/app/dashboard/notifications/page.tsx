'use client';
import { useEffect, useState } from 'react';
import { notificationsApi } from '@/lib/api';
import { Bell, CheckCheck, CheckCircle, AlertTriangle, XCircle, Info } from 'lucide-react';
import toast from 'react-hot-toast';

const TYPE_CFG: Record<string, any> = {
  success: { icon:CheckCircle, color:'#16a34a', bg:'#dcfce7' },
  warning: { icon:AlertTriangle, color:'#ca8a04', bg:'#fef3c7' },
  error:   { icon:XCircle, color:'#dc2626', bg:'#fee2e2' },
  info:    { icon:Info, color:'#2563eb', bg:'#dbeafe' },
};

export default function NotificationsPage() {
  const [notifications, setNotifications] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const load = () => notificationsApi.getAll().then(r => setNotifications(r.data)).finally(() => setLoading(false));
  useEffect(() => { load(); }, []);

  const markRead = async (id: string) => {
    await notificationsApi.markRead(id);
    setNotifications(p => p.map(n => n.id===id ? {...n, read:true} : n));
  };

  const markAll = async () => {
    await notificationsApi.markAllRead();
    setNotifications(p => p.map(n => ({...n, read:true})));
    toast.success('All marked as read');
  };

  const unread = notifications.filter(n => !n.read).length;

  return (
    <div style={{ maxWidth:680 }}>
      <div className="animate-fade-up" style={{ display:'flex', alignItems:'flex-end', justifyContent:'space-between', marginBottom:28, gap:16 }}>
        <div>
          <h1 style={{ fontSize:24, fontWeight:800, color:'#0a0a0a', letterSpacing:'-0.03em', marginBottom:4 }}>Notifications</h1>
          <p style={{ color:'#9b9890', fontSize:13.5 }}>{unread > 0 ? `${unread} unread notification${unread>1?'s':''}` : 'All caught up!'}</p>
        </div>
        {unread > 0 && (
          <button onClick={markAll} style={{ display:'flex', alignItems:'center', gap:6, padding:'8px 14px', background:'#f3f2ef', border:'1px solid #e5e4de', borderRadius:9, fontSize:13, fontWeight:600, color:'#0a0a0a', cursor:'pointer' }}>
            <CheckCheck size={14}/>Mark all read
          </button>
        )}
      </div>

      {loading ? (
        <div style={{ display:'flex', alignItems:'center', justifyContent:'center', height:100, gap:10, color:'#9b9890' }}>
          <div style={{ width:18, height:18, border:'2px solid #0a0a0a', borderTopColor:'transparent', borderRadius:'50%' }} className="animate-spin" />Loading...
        </div>
      ) : notifications.length === 0 ? (
        <div className="card" style={{ padding:64, textAlign:'center' }}>
          <Bell size={40} style={{ color:'#e5e4de', margin:'0 auto 16px' }} />
          <h3 style={{ fontSize:16, fontWeight:700, color:'#0a0a0a', marginBottom:6 }}>No notifications</h3>
          <p style={{ color:'#9b9890', fontSize:13.5 }}>Audit results and alerts will appear here.</p>
        </div>
      ) : (
        <div style={{ display:'flex', flexDirection:'column', gap:8 }}>
          {notifications.map((n, i) => {
            const cfg = TYPE_CFG[n.type] || TYPE_CFG.info;
            const Icon = cfg.icon;
            return (
              <div key={n.id} className="animate-fade-up"
                style={{ display:'flex', alignItems:'flex-start', gap:14, padding:'16px 18px', background:'#fff', border: n.read ? '1px solid #f0efe9' : '1.5px solid #e5e4de', borderRadius:13, cursor: n.read?'default':'pointer', opacity: n.read?0.65:1, transition:'all 0.15s ease', animationDelay:`${i*30}ms`, boxShadow: n.read?'none':'0 1px 3px rgba(0,0,0,0.04)' }}
                onClick={() => !n.read && markRead(n.id)}>
                <div style={{ width:36, height:36, borderRadius:10, background:cfg.bg, display:'flex', alignItems:'center', justifyContent:'center', flexShrink:0 }}>
                  <Icon size={16} style={{ color:cfg.color }}/>
                </div>
                <div style={{ flex:1, minWidth:0 }}>
                  <div style={{ display:'flex', alignItems:'flex-start', justifyContent:'space-between', gap:8 }}>
                    <p style={{ fontSize:13.5, fontWeight: n.read?500:700, color:'#0a0a0a' }}>{n.title}</p>
                    {!n.read && <div style={{ width:8, height:8, background:'#2563eb', borderRadius:'50%', flexShrink:0, marginTop:5 }}/>}
                  </div>
                  <p style={{ fontSize:12.5, color:'#9b9890', marginTop:3, lineHeight:1.5 }}>{n.body}</p>
                  <p style={{ fontSize:11.5, color:'#c4c3bc', marginTop:5 }}>
                    {new Date(n.created_at||n.createdAt).toLocaleDateString('en-US', { month:'short', day:'numeric', hour:'2-digit', minute:'2-digit' })}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
