import React, { useState } from 'react';
import {
  ArrowLeft,
  Bell,
  BookOpen,
  ChevronDown,
  FileSpreadsheet,
  GraduationCap,
  IndianRupee,
  LayoutDashboard,
  LogOut,
  Megaphone,
  Menu,
  Moon,
  Settings,
  Sun,
  Users,
  X,
} from 'lucide-react';
import {
  AdmissionRequest,
  ConfirmState,
  FeePayment,
  MarksheetEntry,
  SalaryPayment,
  SchoolAccount,
  SchoolModule,
  SchoolNotice,
  SchoolNotification,
  SchoolWorkspaceData,
  Student,
  StudentComplaint,
  Teacher,
} from '../../types';
import { generateUid, generateUniqueRollNumber, todayISO } from '../../utils/helpers';
import { Avatar } from '../common/UI';
import { DashboardOverview } from './DashboardOverview';
import {
  StudentAdmission,
  StudentDocuments,
  StudentPromotion,
  StudentRecord,
} from './StudentModules';
import { ClassManagement } from './ClassManagement';
import { AddTeacher, SalaryDistribute, TeacherRecord } from './TeacherModules';
import {
  AddMarks,
  MarksheetCustomize,
  MarksheetPrint,
  MarksheetRecord,
} from './MarksheetModules';
import { AddFee, FeeRecord } from './FeeModules';
import { SchoolSettings } from './SchoolSettings';
import {
  AdmissionApprovalModule,
  ComplaintsModule,
  NotificationsModule,
} from './AdmissionApprovalAndComplaints';
import { NoticeModule } from './NoticeModule';

interface NavGroup {
  id: string;
  label: string;
  icon: React.ReactNode;
  direct?: SchoolModule;
  children?: { label: string; module: SchoolModule }[];
}

const NAV_GROUPS: NavGroup[] = [
  { id: 'dashboard', label: 'Dashboard', icon: <LayoutDashboard className="w-4 h-4" />, direct: 'dashboard' },
  {
    id: 'student',
    label: 'Student',
    icon: <GraduationCap className="w-4 h-4" />,
    children: [
      { label: 'Admission', module: 'student-admission' },
      { label: 'Admission Approval', module: 'student-admission-approval' },
      { label: 'Student Record', module: 'student-record' },
      { label: 'Promotion', module: 'student-promotion' },
      { label: 'Upload Document', module: 'student-documents' },
      { label: 'Complaints', module: 'complaints' },
    ],
  },
  {
    id: 'classes',
    label: 'Classes',
    icon: <BookOpen className="w-4 h-4" />,
    direct: 'classes',
  },
  {
    id: 'teacher',
    label: 'Teacher',
    icon: <Users className="w-4 h-4" />,
    children: [
      { label: 'Add Teacher', module: 'teacher-add' },
      { label: 'Teacher Record', module: 'teacher-record' },
      { label: 'Salary Distribute', module: 'teacher-salary' },
    ],
  },
  {
    id: 'marksheet',
    label: 'Marksheet',
    icon: <FileSpreadsheet className="w-4 h-4" />,
    children: [
      { label: 'Add Marks', module: 'marksheet-add' },
      { label: 'Marksheet Record', module: 'marksheet-record' },
      { label: 'Marksheet Customize', module: 'marksheet-customize' },
      { label: 'Marksheet Print', module: 'marksheet-print' },
    ],
  },
  {
    id: 'fee',
    label: 'Fee',
    icon: <IndianRupee className="w-4 h-4" />,
    children: [
      { label: 'Add Fee', module: 'fee-add' },
      { label: 'Fee Record', module: 'fee-record' },
    ],
  },
  {
    id: 'notices',
    label: 'Notices',
    icon: <Megaphone className="w-4 h-4" />,
    direct: 'notices',
  },
  {
    id: 'notifications',
    label: 'Notifications',
    icon: <Bell className="w-4 h-4" />,
    direct: 'notifications',
  },
  { id: 'settings', label: 'School Setting', icon: <Settings className="w-4 h-4" />, direct: 'settings' },
];

