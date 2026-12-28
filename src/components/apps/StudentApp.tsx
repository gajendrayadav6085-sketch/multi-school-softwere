import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  Award,
  FileSpreadsheet,
  Home,
  IndianRupee,
  LogOut,
  Mail,
  MapPin,
  Megaphone,
  Phone,
  Printer,
  ShieldCheck,
  User,
} from 'lucide-react';
import {
  SchoolAccount,
  SchoolWorkspaceData,
  Student,
  ToastItem,
} from '../../types';
import {
  calculateGrade,
  formatDateDisplay,
  formatINR,
  generateUid,
  getFeeSummary,
} from '../../utils/helpers';
import { OfflineIndicator, PWAInstallButton } from '../../utils/usePWAInstall';
import { Avatar, INPUT_CLASS, LABEL_CLASS, Modal, ToastContainer } from '../common/UI';
import { PrintPortal, triggerPrintWithCommit } from '../common/PrintPortal';
import {
  CombinedMarksheetSheetView,
  computeCombinedMarksheetStats,
  MarksheetSheetView,
} from '../school/MarksheetModules';

type StudentTab = 'home' | 'fee' | 'marksheet' | 'profile';

export function StudentApp({
  school,
  data,
}: {
  school: SchoolAccount;
  data: SchoolWorkspaceData;
}) {
  const sessionKey = `student_app_session_${school.id}`;
  const [studentId, setStudentId] = useState<string | null>(() => {
    try {
      return localStorage.getItem(sessionKey);
    } catch {
      return null;
    }
  });
  const [tab, setTab] = useState<StudentTab>('home');
  const [rollInput, setRollInput] = useState('');
  const [mobileInput, setMobileInput] = useState('');
  const [loginError, setLoginError] = useState('');
  const [selectedExamId, setSelectedExamId] = useState(data.exams[0]?.id || '');
  const [receiptPaymentId, setReceiptPaymentId] = useState<string | null>(null);
  const [printMode, setPrintMode] = useState<'none' | 'marksheet' | 'receipt'>('none');
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const pushToast = (message: string, type: ToastItem['type'] = 'info') => {
    const id = generateUid('toast');
    setToasts((p) => [...p, { id, message, type }]);
    setTimeout(() => setToasts((p) => p.filter((t) => t.id !== id)), 3500);
  };

  const student: Student | null = useMemo(
    () => (studentId ? data.students.find((s) => s.id === studentId) || null : null),
    [studentId, data.students]
  );

  const normalizePhone = (p: string) => p.replace(/\D/g, '').slice(-10);

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError('');
    const r = rollInput.trim();
    const m = normalizePhone(mobileInput);
    if (!r || m.length < 10) {
      setLoginError('Please enter your Roll Number and 10-digit registered mobile number.');
      return;
    }
    const found = data.students.find(
      (s) => s.rollNumber.trim() === r && normalizePhone(s.mobile) === m
    );
    if (!found) {
      setLoginError('Invalid Roll Number or Mobile Number for this school.');
      return;
    }
    setStudentId(found.id);
    setTab('home');
    try {
      localStorage.setItem(sessionKey, found.id);
    } catch {
      // ignore
    }
    pushToast(`Welcome, ${found.name}!`, 'success');
  };

  const handleLogout = () => {
    setStudentId(null);
    setRollInput('');
    setMobileInput('');
    try {
      localStorage.removeItem(sessionKey);
    } catch {
      // ignore
    }
    pushToast('Logged out successfully.', 'info');
  };

  const sampleStudent = data.students[0];
  const schoolName = school.website?.seoTitle?.trim() || school.profile.schoolName;
  const websiteHref = school.website?.slug
    ? `./school-website.html?school=${encodeURIComponent(school.website.slug)}`
    : './index.html';

  // Login Screen
  if (!student) {
    return (
      <div className="min-h-screen bg-slate-100 dark:bg-slate-950 flex flex-col justify-between">
        {/* School Branded Header */}
        <header className="bg-gradient-to-br from-blue-800 via-blue-700 to-cyan-700 text-white px-4 pt-6 pb-14 shadow-lg">
          <div className="max-w-md mx-auto">
            <div className="flex items-center justify-between gap-2 mb-5">
              <a
                href={websiteHref}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-blue-100 hover:text-white"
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
                  Student App Portal
                </span>
                <h1 className="font-display font-bold text-lg leading-snug break-words">
                  {schoolName}
                </h1>
              </div>
            </div>
            <div className="mt-3 text-xs text-blue-100 space-y-1">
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

        {/* Login Card */}
        <main className="flex-1 px-4 -mt-8 pb-8">
          <div className="max-w-md mx-auto bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xl p-6">
            <h2 className="font-display font-bold text-xl text-slate-900 dark:text-white">
              Student Login
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              Enter your Roll Number and Registered Mobile Number to access notices, fees, marksheet, and profile.
            </p>

            <form onSubmit={handleLogin} className="mt-5 space-y-4">
              <div>
                <label className={LABEL_CLASS}>Roll Number *</label>
                <input
                  className={`${INPUT_CLASS} font-mono`}
                  value={rollInput}
                  onChange={(e) => setRollInput(e.target.value)}
                  placeholder="Enter 10-digit Roll Number"
                  required
                />
              </div>
              <div>
                <label className={LABEL_CLASS}>Registered Mobile Number *</label>
                <input
                  type="tel"
                  className={`${INPUT_CLASS} font-mono`}
                  value={mobileInput}
                  onChange={(e) => setMobileInput(e.target.value)}
                  placeholder="Enter 10-digit Mobile Number"
                  required
                />
              </div>

              {loginError && (
                <div className="rounded-lg bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 px-3 py-2 text-xs font-medium text-rose-700 dark:text-rose-300">
                  {loginError}
                </div>
              )}

              <button
                type="submit"
                className="w-full py-3 rounded-xl bg-blue-700 hover:bg-blue-800 text-white text-sm font-bold shadow-sm transition-colors cursor-pointer"
              >
                Login to Student Dashboard
              </button>
            </form>

            {sampleStudent && (
              <div className="mt-5 pt-4 border-t border-slate-200 dark:border-slate-800">
                <p className="text-[11px] font-semibold text-slate-500 mb-1.5">
                  Demo Student Quick Fill:
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setRollInput(sampleStudent.rollNumber);
                    setMobileInput(normalizePhone(sampleStudent.mobile));
                  }}
                  className="w-full text-left px-3 py-2 rounded-lg border border-blue-200 dark:border-blue-800 bg-blue-50/70 dark:bg-blue-950/40 text-xs text-blue-900 dark:text-blue-200 hover:bg-blue-100 cursor-pointer"
                >
                  <span className="font-semibold">{sampleStudent.name}</span> — Roll:{' '}
                  <span className="font-mono">{sampleStudent.rollNumber}</span> · Mob:{' '}
                  <span className="font-mono">{normalizePhone(sampleStudent.mobile)}</span>
                </button>
              </div>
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

  // Logged-in Student Context Data
  const cls = data.classes.find((c) => c.id === student.classId);
  const sec = cls?.sections.find((s) => s.id === student.sectionId);
  const feeAccount = data.feeAccounts.find((f) => f.studentId === student.id);
  const feeSummary = getFeeSummary(feeAccount, cls?.defaultSessionFee || 0);
  const visibleNotices = (data.notices || []).filter(
    (n) => n.audience === 'all' || n.audience === 'students'
  );
  const studentMarksheets = data.marksheets.filter((m) => m.studentId === student.id);
  const isJointSelected =
    studentMarksheets.length > 1 && (selectedExamId === '__all__' || selectedExamId === '');
  const activeMarksheet = isJointSelected
    ? null
    : studentMarksheets.find((m) => m.examId === selectedExamId) || studentMarksheets[0] || null;
  const activeExam = activeMarksheet
    ? data.exams.find((e) => e.id === activeMarksheet.examId)
    : data.exams.find((e) => e.id === selectedExamId);
  const subjects =
    data.subjectAssignments.find((a) => a.classId === student.classId)?.subjects || [];
  const receiptPayment = feeAccount?.payments.find((p) => p.id === receiptPaymentId) || null;

  const combinedStats =
    studentMarksheets.length > 1
      ? computeCombinedMarksheetStats(studentMarksheets, data.exams, subjects, data.gradeRules)
      : null;

  const marksSummary = (() => {
    if (isJointSelected && combinedStats) {
      return {
        totalObtained: combinedStats.grandObtained,
        totalMax: combinedStats.grandMax,
        pct: combinedStats.percentage,
        grade: combinedStats.grade,
        remark: combinedStats.remark,
      };
    }
    if (!activeMarksheet) return null;
    const totalObtained = subjects.reduce(
      (sum, sub) => sum + (Number(activeMarksheet.marks[sub.id]) || 0),
      0
    );
    const totalMax = subjects.reduce((sum, sub) => {
      const m = activeMarksheet.maxMarksMap?.[sub.id];
      const maxVal = typeof m === 'number' && Number.isFinite(m) && m > 0 ? m : (Number(sub.maxMarks) || 100);
      return sum + maxVal;
    }, 0);
    const pct = totalMax > 0 ? (totalObtained / totalMax) * 100 : 0;
    const { grade, remark } = calculateGrade(pct, data.gradeRules);
    return { totalObtained, totalMax, pct, grade, remark };
  })();

  return (
    <div className="min-h-screen bg-slate-100 dark:bg-slate-950 text-slate-900 dark:text-slate-100 pb-24">
      {/* Sticky School Header */}
      <header className="no-print sticky top-0 z-30 bg-gradient-to-r from-blue-800 to-cyan-700 text-white px-4 py-3 shadow-md">
        <div className="max-w-lg mx-auto flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <Avatar
              src={school.profile.logoUrl}
              name={schoolName}
              size="sm"
              className="bg-white shrink-0"
            />
            <div className="min-w-0">
              <p className="font-display font-bold text-sm truncate">{schoolName}</p>
              <p className="text-[11px] text-blue-100 truncate">
                {cls?.name || 'Class'} - {sec?.name || 'A'} · Roll {student.rollNumber}
              </p>
            </div>
          </div>
          <PWAInstallButton appName={`${schoolName}`} compact />
        </div>
      </header>

      <main className="max-w-lg mx-auto p-4 space-y-4">
        {/* HOME / DASHBOARD */}
        {tab === 'home' && (
          <>
            <div className="rounded-2xl bg-gradient-to-br from-blue-700 via-blue-600 to-indigo-700 text-white p-5 shadow-lg">
              <div className="flex items-center gap-4">
                <Avatar
                  src={student.photoUrl}
                  name={student.name}
                  size="lg"
                  className="bg-white text-blue-800 border-2 border-white/50 shrink-0"
                />
                <div className="min-w-0">
                  <p className="text-xs text-blue-100">Welcome back,</p>
                  <h2 className="font-display font-bold text-xl truncate">{student.name}</h2>
                  <p className="text-xs text-blue-100 mt-0.5 font-mono">
                    Roll: {student.rollNumber} · {cls?.name || '—'}-{sec?.name || '—'}
                  </p>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3 mt-5">
                <button
                  type="button"
                  onClick={() => setTab('fee')}
                  className="text-left rounded-xl bg-white/15 hover:bg-white/20 p-3 transition-colors cursor-pointer"
                >
                  <p className="text-[11px] text-blue-100">Fee Remaining</p>
                  <p className="font-mono font-bold text-lg mt-0.5">
                    {formatINR(feeSummary.remainingFee)}
                  </p>
                </button>
                <button
                  type="button"
                  onClick={() => setTab('marksheet')}
                  className="text-left rounded-xl bg-white/15 hover:bg-white/20 p-3 transition-colors cursor-pointer"
                >
                  <p className="text-[11px] text-blue-100">Latest Marksheet</p>
                  <p className="font-mono font-bold text-lg mt-0.5">
                    {marksSummary ? `${marksSummary.pct.toFixed(1)}% (${marksSummary.grade})` : 'Pending'}
                  </p>
                </button>
              </div>
            </div>

            {/* Notices Section */}
            <section className="space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="font-display font-bold text-base flex items-center gap-2">
                  <Megaphone className="w-4 h-4 text-blue-700 dark:text-blue-400" />
                  School Notices ({visibleNotices.length})
                </h3>
              </div>

              {visibleNotices.length === 0 ? (
                <div className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 text-center text-xs text-slate-500">
                  No notices published right now.
                </div>
              ) : (
                <div className="space-y-3">
                  {visibleNotices.map((n) => (
                    <article
                      key={n.id}
                      className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 shadow-xs"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <h4 className="font-semibold text-sm text-slate-900 dark:text-white">
                          {n.title}
                        </h4>
                        <span
                          className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded shrink-0 ${
                            n.createdByRole === 'principal'
                              ? 'bg-violet-100 dark:bg-violet-950 text-violet-700 dark:text-violet-300'
                              : 'bg-blue-100 dark:bg-blue-950 text-blue-700 dark:text-blue-300'
                          }`}
                        >
                          {n.createdByRole}
                        </span>
                      </div>
                      <p className="text-xs text-slate-600 dark:text-slate-300 mt-2 leading-relaxed whitespace-pre-line">
                        {n.message}
                      </p>
                      <p className="text-[11px] text-slate-400 mt-2">
                        By {n.createdByName} · {formatDateDisplay(n.createdAt)}
                      </p>
                    </article>
                  ))}
                </div>
              )}
            </section>
          </>
        )}

        {/* FEE TAB (Read-only) */}
        {tab === 'fee' && (
          <div className="space-y-4">
            <h2 className="font-display font-bold text-lg flex items-center gap-2">
              <IndianRupee className="w-5 h-5 text-blue-700 dark:text-blue-400" />
              My Fee Details
            </h2>
            <div className="grid grid-cols-3 gap-2.5">
              <div className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-3">
                <p className="text-[11px] text-slate-500">Total Fee</p>
                <p className="font-mono font-bold text-sm mt-1">
                  {formatINR(feeSummary.totalSessionFee)}
                </p>
              </div>
              <div className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-3">
                <p className="text-[11px] text-emerald-600">Paid</p>
                <p className="font-mono font-bold text-sm text-emerald-700 dark:text-emerald-400 mt-1">
                  {formatINR(feeSummary.paidFee)}
                </p>
              </div>
              <div className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-3">
                <p className="text-[11px] text-rose-600">Remaining</p>
                <p className="font-mono font-bold text-sm text-rose-600 dark:text-rose-400 mt-1">
                  {formatINR(feeSummary.remainingFee)}
                </p>
              </div>
            </div>

            <div className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 overflow-hidden">
              <div className="px-4 py-3 border-b border-slate-200 dark:border-slate-800 text-xs font-semibold text-slate-600 dark:text-slate-300">
                Payment History
              </div>
              {!feeAccount || feeAccount.payments.length === 0 ? (
                <p className="p-6 text-center text-xs text-slate-500">
                  No fee payments recorded yet.
                </p>
              ) : (
                <div className="divide-y divide-slate-100 dark:divide-slate-800">
                  {[...feeAccount.payments].reverse().map((p) => (
                    <div key={p.id} className="p-4 flex items-center justify-between gap-3">
                      <div className="min-w-0">
                        <p className="font-mono font-bold text-sm text-emerald-700 dark:text-emerald-400">
                          {formatINR(p.amount)}
                        </p>
                        <p className="text-[11px] text-slate-500">
                          {formatDateDisplay(p.date)} · {p.mode} · Receipt {p.receiptNo}
                        </p>
                        {p.note && <p className="text-[11px] text-slate-400 truncate">{p.note}</p>}
                      </div>
                      <button
                        type="button"
                        onClick={() => setReceiptPaymentId(p.id)}
                        className="px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-medium inline-flex items-center gap-1 cursor-pointer shrink-0"
                      >
                        <Printer className="w-3.5 h-3.5" />
                        Receipt
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* MARKSHEET TAB (Read-only) */}
        {tab === 'marksheet' && (
          <div className="space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-display font-bold text-lg flex items-center gap-2">
                <FileSpreadsheet className="w-5 h-5 text-blue-700 dark:text-blue-400" />
                My Marksheet
              </h2>
              {studentMarksheets.length > 0 && (
                <button
                  type="button"
                  onClick={() =>
                    triggerPrintWithCommit(
                      () => setPrintMode('marksheet'),
                      (msg) => pushToast(msg, 'warning')
                    )
                  }
                  className="no-print inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-blue-700 text-white text-xs font-semibold cursor-pointer"
                >
                  <Printer className="w-3.5 h-3.5" /> Print
                </button>
              )}
            </div>

            {studentMarksheets.length === 0 ? (
              <div className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-8 text-center text-xs text-slate-500">
                No exam marksheet has been uploaded yet.
              </div>
            ) : (
              <>
                <select
                  className={INPUT_CLASS}
                  value={isJointSelected ? '__all__' : activeMarksheet?.examId || ''}
                  onChange={(e) => setSelectedExamId(e.target.value)}
                >
                  {studentMarksheets.length > 1 && (
                    <option value="__all__">All Exams (Joint / Combined)</option>
                  )}
                  {studentMarksheets.map((m) => {
                    const ex = data.exams.find((e) => e.id === m.examId);
                    return (
                      <option key={m.id} value={m.examId}>
                        {ex?.name || 'Exam'} ({ex?.academicYear || ''})
                      </option>
                    );
                  })}
                </select>

                {isJointSelected && combinedStats && marksSummary ? (
                  <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 space-y-4">
                    <div className="text-center border-b border-slate-200 dark:border-slate-800 pb-3">
                      <p className="font-display font-bold text-base">{schoolName}</p>
                      <p className="text-xs text-slate-500">
                        Combined Marksheet — {combinedStats.examColumns.map((c) => c.examName).join(' + ')}
                      </p>
                      <p className="text-xs font-medium mt-1">
                        {student.name} | Roll: {student.rollNumber} | {cls?.name}-{sec?.name}
                      </p>
                    </div>

                    <div className="overflow-x-auto">
                      <table className="w-full text-xs border-collapse border border-slate-300 dark:border-slate-700">
                        <thead>
                          <tr className="bg-slate-50 dark:bg-slate-800/60 text-slate-600 dark:text-slate-300">
                            <th rowSpan={2} className="border border-slate-300 dark:border-slate-700 py-1.5 px-2 text-left">
                              Subject
                            </th>
                            {combinedStats.examColumns.map((col) => (
                              <th
                                key={col.examId}
                                colSpan={2}
                                className="border border-slate-300 dark:border-slate-700 py-1 px-1.5 text-center whitespace-nowrap font-semibold"
                              >
                                {col.examName}
                              </th>
                            ))}
                            <th
                              colSpan={2}
                              className="border border-slate-300 dark:border-slate-700 py-1 px-1.5 text-center whitespace-nowrap font-semibold"
                            >
                              Total
                            </th>
                          </tr>
                          <tr className="bg-slate-50 dark:bg-slate-800/40 text-[10px] text-slate-500 dark:text-slate-400">
                            {combinedStats.examColumns.map((col) => (
                              <React.Fragment key={col.examId}>
                                <th className="border border-slate-300 dark:border-slate-700 py-1 px-1.5 text-center font-semibold">
                                  Max
                                </th>
                                <th className="border border-slate-300 dark:border-slate-700 py-1 px-1.5 text-center font-semibold">
                                  Obt
                                </th>
                              </React.Fragment>
                            ))}
                            <th className="border border-slate-300 dark:border-slate-700 py-1 px-1.5 text-center font-semibold">
                              Max
                            </th>
                            <th className="border border-slate-300 dark:border-slate-700 py-1 px-1.5 text-center font-semibold">
                              Obt
                            </th>
                          </tr>
                        </thead>
                        <tbody>
                          {combinedStats.rows.map((r) => (
                            <tr key={r.id}>
                              <td className="border border-slate-300 dark:border-slate-700 py-2 px-2 font-medium">
                                {r.name}
                              </td>
                              {r.cells.map((cell) => (
                                <React.Fragment key={cell.examId}>
                                  <td className="border border-slate-300 dark:border-slate-700 py-2 px-1.5 text-center font-mono text-slate-600 dark:text-slate-400">
                                    {cell.hasMark ? cell.maxMarks : '—'}
                                  </td>
                                  <td
                                    className={`border border-slate-300 dark:border-slate-700 py-2 px-1.5 text-center font-mono font-semibold ${
                                      cell.hasMark && !cell.passed
                                        ? 'text-rose-600'
                                        : ''
                                    }`}
                                  >
                                    {cell.hasMark ? cell.obtained : '—'}
                                  </td>
                                </React.Fragment>
                              ))}
                              <td className="border border-slate-300 dark:border-slate-700 py-2 px-1.5 text-center font-mono text-slate-600 dark:text-slate-400">
                                {r.totalMax}
                              </td>
                              <td
                                className={`border border-slate-300 dark:border-slate-700 py-2 px-1.5 text-center font-mono font-bold ${
                                  r.passed ? 'text-emerald-700 dark:text-emerald-400' : 'text-rose-600'
                                }`}
                              >
                                {r.totalObtained}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>

                    <div className="grid grid-cols-3 gap-2 pt-3 border-t border-slate-200 dark:border-slate-800 text-center">
                      <div className="rounded-lg bg-slate-50 dark:bg-slate-950 p-2.5">
                        <p className="text-[10px] text-slate-500">Grand Total</p>
                        <p className="font-mono font-bold text-sm">
                          {marksSummary.totalObtained}/{marksSummary.totalMax}
                        </p>
                      </div>
                      <div className="rounded-lg bg-slate-50 dark:bg-slate-950 p-2.5">
                        <p className="text-[10px] text-slate-500">Percentage</p>
                        <p className="font-mono font-bold text-sm">
                          {marksSummary.pct.toFixed(1)}%
                        </p>
                      </div>
                      <div className="rounded-lg bg-blue-50 dark:bg-blue-950/60 p-2.5">
                        <p className="text-[10px] text-blue-700 dark:text-blue-300">Grade</p>
                        <p className="font-mono font-bold text-sm text-blue-800 dark:text-blue-200 flex items-center justify-center gap-1">
                          <Award className="w-3.5 h-3.5" />
                          {marksSummary.grade}
                        </p>
                      </div>
                    </div>
                    <p className="text-center text-xs text-slate-500">
                      Remark: <strong className="text-slate-900 dark:text-white">{marksSummary.remark}</strong>
                    </p>
                  </div>
                ) : (
                  activeMarksheet && marksSummary && (
                    <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 space-y-4">
                      <div className="text-center border-b border-slate-200 dark:border-slate-800 pb-3">
                        <p className="font-display font-bold text-base">{schoolName}</p>
                        <p className="text-xs text-slate-500">
                          {activeExam?.name} · {activeExam?.academicYear}
                        </p>
                        <p className="text-xs font-medium mt-1">
                          {student.name} | Roll: {student.rollNumber} | {cls?.name}-{sec?.name}
                        </p>
                      </div>

                      <table className="w-full text-xs">
                        <thead>
                          <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500">
                            <th className="py-2 text-left">Subject</th>
                            <th className="py-2 text-right">Max</th>
                            <th className="py-2 text-right">Pass</th>
                            <th className="py-2 text-right">Marks</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                          {subjects.map((sub) => {
                            const rawMax = activeMarksheet.maxMarksMap?.[sub.id];
                            const rawPass = activeMarksheet.passingMarksMap?.[sub.id];
                            const maxMarks =
                              typeof rawMax === 'number' && Number.isFinite(rawMax) && rawMax > 0
                                ? rawMax
                                : Number(sub.maxMarks) > 0
                                ? Number(sub.maxMarks)
                                : 100;
                            const passingMarks =
                              typeof rawPass === 'number' && Number.isFinite(rawPass) && rawPass >= 0
                                ? rawPass
                                : Number.isFinite(Number(sub.passingMarks)) && Number(sub.passingMarks) >= 0
                                ? Number(sub.passingMarks)
                                : 33;
                            const got = Number(activeMarksheet.marks[sub.id]) || 0;
                            const pass = got >= passingMarks;
                            return (
                              <tr key={sub.id}>
                                <td className="py-2.5 font-medium">{sub.name}</td>
                                <td className="py-2.5 text-right font-mono">{maxMarks}</td>
                                <td className="py-2.5 text-right font-mono">{passingMarks}</td>
                                <td
                                  className={`py-2.5 text-right font-mono font-bold ${
                                    pass ? 'text-emerald-700 dark:text-emerald-400' : 'text-rose-600'
                                  }`}
                                >
                                  {got}
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>

                      <div className="grid grid-cols-3 gap-2 pt-3 border-t border-slate-200 dark:border-slate-800 text-center">
                        <div className="rounded-lg bg-slate-50 dark:bg-slate-950 p-2.5">
                          <p className="text-[10px] text-slate-500">Total</p>
                          <p className="font-mono font-bold text-sm">
                            {marksSummary.totalObtained}/{marksSummary.totalMax}
                          </p>
                        </div>
                        <div className="rounded-lg bg-slate-50 dark:bg-slate-950 p-2.5">
                          <p className="text-[10px] text-slate-500">Percentage</p>
                          <p className="font-mono font-bold text-sm">
                            {marksSummary.pct.toFixed(1)}%
                          </p>
                        </div>
                        <div className="rounded-lg bg-blue-50 dark:bg-blue-950/60 p-2.5">
                          <p className="text-[10px] text-blue-700 dark:text-blue-300">Grade</p>
                          <p className="font-mono font-bold text-sm text-blue-800 dark:text-blue-200 flex items-center justify-center gap-1">
                            <Award className="w-3.5 h-3.5" />
                            {marksSummary.grade}
                          </p>
                        </div>
                      </div>
                      <p className="text-center text-xs text-slate-500">
                        Remark: <strong className="text-slate-900 dark:text-white">{marksSummary.remark}</strong>
                      </p>
                    </div>
                  )
                )}
              </>
            )}
          </div>
        )}

        {/* PROFILE TAB (STRICTLY READ-ONLY) */}
        {tab === 'profile' && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-display font-bold text-lg flex items-center gap-2">
                <User className="w-5 h-5 text-blue-700 dark:text-blue-400" />
                Student Profile
              </h2>
              <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-500 bg-slate-200 dark:bg-slate-800 px-2 py-0.5 rounded">
                <ShieldCheck className="w-3 h-3" /> View Only
              </span>
            </div>

            <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 space-y-5">
              <div className="flex flex-col items-center text-center pb-4 border-b border-slate-200 dark:border-slate-800">
                <Avatar src={student.photoUrl} name={student.name} size="xl" />
                <h3 className="mt-3 font-display font-bold text-lg">{student.name}</h3>
                <p className="text-xs font-mono text-blue-700 dark:text-blue-400">
                  Roll No: {student.rollNumber}
                </p>
                <p className="text-xs text-slate-500 mt-0.5">
                  {cls?.name || '—'} · Section {sec?.name || '—'}
                </p>
              </div>

              <dl className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 text-sm">
                {[
                  { label: 'Father Name', value: student.fatherName },
                  { label: 'Mother Name', value: student.motherName },
                  { label: 'Registered Mobile', value: student.mobile, mono: true },
                  { label: 'Email', value: student.email || '—' },
                  { label: 'Admission Date', value: formatDateDisplay(student.admissionDate) },
                  { label: 'Address', value: student.address || '—' },
                ].map((item) => (
                  <div
                    key={item.label}
                    className="rounded-lg bg-slate-50 dark:bg-slate-950/60 border border-slate-100 dark:border-slate-800 px-3.5 py-2.5"
                  >
                    <dt className="text-[11px] text-slate-500">{item.label}</dt>
                    <dd className={`font-medium mt-0.5 break-words ${item.mono ? 'font-mono' : ''}`}>
                      {item.value}
                    </dd>
                  </div>
                ))}
              </dl>

              <p className="text-[11px] text-center text-slate-400">
                Students cannot edit profile details. Contact {schoolName} office for any correction.
              </p>
            </div>
          </div>
        )}
      </main>

      {/* Bottom Navigation Bar */}
      <nav className="no-print fixed bottom-0 left-0 right-0 z-40 bg-white dark:bg-slate-900 border-t border-slate-200 dark:border-slate-800 shadow-[0_-4px_16px_rgba(0,0,0,0.06)]">
        <div className="max-w-lg mx-auto grid grid-cols-5">
          {[
            { id: 'home', label: 'Home', icon: <Home className="w-5 h-5" /> },
            { id: 'fee', label: 'Fee', icon: <IndianRupee className="w-5 h-5" /> },
            { id: 'marksheet', label: 'Marks', icon: <FileSpreadsheet className="w-5 h-5" /> },
            { id: 'profile', label: 'Profile', icon: <User className="w-5 h-5" /> },
          ].map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id as StudentTab)}
              className={`py-2.5 flex flex-col items-center justify-center gap-1 text-[11px] font-semibold transition-colors cursor-pointer ${
                tab === item.id
                  ? 'text-blue-700 dark:text-blue-400'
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
            className="py-2.5 flex flex-col items-center justify-center gap-1 text-[11px] font-semibold text-rose-600 dark:text-rose-400 cursor-pointer"
          >
            <LogOut className="w-5 h-5" />
            <span>Logout</span>
          </button>
        </div>
      </nav>

      {/* Fee Receipt Modal */}
      <Modal
        open={Boolean(receiptPayment)}
        title="Fee Payment Receipt"
        subtitle={schoolName}
        onClose={() => setReceiptPaymentId(null)}
        size="sm"
      >
        {receiptPayment && (
          <div className="space-y-4 text-sm">
            <div className="rounded-xl border border-slate-200 dark:border-slate-700 p-4 space-y-2">
              <p className="font-display font-bold text-center text-base">{schoolName}</p>
              <p className="text-[11px] text-center text-slate-500">{school.profile.address}</p>
              <hr className="border-slate-200 dark:border-slate-700 my-2" />
              <div className="flex justify-between text-xs">
                <span className="text-slate-500">Receipt No</span>
                <span className="font-mono font-semibold">{receiptPayment.receiptNo}</span>
              </div>
              <div className="flex justify-between text-xs">
                <span className="text-slate-500">Student</span>
                <span className="font-semibold">{student.name}</span>
              </div>
              <div className="flex justify-between text-xs">
                <span className="text-slate-500">Roll No</span>
                <span className="font-mono">{student.rollNumber}</span>
              </div>
              <div className="flex justify-between text-xs">
                <span className="text-slate-500">Date</span>
                <span>{formatDateDisplay(receiptPayment.date)}</span>
              </div>
              <div className="flex justify-between text-xs">
                <span className="text-slate-500">Payment Mode</span>
                <span>{receiptPayment.mode}</span>
              </div>
              <div className="flex justify-between text-sm font-bold pt-2 border-t border-slate-200 dark:border-slate-700">
                <span>Amount Paid</span>
                <span className="font-mono text-emerald-700">{formatINR(receiptPayment.amount)}</span>
              </div>
            </div>
            <div className="flex justify-end gap-2 no-print">
              <button
                type="button"
                onClick={() =>
                  triggerPrintWithCommit(
                    () => setPrintMode('receipt'),
                    (msg) => pushToast(msg, 'warning')
                  )
                }
                className="px-4 py-2 rounded-lg bg-blue-700 text-white text-xs font-semibold cursor-pointer inline-flex items-center gap-1.5"
              >
                <Printer className="w-3.5 h-3.5" /> Print
              </button>
              <button
                type="button"
                onClick={() => setReceiptPaymentId(null)}
                className="px-4 py-2 rounded-lg border border-slate-300 text-xs cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        )}
      </Modal>

      {printMode !== 'none' && (
        <PrintPortal>
          {printMode === 'marksheet' && (
            isJointSelected && studentMarksheets.length > 1 ? (
              <CombinedMarksheetSheetView
                school={school}
                data={data}
                studentId={student.id}
                entries={studentMarksheets}
                printMode
              />
            ) : (
              activeMarksheet && (
                <MarksheetSheetView
                  school={school}
                  data={data}
                  entry={activeMarksheet}
                  printMode
                />
              )
            )
          )}
          {printMode === 'receipt' && receiptPayment && (
            <div className="print-sheet p-10 bg-white text-slate-900 border border-slate-300">
              <div className="flex items-center gap-4 border-b-2 border-blue-900 pb-4">
                {school.profile.logoUrl && (
                  <img src={school.profile.logoUrl} alt="School Logo" className="w-16 h-16 object-contain" />
                )}
                <div className="flex-1 text-center">
                  <h1 className="text-xl font-bold uppercase text-blue-950">{schoolName}</h1>
                  <p className="text-xs text-slate-600">{school.profile.address}</p>
                  <p className="text-xs text-slate-500">Contact: {school.profile.mobile}</p>
                </div>
              </div>
              <h2 className="mt-6 text-center text-base font-bold uppercase underline">Fee Payment Receipt</h2>
              <div className="mt-5 grid grid-cols-2 gap-2 text-sm border border-slate-300 p-4">
                <p><strong>Receipt No:</strong> <span className="font-mono">{receiptPayment.receiptNo}</span></p>
                <p><strong>Date:</strong> {formatDateDisplay(receiptPayment.date)}</p>
                <p><strong>Student Name:</strong> {student.name}</p>
                <p><strong>Roll No:</strong> <span className="font-mono">{student.rollNumber}</span></p>
                <p><strong>Class:</strong> {cls?.name || '—'} {sec ? `(${sec.name})` : ''}</p>
                <p><strong>Payment Mode:</strong> {receiptPayment.mode}</p>
                <p className="col-span-2 pt-2 border-t border-slate-200 text-base">
                  <strong>Amount Paid:</strong> <span className="font-mono font-bold">{formatINR(receiptPayment.amount)}</span>
                </p>
                {receiptPayment.note && (
                  <p className="col-span-2 text-xs text-slate-600">Note: {receiptPayment.note}</p>
                )}
              </div>
              <div className="mt-16 flex justify-between items-end text-xs">
                <p className="text-slate-500">Total Remaining Due: <strong className="font-mono">{formatINR(feeSummary.remainingFee)}</strong></p>
                <p className="border-t border-slate-700 pt-1 w-44 text-center">Authorized Signatory</p>
              </div>
            </div>
          )}
        </PrintPortal>
      )}

      <OfflineIndicator />
      <ToastContainer toasts={toasts} onDismiss={(id) => setToasts((p) => p.filter((t) => t.id !== id))} />
    </div>
  );
}
