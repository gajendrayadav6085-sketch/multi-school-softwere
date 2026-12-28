import React, { useMemo, useState } from 'react';
import {
  Edit3,
  History,
  Printer,
  Search,
  Trash2,
} from 'lucide-react';
import {
  ConfirmState,
  FeePayment,
  SchoolAccount,
  SchoolWorkspaceData,
  Student,
} from '../../types';
import {
  formatDateDisplay,
  formatINR,
  generateUid,
  getFeeSummary,
  todayISO,
} from '../../utils/helpers';
import {
  CARD_CLASS,
  INPUT_CLASS,
  LABEL_CLASS,
  Modal,
} from '../common/UI';
import { PrintPortal, triggerPrintWithCommit } from '../common/PrintPortal';

export function AddFee({
  data,
  onSaveFeePayment,
  onToast,
}: {
  data: SchoolWorkspaceData;
  onSaveFeePayment: (studentId: string, totalSessionFee: number, payment: FeePayment) => void;
  onToast: (msg: string, type?: 'success' | 'error' | 'info' | 'warning') => void;
}) {
  const [search, setSearch] = useState('');
  const [selectedStudentId, setSelectedStudentId] = useState('');
  const [paymentDate, setPaymentDate] = useState(todayISO());
  const [mode, setMode] = useState<FeePayment['mode']>('Cash');
  const [currentPayment, setCurrentPayment] = useState('');
  const [note, setNote] = useState('');
  const [overrideTotalFee, setOverrideTotalFee] = useState('');

  const hasSearchQuery = search.trim().length > 0;
  const matches = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return [];
    return data.students.filter(
      (s) =>
        s.name.toLowerCase().includes(q) ||
        s.rollNumber.toLowerCase().includes(q)
    );
  }, [data.students, search]);

  const student = data.students.find((s) => s.id === selectedStudentId);
  const cls = student ? data.classes.find((c) => c.id === student.classId) : undefined;
  const acct = student ? data.feeAccounts.find((f) => f.studentId === student.id) : undefined;
  const feeSummary = getFeeSummary(acct, cls?.defaultSessionFee || 0);
  const sessionFeeValue =
    overrideTotalFee !== '' ? Number(overrideTotalFee) || 0 : feeSummary.totalSessionFee;
  const remainingBefore = Math.max(0, sessionFeeValue - feeSummary.paidFee);
  const payingNow = Number(currentPayment) || 0;
  const remainingAfter = Math.max(0, remainingBefore - payingNow);

  const handleSelectStudent = (stu: Student) => {
    setSelectedStudentId(stu.id);
    setOverrideTotalFee('');
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!student) {
      onToast('Please select a student.', 'warning');
      return;
    }
    if (payingNow <= 0) {
      onToast('Enter a valid payment amount greater than zero.', 'error');
      return;
    }
    const receiptNo = `RCP-${String(Date.now()).slice(-5)}`;
    onSaveFeePayment(student.id, sessionFeeValue, {
      id: generateUid('fp'),
      date: paymentDate,
      amount: payingNow,
      mode,
      receiptNo,
      note: note.trim() || 'Tuition fee payment',
    });
    setCurrentPayment('');
    setNote('');
    onToast(`Recorded ${formatINR(payingNow)} for ${student.name} (${receiptNo}).`, 'success');
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
      <div className={`${CARD_CLASS} p-5 lg:col-span-4 space-y-4`}>
        <h3 className="font-display font-semibold text-base text-slate-900 dark:text-white">
          Search Student
        </h3>
        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            className={`${INPUT_CLASS} pl-9`}
            placeholder="Roll number or student name..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <div className="max-h-96 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800 border border-slate-200 dark:border-slate-800 rounded-xl">
          {!hasSearchQuery ? (
            <div className="p-5 text-center text-xs text-slate-500">
              Type a <strong>Roll Number</strong> or <strong>Student Name</strong> above to find a student.
            </div>
          ) : matches.length === 0 ? (
            <div className="p-5 text-center text-xs text-slate-500">
              No matching student found for &ldquo;{search.trim()}&rdquo;.
            </div>
          ) : (
            matches.map((s) => {
              const c = data.classes.find((x) => x.id === s.classId);
              const a = data.feeAccounts.find((x) => x.studentId === s.id);
              const sum = getFeeSummary(a, c?.defaultSessionFee || 0);
              return (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => handleSelectStudent(s)}
                  className={`w-full text-left px-3.5 py-2.5 transition-colors cursor-pointer ${
                    s.id === selectedStudentId
                      ? 'bg-blue-50 dark:bg-blue-950/50'
                      : 'hover:bg-slate-50 dark:hover:bg-slate-800/40'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-sm font-semibold truncate">{s.name}</p>
                    <span className={`font-mono text-xs tabular-nums ${sum.remainingFee > 0 ? 'text-amber-700 dark:text-amber-400' : 'text-emerald-700 dark:text-emerald-400'}`}>
                      {sum.remainingFee > 0 ? `Due ${formatINR(sum.remainingFee)}` : 'Paid'}
                    </span>
                  </div>
                  <p className="text-xs font-mono text-slate-500">
                    {s.rollNumber} · {c?.name || '—'}
                  </p>
                </button>
              );
            })
          )}
        </div>
      </div>

      <div className={`${CARD_CLASS} p-6 lg:col-span-8`}>
        {!student ? (
          <div className="h-full min-h-[260px] flex flex-col items-center justify-center text-center p-6">
            <Search className="w-8 h-8 text-slate-300 dark:text-slate-600 mb-3" />
            <p className="text-sm font-semibold text-slate-700 dark:text-slate-200">
              Search and select a student to add fee
            </p>
            <p className="text-xs text-slate-500 mt-1 max-w-sm">
              Enter a Roll Number or Student Name in the search box, then click the matching student record to record a payment.
            </p>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-6">
            <div className="pb-4 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-start justify-between gap-3">
              <div>
                <h2 className="font-display font-bold text-xl text-slate-900 dark:text-white">
                  {student.name}
                </h2>
                <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
                  Class: <strong>{cls?.name || '—'}</strong> · Father&apos;s Name: <strong>{student.fatherName || '—'}</strong> · Roll No: <span className="font-mono">{student.rollNumber}</span>
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setSelectedStudentId('');
                  setOverrideTotalFee('');
                  setCurrentPayment('');
                  setNote('');
                }}
                className="px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-medium hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                Change Student
              </button>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
                <p className="text-[11px] text-slate-500">Total Session Fee</p>
                <p className="mt-1 font-mono text-lg font-bold tabular-nums">{formatINR(sessionFeeValue)}</p>
              </div>
              <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
                <p className="text-[11px] text-slate-500">Previously Paid</p>
                <p className="mt-1 font-mono text-lg font-bold tabular-nums text-emerald-700 dark:text-emerald-400">
                  {formatINR(feeSummary.paidFee)}
                </p>
              </div>
              <div className="p-3.5 rounded-xl bg-amber-50/70 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-900/60">
                <p className="text-[11px] text-amber-800 dark:text-amber-300">Remaining Fee</p>
                <p className="mt-1 font-mono text-lg font-bold tabular-nums text-amber-800 dark:text-amber-300">
                  {formatINR(remainingBefore)}
                </p>
              </div>
              <div className="p-3.5 rounded-xl bg-blue-50/70 dark:bg-blue-950/40 border border-blue-200 dark:border-blue-900/60">
                <p className="text-[11px] text-blue-800 dark:text-blue-300">After This Payment</p>
                <p className="mt-1 font-mono text-lg font-bold tabular-nums text-blue-800 dark:text-blue-300">
                  {formatINR(remainingAfter)}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className={LABEL_CLASS}>Payment Date *</label>
                <input
                  type="date"
                  className={`${INPUT_CLASS} font-mono`}
                  value={paymentDate}
                  onChange={(e) => setPaymentDate(e.target.value)}
                  required
                />
              </div>
              <div>
                <label className={LABEL_CLASS}>Total Session Fee (₹)</label>
                <input
                  type="number"
                  className={`${INPUT_CLASS} font-mono`}
                  value={overrideTotalFee !== '' ? overrideTotalFee : String(feeSummary.totalSessionFee)}
                  onChange={(e) => setOverrideTotalFee(e.target.value)}
                  min={0}
                />
              </div>
              <div>
                <label className={LABEL_CLASS}>Current Payment (₹) *</label>
                <input
                  type="number"
                  className={`${INPUT_CLASS} font-mono`}
                  value={currentPayment}
                  onChange={(e) => setCurrentPayment(e.target.value)}
                  placeholder="Enter amount received"
                  min={1}
                  required
                />
              </div>
              <div>
                <label className={LABEL_CLASS}>Payment Mode</label>
                <select
                  className={INPUT_CLASS}
                  value={mode}
                  onChange={(e) => setMode(e.target.value as FeePayment['mode'])}
                >
                  <option value="Cash">Cash</option>
                  <option value="UPI">UPI</option>
                  <option value="Bank Transfer">Bank Transfer</option>
                  <option value="Cheque">Cheque</option>
                </select>
              </div>
              <div className="sm:col-span-2">
                <label className={LABEL_CLASS}>Remark / Note</label>
                <input
                  className={INPUT_CLASS}
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder="e.g., Term 2 Tuition Fee"
                />
              </div>
            </div>

            <div className="pt-3 border-t border-slate-200 dark:border-slate-800 flex justify-end">
              <button
                type="submit"
                className="px-6 py-2.5 rounded-lg bg-blue-700 hover:bg-blue-800 text-white text-sm font-semibold cursor-pointer"
              >
                Save Payment
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}

export function FeeRecord({
  school,
  data,
  onUpdatePayment,
  onDeletePayment,
  onToast,
  onConfirm,
}: {
  school: SchoolAccount;
  data: SchoolWorkspaceData;
  onUpdatePayment: (studentId: string, updated: FeePayment) => void;
  onDeletePayment: (studentId: string, paymentId: string) => void;
  onToast: (msg: string, type?: 'success' | 'error' | 'info' | 'warning') => void;
  onConfirm: (cfg: ConfirmState) => void;
}) {
  const [search, setSearch] = useState('');
  const [historyStudentId, setHistoryStudentId] = useState<string | null>(null);
  const [editingPayment, setEditingPayment] = useState<FeePayment | null>(null);
  const [printStudentId, setPrintStudentId] = useState<string | null>(null);
  const [printSinglePaymentId, setPrintSinglePaymentId] = useState<string | null>(null);
  const [printRegisterMode, setPrintRegisterMode] = useState(false);

  const rows = useMemo(() => {
    const q = search.trim().toLowerCase();
    return data.students
      .filter((s) =>
        !q ? true : s.name.toLowerCase().includes(q) || s.rollNumber.toLowerCase().includes(q)
      )
      .map((s) => {
        const cls = data.classes.find((c) => c.id === s.classId);
        const sec = cls?.sections.find((x) => x.id === s.sectionId);
        const teacher = data.teachers.find((t) => t.id === sec?.classTeacherId);
        const acct = data.feeAccounts.find((f) => f.studentId === s.id);
        const summary = getFeeSummary(acct, cls?.defaultSessionFee || 0);
        return { student: s, cls, sec, teacher, acct, summary };
      });
  }, [data, search]);

  const totals = useMemo(() => {
    return rows.reduce(
      (acc, r) => ({
        total: acc.total + r.summary.totalSessionFee,
        paid: acc.paid + r.summary.paidFee,
        due: acc.due + r.summary.remainingFee,
      }),
      { total: 0, paid: 0, due: 0 }
    );
  }, [rows]);

  const historyStudent = historyStudentId
    ? data.students.find((s) => s.id === historyStudentId)
    : null;
  const historyAcct = historyStudentId
    ? data.feeAccounts.find((f) => f.studentId === historyStudentId)
    : null;
  const historyCls = historyStudent
    ? data.classes.find((c) => c.id === historyStudent.classId)
    : null;
  const historySum = getFeeSummary(historyAcct || undefined, historyCls?.defaultSessionFee || 0);

  const triggerReceipt = (studentId: string, paymentId?: string) => {
    triggerPrintWithCommit(
      () => {
        setPrintRegisterMode(false);
        setPrintStudentId(studentId);
        setPrintSinglePaymentId(paymentId || null);
      },
      (msg) => onToast(msg, 'warning')
    );
  };

  const triggerRegisterPrint = () => {
    if (rows.length === 0) {
      onToast('No fee records to print.', 'warning');
      return;
    }
    triggerPrintWithCommit(
      () => {
        setPrintStudentId(null);
        setPrintSinglePaymentId(null);
        setPrintRegisterMode(true);
      },
      (msg) => onToast(msg, 'warning')
    );
  };

  const printStu = printStudentId ? data.students.find((s) => s.id === printStudentId) : null;
  const printCls = printStu ? data.classes.find((c) => c.id === printStu.classId) : null;
  const printAcct = printStu ? data.feeAccounts.find((f) => f.studentId === printStu.id) : null;
  const printSum = getFeeSummary(printAcct || undefined, printCls?.defaultSessionFee || 0);
  const printPayments = printAcct
    ? printSinglePaymentId
      ? printAcct.payments.filter((p) => p.id === printSinglePaymentId)
      : printAcct.payments
    : [];

  return (
    <div className="space-y-4">
      {/* Top Totals Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className={`${CARD_CLASS} p-4`}>
          <p className="text-xs text-slate-500">Total Session Fee</p>
          <p className="mt-1 font-mono text-2xl font-bold tabular-nums text-blue-700 dark:text-blue-400">
            {formatINR(totals.total)}
          </p>
        </div>
        <div className={`${CARD_CLASS} p-4`}>
          <p className="text-xs text-slate-500">Total Collected Fee</p>
          <p className="mt-1 font-mono text-2xl font-bold tabular-nums text-emerald-700 dark:text-emerald-400">
            {formatINR(totals.paid)}
          </p>
        </div>
        <div className={`${CARD_CLASS} p-4`}>
          <p className="text-xs text-slate-500">Total Due Fee</p>
          <p className="mt-1 font-mono text-2xl font-bold tabular-nums text-amber-700 dark:text-amber-400">
            {formatINR(totals.due)}
          </p>
        </div>
      </div>

      <div className={`${CARD_CLASS} overflow-hidden`}>
        <div className="p-4 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
          <div className="relative flex-1 min-w-[220px] max-w-md">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              className={`${INPUT_CLASS} pl-9`}
              placeholder="Search by Roll Number or Student Name..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <span className="text-xs text-slate-500">
              One fee record row per student · all installments inside History
            </span>
            <button
              type="button"
              onClick={triggerRegisterPrint}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-violet-700 hover:bg-violet-800 text-white text-xs font-semibold cursor-pointer whitespace-nowrap"
            >
              <Printer className="w-3.5 h-3.5" />
              Print Fee Record ({rows.length})
            </button>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-slate-50 dark:bg-slate-950/60 border-b border-slate-200 dark:border-slate-800 text-xs text-slate-500">
              <tr>
                <th className="py-3 px-4 font-semibold">Roll Number</th>
                <th className="py-3 px-4 font-semibold">Student Name</th>
                <th className="py-3 px-4 font-semibold">Class</th>
                <th className="py-3 px-4 font-semibold">Class Teacher</th>
                <th className="py-3 px-4 font-semibold text-right">Total Fee</th>
                <th className="py-3 px-4 font-semibold text-right">Paid Fee</th>
                <th className="py-3 px-4 font-semibold text-right">Due Fee</th>
                <th className="py-3 px-4 font-semibold text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
              {rows.map((r) => (
                <tr key={r.student.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                  <td className="py-3 px-4 font-mono text-xs">{r.student.rollNumber}</td>
                  <td className="py-3 px-4 font-semibold">{r.student.name}</td>
                  <td className="py-3 px-4">{r.cls?.name || '—'} {r.sec ? `· ${r.sec.name}` : ''}</td>
                  <td className="py-3 px-4 text-xs text-slate-600 dark:text-slate-300">
                    {r.teacher?.name || 'Unassigned'}
                  </td>
                  <td className="py-3 px-4 text-right font-mono tabular-nums">{formatINR(r.summary.totalSessionFee)}</td>
                  <td className="py-3 px-4 text-right font-mono tabular-nums text-emerald-700 dark:text-emerald-400">
                    {formatINR(r.summary.paidFee)}
                  </td>
                  <td className="py-3 px-4 text-right font-mono tabular-nums font-semibold text-amber-700 dark:text-amber-400">
                    {formatINR(r.summary.remainingFee)}
                  </td>
                  <td className="py-3 px-4">
                    <div className="flex items-center justify-end gap-1.5">
                      <button
                        type="button"
                        onClick={() => {
                          setHistoryStudentId(r.student.id);
                          setEditingPayment(null);
                        }}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-xs font-medium hover:bg-slate-200 dark:hover:bg-slate-700 cursor-pointer whitespace-nowrap"
                      >
                        <History className="w-3.5 h-3.5" />
                        History ({r.acct?.payments.length || 0})
                      </button>
                      <button
                        type="button"
                        onClick={() => triggerReceipt(r.student.id)}
                        title="Print Fee Receipt"
                        className="p-1.5 rounded-lg text-violet-700 dark:text-violet-400 hover:bg-violet-50 dark:hover:bg-violet-950/60 cursor-pointer"
                      >
                        <Printer className="w-4 h-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Payment History Modal (Edit Date / Amount + Delete Individual Entry) */}
      <Modal
        open={Boolean(historyStudent)}
        title={`Payment History — ${historyStudent?.name || ''}`}
        subtitle={`Total: ${formatINR(historySum.totalSessionFee)} · Paid: ${formatINR(historySum.paidFee)} · Due: ${formatINR(historySum.remainingFee)}`}
        onClose={() => {
          setHistoryStudentId(null);
          setEditingPayment(null);
        }}
        size="lg"
      >
        {historyStudent && (
          <div className="space-y-4">
            {editingPayment && (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  onUpdatePayment(historyStudent.id, editingPayment);
                  setEditingPayment(null);
                  onToast('Payment entry updated and balance recalculated.', 'success');
                }}
                className="p-4 rounded-xl bg-blue-50/70 dark:bg-blue-950/40 border border-blue-200 dark:border-blue-900/60 grid grid-cols-1 sm:grid-cols-4 gap-3 items-end"
              >
                <div>
                  <label className={LABEL_CLASS}>Payment Date</label>
                  <input
                    type="date"
                    className={`${INPUT_CLASS} font-mono`}
                    value={editingPayment.date}
                    onChange={(e) => setEditingPayment((p) => (p ? { ...p, date: e.target.value } : p))}
                    required
                  />
                </div>
                <div>
                  <label className={LABEL_CLASS}>Amount (₹)</label>
                  <input
                    type="number"
                    className={`${INPUT_CLASS} font-mono`}
                    value={editingPayment.amount}
                    onChange={(e) => setEditingPayment((p) => (p ? { ...p, amount: Number(e.target.value) } : p))}
                    min={1}
                    required
                  />
                </div>
                <div>
                  <label className={LABEL_CLASS}>Note</label>
                  <input
                    className={INPUT_CLASS}
                    value={editingPayment.note}
                    onChange={(e) => setEditingPayment((p) => (p ? { ...p, note: e.target.value } : p))}
                  />
                </div>
                <div className="flex gap-2">
                  <button type="submit" className="flex-1 py-2 px-3 rounded-lg bg-blue-700 text-white text-xs font-semibold cursor-pointer">
                    Update
                  </button>
                  <button type="button" onClick={() => setEditingPayment(null)} className="py-2 px-3 rounded-lg border border-slate-300 dark:border-slate-700 text-xs cursor-pointer">
                    Cancel
                  </button>
                </div>
              </form>
            )}

            {historyAcct && historyAcct.payments.length > 0 && (
              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={() => triggerReceipt(historyStudent.id)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-violet-700 hover:bg-violet-800 text-white text-xs font-semibold cursor-pointer"
                >
                  <Printer className="w-3.5 h-3.5" />
                  Print Combined Fee Statement ({historyAcct.payments.length})
                </button>
              </div>
            )}

            {!historyAcct || historyAcct.payments.length === 0 ? (
              <p className="text-sm text-slate-500 text-center py-6">No individual payment entries recorded yet.</p>
            ) : (
              <div className="overflow-x-auto border border-slate-200 dark:border-slate-800 rounded-xl">
                <table className="w-full text-sm text-left">
                  <thead className="bg-slate-50 dark:bg-slate-950/60 border-b border-slate-200 dark:border-slate-800 text-xs text-slate-500">
                    <tr>
                      <th className="py-2.5 px-3">Receipt</th>
                      <th className="py-2.5 px-3">Date</th>
                      <th className="py-2.5 px-3">Mode</th>
                      <th className="py-2.5 px-3">Note</th>
                      <th className="py-2.5 px-3 text-right">Amount</th>
                      <th className="py-2.5 px-3 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                    {historyAcct.payments.map((p) => (
                      <tr key={p.id}>
                        <td className="py-2.5 px-3 font-mono text-xs">{p.receiptNo}</td>
                        <td className="py-2.5 px-3 font-mono text-xs">{formatDateDisplay(p.date)}</td>
                        <td className="py-2.5 px-3 text-xs">{p.mode}</td>
                        <td className="py-2.5 px-3 text-xs">{p.note}</td>
                        <td className="py-2.5 px-3 text-right font-mono font-semibold text-emerald-700 dark:text-emerald-400 tabular-nums">
                          {formatINR(p.amount)}
                        </td>
                        <td className="py-2.5 px-3 text-right">
                          <div className="inline-flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => triggerReceipt(historyStudent.id, p.id)}
                              title="Print This Receipt"
                              className="p-1.5 rounded text-violet-700 hover:bg-violet-50 dark:hover:bg-violet-950/60 cursor-pointer"
                            >
                              <Printer className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setEditingPayment({ ...p })}
                              title="Edit Date/Amount"
                              className="p-1.5 rounded text-blue-700 hover:bg-blue-50 dark:hover:bg-blue-950/60 cursor-pointer"
                            >
                              <Edit3 className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                onConfirm({
                                  title: 'Delete Individual Payment?',
                                  description: `Only receipt ${p.receiptNo} (${formatINR(p.amount)}) will be removed. The student fee account remains intact and balances will recalculate automatically.`,
                                  confirmLabel: 'Delete Entry',
                                  danger: true,
                                  onConfirm: () => {
                                    onDeletePayment(historyStudent.id, p.id);
                                    onToast(`Deleted receipt ${p.receiptNo}. Balance updated.`, 'info');
                                  },
                                })
                              }
                              title="Delete Individual Payment"
                              className="p-1.5 rounded text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/60 cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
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
        )}
      </Modal>

      {/* Printable Fee Receipt / Statement / Register */}
      {(printStu || printRegisterMode) && (
        <PrintPortal>
          {printRegisterMode ? (
            <div className="print-sheet p-8 bg-white text-slate-900 border border-slate-300">
              <div className="flex items-center gap-4 border-b-2 border-blue-900 pb-4">
                {school.profile.logoUrl && (
                  <img src={school.profile.logoUrl} alt="School Logo" className="w-16 h-16 object-contain" />
                )}
                <div className="flex-1 text-center">
                  <h1 className="text-xl font-bold uppercase text-blue-950">{school.profile.schoolName}</h1>
                  <p className="text-xs text-slate-600">{school.profile.address}</p>
                  <p className="text-xs text-slate-500">
                    Contact: {school.profile.mobile} · {school.profile.email}
                  </p>
                </div>
              </div>
              <div className="mt-4 flex flex-wrap items-center justify-between text-xs border-b border-slate-300 pb-2">
                <h2 className="text-sm font-bold uppercase">Student Fee Record Register</h2>
                <span>
                  {school.profile.sessionLabel} · Printed: {formatDateDisplay(todayISO())} · Students: {rows.length}
                </span>
              </div>
              <table className="w-full mt-4 border-collapse border border-slate-400 text-[11px]">
                <thead className="bg-slate-100">
                  <tr>
                    <th className="border border-slate-400 p-1.5 text-left">Roll No</th>
                    <th className="border border-slate-400 p-1.5 text-left">Student Name</th>
                    <th className="border border-slate-400 p-1.5 text-left">Class</th>
                    <th className="border border-slate-400 p-1.5 text-right">Total Fee</th>
                    <th className="border border-slate-400 p-1.5 text-right">Paid</th>
                    <th className="border border-slate-400 p-1.5 text-right">Due</th>
                    <th className="border border-slate-400 p-1.5 text-center">Receipts</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((r) => (
                    <tr key={r.student.id}>
                      <td className="border border-slate-400 p-1.5 font-mono">{r.student.rollNumber}</td>
                      <td className="border border-slate-400 p-1.5 font-medium">{r.student.name}</td>
                      <td className="border border-slate-400 p-1.5">
                        {r.cls?.name || '—'} {r.sec ? `(${r.sec.name})` : ''}
                      </td>
                      <td className="border border-slate-400 p-1.5 text-right font-mono">{formatINR(r.summary.totalSessionFee)}</td>
                      <td className="border border-slate-400 p-1.5 text-right font-mono">{formatINR(r.summary.paidFee)}</td>
                      <td className="border border-slate-400 p-1.5 text-right font-mono">{formatINR(r.summary.remainingFee)}</td>
                      <td className="border border-slate-400 p-1.5 text-center font-mono">{r.acct?.payments.length || 0}</td>
                    </tr>
                  ))}
                  <tr className="bg-slate-100 font-bold">
                    <td colSpan={3} className="border border-slate-400 p-1.5 text-right">Grand Total</td>
                    <td className="border border-slate-400 p-1.5 text-right font-mono">{formatINR(totals.total)}</td>
                    <td className="border border-slate-400 p-1.5 text-right font-mono">{formatINR(totals.paid)}</td>
                    <td className="border border-slate-400 p-1.5 text-right font-mono">{formatINR(totals.due)}</td>
                    <td className="border border-slate-400 p-1.5" />
                  </tr>
                </tbody>
              </table>
            </div>
          ) : (
            printStu && (
              <div className="print-sheet p-10 bg-white text-slate-900 border border-slate-300">
                <div className="flex items-center gap-4 border-b-2 border-blue-900 pb-4">
                  {school.profile.logoUrl && (
                    <img src={school.profile.logoUrl} alt="School Logo" className="w-16 h-16 object-contain" />
                  )}
                  <div className="flex-1 text-center">
                    <h1 className="text-xl font-bold uppercase text-blue-950">{school.profile.schoolName}</h1>
                    <p className="text-xs text-slate-600">{school.profile.address}</p>
                    <p className="text-xs text-slate-500">Contact: {school.profile.mobile}</p>
                  </div>
                </div>

                <h2 className="mt-6 text-center text-base font-bold uppercase underline">Fee Payment Receipt</h2>
                <div className="mt-5 grid grid-cols-2 gap-2 text-sm">
                  <p><strong>Student Name:</strong> {printStu.name}</p>
                  <p><strong>Roll Number:</strong> <span className="font-mono">{printStu.rollNumber}</span></p>
                  <p><strong>Class:</strong> {printCls?.name || '—'}</p>
                  <p><strong>Father&apos;s Name:</strong> {printStu.fatherName || '—'}</p>
                </div>

                <table className="w-full mt-5 border-collapse border border-slate-400 text-xs">
                  <thead className="bg-slate-100">
                    <tr>
                      <th className="border border-slate-400 p-2 text-left">Receipt No</th>
                      <th className="border border-slate-400 p-2 text-left">Payment Date</th>
                      <th className="border border-slate-400 p-2 text-left">Mode</th>
                      <th className="border border-slate-400 p-2 text-left">Description</th>
                      <th className="border border-slate-400 p-2 text-right">Amount</th>
                    </tr>
                  </thead>
                  <tbody>
                    {printPayments.map((p) => (
                      <tr key={p.id}>
                        <td className="border border-slate-400 p-2 font-mono">{p.receiptNo}</td>
                        <td className="border border-slate-400 p-2 font-mono">{formatDateDisplay(p.date)}</td>
                        <td className="border border-slate-400 p-2">{p.mode}</td>
                        <td className="border border-slate-400 p-2">{p.note}</td>
                        <td className="border border-slate-400 p-2 text-right font-mono">{formatINR(p.amount)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>

                <div className="mt-5 flex justify-end">
                  <div className="w-64 text-xs space-y-1.5 border border-slate-300 p-3">
                    <div className="flex justify-between"><span>Total Session Fee:</span><span className="font-mono">{formatINR(printSum.totalSessionFee)}</span></div>
                    <div className="flex justify-between"><span>Total Paid:</span><span className="font-mono font-semibold">{formatINR(printSum.paidFee)}</span></div>
                    <div className="flex justify-between border-t border-slate-300 pt-1.5 font-bold"><span>Remaining Due:</span><span className="font-mono">{formatINR(printSum.remainingFee)}</span></div>
                  </div>
                </div>

                <div className="mt-16 flex justify-between items-end text-xs">
                  <p>Printed on {formatDateDisplay(todayISO())}</p>
                  <div className="text-center">
                    {school.profile.principalSignatureUrl && (
                      <img src={school.profile.principalSignatureUrl} alt="Signature" className="h-12 mx-auto object-contain" />
                    )}
                    <p className="border-t border-slate-700 pt-1 w-44">Authorized Signatory</p>
                  </div>
                </div>
              </div>
            )
          )}
        </PrintPortal>
      )}
    </div>
  );
}
