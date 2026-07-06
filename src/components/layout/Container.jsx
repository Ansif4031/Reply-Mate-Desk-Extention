import React from 'react';

export const Container = ({ children, className = '' }) => {
  return (
    <div className={`flex flex-col min-h-screen w-full bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-50 transition-colors duration-200 ${className}`}>
      {children}
    </div>
  );
};
