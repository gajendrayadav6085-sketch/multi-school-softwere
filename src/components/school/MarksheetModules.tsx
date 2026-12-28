import React, { useEffect, useMemo, useState } from 'react';
import {
  Edit3,
  Eye,
  MessageCircle,
  Plus,
  Printer,
  Search,
  Trash2,
} from 'lucide-react';
import {
  ConfirmState,
  ExamConfig,
  GradeRule,
  MarksheetEntry,
  SchoolAccount,
  SchoolWorkspaceData,
  SubjectConfig,
} from '../../types';
import {
  buildWhatsAppUrl,
  calculateGrade,
  generateUid,
  todayISO,
} from '../../utils/helpers';
import {
  CARD_CLASS,
  EmptyState,
  INPUT_CLASS,
  LABEL_CLASS,
  Modal,
} from '../common/UI';
import { PrintPortal, triggerPrintWithCommit } from '../common/PrintPortal';

function resolveSubjectLimits(entry: MarksheetEntry, sub: SubjectConfig) {
  const maxRaw = entry.maxMarksMap?.[sub.id];
  const passRaw = entry.passingMarksMap?.[sub.id];
  const maxMarks =
    typeof maxRaw === 'number' && Number.isFinite(maxRaw) && maxRaw > 0
      ? maxRaw
      : Number(sub.maxMarks) > 0
      ? Number(sub.maxMarks)
      : 100;
  const passingMarks =
    typeof passRaw === 'number' && Number.isFinite(passRaw) && passRaw >= 0
      ? passRaw
      : Number.isFinite(Number(sub.passingMarks)) && Number(sub.passingMarks) >= 0
      ? Number(sub.passingMarks)
      : 33;
  return { maxMarks, passingMarks };
}

function computeMarksheetStats(
  entry: MarksheetEntry,
  subjects: SubjectConfig[],
  gradeRules: GradeRule[]
) {
  const rows = subjects.map((sub) => {
    const { maxMarks, passingMarks } = resolveSubjectLimits(entry, sub);
    const obtained = Number(entry.marks[sub.id] ?? 0);
    const passed = obtained >= passingMarks;
    return { ...sub, maxMarks, passingMarks, obtained, passed };
  });
  const totalMax = rows.reduce((s, x) => s + x.maxMarks, 0);
  const totalObtained = rows.reduce((s, x) => s + x.obtained, 0);
  const percentage = totalMax > 0 ? (totalObtained / totalMax) * 100 : 0;
  const allPassed = rows.length > 0 && rows.every((r) => r.passed);
  const { grade, remark } = calculateGrade(percentage, gradeRules);
  return { rows, totalMax, totalObtained, percentage, allPassed, grade, remark };
}

export function MarksheetSheetView({
  school,
  data,
  entry,
  printMode = false,
}: {
  school: SchoolAccount;
  data: SchoolWorkspaceData;
  entry: MarksheetEntry;
  printMode?: boolean;
}) {
  const student = data.students.find((s) => s.id === entry.studentId);
  const exam = data.exams.find((e) => e.id === entry.examId);
  const cls = data.classes.find((c) => c.id === entry.classId);
  const sec = cls?.sections.find((s) => s.id === entry.sectionId);
  const subjects =
    data.subjectAssignments.find((a) => a.classId === entry.classId)?.subjects || [];
  const stats = computeMarksheetStats(entry, subjects, data.gradeRules);

  return (
    <div
      className={`${
        printMode ? 'print-sheet' : 'rounded-lg'
      } bg-white text-slate-900 border-2 border-slate-900 p-6 sm:p-8 max-w-[210mm] mx-auto`}
    >
      {/* Header */}
      <div className="flex items-center gap-4 pb-4 border-b-2 border-blue-900">
        {school.profile.logoUrl && (
          <img
            src={school.profile.logoUrl}
            alt="School Logo"
            className="w-16 h-16 sm:w-20 sm:h-20 object-contain shrink-0"
          />
        )}
        <div className="flex-1 text-center">
          <h2 className="font-display text-xl sm:text-2xl font-bold text-blue-950 uppercase tracking-tight">
            {school.profile.schoolName}
          </h2>
          <p className="text-xs sm:text-sm text-slate-700 mt-0.5">{school.profile.address}</p>
          <p className="text-[11px] text-slate-600 mt-0.5">
            {school.profile.mobile} · {school.profile.email}
          </p>
        </div>
        <div className="w-16 sm:w-20 hidden sm:block shrink-0" />
      </div>

      {/* Exam Banner */}
      <div className="mt-4 py-2 px-4 bg-blue-950 text-white text-center">
        <p className="text-xs sm:text-sm font-semibold uppercase tracking-wider">
          Statement of Marks — {exam?.name || 'Examination'} ({exam?.academicYear || school.profile.sessionLabel})
        </p>
      </div>

      {/* Student Metadata */}
      <div className="mt-4 grid grid-cols-2 gap-x-6 gap-y-2 text-xs sm:text-sm border border-slate-800 p-3.5">
        <p><strong>Student Name:</strong> {student?.name || '—'}</p>
        <p><strong>Roll Number:</strong> <span className="font-mono">{student?.rollNumber || '—'}</span></p>
        <p><strong>Class:</strong> {cls?.name || '—'}</p>
        <p><strong>Section:</strong> {sec?.name || '—'}</p>
        <p><strong>Father&apos;s Name:</strong> {student?.fatherName || '—'}</p>
        <p><strong>Mother&apos;s Name:</strong> {student?.motherName || '—'}</p>
      </div>

      {/* Subject Table */}
      <table className="mt-4 w-full border-collapse border border-slate-800 text-xs sm:text-sm">
        <thead>
          <tr className="bg-slate-100">
            <th className="border border-slate-800 py-2 px-3 text-left">Subject</th>
            <th className="border border-slate-800 py-2 px-3 text-center">Max Marks</th>
            <th className="border border-slate-800 py-2 px-3 text-center">Pass Marks</th>
            <th className="border border-slate-800 py-2 px-3 text-center">Obtained Marks</th>
            <th className="border border-slate-800 py-2 px-3 text-center">Status</th>
          </tr>
        </thead>
        <tbody>
          {stats.rows.map((r) => (
            <tr key={r.id}>
              <td className="border border-slate-800 py-2 px-3 font-medium">{r.name}</td>
              <td className="border border-slate-800 py-2 px-3 text-center font-mono tabular-nums">{r.maxMarks}</td>
              <td className="border border-slate-800 py-2 px-3 text-center font-mono tabular-nums">{r.passingMarks}</td>
              <td className="border border-slate-800 py-2 px-3 text-center font-mono font-semibold tabular-nums">{r.obtained}</td>
              <td className={`border border-slate-800 py-2 px-3 text-center font-semibold ${r.passed ? 'text-emerald-800' : 'text-rose-700'}`}>
                {r.passed ? 'Pass' : 'Fail'}
              </td>
            </tr>
          ))}
          <tr className="bg-slate-100 font-bold">
            <td className="border border-slate-800 py-2 px-3">Grand Total</td>
            <td className="border border-slate-800 py-2 px-3 text-center font-mono tabular-nums">{stats.totalMax}</td>
            <td className="border border-slate-800 py-2 px-3 text-center">—</td>
            <td className="border border-slate-800 py-2 px-3 text-center font-mono tabular-nums">{stats.totalObtained}</td>
            <td className="border border-slate-800 py-2 px-3 text-center">{stats.allPassed ? 'PASS' : 'FAIL'}</td>
          </tr>
        </tbody>
      </table>

      {/* Summary Bar */}
      <div className="mt-4 grid grid-cols-2 sm:grid-cols-4 border border-slate-800 text-xs sm:text-sm">
        <div className="p-2.5 border-r border-b sm:border-b-0 border-slate-800">
          <span className="block text-[11px] text-slate-600">Total Marks</span>
          <strong className="font-mono tabular-nums">{stats.totalObtained} / {stats.totalMax}</strong>
        </div>
        <div className="p-2.5 sm:border-r border-b sm:border-b-0 border-slate-800">
          <span className="block text-[11px] text-slate-600">Percentage</span>
          <strong className="font-mono tabular-nums">{stats.percentage.toFixed(2)}%</strong>
        </div>
        <div className="p-2.5 border-r border-slate-800">
          <span className="block text-[11px] text-slate-600">Grade</span>
          <strong className="font-mono">{stats.grade} ({stats.remark})</strong>
        </div>
        <div className="p-2.5">
          <span className="block text-[11px] text-slate-600">Final Result</span>
          <strong className={stats.allPassed ? 'text-emerald-800' : 'text-rose-700'}>
            {stats.allPassed ? 'PASS' : 'FAIL'}
          </strong>
        </div>
      </div>

      {/* Signatures */}
      <div className="mt-12 flex items-end justify-between text-xs pt-4">
        <div className="text-center">
          <div className="w-36 border-t border-slate-800 pt-1 font-medium">Class Teacher</div>
        </div>
        <div className="text-center">
          <p className="text-[11px] text-slate-600 mb-6">Date: {todayISO()}</p>
          <div className="w-32 border-t border-slate-800 pt-1 font-medium">Parent Signature</div>
        </div>
        <div className="text-center">
          {school.profile.principalSignatureUrl && (
            <img
              src={school.profile.principalSignatureUrl}
              alt="Principal Signature"
              className="h-12 mx-auto object-contain"
            />
          )}
          <div className="w-44 border-t border-slate-800 pt-1 font-semibold">
            {school.profile.principalName} (Principal)
          </div>
        </div>
      </div>
    </div>
  );
}

