import React from 'react';
import { Inbox } from 'lucide-react';
import { Button } from './Button.jsx';

export const Empty = ({
  title = 'No Data',
  description = 'There is nothing to display here yet.',
  icon: Icon = Inbox,
  onAction = null,
  actionText = 'Get Started',
  className = ''
}) => {
  return (
    <div className={`flex flex-col items-center justify-center text-center p-6 rounded-2xl w-full ${className}`}>
      <div className="p-3.5 rounded-full bg-slate-100 dark:bg-slate-900 text-slate-400 dark:text-slate-500 mb-3.5">
        <Icon size={24} />
      </div>
      <h3 className="text-sm font-semibold text-slate-800 dark:text-slate-200">{title}</h3>
      <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 mb-4.5 max-w-[240px] leading-relaxed">
        {description}
      </p>
      {onAction && (
        <Button size="sm" variant="secondary" onClick={onAction}>
          {actionText}
        </Button>
      )}
    </div>
  );
};
