'use client';
import { useState } from 'react';
import { useAuthStore } from '@/store/auth';
import { authApi } from '@/lib/api';
import { CheckCircle, Zap, Star, Building2, ArrowRight, Crown } from 'lucide-react';
import toast from 'react-hot-toast';

const PLANS = [
  { id:'free', name:'Free', price:0, period:'/mo', desc:'Explore Flovix', icon:Star,
    features:['1 audit/month','5 AI chat messages','5 issues tracked','Basic reports','Community support'] },
  { id:'growth', name:'Growth', price:29, period:'/mo', desc:'For growing stores', icon:Zap, popular:true,
    features:['30 audits/month','Unlimited AI assistant','Unlimited issue tracking','Weekly reports','Coding agent','Priority email support'] },
  { id:'pro', name:'Pro', price:79, period:'/mo', desc:'For serious merchants', icon:Crown,
    features:['Unlimited audits','Advanced AI assistant','Competitor intelligence','Monthly + weekly reports','Coding agent (unlimited)','Dedicated support'] },
  { id:'agency', name:'Agency', price:199, period:'/mo', desc:'For agencies & teams', icon:Building2,
    features:['Multi-store management','Team accounts (5 seats)','White-label reports','API access','Advanced analytics','Account manager'] },
];

export default function BillingPage() {
  const { merchant, refreshMerchant } = useAuthStore();
  const [upgrading, setUpgrading] = useState<string|null>(null);

  const upgrade = async (planId: string) => {
    if (planId === merchant?.plan) return;
    setUpgrading(planId);
    try {
      await authApi.upgradePlan(planId);
      await refreshMerchant();
      toast.success(`Switched to ${planId.charAt(0).toUpperCase() + planId.slice(1)} plan!`);
    } catch { toast.error('Failed to update plan'); }
    finally { setUpgrading(null); }
  };

  const currentPlan = PLANS.find(p => p.id === merchant?.plan) || PLANS[0];

  return (
    <div style={{ maxWidth:960 }}>
      <div className="animate-fade-up" style={{ marginBottom:28 }}>
        <h1 style={{ fontSize:24, fontWeight:800, color:'#0a0a0a', letterSpacing:'-0.03em', marginBottom:4 }}>Billing & Plans</h1>
        <p style={{ color:'#9b9890', fontSize:13.5 }}>Manage your subscription and unlock features</p>
      </div>

      {/* Current plan banner */}
      <div className="animate-fade-up" style={{ background:'#0a0a0a', borderRadius:16, padding:'24px 28px', marginBottom:28, display:'flex', alignItems:'center', justifyContent:'space-between', gap:20 }}>
        <div>
          <p style={{ fontSize:12, color:'#555', marginBottom:6, textTransform:'uppercase', letterSpacing:'0.06em', fontWeight:600 }}>Current Plan</p>
          <h2 style={{ fontSize:28, fontWeight:800, color:'#fff', letterSpacing:'-0.03em', marginBottom:4, textTransform:'capitalize' }}>{merchant?.plan || 'Free'}</h2>
          <p style={{ fontSize:13, color:'#666' }}>{currentPlan.desc}</p>
        </div>
        <div style={{ textAlign:'right' }}>
          <div style={{ fontSize:42, fontWeight:800, color:'#fff', letterSpacing:'-0.04em', lineHeight:1 }}>
            ${currentPlan.price}<span style={{ fontSize:16, fontWeight:400, color:'#555', marginLeft:2 }}>/mo</span>
          </div>
          {currentPlan.price > 0 && <p style={{ fontSize:12, color:'#555', marginTop:4 }}>Billed monthly via Shopify</p>}
        </div>
      </div>

      {/* Plan cards */}
      <div className="stagger" style={{ display:'grid', gridTemplateColumns:'repeat(4,1fr)', gap:14, marginBottom:32 }}>
        {PLANS.map((plan, i) => {
          const isCurrent = plan.id === merchant?.plan;
          const Icon = plan.icon;
          return (
            <div key={plan.id} className="animate-fade-up"
              style={{ borderRadius:16, overflow:'hidden', border: isCurrent ? '2px solid #0a0a0a' : '1.5px solid #e5e4de', background:'#fff', boxShadow: isCurrent ? '0 0 0 3px rgba(10,10,10,0.06)' : 'none', animationDelay:`${i*50}ms` }}>
              {plan.popular && !isCurrent && (
                <div style={{ background:'#0a0a0a', padding:'7px 0', textAlign:'center' }}>
                  <span style={{ fontSize:11, fontWeight:800, color:'#fff', textTransform:'uppercase', letterSpacing:'0.08em' }}>Most Popular</span>
                </div>
              )}
              {isCurrent && (
                <div style={{ background:'#0a0a0a', padding:'7px 0', textAlign:'center' }}>
                  <span style={{ fontSize:11, fontWeight:800, color:'#fff', textTransform:'uppercase', letterSpacing:'0.08em' }}>Current Plan</span>
                </div>
              )}
              <div style={{ padding:20 }}>
                <div style={{ display:'flex', alignItems:'center', gap:8, marginBottom:10 }}>
                  <div style={{ width:32, height:32, background:'#f3f2ef', borderRadius:9, display:'flex', alignItems:'center', justifyContent:'center' }}>
                    <Icon size={15} style={{ color:'#0a0a0a' }}/>
                  </div>
                  <span style={{ fontSize:16, fontWeight:800, color:'#0a0a0a', letterSpacing:'-0.02em' }}>{plan.name}</span>
                </div>
                <div style={{ marginBottom:4 }}>
                  <span style={{ fontSize:32, fontWeight:800, color:'#0a0a0a', letterSpacing:'-0.04em' }}>${plan.price}</span>
                  <span style={{ fontSize:13, color:'#9b9890' }}>/mo</span>
                </div>
                <p style={{ fontSize:12.5, color:'#9b9890', marginBottom:16 }}>{plan.desc}</p>
                <ul style={{ display:'flex', flexDirection:'column', gap:8, marginBottom:18 }}>
                  {plan.features.map(f => (
                    <li key={f} style={{ display:'flex', alignItems:'flex-start', gap:8, fontSize:12.5 }}>
                      <CheckCircle size={12} style={{ color:'#16a34a', flexShrink:0, marginTop:2 }}/>
                      <span style={{ color:'#555', lineHeight:1.4 }}>{f}</span>
                    </li>
                  ))}
                </ul>
                <button onClick={() => upgrade(plan.id)} disabled={isCurrent || !!upgrading}
                  style={{ width:'100%', padding:'9px 0', borderRadius:10, border:'none', cursor: isCurrent?'not-allowed':'pointer', background: isCurrent?'#f3f2ef':'#0a0a0a', color: isCurrent?'#9b9890':'#fff', fontSize:13.5, fontWeight:700, display:'flex', alignItems:'center', justifyContent:'center', gap:6, opacity: upgrading && upgrading!==plan.id ? 0.5 : 1, transition:'all 0.15s ease' }}>
                  {upgrading === plan.id ? <div style={{ width:14, height:14, border:'2px solid #fff', borderTopColor:'transparent', borderRadius:'50%' }} className="animate-spin" />
                    : isCurrent ? 'Current Plan'
                    : <>{plan.price > currentPlan.price ? 'Upgrade' : 'Switch'} <ArrowRight size={13}/></>}
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {/* FAQ */}
      <div className="card animate-fade-up" style={{ padding:28 }}>
        <h3 style={{ fontSize:16, fontWeight:700, color:'#0a0a0a', letterSpacing:'-0.02em', marginBottom:20 }}>Common Questions</h3>
        <div style={{ display:'flex', flexDirection:'column', gap:0 }}>
          {[
            { q:'Can I change plans at any time?', a:'Yes. Upgrades take effect immediately. Downgrades apply at the end of your billing period.' },
            { q:'Is there a free trial?', a:'The Free plan gives you permanent access to core features. No credit card required.' },
            { q:'What payment methods are accepted?', a:'All major credit cards via Shopify Billing or Stripe. Enterprise invoicing on Agency plan.' },
            { q:'What happens to my data if I cancel?', a:'Your data is retained for 30 days. You can export everything from Settings at any time.' },
          ].map(({ q, a }, i, arr) => (
            <div key={q} style={{ padding:'16px 0', borderBottom: i<arr.length-1 ? '1px solid #f0efe9' : 'none' }}>
              <p style={{ fontSize:13.5, fontWeight:600, color:'#0a0a0a', marginBottom:6 }}>{q}</p>
              <p style={{ fontSize:13, color:'#9b9890', lineHeight:1.5 }}>{a}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
