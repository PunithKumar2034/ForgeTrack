import React, { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';
import { Search, ChevronLeft, ChevronRight, User, AlertCircle, Calendar, CheckCircle2, XCircle } from 'lucide-react';

const StudentHistory = () => {
  const [students, setStudents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [selectedStudent, setSelectedStudent] = useState(null);
  const [studentDetails, setStudentDetails] = useState(null);
  const ITEMS_PER_PAGE = 10;

  useEffect(() => {
    fetchStudents();
  }, [page, searchQuery]);

  const fetchStudents = async () => {
    setLoading(true);
    let query = supabase
      .from('students')
      .select('*', { count: 'exact' });

    if (searchQuery) {
      query = query.or(`name.ilike.%${searchQuery}%,usn.ilike.%${searchQuery}%`);
    }

    const from = (page - 1) * ITEMS_PER_PAGE;
    const to = from + ITEMS_PER_PAGE - 1;

    query = query.order('usn', { ascending: true }).range(from, to);

    const { data, count, error } = await query;
    
    if (!error && data) {
      // Calculate attendance for these students
      // In a real production app, this would be a Postgres View or RPC to avoid N+1
      const studentIds = data.map(s => s.id);
      
      if (studentIds.length > 0) {
        const { data: attendanceData } = await supabase
          .from('attendance')
          .select('student_id, present')
          .in('student_id', studentIds);

        const studentsWithStats = data.map(student => {
          const studentAttendance = attendanceData?.filter(a => a.student_id === student.id) || [];
          const total = studentAttendance.length;
          const present = studentAttendance.filter(a => a.present).length;
          const percentage = total > 0 ? ((present / total) * 100).toFixed(1) : 0;
          
          return {
            ...student,
            attendancePercentage: percentage,
            totalSessions: total,
            presentSessions: present
          };
        });
        
        setStudents(studentsWithStats);
        setTotalPages(Math.ceil((count || 0) / ITEMS_PER_PAGE));
      } else {
        setStudents([]);
        setTotalPages(0);
      }
    }
    setLoading(false);
  };

  const openStudentDetails = async (student) => {
    setSelectedStudent(student);
    
    // Fetch detailed attendance history
    const { data: attendanceHistory } = await supabase
      .from('attendance')
      .select('present, marked_at, sessions(topic, date)')
      .eq('student_id', student.id)
      .order('marked_at', { ascending: false });

    setStudentDetails(attendanceHistory || []);
  };

  return (
    <div className="space-y-8">
      {/* Header & Controls */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h1 className="text-display-sm text-fg-primary font-bold">Student History</h1>
          <p className="text-body text-fg-secondary">View detailed attendance records and student profiles.</p>
        </div>

        <div className="relative w-full md:w-80">
          <Search className="w-5 h-5 absolute left-3 top-1/2 -translate-y-1/2 text-fg-tertiary" />
          <input
            type="text"
            placeholder="Search by name or USN..."
            className="w-full bg-surface-inset border border-border-default rounded-md pl-10 pr-4 py-2 text-sm text-fg-primary focus:outline-none focus:border-accent-glow transition-colors"
            value={searchQuery}
            onChange={(e) => {
              setSearchQuery(e.target.value);
              setPage(1); // Reset to page 1 on search
            }}
          />
        </div>
      </div>

      {/* Main Content Area */}
      <div className="flex flex-col lg:flex-row gap-6">
        
        {/* Table Container */}
        <div className={`bg-surface border border-border-subtle rounded-xl overflow-hidden shadow-card transition-all duration-300 ${selectedStudent ? 'lg:w-2/3' : 'w-full'}`}>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-surface-raised border-b border-border-subtle">
                  <th className="py-4 px-6 text-label text-fg-tertiary uppercase tracking-wider">Student</th>
                  <th className="py-4 px-6 text-label text-fg-tertiary uppercase tracking-wider">Branch</th>
                  <th className="py-4 px-6 text-label text-fg-tertiary uppercase tracking-wider">Attendance</th>
                  <th className="py-4 px-6 text-label text-fg-tertiary uppercase tracking-wider">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border-subtle">
                {loading ? (
                  Array.from({ length: 5 }).map((_, i) => (
                    <tr key={i} className="animate-pulse">
                      <td className="py-4 px-6"><div className="h-4 bg-surface-raised rounded w-3/4"></div></td>
                      <td className="py-4 px-6"><div className="h-4 bg-surface-raised rounded w-1/2"></div></td>
                      <td className="py-4 px-6"><div className="h-4 bg-surface-raised rounded w-1/2"></div></td>
                      <td className="py-4 px-6"><div className="h-6 bg-surface-raised rounded-full w-16"></div></td>
                    </tr>
                  ))
                ) : students.length > 0 ? (
                  students.map(student => (
                    <tr 
                      key={student.id} 
                      onClick={() => openStudentDetails(student)}
                      className={`hover:bg-surface-raised cursor-pointer transition-colors ${selectedStudent?.id === student.id ? 'bg-surface-raised border-l-2 border-l-accent-glow' : ''}`}
                    >
                      <td className="py-4 px-6">
                        <div className="flex items-center gap-3">
                          <div className="w-8 h-8 rounded-full bg-surface-inset flex items-center justify-center text-fg-tertiary">
                            <User className="w-4 h-4" />
                          </div>
                          <div>
                            <p className="text-body-sm font-semibold text-fg-primary">{student.name}</p>
                            <p className="text-micro text-fg-tertiary tracking-tighter">{student.usn}</p>
                          </div>
                        </div>
                      </td>
                      <td className="py-4 px-6 text-body-sm text-fg-secondary">{student.branch_code}</td>
                      <td className="py-4 px-6">
                        <div className="flex items-center gap-2">
                          <span className={`text-body-sm font-semibold tabular-nums ${
                            parseFloat(student.attendancePercentage) >= 80 ? 'text-success-fg' : 
                            parseFloat(student.attendancePercentage) >= 60 ? 'text-warning-fg' : 'text-danger-fg'
                          }`}>
                            {student.attendancePercentage}%
                          </span>
                        </div>
                      </td>
                      <td className="py-4 px-6">
                        {student.is_active ? (
                          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-success-bg/20 text-success-fg border border-success-border/30 text-xs font-semibold">
                            Active
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-danger-bg/20 text-danger-fg border border-danger-border/30 text-xs font-semibold">
                            Inactive
                          </span>
                        )}
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan="4" className="py-12 text-center text-fg-secondary">
                      <AlertCircle className="w-8 h-8 mx-auto mb-3 text-fg-tertiary" />
                      <p>No students found matching your criteria.</p>
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          {/* Pagination */}
          {!loading && totalPages > 1 && (
            <div className="flex items-center justify-between px-6 py-4 border-t border-border-subtle bg-surface-raised/50">
              <p className="text-body-sm text-fg-tertiary">
                Page <span className="text-fg-primary font-medium">{page}</span> of <span className="text-fg-primary font-medium">{totalPages}</span>
              </p>
              <div className="flex gap-2">
                <button 
                  onClick={() => setPage(p => Math.max(1, p - 1))}
                  disabled={page === 1}
                  className="p-1.5 rounded-md bg-surface border border-border-default text-fg-secondary disabled:opacity-50 disabled:cursor-not-allowed hover:text-fg-primary"
                >
                  <ChevronLeft className="w-5 h-5" />
                </button>
                <button 
                  onClick={() => setPage(p => Math.min(totalPages, p + 1))}
                  disabled={page === totalPages}
                  className="p-1.5 rounded-md bg-surface border border-border-default text-fg-secondary disabled:opacity-50 disabled:cursor-not-allowed hover:text-fg-primary"
                >
                  <ChevronRight className="w-5 h-5" />
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Details Panel */}
        {selectedStudent && (
          <div className="lg:w-1/3 bg-surface bg-card-gradient border border-border-subtle rounded-xl shadow-card flex flex-col h-[calc(100vh-200px)] sticky top-8">
            <div className="p-6 border-b border-border-subtle relative">
              <button 
                onClick={() => setSelectedStudent(null)}
                className="absolute top-4 right-4 p-1.5 rounded-md hover:bg-surface-inset text-fg-tertiary"
              >
                <XCircle className="w-5 h-5" />
              </button>
              <div className="w-16 h-16 rounded-2xl bg-surface-raised border border-border-default flex items-center justify-center text-accent-glow mb-4">
                <User className="w-8 h-8" />
              </div>
              <h2 className="text-h2 text-fg-primary">{selectedStudent.name}</h2>
              <p className="text-mono text-fg-tertiary tracking-tighter mt-1">{selectedStudent.usn}</p>
              
              <div className="grid grid-cols-2 gap-4 mt-6">
                <div className="bg-surface-inset rounded-lg p-3 border border-border-subtle">
                  <p className="text-label text-fg-tertiary uppercase">Attendance</p>
                  <p className="text-h3 font-bold text-fg-primary mt-1">{selectedStudent.attendancePercentage}%</p>
                </div>
                <div className="bg-surface-inset rounded-lg p-3 border border-border-subtle">
                  <p className="text-label text-fg-tertiary uppercase">Classes</p>
                  <p className="text-h3 font-bold text-fg-primary mt-1">{selectedStudent.presentSessions}/{selectedStudent.totalSessions}</p>
                </div>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto custom-scrollbar p-6 space-y-4">
              <h3 className="text-label text-fg-tertiary uppercase">Recent Sessions</h3>
              {studentDetails === null ? (
                <div className="flex justify-center py-8">
                  <div className="w-6 h-6 border-2 border-accent-glow border-t-transparent rounded-full animate-spin"></div>
                </div>
              ) : studentDetails.length > 0 ? (
                <div className="space-y-3">
                  {studentDetails.map((record, idx) => (
                    <div key={idx} className="flex items-start gap-3 p-3 rounded-lg bg-surface-raised border border-border-subtle">
                      <div className="mt-0.5">
                        {record.present ? (
                          <CheckCircle2 className="w-4 h-4 text-success-fg" />
                        ) : (
                          <XCircle className="w-4 h-4 text-danger-fg" />
                        )}
                      </div>
                      <div>
                        <p className="text-body-sm text-fg-primary line-clamp-1">{record.sessions.topic}</p>
                        <div className="flex items-center gap-2 mt-1">
                          <Calendar className="w-3 h-3 text-fg-tertiary" />
                          <p className="text-micro text-fg-tertiary">{record.sessions.date}</p>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-body-sm text-fg-secondary italic text-center py-4">No attendance records found.</p>
              )}
            </div>
          </div>
        )}

      </div>
    </div>
  );
};

export default StudentHistory;
