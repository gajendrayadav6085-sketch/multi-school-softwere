import React, { useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import '../index.css';
import { createEmptyWorkspace } from '../data/demoData';
import { SchoolWorkspaceData } from '../types';
import {
  loadSchools,
  loadTheme,
  loadWorkspaces,
  registerServiceWorker,
  resolveSchoolFromLocation,
  saveWorkspaces,
} from '../utils/storage';
import {
  bootstrapCloudData,
  subscribeToSchools,
  subscribeToWorkspace,
  upsertWorkspaceDebounced,
} from '../utils/cloudSync';
import { TeacherApp } from '../components/apps/TeacherApp';
import { ErrorBoundary } from '../components/common/ErrorBoundary';
import { useSchoolBrandingAndSEO } from '../utils/schoolBranding';

function TeacherAppEntry() {
  const [schools, setSchools] = useState(loadSchools);
  const [workspaces, setWorkspaces] = useState<Record<string, SchoolWorkspaceData>>(loadWorkspaces);
  const school = resolveSchoolFromLocation(schools);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', loadTheme());
    registerServiceWorker();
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
      unsub();
    };
  }, []);

  useSchoolBrandingAndSEO(school, 'teacher');

  useEffect(() => {
    if (!school) return;
    return subscribeToWorkspace(school.id, (nextWs) => {
      setWorkspaces((prev) => ({ ...prev, [school.id]: nextWs }));
    });
  }, [school]);

  useEffect(() => saveWorkspaces(workspaces), [workspaces]);

  if (!school) {
    return (
      <div className="min-h-screen flex items-center justify-center p-6 text-center bg-slate-100">
        <div>
          <h1 className="font-display text-xl font-bold">School Not Found</h1>
          <a href="./index.html" className="mt-4 inline-block px-4 py-2 rounded-lg bg-violet-700 text-white text-sm font-semibold">
            Back Home
          </a>
        </div>
      </div>
    );
  }

  return (
    <TeacherApp
      school={school}
      data={workspaces[school.id] || createEmptyWorkspace()}
      onUpdateData={(updater) =>
        setWorkspaces((prev) => {
          const nextWs = updater(prev[school.id] || createEmptyWorkspace());
          upsertWorkspaceDebounced(school.id, nextWs);
          return {
            ...prev,
            [school.id]: nextWs,
          };
        })
      }
    />
  );
}

createRoot(document.getElementById('root')!).render(
  <ErrorBoundary>
    <TeacherAppEntry />
  </ErrorBoundary>
);
