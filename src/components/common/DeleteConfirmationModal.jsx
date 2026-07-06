import React from 'react';
import { AlertTriangle, X } from 'lucide-react';
import { Button } from './Button.jsx';
import { Card } from './Card.jsx';

export const DeleteConfirmationModal = ({ isOpen, onClose, onDelete }) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-fade-in">
      <Card className="w-full max-w-sm p-5 shadow-2xl relative border border-slate-200/50 dark:border-slate-800 bg-white dark:bg-slate-900">
        
        {/* Close Button */}
        <button
          onClick={onClose}
          className="absolute top-4 right-4 text-slate-400 hover:text-slate-650 dark:hover:text-slate-205 transition-colors"
          aria-label="Cancel"
        >
          <X size={16} />
        </button>

        <div className="flex gap-4 items-start mt-1">
          <div className="p-3.5 rounded-xl bg-red-500/10 text-red-500 shrink-0">
            <AlertTriangle size={20} />
          </div>
          <div>
            <h2 className="text-sm font-bold text-slate-800 dark:text-slate-100">
              Remove Website Configuration?
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-2 leading-relaxed">
              This will remove the ReplyMate Assistant from this website and delete all saved configuration.
            </p>
          </div>
        </div>

        <div className="flex items-center justify-end gap-2.5 mt-6 border-t border-slate-100 dark:border-slate-800/80 pt-4">
          <Button
            onClick={onClose}
            variant="outline"
            size="sm"
            className="py-1.5 px-4 text-xs font-semibold"
          >
            Cancel
          </Button>
          <Button
            onClick={onDelete}
            size="sm"
            className="py-1.5 px-4 text-xs font-semibold bg-red-500 hover:bg-red-600 text-white shadow-md shadow-red-550/20 focus:ring-red-500"
          >
            Delete
          </Button>
        </div>
      </Card>
    </div>
  );
};