function sortEntriesByExamOrder(entries: MarksheetEntry[], exams: ExamConfig[]) {
  const order = new Map(exams.map((ex, idx) => [ex.id, idx]));
  return [...entries].sort((a, b) => {
    const ia = order.has(a.examId) ? (order.get(a.examId) as number) : 9999;
    const ib = order.has(b.examId) ? (order.get(b.examId) as number) : 9999;
    if (ia !== ib) return ia - ib;
    return (a.updatedAt || '').localeCompare(b.updatedAt || '');
  });
}

export function computeCombinedMarksheetStats(
  entries: MarksheetEntry[],
  exams: ExamConfig[],
  subjects: SubjectConfig[],
  gradeRules: GradeRule[]
) {
  const ordered = sortEntriesByExamOrder(entries, exams);
  const examColumns = ordered.map((entry) => {
    const exam = exams.find((e) => e.id === entry.examId);
    const stats = computeMarksheetStats(entry, subjects, gradeRules);
    return {
      entry,
      examId: entry.examId,
      examName: exam?.name || 'Exam',
      academicYear: exam?.academicYear || '',
      totalMax: stats.totalMax,
      totalObtained: stats.totalObtained,
      percentage: stats.percentage,
      allPassed: stats.allPassed,
    };
  });

  const rows = subjects.map((sub) => {
    const cells = examColumns.map((col) => {
      const hasMark = Object.prototype.hasOwnProperty.call(col.entry.marks, sub.id);
      const { maxMarks, passingMarks } = resolveSubjectLimits(col.entry, sub);
      const obtained = hasMark ? Number(col.entry.marks[sub.id] ?? 0) : 0;
      const passed = !hasMark || obtained >= passingMarks;
      return {
        examId: col.examId,
        hasMark,
        maxMarks,
        passingMarks,
        obtained,
        passed,
      };
    });
    const totalMax = cells.reduce((s, c) => (c.hasMark ? s + c.maxMarks : s), 0);
    const totalObtained = cells.reduce((s, c) => (c.hasMark ? s + c.obtained : s), 0);
    const allPassed = cells.some((c) => c.hasMark) && cells.every((c) => c.passed);
    return { id: sub.id, name: sub.name, cells, totalMax, totalObtained, passed: allPassed };
  });

  const grandMax = rows.reduce((s, r) => s + r.totalMax, 0);
  const grandObtained = rows.reduce((s, r) => s + r.totalObtained, 0);
  const percentage = grandMax > 0 ? (grandObtained / grandMax) * 100 : 0;
  const allPassed = rows.length > 0 && rows.every((r) => r.passed);
  const { grade, remark } = calculateGrade(percentage, gradeRules);

  return {
    examColumns,
    rows,
    grandMax,
    grandObtained,
    percentage,
    allPassed,
    grade,
    remark,
  };
}

export function CombinedMarksheetSheetView({
  school,
  data,
  studentId,
  entries,
  printMode = false,
}: {
  school: SchoolAccount;
  data: SchoolWorkspaceData;
  studentId: string;
  entries: MarksheetEntry[];
  printMode?: boolean;
}) {
  const student = data.students.find((s) => s.id === studentId);
  const primary = entries[0];
  const cls = data.classes.find((c) => c.id === (student?.classId || primary?.classId));
  const sec = cls?.sections.find((s) => s.id === (student?.sectionId || primary?.sectionId));
  const subjects =
    data.subjectAssignments.find((a) => a.classId === (student?.classId || primary?.classId))
      ?.subjects || [];
  const stats = computeCombinedMarksheetStats(entries, data.exams, subjects, data.gradeRules);

  return (
    <div
      className={`${
        printMode ? 'print-sheet' : 'rounded-lg'
      } bg-white text-slate-900 border-2 border-slate-900 p-6 sm:p-8 max-w-[210mm] mx-auto`}
    >
      {/* Header */}
      <div className="flex items-center gap-4 pb-4 border-b-2 border-blue-900">
        {school.profile.logoUrl && (
          <img
            src={school.profile.logoUrl}
            alt="School Logo"
            className="w-16 h-16 sm:w-20 sm:h-20 object-contain shrink-0"
          />
        )}
        <div className="flex-1 text-center">
          <h2 className="font-display text-xl sm:text-2xl font-bold text-blue-950 uppercase tracking-tight">
            {school.profile.schoolName}
          </h2>
          <p className="text-xs sm:text-sm text-slate-700 mt-0.5">{school.profile.address}</p>
          <p className="text-[11px] text-slate-600 mt-0.5">
            {school.profile.mobile} · {school.profile.email}
          </p>
        </div>
        <div className="w-16 sm:w-20 hidden sm:block shrink-0" />
      </div>

      {/* Combined Exam Banner */}
      <div className="mt-4 py-2 px-4 bg-blue-950 text-white text-center">
        <p className="text-xs sm:text-sm font-semibold uppercase tracking-wider">
          Combined Statement of Marks — All Examinations ({school.profile.sessionLabel})
        </p>
        <p className="text-[11px] text-blue-100 mt-0.5">
          {stats.examColumns.map((c) => c.examName).join(' + ')}
        </p>
      </div>

      {/* Student Metadata */}
      <div className="mt-4 grid grid-cols-2 gap-x-6 gap-y-2 text-xs sm:text-sm border border-slate-800 p-3.5">
        <p><strong>Student Name:</strong> {student?.name || '—'}</p>
        <p><strong>Roll Number:</strong> <span className="font-mono">{student?.rollNumber || '—'}</span></p>
        <p><strong>Class:</strong> {cls?.name || '—'}</p>
        <p><strong>Section:</strong> {sec?.name || '—'}</p>
        <p><strong>Father&apos;s Name:</strong> {student?.fatherName || '—'}</p>
        <p><strong>Mother&apos;s Name:</strong> {student?.motherName || '—'}</p>
      </div>

      {/* Joined Subject Table */}
      <div className="mt-4 overflow-x-auto">
        <table className="w-full border-collapse border border-slate-800 text-xs">
          <thead>
            <tr className="bg-slate-100">
              <th rowSpan={2} className="border border-slate-800 py-2 px-2.5 text-left">
                Subject
              </th>
              {stats.examColumns.map((col) => (
                <th
                  key={col.examId}
                  colSpan={2}
                  className="border border-slate-800 py-1.5 px-2 text-center font-semibold"
                >
                  {col.examName}
                </th>
              ))}
              <th colSpan={2} className="border border-slate-800 py-1.5 px-2 text-center font-semibold">
                Total
              </th>
              <th rowSpan={2} className="border border-slate-800 py-2 px-2.5 text-center">
                Status
              </th>
            </tr>
            <tr className="bg-slate-50 text-[10px] text-slate-700">
              {stats.examColumns.map((col) => (
                <React.Fragment key={col.examId}>
                  <th className="border border-slate-800 py-1 px-1.5 text-center font-semibold">
                    Max
                  </th>
                  <th className="border border-slate-800 py-1 px-1.5 text-center font-semibold">
                    Obt
                  </th>
                </React.Fragment>
              ))}
              <th className="border border-slate-800 py-1 px-1.5 text-center font-semibold">
                Max
              </th>
              <th className="border border-slate-800 py-1 px-1.5 text-center font-semibold">
                Obt
              </th>
            </tr>
          </thead>
          <tbody>
            {stats.rows.map((r) => (
              <tr key={r.id}>
                <td className="border border-slate-800 py-2 px-2.5 font-medium">{r.name}</td>
                {r.cells.map((cell) => (
                  <React.Fragment key={cell.examId}>
                    <td className="border border-slate-800 py-2 px-1.5 text-center font-mono tabular-nums text-slate-700">
                      {cell.hasMark ? cell.maxMarks : '—'}
                    </td>
                    <td
                      className={`border border-slate-800 py-2 px-1.5 text-center font-mono font-semibold tabular-nums ${
                        cell.hasMark && !cell.passed ? 'text-rose-700' : ''
                      }`}
                    >
                      {cell.hasMark ? cell.obtained : '—'}
                    </td>
                  </React.Fragment>
                ))}
                <td className="border border-slate-800 py-2 px-1.5 text-center font-mono font-semibold tabular-nums text-slate-700">
                  {r.totalMax}
                </td>
                <td className="border border-slate-800 py-2 px-1.5 text-center font-mono font-semibold tabular-nums">
                  {r.totalObtained}
                </td>
                <td
                  className={`border border-slate-800 py-2 px-2.5 text-center font-semibold ${
                    r.passed ? 'text-emerald-800' : 'text-rose-700'
                  }`}
                >
                  {r.passed ? 'Pass' : 'Fail'}
                </td>
              </tr>
            ))}
            <tr className="bg-slate-100 font-bold">
              <td className="border border-slate-800 py-2 px-2.5">Grand Total</td>
              {stats.examColumns.map((col) => (
                <React.Fragment key={col.examId}>
                  <td className="border border-slate-800 py-2 px-1.5 text-center font-mono tabular-nums">
                    {col.totalMax}
                  </td>
                  <td className="border border-slate-800 py-2 px-1.5 text-center font-mono tabular-nums">
                    {col.totalObtained}
                  </td>
                </React.Fragment>
              ))}
              <td className="border border-slate-800 py-2 px-1.5 text-center font-mono tabular-nums">
                {stats.grandMax}
              </td>
              <td className="border border-slate-800 py-2 px-1.5 text-center font-mono tabular-nums">
                {stats.grandObtained}
              </td>
              <td className="border border-slate-800 py-2 px-2.5 text-center">
                {stats.allPassed ? 'PASS' : 'FAIL'}
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      {/* Summary Bar */}
      <div className="mt-4 grid grid-cols-2 sm:grid-cols-4 border border-slate-800 text-xs sm:text-sm">
        <div className="p-2.5 border-r border-b sm:border-b-0 border-slate-800">
          <span className="block text-[11px] text-slate-600">Grand Total</span>
          <strong className="font-mono tabular-nums">
            {stats.grandObtained} / {stats.grandMax}
          </strong>
        </div>
        <div className="p-2.5 sm:border-r border-b sm:border-b-0 border-slate-800">
          <span className="block text-[11px] text-slate-600">Overall Percentage</span>
          <strong className="font-mono tabular-nums">{stats.percentage.toFixed(2)}%</strong>
        </div>
        <div className="p-2.5 border-r border-slate-800">
          <span className="block text-[11px] text-slate-600">Overall Grade</span>
          <strong className="font-mono">
            {stats.grade} ({stats.remark})
          </strong>
        </div>
        <div className="p-2.5">
          <span className="block text-[11px] text-slate-600">Final Result</span>
          <strong className={stats.allPassed ? 'text-emerald-800' : 'text-rose-700'}>
            {stats.allPassed ? 'PASS' : 'FAIL'}
          </strong>
        </div>
      </div>

      {/* Signatures */}
      <div className="mt-12 flex items-end justify-between text-xs pt-4">
        <div className="text-center">
          <div className="w-36 border-t border-slate-800 pt-1 font-medium">Class Teacher</div>
        </div>
        <div className="text-center">
          <p className="text-[11px] text-slate-600 mb-6">Date: {todayISO()}</p>
          <div className="w-32 border-t border-slate-800 pt-1 font-medium">Parent Signature</div>
        </div>
        <div className="text-center">
          {school.profile.principalSignatureUrl && (
            <img
              src={school.profile.principalSignatureUrl}
              alt="Principal Signature"
              className="h-12 mx-auto object-contain"
            />
          )}
          <div className="w-44 border-t border-slate-800 pt-1 font-semibold">
            {school.profile.principalName} (Principal)
          </div>
        </div>
      </div>
    </div>
  );
}

