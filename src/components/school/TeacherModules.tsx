import React, { useEffect, useMemo, useState } from 'react';
import {
  Edit3,
  Printer,
  RefreshCw,
  Search,
  Trash2,
  Upload,
  Wallet,
} from 'lucide-react';
import {
  ConfirmState,
  SalaryPayment,
  SchoolAccount,
  SchoolWorkspaceData,
  Teacher,
} from '../../types';
import {
  compressImageToDataUrl,
  currentMonthISO,
  formatDateDisplay,
  formatINR,
  formatMonthDisplay,
  generateUid,
  generateUniqueTeacherId,
  getTeacherSalaryLedger,
  todayISO,
} from '../../utils/helpers';
import {
  Avatar,
  CARD_CLASS,
  EmptyState,
  INPUT_CLASS,
  LABEL_CLASS,
} from '../common/UI';
import { PrintPortal, triggerPrintWithCommit } from '../common/PrintPortal';

export function AddTeacher({
  data,
  editingTeacher,
  onClearEditing,
  onSaveTeacher,
  onToast,
}: {
  data: SchoolWorkspaceData;
  editingTeacher: Teacher | null;
  onClearEditing: () => void;
  onSaveTeacher: (teacher: Teacher, isEdit: boolean) => void;
  onToast: (msg: string, type?: 'success' | 'error' | 'info' | 'warning') => void;
}) {
  const existingIds = useMemo(
    () => data.teachers.filter((t) => t.id !== editingTeacher?.id).map((t) => t.teacherId),
    [data.teachers, editingTeacher]
  );

  const [teacherId, setTeacherId] = useState('');
  const [name, setName] = useState('');
  const [subject, setSubject] = useState('');
  const [assignedClassId, setAssignedClassId] = useState('');
  const [assignedSectionId, setAssignedSectionId] = useState('');
  const [email, setEmail] = useState('');
  const [mobile, setMobile] = useState('');
  const [monthlySalary, setMonthlySalary] = useState('12000');
  const [photoUrl, setPhotoUrl] = useState('');

  useEffect(() => {
    if (editingTeacher) {
      setTeacherId(editingTeacher.teacherId);
      setName(editingTeacher.name);
      setSubject(editingTeacher.subject);
      setAssignedClassId(editingTeacher.assignedClassId);
      setAssignedSectionId(editingTeacher.assignedSectionId);
      setEmail(editingTeacher.email);
      setMobile(editingTeacher.mobile);
      setMonthlySalary(String(editingTeacher.monthlySalary));
      setPhotoUrl(editingTeacher.photoUrl);
    } else {
      setTeacherId(generateUniqueTeacherId(data.teachers.map((t) => t.teacherId)));
      setName('');
      setSubject('');
      setAssignedClassId(data.classes[0]?.id || '');
      setAssignedSectionId(data.classes[0]?.sections[0]?.id || '');
      setEmail('');
      setMobile('');
      setMonthlySalary('12000');
      setPhotoUrl('');
    }
  }, [editingTeacher]); // eslint-disable-line react-hooks/exhaustive-deps

  const selClass = data.classes.find((c) => c.id === assignedClassId);

  const handlePhoto = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const res = await compressImageToDataUrl(file, 950 * 1024, 900);
      setPhotoUrl(res.dataUrl);
      onToast('Teacher photo compressed and ready.', 'success');
    } catch {
      onToast('Could not read photo.', 'error');
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !subject.trim()) {
      onToast('Teacher Name and Subject are required.', 'error');
      return;
    }
    if (existingIds.includes(teacherId.trim().toUpperCase())) {
      onToast('Duplicate Teacher ID is not allowed.', 'error');
      return;
    }

    const teacher: Teacher = {
      id: editingTeacher ? editingTeacher.id : generateUid('tch'),
      teacherId: teacherId.trim().toUpperCase(),
      name: name.trim(),
      subject: subject.trim(),
      assignedClassId,
      assignedSectionId,
      email: email.trim(),
      mobile: mobile.trim(),
      monthlySalary: Number(monthlySalary) || 0,
      photoUrl,
      joinedDate: editingTeacher ? editingTeacher.joinedDate : todayISO(),
    };
    onSaveTeacher(teacher, Boolean(editingTeacher));
    if (!editingTeacher) {
      setTeacherId(generateUniqueTeacherId([...existingIds, teacher.teacherId]));
      setName('');
      setSubject('');
      setEmail('');
      setMobile('');
      setPhotoUrl('');
    }
  };

  return (
    <div className={`${CARD_CLASS} p-6`}>
      <div className="flex flex-wrap items-start justify-between gap-3 pb-5 border-b border-slate-200 dark:border-slate-800">
        <div>
          <h2 className="font-display font-bold text-xl text-slate-900 dark:text-white">
            {editingTeacher ? `Edit Teacher — ${editingTeacher.name}` : 'Add New Teacher'}
          </h2>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1">
            Quick creation enabled: only <strong>Teacher Name</strong> and <strong>Subject</strong> are required upfront.
          </p>
        </div>
        {editingTeacher && (
          <button
            type="button"
            onClick={onClearEditing}
            className="px-3.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-medium cursor-pointer"
          >
            New Teacher
          </button>
        )}
      </div>

      <form onSubmit={handleSubmit} className="mt-6 grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-3 flex flex-col items-center gap-3 p-4 rounded-xl border border-dashed border-slate-300 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-950/40">
          <Avatar src={photoUrl} name={name || 'Teacher'} size="xl" className="w-24 h-24" />
          <label className="w-full cursor-pointer inline-flex items-center justify-center gap-2 px-3 py-2 rounded-lg bg-slate-900 dark:bg-white text-white dark:text-slate-900 text-xs font-semibold">
            <Upload className="w-3.5 h-3.5" />
            Upload Photo
            <input type="file" accept="image/*" onChange={handlePhoto} className="sr-only" />
          </label>
        </div>

        <div className="lg:col-span-9 grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className={LABEL_CLASS}>Teacher ID / Roll Number (auto unique)</label>
            <div className="flex gap-2">
              <input
                className={`${INPUT_CLASS} font-mono`}
                value={teacherId}
                onChange={(e) => setTeacherId(e.target.value)}
                required
              />
              {!editingTeacher && (
                <button
                  type="button"
                  onClick={() => setTeacherId(generateUniqueTeacherId(existingIds))}
                  className="px-3 rounded-lg border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                  title="Regenerate Teacher ID"
                >
                  <RefreshCw className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>

          <div>
            <label className={LABEL_CLASS}>Teacher Name *</label>
            <input
              className={INPUT_CLASS}
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Full name"
              required
            />
          </div>

          <div>
            <label className={LABEL_CLASS}>Subject *</label>
            <input
              className={INPUT_CLASS}
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              placeholder="e.g., Mathematics"
              required
            />
          </div>

          <div>
            <label className={LABEL_CLASS}>Monthly Salary (₹)</label>
            <input
              type="number"
              className={`${INPUT_CLASS} font-mono`}
              value={monthlySalary}
              onChange={(e) => setMonthlySalary(e.target.value)}
              min={0}
            />
          </div>

          <div>
            <label className={LABEL_CLASS}>Assigned Class (optional)</label>
            <select
              className={INPUT_CLASS}
              value={assignedClassId}
              onChange={(e) => {
                setAssignedClassId(e.target.value);
                const cls = data.classes.find((c) => c.id === e.target.value);
                setAssignedSectionId(cls?.sections[0]?.id || '');
              }}
            >
              <option value="">Not assigned</option>
              {data.classes.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className={LABEL_CLASS}>Assigned Section (optional)</label>
            <select
              className={INPUT_CLASS}
              value={assignedSectionId}
              onChange={(e) => setAssignedSectionId(e.target.value)}
            >
              <option value="">Not assigned</option>
              {(selClass?.sections || []).map((s) => (
                <option key={s.id} value={s.id}>
                  Section {s.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className={LABEL_CLASS}>Email (optional)</label>
            <input type="email" className={INPUT_CLASS} value={email} onChange={(e) => setEmail(e.target.value)} />
          </div>

          <div>
            <label className={LABEL_CLASS}>Mobile Number (optional)</label>
            <input type="tel" className={`${INPUT_CLASS} font-mono`} value={mobile} onChange={(e) => setMobile(e.target.value)} />
          </div>

          <div className="sm:col-span-2 pt-3 border-t border-slate-200 dark:border-slate-800 flex justify-end gap-2">
            <button
              type="submit"
              className="px-6 py-2.5 rounded-lg bg-blue-700 hover:bg-blue-800 text-white text-sm font-semibold cursor-pointer"
            >
              {editingTeacher ? 'Save Teacher' : 'Add Teacher'}
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}

export function TeacherRecord({
  data,
  onEdit,
  onDelete,
  onOpenSalary,
  onGoAdd,
}: {
  data: SchoolWorkspaceData;
  onEdit: (t: Teacher) => void;
  onDelete: (t: Teacher) => void;
  onOpenSalary: (teacherId: string) => void;
  onGoAdd: () => void;
}) {
  const [search, setSearch] = useState('');
  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return data.teachers.filter((t) =>
      !q
        ? true
        : t.name.toLowerCase().includes(q) ||
          t.teacherId.toLowerCase().includes(q) ||
          t.subject.toLowerCase().includes(q)
    );
  }, [data.teachers, search]);

  return (
    <div className={`${CARD_CLASS} overflow-hidden`}>
      <div className="p-4 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            className={`${INPUT_CLASS} pl-9`}
            placeholder="Search Teacher ID, Name, or Subject..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="p-6">
          <EmptyState
            title="No teachers found"
            description="Add faculty members to assign classes and manage salary carry-forward ledgers."
            actionLabel="Add Teacher"
            onAction={onGoAdd}
          />
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-slate-50 dark:bg-slate-950/60 border-b border-slate-200 dark:border-slate-800 text-xs text-slate-500">
              <tr>
                <th className="py-3 px-4 font-semibold">Teacher ID</th>
                <th className="py-3 px-4 font-semibold">Teacher Name</th>
                <th className="py-3 px-4 font-semibold">Subject</th>
                <th className="py-3 px-4 font-semibold">Assigned Class</th>
                <th className="py-3 px-4 font-semibold text-right">Monthly Salary</th>
                <th className="py-3 px-4 font-semibold text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
              {filtered.map((t) => {
                const cls = data.classes.find((c) => c.id === t.assignedClassId);
                const sec = cls?.sections.find((s) => s.id === t.assignedSectionId);
                return (
                  <tr key={t.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                    <td className="py-3 px-4 font-mono text-xs">{t.teacherId}</td>
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-3">
                        <Avatar src={t.photoUrl} name={t.name} size="sm" />
                        <div>
                          <p className="font-semibold text-slate-900 dark:text-white">{t.name}</p>
                          <p className="text-xs text-slate-500 font-mono">{t.mobile || t.email || '—'}</p>
                        </div>
                      </div>
                    </td>
                    <td className="py-3 px-4">{t.subject}</td>
                    <td className="py-3 px-4">
                      {cls ? `${cls.name}${sec ? ` · Sec ${sec.name}` : ''}` : 'Unassigned'}
                    </td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums">
                      {formatINR(t.monthlySalary)}
                    </td>
                    <td className="py-3 px-4">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          type="button"
                          onClick={() => onOpenSalary(t.id)}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-violet-50 dark:bg-violet-950/50 text-violet-700 dark:text-violet-300 text-xs font-medium hover:opacity-85 cursor-pointer whitespace-nowrap"
                        >
                          <Wallet className="w-3.5 h-3.5" />
                          Salary Report
                        </button>
                        <button
                          type="button"
                          onClick={() => onEdit(t)}
                          className="p-1.5 rounded-lg text-blue-700 dark:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-950/60 cursor-pointer"
                        >
                          <Edit3 className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onDelete(t)}
                          className="p-1.5 rounded-lg text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/60 cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

export function SalaryDistribute({
  school,
  data,
  initialTeacherId,
  onAddPayment,
  onDeletePayment,
  onToast,
  onConfirm,
}: {
  school: SchoolAccount;
  data: SchoolWorkspaceData;
  initialTeacherId?: string;
  onAddPayment: (payment: SalaryPayment) => void;
  onDeletePayment: (paymentId: string) => void;
  onToast: (msg: string, type?: 'success' | 'error' | 'info' | 'warning') => void;
  onConfirm: (cfg: ConfirmState) => void;
}) {
  const [search, setSearch] = useState('');
  const [selectedId, setSelectedId] = useState(initialTeacherId || data.teachers[0]?.id || '');
  const [targetMonth, setTargetMonth] = useState(currentMonthISO());
  const [payDate, setPayDate] = useState(todayISO());
  const [amount, setAmount] = useState('');
  const [note, setNote] = useState('');
  const [printPayment, setPrintPayment] = useState<SalaryPayment | null>(null);

  useEffect(() => {
    if (initialTeacherId) setSelectedId(initialTeacherId);
  }, [initialTeacherId]);

  const filteredTeachers = useMemo(() => {
    const q = search.trim().toLowerCase();
    return data.teachers.filter((t) =>
      !q ? true : t.name.toLowerCase().includes(q) || t.teacherId.toLowerCase().includes(q)
    );
  }, [data.teachers, search]);

  const teacher = data.teachers.find((t) => t.id === selectedId);

  const summary = useMemo(() => {
    if (!teacher) return null;
    return getTeacherSalaryLedger(teacher, data.salaryPayments, targetMonth);
  }, [teacher, data.salaryPayments, targetMonth]);

  const teacherHistory = useMemo(() => {
    if (!teacher) return [];
    return data.salaryPayments
      .filter((p) => p.teacherId === teacher.id)
      .sort((a, b) => b.date.localeCompare(a.date));
  }, [teacher, data.salaryPayments]);

  const handleSavePayment = (e: React.FormEvent) => {
    e.preventDefault();
    if (!teacher) return;
    const amt = Number(amount);
    if (!Number.isFinite(amt) || amt <= 0) {
      onToast('Enter a valid payment amount greater than zero.', 'error');
      return;
    }
    onAddPayment({
      id: generateUid('sal'),
      teacherId: teacher.id,
      month: payDate.slice(0, 7),
      date: payDate,
      amount: amt,
      note: note.trim() || 'Salary installment',
    });
    setAmount('');
    setNote('');
    onToast(`Saved salary payment of ${formatINR(amt)} for ${teacher.name}.`, 'success');
  };

  const triggerReceiptPrint = (p: SalaryPayment) => {
    triggerPrintWithCommit(
      () => {
        setPrintPayment(p);
      },
      (msg) => onToast(msg, 'warning')
    );
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
      {/* Left teacher picker */}
      <div className={`${CARD_CLASS} p-5 lg:col-span-4 space-y-4`}>
        <h3 className="font-display font-semibold text-base text-slate-900 dark:text-white">
          Select Teacher
        </h3>
        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            className={`${INPUT_CLASS} pl-9`}
            placeholder="Search Teacher ID or Name..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <div className="max-h-96 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800 border border-slate-200 dark:border-slate-800 rounded-xl">
          {filteredTeachers.map((t) => {
            const led = getTeacherSalaryLedger(t, data.salaryPayments, targetMonth);
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setSelectedId(t.id)}
                className={`w-full text-left px-3.5 py-3 transition-colors cursor-pointer ${
                  t.id === selectedId
                    ? 'bg-blue-50 dark:bg-blue-950/50'
                    : 'hover:bg-slate-50 dark:hover:bg-slate-800/40'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <p className="text-sm font-semibold truncate">{t.name}</p>
                  <span className="font-mono text-xs text-amber-700 dark:text-amber-400 tabular-nums shrink-0">
                    Due {formatINR(led.currentMonthSummary.remainingCarryForward)}
                  </span>
                </div>
                <p className="text-xs font-mono text-slate-500 mt-0.5">
                  {t.teacherId} · Monthly {formatINR(t.monthlySalary)}
                </p>
              </button>
            );
          })}
        </div>
      </div>

      {/* Right salary ledger + form */}
      <div className="lg:col-span-8 space-y-6">
        {!teacher || !summary ? (
          <EmptyState title="Select a teacher" description="Pick a faculty member on the left to manage salary installments and carry-forward balances." />
        ) : (
          <>
            <div className={`${CARD_CLASS} p-5 space-y-5`}>
              <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-200 dark:border-slate-800">
                <div>
                  <h3 className="font-display font-bold text-lg text-slate-900 dark:text-white">
                    {teacher.name}
                  </h3>
                  <p className="text-xs font-mono text-slate-500">
                    {teacher.teacherId} · {teacher.subject} · Joined {formatDateDisplay(teacher.joinedDate)}
                  </p>
                </div>
                <div>
                  <label className="block text-[11px] text-slate-500 mb-1">View Balance Month</label>
                  <input
                    type="month"
                    value={targetMonth}
                    onChange={(e) => setTargetMonth(e.target.value)}
                    className={`${INPUT_CLASS} py-1.5 font-mono text-xs`}
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
                  <p className="text-[11px] text-slate-500">Monthly Salary</p>
                  <p className="mt-1 font-mono text-lg font-bold tabular-nums">{formatINR(teacher.monthlySalary)}</p>
                </div>
                <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
                  <p className="text-[11px] text-slate-500">Carried Forward</p>
                  <p className="mt-1 font-mono text-lg font-bold tabular-nums text-violet-700 dark:text-violet-400">
                    {formatINR(summary.currentMonthSummary.carryIn)}
                  </p>
                </div>
                <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
                  <p className="text-[11px] text-slate-500">Paid This Month</p>
                  <p className="mt-1 font-mono text-lg font-bold tabular-nums text-emerald-700 dark:text-emerald-400">
                    {formatINR(summary.currentMonthSummary.paidThisMonth)}
                  </p>
                </div>
                <div className="p-3.5 rounded-xl bg-amber-50/70 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-900/60">
                  <p className="text-[11px] text-amber-800 dark:text-amber-300">Remaining Carry-Fwd</p>
                  <p className="mt-1 font-mono text-lg font-bold tabular-nums text-amber-800 dark:text-amber-300">
                    {formatINR(summary.currentMonthSummary.remainingCarryForward)}
                  </p>
                </div>
              </div>

              <form onSubmit={handleSavePayment} className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-end pt-2">
                <div className="sm:col-span-3">
                  <label className={LABEL_CLASS}>Payment Date *</label>
                  <input
                    type="date"
                    className={`${INPUT_CLASS} font-mono`}
                    value={payDate}
                    onChange={(e) => setPayDate(e.target.value)}
                    required
                  />
                </div>
                <div className="sm:col-span-3">
                  <label className={LABEL_CLASS}>Payment Amount (₹) *</label>
                  <input
                    type="number"
                    className={`${INPUT_CLASS} font-mono`}
                    value={amount}
                    onChange={(e) => setAmount(e.target.value)}
                    placeholder="e.g., 3000"
                    min={1}
                    required
                  />
                </div>
                <div className="sm:col-span-3">
                  <label className={LABEL_CLASS}>Note</label>
                  <input
                    className={INPUT_CLASS}
                    value={note}
                    onChange={(e) => setNote(e.target.value)}
                    placeholder="Installment remark"
                  />
                </div>
                <div className="sm:col-span-3">
                  <button
                    type="submit"
                    className="w-full py-2.5 px-4 rounded-lg bg-blue-700 hover:bg-blue-800 text-white text-sm font-semibold cursor-pointer"
                  >
                    Save Payment
                  </button>
                </div>
              </form>
            </div>

            {/* Month-by-month carry-forward ledger */}
            <div className={`${CARD_CLASS} overflow-hidden`}>
              <div className="px-5 py-3.5 border-b border-slate-200 dark:border-slate-800">
                <h4 className="font-display font-semibold text-sm text-slate-900 dark:text-white">
                  Monthly Carry-Forward Summary
                </h4>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-xs sm:text-sm text-left">
                  <thead className="bg-slate-50 dark:bg-slate-950/60 border-b border-slate-200 dark:border-slate-800 text-xs text-slate-500">
                    <tr>
                      <th className="py-2.5 px-4">Month</th>
                      <th className="py-2.5 px-4 text-right">Base Salary</th>
                      <th className="py-2.5 px-4 text-right">Carry In</th>
                      <th className="py-2.5 px-4 text-right">Payable</th>
                      <th className="py-2.5 px-4 text-right">Paid</th>
                      <th className="py-2.5 px-4 text-right">Carry Forward</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 dark:divide-slate-800 font-mono tabular-nums">
                    {summary.ledger.map((row) => (
                      <tr key={row.month}>
                        <td className="py-2.5 px-4 font-sans font-medium">{formatMonthDisplay(row.month)}</td>
                        <td className="py-2.5 px-4 text-right">{formatINR(row.baseSalary)}</td>
                        <td className="py-2.5 px-4 text-right text-violet-700 dark:text-violet-400">{formatINR(row.carryIn)}</td>
                        <td className="py-2.5 px-4 text-right font-semibold">{formatINR(row.payableTotal)}</td>
                        <td className="py-2.5 px-4 text-right text-emerald-700 dark:text-emerald-400">{formatINR(row.paidThisMonth)}</td>
                        <td className="py-2.5 px-4 text-right text-amber-700 dark:text-amber-400 font-semibold">{formatINR(row.remainingCarryForward)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Date-wise Payment History */}
            <div className={`${CARD_CLASS} overflow-hidden`}>
              <div className="px-5 py-3.5 border-b border-slate-200 dark:border-slate-800">
                <h4 className="font-display font-semibold text-sm text-slate-900 dark:text-white">
                  Date-wise Payment History ({teacherHistory.length})
                </h4>
              </div>
              {teacherHistory.length === 0 ? (
                <p className="p-5 text-sm text-slate-500">No salary payments recorded yet.</p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-sm text-left">
                    <thead className="bg-slate-50 dark:bg-slate-950/60 border-b border-slate-200 dark:border-slate-800 text-xs text-slate-500">
                      <tr>
                        <th className="py-2.5 px-4">Date</th>
                        <th className="py-2.5 px-4">Month</th>
                        <th className="py-2.5 px-4">Note</th>
                        <th className="py-2.5 px-4 text-right">Amount</th>
                        <th className="py-2.5 px-4 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                      {teacherHistory.map((p) => (
                        <tr key={p.id}>
                          <td className="py-2.5 px-4 font-mono text-xs">{formatDateDisplay(p.date)}</td>
                          <td className="py-2.5 px-4 text-xs">{formatMonthDisplay(p.month)}</td>
                          <td className="py-2.5 px-4 text-xs text-slate-600 dark:text-slate-300">{p.note}</td>
                          <td className="py-2.5 px-4 text-right font-mono font-semibold text-emerald-700 dark:text-emerald-400 tabular-nums">
                            {formatINR(p.amount)}
                          </td>
                          <td className="py-2.5 px-4 text-right">
                            <div className="inline-flex items-center gap-1">
                              <button
                                type="button"
                                onClick={() => triggerReceiptPrint(p)}
                                title="Print Salary Receipt"
                                className="p-1.5 rounded-lg text-violet-700 dark:text-violet-400 hover:bg-violet-50 dark:hover:bg-violet-950/60 cursor-pointer"
                              >
                                <Printer className="w-4 h-4" />
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  onConfirm({
                                    title: 'Delete Salary Payment?',
                                    description: `Delete payment of ${formatINR(p.amount)} dated ${formatDateDisplay(p.date)}? Remaining balance will automatically recalculate.`,
                                    confirmLabel: 'Delete Entry',
                                    danger: true,
                                    onConfirm: () => {
                                      onDeletePayment(p.id);
                                      onToast('Salary entry removed and balance recalculated.', 'info');
                                    },
                                  })
                                }
                                className="p-1.5 rounded-lg text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/60 cursor-pointer"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </>
        )}
      </div>

      {/* Printable A4 Salary Receipt */}
      {printPayment && teacher && summary && (
        <PrintPortal>
          <div className="print-sheet p-10 bg-white text-slate-900 border border-slate-300">
            <div className="flex items-center gap-4 border-b-2 border-blue-900 pb-4">
              {school.profile.logoUrl && (
                <img src={school.profile.logoUrl} alt="Logo" className="w-16 h-16 object-contain" />
              )}
              <div>
                <h1 className="text-xl font-bold uppercase text-blue-950">{school.profile.schoolName}</h1>
                <p className="text-xs text-slate-600">{school.profile.address}</p>
              </div>
            </div>
            <h2 className="mt-6 text-center font-bold text-base uppercase underline">Teacher Salary Receipt</h2>
            <div className="mt-6 grid grid-cols-2 gap-3 text-sm border border-slate-300 p-4">
              <p><strong>Teacher Name:</strong> {teacher.name}</p>
              <p><strong>Teacher ID:</strong> <span className="font-mono">{teacher.teacherId}</span></p>
              <p><strong>Subject:</strong> {teacher.subject}</p>
              <p><strong>Payment Date:</strong> {formatDateDisplay(printPayment.date)}</p>
              <p><strong>Salary Month:</strong> {formatMonthDisplay(printPayment.month)}</p>
              <p><strong>Note:</strong> {printPayment.note}</p>
              <p className="col-span-2 pt-2 border-t border-slate-200 text-base">
                <strong>Amount Paid:</strong> <span className="font-mono font-bold">{formatINR(printPayment.amount)}</span>
              </p>
              <p className="col-span-2 text-xs text-slate-600">
                Remaining Balance (Carried Forward): <strong className="font-mono">{formatINR(summary.totalRemaining)}</strong>
              </p>
            </div>
            <div className="mt-16 flex justify-between items-end text-xs">
              <p className="border-t border-slate-700 pt-1 w-40 text-center">Teacher Signature</p>
              <div className="text-center">
                {school.profile.principalSignatureUrl && (
                  <img src={school.profile.principalSignatureUrl} alt="Signature" className="h-12 mx-auto object-contain" />
                )}
                <p className="border-t border-slate-700 pt-1 w-44">{school.profile.principalName} (Principal)</p>
              </div>
            </div>
          </div>
        </PrintPortal>
      )}
    </div>
  );
}
