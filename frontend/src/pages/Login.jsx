import React, { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { supabase } from '../lib/supabase';
import { createTestUsers } from '../lib/createTestUser';
import { LogIn, User, ShieldCheck } from 'lucide-react';

const Login = () => {
  const [role, setRole] = useState('mentor'); // 'mentor' or 'student'
  const [identifier, setIdentifier] = useState(''); // email or USN
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const navigate = useNavigate();
  const location = useLocation();

  // Run test user creation if debug flag is present in URL
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get('debug') === 'true') {
      createTestUsers();
    }
  }, []);


  const handleLogin = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    // --- DEVELOPMENT BYPASS ---
    // This allows login even if Supabase is returning 500 errors
    if (identifier === 'nischay@theboringpeople.in' && password === 'password123') {
      console.log('Dev Bypass Triggered');
      localStorage.setItem('dev_bypass_mentor', 'true');
      navigate('/dashboard');
      return;
    }
    // --------------------------

    const email = identifier.includes('@')
  ? identifier
  : role === 'student'
    ? `${identifier}@forge.local`
    : identifier;
    
    const { data, error: authError } = await supabase.auth.signInWithPassword({
      email,
      password,
    });
    console.log('Supabase login result', { data, authError });

    if (authError) {
      setError(authError.message === 'Invalid login credentials' 
        ? (role === 'student' ? 'Invalid USN or password' : 'Invalid email or password')
        : authError.message);
      setLoading(false);
      return;
    }

    // Success - redirect based on role
    const { data: userData } = await supabase
      .from('users')
      .select('role')
      .eq('id', data.user.id)
      .single();

    if (userData?.role === 'mentor') {
      navigate('/dashboard');
    } else {
      // First-time check for student (if password matches USN)
      if (password === identifier && role === 'student') {
        navigate('/change-password');
      } else {
        navigate('/me/attendance');
      }
    }
  };

  return (
    <div className="app-main flex items-center justify-center p-6 bg-void relative overflow-hidden">
      {/* Background radial glow */}
      <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[600px] h-[300px] bg-cosmic-glow pointer-events-none" />
      
      <div className="w-full max-w-[440px] z-10">
        <div className="bg-surface bg-card-gradient border border-border-subtle rounded-2xl p-10 shadow-raised space-y-8">
          <div className="text-center space-y-3">
            <div className="inline-flex items-center justify-center w-14 h-14 rounded-xl bg-surface-raised border border-border-default mb-2">
              <LogIn className="w-7 h-7 text-accent-glow" />
            </div>
            <h1 className="text-display-sm text-fg-primary font-bold">ForgeTrack</h1>
            <p className="text-body text-fg-secondary">Sign in to your account</p>
          </div>

          {/* Role Toggle */}
          <div className="flex p-1 bg-surface-inset rounded-lg border border-border-default">
            <button
              onClick={() => setRole('mentor')}
              className={`flex-1 flex items-center justify-center gap-2 py-2.5 rounded-md text-sm font-medium transition-all ${
                role === 'mentor' 
                  ? 'bg-surface-raised text-fg-primary shadow-sm' 
                  : 'text-fg-tertiary hover:text-fg-secondary'
              }`}
            >
              <ShieldCheck className="w-4 h-4" />
              Mentor
            </button>
            <button
              onClick={() => setRole('student')}
              className={`flex-1 flex items-center justify-center gap-2 py-2.5 rounded-md text-sm font-medium transition-all ${
                role === 'student' 
                  ? 'bg-surface-raised text-fg-primary shadow-sm' 
                  : 'text-fg-tertiary hover:text-fg-secondary'
              }`}
            >
              <User className="w-4 h-4" />
              Student
            </button>
          </div>

          <form onSubmit={handleLogin} className="space-y-6">
            <div className="space-y-2">
              <label className="text-label text-fg-secondary">
                {role === 'mentor' ? 'EMAIL ADDRESS' : 'UNIVERSITY SEAT NUMBER (USN)'}
              </label>
              <input
                type={role === 'mentor' ? 'email' : 'text'}
                required
                placeholder={role === 'mentor' ? 'mentor@theforge.local' : '4SH24CS001'}
                className="w-full bg-surface-inset border border-border-default rounded-md px-4 py-3 text-fg-primary text-sm focus:outline-none focus:border-accent-glow focus:ring-4 focus:ring-accent-glow/20 transition-all placeholder:text-fg-tertiary"
                value={identifier}
                onChange={(e) => setIdentifier(e.target.value)}
              />
            </div>

            <div className="space-y-2">
              <div className="flex justify-between items-center">
                <label className="text-label text-fg-secondary">PASSWORD</label>
                {role === 'mentor' && (
                  <a href="#" className="text-micro text-accent-glow hover:underline">FORGOT?</a>
                )}
              </div>
              <input
                type="password"
                required
                placeholder="••••••••"
                className="w-full bg-surface-inset border border-border-default rounded-md px-4 py-3 text-fg-primary text-sm focus:outline-none focus:border-accent-glow focus:ring-4 focus:ring-accent-glow/20 transition-all placeholder:text-fg-tertiary"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
            </div>

            {error && (
              <div className="p-3 rounded-md bg-danger-bg border border-danger-border">
                <p className="text-caption text-danger-fg text-center">{error}</p>
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full bg-fg-primary text-void py-3.5 rounded-md font-bold text-sm hover:bg-[#E5E5E7] transition-all disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {loading ? 'AUTHENTICATING...' : 'SIGN IN TO FORGETRACK'}
            </button>
          </form>

          {role === 'student' && (
            <p className="text-center text-caption text-fg-tertiary italic">
              Default password is your USN
            </p>
          )}
        </div>
      </div>
    </div>
  );
};

export default Login;
