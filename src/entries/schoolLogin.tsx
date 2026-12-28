import React, { useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { Eye, EyeOff, Lock, Moon, Sun, UserCheck } from 'lucide-react';
import '../index.css';
import { createEmptyWorkspace } from '../data/demoData';
import { ConfirmState, SchoolAccount, SchoolWorkspaceData, ToastItem } from '../types';
import { generateUid } from '../utils/helpers';
import {
  loadSchools,
  loadTheme,
  loadWorkspaces,
  registerServiceWorker,
  saveSchools,
  saveTheme,
  saveWorkspaces,
} from '../utils/storage';
import {
  bootstrapCloudData,
  fetchSchoolsRemote,
  subscribeToSchools,
  subscribeToWorkspace,
  upsertSchoolRemote,
  upsertWorkspaceDebounced,
} from '../utils/cloudSync';
import { OfflineIndicator, PWAInstallButton } from '../utils/usePWAInstall';
import {
  ApnaSchoolLogo,
  ConfirmDialog,
  INPUT_CLASS,
  LABEL_CLASS,
  ToastContainer,
} from '../components/common/UI';
import { SchoolAdminShell } from '../components/school/SchoolAdminShell';
import { ErrorBoundary } from '../components/common/ErrorBoundary';

function SchoolLoginDesktopApp() {
  const [schools, setSchools] = useState<SchoolAccount[]>(loadSchools);
  const [workspaces, setWorkspaces] = useState<Record<string, SchoolWorkspaceData>>(loadWorkspaces);
  const [darkMode, setDarkMode] = useState<boolean>(loadTheme);

  // IMPORTANT: School Admin login is intentionally NOT saved in localStorage.
  // Reopening or refreshing always requires signing in again.
  const [activeSchoolId, setActiveSchoolId] = useState<string | null>(null);
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [error, setError] = useState('');

  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const [confirmState, setConfirmState] = useState<ConfirmState | null>(null);

  useEffect(() => saveTheme(darkMode), [darkMode]);
  useEffect(() => saveSchools(schools), [schools]);
  useEffect(() => saveWorkspaces(workspaces), [workspaces]);
  useEffect(() => {
    registerServiceWorker();
    // Sync active/inactive status changes from other tabs (e.g. Super Admin)
    const onStorage = () => setSchools(loadSchools());
    window.addEventListener('storage', onStorage);
    let active = true;
    void bootstrapCloudData().then((res) => {
      if (!active || res.source !== 'supabase') return;
      setSchools(res.schools);
      setWorkspaces(res.workspaces);
    });
    const unsub = subscribeToSchools((next) => {
      if (active) setSchools(next);
    });
    return () => {
      active = false;
      window.removeEventListener('storage', onStorage);
      unsub();
    };
  }, []);

  useEffect(() => {
    if (!activeSchoolId) return;
    return subscribeToWorkspace(activeSchoolId, (nextWs) => {
      setWorkspaces((prev) => ({ ...prev, [activeSchoolId]: nextWs }));
    });
  }, [activeSchoolId]);

  const pushToast = (message: string, type: ToastItem['type'] = 'info') => {
    const id = generateUid('toast');
    setToasts((p) => [...p, { id, message, type }]);
    setTimeout(() => setToasts((p) => p.filter((t) => t.id !== id)), 4000);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    const remoteSchools = await fetchSchoolsRemote();
    const latestSchools = remoteSchools !== null ? remoteSchools : loadSchools();
    if (remoteSchools !== null) {
      saveSchools(remoteSchools);
    }
    setSchools(latestSchools);

    const match = latestSchools.find(
      (s) => s.username.toLowerCase() === username.trim().toLowerCase() && s.password === password
    );
    if (!match) {
      setError('Invalid School Admin username or password.');
      return;
    }
    if (match.status === 'Pending Approval') {
      setError('This school account is Pending Approval by Super Admin.');
      return;
    }
    if (match.status === 'Rejected') {
      setError('This school account request was Rejected by Super Admin.');
      return;
    }
    if (!match.active) {
      setError('This school account is currently Inactive (deactivated by Super Admin).');
      return;
    }
    setActiveSchoolId(match.id);
    pushToast(`Signed in to ${match.schoolName}.`, 'success');
  };

  const activeSchool = activeSchoolId ? schools.find((s) => s.id === activeSchoolId) || null : null;

  // Enforce live Active/Inactive lock if Super Admin deactivates while logged in
  if (activeSchool && activeSchool.active) {
    return (
      <>
        <SchoolAdminShell
          school={activeSchool}
          data={workspaces[activeSchool.id] || createEmptyWorkspace()}
          darkMode={darkMode}
          isSuperAdminPreview={false}
          isGuestDemo={false}
          onToggleDark={() => setDarkMode((d) => !d)}
          onUpdateSchool={(updater) =>
            setSchools((prev) =>
              prev.map((s) => {
                if (s.id !== activeSchool.id) return s;
                const next = updater(s);
                void upsertSchoolRemote(next);
                return next;
              })
            )
          }
          onUpdateData={(updater) =>
            setWorkspaces((prev) => {
              const nextWs = updater(prev[activeSchool.id] || createEmptyWorkspace());
              upsertWorkspaceDebounced(activeSchool.id, nextWs);
              return {
                ...prev,
                [activeSchool.id]: nextWs,
              };
            })
          }
          onBackToSuperAdmin={() => undefined}
          onOpenWebsite={() => {
            if (!activeSchool.website?.slug) {
              pushToast('Website has not been created yet by Super Admin.', 'warning');
              return;
            }
            window.open(`./school-website.html?school=${encodeURIComponent(activeSchool.website.slug)}`, '_blank');
          }}
          onLogout={() => {
            setActiveSchoolId(null);
            setPassword('');
            pushToast('Logged out. Sign in again to continue.', 'info');
          }}
          onToast={pushToast}
          onConfirm={setConfirmState}
        />
        <OfflineIndicator />
        <ToastContainer toasts={toasts} onDismiss={(id) => setToasts((p) => p.filter((t) => t.id !== id))} />
        <ConfirmDialog state={confirmState} onCancel={() => setConfirmState(null)} />
      </>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-blue-950 to-slate-900 text-white flex flex-col">
      <header className="px-5 py-4 flex items-center justify-between gap-3 border-b border-white/10">
        <div className="flex items-center gap-2.5">
          <ApnaSchoolLogo size="sm" />
          <div>
            <p className="font-display font-bold text-sm leading-tight">School Admin Software</p>
            <p className="text-[11px] text-blue-200">Direct School Login · Desktop Edition</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <PWAInstallButton appName="School Admin" compact />
          <button
            type="button"
            onClick={() => setDarkMode((d) => !d)}
            className="p-2 rounded-lg border border-white/15 hover:bg-white/10 cursor-pointer"
            aria-label="Toggle theme"
          >
            {darkMode ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>
        </div>
      </header>

      <main className="flex-1 flex items-center justify-center p-4">
        <div className="w-full max-w-md rounded-2xl bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 border border-slate-200 dark:border-slate-800 shadow-2xl p-6 sm:p-8">
          <div className="flex items-center gap-3 mb-5">
            <div className="w-11 h-11 rounded-xl bg-blue-700 text-white flex items-center justify-center shrink-0">
              <UserCheck className="w-5 h-5" />
            </div>
            <div>
              <h1 className="font-display font-bold text-xl">School Admin Login</h1>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Enter your approved school username &amp; password
              </p>
            </div>
          </div>

          {activeSchool && !activeSchool.active && (
            <div className="mb-4 rounded-lg bg-amber-50 dark:bg-amber-950/60 border border-amber-300 dark:border-amber-800 px-3.5 py-2.5 text-xs font-medium text-amber-800 dark:text-amber-300">
              Your school account was deactivated by Super Admin. Please contact your administrator to reactivate.
            </div>
          )}

          {error && (
            <div className="mb-4 rounded-lg bg-rose-50 dark:bg-rose-950/60 border border-rose-200 dark:border-rose-800 px-3.5 py-2.5 text-xs font-medium text-rose-700 dark:text-rose-300">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className={LABEL_CLASS}>School Username</label>
              <input
                className={`${INPUT_CLASS} font-mono`}
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="e.g. sunrise_admin"
                autoComplete="username"
                required
              />
            </div>

            <div>
              <label className={LABEL_CLASS}>Password</label>
              <div className="relative">
                <input
                  type={showPass ? 'text' : 'password'}
                  className={`${INPUT_CLASS} font-mono pr-10`}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter password"
                  autoComplete="current-password"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPass((v) => !v)}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
                  aria-label={showPass ? 'Hide password' : 'Show password'}
                >
                  {showPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              className="w-full py-3 rounded-xl bg-blue-700 hover:bg-blue-800 text-white text-sm font-bold shadow-sm transition-colors cursor-pointer"
            >
              Sign In to School Panel
            </button>
          </form>

          <p className="mt-5 text-[11px] text-slate-500 dark:text-slate-400 flex items-center justify-center gap-1.5 text-center">
            <Lock className="w-3 h-3 shrink-0" />
            For security, School Admin login is never saved and is required every time you open this software.
          </p>
        </div>
      </main>

      <OfflineIndicator />
      <ToastContainer toasts={toasts} onDismiss={(id) => setToasts((p) => p.filter((t) => t.id !== id))} />
    </div>
  );
}

createRoot(document.getElementById('root')!).render(
  <ErrorBoundary>
    <SchoolLoginDesktopApp />
  </ErrorBoundary>
);
