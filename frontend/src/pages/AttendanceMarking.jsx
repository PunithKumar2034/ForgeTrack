import React, { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';
import { 
  CheckCircle2, 
  XCircle, 
  Save, 
  Plus, 
  Calendar,
  AlertCircle,
  Loader2
} from 'lucide-react';

const AttendanceMarking = () => {
  const [sessions, setSessions] = useState([]);
  const [selectedSession, setSelectedSession] = useState(null);
  const [students, setStudents] = useState([]);
  const [attendance, setAttendance] = useState({}); // studentId -> boolean
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState(null);

  // New Session State
  const [showNewSession, setShowNewSession] = useState(false);
  const [newSession, setNewSession] = useState({
    topic: '',
    date: new Date().toISOString().split('T')[0],
    month_number: 1,
    session_type: 'offline'
  });

  useEffect(() => {
    fetchInitialData();
  }, []);

  useEffect(() => {
    if (selectedSession) {
      fetchAttendanceForSession(selectedSession.id);
    }
  }, [selectedSession]);

  const fetchInitialData = async () => {
    setLoading(true);
    try {
      // Fetch sessions
      const { data: sessData } = await supabase
        .from('sessions')
        .select('*')
        .order('date', { ascending: false });
      setSessions(sessData || []);
      
      if (sessData?.length > 0) {
        setSelectedSession(sessData[0]);
      }

      // Fetch all active students
      const { data: stuData } = await supabase
        .from('students')
        .select('*')
        .eq('is_active', true)
        .order('usn', { ascending: true });
      setStudents(stuData || []);
    } catch (err) {
      console.error('Error fetching data:', err);
    } finally {
      setLoading(false);
    }
  };

  const fetchAttendanceForSession = async (sessionId) => {
    const { data: attData } = await supabase
      .from('attendance')
      .select('student_id, present')
      .eq('session_id', sessionId);
    
    const attMap = {};
    // Default everyone to false unless record exists
    students.forEach(s => attMap[s.id] = false);
    attData?.forEach(a => {
      attMap[a.student_id] = a.present;
    });
    setAttendance(attMap);
  };

  const toggleAttendance = (studentId) => {
    setAttendance(prev => ({
      ...prev,
      [studentId]: !prev[studentId]
    }));
  };

  const handleSave = async () => {
    if (!selectedSession) return;
    setSaving(true);
    setMessage({ type: 'info', text: 'Saving attendance...' });

    try {
      const records = students.map(student => ({
        student_id: student.id,
        session_id: selectedSession.id,
        present: attendance[student.id] || false,
        marked_by: 'mentor'
      }));

      // Upsert records
      const { error } = await supabase
        .from('attendance')
        .upsert(records, { onConflict: 'student_id,session_id' });

      if (error) throw error;
      setMessage({ type: 'success', text: 'Attendance saved successfully!' });
    } catch (err) {
      console.error('Error saving attendance:', err);
      setMessage({ type: 'error', text: 'Failed to save attendance.' });
    } finally {
      setSaving(false);
      setTimeout(() => setMessage(null), 3000);
    }
  };

  const createSession = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const { data, error } = await supabase
        .from('sessions')
        .insert([newSession])
        .select()
        .single();

      if (error) throw error;
      
      setSessions([data, ...sessions]);
      setSelectedSession(data);
      setShowNewSession(false);
      setMessage({ type: 'success', text: 'Session created!' });
    } catch (err) {
      setMessage({ type: 'error', text: err.message });
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center h-96 space-y-4">
        <Loader2 className="w-10 h-10 animate-spin text-accent-glow" />
        <p className="text-fg-tertiary">Loading session data...</p>
      </div>
    );
  }

  return (
    <div className="space-y-8 pb-20">
      <header className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
        <div>
          <h1 className="text-display-sm text-fg-primary font-bold tracking-tight">Mark Attendance</h1>
          <p className="text-body text-fg-secondary">Select a session and mark student presence.</p>
        </div>

        <div className="flex items-center gap-4 w-full md:w-auto">
          <select 
            className="flex-1 md:w-64 bg-surface border border-border-default rounded-md px-4 py-2.5 text-sm focus:outline-none focus:border-accent-glow"
            value={selectedSession?.id || ''}
            onChange={(e) => setSelectedSession(sessions.find(s => s.id === parseInt(e.target.value)))}
          >
            {sessions.map(s => (
              <option key={s.id} value={s.id}>{s.date} - {s.topic}</option>
            ))}
          </select>
          <button 
            onClick={() => setShowNewSession(true)}
            className="p-2.5 rounded-md bg-surface border border-border-default text-accent-glow hover:bg-accent-glow/10 transition-colors"
          >
            <Plus className="w-5 h-5" />
          </button>
        </div>
      </header>

      {/* Main Grid */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-8">
        
        {/* Student List */}
        <div className="xl:col-span-2 bg-surface border border-border-subtle rounded-2xl overflow-hidden shadow-card">
          <div className="p-6 border-b border-border-subtle bg-surface-raised flex justify-between items-center">
            <h2 className="text-h3 font-semibold text-fg-primary">Students List</h2>
            <div className="flex items-center gap-4 text-xs font-medium uppercase tracking-wider">
              <span className="flex items-center gap-1.5 text-success-fg">
                <CheckCircle2 className="w-4 h-4" /> 
                {Object.values(attendance).filter(Boolean).length} Present
              </span>
              <span className="flex items-center gap-1.5 text-danger-fg">
                <XCircle className="w-4 h-4" /> 
                {students.length - Object.values(attendance).filter(Boolean).length} Absent
              </span>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead>
                <tr className="border-b border-border-subtle text-label text-fg-tertiary">
                  <th className="py-4 px-8 uppercase">Student Info</th>
                  <th className="py-4 px-8 uppercase text-center">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border-subtle">
                {students.map(student => (
                  <tr key={student.id} className="group hover:bg-surface-raised transition-colors">
                    <td className="py-4 px-8">
                      <div className="flex items-center gap-4">
                        <div className={`w-10 h-10 rounded-full flex items-center justify-center border ${attendance[student.id] ? 'bg-success-bg/20 border-success-border/50 text-success-fg' : 'bg-surface-inset border-border-default text-fg-tertiary'}`}>
                          {attendance[student.id] ? <CheckCircle2 className="w-5 h-5" /> : student.name[0]}
                        </div>
                        <div>
                          <p className="text-body-sm font-bold text-fg-primary">{student.name}</p>
                          <p className="text-micro text-fg-tertiary tracking-tighter">{student.usn} • {student.branch_code}</p>
                        </div>
                      </div>
                    </td>
                    <td className="py-4 px-8">
                      <div className="flex justify-center">
                        <button 
                          onClick={() => toggleAttendance(student.id)}
                          className={`
                            px-6 py-2 rounded-full text-xs font-bold uppercase transition-all
                            ${attendance[student.id] 
                              ? 'bg-success-fg text-void shadow-[0_0_15px_rgba(16,185,129,0.3)]' 
                              : 'bg-surface-inset border border-border-default text-fg-tertiary hover:border-danger-border hover:text-danger-fg'}
                          `}
                        >
                          {attendance[student.id] ? 'Present' : 'Absent'}
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Action Panel */}
        <div className="space-y-6">
          {/* Selected Session Info */}
          <div className="bg-surface bg-card-gradient border border-border-subtle rounded-2xl p-6 shadow-card">
            <div className="flex items-center gap-3 mb-6">
              <Calendar className="w-5 h-5 text-accent-glow" />
              <h3 className="text-label text-fg-tertiary uppercase">Session Details</h3>
            </div>
            
            <div className="space-y-4">
              <div>
                <p className="text-display-xs font-bold text-fg-primary">{selectedSession?.topic}</p>
                <p className="text-body-sm text-fg-secondary">{selectedSession?.date}</p>
              </div>
              <div className="flex gap-4">
                <div className="flex-1 bg-surface-inset p-3 rounded-lg border border-border-subtle">
                  <p className="text-micro text-fg-tertiary uppercase">Type</p>
                  <p className="text-body-sm font-semibold capitalize">{selectedSession?.session_type}</p>
                </div>
                <div className="flex-1 bg-surface-inset p-3 rounded-lg border border-border-subtle">
                  <p className="text-micro text-fg-tertiary uppercase">Month</p>
                  <p className="text-body-sm font-semibold">Month {selectedSession?.month_number}</p>
                </div>
              </div>
            </div>

            <button 
              onClick={handleSave}
              disabled={saving}
              className="mt-8 flex items-center justify-center gap-2 w-full bg-fg-primary text-void py-3.5 rounded-md font-bold text-sm hover:bg-[#E5E5E7] disabled:opacity-50 transition-all shadow-raised"
            >
              {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
              Save Attendance
            </button>
          </div>

          {message && (
            <div className={`p-4 rounded-lg flex items-center gap-3 border ${
              message.type === 'success' ? 'bg-success-bg border-success-border text-success-fg' : 
              message.type === 'error' ? 'bg-danger-bg border-danger-border text-danger-fg' : 
              'bg-surface-raised border-border-default text-fg-primary'
            }`}>
              {message.type === 'error' ? <AlertCircle className="w-5 h-5" /> : <CheckCircle2 className="w-5 h-5" />}
              <p className="text-sm font-medium">{message.text}</p>
            </div>
          )}
        </div>
      </div>

      {/* New Session Modal */}
      {showNewSession && (
        <div className="fixed inset-0 bg-void/80 backdrop-blur-md z-[100] flex items-center justify-center p-6">
          <div className="bg-surface border border-border-subtle rounded-2xl w-full max-w-lg shadow-2xl overflow-hidden animate-in fade-in zoom-in duration-200">
            <div className="p-8 border-b border-border-subtle bg-surface-raised flex justify-between items-center">
              <h2 className="text-h2 font-bold text-fg-primary">Create Session</h2>
              <button onClick={() => setShowNewSession(false)} className="text-fg-tertiary hover:text-fg-primary"><XCircle className="w-6 h-6" /></button>
            </div>
            
            <form onSubmit={createSession} className="p-8 space-y-6">
              <div className="space-y-2">
                <label className="text-label text-fg-secondary uppercase">Topic</label>
                <input 
                  required
                  className="w-full bg-surface-inset border border-border-default rounded-md px-4 py-3 text-fg-primary focus:outline-none focus:border-accent-glow"
                  value={newSession.topic}
                  onChange={e => setNewSession({...newSession, topic: e.target.value})}
                  placeholder="e.g. Introduction to React"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <label className="text-label text-fg-secondary uppercase">Date</label>
                  <input 
                    type="date"
                    required
                    className="w-full bg-surface-inset border border-border-default rounded-md px-4 py-3 text-fg-primary focus:outline-none focus:border-accent-glow"
                    value={newSession.date}
                    onChange={e => setNewSession({...newSession, date: e.target.value})}
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-label text-fg-secondary uppercase">Month</label>
                  <input 
                    type="number"
                    min="1"
                    max="12"
                    className="w-full bg-surface-inset border border-border-default rounded-md px-4 py-3 text-fg-primary focus:outline-none focus:border-accent-glow"
                    value={newSession.month_number}
                    onChange={e => setNewSession({...newSession, month_number: parseInt(e.target.value)})}
                  />
                </div>
              </div>

              <button 
                type="submit" 
                disabled={saving}
                className="w-full bg-accent-glow text-void py-4 rounded-md font-bold text-sm hover:opacity-90 disabled:opacity-50 transition-all"
              >
                {saving ? 'Creating...' : 'Create Session'}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default AttendanceMarking;
