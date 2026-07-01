'use client';
import { useState } from 'react';
import { useAuthStore } from '@/store/auth';
import { Store, Bell, Shield, Download, Trash2, Save, Eye, EyeOff } from 'lucide-react';
import toast from 'react-hot-toast';

const Section = ({ title, icon:Icon, children }: any) => (
  <div className="card animate-fade-up" style={{ overflow:'hidden', padding:0, marginBottom:16 }}>
    <div style={{ display:'flex', alignItems:'center', gap:10, padding:'16px 22px', borderBottom:'1px solid #f0efe9' }}>
      <div style={{ width:32, height:32, background:'#f3f2ef', borderRadius:9, display:'flex', alignItems:'center', justifyContent:'center' }}>
        <Icon size={15} style={{ color:'#9b9890' }}/>
      </div>
      <h2 style={{ fontSize:14, fontWeight:700, color:'#0a0a0a', letterSpacing:'-0.01em' }}>{title}</h2>
    </div>
    <div style={{ padding:22 }}>{children}</div>
  </div>
);

const Toggle = ({ label, desc, defaultChecked=true }: { label:string; desc:string; defaultChecked?:boolean }) => {
  const [on, setOn] = useState(defaultChecked);
  return (
    <div style={{ display:'flex', alignItems:'center', justifyContent:'space-between', padding:'12px 0', borderBottom:'1px solid #f8f7f4' }}>
      <div>
        <p style={{ fontSize:13.5, fontWeight:600, color:'#0a0a0a', marginBottom:2 }}>{label}</p>
        <p style={{ fontSize:12, color:'#9b9890' }}>{desc}</p>
      </div>
      <button onClick={() => setOn(!on)}
        style={{ width:42, height:24, borderRadius:99, border:'none', cursor:'pointer', background: on?'#0a0a0a':'#e5e4de', position:'relative', transition:'background 0.2s ease', flexShrink:0 }}>
        <span style={{ position:'absolute', top:3, width:18, height:18, background:'#fff', borderRadius:'50%', boxShadow:'0 1px 3px rgba(0,0,0,0.2)', transition:'left 0.2s ease', left: on?'21px':'3px' }} />
      </button>
    </div>
  );
};

