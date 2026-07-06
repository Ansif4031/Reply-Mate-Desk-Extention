import React from 'react';

export const Input = ({
  label,
  id,
  type = 'text',
  placeholder,
  value,
  onChange,
  error = '',
  disabled = false,
  className = '',
  icon: Icon = null,
  ...props
}) => {
  return (
    <div className={`flex flex-col gap-1 w-full ${className}`}>
      {label && (
        <label htmlFor={id} className="text-xs font-semibold text-slate-500 dark:text-slate-400">
          {label}
        </label>
      )}
      <div className="relative flex items-center">
        {Icon && (
          <div className="absolute left-3.5 text-slate-400 pointer-events-none">
            <Icon size={16} />
          </div>
        )}
        <input
          id={id}
          type={type}
          placeholder={placeholder}
          value={value}
          onChange={onChange}
          disabled={disabled}
          className={`w-full rounded-xl border text-sm transition-all duration-200 focus:outline-none focus:ring-2 disabled:bg-slate-50 disabled:opacity-50 dark:disabled:bg-slate-900
            ${Icon ? 'pl-10' : 'pl-3.5'} pr-3.5 py-2.5
            ${error 
              ? 'border-red-500 focus:border-red-500 focus:ring-red-100 dark:focus:ring-red-950/20' 
              : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 focus:border-brand-500 focus:ring-brand-500/10'
            }`}
          {...props}
        />
      </div>
      {error && (
        <span className="text-[11px] text-red-500 mt-0.5 ml-1">
          {error}
        </span>
      )}
    </div>
  );
};
