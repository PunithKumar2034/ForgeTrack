import React, { useEffect, useState } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { supabase } from '../lib/supabase';

const RoleGuard = ({ children, allowedRoles }) => {
  const [loading, setLoading] = useState(true);
  const [user, setUser] = useState(null);
  const location = useLocation();

  useEffect(() => {
    async function checkRole() {
      // --- DEVELOPMENT BYPASS ---
      const bypass = localStorage.getItem('dev_bypass_mentor');
      if (bypass) {
        setUser({ id: 'dev-mentor', role: 'mentor', display_name: 'Nischay (Dev Mode)' });
        setLoading(false);
        return;
      }
      // --------------------------

      const { data: { session } } = await supabase.auth.getSession();
      
      if (!session) {
        setUser(null);
        setLoading(false);
        return;
      }

      const { data, error } = await supabase
        .from('users')
        .select('role')
        .eq('id', session.user.id)
        .single();

      if (error || !data) {
        console.error('Error fetching user role:', error);
        setUser(null);
      } else {
        setUser({ ...session.user, role: data.role });
      }
      setLoading(false);
    }

    checkRole();
  }, []);

  if (loading) {
    return (
      <div className="app-main flex items-center justify-center">
        <div className="space-y-4 text-center">
          <div className="w-12 h-12 border-4 border-accent-glow/20 border-t-accent-glow rounded-full animate-spin mx-auto"></div>
          <p className="text-label text-fg-tertiary">Verifying Identity...</p>
        </div>
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  if (allowedRoles && !allowedRoles.includes(user.role)) {
    return <Navigate to="/403" replace />;
  }

  return children;
};

export default RoleGuard;
