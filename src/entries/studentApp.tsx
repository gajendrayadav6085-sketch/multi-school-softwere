import React, { useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import '../index.css';
import { createEmptyWorkspace } from '../data/demoData';
import {
  loadSchools,
  loadTheme,
  loadWorkspaces,
  registerServiceWorker,
  resolveSchoolFromLocation,
} from '../utils/storage';
import {
  bootstrapCloudData,
  subscribeToSchools,
  subscribeToWorkspace,
} from '../utils/cloudSync';
import { StudentApp } from '../components/apps/StudentApp';
import { ErrorBoundary } from '../components/common/ErrorBoundary';
import { useSchoolBrandingAndSEO } from '../utils/schoolBranding';

function StudentAppEntry() {
  const [schools, setSchools] = useState(loadSchools);
  const [workspaces, setWorkspaces] = useState(loadWorkspaces);
  const school = resolveSchoolFromLocation(schools);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', loadTheme());
    registerServiceWorker();
    const onStorage = () => setWorkspaces(loadWorkspaces());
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

  useSchoolBrandingAndSEO(school, 'student');

  useEffect(() => {
    if (!school) return;
    return subscribeToWorkspace(school.id, (nextWs) => {
      setWorkspaces((prev) => ({ ...prev, [school.id]: nextWs }));
    });
  }, [school]);

  if (!school) {
    return (
      <div className="min-h-screen flex items-center justify-center p-6 text-center bg-slate-100">
        <div>
          <h1 className="font-display text-xl font-bold">School Not Found</h1>
          <a href="./index.html" className="mt-4 inline-block px-4 py-2 rounded-lg bg-blue-700 text-white text-sm font-semibold">
            Back Home
          </a>
        </div>
      </div>
    );
  }

  return <StudentApp school={school} data={workspaces[school.id] || createEmptyWorkspace()} />;
}

createRoot(document.getElementById('root')!).render(
  <ErrorBoundary>
    <StudentAppEntry />
  </ErrorBoundary>
);