const MODULE_TITLES: Record<SchoolModule, string> = {
  dashboard: 'School Dashboard',
  'student-admission': 'Student Admission',
  'student-admission-approval': 'Student Admission Approval',
  'student-record': 'Student Record',
  'student-promotion': 'Student Promotion',
  'student-documents': 'Student Document Upload',
  complaints: 'Student Complaints',
  notices: 'School Notice Board',
  notifications: 'Notifications & Alerts',
  classes: 'Class & Section Management',
  'teacher-add': 'Add Teacher',
  'teacher-record': 'Teacher Record',
  'teacher-salary': 'Salary Distribute',
  'marksheet-add': 'Add Marks',
  'marksheet-record': 'Marksheet Record',
  'marksheet-customize': 'Marksheet Customize',
  'marksheet-print': 'Marksheet Print (A4)',
  'fee-add': 'Add Fee Payment',
  'fee-record': 'Fee Record & Receipts',
  settings: 'School Settings',
};

export function SchoolAdminShell({
  school,
  data,
  darkMode,
  isSuperAdminPreview,
  isGuestDemo = false,
  onToggleDark,
  onUpdateSchool,
  onUpdateData,
  onBackToSuperAdmin,
  onOpenWebsite,
  onApplyForAccount,
  onLogout,
  onToast,
  onConfirm,
}: {
  school: SchoolAccount;
  data: SchoolWorkspaceData;
  darkMode: boolean;
  isSuperAdminPreview: boolean;
  isGuestDemo?: boolean;
  onToggleDark: () => void;
  onUpdateSchool: (updater: (prev: SchoolAccount) => SchoolAccount) => void;
  onUpdateData: (updater: (prev: SchoolWorkspaceData) => SchoolWorkspaceData) => void;
  onBackToSuperAdmin: () => void;
  onOpenWebsite?: () => void;
  onApplyForAccount?: () => void;
  onLogout: () => void;
  onToast: (msg: string, type?: 'success' | 'error' | 'info' | 'warning') => void;
  onConfirm: (cfg: ConfirmState) => void;
}) {
  const [activeModule, setActiveModule] = useState<SchoolModule>('dashboard');
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [bellOpen, setBellOpen] = useState(false);
  const [expanded, setExpanded] = useState<Record<string, boolean>>({
    student: true,
    teacher: false,
    marksheet: false,
    fee: false,
  });

  const [editingStudent, setEditingStudent] = useState<Student | null>(null);
  const [editingTeacher, setEditingTeacher] = useState<Teacher | null>(null);
  const [editingMarksheet, setEditingMarksheet] = useState<MarksheetEntry | null>(null);
  const [salaryTeacherId, setSalaryTeacherId] = useState<string | undefined>(undefined);

  const notificationsList = data.notifications || [];
  const admissionRequestsList = data.admissionRequests || [];
  const unreadNotifications = notificationsList.filter((n) => !n.read).length;
  const pendingAdmissions = admissionRequestsList.filter((r) => r.status === 'Pending').length;

  const navigate = (mod: SchoolModule) => {
    setActiveModule(mod);
    setSidebarOpen(false);
    setBellOpen(false);
    if (mod.startsWith('student-') || mod === 'complaints') {
      setExpanded((e) => ({ ...e, student: true }));
    }
    if (mod.startsWith('teacher-')) setExpanded((e) => ({ ...e, teacher: true }));
    if (mod.startsWith('marksheet-')) setExpanded((e) => ({ ...e, marksheet: true }));
    if (mod.startsWith('fee-')) setExpanded((e) => ({ ...e, fee: true }));
  };

  // Handlers
  const handleSaveStudent = (student: Student, isEdit: boolean) => {
    onUpdateData((prev) => {
      const cls = prev.classes.find((c) => c.id === student.classId);
      const nextStudents = isEdit
        ? prev.students.map((s) => (s.id === student.id ? student : s))
        : [student, ...prev.students];
      const hasFee = prev.feeAccounts.some((f) => f.studentId === student.id);
      const nextFees = hasFee
        ? prev.feeAccounts
        : [
            ...prev.feeAccounts,
            {
              studentId: student.id,
              totalSessionFee: cls?.defaultSessionFee || 0,
              payments: [],
            },
          ];
      return { ...prev, students: nextStudents, feeAccounts: nextFees };
    });
    setEditingStudent(null);
    onToast(
      isEdit ? `Updated ${student.name}.` : `Admitted ${student.name} (Roll ${student.rollNumber}).`,
      'success'
    );
    if (isEdit) navigate('student-record');
  };

  const handleDeleteStudent = (stu: Student) => {
    onConfirm({
      title: `Delete ${stu.name}?`,
      description: `This removes student record (Roll ${stu.rollNumber}). Confirm to proceed.`,
      confirmLabel: 'Delete Student',
      danger: true,
      onConfirm: () => {
        onUpdateData((prev) => ({
          ...prev,
          students: prev.students.filter((s) => s.id !== stu.id),
        }));
        onToast(`Deleted ${stu.name}.`, 'info');
      },
    });
  };

  const handlePromote = (ids: string[], classId: string, sectionId: string) => {
    const cls = data.classes.find((c) => c.id === classId);
    onUpdateData((prev) => ({
      ...prev,
      students: prev.students.map((s) =>
        ids.includes(s.id) ? { ...s, classId, sectionId } : s
      ),
    }));
    onToast(`Promoted ${ids.length} student(s) to ${cls?.name || 'selected class'}.`, 'success');
  };

  const handleAddDoc = (
    studentId: string,
    name: string,
    imageDataUrl: string,
    source: 'camera' | 'upload'
  ) => {
    onUpdateData((prev) => ({
      ...prev,
      students: prev.students.map((s) =>
        s.id === studentId
          ? {
              ...s,
              documents: [
                { id: generateUid('doc'), name, imageDataUrl, uploadedAt: todayISO(), source },
                ...s.documents,
              ],
            }
          : s
      ),
    }));
  };

  const handleDeleteDoc = (studentId: string, docId: string) => {
    onUpdateData((prev) => ({
      ...prev,
      students: prev.students.map((s) =>
        s.id === studentId ? { ...s, documents: s.documents.filter((d) => d.id !== docId) } : s
      ),
    }));
    onToast('Document removed.', 'info');
  };

  const handleSaveTeacher = (teacher: Teacher, isEdit: boolean) => {
    onUpdateData((prev) => ({
      ...prev,
      teachers: isEdit
        ? prev.teachers.map((t) => (t.id === teacher.id ? teacher : t))
        : [teacher, ...prev.teachers],
    }));
    setEditingTeacher(null);
    onToast(
      isEdit ? `Updated teacher ${teacher.name}.` : `Added teacher ${teacher.name} (${teacher.teacherId}).`,
      'success'
    );
    if (isEdit) navigate('teacher-record');
  };

  const handleDeleteTeacher = (t: Teacher) => {
    onConfirm({
      title: `Delete ${t.name}?`,
      description: `Remove teacher record (${t.teacherId}).`,
      confirmLabel: 'Delete Teacher',
      danger: true,
      onConfirm: () => {
        onUpdateData((prev) => ({
          ...prev,
          teachers: prev.teachers.filter((x) => x.id !== t.id),
        }));
        onToast(`Deleted ${t.name}.`, 'info');
      },
    });
  };

  const handleAddSalaryPayment = (payment: SalaryPayment) => {
    onUpdateData((prev) => ({
      ...prev,
      salaryPayments: [payment, ...prev.salaryPayments],
    }));
  };

  const handleDeleteSalaryPayment = (paymentId: string) => {
    onUpdateData((prev) => ({
      ...prev,
      salaryPayments: prev.salaryPayments.filter((p) => p.id !== paymentId),
    }));
  };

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
    onToast('Marksheet saved successfully.', 'success');
    navigate('marksheet-record');
  };

  const handleDeleteMarksheet = (entry: MarksheetEntry) => {
    onConfirm({
      title: 'Delete Marksheet?',
      description: 'This removes the exam marksheet record for this student.',
      confirmLabel: 'Delete Marksheet',
      danger: true,
      onConfirm: () => {
        onUpdateData((prev) => ({
          ...prev,
          marksheets: prev.marksheets.filter((m) => m.id !== entry.id),
        }));
        onToast('Marksheet deleted.', 'info');
      },
    });
  };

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

  // Admission Approval, Complaints & Notifications Handlers
  const handleApproveAdmission = (req: AdmissionRequest) => {
    onUpdateData((prev) => {
      const cls = prev.classes.find((c) => c.id === req.classId) || prev.classes[0];
      const fallbackSectionId = cls?.sections[0]?.id || '';
      const rollNumber = generateUniqueRollNumber(prev.students.map((s) => s.rollNumber));
      const newStudent: Student = {
        id: generateUid('stu'),
        rollNumber,
        name: req.studentName,
        email: req.email || '',
        classId: req.classId || cls?.id || '',
        sectionId: req.sectionId || fallbackSectionId,
        fatherName: req.fatherName,
        motherName: req.motherName,
        mobile: req.mobile,
        address: req.address,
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
        admissionRequests: (prev.admissionRequests || []).map((r) =>
          r.id === req.id ? { ...r, status: 'Approved', assignedRollNumber: rollNumber } : r
        ),
      };
    });
    onToast(`Approved admission for ${req.studentName}. Student record & roll number created.`, 'success');
  };

  const handleRejectAdmission = (req: AdmissionRequest) => {
    onUpdateData((prev) => ({
      ...prev,
      admissionRequests: (prev.admissionRequests || []).map((r) =>
        r.id === req.id ? { ...r, status: 'Rejected' } : r
      ),
    }));
    onToast(`Rejected admission request for ${req.studentName}.`, 'warning');
  };

  const handleDeleteAdmission = (req: AdmissionRequest) => {
    onConfirm({
      title: `Delete request for ${req.studentName}?`,
      description: 'This permanently removes the admission request from the approval queue.',
      confirmLabel: 'Delete Request',
      danger: true,
      onConfirm: () => {
        onUpdateData((prev) => ({
          ...prev,
          admissionRequests: (prev.admissionRequests || []).filter((r) => r.id !== req.id),
        }));
        onToast('Admission request deleted.', 'info');
      },
    });
  };

  const handleAddComplaint = (complaint: StudentComplaint) => {
    const notification: SchoolNotification = {
      id: generateUid('ntf'),
      type: 'complaint',
      title: `Complaint: ${complaint.studentName} (${complaint.className}-${complaint.sectionName})`,
      message: `${complaint.subject} — Routed to Admin${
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
    onUpdateData((prev) => ({
      ...prev,
      complaints: [complaint, ...(prev.complaints || [])],
      notifications: [notification, ...(prev.notifications || [])],
    }));
  };

  const handleUpdateComplaintStatus = (id: string, status: StudentComplaint['status']) => {
    onUpdateData((prev) => ({
      ...prev,
      complaints: (prev.complaints || []).map((c) => (c.id === id ? { ...c, status } : c)),
    }));
    onToast(`Complaint marked ${status}.`, 'info');
  };

  const handleDeleteComplaint = (id: string) => {
    onUpdateData((prev) => ({
      ...prev,
      complaints: (prev.complaints || []).filter((c) => c.id !== id),
    }));
    onToast('Complaint deleted.', 'info');
  };

  const handleMarkNotificationRead = (id: string) => {
    onUpdateData((prev) => ({
      ...prev,
      notifications: (prev.notifications || []).map((n) => (n.id === id ? { ...n, read: true } : n)),
    }));
  };

  const handleMarkAllNotificationsRead = () => {
    onUpdateData((prev) => ({
      ...prev,
      notifications: (prev.notifications || []).map((n) => ({ ...n, read: true })),
    }));
    onToast('All notifications marked read.', 'success');
  };

  const handleDeleteNotification = (id: string) => {
    onUpdateData((prev) => ({
      ...prev,
      notifications: (prev.notifications || []).filter((n) => n.id !== id),
    }));
  };

  return (
    <div className="min-h-screen flex bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100">
      {/* Mobile Sidebar Backdrop */}
      {sidebarOpen && (
        <div
          className="no-print fixed inset-0 z-40 bg-slate-950/60 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={`no-print fixed lg:sticky top-0 left-0 z-50 h-screen w-64 shrink-0 border-r border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 flex flex-col transition-transform lg:translate-x-0 ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="h-16 px-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <Avatar src={school.profile.logoUrl} name={school.profile.schoolName} size="sm" className="bg-white" />
            <div className="min-w-0">
              <p className="font-display font-bold text-sm truncate">{school.profile.schoolName}</p>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">School Admin Panel</p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setSidebarOpen(false)}
            className="lg:hidden p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto p-3 space-y-1">
          {NAV_GROUPS.map((group) => {
            if (group.direct) {
              const active = activeModule === group.direct;
              return (
                <button
                  key={group.id}
                  type="button"
                  onClick={() => navigate(group.direct!)}
                  className={`w-full flex items-center justify-between gap-2 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors cursor-pointer ${
                    active
                      ? 'bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300'
                      : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  <span className="flex items-center gap-2.5 truncate">
                    {group.icon}
                    <span className="truncate">{group.label}</span>
                  </span>
                  {group.direct === 'notifications' && unreadNotifications > 0 && (
                    <span className="text-[11px] font-mono font-bold px-1.5 py-0.5 rounded bg-rose-600 text-white shrink-0">
                      {unreadNotifications}
                    </span>
                  )}
                </button>
              );
            }

            const isOpen = expanded[group.id];
            const childActive = group.children?.some((c) => c.module === activeModule);

            return (
              <div key={group.id}>
                <button
                  type="button"
                  onClick={() => setExpanded((e) => ({ ...e, [group.id]: !e[group.id] }))}
                  className={`w-full flex items-center justify-between px-3 py-2.5 rounded-lg text-sm font-medium transition-colors cursor-pointer ${
                    childActive
                      ? 'text-blue-700 dark:text-blue-300'
                      : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  <span className="flex items-center gap-2.5 truncate">
                    {group.icon}
                    {group.label}
                  </span>
                  <ChevronDown className={`w-4 h-4 shrink-0 transition-transform ${isOpen ? 'rotate-180' : ''}`} />
                </button>
                {isOpen && group.children && (
                  <div className="mt-1 ml-6 pl-3 border-l border-slate-200 dark:border-slate-800 space-y-0.5">
                    {group.children.map((ch) => (
                      <button
                        key={ch.module}
                        type="button"
                        onClick={() => {
                          if (ch.module === 'student-admission') setEditingStudent(null);
                          if (ch.module === 'teacher-add') setEditingTeacher(null);
                          if (ch.module === 'marksheet-add') setEditingMarksheet(null);
                          navigate(ch.module);
                        }}
                        className={`w-full flex items-center justify-between gap-2 text-left px-3 py-2 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                          activeModule === ch.module
                            ? 'bg-blue-700 text-white'
                            : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-white'
                        }`}
                      >
                        <span className="truncate">{ch.label}</span>
                        {ch.module === 'student-admission-approval' && pendingAdmissions > 0 && (
                          <span
                            className={`text-[10px] font-mono font-bold px-1.5 py-0.5 rounded shrink-0 ${
                              activeModule === ch.module
                                ? 'bg-white text-blue-700'
                                : 'bg-amber-500 text-white'
                            }`}
                          >
                            {pendingAdmissions}
                          </span>
                        )}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </nav>

        <div className="p-3 border-t border-slate-200 dark:border-slate-800 space-y-2">
          {isGuestDemo && onApplyForAccount && (
            <button
              type="button"
              onClick={onApplyForAccount}
              className="w-full inline-flex items-center justify-center gap-2 px-3 py-2.5 rounded-lg bg-gradient-to-r from-blue-700 to-violet-700 hover:from-blue-800 hover:to-violet-800 text-white text-xs font-semibold cursor-pointer"
            >
              Apply for School ID
            </button>
          )}
          {isSuperAdminPreview && (
            <button
              type="button"
              onClick={onBackToSuperAdmin}
              className="w-full inline-flex items-center justify-center gap-2 px-3 py-2 rounded-lg bg-violet-700 hover:bg-violet-800 text-white text-xs font-semibold cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              Back to Super Admin
            </button>
          )}
          <button
            type="button"
            onClick={onLogout}
            className="w-full inline-flex items-center justify-center gap-2 px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            {isGuestDemo ? 'Exit Demo' : 'Logout'}
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="no-print sticky top-0 z-30 h-16 border-b border-slate-200 dark:border-slate-800 bg-white/90 dark:bg-slate-900/90 backdrop-blur-md px-4 sm:px-6 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden p-2 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
              aria-label="Open menu"
            >
              <Menu className="w-5 h-5" />
            </button>
            <h1 className="font-display font-semibold text-base sm:text-lg truncate">
              {MODULE_TITLES[activeModule]}
            </h1>
          </div>

          <div className="flex items-center gap-2 shrink-0 relative">
            {/* Compact Header Notification Bell */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setBellOpen((o) => !o)}
                className="relative p-2 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                aria-label="Notifications"
                title="Notifications"
              >
                <Bell className="w-4 h-4" />
                {unreadNotifications > 0 && (
                  <span className="absolute -top-1 -right-1 min-w-[17px] h-[17px] px-1 rounded-full bg-rose-600 text-white text-[10px] font-bold flex items-center justify-center leading-none">
                    {unreadNotifications > 9 ? '9+' : unreadNotifications}
                  </span>
                )}
              </button>

              {bellOpen && (
                <>
                  <div
                    className="fixed inset-0 z-40"
                    onClick={() => setBellOpen(false)}
                  />
                  <div className="absolute right-0 mt-2 w-80 max-w-[calc(100vw-2rem)] z-50 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 shadow-xl overflow-hidden">
                    <div className="px-4 py-3 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2">
                      <p className="text-sm font-semibold text-slate-900 dark:text-white">
                        Notifications {unreadNotifications > 0 ? `(${unreadNotifications})` : ''}
                      </p>
                      {unreadNotifications > 0 && (
                        <button
                          type="button"
                          onClick={handleMarkAllNotificationsRead}
                          className="text-[11px] font-semibold text-blue-700 dark:text-blue-400 hover:underline cursor-pointer"
                        >
                          Mark all read
                        </button>
                      )}
                    </div>
                    <div className="max-h-72 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800">
                      {notificationsList.length === 0 ? (
                        <p className="py-6 px-4 text-center text-xs text-slate-500">
                          No notifications yet.
                        </p>
                      ) : (
                        notificationsList.slice(0, 5).map((n) => (
                          <button
                            key={n.id}
                            type="button"
                            onClick={() => {
                              handleMarkNotificationRead(n.id);
                              setBellOpen(false);
                              if (n.type === 'admission') navigate('student-admission-approval');
                              else if (n.type === 'complaint') navigate('complaints');
                              else navigate('notifications');
                            }}
                            className={`w-full text-left px-4 py-3 hover:bg-slate-50 dark:hover:bg-slate-800/70 transition-colors cursor-pointer ${
                              n.read ? 'opacity-75' : 'bg-blue-50/50 dark:bg-blue-950/20'
                            }`}
                          >
                            <p className="text-xs font-semibold text-slate-900 dark:text-white truncate">
                              {n.title}
                            </p>
                            <p className="text-[11px] text-slate-600 dark:text-slate-400 line-clamp-2 mt-0.5">
                              {n.message}
                            </p>
                          </button>
                        ))
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setBellOpen(false);
                        navigate('notifications');
                      }}
                      className="w-full py-2.5 text-center text-xs font-semibold text-blue-700 dark:text-blue-400 border-t border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
                    >
                      View All Notifications
                    </button>
                  </div>
                </>
              )}
            </div>

            <button
              type="button"
              onClick={onToggleDark}
              className="p-2 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
              aria-label="Toggle Light/Dark mode"
            >
              {darkMode ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>
            <button
              type="button"
              onClick={onLogout}
              className="hidden sm:inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer whitespace-nowrap"
            >
              <LogOut className="w-3.5 h-3.5" />
              {isGuestDemo ? 'Exit Demo' : 'Logout'}
            </button>
          </div>
        </header>

        {isGuestDemo && onApplyForAccount && (
          <div className="no-print border-b border-blue-200 dark:border-blue-900/60 bg-blue-50 dark:bg-blue-950/50 px-4 sm:px-6 py-2.5 flex flex-wrap items-center justify-between gap-3 text-xs sm:text-sm">
            <p className="text-blue-950 dark:text-blue-100">
              You are exploring the <strong>Live School Admin Demo</strong>. Like what you see? Request your own dedicated School Admin ID.
            </p>
            <button
              type="button"
              onClick={onApplyForAccount}
              className="px-4 py-1.5 rounded-lg bg-blue-700 hover:bg-blue-800 text-white text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer"
            >
              Apply for School Admin ID
            </button>
          </div>
        )}

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">
          {activeModule === 'dashboard' && (
            <DashboardOverview
              school={school}
              data={data}
              darkMode={darkMode}
              onNavigate={navigate}
            />
          )}
          {activeModule === 'student-admission' && (
            <StudentAdmission
              data={data}
              editingStudent={editingStudent}
              onClearEditing={() => setEditingStudent(null)}
              onSaveStudent={handleSaveStudent}
              onToast={onToast}
            />
          )}
          {activeModule === 'student-record' && (
            <StudentRecord
              school={school}
              data={data}
              onEdit={(stu) => {
                setEditingStudent(stu);
                navigate('student-admission');
              }}
              onDelete={handleDeleteStudent}
              onGoAdmission={() => {
                setEditingStudent(null);
                navigate('student-admission');
              }}
            />
          )}
          {activeModule === 'student-promotion' && (
            <StudentPromotion
              data={data}
              onPromoteStudents={handlePromote}
              onToast={onToast}
            />
          )}
          {activeModule === 'student-documents' && (
            <StudentDocuments
              data={data}
              onAddDocument={handleAddDoc}
              onDeleteDocument={handleDeleteDoc}
              onToast={onToast}
            />
          )}
          {activeModule === 'classes' && (
            <ClassManagement
              data={data}
              onUpdateData={onUpdateData}
              onToast={onToast}
              onConfirm={onConfirm}
            />
          )}
          {activeModule === 'teacher-add' && (
            <AddTeacher
              data={data}
              editingTeacher={editingTeacher}
              onClearEditing={() => setEditingTeacher(null)}
              onSaveTeacher={handleSaveTeacher}
              onToast={onToast}
            />
          )}
          {activeModule === 'teacher-record' && (
            <TeacherRecord
              data={data}
              onEdit={(t) => {
                setEditingTeacher(t);
                navigate('teacher-add');
              }}
              onDelete={handleDeleteTeacher}
              onOpenSalary={(tId) => {
                setSalaryTeacherId(tId);
                navigate('teacher-salary');
              }}
              onGoAdd={() => {
                setEditingTeacher(null);
                navigate('teacher-add');
              }}
            />
          )}
          {activeModule === 'teacher-salary' && (
            <SalaryDistribute
              school={school}
              data={data}
              initialTeacherId={salaryTeacherId}
              onAddPayment={handleAddSalaryPayment}
              onDeletePayment={handleDeleteSalaryPayment}
              onToast={onToast}
              onConfirm={onConfirm}
            />
          )}
          {activeModule === 'marksheet-customize' && (
            <MarksheetCustomize
              school={school}
              data={data}
              onUpdateData={onUpdateData}
              onToast={onToast}
              onConfirm={onConfirm}
            />
          )}
          {activeModule === 'marksheet-add' && (
            <AddMarks
              data={data}
              editingEntry={editingMarksheet}
              onClearEditing={() => setEditingMarksheet(null)}
              onSaveMarksheet={handleSaveMarksheet}
              onToast={onToast}
            />
          )}
          {activeModule === 'marksheet-record' && (
            <MarksheetRecord
              school={school}
              data={data}
              onEdit={(m) => {
                setEditingMarksheet(m);
                navigate('marksheet-add');
              }}
              onDelete={handleDeleteMarksheet}
              onGoAdd={() => {
                setEditingMarksheet(null);
                navigate('marksheet-add');
              }}
            />
          )}
          {activeModule === 'marksheet-print' && (
            <MarksheetPrint school={school} data={data} onToast={onToast} />
          )}
          {activeModule === 'fee-add' && (
            <AddFee
              data={data}
              onSaveFeePayment={handleSaveFeePayment}
              onToast={onToast}
            />
          )}
          {activeModule === 'fee-record' && (
            <FeeRecord
              school={school}
              data={data}
              onUpdatePayment={handleUpdateFeePayment}
              onDeletePayment={handleDeleteFeePayment}
              onToast={onToast}
              onConfirm={onConfirm}
            />
          )}
          {activeModule === 'student-admission-approval' && (
            <AdmissionApprovalModule
              data={data}
              onApprove={handleApproveAdmission}
              onReject={handleRejectAdmission}
              onDelete={handleDeleteAdmission}
            />
          )}
          {activeModule === 'complaints' && (
            <ComplaintsModule
              data={data}
              onAddComplaint={handleAddComplaint}
              onUpdateStatus={handleUpdateComplaintStatus}
              onDeleteComplaint={handleDeleteComplaint}
              onToast={onToast}
              onConfirm={onConfirm}
            />
          )}
          {activeModule === 'notices' && (
            <NoticeModule
              data={data}
              creatorRole="admin"
              creatorName={`${school.profile.schoolName} Admin`}
              onAddNotice={(notice: SchoolNotice) =>
                onUpdateData((prev) => ({
                  ...prev,
                  notices: [notice, ...(prev.notices || [])],
                }))
              }
              onUpdateNotice={(notice: SchoolNotice) =>
                onUpdateData((prev) => ({
                  ...prev,
                  notices: (prev.notices || []).map((n) => (n.id === notice.id ? notice : n)),
                }))
              }
              onDeleteNotice={(id: string) =>
                onUpdateData((prev) => ({
                  ...prev,
                  notices: (prev.notices || []).filter((n) => n.id !== id),
                }))
              }
              onToast={onToast}
              onConfirm={onConfirm}
            />
          )}
          {activeModule === 'notifications' && (
            <NotificationsModule
              data={data}
              onMarkRead={handleMarkNotificationRead}
              onMarkAllRead={handleMarkAllNotificationsRead}
              onDeleteNotification={handleDeleteNotification}
              onOpenAdmissionApproval={() => navigate('student-admission-approval')}
              onOpenComplaints={() => navigate('complaints')}
            />
          )}
          {activeModule === 'settings' && (
            <SchoolSettings
              school={school}
              onSaveSettings={onUpdateSchool}
              onOpenWebsite={onOpenWebsite}
              onToast={onToast}
            />
          )}
        </main>
      </div>
    </div>
  );
}
