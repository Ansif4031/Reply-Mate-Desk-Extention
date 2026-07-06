import React, { useState } from 'react';
import { UserCheck, RefreshCw, Settings, HelpCircle } from 'lucide-react';
import { useAuth } from '../../hooks/useAuth.js';
import { useChrome } from '../../hooks/useChrome.js';
import { Button } from '../../components/common/Button.jsx';
import { Card } from '../../components/common/Card.jsx';

export const GuestModePage = () => {
  const { checkChromeProfile, isLoading } = useAuth();
  const { openTab } = useChrome();
  const [isRetrying, setIsRetrying] = useState(false);

  const handleOpenSettings = async () => {
    // Open Chrome settings to let users sign in
    await openTab('chrome://settings/people');
  };

  const handleLearnMore = async () => {
    await openTab('https://support.google.com/chrome/answer/185277');
  };

  const handleRetry = async () => {
    setIsRetrying(true);
    await checkChromeProfile();
    setIsRetrying(false);
  };

  return (
    <div className="flex-1 flex flex-col items-center justify-center px-6 py-8 animate-slide-up">
      <Card className="w-full p-6 text-center shadow-2xl relative overflow-hidden" glass={true}>
        {/* Ambient background accent */}
        <div className="absolute -top-10 -right-10 w-24 h-24 bg-blue-500/10 rounded-full blur-xl pointer-events-none" />
        <div className="absolute -bottom-10 -left-10 w-24 h-24 bg-yellow-500/5 rounded-full blur-xl pointer-events-none" />

        <div className="flex justify-center mb-5">
          <div className="p-3.5 rounded-2xl bg-amber-500 text-white shadow-xl shadow-amber-500/35">
            <UserCheck size={32} />
          </div>
        </div>

        <h1 className="text-lg font-bold tracking-tight text-slate-800 dark:text-slate-105">
          Sign in to Chrome Required
        </h1>
        <p className="text-xs text-slate-500 dark:text-slate-400 mt-2 mb-6 leading-relaxed">
          Reply Mate requires a Google account signed into Chrome for authentication. Guest profiles or un-synced profiles are not supported.
        </p>

        <div className="flex flex-col gap-2.5">
          <Button
            onClick={handleOpenSettings}
            className="w-full py-2.5 font-semibold text-xs"
            icon={Settings}
          >
            Open Chrome Profile Settings
          </Button>

          <Button
            onClick={handleRetry}
            isLoading={isLoading || isRetrying}
            variant="secondary"
            className="w-full py-2.5 font-semibold text-xs"
            icon={RefreshCw}
          >
            Retry
          </Button>

          <Button
            onClick={handleLearnMore}
            variant="outline"
            className="w-full py-2.5 font-semibold text-xs"
            icon={HelpCircle}
          >
            Learn More
          </Button>
        </div>

        <p className="text-[10px] text-slate-450 dark:text-slate-500 mt-5 leading-normal">
          Once signed in to Chrome sync, click **Retry** to gain access.
        </p>
      </Card>
    </div>
  );
};
