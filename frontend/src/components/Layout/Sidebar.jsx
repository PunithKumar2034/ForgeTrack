import React, { useEffect, useState } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { supabase } from '../../lib/supabase';
import { 
  LayoutDashboard, 
  CheckSquare, 
  Users, 
  BookOpen, 
  Upload, 
  LogOut, 
  UserCheck, 
  Calendar, 
  ChevronRight,
  Menu,
  X
} from 'lucide-react';

const Sidebar = ({ role, userName }) => {
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const navigate = useNavigate();

  const mentorNav = [
    { label: 'Overview', items: [
      { path: '/dashboard', label: 'Dashboard', icon: LayoutDashboard }
    ]},
    { label: 'Activity', items: [
      { path: '/attendance', label: 'Mark Attendance', icon: CheckSquare },
      { path: '/history', label: 'Student History', icon: Users },
      { path: '/materials', label: 'Materials', icon: BookOpen }
    ]},
    { label: 'Data', items: [
      { path: '/upload', label: 'Upload CSV', icon: Upload }
    ]}
  ];

  const studentNav = [
    { label: 'Portal', items: [
      { path: '/me/attendance', label: 'My Attendance', icon: UserCheck },
      { path: '/me/upcoming', label: 'Upcoming', icon: Calendar },
      { path: '/me/materials', label: 'Study Materials', icon: BookOpen }
    ]}
  ];

  const sections = role === 'mentor' ? mentorNav : studentNav;

  const handleLogout = async () => {
    localStorage.removeItem('dev_bypass_mentor');
    localStorage.removeItem('dev_bypass_student');
    await supabase.auth.signOut();
    navigate('/login');
  };

  const NavItem = ({ item }) => (
    <NavLink
      to={item.path}
      onClick={() => setMobileOpen(false)}
      className={({ isActive }) => `
        group flex items-center gap-3 h-11 px-4 rounded-lg text-sm font-medium transition-all
        ${isActive 
          ? 'bg-surface-raised text-fg-primary border-l-2 border-accent-glow' 
          : 'text-fg-secondary hover:bg-surface-raised hover:text-fg-primary'}
      `}
    >
      <item.icon className="w-5 h-5" />
      {!collapsed && <span>{item.label}</span>}
    </NavLink>
  );

  return (
    <>
      {/* Mobile Backdrop */}
      {mobileOpen && (
        <div 
          className="lg:hidden fixed inset-0 bg-void/80 backdrop-blur-sm z-40" 
          onClick={() => setMobileOpen(false)}
        />
      )}

      {/* Toggle Button for Mobile */}
      <button 
        className="lg:hidden fixed top-4 left-4 z-50 p-2 rounded-md bg-surface border border-border-default text-fg-primary"
        onClick={() => setMobileOpen(!mobileOpen)}
      >
        {mobileOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
      </button>

      {/* Sidebar Container */}
      <aside className={`
        fixed lg:static top-0 left-0 h-full bg-canvas border-r border-border-subtle transition-all duration-300 z-50
        ${collapsed ? 'w-[72px]' : 'w-[260px]'}
        ${mobileOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'}
      `}>
        <div className="flex flex-col h-full py-8">
          {/* Logo */}
          <div className="px-6 flex items-center justify-between mb-8">
            {!collapsed && <span className="text-display-sm text-fg-primary font-bold tracking-tighter">ForgeTrack</span>}
            <button 
              onClick={() => setCollapsed(!collapsed)}
              className="hidden lg:flex p-1.5 rounded-md hover:bg-surface-raised text-fg-tertiary"
            >
              <ChevronRight className={`w-5 h-5 transition-transform ${collapsed ? '' : 'rotate-180'}`} />
            </button>
          </div>

          {/* Welcome Block */}
          {!collapsed && (
            <div className="px-6 mb-8 py-4 bg-surface-raised border-y border-border-subtle">
              <p className="text-micro text-fg-tertiary">WELCOME BACK</p>
              <p className="text-body font-semibold text-fg-primary truncate">{userName || 'User'}</p>
            </div>
          )}

          {/* Navigation */}
          <nav className="flex-1 px-3 space-y-8 overflow-y-auto custom-scrollbar">
            {sections.map((section, idx) => (
              <div key={idx} className="space-y-2">
                {!collapsed && <h3 className="px-3 text-label text-fg-tertiary">{section.label}</h3>}
                <div className="space-y-1">
                  {section.items.map(item => (
                    <NavItem key={item.path} item={item} />
                  ))}
                </div>
              </div>
            ))}
          </nav>

          {/* Bottom Actions */}
          <div className="px-3 pt-8 border-t border-border-subtle">
            {!collapsed && <h3 className="px-3 text-label text-fg-tertiary mb-2">ACCOUNT</h3>}
            <button 
              onClick={handleLogout}
              className="w-full flex items-center gap-3 h-11 px-4 rounded-lg text-sm font-medium text-danger-fg hover:bg-danger-bg transition-all"
            >
              <LogOut className="w-5 h-5" />
              {!collapsed && <span>Logout</span>}
            </button>
          </div>
        </div>
      </aside>
    </>
  );
};

export default Sidebar;
