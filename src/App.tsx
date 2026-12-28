import React, { useEffect, useState } from 'react';
import {
  AdmissionRequest,
  AppView,
  ConfirmState,
  SchoolAccount,
  SchoolNotification,
  SchoolWorkspaceData,
  StudentComplaint,
  ToastItem,
} from './types';
import { createEmptyWorkspace } from './data/demoData';
import { generateUid, todayISO } from './utils/helpers';
import {
  loadSchools,
  loadTheme,
  loadWorkspaces,
  registerServiceWorker,
  saveSchools,
  saveTheme,
  saveWorkspaces,
} from './utils/storage';
import {
  bootstrapCloudData,
  deleteSchoolRemote,
  subscribeToSchools,
  subscribeToWorkspace,
  upsertSchoolRemote,
  upsertWorkspaceDebounced,
  upsertWorkspaceRemote,
} from './utils/cloudSync';
import { ConfirmDialog, ToastContainer } from './components/common/UI';
import { LandingPage } from './components/landing/LandingPage';
import { CreateAccountView, LoginView } from './components/auth/AuthViews';
import { SuperAdminDashboard } from './components/superadmin/SuperAdminDashboard';
import { SchoolAdminShell } from './components/school/SchoolAdminShell';
import { SchoolWebsiteView } from './components/school/SchoolWebsiteView';

