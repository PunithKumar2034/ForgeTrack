import React, { useEffect, useState } from 'react';
import { Outlet } from 'react-router-dom';
import Sidebar from './Sidebar';
import TopBar from './TopBar';
import { supabase } from '../../lib/supabase';

const AppLayout = () => {
  const [userData, setUserData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function fetchUser() {
      // --- DEVELOPMENT BYPASS ---
      const bypass = localStorage.getItem('dev_bypass_mentor');
      if (bypass) {
        setUserData({ display_name: 'Nischay (Dev Mode)', role: 'mentor' });
        setLoading(false);
        return;
      }
      // --------------------------

      const { data: { session } } = await supabase.auth.getSession();
      if (session) {
        const { data } = await supabase
          .from('users')
          .select('*')
          .eq('id', session.user.id)
          .single();
        setUserData(data);
      }
      setLoading(false);
    }
    fetchUser();
  }, []);

  if (loading) return null;

  return (
    <div className="flex h-screen bg-void text-fg-primary overflow-hidden">
      <Sidebar role={userData?.role} userName={userData?.display_name} />
      
      <div className="flex-1 flex flex-col min-w-0">
        <TopBar userName={userData?.display_name} />
        
        <main className="flex-1 overflow-y-auto app-main p-8 custom-scrollbar relative">
          {/* Global Cosmic Glow for main content */}
          <div className="absolute top-0 left-1/2 -translate-x-1/2 w-full h-[300px] bg-cosmic-glow pointer-events-none opacity-50" />
          
          <div className="max-w-[1440px] mx-auto relative z-10">
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  );
};

export default AppLayout;
