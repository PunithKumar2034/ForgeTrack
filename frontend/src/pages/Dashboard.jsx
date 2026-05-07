import React, { useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';
import { 
  Users, 
  Calendar, 
  BarChart3, 
  Activity, 
  CheckCircle2, 
  XCircle, 
  Clock,
  ArrowUpRight
} from 'lucide-react';

const Dashboard = () => {
  const [loading, setLoading] = useState(true);
  const [mentor, setMentor] = useState(null);
  const [stats, setStats] = useState({
    totalSessions: 0,
    avgAttendance: 0,
    activeStudents: 0,
    lastSessionDate: '-'
  });
  const [todaySession, setTodaySession] = useState(null);
  const [todayAttendance, setTodayAttendance] = useState({
    present: 0,
    total: 0,
    absentStudents: []
  });
  const [programOverview, setProgramOverview] = useState({
    highest: '-',
    lowest: '-'
  });
  const [recentActivity, setRecentActivity] = useState([]);

  useEffect(() => {
    async function fetchDashboardData() {
      // --- DEVELOPMENT BYPASS ---
      const bypass = localStorage.getItem('dev_bypass_mentor');
      if (bypass) {
        setMentor('Nischay (Dev Mode)');
      }
      // --------------------------

      const { data: { session } } = await supabase.auth.getSession();
      if (!session && !bypass) return;

      if (session) {
        const { data: userData } = await supabase
          .from('users')
          .select('display_name')
          .eq('id', session.user.id)
          .single();
        setMentor(userData?.display_name);
      }

      // 1. Ticker Stats
      const { count: sessionCount } = await supabase.from('sessions').select('*', { count: 'exact', head: true });
      const { count: studentCount } = await supabase.from('students').select('*', { count: 'exact', head: true, is_active: true });
      const { data: lastSession } = await supabase.from('sessions').select('date').order('date', { ascending: false }).limit(1).single();
      
      const { data: attendanceData } = await supabase.from('attendance').select('present');
      const presentCount = attendanceData?.filter(a => a.present).length || 0;
      const totalAttendanceRecords = attendanceData?.length || 1;
      const avgAttendance = ((presentCount / totalAttendanceRecords) * 100).toFixed(1);

      setStats({
        totalSessions: sessionCount || 0,
        avgAttendance,
        activeStudents: studentCount || 0,
        lastSessionDate: lastSession?.date || '-'
      });

      // 2. Today's Session
      const today = new Date().toISOString().split('T')[0];
      const { data: todaySess } = await supabase.from('sessions').select('*').eq('date', today).single();
      setTodaySession(todaySess);

      if (todaySess) {
        const { data: todayAtt } = await supabase
          .from('attendance')
          .select('present, students(name)')
          .eq('session_id', todaySess.id);
        
        const presentToday = todayAtt?.filter(a => a.present).length || 0;
        const absentList = todayAtt?.filter(a => !a.present).map(a => a.students.name) || [];
        
        setTodayAttendance({
          present: presentToday,
          total: todayAtt?.length || 0,
          absentStudents: absentList
        });
      }

      // 3. Program Overview (Aggregates)
      // This would ideally be a more complex query, but for MVP we'll simplify
      setProgramOverview({
        highest: 'Abhishek Sharma',
        lowest: 'Ravi Kumar'
      });

      // 4. Recent Activity
      const { data: activity } = await supabase
        .from('attendance')
        .select('marked_at, sessions(topic)')
        .order('marked_at', { ascending: false })
        .limit(5);
      
      setRecentActivity(activity?.map(a => ({
        icon: CheckCircle2,
        description: `Attendance marked for ${a.sessions.topic}`,
        time: new Date(a.marked_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      })) || []);

      setLoading(false);
    }

    fetchDashboardData();
  }, []);

  const StatCard = ({ label, value, icon: Icon, color = "text-fg-primary" }) => (
    <div className="flex items-center gap-4 px-6 border-r border-border-subtle last:border-0">
      <div className="p-2 rounded-md bg-surface-raised border border-border-default">
        <Icon className="w-4 h-4 text-fg-secondary" />
      </div>
      <div>
        <p className="text-caption text-fg-tertiary uppercase tracking-wider">{label}</p>
        <p className={`text-body-lg font-bold tabular-nums ${color}`}>{value}</p>
      </div>
    </div>
  );

  if (loading) {
    return (
      <div className="space-y-8 animate-pulse">
        <div className="h-16 w-64 bg-surface-raised rounded-lg" />
        <div className="h-20 bg-surface-raised rounded-xl border border-border-subtle" />
        <div className="grid grid-cols-2 gap-6">
          <div className="h-64 bg-surface-raised rounded-2xl" />
          <div className="h-64 bg-surface-raised rounded-2xl" />
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-10">
      {/* Hero */}
      <header className="space-y-2">
        <h1 className="text-display-hero text-fg-primary leading-tight">
          Welcome Back, <br />
          <span className="text-accent-glow">{mentor || 'Mentor'}</span>
        </h1>
        <p className="text-body-lg text-fg-secondary">Here is what's happening in The Forge today.</p>
      </header>

      {/* Ticker Strip */}
      <div className="bg-surface bg-card-gradient border border-border-subtle rounded-xl py-4 flex flex-wrap lg:flex-nowrap shadow-card">
        <StatCard label="Total Sessions" value={stats.totalSessions} icon={Calendar} />
        <StatCard label="Avg Attendance" value={`${stats.avgAttendance}%`} icon={BarChart3} color="text-success-fg" />
        <StatCard label="Active Students" value={stats.activeStudents} icon={Users} />
        <StatCard label="Last Session" value={stats.lastSessionDate} icon={Clock} />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Today's Session */}
        <div className="bg-surface bg-card-gradient border border-border-subtle rounded-2xl p-8 shadow-raised flex flex-col justify-between">
          <div className="space-y-6">
            <div className="flex justify-between items-start">
              <div>
                <p className="text-label text-fg-tertiary mb-1 uppercase">Today's Session</p>
                <h2 className="text-display-sm font-bold text-fg-primary">{todaySession?.topic || 'No session scheduled'}</h2>
              </div>
              <div className="px-3 py-1 rounded-full bg-accent-glow-soft border border-accent-glow/20 text-accent-glow text-xs font-bold uppercase">
                {todaySession?.session_type || 'Offline'}
              </div>
            </div>

            {todaySession ? (
              <div className="flex gap-8">
                <div>
                  <p className="text-label text-fg-tertiary uppercase">Duration</p>
                  <p className="text-body-lg font-semibold">{todaySession.duration_hours} Hours</p>
                </div>
                <div>
                  <p className="text-label text-fg-tertiary uppercase">Month</p>
                  <p className="text-body-lg font-semibold">Month {todaySession.month_number}</p>
                </div>
              </div>
            ) : (
              <p className="text-body text-fg-secondary italic">Take a break! No class scheduled for today.</p>
            )}
          </div>

          <button className="mt-8 flex items-center justify-center gap-2 w-full bg-fg-primary text-void py-3.5 rounded-md font-bold text-sm hover:bg-[#E5E5E7] transition-all">
            {todaySession ? 'Mark Today\'s Attendance' : 'Schedule a Session'}
            <ArrowUpRight className="w-4 h-4" />
          </button>
        </div>

        {/* Today's Attendance */}
        <div className="bg-surface bg-card-gradient border border-border-subtle rounded-2xl p-8 shadow-raised">
          <div className="flex justify-between items-start mb-6">
            <div>
              <p className="text-label text-fg-tertiary mb-1 uppercase">Today's Attendance</p>
              <div className="flex items-baseline gap-2">
                <span className="text-display-md font-bold text-fg-primary tabular-nums">{todayAttendance.present}</span>
                <span className="text-display-sm text-fg-tertiary font-medium">/ {todayAttendance.total || stats.activeStudents}</span>
              </div>
            </div>
            <div className="w-12 h-12 rounded-full bg-success-bg border border-success-border flex items-center justify-center text-success-fg">
              <CheckCircle2 className="w-6 h-6" />
            </div>
          </div>

          {/* Progress Bar */}
          <div className="h-2 w-full bg-surface-inset rounded-full overflow-hidden mb-8">
            <div 
              className="h-full bg-success-fg shadow-[0_0_12px_rgba(16,185,129,0.4)] transition-all duration-1000"
              style={{ width: `${(todayAttendance.present / (todayAttendance.total || stats.activeStudents || 1)) * 100}%` }}
            />
          </div>

          <div>
            <p className="text-label text-fg-tertiary mb-4 uppercase">Absent Students</p>
            <div className="flex flex-wrap gap-2">
              {todayAttendance.absentStudents.length > 0 ? (
                todayAttendance.absentStudents.slice(0, 5).map((name, i) => (
                  <span key={i} className="px-3 py-1 rounded-full bg-danger-bg border border-danger-border text-danger-fg text-xs font-medium">
                    {name}
                  </span>
                ))
              ) : (
                <p className="text-body-sm text-fg-secondary italic">All students are present!</p>
              )}
              {todayAttendance.absentStudents.length > 5 && (
                <span className="text-caption text-fg-tertiary self-center">
                  + {todayAttendance.absentStudents.length - 5} more
                </span>
              )}
            </div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Program Overview */}
        <div className="bg-surface bg-card-gradient border border-border-subtle rounded-2xl p-8 shadow-card space-y-6">
          <div className="flex items-center gap-3">
            <BarChart3 className="w-5 h-5 text-accent-glow" />
            <h3 className="text-h3 font-semibold text-fg-primary uppercase tracking-tight">Program Overview</h3>
          </div>
          
          <div className="space-y-4">
            <div className="flex justify-between items-center p-4 bg-surface-raised rounded-xl border border-border-subtle">
              <p className="text-body text-fg-secondary">Highest Attendance</p>
              <p className="text-body font-bold text-success-fg">{programOverview.highest}</p>
            </div>
            <div className="flex justify-between items-center p-4 bg-surface-raised rounded-xl border border-border-subtle">
              <p className="text-body text-fg-secondary">Lowest Attendance</p>
              <p className="text-body font-bold text-danger-fg">{programOverview.lowest}</p>
            </div>
            <div className="flex justify-between items-center p-4 bg-surface-raised rounded-xl border border-border-subtle">
              <p className="text-body text-fg-secondary">Average Attendance</p>
              <p className="text-body font-bold text-fg-primary tabular-nums">{stats.avgAttendance}%</p>
            </div>
          </div>
        </div>

        {/* Recent Activity */}
        <div className="bg-surface bg-card-gradient border border-border-subtle rounded-2xl p-8 shadow-card space-y-6">
          <div className="flex items-center gap-3">
            <Activity className="w-5 h-5 text-accent-glow" />
            <h3 className="text-h3 font-semibold text-fg-primary uppercase tracking-tight">Recent Activity</h3>
          </div>

          <div className="space-y-1">
            {recentActivity.map((act, i) => (
              <div key={i} className="flex items-center gap-4 py-3 border-b border-border-subtle last:border-0">
                <div className="p-2 rounded-full bg-surface-inset text-accent-glow">
                  <act.icon className="w-4 h-4" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-body-sm text-fg-primary truncate">{act.description}</p>
                  <p className="text-micro text-fg-tertiary">{act.time}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