export function MarksheetCustomize({
  school,
  data,
  onUpdateData,
  onToast,
  onConfirm,
}: {
  school: SchoolAccount;
  data: SchoolWorkspaceData;
  onUpdateData: (updater: (prev: SchoolWorkspaceData) => SchoolWorkspaceData) => void;
  onToast: (msg: string, type?: 'success' | 'error' | 'info' | 'warning') => void;
  onConfirm: (cfg: ConfirmState) => void;
}) {
  const [examName, setExamName] = useState('');
  const [examYear, setExamYear] = useState('2026–27');
  const [editingExam, setEditingExam] = useState<ExamConfig | null>(null);

  const [selectedClassId, setSelectedClassId] = useState(data.classes[0]?.id || '');
  const [subName, setSubName] = useState('');

  const [gradeLabel, setGradeLabel] = useState('');
  const [gradeMin, setGradeMin] = useState('');
  const [gradeMax, setGradeMax] = useState('');
  const [gradeRemark, setGradeRemark] = useState('');

  const assignedSubjects =
    data.subjectAssignments.find((a) => a.classId === selectedClassId)?.subjects || [];

  const handleSaveExam = (e: React.FormEvent) => {
    e.preventDefault();
    if (!examName.trim()) return;
    if (editingExam) {
      onUpdateData((prev) => ({
        ...prev,
        exams: prev.exams.map((ex) =>
          ex.id === editingExam.id
            ? { ...ex, name: examName.trim(), academicYear: examYear.trim() }
            : ex
        ),
      }));
      setEditingExam(null);
      onToast('Exam updated.', 'success');
    } else {
      onUpdateData((prev) => ({
        ...prev,
        exams: [
          ...prev.exams,
          { id: generateUid('ex'), name: examName.trim(), academicYear: examYear.trim(), dateLabel: examYear.trim() },
        ],
      }));
      onToast('New examination created.', 'success');
    }
    setExamName('');
  };

  const handleAddSubject = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedClassId || !subName.trim()) return;
    const newSub: SubjectConfig = {
      id: generateUid('sub'),
      name: subName.trim(),
      maxMarks: 100,
      passingMarks: 33,
    };
    onUpdateData((prev) => {
      const exists = prev.subjectAssignments.some((a) => a.classId === selectedClassId);
      return {
        ...prev,
        subjectAssignments: exists
          ? prev.subjectAssignments.map((a) =>
              a.classId === selectedClassId ? { ...a, subjects: [...a.subjects, newSub] } : a
            )
          : [...prev.subjectAssignments, { classId: selectedClassId, subjects: [newSub] }],
      };
    });
    setSubName('');
    onToast(`Added ${newSub.name} to selected class.`, 'success');
  };

  const handleUpdateSubjectField = (subId: string, field: keyof SubjectConfig, value: string | number) => {
    onUpdateData((prev) => ({
      ...prev,
      subjectAssignments: prev.subjectAssignments.map((a) =>
        a.classId === selectedClassId
          ? {
              ...a,
              subjects: a.subjects.map((s) =>
                s.id === subId ? { ...s, [field]: value } : s
              ),
            }
          : a
      ),
    }));
  };

  const handleDeleteSubject = (subId: string) => {
    onUpdateData((prev) => ({
      ...prev,
      subjectAssignments: prev.subjectAssignments.map((a) =>
        a.classId === selectedClassId
          ? { ...a, subjects: a.subjects.filter((s) => s.id !== subId) }
          : a
      ),
    }));
    onToast('Subject deleted.', 'info');
  };

  const handleAddGrade = (e: React.FormEvent) => {
    e.preventDefault();
    if (!gradeLabel.trim()) return;
    onUpdateData((prev) => ({
      ...prev,
      gradeRules: [
        ...prev.gradeRules,
        {
          id: generateUid('gr'),
          grade: gradeLabel.trim().toUpperCase(),
          minPercent: Number(gradeMin) || 0,
          maxPercent: Number(gradeMax) || 100,
          remark: gradeRemark.trim() || 'Pass',
        },
      ],
    }));
    setGradeLabel('');
    setGradeMin('');
    setGradeMax('');
    setGradeRemark('');
    onToast('Grade rule added.', 'success');
  };

  // Sample entry for live template preview
  const previewEntry: MarksheetEntry = data.marksheets[0] || {
    id: 'preview',
    studentId: data.students[0]?.id || '',
    examId: data.exams[0]?.id || '',
    classId: selectedClassId,
    sectionId: data.classes.find((c) => c.id === selectedClassId)?.sections[0]?.id || '',
    marks: Object.fromEntries(assignedSubjects.map((s, idx) => [s.id, Math.max(40, s.maxMarks - (idx * 6 + 8))])),
    updatedAt: todayISO(),
  };

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Exams CRUD */}
        <div className={`${CARD_CLASS} p-5 space-y-4`}>
          <h3 className="font-display font-semibold text-base text-slate-900 dark:text-white">
            Exams Management
          </h3>
          <form onSubmit={handleSaveExam} className="grid grid-cols-1 sm:grid-cols-12 gap-2">
            <input
              className={`${INPUT_CLASS} sm:col-span-6`}
              value={examName}
              onChange={(e) => setExamName(e.target.value)}
              placeholder="Exam name (e.g., Final Term)"
              required
            />
            <input
              className={`${INPUT_CLASS} sm:col-span-3 font-mono`}
              value={examYear}
              onChange={(e) => setExamYear(e.target.value)}
              placeholder="2026–27"
            />
            <button
              type="submit"
              className="sm:col-span-3 py-2.5 px-3 rounded-lg bg-blue-700 hover:bg-blue-800 text-white text-xs font-semibold cursor-pointer"
            >
              {editingExam ? 'Update' : 'Add Exam'}
            </button>
          </form>

          <div className="divide-y divide-slate-200 dark:divide-slate-800 border border-slate-200 dark:border-slate-800 rounded-xl">
            {data.exams.length === 0 ? (
              <div className="p-5 text-center text-xs text-slate-500">
                No exams added yet. Add your first exam above.
              </div>
            ) : (
              data.exams.map((ex) => (
                <div key={ex.id} className="px-3.5 py-2.5 flex items-center justify-between gap-2 text-sm">
                  <div>
                    <p className="font-medium">{ex.name}</p>
                    <p className="text-xs text-slate-500 font-mono">{ex.academicYear}</p>
                  </div>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => {
                        setEditingExam(ex);
                        setExamName(ex.name);
                        setExamYear(ex.academicYear);
                      }}
                      className="p-1.5 rounded hover:bg-slate-100 dark:hover:bg-slate-800 text-blue-700 dark:text-blue-400 cursor-pointer"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        onConfirm({
                          title: `Delete ${ex.name}?`,
                          description: 'Exam will be removed from future marksheet selections.',
                          confirmLabel: 'Delete Exam',
                          danger: true,
                          onConfirm: () => {
                            onUpdateData((prev) => ({
                              ...prev,
                              exams: prev.exams.filter((e) => e.id !== ex.id),
                            }));
                            onToast('Exam deleted.', 'info');
                          },
                        })
                      }
                      className="p-1.5 rounded hover:bg-rose-50 dark:hover:bg-rose-950/50 text-rose-600 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Grade System CRUD */}
        <div className={`${CARD_CLASS} p-5 space-y-4`}>
          <h3 className="font-display font-semibold text-base text-slate-900 dark:text-white">
            Grade System Configuration
          </h3>
          <form onSubmit={handleAddGrade} className="grid grid-cols-2 sm:grid-cols-12 gap-2">
            <input className={`${INPUT_CLASS} sm:col-span-2 font-mono`} placeholder="Grade" value={gradeLabel} onChange={(e) => setGradeLabel(e.target.value)} required />
            <input type="number" className={`${INPUT_CLASS} sm:col-span-2 font-mono`} placeholder="Min%" value={gradeMin} onChange={(e) => setGradeMin(e.target.value)} required />
            <input type="number" className={`${INPUT_CLASS} sm:col-span-2 font-mono`} placeholder="Max%" value={gradeMax} onChange={(e) => setGradeMax(e.target.value)} required />
            <input className={`${INPUT_CLASS} sm:col-span-4`} placeholder="Remark" value={gradeRemark} onChange={(e) => setGradeRemark(e.target.value)} />
            <button type="submit" className="sm:col-span-2 py-2.5 rounded-lg bg-violet-700 text-white text-xs font-semibold cursor-pointer">
              Add
            </button>
          </form>

          <div className="max-h-56 overflow-y-auto divide-y divide-slate-200 dark:divide-slate-800 border border-slate-200 dark:border-slate-800 rounded-xl text-xs">
            {data.gradeRules.map((g) => (
              <div key={g.id} className="px-3.5 py-2 flex items-center justify-between gap-2">
                <div className="flex items-center gap-3">
                  <strong className="font-mono text-sm w-8">{g.grade}</strong>
                  <span className="font-mono text-slate-500 tabular-nums">{g.minPercent}%–{g.maxPercent}%</span>
                  <span>{g.remark}</span>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    onUpdateData((prev) => ({
                      ...prev,
                      gradeRules: prev.gradeRules.filter((x) => x.id !== g.id),
                    }))
                  }
                  className="text-rose-600 p-1 hover:bg-rose-50 dark:hover:bg-rose-950/50 rounded cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Class-wise Subject Configuration */}
      <div className={`${CARD_CLASS} p-5 space-y-4`}>
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h3 className="font-display font-semibold text-base text-slate-900 dark:text-white">
              Class-wise Subject Assignment
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Subjects in selected class: <strong className="font-mono">{assignedSubjects.length}</strong> · Max &amp; Pass marks are entered during Exam Marks entry.
            </p>
          </div>
          <select
            className={`${INPUT_CLASS} max-w-xs`}
            value={selectedClassId}
            onChange={(e) => setSelectedClassId(e.target.value)}
          >
            {data.classes.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </div>

        <form onSubmit={handleAddSubject} className="grid grid-cols-1 sm:grid-cols-12 gap-2.5 items-end">
          <div className="sm:col-span-9">
            <label className={LABEL_CLASS}>Subject Name</label>
            <input className={INPUT_CLASS} value={subName} onChange={(e) => setSubName(e.target.value)} placeholder="e.g., Mathematics" required />
          </div>
          <div className="sm:col-span-3">
            <button type="submit" className="w-full inline-flex items-center justify-center gap-1.5 py-2.5 rounded-lg bg-blue-700 hover:bg-blue-800 text-white text-sm font-semibold cursor-pointer">
              <Plus className="w-4 h-4" />
              Add Subject
            </button>
          </div>
        </form>

        <div className="overflow-x-auto border border-slate-200 dark:border-slate-800 rounded-xl">
          <table className="w-full text-sm text-left">
            <thead className="bg-slate-50 dark:bg-slate-950/60 border-b border-slate-200 dark:border-slate-800 text-xs text-slate-500">
              <tr>
                <th className="py-2.5 px-4">Subject Name (editable)</th>
                <th className="py-2.5 px-4 w-24 text-right">Remove</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
              {assignedSubjects.map((sub) => (
                <tr key={sub.id}>
                  <td className="py-2 px-4">
                    <input
                      className={`${INPUT_CLASS} py-1.5`}
                      value={sub.name}
                      onChange={(e) => handleUpdateSubjectField(sub.id, 'name', e.target.value)}
                    />
                  </td>
                  <td className="py-2 px-4 text-right">
                    <button
                      type="button"
                      onClick={() => handleDeleteSubject(sub.id)}
                      className="p-1.5 rounded text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/60 cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </td>
                </tr>
              ))}
              {assignedSubjects.length === 0 && (
                <tr>
                  <td colSpan={2} className="py-6 text-center text-slate-500 text-xs">
                    No subjects configured for this class yet.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Live Marksheet Template Preview */}
      <div className={`${CARD_CLASS} p-5 space-y-4`}>
        <h3 className="font-display font-semibold text-base text-slate-900 dark:text-white">
          Marksheet Template Preview
        </h3>
        <div className="overflow-x-auto bg-slate-100 dark:bg-slate-950 p-4 rounded-xl">
          <MarksheetSheetView school={school} data={data} entry={previewEntry} />
        </div>
      </div>
    </div>
  );
}

export function AddMarks({
  data,
  editingEntry,
  onClearEditing,
  onSaveMarksheet,
  onToast,
}: {
  data: SchoolWorkspaceData;
  editingEntry: MarksheetEntry | null;
  onClearEditing: () => void;
  onSaveMarksheet: (entry: MarksheetEntry) => void;
  onToast: (msg: string, type?: 'success' | 'error' | 'info' | 'warning') => void;
}) {
  const [search, setSearch] = useState('');
  const [classId, setClassId] = useState(editingEntry?.classId || data.classes[0]?.id || '');
  const [sectionId, setSectionId] = useState(editingEntry?.sectionId || '');
  const [studentId, setStudentId] = useState(editingEntry?.studentId || data.students[0]?.id || '');
  const [examId, setExamId] = useState(editingEntry?.examId || data.exams[0]?.id || '');
  const [marks, setMarks] = useState<Record<string, string>>({});
  const [maxMarksInputs, setMaxMarksInputs] = useState<Record<string, string>>({});
  const [passMarksInputs, setPassMarksInputs] = useState<Record<string, string>>({});

  useEffect(() => {
    if (!editingEntry && !classId && data.classes.length > 0) {
      setClassId(data.classes[0].id);
    }
  }, [editingEntry, classId, data.classes]);

  useEffect(() => {
    if (!editingEntry && !examId && data.exams.length > 0) {
      setExamId(data.exams[0].id);
    }
  }, [editingEntry, examId, data.exams]);

  const cls = data.classes.find((c) => c.id === classId);
  const subjects = useMemo(
    () => data.subjectAssignments.find((a) => a.classId === classId)?.subjects || [],
    [data.subjectAssignments, classId]
  );

  // Sync Max/Pass defaults when editing an entry or switching class/exam
  useEffect(() => {
    if (editingEntry) {
      setClassId(editingEntry.classId);
      setSectionId(editingEntry.sectionId);
      setStudentId(editingEntry.studentId);
      setExamId(editingEntry.examId);
      setMarks(
        Object.fromEntries(
          Object.entries(editingEntry.marks).map(([k, v]) => [k, String(v)])
        )
      );
      const editSubs =
        data.subjectAssignments.find((a) => a.classId === editingEntry.classId)?.subjects || [];
      const nextMax: Record<string, string> = {};
      const nextPass: Record<string, string> = {};
      editSubs.forEach((sub) => {
        const limits = resolveSubjectLimits(editingEntry, sub);
        nextMax[sub.id] = String(limits.maxMarks);
        nextPass[sub.id] = String(limits.passingMarks);
      });
      setMaxMarksInputs(nextMax);
      setPassMarksInputs(nextPass);
      return;
    }

    const templateEntry = [...data.marksheets]
      .reverse()
      .find((m) => m.classId === classId && m.examId === examId);
    const nextMax: Record<string, string> = {};
    const nextPass: Record<string, string> = {};
    subjects.forEach((sub) => {
      if (templateEntry) {
        const limits = resolveSubjectLimits(templateEntry, sub);
        nextMax[sub.id] = String(limits.maxMarks);
        nextPass[sub.id] = String(limits.passingMarks);
      } else {
        nextMax[sub.id] = '100';
        nextPass[sub.id] = '33';
      }
    });
    setMaxMarksInputs(nextMax);
    setPassMarksInputs(nextPass);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [editingEntry, classId, examId]);

  const filteredStudents = useMemo(() => {
    const q = search.trim().toLowerCase();
    return data.students.filter((s) => {
      if (classId && s.classId !== classId) return false;
      if (sectionId && s.sectionId !== sectionId) return false;
      if (!q) return true;
      return s.name.toLowerCase().includes(q) || s.rollNumber.toLowerCase().includes(q);
    });
  }, [data.students, classId, sectionId, search]);

  const liveMarksNumeric = useMemo(() => {
    const obj: Record<string, number> = {};
    subjects.forEach((s) => {
      obj[s.id] = Number(marks[s.id] || 0);
    });
    return obj;
  }, [marks, subjects]);

  const liveMaxMarksNumeric = useMemo(() => {
    const obj: Record<string, number> = {};
    subjects.forEach((s) => {
      const raw = maxMarksInputs[s.id];
      const val = raw === undefined || raw === '' ? 100 : Number(raw);
      obj[s.id] = Number.isFinite(val) && val > 0 ? val : 100;
    });
    return obj;
  }, [maxMarksInputs, subjects]);

  const livePassMarksNumeric = useMemo(() => {
    const obj: Record<string, number> = {};
    subjects.forEach((s) => {
      const raw = passMarksInputs[s.id];
      const val = raw === undefined || raw === '' ? 33 : Number(raw);
      obj[s.id] = Number.isFinite(val) && val >= 0 ? val : 33;
    });
    return obj;
  }, [passMarksInputs, subjects]);

  const liveStats = computeMarksheetStats(
    {
      id: 'tmp',
      studentId,
      examId,
      classId,
      sectionId,
      marks: liveMarksNumeric,
      maxMarksMap: liveMaxMarksNumeric,
      passingMarksMap: livePassMarksNumeric,
      updatedAt: todayISO(),
    },
    subjects,
    data.gradeRules
  );

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    const stu = data.students.find((s) => s.id === studentId);
    if (!stu) {
      onToast('Select a valid student.', 'error');
      return;
    }
    if (!examId) {
      onToast('Please add and select an examination first.', 'warning');
      return;
    }
    if (subjects.length === 0) {
      onToast('No subjects assigned for this class. Add subjects in Marksheet Customize first.', 'warning');
      return;
    }

    for (const sub of subjects) {
      const maxVal = Number(maxMarksInputs[sub.id] ?? 100);
      if (!Number.isFinite(maxVal) || maxVal < 1) {
        onToast(`${sub.name} Max Marks must be at least 1.`, 'error');
        return;
      }
      const passVal = Number(passMarksInputs[sub.id] ?? 33);
      if (!Number.isFinite(passVal) || passVal < 0 || passVal > maxVal) {
        onToast(`${sub.name} Pass Marks must be between 0 and ${maxVal}.`, 'error');
        return;
      }
      const val = Number(marks[sub.id]);
      if (!Number.isFinite(val) || val < 0 || val > maxVal) {
        onToast(`${sub.name} marks must be between 0 and ${maxVal}.`, 'error');
        return;
      }
    }

    onSaveMarksheet({
      id: editingEntry ? editingEntry.id : generateUid('mk'),
      studentId: stu.id,
      examId,
      classId: stu.classId,
      sectionId: stu.sectionId,
      marks: liveMarksNumeric,
      maxMarksMap: liveMaxMarksNumeric,
      passingMarksMap: livePassMarksNumeric,
      updatedAt: todayISO(),
    });
    setMarks({});
    onClearEditing();
  };

  return (
    <div className={`${CARD_CLASS} p-6 space-y-6`}>
      <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-200 dark:border-slate-800">
        <div>
          <h2 className="font-display font-bold text-xl text-slate-900 dark:text-white">
            {editingEntry ? 'Edit Student Marks' : 'Add Student Marks'}
          </h2>
          <p className="text-xs text-slate-500 mt-1">
            Enter Max Marks, Pass Marks, and Obtained Marks directly for the selected exam.
          </p>
        </div>
        {editingEntry && (
          <button
            type="button"
            onClick={onClearEditing}
            className="px-3.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-medium cursor-pointer"
          >
            Cancel Edit
          </button>
        )}
      </div>

      {data.exams.length === 0 && (
        <div className="rounded-xl border border-amber-200 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/40 px-4 py-3 text-xs font-medium text-amber-800 dark:text-amber-200">
          No exams added yet. Please add an exam first in Marksheet Customize before saving marks.
        </div>
      )}

      <form onSubmit={handleSave} className="space-y-6">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div>
            <label className={LABEL_CLASS}>Class *</label>
            <select
              className={INPUT_CLASS}
              value={classId}
              onChange={(e) => {
                setClassId(e.target.value);
                setSectionId('');
                setMarks({});
                const firstStu = data.students.find((s) => s.classId === e.target.value);
                setStudentId(firstStu?.id || '');
              }}
            >
              {data.classes.map((c) => (
                <option key={c.id} value={c.id}>{c.name}</option>
              ))}
            </select>
          </div>
          <div>
            <label className={LABEL_CLASS}>Section</label>
            <select className={INPUT_CLASS} value={sectionId} onChange={(e) => setSectionId(e.target.value)}>
              <option value="">All Sections</option>
              {(cls?.sections || []).map((s) => (
                <option key={s.id} value={s.id}>Section {s.name}</option>
              ))}
            </select>
          </div>
          <div>
            <label className={LABEL_CLASS}>Search Student</label>
            <input
              className={INPUT_CLASS}
              placeholder="Roll number or name..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <div>
            <label className={LABEL_CLASS}>Examination *</label>
            <select
              className={INPUT_CLASS}
              value={examId}
              onChange={(e) => setExamId(e.target.value)}
              required
              disabled={data.exams.length === 0}
            >
              {data.exams.length === 0 ? (
                <option value="">No exams added</option>
              ) : (
                data.exams.map((ex) => (
                  <option key={ex.id} value={ex.id}>{ex.name}</option>
                ))
              )}
            </select>
          </div>
          <div className="sm:col-span-2 lg:col-span-4">
            <label className={LABEL_CLASS}>Select Student *</label>
            <select className={INPUT_CLASS} value={studentId} onChange={(e) => setStudentId(e.target.value)} required>
              <option value="">Select a student...</option>
              {filteredStudents.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.rollNumber} — {s.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Subject Marks Inputs */}
        {subjects.length === 0 ? (
          <EmptyState
            title="No subjects assigned"
            description="Go to Marksheet Customize to add subjects for this class before entering marks."
          />
        ) : (
          <div className="overflow-x-auto border border-slate-200 dark:border-slate-800 rounded-xl">
            <table className="w-full text-sm text-left">
              <thead className="bg-slate-50 dark:bg-slate-950/60 border-b border-slate-200 dark:border-slate-800 text-xs text-slate-500">
                <tr>
                  <th className="py-3 px-4">Subject</th>
                  <th className="py-3 px-4 w-36 text-center">Max Marks *</th>
                  <th className="py-3 px-4 w-36 text-center">Pass Marks *</th>
                  <th className="py-3 px-4 w-44 text-center">Obtained Marks *</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                {subjects.map((sub) => {
                  const maxVal = liveMaxMarksNumeric[sub.id] ?? 100;
                  return (
                    <tr key={sub.id}>
                      <td className="py-2.5 px-4 font-medium">{sub.name}</td>
                      <td className="py-2.5 px-4">
                        <input
                          type="number"
                          min={1}
                          className={`${INPUT_CLASS} py-1.5 font-mono text-center`}
                          value={maxMarksInputs[sub.id] ?? '100'}
                          onChange={(e) =>
                            setMaxMarksInputs((prev) => ({ ...prev, [sub.id]: e.target.value }))
                          }
                          placeholder="100"
                          required
                        />
                      </td>
                      <td className="py-2.5 px-4">
                        <input
                          type="number"
                          min={0}
                          max={maxVal}
                          className={`${INPUT_CLASS} py-1.5 font-mono text-center`}
                          value={passMarksInputs[sub.id] ?? '33'}
                          onChange={(e) =>
                            setPassMarksInputs((prev) => ({ ...prev, [sub.id]: e.target.value }))
                          }
                          placeholder="33"
                          required
                        />
                      </td>
                      <td className="py-2.5 px-4">
                        <input
                          type="number"
                          min={0}
                          max={maxVal}
                          className={`${INPUT_CLASS} py-1.5 font-mono text-center`}
                          value={marks[sub.id] ?? ''}
                          onChange={(e) => setMarks((prev) => ({ ...prev, [sub.id]: e.target.value }))}
                          placeholder={`0 - ${maxVal}`}
                          required
                        />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {/* Live Calculation Summary */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
            <p className="text-[11px] text-slate-500">Total Marks</p>
            <p className="font-mono text-lg font-bold tabular-nums">{liveStats.totalObtained} / {liveStats.totalMax}</p>
          </div>
          <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
            <p className="text-[11px] text-slate-500">Percentage</p>
            <p className="font-mono text-lg font-bold tabular-nums text-blue-700 dark:text-blue-400">
              {liveStats.percentage.toFixed(2)}%
            </p>
          </div>
          <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
            <p className="text-[11px] text-slate-500">Grade</p>
            <p className="font-mono text-lg font-bold text-violet-700 dark:text-violet-400">{liveStats.grade}</p>
          </div>
          <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
            <p className="text-[11px] text-slate-500">Result</p>
            <p className={`text-lg font-bold ${liveStats.allPassed ? 'text-emerald-700 dark:text-emerald-400' : 'text-rose-700 dark:text-rose-400'}`}>
              {liveStats.allPassed ? 'PASS' : 'FAIL'}
            </p>
          </div>
        </div>

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={!examId || subjects.length === 0 || !studentId}
            className="px-6 py-2.5 rounded-lg bg-blue-700 hover:bg-blue-800 disabled:opacity-50 text-white text-sm font-semibold cursor-pointer"
          >
            {editingEntry ? 'Update Marks' : 'Save Marks'}
          </button>
        </div>
      </form>
    </div>
  );
}

export function MarksheetRecord({
  school,
  data,
  onEdit,
  onDelete,
  onGoAdd,
}: {
  school: SchoolAccount;
  data: SchoolWorkspaceData;
  onEdit: (entry: MarksheetEntry) => void;
  onDelete: (entry: MarksheetEntry) => void;
  onGoAdd: () => void;
}) {
  const [search, setSearch] = useState('');
  const [viewStudentId, setViewStudentId] = useState<string | null>(null);
  const [modalExamId, setModalExamId] = useState<string>('all');
  const [printPayload, setPrintPayload] = useState<
    | { mode: 'single'; entry: MarksheetEntry }
    | { mode: 'combined'; studentId: string; entries: MarksheetEntry[] }
    | null
  >(null);

  // One single grouped row per student containing all their saved exams
  const studentGroups = useMemo(() => {
    const map = new Map<string, MarksheetEntry[]>();
    data.marksheets.forEach((m) => {
      const list = map.get(m.studentId) || [];
      list.push(m);
      map.set(m.studentId, list);
    });

    const q = search.trim().toLowerCase();
    const groups = Array.from(map.entries()).map(([studentId, entries]) => {
      const ordered = sortEntriesByExamOrder(entries, data.exams);
      const stu = data.students.find((s) => s.id === studentId);
      const classId = stu?.classId || ordered[0]?.classId || '';
      const cls = data.classes.find((c) => c.id === classId);
      const subjects = data.subjectAssignments.find((a) => a.classId === classId)?.subjects || [];
      const combined = computeCombinedMarksheetStats(ordered, data.exams, subjects, data.gradeRules);
      return { studentId, stu, cls, entries: ordered, combined };
    });

    return groups.filter((g) => {
      if (!q) return true;
      return (
        g.stu?.name.toLowerCase().includes(q) ||
        g.stu?.rollNumber.toLowerCase().includes(q) ||
        g.cls?.name.toLowerCase().includes(q) ||
        g.combined.examColumns.some((c) => c.examName.toLowerCase().includes(q))
      );
    });
  }, [data, search]);

  const activeGroup = viewStudentId
    ? studentGroups.find((g) => g.studentId === viewStudentId) ||
      (() => {
        const entries = sortEntriesByExamOrder(
          data.marksheets.filter((m) => m.studentId === viewStudentId),
          data.exams
        );
        if (entries.length === 0) return null;
        const stu = data.students.find((s) => s.id === viewStudentId);
        const classId = stu?.classId || entries[0]?.classId || '';
        const cls = data.classes.find((c) => c.id === classId);
        const subjects = data.subjectAssignments.find((a) => a.classId === classId)?.subjects || [];
        const combined = computeCombinedMarksheetStats(entries, data.exams, subjects, data.gradeRules);
        return { studentId: viewStudentId, stu, cls, entries, combined };
      })()
    : null;

  const activeSingleEntry =
    activeGroup && modalExamId !== 'all'
      ? activeGroup.entries.find((e) => e.examId === modalExamId) || activeGroup.entries[0] || null
      : null;

  const openStudentModal = (studentId: string, entries: MarksheetEntry[]) => {
    setViewStudentId(studentId);
    setModalExamId(entries.length > 1 ? 'all' : entries[0]?.examId || 'all');
  };

  const buildSingleShareUrl = (m: MarksheetEntry) => {
    const stu = data.students.find((s) => s.id === m.studentId);
    const cls = data.classes.find((c) => c.id === m.classId);
    const ex = data.exams.find((e) => e.id === m.examId);
    const subjects = data.subjectAssignments.find((a) => a.classId === m.classId)?.subjects || [];
    const st = computeMarksheetStats(m, subjects, data.gradeRules);

    const lines = [
      `*${school.profile.schoolName}*`,
      `Marksheet Summary — ${ex?.name || 'Exam'}`,
      `Student: ${stu?.name || '—'} (Roll: ${stu?.rollNumber || '—'})`,
      `Class: ${cls?.name || '—'}`,
      '',
      ...st.rows.map((r) => `• ${r.name}: ${r.obtained}/${r.maxMarks}`),
      '',
      `Total: ${st.totalObtained}/${st.totalMax} (${st.percentage.toFixed(2)}%)`,
      `Grade: ${st.grade} | Result: ${st.allPassed ? 'PASS' : 'FAIL'}`,
    ];
    return buildWhatsAppUrl(stu?.mobile || school.profile.mobile, lines.join('\n'));
  };

  const buildCombinedShareUrl = (
    studentId: string,
    entries: MarksheetEntry[]
  ) => {
    const stu = data.students.find((s) => s.id === studentId);
    const classId = stu?.classId || entries[0]?.classId || '';
    const cls = data.classes.find((c) => c.id === classId);
    const subjects = data.subjectAssignments.find((a) => a.classId === classId)?.subjects || [];
    const st = computeCombinedMarksheetStats(entries, data.exams, subjects, data.gradeRules);

    const lines = [
      `*${school.profile.schoolName}*`,
      `Combined Marksheet — All Exams`,
      `Student: ${stu?.name || '—'} (Roll: ${stu?.rollNumber || '—'})`,
      `Class: ${cls?.name || '—'}`,
      `Exams: ${st.examColumns.map((c) => c.examName).join(', ')}`,
      '',
      ...st.rows.map((r) => `• ${r.name}: ${r.totalObtained}/${r.totalMax}`),
      '',
      `Grand Total: ${st.grandObtained}/${st.grandMax} (${st.percentage.toFixed(2)}%)`,
      `Grade: ${st.grade} | Result: ${st.allPassed ? 'PASS' : 'FAIL'}`,
    ];
    return buildWhatsAppUrl(stu?.mobile || school.profile.mobile, lines.join('\n'));
  };

  const triggerPrintSingle = (entry: MarksheetEntry) => {
    triggerPrintWithCommit(() => {
      setPrintPayload({ mode: 'single', entry });
    });
  };

  const triggerPrintCombined = (studentId: string, entries: MarksheetEntry[]) => {
    triggerPrintWithCommit(() => {
      setPrintPayload({ mode: 'combined', studentId, entries });
    });
  };

  return (
    <div className="space-y-4">
      <div className={`${CARD_CLASS} overflow-hidden`}>
        <div className="p-4 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
          <div className="relative flex-1 min-w-[220px] max-w-md">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              className={`${INPUT_CLASS} pl-9`}
              placeholder="Search student, roll number, or exam..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <span className="text-xs text-slate-500">
            One record row per student · click View/Exams to manage or print separately or combined
          </span>
        </div>

        {studentGroups.length === 0 ? (
          <div className="p-6">
            <EmptyState
              title="No marksheets recorded"
              description="Add subject-wise marks for any student to generate separate or combined marksheets."
              actionLabel="Add Marks"
              onAction={onGoAdd}
            />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-slate-50 dark:bg-slate-950/60 border-b border-slate-200 dark:border-slate-800 text-xs text-slate-500">
                <tr>
                  <th className="py-3 px-4">Roll Number</th>
                  <th className="py-3 px-4">Student Name</th>
                  <th className="py-3 px-4">Class</th>
                  <th className="py-3 px-4">Exams Saved</th>
                  <th className="py-3 px-4 text-right">Total Score</th>
                  <th className="py-3 px-4 text-right">Grade</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                {studentGroups.map((g) => {
                  const isMulti = g.entries.length > 1;
                  return (
                    <tr key={g.studentId} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                      <td className="py-3 px-4 font-mono text-xs">{g.stu?.rollNumber || '—'}</td>
                      <td className="py-3 px-4 font-semibold">{g.stu?.name || 'Unknown'}</td>
                      <td className="py-3 px-4">{g.cls?.name || '—'}</td>
                      <td className="py-3 px-4">
                        <button
                          type="button"
                          onClick={() => openStudentModal(g.studentId, g.entries)}
                          className="text-left group cursor-pointer"
                        >
                          <span className="font-semibold text-xs text-blue-700 dark:text-blue-400 group-hover:underline">
                            {g.entries.length} {g.entries.length === 1 ? 'Exam' : 'Exams'}
                          </span>
                          <span className="block text-[11px] text-slate-500 max-w-[220px] truncate">
                            {g.combined.examColumns.map((c) => c.examName).join(', ')}
                          </span>
                        </button>
                      </td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums">
                        {g.combined.grandObtained}/{g.combined.grandMax} ({g.combined.percentage.toFixed(1)}%)
                      </td>
                      <td className="py-3 px-4 text-right font-mono font-semibold">
                        {g.combined.grade}
                      </td>
                      <td className="py-3 px-4">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => openStudentModal(g.studentId, g.entries)}
                            title="View All / Separate Exams"
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-xs font-medium hover:bg-slate-200 dark:hover:bg-slate-700 cursor-pointer whitespace-nowrap"
                          >
                            <Eye className="w-3.5 h-3.5" />
                            View ({g.entries.length})
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              isMulti
                                ? triggerPrintCombined(g.studentId, g.entries)
                                : triggerPrintSingle(g.entries[0])
                            }
                            title={isMulti ? 'Print Combined (All Exams)' : 'Print Marksheet'}
                            className="p-1.5 rounded-lg text-violet-700 dark:text-violet-400 hover:bg-violet-50 dark:hover:bg-violet-950/60 cursor-pointer"
                          >
                            <Printer className="w-4 h-4" />
                          </button>
                          <a
                            href={
                              isMulti
                                ? buildCombinedShareUrl(g.studentId, g.entries)
                                : buildSingleShareUrl(g.entries[0])
                            }
                            target="_blank"
                            rel="noopener noreferrer"
                            title="Share via WhatsApp"
                            className="p-1.5 rounded-lg text-emerald-700 dark:text-emerald-400 hover:bg-emerald-50 dark:hover:bg-emerald-950/60"
                          >
                            <MessageCircle className="w-4 h-4" />
                          </a>
                          <button
                            type="button"
                            onClick={() =>
                              isMulti
                                ? openStudentModal(g.studentId, g.entries)
                                : onEdit(g.entries[0])
                            }
                            title={isMulti ? 'Choose Exam to Edit' : 'Edit Marks'}
                            className="p-1.5 rounded-lg text-blue-700 dark:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-950/60 cursor-pointer"
                          >
                            <Edit3 className="w-4 h-4" />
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

      {/* Unified Student Marksheet Modal (Joint All Exams OR Individual Exam) */}
      <Modal
        open={Boolean(activeGroup)}
        title={`Marksheet Record — ${activeGroup?.stu?.name || 'Student'}`}
        subtitle={`${activeGroup?.stu?.rollNumber || '—'} · ${activeGroup?.cls?.name || '—'} · ${activeGroup?.entries.length || 0} Exam(s) saved in this record`}
        onClose={() => setViewStudentId(null)}
        size="xl"
      >
        {activeGroup && (
          <div className="space-y-4">
            {/* Exam Switcher Tabs */}
            <div className="flex flex-wrap items-center gap-2 pb-3 border-b border-slate-200 dark:border-slate-800">
              {activeGroup.entries.length > 1 && (
                <button
                  type="button"
                  onClick={() => setModalExamId('all')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold border cursor-pointer transition-colors ${
                    modalExamId === 'all'
                      ? 'bg-blue-700 border-blue-700 text-white'
                      : 'bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700'
                  }`}
                >
                  All Exams (Joint)
                </button>
              )}
              {activeGroup.combined.examColumns.map((col) => (
                <button
                  key={col.examId}
                  type="button"
                  onClick={() => setModalExamId(col.examId)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold border cursor-pointer transition-colors ${
                    modalExamId === col.examId || activeGroup.entries.length === 1
                      ? 'bg-blue-700 border-blue-700 text-white'
                      : 'bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700'
                  }`}
                >
                  {col.examName} ({col.totalObtained}/{col.totalMax})
                </button>
              ))}
            </div>

            {/* Action Buttons */}
            <div className="flex flex-wrap items-center justify-end gap-2">
              {modalExamId === 'all' && activeGroup.entries.length > 1 ? (
                <>
                  <a
                    href={buildCombinedShareUrl(activeGroup.studentId, activeGroup.entries)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold"
                  >
                    <MessageCircle className="w-4 h-4" />
                    WhatsApp Share (All)
                  </a>
                  <button
                    type="button"
                    onClick={() => triggerPrintCombined(activeGroup.studentId, activeGroup.entries)}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-blue-700 hover:bg-blue-800 text-white text-xs font-semibold cursor-pointer"
                  >
                    <Printer className="w-4 h-4" />
                    Print Joint Marksheet
                  </button>
                </>
              ) : (
                activeSingleEntry && (
                  <>
                    <button
                      type="button"
                      onClick={() => {
                        setViewStudentId(null);
                        onEdit(activeSingleEntry);
                      }}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-blue-200 dark:border-blue-800 text-blue-700 dark:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-950/60 text-xs font-semibold cursor-pointer"
                    >
                      <Edit3 className="w-4 h-4" />
                      Edit Marks
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        onDelete(activeSingleEntry);
                        if (activeGroup.entries.length <= 1) {
                          setViewStudentId(null);
                        } else {
                          const next = activeGroup.entries.find(
                            (e) => e.id !== activeSingleEntry.id
                          );
                          setModalExamId(next?.examId || 'all');
                        }
                      }}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-rose-200 dark:border-rose-800 text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/60 text-xs font-semibold cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                      Delete Exam
                    </button>
                    <a
                      href={buildSingleShareUrl(activeSingleEntry)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold"
                    >
                      <MessageCircle className="w-4 h-4" />
                      WhatsApp Share
                    </a>
                    <button
                      type="button"
                      onClick={() => triggerPrintSingle(activeSingleEntry)}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-blue-700 hover:bg-blue-800 text-white text-xs font-semibold cursor-pointer"
                    >
                      <Printer className="w-4 h-4" />
                      Print This Exam
                    </button>
                  </>
                )
              )}
            </div>

            {modalExamId === 'all' && activeGroup.entries.length > 1 ? (
              <CombinedMarksheetSheetView
                school={school}
                data={data}
                studentId={activeGroup.studentId}
                entries={activeGroup.entries}
              />
            ) : (
              activeSingleEntry && (
                <MarksheetSheetView school={school} data={data} entry={activeSingleEntry} />
              )
            )}
          </div>
        )}
      </Modal>

      {printPayload && (
        <PrintPortal>
          {printPayload.mode === 'combined' ? (
            <CombinedMarksheetSheetView
              school={school}
              data={data}
              studentId={printPayload.studentId}
              entries={printPayload.entries}
              printMode
            />
          ) : (
            <MarksheetSheetView school={school} data={data} entry={printPayload.entry} printMode />
          )}
        </PrintPortal>
      )}
    </div>
  );
}

export function MarksheetPrint({
  school,
  data,
  onToast,
}: {
  school: SchoolAccount;
  data: SchoolWorkspaceData;
  onToast: (msg: string, type?: 'success' | 'error' | 'info' | 'warning') => void;
}) {
  const [examFilter, setExamFilter] = useState('');
  const [allExamMode, setAllExamMode] = useState<'joint' | 'separate'>('joint');
  const [classFilter, setClassFilter] = useState('');
  const [sectionFilter, setSectionFilter] = useState('');
  const [studentFilter, setStudentFilter] = useState('');
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [printJobs, setPrintJobs] = useState<
    Array<
      | { key: string; mode: 'single'; entry: MarksheetEntry }
      | { key: string; mode: 'combined'; studentId: string; entries: MarksheetEntry[] }
    >
  >([]);

  const selClass = data.classes.find((c) => c.id === classFilter);
  const isJointMode = examFilter === '' && allExamMode === 'joint';

  const filteredEntries = useMemo(() => {
    return data.marksheets.filter((m) => {
      if (examFilter && m.examId !== examFilter) return false;
      if (classFilter && m.classId !== classFilter) return false;
      if (sectionFilter && m.sectionId !== sectionFilter) return false;
      if (studentFilter && m.studentId !== studentFilter) return false;
      return true;
    });
  }, [data.marksheets, examFilter, classFilter, sectionFilter, studentFilter]);

  const groupedByStudent = useMemo(() => {
    const map = new Map<string, MarksheetEntry[]>();
    filteredEntries.forEach((m) => {
      const list = map.get(m.studentId) || [];
      list.push(m);
      map.set(m.studentId, list);
    });
    return Array.from(map.entries()).map(([studentId, entries]) => ({
      id: studentId,
      studentId,
      entries: sortEntriesByExamOrder(entries, data.exams),
    }));
  }, [filteredEntries, data.exams]);

  const listIds = isJointMode
    ? groupedByStudent.map((g) => g.studentId)
    : filteredEntries.map((m) => m.id);

  const toggle = (id: string) => {
    setSelectedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const toggleAll = () => {
    const allSelected = listIds.length > 0 && listIds.every((id) => selectedIds.includes(id));
    setSelectedIds(allSelected ? [] : listIds);
  };

  const runPrintJobs = (
    jobs: Array<
      | { key: string; mode: 'single'; entry: MarksheetEntry }
      | { key: string; mode: 'combined'; studentId: string; entries: MarksheetEntry[] }
    >
  ) => {
    if (jobs.length === 0) {
      onToast('No marksheets selected to print.', 'warning');
      return;
    }
    triggerPrintWithCommit(
      () => {
        setPrintJobs(jobs);
      },
      (msg) => onToast(msg, 'warning')
    );
  };

  const buildJobs = (onlySelected: boolean) => {
    if (isJointMode) {
      const groups = onlySelected
        ? groupedByStudent.filter((g) => selectedIds.includes(g.studentId))
        : groupedByStudent;
      return groups.map((g) =>
        g.entries.length > 1
          ? { key: `c-${g.studentId}`, mode: 'combined' as const, studentId: g.studentId, entries: g.entries }
          : { key: `s-${g.entries[0].id}`, mode: 'single' as const, entry: g.entries[0] }
      );
    }
    const entries = onlySelected
      ? filteredEntries.filter((m) => selectedIds.includes(m.id))
      : filteredEntries;
    return entries.map((entry) => ({ key: `s-${entry.id}`, mode: 'single' as const, entry }));
  };

  return (
    <div className="space-y-6">
      {/* Filters */}
      <div className={`${CARD_CLASS} p-5 space-y-4`}>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <div>
            <label className={LABEL_CLASS}>Examination</label>
            <select
              className={INPUT_CLASS}
              value={examFilter}
              onChange={(e) => {
                setExamFilter(e.target.value);
                setSelectedIds([]);
              }}
            >
              <option value="">All Exams</option>
              {data.exams.map((ex) => (
                <option key={ex.id} value={ex.id}>{ex.name}</option>
              ))}
            </select>
          </div>
          <div>
            <label className={LABEL_CLASS}>Class</label>
            <select
              className={INPUT_CLASS}
              value={classFilter}
              onChange={(e) => {
                setClassFilter(e.target.value);
                setSectionFilter('');
                setSelectedIds([]);
              }}
            >
              <option value="">All Classes</option>
              {data.classes.map((c) => (
                <option key={c.id} value={c.id}>{c.name}</option>
              ))}
            </select>
          </div>
          <div>
            <label className={LABEL_CLASS}>Section</label>
            <select
              className={INPUT_CLASS}
              value={sectionFilter}
              onChange={(e) => {
                setSectionFilter(e.target.value);
                setSelectedIds([]);
              }}
              disabled={!classFilter}
            >
              <option value="">All Sections</option>
              {(selClass?.sections || []).map((s) => (
                <option key={s.id} value={s.id}>Section {s.name}</option>
              ))}
            </select>
          </div>
          <div>
            <label className={LABEL_CLASS}>Student</label>
            <select
              className={INPUT_CLASS}
              value={studentFilter}
              onChange={(e) => {
                setStudentFilter(e.target.value);
                setSelectedIds([]);
              }}
            >
              <option value="">All Students</option>
              {data.students.map((s) => (
                <option key={s.id} value={s.id}>{s.rollNumber} — {s.name}</option>
              ))}
            </select>
          </div>
        </div>

        {/* All Exams Format Switcher */}
        {examFilter === '' && (
          <div className="flex flex-wrap items-center gap-2 pt-2">
            <span className="text-xs font-medium text-slate-600 dark:text-slate-300">
              All Exams Print Format:
            </span>
            <button
              type="button"
              onClick={() => {
                setAllExamMode('joint');
                setSelectedIds([]);
              }}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold border cursor-pointer ${
                allExamMode === 'joint'
                  ? 'bg-blue-700 border-blue-700 text-white'
                  : 'bg-slate-50 dark:bg-slate-800 border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200'
              }`}
            >
              Joint Marksheet (All Exams Combined)
            </button>
            <button
              type="button"
              onClick={() => {
                setAllExamMode('separate');
                setSelectedIds([]);
              }}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold border cursor-pointer ${
                allExamMode === 'separate'
                  ? 'bg-blue-700 border-blue-700 text-white'
                  : 'bg-slate-50 dark:bg-slate-800 border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200'
              }`}
            >
              Separate Sheet per Exam
            </button>
          </div>
        )}

        <div className="flex flex-wrap items-center gap-3 pt-2 border-t border-slate-200 dark:border-slate-800">
          <button
            type="button"
            onClick={() => runPrintJobs(buildJobs(false))}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-blue-700 hover:bg-blue-800 text-white text-sm font-semibold cursor-pointer"
          >
            <Printer className="w-4 h-4" />
            {isJointMode
              ? `Print All Joint (${groupedByStudent.length})`
              : `Print All Filtered (${filteredEntries.length})`}
          </button>
          <button
            type="button"
            onClick={() => runPrintJobs(buildJobs(true))}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-violet-700 hover:bg-violet-800 text-white text-sm font-semibold cursor-pointer"
          >
            <Printer className="w-4 h-4" />
            Print Selected ({selectedIds.length})
          </button>
          <span className="text-xs text-slate-500 ml-auto">
            {isJointMode
              ? 'One combined A4 marksheet per student'
              : 'Separate A4 marksheet per exam'}
          </span>
        </div>
      </div>

      {/* Checklist Table */}
      <div className={`${CARD_CLASS} overflow-hidden`}>
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-slate-50 dark:bg-slate-950/60 border-b border-slate-200 dark:border-slate-800 text-xs text-slate-500">
              <tr>
                <th className="py-3 px-4 w-10">
                  <input
                    type="checkbox"
                    checked={listIds.length > 0 && listIds.every((id) => selectedIds.includes(id))}
                    onChange={toggleAll}
                    aria-label="Select all marksheets"
                  />
                </th>
                <th className="py-3 px-4">Roll Number</th>
                <th className="py-3 px-4">Student Name</th>
                <th className="py-3 px-4">Class</th>
                <th className="py-3 px-4">{isJointMode ? 'Exams Included' : 'Exam'}</th>
                <th className="py-3 px-4 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
              {isJointMode
                ? groupedByStudent.map((g) => {
                    const stu = data.students.find((s) => s.id === g.studentId);
                    const cls = data.classes.find((c) => c.id === (stu?.classId || g.entries[0]?.classId));
                    const examNames = g.entries
                      .map((e) => data.exams.find((ex) => ex.id === e.examId)?.name || 'Exam')
                      .join(', ');
                    return (
                      <tr key={g.studentId} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                        <td className="py-3 px-4">
                          <input
                            type="checkbox"
                            checked={selectedIds.includes(g.studentId)}
                            onChange={() => toggle(g.studentId)}
                            aria-label={`Select ${stu?.name || ''}`}
                          />
                        </td>
                        <td className="py-3 px-4 font-mono text-xs">{stu?.rollNumber || '—'}</td>
                        <td className="py-3 px-4 font-semibold">{stu?.name || '—'}</td>
                        <td className="py-3 px-4">{cls?.name || '—'}</td>
                        <td className="py-3 px-4 text-xs">
                          <span className="font-semibold">{g.entries.length}</span> — {examNames}
                        </td>
                        <td className="py-3 px-4 text-right">
                          <button
                            type="button"
                            onClick={() =>
                              runPrintJobs([
                                g.entries.length > 1
                                  ? {
                                      key: `c-${g.studentId}`,
                                      mode: 'combined',
                                      studentId: g.studentId,
                                      entries: g.entries,
                                    }
                                  : {
                                      key: `s-${g.entries[0].id}`,
                                      mode: 'single',
                                      entry: g.entries[0],
                                    },
                              ])
                            }
                            className="inline-flex items-center gap-1 text-xs font-semibold text-blue-700 dark:text-blue-400 hover:underline cursor-pointer"
                          >
                            <Printer className="w-3.5 h-3.5" />
                            {g.entries.length > 1 ? 'Print Joint' : 'Print Individual'}
                          </button>
                        </td>
                      </tr>
                    );
                  })
                : filteredEntries.map((m) => {
                    const stu = data.students.find((s) => s.id === m.studentId);
                    const cls = data.classes.find((c) => c.id === m.classId);
                    const ex = data.exams.find((e) => e.id === m.examId);
                    return (
                      <tr key={m.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                        <td className="py-3 px-4">
                          <input
                            type="checkbox"
                            checked={selectedIds.includes(m.id)}
                            onChange={() => toggle(m.id)}
                            aria-label={`Select ${stu?.name || ''}`}
                          />
                        </td>
                        <td className="py-3 px-4 font-mono text-xs">{stu?.rollNumber || '—'}</td>
                        <td className="py-3 px-4 font-semibold">{stu?.name || '—'}</td>
                        <td className="py-3 px-4">{cls?.name || '—'}</td>
                        <td className="py-3 px-4">{ex?.name || '—'}</td>
                        <td className="py-3 px-4 text-right">
                          <button
                            type="button"
                            onClick={() => runPrintJobs([{ key: `s-${m.id}`, mode: 'single', entry: m }])}
                            className="inline-flex items-center gap-1 text-xs font-semibold text-blue-700 dark:text-blue-400 hover:underline cursor-pointer"
                          >
                            <Printer className="w-3.5 h-3.5" />
                            Print Individual
                          </button>
                        </td>
                      </tr>
                    );
                  })}
              {listIds.length === 0 && (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-slate-500 text-sm">
                    No marksheets match the selected filters.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Print-Only Output Container */}
      {printJobs.length > 0 && (
        <PrintPortal>
          {printJobs.map((job) =>
            job.mode === 'combined' ? (
              <CombinedMarksheetSheetView
                key={job.key}
                school={school}
                data={data}
                studentId={job.studentId}
                entries={job.entries}
                printMode
              />
            ) : (
              <MarksheetSheetView
                key={job.key}
                school={school}
                data={data}
                entry={job.entry}
                printMode
              />
            )
          )}
        </PrintPortal>
      )}
    </div>
  );
}
