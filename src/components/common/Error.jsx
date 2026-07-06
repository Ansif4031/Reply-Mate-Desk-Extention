import React from 'react';
import { AlertCircle } from 'lucide-react';
import { Button } from './Button.jsx';

export const Error = ({
  message = 'Something went wrong',
  onRetry = null,
  retryText = 'Try Again',
  className = ''
}) => {
  return (
    <div className={`flex flex-col items-center justify-center text-center p-6 bg-red-50/50 dark:bg-red-950/10 border border-red-100 dark:border-red-900/20 rounded-2xl w-full ${className}`}>
      <div className="p-2.5 rounded-full bg-red-100 dark:bg-red-950 text-red-600 dark:text-red-400 mb-3">
        <AlertCircle size={22} />
      </div>
      <h3 className="text-sm font-semibold text-slate-800 dark:text-slate-200">Error Occurred</h3>
      <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 mb-4 max-w-[240px] leading-relaxed">
        {message}
      </p>
      {onRetry && (
        <Button size="sm" variant="danger" onClick={onRetry}>
          {retryText}
        </Button>
      )}
    </div>
  );
};
