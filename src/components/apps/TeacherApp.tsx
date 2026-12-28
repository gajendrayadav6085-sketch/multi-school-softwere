import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  Bell,
  Edit3,
  FileSpreadsheet,
  Home,
  IndianRupee,
  LogOut,
  Mail,
  MapPin,
  Megaphone,
  Phone,
  Plus,
  Search,
  Shield,
  Trash2,
  User,
  Users,
} from 'lucide-react';
import {
  ConfirmState,
  FeePayment,
  MarksheetEntry,
  SchoolAccount,
  SchoolNotice,
  SchoolWorkspaceData,
  Student,
  Teacher,
  ToastItem,
} from '../../types';
import {
  formatDateDisplay,
  formatINR,
  generateUid,
  generateUniqueRollNumber,
  todayISO,
} from '../../utils/helpers';
import { OfflineIndicator, PWAInstallButton } from '../../utils/usePWAInstall';
import {
  Avatar,
  ConfirmDialog,
  INPUT_CLASS,
  LABEL_CLASS,
  Modal,
  ToastContainer,
} from '../common/UI';
import { AddFee, FeeRecord } from '../school/FeeModules';
import { AddMarks, MarksheetPrint, MarksheetRecord } from '../school/MarksheetModules';

type AppTab = 'home' | 'student' | 'fee' | 'marksheet' | 'profile';
type AuthSession =
  | { role: 'principal' }
  | { role: 'teacher'; teacherId: string };

