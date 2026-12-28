import React, { useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import '../index.css';
import { createEmptyWorkspace } from '../data/demoData';
import { SchoolAccount, ToastItem } from '../types';
import { generateUid } from '../utils/helpers';
import {
  loadSchools,
  loadTheme,
  loadWorkspaces,
  saveSchools,
  saveWorkspaces,
} from '../utils/storage';
import {
  bootstrapCloudData,
  upsertSchoolRemote,
  upsertWorkspaceRemote,
} from '../utils/cloudSync';
import { CreateAccountView } from '../components/auth/AuthViews';
import { ToastContainer } from '../components/common/UI';
import { ErrorBoundary } from '../components/common/ErrorBoundary';

function RegisterPage() {
  const [schools, setSchools] = useState(loadSchools);
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', loadTheme());
    let active = true;
    void bootstrapCloudData().then((res) => {
      if (active && res.source === 'supabase') setSchools(res.schools);
    });
    return () => {
      active = false;
    };
  }, []);

  const handleRegister = (school: SchoolAccount) => {
    const emptyWs = createEmptyWorkspace();
    const nextSchools = [school, ...schools];
    setSchools(nextSchools);
    saveSchools(nextSchools);
    const ws = loadWorkspaces();
    ws[school.id] = emptyWs;
    saveWorkspaces(ws);
    void upsertSchoolRemote(school).then((ok) => {
      if (ok) void upsertWorkspaceRemote(school.id, emptyWs);
    });
    const id = generateUid('toast');
    setToasts((p) => [...p, { id, type: 'success', message: `Registration submitted for ${school.schoolName}.` }]);
  };

  return (
    <>
      <CreateAccountView
        existingSchools={schools}
        onRegisterSchool={handleRegister}
        onBackHome={() => {
          window.location.href = './index.html';
        }}
        onGoLogin={() => {
          window.location.href = './login.html';
        }}
      />
      <ToastContainer toasts={toasts} onDismiss={(id) => setToasts((p) => p.filter((t) => t.id !== id))} />
    </>
  );
}

createRoot(document.getElementById('root')!).render(
  <ErrorBoundary>
    <RegisterPage />
  </ErrorBoundary>
);
