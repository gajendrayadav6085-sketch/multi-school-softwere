import React, { useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import '../index.css';
import { createEmptyWorkspace } from '../data/demoData';
import { ConfirmState, SchoolAccount, ToastItem } from '../types';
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
  deleteSchoolRemote,
  subscribeToSchools,
  upsertSchoolRemote,
  upsertWorkspaceRemote,
} from '../utils/cloudSync';
import { ConfirmDialog, ToastContainer } from '../components/common/UI';
import { LoginView } from '../components/auth/AuthViews';
import { SuperAdminDashboard } from '../components/superadmin/SuperAdminDashboard';
import { ErrorBoundary } from '../components/common/ErrorBoundary';

const ONCE_ROLE_KEY = 'apna_once_login_role';
const ONCE_SCHOOL_KEY = 'apna_once_login_school';

function consumeOneTimeSuperAdminLogin(): boolean {
  try {
    // Clear any legacy persistent localStorage login immediately
    localStorage.removeItem(STORAGE_KEY_SESSION_ROLE);
    localStorage.removeItem(STORAGE_KEY_SESSION_SCHOOL);
    const once = sessionStorage.getItem(ONCE_ROLE_KEY);
    sessionStorage.removeItem(ONCE_ROLE_KEY);
    sessionStorage.removeItem(ONCE_SCHOOL_KEY);
    return once === 'superadmin';
  } catch {
    return false;
  }
}

function SuperAdminPage() {
  const [schools, setSchools] = useState<SchoolAccount[]>(loadSchools);
  const [darkMode, setDarkMode] = useState<boolean>(loadTheme);
  // Intentionally NOT persisted in localStorage — refresh/reopen always requires login
  const [authed, setAuthed] = useState<boolean>(consumeOneTimeSuperAdminLogin);
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const [confirmState, setConfirmState] = useState<ConfirmState | null>(null);

  useEffect(() => saveTheme(darkMode), [darkMode]);
  useEffect(() => saveSchools(schools), [schools]);
  useEffect(() => {
    let active = true;
    void bootstrapCloudData().then((res) => {
      if (active && res.source === 'supabase') setSchools(res.schools);
    });
    const unsub = subscribeToSchools((next) => {
      if (active) setSchools(next);
    });
    return () => {
      active = false;
      unsub();
    };
  }, []);

  const pushToast = (message: string, type: ToastItem['type'] = 'info') => {
    const id = generateUid('toast');
    setToasts((p) => [...p, { id, message, type }]);
    setTimeout(() => setToasts((p) => p.filter((t) => t.id !== id)), 4000);
  };

  if (!authed) {
    return (
      <>
        <LoginView
          schools={schools}
          onSuperAdminLogin={() => {
            setAuthed(true);
            pushToast('Signed in as Super Admin.', 'success');
          }}
          onSchoolAdminLogin={(schoolId) => {
            try {
              sessionStorage.setItem(ONCE_ROLE_KEY, 'schooladmin');
              sessionStorage.setItem(ONCE_SCHOOL_KEY, schoolId);
            } catch {
              // ignore
            }
            window.location.href = './school-admin.html';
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
      <SuperAdminDashboard
        schools={schools}
        darkMode={darkMode}
        onToggleDark={() => setDarkMode((d) => !d)}
        onUpdateSchool={(id, updater) =>
          setSchools((prev) =>
            prev.map((s) => {
              if (s.id !== id) return s;
              const next = updater(s);
              void upsertSchoolRemote(next);
              return next;
            })
          )
        }
        onCreateSchool={(school) => {
          const emptyWs = createEmptyWorkspace();
          setSchools((prev) => [school, ...prev]);
          const ws = loadWorkspaces();
          ws[school.id] = emptyWs;
          saveWorkspaces(ws);
          void upsertSchoolRemote(school).then((ok) => {
            if (ok) void upsertWorkspaceRemote(school.id, emptyWs);
          });
        }}
        onDeleteSchool={(id) => {
          setSchools((prev) => prev.filter((s) => s.id !== id));
          const ws = loadWorkspaces();
          delete ws[id];
          saveWorkspaces(ws);
          void deleteSchoolRemote(id);
        }}
        onOpenSchoolDashboard={(schoolId) => {
          try {
            sessionStorage.setItem(ONCE_ROLE_KEY, 'superadmin-preview');
            sessionStorage.setItem(ONCE_SCHOOL_KEY, schoolId);
          } catch {
            // ignore
          }
          window.location.href = './school-admin.html?preview=1';
        }}
        onOpenSchoolWebsite={(schoolId) => {
          const sch = schools.find((s) => s.id === schoolId);
          const slug = sch?.website?.slug || schoolId;
          window.location.href = `./school-website.html?school=${encodeURIComponent(slug)}`;
        }}
        onLogout={() => {
          setAuthed(false);
          window.location.href = './login.html';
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
    <SuperAdminPage />
  </ErrorBoundary>
);
