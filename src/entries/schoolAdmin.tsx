import React, { useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import '../index.css';
import { createEmptyWorkspace } from '../data/demoData';
import { ConfirmState, SchoolAccount, SchoolWorkspaceData, ToastItem } from '../types';
import { generateUid } from '../utils/helpers';
import {
  STORAGE_KEY_SESSION_ROLE,
  STORAGE_KEY_SESSION_SCHOOL,
  loadSchools,
  loadTheme,
  loadWorkspaces,
  saveSchools,
  saveTheme,
  saveWorkspaces,
} from '../utils/storage';
import {
  bootstrapCloudData,
  subscribeToSchools,
  subscribeToWorkspace,
  upsertSchoolRemote,
  upsertWorkspaceDebounced,
} from '../utils/cloudSync';
import { ConfirmDialog, ToastContainer } from '../components/common/UI';
import { LoginView } from '../components/auth/AuthViews';
import { SchoolAdminShell } from '../components/school/SchoolAdminShell';
import { ErrorBoundary } from '../components/common/ErrorBoundary';

const ONCE_ROLE_KEY = 'apna_once_login_role';
const ONCE_SCHOOL_KEY = 'apna_once_login_school';

function consumeInitialSchoolId(isDemo: boolean): string | null {
  try {
    // Clear any legacy persistent localStorage login immediately
    localStorage.removeItem(STORAGE_KEY_SESSION_ROLE);
    localStorage.removeItem(STORAGE_KEY_SESSION_SCHOOL);
    if (isDemo) {
      const list = loadSchools();
      return (list.find((s) => s.status === 'Approved' && s.active) || list[0])?.id || null;
    }
    const onceRole = sessionStorage.getItem(ONCE_ROLE_KEY);
    const onceSchool = sessionStorage.getItem(ONCE_SCHOOL_KEY);
    sessionStorage.removeItem(ONCE_ROLE_KEY);
    sessionStorage.removeItem(ONCE_SCHOOL_KEY);
    if ((onceRole === 'schooladmin' || onceRole === 'superadmin-preview') && onceSchool) {
      return onceSchool;
    }
  } catch {
    // ignore
  }
  return null;
}

function SchoolAdminPage() {
  const [schools, setSchools] = useState<SchoolAccount[]>(loadSchools);
  const [workspaces, setWorkspaces] = useState<Record<string, SchoolWorkspaceData>>(loadWorkspaces);
  const [darkMode, setDarkMode] = useState<boolean>(loadTheme);

  const params = new URLSearchParams(window.location.search);
  const isPreview = params.get('preview') === '1';
  const isDemo = params.get('demo') === '1';

  // Intentionally NOT persisted in localStorage — reload/reopen always prompts login
  const [activeSchoolId, setActiveSchoolId] = useState<string | null>(() =>
    consumeInitialSchoolId(isDemo)
  );

  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const [confirmState, setConfirmState] = useState<ConfirmState | null>(null);

  useEffect(() => saveTheme(darkMode), [darkMode]);
  useEffect(() => {
    if (!isDemo) saveSchools(schools);
  }, [schools, isDemo]);
  useEffect(() => {
    if (!isDemo) saveWorkspaces(workspaces);
  }, [workspaces, isDemo]);
  useEffect(() => {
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

  const activeSchool = activeSchoolId ? schools.find((s) => s.id === activeSchoolId) || null : null;
  const blockedInactive = activeSchool && !activeSchool.active && !isPreview && !isDemo;

  if (!activeSchool || blockedInactive) {
    return (
      <>
        {blockedInactive && (
          <div className="bg-amber-600 text-white text-center text-xs font-semibold py-2 px-4">
            This school account has been deactivated by Super Admin. Please login with an active account or contact Super Admin.
          </div>
        )}
        <LoginView
          schools={schools}
          onSuperAdminLogin={() => {
            try {
              sessionStorage.setItem(ONCE_ROLE_KEY, 'superadmin');
            } catch {
              // ignore
            }
            window.location.href = './super-admin.html';
          }}
          onSchoolAdminLogin={(schoolId) => {
            setActiveSchoolId(schoolId);
          }}
          onBackHome={() => {
            window.location.href = './index.html';
          }}
          onCreateAccount={() => {
            window.location.href = './register.html';
          }}
        />
        <ToastContainer toasts={toasts} onDismiss={(id) => setToasts((p) => p.filter((t) => t.id !== id))} />
      </>
    );
  }

  return (
    <>
      <SchoolAdminShell
        school={activeSchool}
        data={workspaces[activeSchool.id] || createEmptyWorkspace()}
        darkMode={darkMode}
        isSuperAdminPreview={isPreview}
        isGuestDemo={isDemo}
        onToggleDark={() => setDarkMode((d) => !d)}
        onUpdateSchool={(updater) =>
          setSchools((prev) =>
            prev.map((s) => {
              if (s.id !== activeSchool.id) return s;
              const next = updater(s);
              if (!isDemo) void upsertSchoolRemote(next);
              return next;
            })
          )
        }
        onUpdateData={(updater) =>
          setWorkspaces((prev) => {
            const nextWs = updater(prev[activeSchool.id] || createEmptyWorkspace());
            if (!isDemo) upsertWorkspaceDebounced(activeSchool.id, nextWs);
            return {
              ...prev,
              [activeSchool.id]: nextWs,
            };
          })
        }
        onBackToSuperAdmin={() => {
          try {
            sessionStorage.setItem(ONCE_ROLE_KEY, 'superadmin');
          } catch {
            // ignore
          }
          window.location.href = './super-admin.html';
        }}
        onOpenWebsite={() => {
          if (!activeSchool.website?.slug) {
            pushToast('Create this website first from Super Admin > School Website.', 'warning');
            return;
          }
          window.location.href = `./school-website.html?school=${encodeURIComponent(activeSchool.website.slug)}`;
        }}
        onApplyForAccount={() => {
          window.location.href = './register.html';
        }}
        onLogout={() => {
          setActiveSchoolId(null);
          window.location.href = isDemo ? './index.html' : './login.html';
        }}
        onToast={pushToast}
        onConfirm={setConfirmState}
      />
      <ToastContainer toasts={toasts} onDismiss={(id) => setToasts((p) => p.filter((t) => t.id !== id))} />
      <ConfirmDialog state={confirmState} onCancel={() => setConfirmState(null)} />
    </>
  );
}

createRoot(document.getElementById('root')!).render(
  <ErrorBoundary>
    <SchoolAdminPage />
  </ErrorBoundary>
);