export default function SettingsPage() {
  const { merchant } = useAuthStore();
  const [showToken, setShowToken] = useState(false);

  const save = () => toast.success('Settings saved!');

  return (
    <div style={{ maxWidth:660 }}>
      <div className="animate-fade-up" style={{ marginBottom:28 }}>
        <h1 style={{ fontSize:24, fontWeight:800, color:'#0a0a0a', letterSpacing:'-0.03em', marginBottom:4 }}>Settings</h1>
        <p style={{ color:'#9b9890', fontSize:13.5 }}>Manage your account and preferences</p>
      </div>

      <Section title="Store Profile" icon={Store}>
        <div style={{ display:'flex', flexDirection:'column', gap:14 }}>
          {[
            { label:'Store Name', value: merchant?.name||'', placeholder:'Your store name' },
            { label:'Email Address', value: merchant?.email||'', placeholder:'owner@yourstore.com', type:'email' },
          ].map(({ label, value, placeholder, type='text' }) => (
            <div key={label}>
              <label style={{ display:'block', fontSize:12, fontWeight:600, color:'#9b9890', marginBottom:6, textTransform:'uppercase', letterSpacing:'0.05em' }}>{label}</label>
              <input defaultValue={value} type={type} placeholder={placeholder} className="input" />
            </div>
          ))}
          <div>
            <label style={{ display:'block', fontSize:12, fontWeight:600, color:'#9b9890', marginBottom:6, textTransform:'uppercase', letterSpacing:'0.05em' }}>Shopify Domain</label>
            <input value={merchant?.shop_domain||merchant?.shopDomain||''} disabled className="input" style={{ background:'#f8f7f4', color:'#9b9890', cursor:'not-allowed' }} />
          </div>
          <button onClick={save} className="btn-primary" style={{ alignSelf:'flex-start' }}>
            <Save size={14}/>Save Changes
          </button>
        </div>
      </Section>

      <Section title="Notifications" icon={Bell}>
        <div style={{ marginTop:-8 }}>
          <Toggle label="Audit Completed" desc="Alert when an audit finishes running" />
          <Toggle label="High Priority Issues" desc="Notify when critical issues are detected" />
          <Toggle label="Weekly Reports" desc="Receive your weekly store health digest" />
          <Toggle label="Billing Reminders" desc="Subscription and payment notifications" />
          <Toggle label="Product Updates" desc="News about new Flovix features" defaultChecked={false} />
        </div>
      </Section>

      <Section title="Security & API" icon={Shield}>
        <div style={{ display:'flex', flexDirection:'column', gap:14 }}>
          <div style={{ display:'flex', alignItems:'center', justifyContent:'space-between', padding:'12px 16px', background:'#f0fdf4', borderRadius:10 }}>
            <div>
              <p style={{ fontSize:13.5, fontWeight:600, color:'#0a0a0a', marginBottom:2 }}>Shopify OAuth</p>
              <p style={{ fontSize:12, color:'#16a34a', fontWeight:500 }}>✓ Securely connected</p>
            </div>
            <span style={{ fontSize:12, padding:'4px 10px', background:'#dcfce7', color:'#166534', borderRadius:99, fontWeight:700 }}>Active</span>
          </div>
          <div>
            <label style={{ display:'block', fontSize:12, fontWeight:600, color:'#9b9890', marginBottom:6, textTransform:'uppercase', letterSpacing:'0.05em' }}>API Token</label>
            <div style={{ display:'flex', gap:8 }}>
              <input value={showToken ? 'flovix_sk_demo_••••••••••••••' : '•••••••••••••••••••••••••••'} readOnly className="input" style={{ background:'#f8f7f4', fontFamily:'monospace', fontSize:13 }} />
              <button onClick={() => setShowToken(!showToken)}
                style={{ width:42, height:42, display:'flex', alignItems:'center', justifyContent:'center', background:'#f3f2ef', border:'1.5px solid #e5e4de', borderRadius:10, cursor:'pointer', color:'#9b9890', flexShrink:0 }}>
                {showToken ? <EyeOff size={15}/> : <Eye size={15}/>}
              </button>
              <button onClick={() => { navigator.clipboard.writeText('flovix_sk_demo'); toast.success('Copied!'); }}
                style={{ padding:'0 16px', background:'#f3f2ef', border:'1.5px solid #e5e4de', borderRadius:10, fontSize:13, fontWeight:600, color:'#0a0a0a', cursor:'pointer', whiteSpace:'nowrap', flexShrink:0 }}>Copy</button>
            </div>
          </div>
        </div>
      </Section>

      <Section title="Data & Privacy" icon={Shield}>
        <p style={{ fontSize:13.5, color:'#9b9890', lineHeight:1.6, marginBottom:16 }}>
          Export or delete your store data at any time. We retain data for 30 days after account deletion.
        </p>
        <div style={{ display:'flex', gap:10 }}>
          <button onClick={() => toast.success('Export started — check your email in 24 hours')}
            style={{ display:'flex', alignItems:'center', gap:7, padding:'9px 18px', background:'#f3f2ef', border:'1.5px solid #e5e4de', borderRadius:10, fontSize:13, fontWeight:600, color:'#0a0a0a', cursor:'pointer' }}>
            <Download size={14}/>Export My Data
          </button>
          <button onClick={() => toast.error('Contact support to delete your account')}
            style={{ display:'flex', alignItems:'center', gap:7, padding:'9px 18px', background:'#fff', border:'1.5px solid #fca5a5', borderRadius:10, fontSize:13, fontWeight:600, color:'#dc2626', cursor:'pointer' }}>
            <Trash2 size={14}/>Delete Account
          </button>
        </div>
      </Section>
    </div>
  );
}
