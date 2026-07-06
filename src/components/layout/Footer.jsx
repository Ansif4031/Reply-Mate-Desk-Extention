import React from 'react';
import { Shield } from 'lucide-react';

export const Footer = () => {
  return (
    <footer className="mt-auto px-4 py-3 text-center border-t border-slate-100 dark:border-slate-800 bg-white/30 dark:bg-slate-900/30">
      <div className="flex items-center justify-center gap-1.5 text-[10px] font-medium text-slate-400 dark:text-slate-500">
        <Shield size={11} className="text-emerald-500" />
        <span>Secure Local Storage &bull; v1.0.0</span>
      </div>
    </footer>
  );
};
