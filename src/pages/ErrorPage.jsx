import React from 'react';
import { AlertOctagon, RefreshCw, Terminal, HelpCircle } from 'lucide-react';

export const ErrorPage = ({ error, errorInfo, onReset }) => {
  const handleReloadExtension = () => {
    if (typeof chrome !== 'undefined' && chrome.runtime && chrome.runtime.reload) {
      chrome.runtime.reload();
    } else {
      window.location.reload();
    }
  };

  return (
    <div className="flex-1 flex flex-col justify-between p-5 bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-50 transition-colors duration-200 min-h-screen">
      <div className="flex flex-col gap-4 animate-slide-up">
        {/* Error Header */}
        <div className="flex items-center gap-3 p-4 bg-red-500/10 border border-red-500/20 rounded-2xl">
          <div className="p-2 rounded-xl bg-red-500 text-white shadow-lg shadow-red-500/25 shrink-0">
            <AlertOctagon size={24} />
          </div>
          <div>
            <h1 className="text-sm font-bold text-red-600 dark:text-red-400">
              Extension Failed to Initialize
            </h1>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
              A fatal runtime error prevented React from loading correctly.
            </p>
          </div>
        </div>

        {/* Possible Causes */}
        <div className="p-4 bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800/80 rounded-2xl shadow-sm">
          <h2 className="text-xs font-bold text-slate-800 dark:text-slate-200 flex items-center gap-1.5 mb-2">
            <HelpCircle size={14} className="text-brand-500" />
            Potential Causes
          </h2>
          <ul className="text-[11px] text-slate-500 dark:text-slate-400 space-y-1 list-disc list-inside">
            <li>Missing or corrupted assets in the build folder</li>
            <li>Out-of-date manifest reference or service worker failure</li>
            <li>Uncaught runtime exception or third-party extension conflict</li>
          </ul>
        </div>

        {/* Developer Diagnostics */}
        <div className="p-4 bg-slate-900 border border-slate-950 rounded-2xl flex flex-col gap-2">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-bold text-slate-200 flex items-center gap-1.5">
              <Terminal size={13} className="text-brand-400" />
              Diagnostics Log
            </h3>
            <span className="text-[9px] font-semibold uppercase tracking-wider text-red-400 px-1.5 py-0.5 bg-red-950/40 border border-red-900/30 rounded-md">
              Error
            </span>
          </div>
          <div className="text-[10px] font-mono text-slate-300 overflow-x-auto max-h-[140px] whitespace-pre bg-slate-950 p-2.5 rounded-lg border border-slate-800/40 select-text">
            {error?.stack || error?.message || String(error)}
            {errorInfo?.componentStack && `\n\nComponent Stack:\n${errorInfo.componentStack}`}
          </div>
        </div>
      </div>

      {/* Actions */}
      <div className="flex flex-col gap-2 mt-4">
        {onReset && (
          <button
            onClick={onReset}
            className="w-full inline-flex items-center justify-center gap-2 font-medium text-xs rounded-xl px-4 py-2.5 bg-brand-500 hover:bg-brand-600 text-white shadow-lg shadow-brand-500/20 active:scale-95 transition-all duration-200"
          >
            <RefreshCw size={14} />
            <span>Try Again (Reset App State)</span>
          </button>
        )}
        <button
          onClick={handleReloadExtension}
          className="w-full inline-flex items-center justify-center gap-2 font-medium text-xs rounded-xl px-4 py-2.5 border border-slate-200 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-900 text-slate-700 dark:text-slate-200 active:scale-95 transition-all duration-200"
        >
          <RefreshCw size={14} className="animate-spin-slow" />
          <span>Reload Chrome Extension</span>
        </button>
      </div>
    </div>
  );
};
