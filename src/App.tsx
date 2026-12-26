import { useCallback, useEffect, useState } from 'react';
import { BarChart3, FileText, LogOut, Settings } from 'lucide-react';
import { AnnexurePreview } from './components/AnnexurePreview';
import { AuthScreen } from './components/AuthScreen';
import { BalanceReport } from './components/BalanceReport';
import { LeaveApplicationForm } from './components/LeaveApplicationForm';
import { NhmLogo } from './components/NhmLogo';
import { SheetSetup } from './components/SheetSetup';
import { ToastHost } from './components/ToastHost';
import {
  AppTab,
  EmployeeRecord,
  LeaveApplicationRecord,
  PreviewData,
  SessionState,
  ToastMessage,
} from './types/portal';
import {
  getApplications,
  getMasterData,
  getSavedSession,
  getSheetUrl,
  saveSession,
  setSheetUrl,
  syncFromGoogleSheet,
} from './utils/portalHelpers';

export default function App() {
  const [session, setSession] = useState<SessionState | null>(() => getSavedSession());
  const [activeTab, setActiveTab] = useState<AppTab>(() => {
    const saved = getSavedSession();
    return saved?.role === 'master' ? 'report' : 'form';
  });

  const [masterData, setMasterData] = useState<EmployeeRecord[]>(() => getMasterData());
  const [applications, setApplications] = useState<LeaveApplicationRecord[]>(() =>
    getApplications()
  );
  const [sheetUrl, setSheetUrlState] = useState<string>(() => getSheetUrl());
  const [syncing, setSyncing] = useState(false);
  const [previewData, setPreviewData] = useState<PreviewData | null>(null);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const isMaster = session?.role === 'master';
  const isSheetConnected = Boolean(sheetUrl);

  const pushToast = useCallback(
    (message: string, type: 'success' | 'error' | 'info' = 'success') => {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      setToasts((prev) => [...prev, { id, message, type }]);
      window.setTimeout(() => {
        setToasts((prev) => prev.filter((item) => item.id !== id));
      }, 3600);
    },
    []
  );

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const refreshLocalCache = useCallback(() => {
    setMasterData(getMasterData());
    setApplications(getApplications());
  }, []);

  const handleSync = useCallback(
    async (showFeedback = true, urlOverride?: string) => {
      const targetUrl = (urlOverride ?? sheetUrl).trim();
      if (!targetUrl) {
        if (showFeedback) {
          pushToast('Please enter and save a Google Apps Script Web App URL first.', 'error');
        }
        return false;
      }
      setSyncing(true);
      try {
        const res = await syncFromGoogleSheet(targetUrl);
        if (res.ok) {
          refreshLocalCache();
          if (showFeedback) pushToast('Synced data from Google Sheet.');
          return true;
        }
        if (showFeedback) {
          pushToast(
            'Could not connect to Google Sheet. Check Web App URL and permissions.',
            'error'
          );
        }
        return false;
      } finally {
        setSyncing(false);
      }
    },
    [sheetUrl, pushToast, refreshLocalCache]
  );

  useEffect(() => {
    if (session && activeTab === 'setup' && session.role !== 'master') {
      setActiveTab('form');
    }
  }, [session, activeTab]);

  function handleAuthenticated(nextSession: SessionState) {
    saveSession(nextSession);
    setSession(nextSession);
    refreshLocalCache();
    setPreviewData(null);
    setActiveTab(nextSession.role === 'master' ? 'report' : 'form');
    window.scrollTo({ top: 0 });
  }

  function handleLogout() {
    saveSession(null);
    setSession(null);
    setPreviewData(null);
    setActiveTab('form');
    pushToast('Logged out successfully.', 'info');
  }

  async function handleSaveSheetUrl(url: string) {
    setSheetUrl(url);
    setSheetUrlState(url);
    if (url) {
      const ok = await handleSync(true, url);
      if (ok) {
        setActiveTab(isMaster ? 'report' : 'form');
      }
    } else {
      pushToast('Disconnected Google Sheet. Using Local Mode.', 'info');
    }
  }

  function handleDisconnectSheet() {
    setSheetUrl('');
    setSheetUrlState('');
    pushToast('Disconnected Google Sheet. Using Local Mode.', 'info');
  }

  function navigateTab(tab: AppTab) {
    if (tab === 'setup' && !isMaster) return;
    if (tab === 'form' && isMaster) return;
    setActiveTab(tab);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  const pageTitle =
    activeTab === 'form'
      ? 'Leave Application'
      : activeTab === 'preview'
        ? 'Annexure-I Preview'
        : activeTab === 'report'
          ? isMaster
            ? 'All Employees Leave Balance'
            : 'My Leave Balance'
          : 'Google Sheet Setup';

  // Mobile Bottom Nav items based on role
  const mobileNavItems: {
    id: AppTab | 'logout';
    label: string;
    icon: typeof FileText;
    isActive: boolean;
  }[] = isMaster
    ? [
        {
          id: 'report',
          label: 'Balances',
          icon: BarChart3,
          isActive: activeTab === 'report',
        },
        {
          id: 'setup',
          label: 'Setup',
          icon: Settings,
          isActive: activeTab === 'setup',
        },
        {
          id: 'logout',
          label: 'Logout',
          icon: LogOut,
          isActive: false,
        },
      ]
    : [
        {
          id: 'form',
          label: 'Apply',
          icon: FileText,
          isActive: activeTab === 'form' || activeTab === 'preview',
        },
        {
          id: 'report',
          label: 'Balance',
          icon: BarChart3,
          isActive: activeTab === 'report',
        },
        {
          id: 'logout',
          label: 'Logout',
          icon: LogOut,
          isActive: false,
        },
      ];

  return (
    <div className="min-h-screen bg-[#f4f7fb] text-slate-900">
      <ToastHost toasts={toasts} onDismiss={dismissToast} />

      {!session ? (
        <AuthScreen
          isSheetConnected={isSheetConnected}
          onAuthenticated={handleAuthenticated}
          onToast={pushToast}
        />
      ) : (
        <div className="min-h-screen flex">
          {/* Desktop Institutional Sidebar (lg+) */}
          <aside className="no-print hidden lg:flex lg:flex-col lg:w-64 lg:fixed lg:inset-y-0 lg:left-0 bg-white border-r border-slate-200 z-30">
            <div className="h-16 px-5 border-b border-slate-200 flex items-center gap-3 shrink-0">
              <div className="w-9 h-9 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-center p-0.5 shrink-0">
                <NhmLogo className="w-7 h-auto" />
              </div>
              <span className="font-display text-sm font-bold text-slate-900 whitespace-nowrap truncate">
                NHM WB Leave Portal
              </span>
            </div>

            <nav className="flex-1 p-3 space-y-1" aria-label="Primary navigation">
              {!isMaster && (
                <button
                  type="button"
                  onClick={() => navigateTab('form')}
                  className={`w-full min-h-[44px] flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-semibold transition cursor-pointer ${
                    activeTab === 'form' || activeTab === 'preview'
                      ? 'bg-[#0b4f8c]/10 text-[#0b4f8c]'
                      : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                  }`}
                >
                  <FileText className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span className="whitespace-nowrap">Leave Application</span>
                </button>
              )}

              <button
                type="button"
                onClick={() => navigateTab('report')}
                className={`w-full min-h-[44px] flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-semibold transition cursor-pointer ${
                  activeTab === 'report'
                    ? 'bg-[#0b4f8c]/10 text-[#0b4f8c]'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                }`}
              >
                <BarChart3 className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span className="whitespace-nowrap truncate">
                  {isMaster ? 'All Balances' : 'My Leave Balance'}
                </span>
              </button>

              {isMaster && (
                <button
                  type="button"
                  onClick={() => navigateTab('setup')}
                  className={`w-full min-h-[44px] flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-semibold transition cursor-pointer ${
                    activeTab === 'setup'
                      ? 'bg-[#0b4f8c]/10 text-[#0b4f8c]'
                      : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                  }`}
                >
                  <Settings className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span className="whitespace-nowrap">Google Sheet Setup</span>
                </button>
              )}
            </nav>

            {/* Sidebar Account Footer */}
            <div className="p-4 border-t border-slate-200 space-y-3 shrink-0">
              <div className="min-w-0">
                <div className="text-sm font-bold text-slate-900 truncate">
                  {session.user.name}
                </div>
                <div className="text-xs text-slate-500 font-mono truncate mt-0.5">
                  {isMaster ? 'Master Admin' : session.user.hrmisId}
                </div>
              </div>
              <button
                type="button"
                onClick={handleLogout}
                className="w-full min-h-[42px] inline-flex items-center justify-center gap-2 px-3.5 py-2 rounded-xl border border-slate-200 bg-slate-50 hover:bg-red-50 hover:border-red-200 hover:text-red-700 text-slate-700 text-sm font-semibold transition cursor-pointer"
              >
                <LogOut className="w-4 h-4" aria-hidden="true" />
                Logout
              </button>
            </div>
          </aside>

          {/* Main Workspace Area */}
          <div className="flex-1 flex flex-col min-w-0 lg:pl-64">
            {/* Compact Sticky Header (56px mobile = ~6.6% of 844px, 64px desktop) */}
            <header className="no-print sticky top-0 z-20 h-14 lg:h-16 bg-white/95 backdrop-blur-md border-b border-slate-200 px-4 lg:px-8 flex items-center justify-between gap-4">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="lg:hidden w-8 h-8 rounded-lg bg-slate-50 border border-slate-200 flex items-center justify-center p-0.5 shrink-0">
                  <NhmLogo className="w-6 h-auto" />
                </div>
                <h1 className="font-display text-base lg:text-lg font-bold text-slate-900 truncate whitespace-nowrap">
                  {pageTitle}
                </h1>
              </div>

              <div className="flex items-center gap-4 shrink-0">
                <span className="text-xs font-medium text-slate-500 whitespace-nowrap">
                  {isSheetConnected ? 'Sheet connected' : 'Local mode'}
                </span>
                {isMaster && activeTab !== 'setup' && (
                  <button
                    type="button"
                    onClick={() => navigateTab('setup')}
                    className="hidden sm:inline-flex items-center px-3.5 py-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-800 whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    Sheet Setup
                  </button>
                )}
              </div>
            </header>

            {/* Scrolling Main Content (pb-24 clears mobile bottom tab bar) */}
            <main className="flex-1 px-4 py-5 sm:px-6 sm:py-6 lg:px-8 lg:py-8 pb-24 lg:pb-10">
              {activeTab === 'form' && !isMaster && (
                <LeaveApplicationForm
                  user={session.user}
                  applications={applications}
                  onApplicationsChange={setApplications}
                  onGenerated={(data) => {
                    setPreviewData(data);
                    setActiveTab('preview');
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                  onToast={pushToast}
                />
              )}

              {activeTab === 'preview' && previewData && (
                <AnnexurePreview
                  data={previewData}
                  onBack={() => navigateTab('form')}
                  onToast={pushToast}
                />
              )}

              {activeTab === 'report' && (
                <BalanceReport
                  session={session}
                  masterData={masterData}
                  applications={applications}
                  syncing={syncing}
                  onSync={() => handleSync(true)}
                  onToast={pushToast}
                />
              )}

              {activeTab === 'setup' && isMaster && (
                <SheetSetup
                  currentUrl={sheetUrl}
                  onSaveUrl={handleSaveSheetUrl}
                  onDisconnect={handleDisconnectSheet}
                  onToast={pushToast}
                />
              )}
            </main>
          </div>

          {/* Mobile Fixed Bottom Thumb Navigation Bar (64px = ~7.5% of 844px) */}
          <nav
            aria-label="Mobile navigation"
            className="no-print lg:hidden fixed bottom-0 left-0 right-0 z-30 bg-white/95 backdrop-blur-md border-t border-slate-200 pb-safe"
          >
            <div className="grid grid-cols-3 h-16">
              {mobileNavItems.map(({ id, label, icon: Icon, isActive }) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => (id === 'logout' ? handleLogout() : navigateTab(id))}
                  className={`flex flex-col items-center justify-center gap-1 min-h-[44px] transition-colors cursor-pointer ${
                    id === 'logout'
                      ? 'text-slate-500 active:text-red-700'
                      : isActive
                        ? 'text-[#0b4f8c]'
                        : 'text-slate-500 hover:text-slate-900'
                  }`}
                >
                  <Icon className="w-5 h-5" strokeWidth={isActive ? 2.4 : 1.9} aria-hidden="true" />
                  <span className="text-[11px] font-semibold tracking-tight whitespace-nowrap">
                    {label}
                  </span>
                </button>
              ))}
            </div>
          </nav>
        </div>
      )}
    </div>
  );
}
