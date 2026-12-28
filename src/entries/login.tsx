import React, { useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import '../index.css';
import { LoginView } from '../components/auth/AuthViews';
import { ErrorBoundary } from '../components/common/ErrorBoundary';
import {
  STORAGE_KEY_SESSION_ROLE,
  STORAGE_KEY_SESSION_SCHOOL,
  loadSchools,
  loadTheme,
} from '../utils/storage';
import { bootstrapCloudData, subscribeToSchools } from '../utils/cloudSync';

const ONCE_ROLE_KEY = 'apna_once_login_role';
const ONCE_SCHOOL_KEY = 'apna_once_login_school';

function LoginPage() {
  const [schools, setSchools] = useState(loadSchools);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', loadTheme());
    // Ensure Admin & Super Admin sessions are never persisted in localStorage
    try {
      localStorage.removeItem(STORAGE_KEY_SESSION_ROLE);
      localStorage.removeItem(STORAGE_KEY_SESSION_SCHOOL);
    } catch {
      // ignore
    }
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

  return (
    <LoginView
      schools={schools}
      onSuperAdminLogin={() => {
        try {
          sessionStorage.setItem(ONCE_ROLE_KEY, 'superadmin');
          sessionStorage.removeItem(ONCE_SCHOOL_KEY);
        } catch {
          // ignore
        }
        window.location.href = './super-admin.html';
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
  );
}

createRoot(document.getElementById('root')!).render(
  <ErrorBoundary>
    <LoginPage />
  </ErrorBoundary>
);
