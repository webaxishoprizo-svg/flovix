'use client';
import { useEffect, useState } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import Link from 'next/link';
import { useAuthStore } from '@/store/auth';
import { notificationsApi } from '@/lib/api';
import { LayoutDashboard, Search, AlertTriangle, MessageSquare, FileText, Users, CreditCard, Settings, Bell, LogOut, Zap, Menu, X, ChevronRight } from 'lucide-react';

const NAV = [
  { href: '/dashboard', icon: LayoutDashboard, label: 'Dashboard' },
  { href: '/dashboard/audits', icon: Search, label: 'Audits' },
  { href: '/dashboard/issues', icon: AlertTriangle, label: 'Issues' },
  { href: '/dashboard/assistant', icon: MessageSquare, label: 'Assistant' },
  { href: '/dashboard/reports', icon: FileText, label: 'Reports' },
  { href: '/dashboard/competitors', icon: Users, label: 'Competitors' },
];
const BOTTOM = [
  { href: '/dashboard/billing', icon: CreditCard, label: 'Billing' },
  { href: '/dashboard/settings', icon: Settings, label: 'Settings' },
];
const PLAN_BADGE: Record<string, { label: string; style: React.CSSProperties }> = {
  free:   { label: 'Free',   style: { background: '#f3f2ef', color: '#555' } },
  growth: { label: 'Growth', style: { background: '#dcfce7', color: '#166534' } },
  pro:    { label: 'Pro',    style: { background: '#dbeafe', color: '#1e40af' } },
  agency: { label: 'Agency', style: { background: '#f3e8ff', color: '#6b21a8' } },
};

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  const { merchant, isAuthenticated, login, logout } = useAuthStore();
  const [unread, setUnread] = useState(0);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [mounted, setMounted] = useState(false);
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    setMounted(true);
    const t = localStorage.getItem('flovix_token');
    if (!t) { router.push('/'); return; }
    if (!isAuthenticated) login(t);
    const p = new URLSearchParams(window.location.search);
    const urlToken = p.get('token');
    if (urlToken) { login(urlToken); router.replace('/dashboard'); }
  }, []);

  useEffect(() => {
    if (!isAuthenticated) return;
    const fetch = () => notificationsApi.getUnreadCount().then(r => setUnread(r.data.count)).catch(() => {});
    fetch();
    const iv = setInterval(fetch, 30000);
    return () => clearInterval(iv);
  }, [isAuthenticated]);

  if (!mounted) return null;

  const merchantName = merchant?.name || merchant?.shop_domain || merchant?.shopDomain || 'Your Store';
  const planBadge = PLAN_BADGE[merchant?.plan || 'free'] || PLAN_BADGE.free;

  const Sidebar = ({ mobile = false }) => (
    <aside style={{
      width: 240, background: '#fff', borderRight: '1px solid #e5e4de',
      display: 'flex', flexDirection: 'column', height: '100%',
    }}>
      {/* Logo */}
      <div style={{ height: 60, display: 'flex', alignItems: 'center', padding: '0 20px', borderBottom: '1px solid #f0efe9' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, flex: 1 }}>
          <div style={{ width: 32, height: 32, background: '#0a0a0a', borderRadius: 10, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <Zap size={15} color="#fff" />
          </div>
          <span style={{ fontWeight: 700, fontSize: 16, letterSpacing: '-0.025em', color: '#0a0a0a' }}>Flovix</span>
        </div>
        {mobile && (
          <button onClick={() => setMobileOpen(false)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#9b9890', padding: 4 }}>
            <X size={18} />
          </button>
        )}
      </div>

      {/* Merchant */}
      {merchant && (
        <div style={{ padding: '14px 16px', borderBottom: '1px solid #f0efe9' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <div style={{ width: 36, height: 36, background: '#0a0a0a', borderRadius: 10, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
              <span style={{ color: '#fff', fontWeight: 700, fontSize: 14 }}>{merchantName[0]?.toUpperCase()}</span>
            </div>
            <div style={{ flex: 1, minWidth: 0 }}>
              <p style={{ fontSize: 13, fontWeight: 600, color: '#0a0a0a', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', marginBottom: 3 }}>
                {merchantName}
              </p>
              <span style={{ fontSize: 11, fontWeight: 600, padding: '2px 7px', borderRadius: 20, ...planBadge.style }}>
                {planBadge.label}
              </span>
            </div>
          </div>
        </div>
      )}

      {/* Nav */}
      <nav style={{ flex: 1, padding: '10px 10px', overflowY: 'auto' }}>
        <div style={{ marginBottom: 4 }}>
          <p style={{ fontSize: 10, fontWeight: 700, letterSpacing: '0.08em', color: '#c4c3bc', padding: '6px 10px 4px', textTransform: 'uppercase' }}>Menu</p>
          {NAV.map(({ href, icon: Icon, label }) => {
            const active = pathname === href;
            return (
              <Link key={href} href={href} onClick={() => setMobileOpen(false)}
                style={{
                  display: 'flex', alignItems: 'center', gap: 9, padding: '9px 11px', borderRadius: 9, marginBottom: 1,
                  background: active ? '#0a0a0a' : 'transparent', color: active ? '#fff' : '#9b9890',
                  textDecoration: 'none', fontSize: 13.5, fontWeight: active ? 600 : 500, transition: 'all 0.12s ease',
                }}
                onMouseEnter={e => { if (!active) { (e.currentTarget as HTMLElement).style.background = '#f3f2ef'; (e.currentTarget as HTMLElement).style.color = '#0a0a0a'; } }}
                onMouseLeave={e => { if (!active) { (e.currentTarget as HTMLElement).style.background = 'transparent'; (e.currentTarget as HTMLElement).style.color = '#9b9890'; } }}>
                <Icon size={16} />
                <span style={{ flex: 1 }}>{label}</span>
                {active && <ChevronRight size={13} style={{ opacity: 0.5 }} />}
              </Link>
            );
          })}
        </div>
      </nav>

      {/* Bottom */}
      <div style={{ padding: '10px 10px', borderTop: '1px solid #f0efe9' }}>
        {BOTTOM.map(({ href, icon: Icon, label }) => {
          const active = pathname === href;
          return (
            <Link key={href} href={href} onClick={() => setMobileOpen(false)}
              style={{
                display: 'flex', alignItems: 'center', gap: 9, padding: '9px 11px', borderRadius: 9, marginBottom: 1,
                background: active ? '#0a0a0a' : 'transparent', color: active ? '#fff' : '#9b9890',
                textDecoration: 'none', fontSize: 13.5, fontWeight: active ? 600 : 500, transition: 'all 0.12s ease',
              }}
              onMouseEnter={e => { if (!active) { (e.currentTarget as HTMLElement).style.background = '#f3f2ef'; (e.currentTarget as HTMLElement).style.color = '#0a0a0a'; } }}
              onMouseLeave={e => { if (!active) { (e.currentTarget as HTMLElement).style.background = 'transparent'; (e.currentTarget as HTMLElement).style.color = '#9b9890'; } }}>
              <Icon size={16} />{label}
            </Link>
          );
        })}
        <button onClick={() => { logout(); router.push('/'); }}
          style={{ display: 'flex', alignItems: 'center', gap: 9, padding: '9px 11px', borderRadius: 9, width: '100%', background: 'none', border: 'none', cursor: 'pointer', color: '#9b9890', fontSize: 13.5, fontWeight: 500, transition: 'all 0.12s ease' }}
          onMouseEnter={e => { (e.currentTarget as HTMLElement).style.background = '#fef2f2'; (e.currentTarget as HTMLElement).style.color = '#dc2626'; }}
          onMouseLeave={e => { (e.currentTarget as HTMLElement).style.background = 'transparent'; (e.currentTarget as HTMLElement).style.color = '#9b9890'; }}>
          <LogOut size={16} />Sign out
        </button>
      </div>
    </aside>
  );

  return (
    <div style={{ display: 'flex', height: '100vh', background: '#f8f7f4', overflow: 'hidden' }}>
      {/* Desktop sidebar */}
      <div className="hidden lg:flex" style={{ flexShrink: 0 }}>
        <Sidebar />
      </div>

      {/* Mobile sidebar overlay */}
      {mobileOpen && (
        <div style={{ position: 'fixed', inset: 0, zIndex: 50, display: 'flex' }}>
          <div style={{ position: 'absolute', inset: 0, background: 'rgba(0,0,0,0.3)' }} onClick={() => setMobileOpen(false)} />
          <div style={{ position: 'relative', zIndex: 1 }}>
            <Sidebar mobile />
          </div>
        </div>
      )}

      {/* Main */}
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
        {/* Topbar */}
        <header style={{ height: 60, background: '#fff', borderBottom: '1px solid #e5e4de', display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '0 24px', flexShrink: 0 }}>
          <button className="lg:hidden" onClick={() => setMobileOpen(true)}
            style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#9b9890', display: 'flex', alignItems: 'center', padding: 6, borderRadius: 8 }}>
            <Menu size={20} />
          </button>
          <div className="hidden lg:flex items-center gap-2">
            <span style={{ color: '#c4c3bc', fontSize: 13 }}>
              {NAV.find(n => n.href === pathname)?.label || 'Dashboard'}
            </span>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <Link href="/dashboard/notifications"
              style={{ position: 'relative', width: 36, height: 36, display: 'flex', alignItems: 'center', justifyContent: 'center', borderRadius: 9, background: unread > 0 ? '#fef3c7' : '#f3f2ef', textDecoration: 'none', transition: 'all 0.15s ease' }}>
              <Bell size={16} style={{ color: unread > 0 ? '#ca8a04' : '#9b9890' }} />
              {unread > 0 && (
                <span style={{ position: 'absolute', top: -3, right: -3, width: 17, height: 17, background: '#dc2626', borderRadius: '50%', fontSize: 10, fontWeight: 700, color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', border: '2px solid #fff' }}>
                  {unread > 9 ? '9+' : unread}
                </span>
              )}
            </Link>
          </div>
        </header>

        {/* Content */}
        <main style={{ flex: 1, overflowY: 'auto', padding: 28 }}>
          {children}
        </main>
      </div>
    </div>
  );
}
