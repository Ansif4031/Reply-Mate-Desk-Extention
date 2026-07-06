import React, { useState, useEffect } from 'react';
import { MessageSquare, Sun, Moon, LogOut } from 'lucide-react';
import { useAuth } from '../../hooks/useAuth.js';

export const Header = () => {
  const { user, logout, isAuthenticated } = useAuth();
  const [isDark, setIsDark] = useState(true);

  useEffect(() => {
    // Initial theme set
    const isDarkTheme = document.documentElement.classList.contains('dark');
    setIsDark(isDarkTheme);
  }, []);

  const toggleTheme = () => {
    const html = document.documentElement;
    if (html.classList.contains('dark')) {
      html.classList.remove('dark');
      localStorage.setItem('theme', 'light');
      setIsDark(false);
    } else {
      html.classList.add('dark');
      localStorage.setItem('theme', 'dark');
      setIsDark(true);
    }
  };

  return (
    <header className="flex items-center justify-between px-4 py-3.5 border-b border-slate-100 dark:border-slate-800 bg-white/50 dark:bg-slate-900/50 backdrop-blur-md sticky top-0 z-30">
      <div className="flex items-center gap-2">
        <div className="p-1.5 rounded-xl bg-brand-500 text-white shadow-md shadow-brand-500/20">
          <MessageSquare size={18} />
        </div>
        <span className="font-bold text-sm tracking-tight bg-gradient-to-r from-brand-600 to-blue-400 bg-clip-text text-transparent dark:from-brand-400 dark:to-blue-300">
          Reply Mate Desk
        </span>
      </div>

      <div className="flex items-center gap-2">
        <button
          onClick={toggleTheme}
          className="p-2 rounded-xl text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
          title="Toggle theme"
        >
          {isDark ? <Sun size={16} /> : <Moon size={16} />}
        </button>

        {isAuthenticated && user && (
          <div className="flex items-center gap-2 border-l border-slate-100 dark:border-slate-800 pl-2">
            <img
              src={user.picture}
              alt={user.name}
              className="h-6 w-6 rounded-full ring-2 ring-brand-500/30 object-cover"
            />
            <button
              onClick={logout}
              className="p-2 rounded-xl text-slate-400 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-950/20 transition-all duration-205"
              title="Logout"
            >
              <LogOut size={16} />
            </button>
          </div>
        )}
      </div>
    </header>
  );
};
