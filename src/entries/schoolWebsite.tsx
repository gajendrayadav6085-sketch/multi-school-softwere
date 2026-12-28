import React, { useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import '../index.css';
import { createEmptyWorkspace } from '../data/demoData';
import {
  AdmissionRequest,
  SchoolNotification,
  SchoolWorkspaceData,
  StudentComplaint,
  ToastItem,
} from '../types';
import { generateUid, todayISO } from '../utils/helpers';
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
  upsertWorkspaceRemote,
} from '../utils/cloudSync';
import { SchoolWebsiteView } from '../components/school/SchoolWebsiteView';
import { ToastContainer } from '../components/common/UI';
import { ErrorBoundary } from '../components/common/ErrorBoundary';

function SchoolWebsitePage() {
  const [schools, setSchools] = useState(loadSchools);
  const [workspaces, setWorkspaces] = useState<Record<string, SchoolWorkspaceData>>(loadWorkspaces);
  const [toasts, setToasts] = useState<ToastItem[]>([]);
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

  useEffect(() => {
    if (!school?.id) return;
    return subscribeToWorkspace(school.id, (nextWs) => {
      setWorkspaces((prev) => ({ ...prev, [school.id]: nextWs }));
    });
  }, [school?.id]);

  useEffect(() => saveWorkspaces(workspaces), [workspaces]);

  const pushToast = (message: string, type: ToastItem['type'] = 'info') => {
    const id = generateUid('toast');
    setToasts((p) => [...p, { id, message, type }]);
    setTimeout(() => setToasts((p) => p.filter((t) => t.id !== id)), 4000);
  };

  if (!school) {
    return (
      <div className="min-h-screen flex items-center justify-center p-6 text-center bg-slate-50">
        <div>
          <h1 className="font-display text-2xl font-bold">School Website Not Found</h1>
          <a href="./index.html" className="mt-4 inline-block px-5 py-2.5 rounded-lg bg-blue-700 text-white text-sm font-semibold">
            Back to Home
          </a>
        </div>
      </div>
    );
  }

  const updateWs = (updater: (prev: SchoolWorkspaceData) => SchoolWorkspaceData) => {
    setWorkspaces((prev) => {
      const nextWs = updater(prev[school.id] || createEmptyWorkspace());
      void upsertWorkspaceRemote(school.id, nextWs);
      return {
        ...prev,
        [school.id]: nextWs,
      };
    });
  };

  return (
    <>
      <SchoolWebsiteView
        school={school}
        data={workspaces[school.id] || createEmptyWorkspace()}
        onSubmitAdmissionRequest={(req: AdmissionRequest) => {
          const ntf: SchoolNotification = {
            id: generateUid('ntf'),
            type: 'admission',
            title: `New Admission Request: ${req.studentName}`,
            message: `Submitted from school website by ${req.fatherName} (${req.mobile}).`,
            targetRole: 'admin',
            relatedId: req.id,
            createdAt: todayISO(),
            read: false,
          };
          updateWs((prev) => ({
            ...prev,
            admissionRequests: [req, ...(prev.admissionRequests || [])],
            notifications: [ntf, ...(prev.notifications || [])],
          }));
        }}
        onSubmitComplaint={(cmp: StudentComplaint) => {
          const ntf: SchoolNotification = {
            id: generateUid('ntf'),
            type: 'complaint',
            title: `Complaint: ${cmp.studentName} (${cmp.className}-${cmp.sectionName})`,
            message: `${cmp.subject} — Sent to Admin${cmp.classTeacherName !== 'Unassigned' ? ` & Class Teacher ${cmp.classTeacherName}` : ''}.`,
            targetRole: cmp.classTeacherId ? 'both' : 'admin',
            targetTeacherId: cmp.classTeacherId,
            targetTeacherName: cmp.classTeacherName,
            relatedId: cmp.id,
            createdAt: todayISO(),
            read: false,
          };
          updateWs((prev) => ({
            ...prev,
            complaints: [cmp, ...(prev.complaints || [])],
            notifications: [ntf, ...(prev.notifications || [])],
          }));
        }}
        onBack={() => {
          window.location.href = './index.html';
        }}
        onToast={pushToast}
      />
      <ToastContainer toasts={toasts} onDismiss={(id) => setToasts((p) => p.filter((t) => t.id !== id))} />
    </>
  );
}

createRoot(document.getElementById('root')!).render(
  <ErrorBoundary>
    <SchoolWebsitePage />
  </ErrorBoundary>
);
