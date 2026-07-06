import React from 'react';

export const Card = ({
  children,
  className = '',
  hoverEffect = false,
  glass = false,
  ...props
}) => {
  const baseStyle = 'rounded-2xl border transition-all duration-300';
  
  const glassStyle = 'bg-white/70 dark:bg-slate-900/70 backdrop-blur-md border-white/20 dark:border-slate-800/40 shadow-xl shadow-slate-100/50 dark:shadow-none';
  const defaultStyle = 'bg-white border-slate-100 shadow-md shadow-slate-100/40 dark:bg-slate-900 dark:border-slate-800 dark:shadow-none';
  
  const hoverStyle = hoverEffect 
    ? 'hover:-translate-y-0.5 hover:shadow-lg dark:hover:border-slate-700' 
    : '';

  return (
    <div
      className={`${baseStyle} ${glass ? glassStyle : defaultStyle} ${hoverStyle} ${className}`}
      {...props}
    >
      {children}
    </div>
  );
};
