import React, { useState, useEffect } from 'react';
import { Globe, Settings, Mail, Clock, Trash2, Crosshair, AlertCircle } from 'lucide-react';
import { useAuth } from '../../hooks/useAuth.js';
import { useChrome } from '../../hooks/useChrome.js';
import { Button } from '../../components/common/Button.jsx';
import { Card } from '../../components/common/Card.jsx';
import { WebsiteConfigurationRepository } from '../../services/storage/WebsiteConfigurationRepository.js';
import { DeleteConfirmationModal } from '../../components/common/DeleteConfirmationModal.jsx';
import { Logger } from '../../services/logger.js';

export const HomePage = () => {
  const { user, session, logout } = useAuth();
  const { currentTab, injectAndSendMessage, openTab } = useChrome();
  
  const [configurations, setConfigurations] = useState([]);
  const [activeTabConfig, setActiveTabConfig] = useState(null);
  const [deleteTargetId, setDeleteTargetId] = useState(null);
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);

  const getTabHostname = () => {
    if (!currentTab || !currentTab.url) return '';
    try {
      // Handles standard http/https/chrome extension URLs safely
      return new URL(currentTab.url).hostname || '';
    } catch (e) {
      Logger.warn('HomePage: Failed to parse hostname from URL:', currentTab.url, e);
      return '';
    }
  };

  // Fetch configurations from storage
  const loadConfigurations = async () => {
    try {
      const all = await WebsiteConfigurationRepository.findAll();
      setConfigurations(all);
      
      const hostname = getTabHostname();
      if (hostname) {
        const matched = all.find(c => c.domain === hostname);
        setActiveTabConfig(matched || null);
      } else {
        setActiveTabConfig(null);
      }
    } catch (err) {
      Logger.error('HomePage: Failed to load configurations', err);
    }
  };

  useEffect(() => {
    loadConfigurations();
  }, [currentTab]); // eslint-disable-line react-hooks/exhaustive-deps

  // Monitor live storage synchronization updates in the popup
  useEffect(() => {
    const handleStorageChange = (changes, areaName) => {
      if (areaName === 'local' && changes.reply_mate_configurations) {
        loadConfigurations();
      }
    };
    chrome.storage.onChanged.addListener(handleStorageChange);
    return () => {
      chrome.storage.onChanged.removeListener(handleStorageChange);
    };
  }, [currentTab]); // eslint-disable-line react-hooks/exhaustive-deps

  const handleStartSelection = async () => {
    if (!currentTab) return;
    Logger.info('Popup: Yes clicked, active tab ID:', currentTab.id);
    try {
      const res = await injectAndSendMessage(currentTab.id, { action: 'START_ELEMENT_SELECTION' });
      if (res && res.success) {
        Logger.info('Popup: Message successfully delivered to Content Script');
      } else {
        Logger.error('Popup: Failed to deliver selection event to content script', res?.error);
      }
    } catch (err) {
      Logger.error('HomePage: Failed to start selection in content script', err);
    }
    // Automatically close popup ONLY after delivery succeeds/attempts finish
    window.close();
  };

  const handleClosePopup = () => {
    window.close();
  };

  const triggerDeleteConfirm = (configId) => {
    setDeleteTargetId(configId);
    setIsDeleteModalOpen(true);
  };

  const handleDeleteConfig = async () => {
    if (!deleteTargetId) return;
    try {
      await WebsiteConfigurationRepository.delete(deleteTargetId);
      setIsDeleteModalOpen(false);
      setDeleteTargetId(null);
      await loadConfigurations();
    } catch (err) {
      Logger.error('HomePage: Failed to delete configuration', err);
    }
  };

  const handleOpenSettings = async () => {
    await openTab('chrome://settings');
  };

  // If the active webpage is NOT configured, show ONLY the conversational Yes/No prompt card!
  if (currentTab && !activeTabConfig) {
    return (
      <div className="flex-1 flex flex-col justify-center p-6 animate-slide-up bg-slate-50 dark:bg-slate-900/40">
        <Card className="p-5 text-center shadow-xl border border-slate-200/40 dark:border-slate-800 bg-white dark:bg-slate-900 relative overflow-hidden">
          <div className="absolute -top-10 -right-10 w-24 h-24 bg-blue-500/10 rounded-full blur-xl pointer-events-none" />
          
          <div className="flex justify-center mb-4">
            <div className="p-3 rounded-2xl bg-blue-500/15 text-blue-600 dark:text-blue-400">
              <Crosshair size={22} className="animate-pulse" />
            </div>
          </div>

          <p className="text-xs font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider mb-1">
            Configure Assistant
          </p>
          <p className="text-[11px] font-semibold text-blue-600 dark:text-blue-400 truncate mb-3">
            {getTabHostname()}
          </p>

          <h3 className="text-sm font-bold text-slate-805 dark:text-slate-100 leading-snug">
            ReplyMate Assistant is not configured for this website.
          </h3>
          <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-2 mb-5">
            Would you like to enable ReplyMate on this website?
          </p>

          <div className="grid grid-cols-2 gap-3 pt-2 border-t border-slate-100 dark:border-slate-800/80">
            <Button
              onClick={handleClosePopup}
              variant="outline"
              size="sm"
              className="py-2 text-xs font-semibold"
            >
              No
            </Button>
            <Button
              onClick={handleStartSelection}
              size="sm"
              className="py-2 text-xs font-semibold bg-blue-600 hover:bg-blue-700 text-white shadow-md shadow-blue-500/20"
            >
              Yes
            </Button>
          </div>
        </Card>
      </div>
    );
  }

  // If the active webpage is CONFIGURED, show the saved configurations table and active user profile
  return (
    <div className="flex-1 flex flex-col p-4 gap-4 overflow-y-auto animate-slide-up bg-slate-50 dark:bg-slate-900/40">
      {/* Active Tab Configuration Info Card */}
      <Card className="p-4" glass={true}>
        <div className="flex flex-col gap-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Globe size={15} className="text-blue-500" />
              <span className="text-xs font-bold text-slate-800 dark:text-slate-200">
                Active Website
              </span>
            </div>
            <span className="text-[10px] bg-green-500/10 text-green-600 dark:text-green-400 px-2 py-0.5 rounded-full font-semibold">
              Configured
            </span>
          </div>

          <div className="bg-slate-100/60 dark:bg-slate-800/40 border border-slate-200/50 dark:border-slate-800/60 p-2.5 rounded-xl text-left">
            <p className="text-[11px] font-bold text-slate-800 dark:text-slate-205 truncate">
              {currentTab ? currentTab.title : 'Active Page'}
            </p>
            <p className="text-[10px] font-mono text-blue-600 dark:text-blue-400 truncate mt-0.5">
              {currentTab ? currentTab.url : ''}
            </p>
          </div>

          {activeTabConfig && (
            <Button
              onClick={() => triggerDeleteConfirm(activeTabConfig.id)}
              variant="outline"
              size="sm"
              className="w-full py-2 text-xs text-red-500 border-red-500/20 hover:bg-red-50 dark:hover:bg-red-950/20 font-semibold"
              icon={Trash2}
            >
              Remove Assistant
            </Button>
          )}
        </div>
      </Card>

      {/* Saved Configurations Table/List Card */}
      <Card className="p-4 flex flex-col gap-3">
        <h3 className="text-xs font-bold text-slate-800 dark:text-slate-200">
          Saved Website Configurations ({configurations.length})
        </h3>
        {configurations.length > 0 ? (
          <div className="flex flex-col gap-2 max-h-[140px] overflow-y-auto pr-1">
            {configurations.map((config) => (
              <div
                key={config.id}
                className="flex items-center justify-between p-2.5 rounded-xl bg-slate-100/40 dark:bg-slate-800/20 border border-slate-200/40 dark:border-slate-800/40"
              >
                <div className="min-w-0 flex-1 pr-2">
                  <p className="text-[11px] font-bold text-slate-700 dark:text-slate-200 truncate">
                    {config.domain}
                  </p>
                  <p className="text-[9px] text-slate-450 dark:text-slate-500 truncate font-mono mt-0.5">
                    {config.metadata.placeholder ? `Placeholder: "${config.metadata.placeholder}"` : `Selector: ${config.selector}`}
                  </p>
                </div>
                <button
                  onClick={() => triggerDeleteConfirm(config.id)}
                  className="p-1.5 rounded-lg text-slate-400 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-950/20 transition-all shrink-0"
                  title="Delete configuration"
                >
                  <Trash2 size={13} />
                </button>
              </div>
            ))}
          </div>
        ) : (
          <div className="py-4 text-center border border-dashed border-slate-200 dark:border-slate-800 rounded-xl">
            <AlertCircle size={16} className="text-slate-400 mx-auto mb-1.5" />
            <p className="text-[10px] text-slate-400 dark:text-slate-500">
              No websites configured yet.
            </p>
          </div>
        )}
      </Card>

      {/* User Session Profile Card */}
      <Card className="p-4" glass={true}>
        <div className="flex flex-col gap-4">
          <div className="flex items-center gap-3">
            {user?.picture ? (
              <img
                src={user.picture}
                alt={user.name}
                className="h-10 w-10 rounded-full border border-blue-500/20 object-cover shadow-md"
              />
            ) : (
              <div className="h-10 w-10 rounded-full bg-blue-600 text-white flex items-center justify-center text-sm font-bold shadow-md shrink-0">
                {user?.name?.charAt(0).toUpperCase() || 'U'}
              </div>
            )}
            <div className="flex-1 min-w-0">
              <h2 className="text-[10px] font-semibold text-blue-500 dark:text-blue-400 uppercase tracking-wider">
                User Session Profile
              </h2>
              <p className="text-sm font-bold text-slate-800 dark:text-slate-100 truncate">
                Welcome back, {user?.name}
              </p>
            </div>
          </div>

          <div className="flex flex-col gap-2 border-t border-slate-100 dark:border-slate-800/80 pt-3">
            <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
              <Mail size={13} className="text-slate-450 shrink-0" />
              <span className="truncate">{user?.email}</span>
            </div>
            {session?.lastLogin && (
              <div className="flex items-center gap-2 text-[10px] text-slate-400 dark:text-slate-500">
                <Clock size={12} className="text-slate-400 shrink-0" />
                <span>Last login: {session.lastLogin}</span>
              </div>
            )}
          </div>

          <div className="grid grid-cols-2 gap-2">
            <Button
              onClick={handleOpenSettings}
              variant="outline"
              size="sm"
              icon={Settings}
              className="py-1.5 text-xs font-semibold"
            >
              Settings
            </Button>
            <Button
              onClick={logout}
              variant="secondary"
              size="sm"
              className="py-1.5 text-xs font-semibold hover:text-red-500 dark:hover:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/20 transition-all"
            >
              Logout
            </Button>
          </div>
        </div>
      </Card>

      {/* Delete Confirmation Modal Overlay */}
      <DeleteConfirmationModal
        isOpen={isDeleteModalOpen}
        onClose={() => setIsDeleteModalOpen(false)}
        onDelete={handleDeleteConfig}
      />
    </div>
  );
};