export function TeacherApp({
  school,
  data,
  onUpdateData,
}: {
  school: SchoolAccount;
  data: SchoolWorkspaceData;
  onUpdateData: (updater: (prev: SchoolWorkspaceData) => SchoolWorkspaceData) => void;
}) {
  const sessionKey = `teacher_app_session_${school.id}`;
  const [session, setSession] = useState<AuthSession | null>(() => {
    try {
      const raw = localStorage.getItem(sessionKey);
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  });

  // Login state
  const [loginMode, setLoginMode] = useState<'teacher' | 'principal'>('teacher');
  const [teacherIdInput, setTeacherIdInput] = useState('');
  const [teacherPhoneInput, setTeacherPhoneInput] = useState('');
  const [principalIdInput, setPrincipalIdInput] = useState('');
  const [principalPassInput, setPrincipalPassInput] = useState('');
  const [loginError, setLoginError] = useState('');

  // App UI state
  const [tab, setTab] = useState<AppTab>('home');
  const [feeSubTab, setFeeSubTab] = useState<'record' | 'add'>('record');
  const [marksSubTab, setMarksSubTab] = useState<'record' | 'add' | 'print'>('record');
  const [editingMarksheet, setEditingMarksheet] = useState<MarksheetEntry | null>(null);

  // Student add/edit popup modal state
  const [stuSearch, setStuSearch] = useState('');
  const [stuModalOpen, setStuModalOpen] = useState(false);
  const [editingStudent, setEditingStudent] = useState<Student | null>(null);
  const [stuForm, setStuForm] = useState({
    name: '',
    fatherName: '',
    motherName: '',
    mobile: '',
    email: '',
    address: '',
    classId: '',
    sectionId: '',
  });

  // Notice modal (ONLY Principal)
  const [noticeModalOpen, setNoticeModalOpen] = useState(false);
  const [noticeTitle, setNoticeTitle] = useState('');
  const [noticeMessage, setNoticeMessage] = useState('');
  const [noticeAudience, setNoticeAudience] = useState<SchoolNotice['audience']>('all');

  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const [confirmState, setConfirmState] = useState<ConfirmState | null>(null);

  const pushToast = (message: string, type: ToastItem['type'] = 'info') => {
    const id = generateUid('toast');
    setToasts((p) => [...p, { id, message, type }]);
    setTimeout(() => setToasts((p) => p.filter((t) => t.id !== id)), 3800);
  };

  const normalizePhone = (p: string) => p.replace(/\D/g, '').slice(-10);
  const schoolName = school.website?.seoTitle?.trim() || school.profile.schoolName;
  const websiteHref = school.website?.slug
    ? `./school-website.html?school=${encodeURIComponent(school.website.slug)}`
    : './index.html';

  const currentTeacher: Teacher | null = useMemo(() => {
    if (session?.role !== 'teacher') return null;
    return data.teachers.find((t) => t.id === session.teacherId) || null;
  }, [session, data.teachers]);

  const isPrincipal = session?.role === 'principal';
  const assignedClassId = currentTeacher?.assignedClassId || '';
  const assignedSectionId = currentTeacher?.assignedSectionId || '';

  // Strictly scoped workspace data: Principal sees whole school, Teacher sees assigned class-section ONLY
  const scopedData: SchoolWorkspaceData = useMemo(() => {
    if (!session || isPrincipal) return data;
    const myClasses = data.classes
      .filter((c) => c.id === assignedClassId)
      .map((c) => ({
        ...c,
        sections: c.sections.filter((s) => s.id === assignedSectionId),
      }));
    const myStudents = data.students.filter(
      (s) => s.classId === assignedClassId && s.sectionId === assignedSectionId
    );
    const myStudentIds = new Set(myStudents.map((s) => s.id));
    return {
      ...data,
      classes: myClasses.length > 0 ? myClasses : data.classes.filter((c) => c.id === assignedClassId),
      students: myStudents,
      feeAccounts: data.feeAccounts.filter((f) => myStudentIds.has(f.studentId)),
      marksheets: data.marksheets.filter((m) => myStudentIds.has(m.studentId)),
    };
  }, [session, isPrincipal, data, assignedClassId, assignedSectionId]);

  const handleTeacherLogin = (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError('');
    const tid = teacherIdInput.trim().toLowerCase();
    const mob = normalizePhone(teacherPhoneInput);
    const found = data.teachers.find(
      (t) => t.teacherId.trim().toLowerCase() === tid && normalizePhone(t.mobile) === mob
    );
    if (!found) {
      setLoginError('Invalid Teacher ID or Registered Phone Number.');
      return;
    }
    const next: AuthSession = { role: 'teacher', teacherId: found.id };
    setSession(next);
    setTab('home');
    try {
      localStorage.setItem(sessionKey, JSON.stringify(next));
    } catch {
      // ignore
    }
    pushToast(`Welcome, ${found.name}!`, 'success');
  };

  const handlePrincipalLogin = (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError('');
    const expectedId = (school.profile.principalId || '').trim().toLowerCase();
    const expectedPass = school.profile.principalPassword || '';
    if (
      !expectedId ||
      principalIdInput.trim().toLowerCase() !== expectedId ||
      principalPassInput !== expectedPass
    ) {
      setLoginError('Invalid Principal ID or Password. Check School Admin > School Setting.');
      return;
    }
    const next: AuthSession = { role: 'principal' };
    setSession(next);
    setTab('home');
    try {
      localStorage.setItem(sessionKey, JSON.stringify(next));
    } catch {
      // ignore
    }
    pushToast(`Welcome, Principal ${school.profile.principalName}!`, 'success');
  };

  const handleLogout = () => {
    setSession(null);
    setTeacherIdInput('');
    setTeacherPhoneInput('');
    setPrincipalIdInput('');
    setPrincipalPassInput('');
    try {
      localStorage.removeItem(sessionKey);
    } catch {
      // ignore
    }
    pushToast('Logged out successfully.', 'info');
  };

  // Dual Login Screen
  if (!session || (session.role === 'teacher' && !currentTeacher)) {
    const sampleTeacher = data.teachers[0];
    return (
      <div className="min-h-screen bg-slate-100 dark:bg-slate-950 flex flex-col justify-between">
        <header className="bg-gradient-to-br from-violet-800 via-indigo-800 to-blue-800 text-white px-4 pt-6 pb-14 shadow-lg">
          <div className="max-w-md mx-auto">
            <div className="flex items-center justify-between gap-2 mb-5">
              <a
                href={websiteHref}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-violet-100 hover:text-white"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                School Website
              </a>
              <PWAInstallButton appName={`${schoolName}`} compact />
            </div>
            <div className="flex items-center gap-3.5">
              <Avatar
                src={school.profile.logoUrl}
                name={schoolName}
                size="lg"
                className="bg-white border-2 border-white/40 shrink-0"
              />
              <div className="min-w-0">
                <span className="inline-block text-[10px] font-semibold uppercase tracking-wider bg-white/15 px-2 py-0.5 rounded mb-1">
                  Teacher &amp; Principal App
                </span>
                <h1 className="font-display font-bold text-lg leading-snug break-words">
                  {schoolName}
                </h1>
              </div>
            </div>
            <div className="mt-3 text-xs text-violet-100 space-y-1">
              <p className="flex items-start gap-1.5">
                <MapPin className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                <span>{school.profile.address}</span>
              </p>
              <div className="flex flex-wrap gap-x-4 gap-y-1">
                <span className="flex items-center gap-1 font-mono">
                  <Phone className="w-3 h-3" /> {school.profile.mobile}
                </span>
                <span className="flex items-center gap-1">
                  <Mail className="w-3 h-3" /> {school.profile.email}
                </span>
              </div>
            </div>
          </div>
        </header>

        <main className="flex-1 px-4 -mt-8 pb-8">
          <div className="max-w-md mx-auto bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xl p-6">
            {/* Role Toggle */}
            <div className="grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-slate-100 dark:bg-slate-800 mb-5">
              <button
                type="button"
                onClick={() => {
                  setLoginMode('teacher');
                  setLoginError('');
                }}
                className={`py-2.5 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                  loginMode === 'teacher'
                    ? 'bg-violet-700 text-white shadow-sm'
                    : 'text-slate-600 dark:text-slate-300'
                }`}
              >
                Teacher Login
              </button>
              <button
                type="button"
                onClick={() => {
                  setLoginMode('principal');
                  setLoginError('');
                }}
                className={`py-2.5 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                  loginMode === 'principal'
                    ? 'bg-blue-700 text-white shadow-sm'
                    : 'text-slate-600 dark:text-slate-300'
                }`}
              >
                Principal Login
              </button>
            </div>

            {loginMode === 'teacher' ? (
              <form onSubmit={handleTeacherLogin} className="space-y-4">
                <div>
                  <label className={LABEL_CLASS}>Teacher ID *</label>
                  <input
                    className={`${INPUT_CLASS} font-mono`}
                    value={teacherIdInput}
                    onChange={(e) => setTeacherIdInput(e.target.value)}
                    placeholder="TCH-240101"
                    required
                  />
                </div>
                <div>
                  <label className={LABEL_CLASS}>Registered Phone Number *</label>
                  <input
                    type="tel"
                    className={`${INPUT_CLASS} font-mono`}
                    value={teacherPhoneInput}
                    onChange={(e) => setTeacherPhoneInput(e.target.value)}
                    placeholder="10-digit Phone Number"
                    required
                  />
                </div>
                {loginError && (
                  <p className="rounded-lg bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 px-3 py-2 text-xs text-rose-700 dark:text-rose-300">
                    {loginError}
                  </p>
                )}
                <button
                  type="submit"
                  className="w-full py-3 rounded-xl bg-violet-700 hover:bg-violet-800 text-white text-sm font-bold cursor-pointer"
                >
                  Login as Teacher
                </button>
                {sampleTeacher && (
                  <button
                    type="button"
                    onClick={() => {
                      setTeacherIdInput(sampleTeacher.teacherId);
                      setTeacherPhoneInput(normalizePhone(sampleTeacher.mobile));
                    }}
                    className="w-full text-left px-3 py-2 rounded-lg border border-violet-200 dark:border-violet-800 bg-violet-50/70 dark:bg-violet-950/40 text-xs text-violet-900 dark:text-violet-200 cursor-pointer"
                  >
                    Demo Teacher: <strong>{sampleTeacher.name}</strong> ·{' '}
                    <span className="font-mono">{sampleTeacher.teacherId}</span> /{' '}
                    <span className="font-mono">{normalizePhone(sampleTeacher.mobile)}</span>
                  </button>
                )}
              </form>
            ) : (
              <form onSubmit={handlePrincipalLogin} className="space-y-4">
                <div>
                  <label className={LABEL_CLASS}>Principal ID *</label>
                  <input
                    className={`${INPUT_CLASS} font-mono`}
                    value={principalIdInput}
                    onChange={(e) => setPrincipalIdInput(e.target.value)}
                    placeholder="PRN-1001"
                    required
                  />
                </div>
                <div>
                  <label className={LABEL_CLASS}>Principal Password *</label>
                  <input
                    type="password"
                    className={`${INPUT_CLASS} font-mono`}
                    value={principalPassInput}
                    onChange={(e) => setPrincipalPassInput(e.target.value)}
                    placeholder="Enter Principal Password"
                    required
                  />
                </div>
                {loginError && (
                  <p className="rounded-lg bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 px-3 py-2 text-xs text-rose-700 dark:text-rose-300">
                    {loginError}
                  </p>
                )}
                <button
                  type="submit"
                  className="w-full py-3 rounded-xl bg-blue-700 hover:bg-blue-800 text-white text-sm font-bold cursor-pointer"
                >
                  Login as Principal
                </button>
                {school.profile.principalId && (
                  <button
                    type="button"
                    onClick={() => {
                      setPrincipalIdInput(school.profile.principalId || '');
                      setPrincipalPassInput(school.profile.principalPassword || '');
                    }}
                    className="w-full text-left px-3 py-2 rounded-lg border border-blue-200 dark:border-blue-800 bg-blue-50/70 dark:bg-blue-950/40 text-xs text-blue-900 dark:text-blue-200 cursor-pointer"
                  >
                    Demo Principal: <strong>{school.profile.principalName}</strong> ·{' '}
                    <span className="font-mono">{school.profile.principalId}</span> /{' '}
                    <span className="font-mono">{school.profile.principalPassword}</span>
                  </button>
                )}
              </form>
            )}
          </div>
        </main>

        <footer className="text-center text-[11px] text-slate-500 pb-6 px-4">
          {schoolName} · {school.profile.sessionLabel}
        </footer>
        <OfflineIndicator />
        <ToastContainer toasts={toasts} onDismiss={(id) => setToasts((p) => p.filter((t) => t.id !== id))} />
      </div>
    );
  }

  // Logged-in Helpers
  const getClassName = (id: string) => data.classes.find((c) => c.id === id)?.name || '—';
  const getSectionName = (classId: string, secId: string) =>
    data.classes.find((c) => c.id === classId)?.sections.find((s) => s.id === secId)?.name || '—';

  const displayName = isPrincipal ? school.profile.principalName : currentTeacher!.name;
  const displayScope = isPrincipal
    ? 'Full School Access'
    : `${getClassName(assignedClassId)} - Section ${getSectionName(assignedClassId, assignedSectionId)}`;

  const filteredStudents = scopedData.students.filter((s) => {
    const q = stuSearch.trim().toLowerCase();
    if (!q) return true;
    return (
      s.name.toLowerCase().includes(q) ||
      s.rollNumber.includes(q) ||
      s.mobile.includes(q)
    );
  });

  const relevantNotifications = (data.notifications || []).filter((n) => {
    if (isPrincipal) return true;
    return (n.targetRole === 'teacher' || n.targetRole === 'both') && n.targetTeacherId === currentTeacher!.id;
  });

  const visibleNotices = (data.notices || []).filter(
    (n) => isPrincipal || n.audience === 'all' || n.audience === 'teachers'
  );

  // Student Modal Actions
  const openAddStudent = () => {
    const defaultCls = isPrincipal ? data.classes[0] : data.classes.find((c) => c.id === assignedClassId);
    setEditingStudent(null);
    setStuForm({
      name: '',
      fatherName: '',
      motherName: '',
      mobile: '',
      email: '',
      address: '',
      classId: defaultCls?.id || '',
      sectionId: isPrincipal ? defaultCls?.sections[0]?.id || '' : assignedSectionId,
    });
    setStuModalOpen(true);
  };

  const openEditStudent = (s: Student) => {
    setEditingStudent(s);
    setStuForm({
      name: s.name,
      fatherName: s.fatherName,
      motherName: s.motherName,
      mobile: s.mobile,
      email: s.email,
      address: s.address,
      classId: s.classId,
      sectionId: s.sectionId,
    });
    setStuModalOpen(true);
  };

  const saveStudent = (e: React.FormEvent) => {
    e.preventDefault();
    if (!stuForm.name.trim() || !stuForm.mobile.trim() || !stuForm.classId || !stuForm.sectionId) {
      pushToast('Student name, mobile, class, and section are required.', 'error');
      return;
    }
    const targetClassId = isPrincipal ? stuForm.classId : assignedClassId;
    const targetSectionId = isPrincipal ? stuForm.sectionId : assignedSectionId;

    if (editingStudent) {
      onUpdateData((prev) => ({
        ...prev,
        students: prev.students.map((s) =>
          s.id === editingStudent.id
            ? {
                ...s,
                name: stuForm.name.trim(),
                fatherName: stuForm.fatherName.trim(),
                motherName: stuForm.motherName.trim(),
                mobile: stuForm.mobile.trim(),
                email: stuForm.email.trim(),
                address: stuForm.address.trim(),
                classId: targetClassId,
                sectionId: targetSectionId,
              }
            : s
        ),
      }));
      pushToast(`Updated ${stuForm.name.trim()}.`, 'success');
    } else {
      onUpdateData((prev) => {
        const cls = prev.classes.find((c) => c.id === targetClassId);
        const rollNumber = generateUniqueRollNumber(prev.students.map((s) => s.rollNumber));
        const newStudent: Student = {
          id: generateUid('stu'),
          rollNumber,
          name: stuForm.name.trim(),
          email: stuForm.email.trim(),
          classId: targetClassId,
          sectionId: targetSectionId,
          fatherName: stuForm.fatherName.trim(),
          motherName: stuForm.motherName.trim(),
          mobile: stuForm.mobile.trim(),
          address: stuForm.address.trim(),
          photoUrl: '',
          admissionDate: todayISO(),
          documents: [],
        };
        return {
          ...prev,
          students: [newStudent, ...prev.students],
          feeAccounts: [
            ...prev.feeAccounts,
            {
              studentId: newStudent.id,
              totalSessionFee: cls?.defaultSessionFee || 0,
              payments: [],
            },
          ],
        };
      });
      pushToast(`Added ${stuForm.name.trim()} successfully!`, 'success');
    }
    setStuModalOpen(false);
  };

  const deleteStudent = (s: Student) => {
    setConfirmState({
      title: `Delete ${s.name}?`,
      description: `Remove Roll ${s.rollNumber} from school records?`,
      confirmLabel: 'Delete',
      danger: true,
      onConfirm: () => {
        onUpdateData((prev) => ({
          ...prev,
          students: prev.students.filter((x) => x.id !== s.id),
        }));
        pushToast(`Deleted ${s.name}.`, 'info');
      },
    });
  };

  // Notice Creation (ONLY Principal)
  const handleCreateNotice = (e: React.FormEvent) => {
    e.preventDefault();
    if (!isPrincipal) return;
    if (!noticeTitle.trim() || !noticeMessage.trim()) {
      pushToast('Title and message are required.', 'error');
      return;
    }
    const n: SchoolNotice = {
      id: generateUid('ntc'),
      title: noticeTitle.trim(),
      message: noticeMessage.trim(),
      audience: noticeAudience,
      createdByRole: 'principal',
      createdByName: school.profile.principalName,
      createdAt: todayISO(),
    };
    onUpdateData((prev) => ({
      ...prev,
      notices: [n, ...(prev.notices || [])],
    }));
    setNoticeTitle('');
    setNoticeMessage('');
    setNoticeModalOpen(false);
    pushToast('Notice published to Student & Teacher Apps!', 'success');
  };

  const handleDeleteNotice = (id: string) => {
    if (!isPrincipal) return;
    onUpdateData((prev) => ({
      ...prev,
      notices: (prev.notices || []).filter((n) => n.id !== id),
    }));
    pushToast('Notice deleted.', 'info');
  };

  // Fee handlers (Admin parity)
  const handleSaveFeePayment = (
    studentId: string,
    totalSessionFee: number,
    payment: FeePayment
  ) => {
    onUpdateData((prev) => {
      const exists = prev.feeAccounts.some((f) => f.studentId === studentId);
      return {
        ...prev,
        feeAccounts: exists
          ? prev.feeAccounts.map((f) =>
              f.studentId === studentId
                ? { ...f, totalSessionFee, payments: [...f.payments, payment] }
                : f
            )
          : [...prev.feeAccounts, { studentId, totalSessionFee, payments: [payment] }],
      };
    });
  };

  const handleUpdateFeePayment = (studentId: string, updated: FeePayment) => {
    onUpdateData((prev) => ({
      ...prev,
      feeAccounts: prev.feeAccounts.map((f) =>
        f.studentId === studentId
          ? { ...f, payments: f.payments.map((p) => (p.id === updated.id ? updated : p)) }
          : f
      ),
    }));
  };

  const handleDeleteFeePayment = (studentId: string, paymentId: string) => {
    onUpdateData((prev) => ({
      ...prev,
      feeAccounts: prev.feeAccounts.map((f) =>
        f.studentId === studentId
          ? { ...f, payments: f.payments.filter((p) => p.id !== paymentId) }
          : f
      ),
    }));
  };

  // Marksheet handlers (Admin parity)
  const handleSaveMarksheet = (entry: MarksheetEntry) => {
    onUpdateData((prev) => {
      const idx = prev.marksheets.findIndex(
        (m) => m.id === entry.id || (m.studentId === entry.studentId && m.examId === entry.examId)
      );
      if (idx >= 0) {
        const next = [...prev.marksheets];
        next[idx] = entry;
        return { ...prev, marksheets: next };
      }
      return { ...prev, marksheets: [entry, ...prev.marksheets] };
    });
    pushToast('Marksheet saved.', 'success');
    setMarksSubTab('record');
    setEditingMarksheet(null);
  };

  const handleDeleteMarksheet = (entry: MarksheetEntry) => {
    setConfirmState({
      title: 'Delete Marksheet?',
      description: 'Remove this exam marksheet?',
      confirmLabel: 'Delete',
      danger: true,
      onConfirm: () => {
        onUpdateData((prev) => ({
          ...prev,
          marksheets: prev.marksheets.filter((m) => m.id !== entry.id),
        }));
        pushToast('Marksheet deleted.', 'info');
      },
    });
  };

  const modalClassObj = data.classes.find((c) => c.id === stuForm.classId);

  return (
    <div className="min-h-screen bg-slate-100 dark:bg-slate-950 text-slate-900 dark:text-slate-100 pb-24">
      {/* Header */}
      <header className="no-print sticky top-0 z-30 bg-gradient-to-r from-violet-800 to-blue-800 text-white px-4 py-3 shadow-md">
        <div className="max-w-5xl mx-auto flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <Avatar
              src={school.profile.logoUrl}
              name={schoolName}
              size="sm"
              className="bg-white shrink-0"
            />
            <div className="min-w-0">
              <p className="font-display font-bold text-sm truncate">{schoolName}</p>
              <p className="text-[11px] text-violet-100 truncate">
                {isPrincipal ? 'Principal' : 'Teacher'} · {displayScope}
              </p>
            </div>
          </div>
          <PWAInstallButton appName={`${schoolName}`} compact />
        </div>
      </header>

      <main className="max-w-5xl mx-auto p-4 space-y-5">
        {/* HOME DASHBOARD */}
        {tab === 'home' && (
          <>
            <div className="rounded-2xl bg-gradient-to-br from-violet-700 via-indigo-700 to-blue-700 text-white p-5 sm:p-6 shadow-lg">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div className="flex items-center gap-4 min-w-0">
                  <Avatar
                    src={currentTeacher?.photoUrl || ''}
                    name={displayName}
                    size="lg"
                    className="bg-white text-violet-800 border-2 border-white/50 shrink-0"
                  />
                  <div className="min-w-0">
                    <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider bg-white/20 px-2 py-0.5 rounded">
                      <Shield className="w-3 h-3" />
                      {isPrincipal ? 'Principal Login' : 'Class Teacher Login'}
                    </span>
                    <h2 className="font-display font-bold text-xl mt-1 truncate">
                      Welcome, {displayName}
                    </h2>
                    <p className="text-xs text-violet-100 mt-0.5">{displayScope}</p>
                  </div>
                </div>
                {isPrincipal && (
                  <button
                    type="button"
                    onClick={() => setNoticeModalOpen(true)}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-white text-violet-800 text-xs font-bold shadow-sm hover:bg-violet-50 cursor-pointer"
                  >
                    <Plus className="w-4 h-4" /> Create Notice
                  </button>
                )}
              </div>

              <div className="grid grid-cols-3 gap-3 mt-5">
                <button
                  type="button"
                  onClick={() => setTab('student')}
                  className="text-left rounded-xl bg-white/15 hover:bg-white/20 p-3 cursor-pointer"
                >
                  <p className="text-[11px] text-violet-100">Students</p>
                  <p className="font-mono font-bold text-xl mt-0.5">{scopedData.students.length}</p>
                </button>
                <button
                  type="button"
                  onClick={() => setTab('marksheet')}
                  className="text-left rounded-xl bg-white/15 hover:bg-white/20 p-3 cursor-pointer"
                >
                  <p className="text-[11px] text-violet-100">Marksheets</p>
                  <p className="font-mono font-bold text-xl mt-0.5">{scopedData.marksheets.length}</p>
                </button>
                <div className="rounded-xl bg-white/15 p-3">
                  <p className="text-[11px] text-violet-100">Alerts</p>
                  <p className="font-mono font-bold text-xl mt-0.5">{relevantNotifications.length}</p>
                </div>
              </div>
            </div>

            {/* Complaint / School Notifications */}
            {relevantNotifications.length > 0 && (
              <section className="space-y-2.5">
                <h3 className="font-display font-bold text-base flex items-center gap-2">
                  <Bell className="w-4 h-4 text-rose-600" />
                  Notifications ({relevantNotifications.length})
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {relevantNotifications.slice(0, 4).map((n) => (
                    <div
                      key={n.id}
                      className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4"
                    >
                      <p className="text-sm font-semibold text-slate-900 dark:text-white">{n.title}</p>
                      <p className="text-xs text-slate-600 dark:text-slate-300 mt-1">{n.message}</p>
                      <p className="text-[11px] text-slate-400 mt-1.5">{formatDateDisplay(n.createdAt)}</p>
                    </div>
                  ))}
                </div>
              </section>
            )}

            {/* Notices Section (ONLY Principal can create/delete!) */}
            <section className="space-y-3">
              <div className="flex items-center justify-between gap-2">
                <h3 className="font-display font-bold text-base flex items-center gap-2">
                  <Megaphone className="w-4 h-4 text-violet-700 dark:text-violet-400" />
                  School Notices ({visibleNotices.length})
                </h3>
                {isPrincipal && (
                  <button
                    type="button"
                    onClick={() => setNoticeModalOpen(true)}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-violet-700 hover:bg-violet-800 text-white text-xs font-semibold cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" /> Add Notice
                  </button>
                )}
              </div>

              {visibleNotices.length === 0 ? (
                <div className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 text-center text-xs text-slate-500">
                  No notices published yet.
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {visibleNotices.map((n) => (
                    <article
                      key={n.id}
                      className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 flex flex-col justify-between gap-3"
                    >
                      <div>
                        <div className="flex items-start justify-between gap-2">
                          <h4 className="font-semibold text-sm">{n.title}</h4>
                          <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded bg-violet-100 dark:bg-violet-950 text-violet-700 dark:text-violet-300">
                            {n.createdByRole}
                          </span>
                        </div>
                        <p className="text-xs text-slate-600 dark:text-slate-300 mt-1.5 whitespace-pre-line">
                          {n.message}
                        </p>
                      </div>
                      <div className="flex items-center justify-between text-[11px] text-slate-400 pt-2 border-t border-slate-100 dark:border-slate-800">
                        <span>
                          {n.createdByName} · {formatDateDisplay(n.createdAt)} · For {n.audience}
                        </span>
                        {isPrincipal && (
                          <button
                            type="button"
                            onClick={() => handleDeleteNotice(n.id)}
                            className="p-1 text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/60 rounded cursor-pointer"
                            title="Delete Notice"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </article>
                  ))}
                </div>
              )}
            </section>
          </>
        )}

        {/* STUDENT TAB (with compact + popup button!) */}
        {tab === 'student' && (
          <div className="space-y-4">
            <div className="flex items-center justify-between gap-3">
              <div>
                <h2 className="font-display font-bold text-lg">
                  Students ({filteredStudents.length})
                </h2>
                <p className="text-xs text-slate-500">Scope: {displayScope}</p>
              </div>
              <button
                type="button"
                onClick={openAddStudent}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-violet-700 hover:bg-violet-800 text-white text-xs font-bold shadow-sm cursor-pointer"
                title="Add Student"
              >
                <Plus className="w-4 h-4" />
                Add
              </button>
            </div>

            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                className={`${INPUT_CLASS} pl-9`}
                value={stuSearch}
                onChange={(e) => setStuSearch(e.target.value)}
                placeholder="Search student name, roll number, or mobile..."
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {filteredStudents.length === 0 ? (
                <div className="md:col-span-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-8 text-center text-xs text-slate-500">
                  No students found in {displayScope}. Click <strong>+ Add</strong> to add one.
                </div>
              ) : (
                filteredStudents.map((s) => (
                  <div
                    key={s.id}
                    className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 flex items-center justify-between gap-3"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <Avatar src={s.photoUrl} name={s.name} size="md" />
                      <div className="min-w-0">
                        <p className="font-semibold text-sm truncate">{s.name}</p>
                        <p className="text-[11px] font-mono text-blue-700 dark:text-blue-400">
                          Roll: {s.rollNumber}
                        </p>
                        <p className="text-[11px] text-slate-500 truncate">
                          {getClassName(s.classId)}-{getSectionName(s.classId, s.sectionId)} · {s.mobile}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => openEditStudent(s)}
                        className="p-2 rounded-lg text-blue-700 hover:bg-blue-50 dark:hover:bg-blue-950/60 cursor-pointer"
                        title="Edit Student"
                      >
                        <Edit3 className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => deleteStudent(s)}
                        className="p-2 rounded-lg text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/60 cursor-pointer"
                        title="Delete Student"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>

            {/* Small floating + button on mobile for fast popup student creation */}
            <button
              type="button"
              onClick={openAddStudent}
              aria-label="Add Student"
              className="fixed right-4 bottom-20 z-30 w-12 h-12 rounded-full bg-violet-700 hover:bg-violet-800 text-white shadow-xl flex items-center justify-center cursor-pointer md:hidden"
            >
              <Plus className="w-6 h-6" />
            </button>
          </div>
        )}

        {/* FEE TAB (Full Admin Parity, Scoped) */}
        {tab === 'fee' && (
          <div className="space-y-4">
            <div className="no-print flex items-center gap-2 p-1 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 w-fit">
              <button
                type="button"
                onClick={() => setFeeSubTab('record')}
                className={`px-4 py-2 rounded-lg text-xs font-bold cursor-pointer ${
                  feeSubTab === 'record' ? 'bg-violet-700 text-white' : 'text-slate-600 dark:text-slate-300'
                }`}
              >
                Fee Record &amp; Receipts
              </button>
              <button
                type="button"
                onClick={() => setFeeSubTab('add')}
                className={`px-4 py-2 rounded-lg text-xs font-bold cursor-pointer ${
                  feeSubTab === 'add' ? 'bg-violet-700 text-white' : 'text-slate-600 dark:text-slate-300'
                }`}
              >
                Add Fee Payment
              </button>
            </div>
            {feeSubTab === 'add' ? (
              <AddFee
                data={scopedData}
                onSaveFeePayment={handleSaveFeePayment}
                onToast={pushToast}
              />
            ) : (
              <FeeRecord
                school={school}
                data={scopedData}
                onUpdatePayment={handleUpdateFeePayment}
                onDeletePayment={handleDeleteFeePayment}
                onToast={pushToast}
                onConfirm={setConfirmState}
              />
            )}
          </div>
        )}

        {/* MARKSHEET TAB (Full Admin Parity, Scoped) */}
        {tab === 'marksheet' && (
          <div className="space-y-4">
            <div className="no-print flex flex-wrap items-center gap-2 p-1 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 w-fit">
              <button
                type="button"
                onClick={() => setMarksSubTab('record')}
                className={`px-3.5 py-2 rounded-lg text-xs font-bold cursor-pointer ${
                  marksSubTab === 'record' ? 'bg-violet-700 text-white' : 'text-slate-600 dark:text-slate-300'
                }`}
              >
                Records
              </button>
              <button
                type="button"
                onClick={() => {
                  setEditingMarksheet(null);
                  setMarksSubTab('add');
                }}
                className={`px-3.5 py-2 rounded-lg text-xs font-bold cursor-pointer ${
                  marksSubTab === 'add' ? 'bg-violet-700 text-white' : 'text-slate-600 dark:text-slate-300'
                }`}
              >
                Add / Edit Marks
              </button>
              <button
                type="button"
                onClick={() => setMarksSubTab('print')}
                className={`px-3.5 py-2 rounded-lg text-xs font-bold cursor-pointer ${
                  marksSubTab === 'print' ? 'bg-violet-700 text-white' : 'text-slate-600 dark:text-slate-300'
                }`}
              >
                Print (A4)
              </button>
            </div>
            {marksSubTab === 'add' && (
              <AddMarks
                data={scopedData}
                editingEntry={editingMarksheet}
                onClearEditing={() => setEditingMarksheet(null)}
                onSaveMarksheet={handleSaveMarksheet}
                onToast={pushToast}
              />
            )}
            {marksSubTab === 'record' && (
              <MarksheetRecord
                school={school}
                data={scopedData}
                onEdit={(m) => {
                  setEditingMarksheet(m);
                  setMarksSubTab('add');
                }}
                onDelete={handleDeleteMarksheet}
                onGoAdd={() => {
                  setEditingMarksheet(null);
                  setMarksSubTab('add');
                }}
              />
            )}
            {marksSubTab === 'print' && (
              <MarksheetPrint school={school} data={scopedData} onToast={pushToast} />
            )}
          </div>
        )}

        {/* PROFILE TAB */}
        {tab === 'profile' && (
          <div className="max-w-lg mx-auto rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 space-y-5">
            <div className="flex flex-col items-center text-center pb-4 border-b border-slate-200 dark:border-slate-800">
              <Avatar src={currentTeacher?.photoUrl || ''} name={displayName} size="xl" />
              <h3 className="mt-3 font-display font-bold text-lg">{displayName}</h3>
              <span className="mt-1 text-[11px] font-bold uppercase px-2.5 py-0.5 rounded bg-violet-100 dark:bg-violet-950 text-violet-700 dark:text-violet-300">
                {isPrincipal ? 'Principal' : 'Teacher'}
              </span>
              <p className="text-xs text-slate-500 mt-1">{displayScope}</p>
            </div>
            <dl className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
              {(isPrincipal
                ? [
                    { label: 'Principal ID', value: school.profile.principalId || '—', mono: true },
                    { label: 'School Name', value: schoolName },
                    { label: 'Phone', value: school.profile.mobile, mono: true },
                    { label: 'Email', value: school.profile.email },
                    { label: 'Session', value: school.profile.sessionLabel },
                    { label: 'Address', value: school.profile.address },
                  ]
                : [
                    { label: 'Teacher ID', value: currentTeacher!.teacherId, mono: true },
                    { label: 'Subject', value: currentTeacher!.subject },
                    { label: 'Phone', value: currentTeacher!.mobile, mono: true },
                    { label: 'Email', value: currentTeacher!.email || '—' },
                    { label: 'Monthly Salary', value: formatINR(currentTeacher!.monthlySalary), mono: true },
                    { label: 'Joined Date', value: formatDateDisplay(currentTeacher!.joinedDate) },
                  ]
              ).map((item) => (
                <div
                  key={item.label}
                  className="rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-100 dark:border-slate-800 p-3"
                >
                  <dt className="text-[11px] text-slate-500">{item.label}</dt>
                  <dd className={`font-medium mt-0.5 break-words ${item.mono ? 'font-mono' : ''}`}>
                    {item.value}
                  </dd>
                </div>
              ))}
            </dl>
          </div>
        )}
      </main>

      {/* Bottom Menu Bar */}
      <nav className="no-print fixed bottom-0 left-0 right-0 z-40 bg-white dark:bg-slate-900 border-t border-slate-200 dark:border-slate-800 shadow-[0_-4px_16px_rgba(0,0,0,0.06)]">
        <div className="max-w-5xl mx-auto grid grid-cols-6">
          {[
            { id: 'home', label: 'Home', icon: <Home className="w-4 h-4 sm:w-5 sm:h-5" /> },
            { id: 'student', label: 'Student', icon: <Users className="w-4 h-4 sm:w-5 sm:h-5" /> },
            { id: 'fee', label: 'Fee', icon: <IndianRupee className="w-4 h-4 sm:w-5 sm:h-5" /> },
            { id: 'marksheet', label: 'Marks', icon: <FileSpreadsheet className="w-4 h-4 sm:w-5 sm:h-5" /> },
            { id: 'profile', label: 'Profile', icon: <User className="w-4 h-4 sm:w-5 sm:h-5" /> },
          ].map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id as AppTab)}
              className={`py-2.5 flex flex-col items-center justify-center gap-1 text-[10px] sm:text-[11px] font-semibold cursor-pointer ${
                tab === item.id
                  ? 'text-violet-700 dark:text-violet-400'
                  : 'text-slate-500 dark:text-slate-400'
              }`}
            >
              {item.icon}
              <span>{item.label}</span>
            </button>
          ))}
          <button
            type="button"
            onClick={handleLogout}
            className="py-2.5 flex flex-col items-center justify-center gap-1 text-[10px] sm:text-[11px] font-semibold text-rose-600 dark:text-rose-400 cursor-pointer"
          >
            <LogOut className="w-4 h-4 sm:w-5 sm:h-5" />
            <span>Logout</span>
          </button>
        </div>
      </nav>

      {/* Add/Edit Student Popup Modal */}
      <Modal
        open={stuModalOpen}
        title={editingStudent ? 'Edit Student' : 'Add New Student'}
        subtitle={isPrincipal ? 'Any class & section' : `Locked to ${displayScope}`}
        onClose={() => setStuModalOpen(false)}
        size="md"
      >
        <form onSubmit={saveStudent} className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          <div className="sm:col-span-2">
            <label className={LABEL_CLASS}>Student Full Name *</label>
            <input
              className={INPUT_CLASS}
              value={stuForm.name}
              onChange={(e) => setStuForm((f) => ({ ...f, name: e.target.value }))}
              required
            />
          </div>
          <div>
            <label className={LABEL_CLASS}>Class *</label>
            <select
              className={INPUT_CLASS}
              value={stuForm.classId}
              disabled={!isPrincipal}
              onChange={(e) => {
                const c = data.classes.find((x) => x.id === e.target.value);
                setStuForm((f) => ({
                  ...f,
                  classId: e.target.value,
                  sectionId: c?.sections[0]?.id || '',
                }));
              }}
              required
            >
              {data.classes.map((c) => (
                <option key={c.id} value={c.id}>{c.name}</option>
              ))}
            </select>
          </div>
          <div>
            <label className={LABEL_CLASS}>Section *</label>
            <select
              className={INPUT_CLASS}
              value={stuForm.sectionId}
              disabled={!isPrincipal}
              onChange={(e) => setStuForm((f) => ({ ...f, sectionId: e.target.value }))}
              required
            >
              {(modalClassObj?.sections || []).map((s) => (
                <option key={s.id} value={s.id}>Section {s.name}</option>
              ))}
            </select>
          </div>
          <div>
            <label className={LABEL_CLASS}>Father Name</label>
            <input
              className={INPUT_CLASS}
              value={stuForm.fatherName}
              onChange={(e) => setStuForm((f) => ({ ...f, fatherName: e.target.value }))}
            />
          </div>
          <div>
            <label className={LABEL_CLASS}>Mother Name</label>
            <input
              className={INPUT_CLASS}
              value={stuForm.motherName}
              onChange={(e) => setStuForm((f) => ({ ...f, motherName: e.target.value }))}
            />
          </div>
          <div>
            <label className={LABEL_CLASS}>Mobile Number *</label>
            <input
              type="tel"
              className={`${INPUT_CLASS} font-mono`}
              value={stuForm.mobile}
              onChange={(e) => setStuForm((f) => ({ ...f, mobile: e.target.value }))}
              required
            />
          </div>
          <div>
            <label className={LABEL_CLASS}>Email</label>
            <input
              type="email"
              className={INPUT_CLASS}
              value={stuForm.email}
              onChange={(e) => setStuForm((f) => ({ ...f, email: e.target.value }))}
            />
          </div>
          <div className="sm:col-span-2">
            <label className={LABEL_CLASS}>Address</label>
            <input
              className={INPUT_CLASS}
              value={stuForm.address}
              onChange={(e) => setStuForm((f) => ({ ...f, address: e.target.value }))}
            />
          </div>
          <div className="sm:col-span-2 flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setStuModalOpen(false)}
              className="px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-xs cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 rounded-lg bg-violet-700 hover:bg-violet-800 text-white text-xs font-bold cursor-pointer"
            >
              {editingStudent ? 'Save Changes' : 'Add Student'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Principal Create Notice Modal */}
      {isPrincipal && (
        <Modal
          open={noticeModalOpen}
          title="Publish School Notice"
          subtitle="Appears in Student App & Teacher App"
          onClose={() => setNoticeModalOpen(false)}
          size="md"
        >
          <form onSubmit={handleCreateNotice} className="space-y-4">
            <div>
              <label className={LABEL_CLASS}>Notice Title *</label>
              <input
                className={INPUT_CLASS}
                value={noticeTitle}
                onChange={(e) => setNoticeTitle(e.target.value)}
                required
              />
            </div>
            <div>
              <label className={LABEL_CLASS}>Audience</label>
              <select
                className={INPUT_CLASS}
                value={noticeAudience}
                onChange={(e) => setNoticeAudience(e.target.value as SchoolNotice['audience'])}
              >
                <option value="all">All (Students & Teachers)</option>
                <option value="students">Students Only</option>
                <option value="teachers">Teachers Only</option>
              </select>
            </div>
            <div>
              <label className={LABEL_CLASS}>Message *</label>
              <textarea
                rows={4}
                className={INPUT_CLASS}
                value={noticeMessage}
                onChange={(e) => setNoticeMessage(e.target.value)}
                required
              />
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setNoticeModalOpen(false)}
                className="px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-xs cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-5 py-2 rounded-lg bg-violet-700 text-white text-xs font-bold cursor-pointer"
              >
                Publish Notice
              </button>
            </div>
          </form>
        </Modal>
      )}

      <OfflineIndicator />
      <ToastContainer toasts={toasts} onDismiss={(id) => setToasts((p) => p.filter((t) => t.id !== id))} />
      <ConfirmDialog state={confirmState} onCancel={() => setConfirmState(null)} />
    </div>
  );
}
