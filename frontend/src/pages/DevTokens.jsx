import React from 'react';

const DevTokens = () => {
  return (
    <div className="app-main p-8 md:p-12">
      <div className="max-w-4xl mx-auto space-y-12">
        <header>
          <h1 className="text-display-hero text-fg-primary">Design Tokens</h1>
          <p className="text-body-lg text-fg-secondary mt-4">Verification page for ForgeTrack Design System</p>
        </header>

        <section className="space-y-6">
          <h2 className="text-label text-fg-tertiary">Surfaces & Cards</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="bg-surface bg-card-gradient rounded-xl p-8 shadow-card border border-border-subtle">
              <h3 className="text-h3 text-fg-primary mb-4">Default Card</h3>
              <p className="text-body text-fg-secondary">
                This is a standard glass-surface card floating on the void.
              </p>
            </div>
            
            <div className="bg-surface-raised bg-card-gradient rounded-2xl p-10 shadow-raised border border-border-default">
              <h3 className="text-display-sm text-fg-primary mb-4">Hero Card</h3>
              <p className="text-body-lg text-fg-secondary">
                A more prominent raised surface for hero metrics or primary actions.
              </p>
            </div>
          </div>
        </section>

        <section className="space-y-6">
          <h2 className="text-label text-fg-tertiary">Interactive Elements</h2>
          <div className="flex flex-wrap gap-6 items-end">
            <div className="space-y-2">
              <label className="text-label text-fg-secondary">Primary Button</label>
              <button className="flex items-center justify-center bg-fg-primary text-void px-5 py-3 rounded-md font-medium text-sm hover:bg-[#E5E5E7] transition-colors">
                Action Button
              </button>
            </div>

            <div className="space-y-2">
              <label className="text-label text-fg-secondary">Secondary Button</label>
              <button className="flex items-center justify-center bg-surface-raised text-fg-primary px-5 py-3 rounded-md border border-border-default hover:bg-surface transition-colors">
                Cancel
              </button>
            </div>

            <div className="space-y-2 w-full max-w-xs">
              <label className="text-label text-fg-secondary">Input Field</label>
              <input 
                type="text" 
                placeholder="Enter USN..." 
                className="w-full bg-surface-inset border border-border-default rounded-md px-4 py-3 text-fg-primary text-sm focus:outline-none focus:border-accent-glow focus:ring-4 focus:ring-accent-glow/20 transition-all placeholder:text-fg-tertiary"
              />
            </div>
          </div>
        </section>

        <section className="space-y-6">
          <h2 className="text-label text-fg-tertiary">Status & Typography</h2>
          <div className="flex flex-wrap gap-4 items-center">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-success-bg text-success-fg border border-success-border text-xs font-semibold tabular-nums">
              <span className="w-1.5 h-1.5 rounded-full bg-success-fg shadow-[0_0_8px_rgba(16,185,129,0.5)]"></span>
              Present
            </span>
            
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-danger-bg text-danger-fg border border-danger-border text-xs font-semibold tabular-nums">
              <span className="w-1.5 h-1.5 rounded-full bg-danger-fg shadow-[0_0_8px_rgba(244,63,94,0.5)]"></span>
              Absent
            </span>

            <span className="text-display-md text-fg-primary tabular-nums ml-8">84.2%</span>
            <span className="text-mono text-fg-tertiary tracking-tighter">4SH24CS001</span>
          </div>
        </section>
      </div>
    </div>
  );
};

export default DevTokens;
