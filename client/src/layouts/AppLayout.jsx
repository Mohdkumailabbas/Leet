import { useState } from 'react';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
  Activity, BarChart3, BookOpen, ChevronDown, CircleHelp, Code2, Flame,
  LayoutDashboard, LogOut, Menu, Settings, Sparkles, X
} from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import toast from 'react-hot-toast';

const navigation = [
  { label: 'OVERVIEW', items: [{ to: '/', label: 'Dashboard', icon: LayoutDashboard }] },
  { label: 'YOUR WORKSPACE', items: [
    { to: '/questions', label: 'Question bank', icon: BookOpen },
    { to: '/review', label: 'Revision queue', icon: Activity },
    { to: '/analytics', label: 'Analytics', icon: BarChart3 }
  ] },
  { label: 'PREFERENCES', items: [{ to: '/settings', label: 'Settings', icon: Settings }] }
];

const titles = {
  '/': ['Good to see you again', 'Your preparation, at a glance.'],
  '/questions': ['Question bank', 'Every problem you’ve worked through, in one place.'],
  '/review': ['Revision queue', 'A little recall today goes a long way.'],
  '/analytics': ['Your analytics', 'See what is sticking—and where to focus next.'],
  '/settings': ['Settings', 'Make CodeRecall work the way you do.']
};

export default function AppLayout() {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const { user, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [heading, subheading] = titles[location.pathname] || titles['/'];

  async function handleLogout() {
    try {
      await logout();
      navigate('/login');
    } catch {
      toast.error('Could not sign out. Please try again.');
    }
  }

  return (
    <div className="app-shell">
      {sidebarOpen && <button className="mobile-scrim" onClick={() => setSidebarOpen(false)} aria-label="Close navigation" />}
      <aside className={`sidebar ${sidebarOpen ? 'sidebar-open' : ''}`}>
        <div className="brand-row">
          <div className="brand-mark"><Code2 size={18} strokeWidth={2.2} /></div>
          <div className="brand-name">code<span>recall</span><small>DSA WORKSPACE</small></div>
          <button className="icon-button sidebar-close" onClick={() => setSidebarOpen(false)} aria-label="Close sidebar"><X size={18} /></button>
        </div>
        <div className="workspace-switcher">
          <div className="workspace-avatar">{(user?.name || 'D')[0].toUpperCase()}</div>
          <div className="workspace-copy"><strong>Personal space</strong><span>Free plan</span></div>
          <ChevronDown size={15} className="subtle-icon" />
        </div>
        <nav className="main-nav">
          {navigation.map((group) => (
            <div className="nav-group" key={group.label}>
              <span className="nav-heading">{group.label}</span>
              {group.items.map(({ to, label, icon: Icon }) => (
                <NavLink key={to} to={to} end={to === '/'} onClick={() => setSidebarOpen(false)} className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
                  <Icon size={17} strokeWidth={1.8} /><span>{label}</span>
                  {to === '/review' && <span className="nav-live-dot" />}
                </NavLink>
              ))}
            </div>
          ))}
        </nav>
        <div className="sidebar-bottom">
          <div className="sidebar-tip">
            <div className="tip-icon"><Sparkles size={16} /></div>
            <strong>Small steps, sharp recall.</strong>
            <p>Consistency beats cramming. Your review queue is ready when you are.</p>
            <NavLink to="/review">Start a review <span>↗</span></NavLink>
          </div>
          <div className="sidebar-footer">
            <button className="user-profile-button" onClick={() => setProfileOpen(!profileOpen)}>
              <div className="user-avatar">{(user?.name || 'D')[0].toUpperCase()}</div>
              <div className="user-copy"><strong>{user?.name || 'Developer'}</strong><span>{user?.email}</span></div>
              <ChevronDown size={15} />
            </button>
            {profileOpen && (
              <div className="profile-menu">
                <button onClick={() => { navigate('/settings'); setProfileOpen(false); }}><Settings size={15} /> Settings</button>
                <button onClick={handleLogout}><LogOut size={15} /> Sign out</button>
              </div>
            )}
          </div>
        </div>
      </aside>
      <main className="main-panel">
        <header className="topbar">
          <button className="icon-button mobile-menu" onClick={() => setSidebarOpen(true)} aria-label="Open navigation"><Menu size={19} /></button>
          <div className="breadcrumbs"><span>Workspace</span><span className="crumb-slash">/</span><strong>{location.pathname === '/' ? 'Overview' : location.pathname.slice(1).replace('-', ' ')}</strong></div>
          <div className="topbar-right">
            <div className="streak-pill"><Flame size={15} /><span>Build your streak</span></div>
            <button className="help-button" title="CodeRecall help"><CircleHelp size={17} /></button>
            <div className="top-avatar">{(user?.name || 'D')[0].toUpperCase()}</div>
          </div>
        </header>
        <div className="page-content">
          <div className="page-heading">
            <div><span className="page-kicker"><span className="green-dot" /> YOUR DSA PRACTICE</span><h1>{heading}{location.pathname === '/' && user?.name ? `, ${user.name.split(' ')[0]}` : ''}</h1><p>{subheading}</p></div>
            <div className="heading-date">{new Intl.DateTimeFormat('en', { weekday: 'short', month: 'short', day: 'numeric' }).format(new Date())}</div>
          </div>
          <Outlet />
        </div>
      </main>
    </div>
  );
}
