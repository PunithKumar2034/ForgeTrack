import React from 'react';
import { useNavigate } from 'react-router-dom';
import { ShieldAlert, ArrowLeft } from 'lucide-react';

const Forbidden = () => {
  const navigate = useNavigate();

  return (
    <div className="app-main flex items-center justify-center min-h-screen bg-void text-fg-primary p-6">
      <div className="max-w-md w-full text-center space-y-8 bg-surface bg-card-gradient border border-border-subtle rounded-2xl p-10 shadow-raised">
        <div className="inline-flex items-center justify-center w-20 h-20 rounded-full bg-danger-bg border border-danger-border text-danger-fg animate-pulse">
          <ShieldAlert className="w-10 h-10" />
        </div>
        
        <div className="space-y-3">
          <h1 className="text-display-sm font-bold">Access Denied</h1>
          <p className="text-body text-fg-secondary">
            You don't have the required permissions to view this page. This area is restricted based on your role.
          </p>
        </div>

        <button 
          onClick={() => navigate(-1)}
          className="inline-flex items-center gap-2 bg-fg-primary text-void px-6 py-3 rounded-md font-bold text-sm hover:bg-[#E5E5E7] transition-all"
        >
          <ArrowLeft className="w-4 h-4" />
          Go Back
        </button>
      </div>
    </div>
  );
};

export default Forbidden;