export default function App() {
  const [view, setView] = useState<AppView>('landing');
  const [schools, setSchools] = useState<SchoolAccount[]>(loadSchools);
  const [workspaces, setWorkspaces] = useState<Record<string, SchoolWorkspaceData>>(
    loadWorkspaces
  );
  const [activeSchoolId, setActiveSchoolId] = useState<string | null>(null);
  const [superAdminPreview, setSuperAdminPreview] = useState(false);
  const [guestDemo, setGuestDemo] = useState(false);
  const [websiteReturnView, setWebsiteReturnView] = useState<'landing' | 'superadmin' | 'schooladmin'>('landing');

  const [darkMode, setDarkMode] = useState<boolean>(loadTheme);

  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const [confirmState, setConfirmState] = useState<ConfirmState | null>(null);

  useEffect(() => saveTheme(darkMode), [darkMode]);
  useEffect(() => {
    if (!guestDemo) saveSchools(schools);
  }, [schools, guestDemo]);
  useEffect(() => {
    if (!guestDemo) saveWorkspaces(workspaces);
  }, [workspaces, guestDemo]);
  useEffect(() => registerServiceWorker(), []);

  useEffect(() => {
    let active = true;
    void bootstrapCloudData().then((res) => {
      if (!active || res.source !== 'supabase') return;
      setSchools(res.schools);
      setWorkspaces(res.workspaces);
    });
    const unsub = subscribeToSchools((nextSchools) => {
      if (active) setSchools(nextSchools);
    });
    return () => {
      active = false;
      unsub();
    };
  }, []);

  useEffect(() => {
    if (!activeSchoolId) return;
    return subscribeToWorkspace(activeSchoolId, (nextWs) => {
      setWorkspaces((prev) => ({ ...prev, [activeSchoolId]: nextWs }));
    });
  }, [activeSchoolId]);

  const pushToast = (
    message: string,
    type: ToastItem['type'] = 'info'
  ) => {
    const id = generateUid('toast');
    setToasts((prev) => [...prev, { id, message, type }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4200);
  };

  const handleRegisterSchool = (school: SchoolAccount) => {
    const emptyWs = createEmptyWorkspace();
    setSchools((prev) => [school, ...prev]);
    setWorkspaces((prev) => ({
      ...prev,
      [school.id]: emptyWs,
    }));
    void upsertSchoolRemote(school).then((ok) => {
      if (ok) void upsertWorkspaceRemote(school.id, emptyWs);
    });
    pushToast(`Registration submitted for ${school.schoolName}.`, 'success');
  };

  const handleUpdateSchool = (
    schoolId: string,
    updater: (prev: SchoolAccount) => SchoolAccount
  ) => {
    setSchools((prev) =>
      prev.map((s) => {
        if (s.id !== schoolId) return s;
        const next = updater(s);
        if (!guestDemo) void upsertSchoolRemote(next);
        return next;
      })
    );
  };

  const handleDeleteSchool = (schoolId: string) => {
    setSchools((prev) => prev.filter((s) => s.id !== schoolId));
    setWorkspaces((prev) => {
      const next = { ...prev };
      delete next[schoolId];
      return next;
    });
    if (activeSchoolId === schoolId) setActiveSchoolId(null);
    if (!guestDemo) void deleteSchoolRemote(schoolId);
  };

  // Hash URL routing support for #/school/<slug>
  useEffect(() => {
    const syncFromHash = () => {
      const hash = window.location.hash;
      const match = hash.match(/^#\/school\/([^/?#]+)/i);
      if (match) {
        const slug = decodeURIComponent(match[1]).toLowerCase();
        const found = schools.find((s) => s.website?.slug.toLowerCase() === slug);
        if (found) {
          setActiveSchoolId(found.id);
          setView('schoolwebsite');
        }
      }
    };
    syncFromHash();
    window.addEventListener('hashchange', syncFromHash);
    return () => window.removeEventListener('hashchange', syncFromHash);
  }, [schools]);

  const clearWebsiteHash = () => {
    if (window.location.hash.startsWith('#/school/')) {
      window.history.replaceState(null, '', window.location.pathname + window.location.search);
    }
  };

  const handleOpenSchoolWebsite = (
    schoolId: string,
    returnTo: 'landing' | 'superadmin' | 'schooladmin'
  ) => {
    const sch = schools.find((s) => s.id === schoolId);
    if (!sch?.website?.slug) {
      pushToast('Create this school website first from Super Admin > School Website.', 'warning');
      return;
    }
    setWebsiteReturnView(returnTo);
    setActiveSchoolId(schoolId);
    setView('schoolwebsite');
    window.location.hash = `#/school/${sch.website.slug}`;
  };

  const handleSubmitAdmissionRequest = (schoolId: string, req: AdmissionRequest) => {
    const notification: SchoolNotification = {
      id: generateUid('ntf'),
      type: 'admission',
      title: `New Admission Request: ${req.studentName}`,
      message: `Submitted from school website by ${req.fatherName} (${req.mobile}). Review in Student > Admission Approval.`,
      targetRole: 'admin',
      relatedId: req.id,
      createdAt: todayISO(),
      read: false,
    };
    handleUpdateWorkspace(
      schoolId,
      (prev) => ({
        ...prev,
        admissionRequests: [req, ...(prev.admissionRequests || [])],
        notifications: [notification, ...(prev.notifications || [])],
      }),
      true
    );
  };

  const handleSubmitComplaint = (schoolId: string, complaint: StudentComplaint) => {
    const notification: SchoolNotification = {
      id: generateUid('ntf'),
      type: 'complaint',
      title: `Complaint: ${complaint.studentName} (${complaint.className}-${complaint.sectionName})`,
      message: `${complaint.subject} — Sent to Admin${
        complaint.classTeacherName && complaint.classTeacherName !== 'Unassigned'
          ? ` & Class Teacher ${complaint.classTeacherName}`
          : ''
      }.`,
      targetRole: complaint.classTeacherId ? 'both' : 'admin',
      targetTeacherId: complaint.classTeacherId,
      targetTeacherName: complaint.classTeacherName,
      relatedId: complaint.id,
      createdAt: todayISO(),
      read: false,
    };
    handleUpdateWorkspace(
      schoolId,
      (prev) => ({
        ...prev,
        complaints: [complaint, ...(prev.complaints || [])],
        notifications: [notification, ...(prev.notifications || [])],
      }),
      true
    );
  };

  const handleUpdateWorkspace = (
    schoolId: string,
    updater: (prev: SchoolWorkspaceData) => SchoolWorkspaceData,
    immediate = false
  ) => {
    setWorkspaces((prev) => {
      const nextWs = updater(prev[schoolId] || createEmptyWorkspace());
      if (!guestDemo) {
        if (immediate) {
          void upsertWorkspaceRemote(schoolId, nextWs);
        } else {
          upsertWorkspaceDebounced(schoolId, nextWs);
        }
      }
      return {
        ...prev,
        [schoolId]: nextWs,
      };
    });
  };

  const activeSchool = activeSchoolId
    ? schools.find((s) => s.id === activeSchoolId) || null
    : null;

  const activeWorkspace = activeSchoolId
    ? workspaces[activeSchoolId] || createEmptyWorkspace()
    : createEmptyWorkspace();

  return (
    <>
      {view === 'landing' && (
        <LandingPage
          onCreateAccount={() => setView('register')}
          onLogin={() => setView('login')}
          onTryDemo={() => {
            const demoSchool = schools.find((s) => s.status === 'Approved') || schools[0];
            if (demoSchool) {
              setGuestDemo(true);
              setSuperAdminPreview(false);
              setActiveSchoolId(demoSchool.id);
              setView('schooladmin');
              pushToast('Opened Live Demo. Explore any module, then apply for your School Admin ID.', 'info');
            } else {
              pushToast('No schools added yet. Register a school or login as Super Admin first.', 'info');
            }
          }}
        />
      )}

      {view === 'register' && (
        <CreateAccountView
          existingSchools={schools}
          onRegisterSchool={handleRegisterSchool}
          onBackHome={() => setView('landing')}
          onGoLogin={() => setView('login')}
        />
      )}

      {view === 'login' && (
        <LoginView
          schools={schools}
          onSuperAdminLogin={() => {
            setSuperAdminPreview(false);
            setActiveSchoolId(null);
            setView('superadmin');
            pushToast('Signed in as Super Admin (Demo).', 'success');
          }}
          onSchoolAdminLogin={(schoolId) => {
            const sch = schools.find((s) => s.id === schoolId);
            setSuperAdminPreview(false);
            setActiveSchoolId(schoolId);
            setView('schooladmin');
            pushToast(`Welcome to ${sch?.schoolName || 'School Dashboard'}.`, 'success');
          }}
          onBackHome={() => setView('landing')}
          onCreateAccount={() => setView('register')}
        />
      )}

      {view === 'superadmin' && (
        <SuperAdminDashboard
          schools={schools}
          darkMode={darkMode}
          onToggleDark={() => setDarkMode((d) => !d)}
          onUpdateSchool={handleUpdateSchool}
          onCreateSchool={handleRegisterSchool}
          onDeleteSchool={handleDeleteSchool}
          onOpenSchoolDashboard={(schoolId) => {
            setSuperAdminPreview(true);
            setActiveSchoolId(schoolId);
            setView('schooladmin');
          }}
          onOpenSchoolWebsite={(schoolId) => handleOpenSchoolWebsite(schoolId, 'superadmin')}
          onLogout={() => {
            clearWebsiteHash();
            setActiveSchoolId(null);
            setSuperAdminPreview(false);
            setView('landing');
          }}
          onToast={pushToast}
          onConfirm={setConfirmState}
        />
      )}

      {view === 'schooladmin' && activeSchool && (
        <SchoolAdminShell
          school={activeSchool}
          data={activeWorkspace}
          darkMode={darkMode}
          isSuperAdminPreview={superAdminPreview}
          isGuestDemo={guestDemo}
          onToggleDark={() => setDarkMode((d) => !d)}
          onUpdateSchool={(updater) => handleUpdateSchool(activeSchool.id, updater)}
          onUpdateData={(updater) => handleUpdateWorkspace(activeSchool.id, updater)}
          onBackToSuperAdmin={() => {
            clearWebsiteHash();
            setSuperAdminPreview(false);
            setGuestDemo(false);
            setView('superadmin');
          }}
          onOpenWebsite={() => handleOpenSchoolWebsite(activeSchool.id, 'schooladmin')}
          onApplyForAccount={() => {
            clearWebsiteHash();
            setGuestDemo(false);
            setSuperAdminPreview(false);
            setActiveSchoolId(null);
            setView('register');
          }}
          onLogout={() => {
            clearWebsiteHash();
            setActiveSchoolId(null);
            setSuperAdminPreview(false);
            setGuestDemo(false);
            setView('landing');
          }}
          onToast={pushToast}
          onConfirm={setConfirmState}
        />
      )}

      {view === 'schoolwebsite' && activeSchool && (
        <SchoolWebsiteView
          school={activeSchool}
          data={activeWorkspace}
          onSubmitAdmissionRequest={(req) => handleSubmitAdmissionRequest(activeSchool.id, req)}
          onSubmitComplaint={(cmp) => handleSubmitComplaint(activeSchool.id, cmp)}
          onBack={() => {
            clearWebsiteHash();
            setView(websiteReturnView);
          }}
          onToast={pushToast}
        />
      )}

      <ToastContainer
        toasts={toasts}
        onDismiss={(id) => setToasts((prev) => prev.filter((t) => t.id !== id))}
      />
      <ConfirmDialog
        state={confirmState}
        onCancel={() => setConfirmState(null)}
      />
    </>
  );
}
