import React, { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';
import { 
  BookOpen, 
  Plus, 
  Link as LinkIcon, 
  FileText, 
  Video, 
  Trash2,
  ExternalLink,
  Loader2,
  Calendar,
  Search
} from 'lucide-react';

const MaterialsManager = () => {
  const [sessions, setSessions] = useState([]);
  const [selectedSession, setSelectedSession] = useState(null);
  const [materials, setMaterials] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  
  const [showAdd, setShowAdd] = useState(false);
  const [newMaterial, setNewMaterial] = useState({
    title: '',
    type: 'link',
    url: '',
    description: ''
  });

  useEffect(() => {
    fetchSessions();
  }, []);

  useEffect(() => {
    if (selectedSession) {
      fetchMaterials(selectedSession.id);
    }
  }, [selectedSession]);

  const fetchSessions = async () => {
    setLoading(true);
    const { data } = await supabase.from('sessions').select('*').order('date', { ascending: false });
    setSessions(data || []);
    if (data?.length > 0) setSelectedSession(data[0]);
    setLoading(false);
  };

  const fetchMaterials = async (sessionId) => {
    const { data } = await supabase
      .from('materials')
      .select('*')
      .eq('session_id', sessionId)
      .order('created_at', { ascending: false });
    setMaterials(data || []);
  };

  const handleAddMaterial = async (e) => {
    e.preventDefault();
    if (!selectedSession) return;
    setSaving(true);

    try {
      const { error } = await supabase
        .from('materials')
        .insert([{
          ...newMaterial,
          session_id: selectedSession.id
        }]);

      if (error) throw error;
      
      fetchMaterials(selectedSession.id);
      setShowAdd(false);
      setNewMaterial({ title: '', type: 'link', url: '', description: '' });
    } catch (err) {
      alert(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id) => {
    if (!confirm('Are you sure you want to delete this material?')) return;
    
    await supabase.from('materials').delete().eq('id', id);
    setMaterials(materials.filter(m => m.id !== id));
  };

  const getIcon = (type) => {
    switch (type) {
      case 'video': return <Video className="w-5 h-5" />;
      case 'pdf': return <FileText className="w-5 h-5" />;
      default: return <LinkIcon className="w-5 h-5" />;
    }
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center h-96">
        <Loader2 className="w-10 h-10 animate-spin text-accent-glow" />
      </div>
    );
  }

  return (
    <div className="space-y-10 pb-20">
      <header className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
        <div>
          <h1 className="text-display-sm text-fg-primary font-bold tracking-tight">Class Materials</h1>
          <p className="text-body text-fg-secondary">Manage study links and documents for each session.</p>
        </div>

        <div className="flex items-center gap-4 w-full md:w-auto">
          <div className="relative flex-1 md:w-64">
            <Calendar className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-fg-tertiary" />
            <select 
              className="w-full bg-surface border border-border-default rounded-md pl-10 pr-4 py-2.5 text-sm focus:outline-none focus:border-accent-glow appearance-none"
              value={selectedSession?.id || ''}
              onChange={(e) => setSelectedSession(sessions.find(s => s.id === parseInt(e.target.value)))}
            >
              {sessions.map(s => (
                <option key={s.id} value={s.id}>{s.topic}</option>
              ))}
            </select>
          </div>
          <button 
            onClick={() => setShowAdd(true)}
            className="flex items-center gap-2 px-6 py-2.5 bg-accent-glow text-void rounded-md font-bold text-sm hover:opacity-90 transition-all shadow-raised"
          >
            <Plus className="w-4 h-4" />
            Add Material
          </button>
        </div>
      </header>

      {/* Materials List */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
        {materials.length > 0 ? materials.map(item => (
          <div key={item.id} className="group bg-surface border border-border-subtle rounded-xl p-6 shadow-card hover:border-accent-glow/30 transition-all flex flex-col justify-between">
            <div className="space-y-4">
              <div className="flex justify-between items-start">
                <div className={`p-2.5 rounded-lg bg-surface-raised border border-border-subtle text-accent-glow`}>
                  {getIcon(item.type)}
                </div>
                <button 
                  onClick={() => handleDelete(item.id)}
                  className="p-1.5 rounded-md text-fg-tertiary hover:text-danger-fg hover:bg-danger-bg/10 opacity-0 group-hover:opacity-100 transition-all"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
              
              <div>
                <h3 className="text-h3 font-bold text-fg-primary line-clamp-1">{item.title}</h3>
                <p className="text-body-sm text-fg-secondary mt-2 line-clamp-2">{item.description || 'No description provided.'}</p>
              </div>
            </div>

            <div className="pt-6 mt-6 border-t border-border-subtle flex justify-between items-center">
              <span className="text-micro text-fg-tertiary uppercase font-medium">{item.type}</span>
              <a 
                href={item.url} 
                target="_blank" 
                rel="noopener noreferrer"
                className="flex items-center gap-1.5 text-xs font-bold text-accent-glow hover:underline"
              >
                Open Link <ExternalLink className="w-3 h-3" />
              </a>
            </div>
          </div>
        )) : (
          <div className="col-span-full py-20 text-center bg-surface-raised/30 border border-dashed border-border-subtle rounded-2xl">
            <BookOpen className="w-12 h-12 mx-auto text-fg-tertiary mb-4" />
            <p className="text-fg-secondary italic">No materials uploaded for this session yet.</p>
          </div>
        )}
      </div>

      {/* Add Modal */}
      {showAdd && (
        <div className="fixed inset-0 bg-void/80 backdrop-blur-md z-[100] flex items-center justify-center p-6">
          <div className="bg-surface border border-border-subtle rounded-2xl w-full max-w-lg shadow-2xl overflow-hidden animate-in zoom-in duration-200">
            <div className="p-8 border-b border-border-subtle bg-surface-raised flex justify-between items-center">
              <h2 className="text-h2 font-bold text-fg-primary">Add Resource</h2>
              <button onClick={() => setShowAdd(false)} className="text-fg-tertiary hover:text-fg-primary">
                <Trash2 className="w-6 h-6 rotate-45" /> {/* Close icon substitute */}
              </button>
            </div>
            
            <form onSubmit={handleAddMaterial} className="p-8 space-y-6">
              <div className="space-y-2">
                <label className="text-label text-fg-secondary uppercase">Resource Title</label>
                <input 
                  required
                  className="w-full bg-surface-inset border border-border-default rounded-md px-4 py-3 text-fg-primary focus:outline-none focus:border-accent-glow"
                  value={newMaterial.title}
                  onChange={e => setNewMaterial({...newMaterial, title: e.target.value})}
                  placeholder="e.g. Session 01 - Slide Deck"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <label className="text-label text-fg-secondary uppercase">Resource Type</label>
                  <select 
                    className="w-full bg-surface-inset border border-border-default rounded-md px-4 py-3 text-fg-primary focus:outline-none focus:border-accent-glow"
                    value={newMaterial.type}
                    onChange={e => setNewMaterial({...newMaterial, type: e.target.value})}
                  >
                    <option value="link">Website Link</option>
                    <option value="video">Video URL</option>
                    <option value="pdf">Document (PDF)</option>
                  </select>
                </div>
                <div className="space-y-2">
                  <label className="text-label text-fg-secondary uppercase">URL</label>
                  <input 
                    required
                    type="url"
                    className="w-full bg-surface-inset border border-border-default rounded-md px-4 py-3 text-fg-primary focus:outline-none focus:border-accent-glow"
                    value={newMaterial.url}
                    onChange={e => setNewMaterial({...newMaterial, url: e.target.value})}
                    placeholder="https://..."
                  />
                </div>
              </div>

              <div className="space-y-2">
                <label className="text-label text-fg-secondary uppercase">Description (Optional)</label>
                <textarea 
                  className="w-full bg-surface-inset border border-border-default rounded-md px-4 py-3 text-fg-primary focus:outline-none focus:border-accent-glow h-24 resize-none"
                  value={newMaterial.description}
                  onChange={e => setNewMaterial({...newMaterial, description: e.target.value})}
                  placeholder="What is this resource about?"
                />
              </div>

              <button 
                type="submit" 
                disabled={saving}
                className="w-full bg-fg-primary text-void py-4 rounded-md font-bold text-sm hover:opacity-90 disabled:opacity-50 transition-all flex items-center justify-center gap-2"
              >
                {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" />}
                Add to Session
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default MaterialsManager;
