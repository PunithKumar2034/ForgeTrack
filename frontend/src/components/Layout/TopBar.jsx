import React from 'react';
import { useLocation } from 'react-router-dom';
import { Search, Bell } from 'lucide-react';

const TopBar = ({ userName }) => {
  const location = useLocation();
  
  // Simple breadcrumb logic
  const pathParts = location.pathname.split('/').filter(p => p);
  const currentTitle = pathParts.length > 0 
    ? pathParts[pathParts.length - 1].charAt(0).toUpperCase() + pathParts[pathParts.length - 1].slice(1)
    : 'Dashboard';

  return (
    <header className="h-20 border-b border-border-subtle flex items-center justify-between px-8 bg-canvas">
      <div className="flex items-center gap-4">
        <span className="text-label text-fg-tertiary">OVERVIEW</span>
        <span className="text-fg-tertiary">/</span>
        <span className="text-body font-semibold text-fg-primary">{currentTitle}</span>
      </div>

      <div className="flex items-center gap-6">
        {/* Placeholder Search */}
        <div className="relative hidden md:block">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-fg-tertiary" />
          <input 
            type="text" 
            placeholder="Search dashboard..." 
            className="bg-surface-inset border border-border-default rounded-md pl-10 pr-4 py-2 text-sm text-fg-primary w-64 focus:outline-none focus:border-accent-glow"
          />
        </div>

        <button className="relative p-2 rounded-md hover:bg-surface-raised text-fg-secondary">
          <Bell className="w-5 h-5" />
          <span className="absolute top-2 right-2 w-2 h-2 bg-accent-glow rounded-full border-2 border-canvas"></span>
        </button>

        <div className="flex items-center gap-3 pl-6 border-l border-border-subtle">
          <div className="w-10 h-10 rounded-full bg-accent-glow flex items-center justify-center text-white font-bold">
            {userName ? userName.charAt(0).toUpperCase() : 'U'}
          </div>
          <div className="hidden lg:block">
            <p className="text-sm font-semibold text-fg-primary leading-none">{userName || 'User'}</p>
          </div>
        </div>
      </div>
    </header>
  );
};

export default TopBar;
