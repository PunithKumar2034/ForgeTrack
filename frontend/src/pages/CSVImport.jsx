import React, { useState, useEffect } from 'react';
import Papa from 'papaparse';
import { supabase } from '../lib/supabase';
import { 
  Upload, 
  FileText, 
  CheckCircle2, 
  AlertCircle, 
  ArrowRight,
  Database,
  History,
  Loader2,
  X
} from 'lucide-react';

const CSVImport = () => {
  const [file, setFile] = useState(null);
  const [parsing, setParsing] = useState(false);
  const [preview, setPreview] = useState(null);
  const [mapping, setMapping] = useState({
    usn: '',
    status: ''
  });
  const [sessions, setSessions] = useState([]);
  const [selectedSession, setSelectedSession] = useState(null);
  const [importing, setImporting] = useState(false);
  const [results, setResults] = useState(null);
  const [history, setHistory] = useState([]);

  useEffect(() => {
    fetchMetadata();
  }, []);

  const fetchMetadata = async () => {
    const { data: sessData } = await supabase.from('sessions').select('*').order('date', { ascending: false });
    setSessions(sessData || []);
    if (sessData?.length > 0) setSelectedSession(sessData[0]);

    const { data: logData } = await supabase.from('import_log').select('*').order('uploaded_at', { ascending: false }).limit(5);
    setHistory(logData || []);
  };

  const handleFileUpload = (e) => {
    const selectedFile = e.target.files[0];
    if (!selectedFile) return;

    setFile(selectedFile);
    setParsing(true);

    Papa.parse(selectedFile, {
      header: true,
      skipEmptyLines: true,
      complete: (results) => {
        setPreview(results.data.slice(0, 5));
        setParsing(false);
        
        // Auto-detect columns
        const cols = results.meta.fields;
        const usnCol = cols.find(c => c.toLowerCase().includes('usn') || c.toLowerCase().includes('id'));
        const statusCol = cols.find(c => c.toLowerCase().includes('status') || c.toLowerCase().includes('attendance') || c.toLowerCase().includes('present'));
        
        setMapping({
          usn: usnCol || '',
          status: statusCol || ''
        });
      }
    });
  };

  const handleImport = async () => {
    if (!selectedSession || !file || !mapping.usn) return;
    setImporting(true);
    setResults(null);

    Papa.parse(file, {
      header: true,
      skipEmptyLines: true,
      complete: async (csvResults) => {
        try {
          const rows = csvResults.data;
          
          // 1. Log the import start
          const { data: logEntry } = await supabase
            .from('import_log')
            .insert([{
              filename: file.name,
              uploaded_by: 'mentor',
              total_rows: rows.length,
              imported_rows: 0,
              skipped_rows: 0,
              status: 'processing'
            }])
            .select()
            .single();

          // 2. Fetch all students to map USN -> ID
          const { data: studentMap } = await supabase.from('students').select('id, usn');
          const usnToId = {};
          studentMap.forEach(s => usnToId[s.usn.trim().toUpperCase()] = s.id);

          // 3. Process records
          const attendanceRecords = [];
          let skipped = 0;

          rows.forEach(row => {
            const usn = row[mapping.usn]?.trim().toUpperCase();
            const statusRaw = row[mapping.status]?.toLowerCase() || '';
            const isPresent = statusRaw.includes('p') || statusRaw.includes('1') || statusRaw.includes('yes') || statusRaw.includes('present');
            
            const studentId = usnToId[usn];
            if (studentId) {
              attendanceRecords.push({
                student_id: studentId,
                session_id: selectedSession.id,
                present: isPresent,
                import_id: logEntry.id,
                marked_by: 'csv_import'
              });
            } else {
              skipped++;
            }
          });

          // 4. Upsert records in batches
          if (attendanceRecords.length > 0) {
            const { error: upsertError } = await supabase
              .from('attendance')
              .upsert(attendanceRecords, { onConflict: 'student_id,session_id' });
            
            if (upsertError) throw upsertError;
          }

          // 5. Update log
          await supabase
            .from('import_log')
            .update({
              imported_rows: attendanceRecords.length,
              skipped_rows: skipped,
              status: 'completed'
            })
            .eq('id', logEntry.id);

          setResults({
            total: rows.length,
            success: attendanceRecords.length,
            skipped
          });
          fetchMetadata(); // Refresh history
        } catch (err) {
          console.error('Import error:', err);
          setResults({ error: err.message });
        } finally {
          setImporting(false);
        }
      }
    });
  };

  return (
    <div className="space-y-10 pb-20">
      <header>
        <h1 className="text-display-sm text-fg-primary font-bold tracking-tight">CSV Import Agent</h1>
        <p className="text-body text-fg-secondary">Bulk import student attendance using CSV files.</p>
      </header>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        
        {/* Upload Area */}
        <div className="lg:col-span-2 space-y-6">
          {!file ? (
            <div className="bg-surface border-2 border-dashed border-border-default rounded-2xl p-16 flex flex-col items-center justify-center text-center space-y-6 hover:border-accent-glow/50 transition-all group">
              <div className="w-20 h-20 rounded-full bg-surface-raised flex items-center justify-center text-fg-tertiary group-hover:text-accent-glow transition-colors">
                <Upload className="w-10 h-10" />
              </div>
              <div>
                <h3 className="text-h3 font-bold text-fg-primary">Upload Attendance Sheet</h3>
                <p className="text-body text-fg-secondary mt-2">Drag and drop your .csv file here, or click to browse</p>
              </div>
              <input 
                type="file" 
                accept=".csv" 
                onChange={handleFileUpload}
                className="hidden" 
                id="csv-upload" 
              />
              <label 
                htmlFor="csv-upload"
                className="px-8 py-3 bg-fg-primary text-void rounded-md font-bold text-sm cursor-pointer hover:bg-[#E5E5E7] transition-all"
              >
                Select CSV File
              </label>
            </div>
          ) : (
            <div className="bg-surface border border-border-subtle rounded-2xl overflow-hidden shadow-card animate-in slide-in-from-bottom-4 duration-300">
              <div className="p-6 border-b border-border-subtle bg-surface-raised flex justify-between items-center">
                <div className="flex items-center gap-4">
                  <FileText className="w-6 h-6 text-accent-glow" />
                  <div>
                    <p className="text-body-sm font-bold text-fg-primary">{file.name}</p>
                    <p className="text-micro text-fg-tertiary uppercase">{(file.size / 1024).toFixed(1)} KB • CSV Document</p>
                  </div>
                </div>
                <button onClick={() => { setFile(null); setPreview(null); }} className="text-fg-tertiary hover:text-danger-fg transition-colors">
                  <X className="w-5 h-5" />
                </button>
              </div>

              {parsing ? (
                <div className="p-20 flex flex-col items-center gap-4">
                  <Loader2 className="w-8 h-8 animate-spin text-accent-glow" />
                  <p className="text-fg-tertiary">Parsing file content...</p>
                </div>
              ) : preview && (
                <div className="p-8 space-y-8">
                  {/* Column Mapping */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                    <div className="space-y-4">
                      <div className="flex items-center gap-2 text-label text-fg-tertiary uppercase">
                        <Database className="w-4 h-4" /> Column Mapping
                      </div>
                      <div className="space-y-4">
                        <div>
                          <label className="text-xs text-fg-secondary mb-1 block">Student USN/ID Column</label>
                          <select 
                            className="w-full bg-surface-inset border border-border-default rounded-md px-3 py-2 text-sm focus:border-accent-glow outline-none"
                            value={mapping.usn}
                            onChange={e => setMapping({...mapping, usn: e.target.value})}
                          >
                            <option value="">Select Column</option>
                            {Object.keys(preview[0] || {}).map(k => <option key={k} value={k}>{k}</option>)}
                          </select>
                        </div>
                        <div>
                          <label className="text-xs text-fg-secondary mb-1 block">Attendance Status Column</label>
                          <select 
                            className="w-full bg-surface-inset border border-border-default rounded-md px-3 py-2 text-sm focus:border-accent-glow outline-none"
                            value={mapping.status}
                            onChange={e => setMapping({...mapping, status: e.target.value})}
                          >
                            <option value="">Select Column</option>
                            {Object.keys(preview[0] || {}).map(k => <option key={k} value={k}>{k}</option>)}
                          </select>
                        </div>
                      </div>
                    </div>

                    <div className="space-y-4">
                      <div className="flex items-center gap-2 text-label text-fg-tertiary uppercase">
                        <CheckCircle2 className="w-4 h-4" /> Data Preview (First 5 rows)
                      </div>
                      <div className="bg-surface-inset rounded-lg overflow-hidden border border-border-subtle">
                        <table className="w-full text-left text-micro">
                          <thead className="bg-void/20 border-b border-border-subtle">
                            <tr>
                              <th className="p-2 truncate">{mapping.usn || 'USN'}</th>
                              <th className="p-2 truncate">{mapping.status || 'Status'}</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-border-subtle">
                            {preview.map((row, i) => (
                              <tr key={i}>
                                <td className="p-2 text-fg-primary">{row[mapping.usn] || '-'}</td>
                                <td className="p-2 text-fg-secondary">{row[mapping.status] || '-'}</td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  </div>

                  <div className="pt-6 border-t border-border-subtle flex flex-col md:flex-row justify-between items-center gap-6">
                    <div className="flex items-center gap-4">
                      <div className="bg-surface-raised px-4 py-2 rounded-md border border-border-subtle">
                        <p className="text-micro text-fg-tertiary uppercase">Target Session</p>
                        <select 
                          className="bg-transparent text-body-sm font-bold text-fg-primary outline-none mt-1"
                          value={selectedSession?.id || ''}
                          onChange={e => setSelectedSession(sessions.find(s => s.id === parseInt(e.target.value)))}
                        >
                          {sessions.map(s => <option key={s.id} value={s.id}>{s.date} - {s.topic}</option>)}
                        </select>
                      </div>
                      <ArrowRight className="w-5 h-5 text-fg-tertiary" />
                      <div className="bg-accent-glow/10 px-4 py-2 rounded-md border border-accent-glow/20">
                        <p className="text-micro text-accent-glow uppercase">Action</p>
                        <p className="text-body-sm font-bold text-accent-glow mt-1">Bulk Attendance Upsert</p>
                      </div>
                    </div>

                    <button 
                      onClick={handleImport}
                      disabled={importing || !mapping.usn}
                      className="w-full md:w-auto px-10 py-3.5 bg-fg-primary text-void rounded-md font-bold text-sm hover:bg-[#E5E5E7] disabled:opacity-50 transition-all flex items-center justify-center gap-2"
                    >
                      {importing ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                      Start Import Processing
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}

          {results && (
            <div className={`p-8 rounded-2xl border flex items-start gap-6 animate-in slide-in-from-top-4 duration-300 ${
              results.error ? 'bg-danger-bg/20 border-danger-border text-danger-fg' : 'bg-success-bg/20 border-success-border text-success-fg'
            }`}>
              {results.error ? <AlertCircle className="w-8 h-8 shrink-0" /> : <CheckCircle2 className="w-8 h-8 shrink-0" />}
              <div className="space-y-2">
                <h3 className="text-h3 font-bold">{results.error ? 'Import Failed' : 'Import Successful!'}</h3>
                {results.error ? (
                  <p className="text-body-sm">{results.error}</p>
                ) : (
                  <p className="text-body-sm">
                    Processed <strong>{results.total}</strong> rows. 
                    <strong>{results.success}</strong> records were successfully matched and updated. 
                    <strong>{results.skipped}</strong> USNs were not found in the system.
                  </p>
                )}
              </div>
            </div>
          )}
        </div>

        {/* History / Info */}
        <div className="space-y-6">
          <div className="bg-surface border border-border-subtle rounded-2xl p-6 shadow-card">
            <div className="flex items-center gap-3 mb-6">
              <History className="w-5 h-5 text-accent-glow" />
              <h3 className="text-label text-fg-tertiary uppercase tracking-wider">Recent Imports</h3>
            </div>
            
            <div className="space-y-4">
              {history.length > 0 ? history.map(log => (
                <div key={log.id} className="p-3 rounded-lg bg-surface-raised border border-border-subtle group">
                  <div className="flex justify-between items-start mb-1">
                    <p className="text-body-sm font-bold text-fg-primary truncate">{log.filename}</p>
                    <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded uppercase ${
                      log.status === 'completed' ? 'bg-success-fg/10 text-success-fg' : 'bg-warning-fg/10 text-warning-fg'
                    }`}>
                      {log.status}
                    </span>
                  </div>
                  <p className="text-micro text-fg-tertiary">
                    {new Date(log.uploaded_at).toLocaleDateString()} • {log.imported_rows}/{log.total_rows} records
                  </p>
                </div>
              )) : (
                <p className="text-body-sm text-fg-secondary italic">No import history found.</p>
              )}
            </div>
          </div>

          <div className="bg-accent-glow/5 border border-accent-glow/20 rounded-2xl p-6 space-y-4">
            <h4 className="text-body-sm font-bold text-accent-glow">Pro Tip: Data Mapping</h4>
            <p className="text-micro text-fg-secondary leading-relaxed">
              Ensure your CSV has a column with student USNs (e.g., 4SH24CS001). 
              The system will automatically detect the attendance status if the column 
              contains words like "Present", "P", "1", or "Yes".
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default CSVImport;
