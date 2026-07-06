import React from 'react';
import { ArrowRight, MessageSquare, AlertCircle } from 'lucide-react';
import { useAuth } from '../../hooks/useAuth.js';
import { Button } from '../../components/common/Button.jsx';
import { Card } from '../../components/common/Card.jsx';

const GoogleIcon = () => (
  <svg className="h-4.5 w-4.5 shrink-0" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
    <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4"/>
    <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853"/>
    <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z" fill="#FBBC05"/>
    <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z" fill="#EA4335"/>
  </svg>
);

export const LoginPage = () => {
  const { login, chromeProfile, isLoading, error } = useAuth();

  const handleLogin = async () => {
    await login();
  };

  return (
    <div className="flex-1 flex flex-col items-center justify-center px-6 py-8 animate-slide-up">
      <Card className="w-full p-6 text-center shadow-2xl relative overflow-hidden" glass={true}>
        {/* Decorative ambient blobs */}
        <div className="absolute -top-10 -right-10 w-24 h-24 bg-blue-500/10 rounded-full blur-xl pointer-events-none" />
        <div className="absolute -bottom-10 -left-10 w-24 h-24 bg-indigo-500/10 rounded-full blur-xl pointer-events-none" />

        <div className="flex justify-center mb-5">
          <div className="p-3.5 rounded-2xl bg-blue-600 text-white shadow-xl shadow-blue-600/35">
            <MessageSquare size={32} />
          </div>
        </div>

        <h1 className="text-xl font-bold tracking-tight text-slate-800 dark:text-slate-100">
          Welcome to Reply Mate
        </h1>
        <p className="text-xs text-slate-500 dark:text-slate-400 mt-2 mb-6 leading-relaxed">
          Your AI-powered assistant for drafts and rapid replies. Log in using your browser Google identity.
        </p>

        {error && (
          <div className="mb-5 p-3 text-left rounded-xl bg-red-500/10 border border-red-500/20 text-xs text-red-600 dark:text-red-400 flex gap-2 items-start leading-snug">
            <AlertCircle size={14} className="shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        {chromeProfile ? (
          <div className="flex flex-col gap-4">
            {/* "Continue as" UI Container */}
            <div className="flex items-center gap-3 p-3 bg-slate-100/60 dark:bg-slate-800/40 rounded-xl border border-slate-200/50 dark:border-slate-800 text-left">
              {chromeProfile.picture ? (
                <img
                  src={chromeProfile.picture}
                  alt={chromeProfile.name}
                  className="h-10 w-10 rounded-full border border-blue-500/20 object-cover shadow-sm"
                />
              ) : (
                <div className="h-10 w-10 rounded-full bg-blue-500 text-white flex items-center justify-center text-sm font-bold shadow-sm shrink-0">
                  {chromeProfile.name.charAt(0).toUpperCase()}
                </div>
              )}
              <div className="flex-1 min-w-0">
                <h3 className="text-xs font-semibold text-slate-400 uppercase tracking-wider">
                  Chrome Profile
                </h3>
                <p className="text-sm font-bold text-slate-800 dark:text-slate-205 truncate">
                  {chromeProfile.name}
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                  {chromeProfile.email}
                </p>
              </div>
            </div>

            <Button
              onClick={handleLogin}
              isLoading={isLoading}
              className="w-full py-3"
              icon={ArrowRight}
            >
              Continue as {chromeProfile.name.split(' ')[0]}
            </Button>
          </div>
        ) : (
          <Button
            onClick={handleLogin}
            isLoading={isLoading}
            className="w-full py-3 bg-white hover:bg-slate-50 text-slate-700 dark:bg-slate-900 dark:hover:bg-slate-850 dark:text-slate-100 border border-slate-350 dark:border-slate-800 shadow-md flex items-center justify-center gap-3"
          >
            {isLoading ? (
              <svg className="animate-spin h-4 w-4 text-blue-600" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
              </svg>
            ) : (
              <GoogleIcon />
            )}
            <span className="font-semibold text-sm">Sign in with Google</span>
          </Button>
        )}

        <p className="text-[10px] text-slate-400 dark:text-slate-500 mt-5 leading-normal">
          We only access your basic email profile. No passwords or private tokens are stored.
        </p>
      </Card>
    </div>
  );
};
