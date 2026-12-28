import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  Camera,
  Check,
  Edit3,
  Eye,
  Printer,
  RefreshCw,
  Search,
  Trash2,
  Upload,
} from 'lucide-react';
import {
  ConfirmState,
  SchoolAccount,
  SchoolWorkspaceData,
  Student,
} from '../../types';
import {
  compressImageToDataUrl,
  formatDateDisplay,
  generateUid,
  generateUniqueRollNumber,
  todayISO,
} from '../../utils/helpers';
import {
  Avatar,
  CARD_CLASS,
  EmptyState,
  INPUT_CLASS,
  LABEL_CLASS,
  Modal,
} from '../common/UI';
import { PrintPortal, triggerPrintWithCommit } from '../common/PrintPortal';

export function StudentAdmission({
  data,
  editingStudent,
  onClearEditing,
  onSaveStudent,
  onToast,
}: {
  data: SchoolWorkspaceData;
  editingStudent: Student | null;
  onClearEditing: () => void;
  onSaveStudent: (student: Student, isEdit: boolean) => void;
  onToast: (msg: string, type?: 'success' | 'error' | 'info' | 'warning') => void;
}) {
  const existingRolls = useMemo(
    () => data.students.filter((s) => s.id !== editingStudent?.id).map((s) => s.rollNumber),
    [data.students, editingStudent]
  );

  const [rollNumber, setRollNumber] = useState('');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [classId, setClassId] = useState(data.classes[0]?.id || '');
  const [sectionId, setSectionId] = useState(data.classes[0]?.sections[0]?.id || '');
  const [fatherName, setFatherName] = useState('');
  const [motherName, setMotherName] = useState('');
  const [mobile, setMobile] = useState('');
  const [address, setAddress] = useState('');
  const [photoUrl, setPhotoUrl] = useState('');
  const [photoInfo, setPhotoInfo] = useState('');
  const [compressing, setCompressing] = useState(false);

  useEffect(() => {
    if (editingStudent) {
      setRollNumber(editingStudent.rollNumber);
      setName(editingStudent.name);
      setEmail(editingStudent.email);
      setClassId(editingStudent.classId);
      setSectionId(editingStudent.sectionId);
      setFatherName(editingStudent.fatherName);
      setMotherName(editingStudent.motherName);
      setMobile(editingStudent.mobile);
      setAddress(editingStudent.address);
      setPhotoUrl(editingStudent.photoUrl);
      setPhotoInfo('');
    } else {
      setRollNumber(generateUniqueRollNumber(data.students.map((s) => s.rollNumber)));
      setName('');
      setEmail('');
      const firstCls = data.classes[0];
      setClassId(firstCls?.id || '');
      setSectionId(firstCls?.sections[0]?.id || '');
      setFatherName('');
      setMotherName('');
      setMobile('');
      setAddress('');
      setPhotoUrl('');
      setPhotoInfo('');
    }
  }, [editingStudent]); // eslint-disable-line react-hooks/exhaustive-deps

  const selectedClass = data.classes.find((c) => c.id === classId);

  const handleClassChange = (nextClassId: string) => {
    setClassId(nextClassId);
    const cls = data.classes.find((c) => c.id === nextClassId);
    setSectionId(cls?.sections[0]?.id || '');
  };

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setCompressing(true);
    try {
      const result = await compressImageToDataUrl(file, 950 * 1024, 960);
      setPhotoUrl(result.dataUrl);
      setPhotoInfo(`Compressed to ${(result.sizeBytes / 1024).toFixed(0)} KB`);
      onToast('Student photo ready and compressed under 1 MB.', 'success');
    } catch {
      onToast('Unable to process this image file.', 'error');
    } finally {
      setCompressing(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = name.trim();
    const cleanRoll = rollNumber.trim();
    if (!cleanName || !classId) {
      onToast('Student Name and Class are required for admission.', 'error');
      return;
    }
    if (!cleanRoll) {
      onToast('Roll Number cannot be empty.', 'error');
      return;
    }
    if (existingRolls.includes(cleanRoll)) {
      onToast(`Roll Number ${cleanRoll} is already assigned to another student.`, 'error');
      return;
    }

    const stu: Student = {
      id: editingStudent ? editingStudent.id : generateUid('stu'),
      rollNumber: cleanRoll,
      name: cleanName,
      email: email.trim(),
      classId,
      sectionId: sectionId || selectedClass?.sections[0]?.id || '',
      fatherName: fatherName.trim(),
      motherName: motherName.trim(),
      mobile: mobile.trim(),
      address: address.trim(),
      photoUrl,
      admissionDate: editingStudent ? editingStudent.admissionDate : todayISO(),
      documents: editingStudent ? editingStudent.documents : [],
    };

    onSaveStudent(stu, Boolean(editingStudent));
    if (!editingStudent) {
      setRollNumber(generateUniqueRollNumber([...existingRolls, cleanRoll]));
      setName('');
      setEmail('');
      setFatherName('');
      setMotherName('');
      setMobile('');
      setAddress('');
      setPhotoUrl('');
      setPhotoInfo('');
    }
  };

  return (
    <div className={`${CARD_CLASS} p-6`}>
      <div className="flex flex-wrap items-start justify-between gap-4 pb-5 border-b border-slate-200 dark:border-slate-800">
        <div>
          <h2 className="font-display font-bold text-xl text-slate-900 dark:text-white">
            {editingStudent ? `Edit Student — ${editingStudent.name}` : 'Student Admission Form'}
          </h2>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1">
            Quick admission enabled: enter only <strong>Student Name</strong> and <strong>Class</strong>. All other details can be completed or edited later.
          </p>
        </div>
        {editingStudent && (
          <button
            type="button"
            onClick={onClearEditing}
            className="px-3.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-medium hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
          >
            Switch to New Admission
          </button>
        )}
      </div>

      <form onSubmit={handleSubmit} className="mt-6 grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Photo Upload Column */}
        <div className="lg:col-span-3 flex flex-col items-center gap-3 p-4 rounded-xl border border-dashed border-slate-300 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-950/40">
          <Avatar src={photoUrl} name={name || 'Student'} size="xl" className="w-28 h-28 text-2xl" />
          <label className="w-full cursor-pointer inline-flex items-center justify-center gap-2 px-3 py-2 rounded-lg bg-slate-900 dark:bg-white text-white dark:text-slate-900 text-xs font-semibold hover:opacity-90 transition-opacity">
            <Upload className="w-3.5 h-3.5" />
            {compressing ? 'Compressing...' : 'Upload Photo'}
            <input type="file" accept="image/*" onChange={handlePhotoUpload} className="sr-only" />
          </label>
          <p className="text-[11px] text-center text-slate-500 dark:text-slate-400">
            Auto-compressed to ~1 MB or less before saving.
          </p>
          {photoInfo && (
            <p className="text-[11px] font-mono text-emerald-700 dark:text-emerald-400">{photoInfo}</p>
          )}
          {photoUrl && (
            <button
              type="button"
              onClick={() => {
                setPhotoUrl('');
                setPhotoInfo('');
              }}
              className="text-xs text-rose-600 hover:underline cursor-pointer"
            >
              Remove Photo
            </button>
          )}
        </div>

        {/* Form Fields Column */}
        <div className="lg:col-span-9 grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className={LABEL_CLASS}>Roll Number (10-digit unique, editable) *</label>
            <div className="flex gap-2">
              <input
                className={`${INPUT_CLASS} font-mono`}
                value={rollNumber}
                onChange={(e) => setRollNumber(e.target.value)}
                placeholder="10-digit roll number"
                required
              />
              {!editingStudent && (
                <button
                  type="button"
                  onClick={() => setRollNumber(generateUniqueRollNumber(existingRolls))}
                  className="px-3 rounded-lg border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 shrink-0 cursor-pointer"
                  title="Generate new unique roll number"
                >
                  <RefreshCw className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>

          <div>
            <label className={LABEL_CLASS}>Student Name *</label>
            <input
              className={INPUT_CLASS}
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Full name"
              required
            />
          </div>

          <div>
            <label className={LABEL_CLASS}>Class *</label>
            <select
              className={INPUT_CLASS}
              value={classId}
              onChange={(e) => handleClassChange(e.target.value)}
              required
            >
              {data.classes.length === 0 && <option value="">Add a class first</option>}
              {data.classes.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className={LABEL_CLASS}>Section</label>
            <select
              className={INPUT_CLASS}
              value={sectionId}
              onChange={(e) => setSectionId(e.target.value)}
            >
              {(selectedClass?.sections || []).map((s) => (
                <option key={s.id} value={s.id}>
                  Section {s.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className={LABEL_CLASS}>Father&apos;s Name (optional)</label>
            <input
              className={INPUT_CLASS}
              value={fatherName}
              onChange={(e) => setFatherName(e.target.value)}
              placeholder="Father's full name"
            />
          </div>

          <div>
            <label className={LABEL_CLASS}>Mother&apos;s Name (optional)</label>
            <input
              className={INPUT_CLASS}
              value={motherName}
              onChange={(e) => setMotherName(e.target.value)}
              placeholder="Mother's full name"
            />
          </div>

          <div>
            <label className={LABEL_CLASS}>Mobile Number (optional)</label>
            <input
              type="tel"
              className={`${INPUT_CLASS} font-mono`}
              value={mobile}
              onChange={(e) => setMobile(e.target.value)}
              placeholder="10-digit parent/student number"
            />
          </div>

          <div>
            <label className={LABEL_CLASS}>Email (optional)</label>
            <input
              type="email"
              className={INPUT_CLASS}
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="student@example.com"
            />
          </div>

          <div className="sm:col-span-2">
            <label className={LABEL_CLASS}>Address (optional)</label>
            <input
              className={INPUT_CLASS}
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              placeholder="Full residential address"
            />
          </div>

          <div className="sm:col-span-2 pt-3 flex items-center justify-end gap-3 border-t border-slate-200 dark:border-slate-800">
            {editingStudent && (
              <button
                type="button"
                onClick={onClearEditing}
                className="px-4 py-2.5 rounded-lg border border-slate-300 dark:border-slate-700 text-sm font-medium cursor-pointer"
              >
                Cancel
              </button>
            )}
            <button
              type="submit"
              disabled={data.classes.length === 0}
              className="px-6 py-2.5 rounded-lg bg-blue-700 hover:bg-blue-800 disabled:opacity-50 text-white text-sm font-semibold cursor-pointer"
            >
              {editingStudent ? 'Save Changes' : 'Save Admission'}
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}

export function StudentRecord({
  school,
  data,
  onEdit,
  onDelete,
  onGoAdmission,
}: {
  school: SchoolAccount;
  data: SchoolWorkspaceData;
  onEdit: (stu: Student) => void;
  onDelete: (stu: Student) => void;
  onGoAdmission: () => void;
}) {
  const [search, setSearch] = useState('');
  const [classFilter, setClassFilter] = useState('');
  const [sectionFilter, setSectionFilter] = useState('');
  const [page, setPage] = useState(1);
  const pageSize = 6;

  const [profileStudent, setProfileStudent] = useState<Student | null>(null);
  const [printLetterStudent, setPrintLetterStudent] = useState<Student | null>(null);
  const [printListMode, setPrintListMode] = useState(false);

  const filterClass = data.classes.find((c) => c.id === classFilter);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return data.students.filter((s) => {
      if (classFilter && s.classId !== classFilter) return false;
      if (sectionFilter && s.sectionId !== sectionFilter) return false;
      if (!q) return true;
      return (
        s.name.toLowerCase().includes(q) ||
        s.rollNumber.toLowerCase().includes(q) ||
        s.fatherName.toLowerCase().includes(q)
      );
    });
  }, [data.students, search, classFilter, sectionFilter]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const currentPage = Math.min(page, totalPages);
  const paginated = filtered.slice((currentPage - 1) * pageSize, currentPage * pageSize);

  const getClassLabel = (id: string) => data.classes.find((c) => c.id === id)?.name || 'Unassigned';
  const getSectionLabel = (cId: string, sId: string) =>
    data.classes.find((c) => c.id === cId)?.sections.find((s) => s.id === sId)?.name || '—';

  const handlePrintLetter = (stu: Student) => {
    triggerPrintWithCommit(() => {
      setPrintListMode(false);
      setPrintLetterStudent(stu);
    });
  };

  const handlePrintRecordList = () => {
    if (filtered.length === 0) return;
    triggerPrintWithCommit(() => {
      setPrintLetterStudent(null);
      setPrintListMode(true);
    });
  };

  return (
    <div className="space-y-4">
      <div className={`${CARD_CLASS} overflow-hidden`}>
        <div className="p-4 sm:p-5 border-b border-slate-200 dark:border-slate-800 grid grid-cols-1 md:grid-cols-12 gap-3 items-center">
          <div className="md:col-span-4 relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              className={`${INPUT_CLASS} pl-9`}
              placeholder="Search by Roll Number or Student Name..."
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
            />
          </div>
          <div className="md:col-span-3">
            <select
              className={INPUT_CLASS}
              value={classFilter}
              onChange={(e) => {
                setClassFilter(e.target.value);
                setSectionFilter('');
                setPage(1);
              }}
            >
              <option value="">All Classes</option>
              {data.classes.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>
          <div className="md:col-span-2">
            <select
              className={INPUT_CLASS}
              value={sectionFilter}
              onChange={(e) => {
                setSectionFilter(e.target.value);
                setPage(1);
              }}
              disabled={!classFilter}
            >
              <option value="">All Sections</option>
              {(filterClass?.sections || []).map((s) => (
                <option key={s.id} value={s.id}>
                  Section {s.name}
                </option>
              ))}
            </select>
          </div>
          <div className="md:col-span-3 flex md:justify-end">
            <button
              type="button"
              onClick={handlePrintRecordList}
              disabled={filtered.length === 0}
              className="w-full md:w-auto inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-lg bg-violet-700 hover:bg-violet-800 disabled:opacity-50 text-white text-xs sm:text-sm font-semibold cursor-pointer whitespace-nowrap"
            >
              <Printer className="w-4 h-4" />
              Print Student Record ({filtered.length})
            </button>
          </div>
        </div>

        {filtered.length === 0 ? (
          <div className="p-6">
            <EmptyState
              title="No student records found"
              description="Try adjusting your search or class filters, or admit a new student."
              actionLabel="New Admission"
              onAction={onGoAdmission}
            />
          </div>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="bg-slate-50 dark:bg-slate-950/60 border-b border-slate-200 dark:border-slate-800 text-xs text-slate-500 dark:text-slate-400">
                  <tr>
                    <th className="py-3 px-4 font-semibold">Roll Number</th>
                    <th className="py-3 px-4 font-semibold">Student Name</th>
                    <th className="py-3 px-4 font-semibold">Class</th>
                    <th className="py-3 px-4 font-semibold">Section</th>
                    <th className="py-3 px-4 font-semibold text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                  {paginated.map((stu) => (
                    <tr key={stu.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors">
                      <td className="py-3 px-4 font-mono text-xs tabular-nums text-slate-700 dark:text-slate-300">
                        {stu.rollNumber}
                      </td>
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-3">
                          <Avatar src={stu.photoUrl} name={stu.name} size="sm" />
                          <div>
                            <p className="font-semibold text-slate-900 dark:text-white">{stu.name}</p>
                            <p className="text-xs text-slate-500 dark:text-slate-400">
                              {stu.fatherName ? `S/D of ${stu.fatherName}` : stu.mobile || '—'}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="py-3 px-4">{getClassLabel(stu.classId)}</td>
                      <td className="py-3 px-4">{getSectionLabel(stu.classId, stu.sectionId)}</td>
                      <td className="py-3 px-4">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => setProfileStudent(stu)}
                            title="Show Profile"
                            className="p-1.5 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700 cursor-pointer"
                          >
                            <Eye className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onEdit(stu)}
                            title="Edit Student"
                            className="p-1.5 rounded-lg text-blue-700 dark:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-950/60 cursor-pointer"
                          >
                            <Edit3 className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handlePrintLetter(stu)}
                            title="Print Admission Letter"
                            className="p-1.5 rounded-lg text-violet-700 dark:text-violet-400 hover:bg-violet-50 dark:hover:bg-violet-950/60 cursor-pointer"
                          >
                            <Printer className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onDelete(stu)}
                            title="Delete Student"
                            className="p-1.5 rounded-lg text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/60 cursor-pointer"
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

            {/* Pagination */}
            <div className="px-4 py-3 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between text-xs text-slate-600 dark:text-slate-400">
              <span className="tabular-nums">
                Showing {(currentPage - 1) * pageSize + 1}–{Math.min(currentPage * pageSize, filtered.length)} of {filtered.length}
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={currentPage <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  className="px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 disabled:opacity-40 cursor-pointer"
                >
                  Prev
                </button>
                <span className="font-mono tabular-nums">
                  {currentPage} / {totalPages}
                </span>
                <button
                  type="button"
                  disabled={currentPage >= totalPages}
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  className="px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 disabled:opacity-40 cursor-pointer"
                >
                  Next
                </button>
              </div>
            </div>
          </>
        )}
      </div>

      {/* Show Profile Modal */}
      <Modal
        open={Boolean(profileStudent)}
        title="Student Profile"
        subtitle={profileStudent ? `Roll No: ${profileStudent.rollNumber}` : ''}
        onClose={() => setProfileStudent(null)}
        size="md"
      >
        {profileStudent && (
          <div className="space-y-5">
            <div className="flex items-center gap-4 pb-4 border-b border-slate-200 dark:border-slate-800">
              <Avatar src={profileStudent.photoUrl} name={profileStudent.name} size="xl" />
              <div>
                <h4 className="font-display font-bold text-xl text-slate-900 dark:text-white">
                  {profileStudent.name}
                </h4>
                <p className="text-sm text-slate-600 dark:text-slate-300">
                  {getClassLabel(profileStudent.classId)} · Section {getSectionLabel(profileStudent.classId, profileStudent.sectionId)}
                </p>
                <p className="font-mono text-xs text-blue-700 dark:text-blue-400 mt-1">
                  Roll Number: {profileStudent.rollNumber}
                </p>
              </div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
              <div><p className="text-xs text-slate-500">Father&apos;s Name</p><p className="font-medium">{profileStudent.fatherName || '—'}</p></div>
              <div><p className="text-xs text-slate-500">Mother&apos;s Name</p><p className="font-medium">{profileStudent.motherName || '—'}</p></div>
              <div><p className="text-xs text-slate-500">Mobile</p><p className="font-mono">{profileStudent.mobile || '—'}</p></div>
              <div><p className="text-xs text-slate-500">Email</p><p className="break-all">{profileStudent.email || '—'}</p></div>
              <div><p className="text-xs text-slate-500">Admission Date</p><p>{formatDateDisplay(profileStudent.admissionDate)}</p></div>
              <div><p className="text-xs text-slate-500">Uploaded Documents</p><p>{profileStudent.documents.length} file(s)</p></div>
              <div className="sm:col-span-2"><p className="text-xs text-slate-500">Address</p><p>{profileStudent.address || '—'}</p></div>
            </div>
            <div className="flex justify-end gap-2 pt-3 border-t border-slate-200 dark:border-slate-800">
              <button
                type="button"
                onClick={() => handlePrintLetter(profileStudent)}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-violet-700 text-white text-sm font-medium cursor-pointer"
              >
                <Printer className="w-4 h-4" />
                Print Admission Letter
              </button>
              <button
                type="button"
                onClick={() => {
                  onEdit(profileStudent);
                  setProfileStudent(null);
                }}
                className="px-4 py-2 rounded-lg bg-blue-700 text-white text-sm font-medium cursor-pointer"
              >
                Edit
              </button>
            </div>
          </div>
        )}
      </Modal>

      {/* Hidden A4 Student Record Register / Admission Letter for Printing */}
      {(printLetterStudent || printListMode) && (
        <PrintPortal>
          {printListMode ? (
            <div className="print-sheet p-8 bg-white text-slate-900 border border-slate-300">
              <div className="flex items-center gap-4 border-b-2 border-blue-900 pb-4">
                {school.profile.logoUrl && (
                  <img src={school.profile.logoUrl} alt="School Logo" className="w-16 h-16 object-contain" />
                )}
                <div className="flex-1 text-center">
                  <h1 className="text-xl font-bold text-blue-950 uppercase">{school.profile.schoolName}</h1>
                  <p className="text-xs text-slate-600 mt-0.5">{school.profile.address}</p>
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    Contact: {school.profile.mobile} · {school.profile.email}
                  </p>
                </div>
              </div>

              <div className="mt-4 flex flex-wrap items-center justify-between gap-2 text-xs border-b border-slate-300 pb-2">
                <h2 className="text-sm font-bold uppercase tracking-wide">Student Record Register</h2>
                <span>
                  {classFilter ? getClassLabel(classFilter) : 'All Classes'}
                  {sectionFilter && classFilter ? ` (Section ${getSectionLabel(classFilter, sectionFilter)})` : ''}
                  {' · '}
                  {school.profile.sessionLabel}
                  {' · '}
                  Total: {filtered.length}
                </span>
              </div>

              <table className="mt-4 w-full border-collapse border border-slate-400 text-[11px]">
                <thead className="bg-slate-100">
                  <tr>
                    <th className="border border-slate-400 p-1.5 text-center w-8">#</th>
                    <th className="border border-slate-400 p-1.5 text-left">Roll No</th>
                    <th className="border border-slate-400 p-1.5 text-left">Student Name</th>
                    <th className="border border-slate-400 p-1.5 text-left">Father&apos;s Name</th>
                    <th className="border border-slate-400 p-1.5 text-left">Class / Sec</th>
                    <th className="border border-slate-400 p-1.5 text-left">Mobile</th>
                    <th className="border border-slate-400 p-1.5 text-left">Address</th>
                  </tr>
                </thead>
                <tbody>
                  {filtered.map((stu, idx) => (
                    <tr key={stu.id}>
                      <td className="border border-slate-400 p-1.5 text-center font-mono">{idx + 1}</td>
                      <td className="border border-slate-400 p-1.5 font-mono whitespace-nowrap">{stu.rollNumber}</td>
                      <td className="border border-slate-400 p-1.5 font-semibold">{stu.name}</td>
                      <td className="border border-slate-400 p-1.5">{stu.fatherName || '—'}</td>
                      <td className="border border-slate-400 p-1.5 whitespace-nowrap">
                        {getClassLabel(stu.classId)} ({getSectionLabel(stu.classId, stu.sectionId)})
                      </td>
                      <td className="border border-slate-400 p-1.5 font-mono whitespace-nowrap">{stu.mobile || '—'}</td>
                      <td className="border border-slate-400 p-1.5">{stu.address || '—'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>

              <div className="mt-12 flex items-end justify-between text-xs">
                <p className="text-slate-500">Printed on: {formatDateDisplay(todayISO())}</p>
                <div className="text-center">
                  {school.profile.principalSignatureUrl && (
                    <img src={school.profile.principalSignatureUrl} alt="Principal Signature" className="h-12 mx-auto object-contain" />
                  )}
                  <div className="w-44 border-t border-slate-800 pt-1 font-semibold">
                    {school.profile.principalName} (Principal)
                  </div>
                </div>
              </div>
            </div>
          ) : (
            printLetterStudent && (
              <div className="print-sheet p-10 bg-white text-slate-900 border border-slate-300">
                <div className="flex items-center gap-5 border-b-2 border-blue-900 pb-5">
                  {school.profile.logoUrl && (
                    <img src={school.profile.logoUrl} alt="School Logo" className="w-20 h-20 object-contain" />
                  )}
                  <div className="flex-1 text-center">
                    <h1 className="text-2xl font-bold text-blue-950 uppercase">{school.profile.schoolName}</h1>
                    <p className="text-sm text-slate-600 mt-1">{school.profile.address}</p>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Contact: {school.profile.mobile} · {school.profile.email}
                    </p>
                  </div>
                </div>

                <h2 className="mt-8 text-center text-lg font-bold underline tracking-wide uppercase">
                  Student Admission Letter
                </h2>
                <p className="mt-2 text-center text-sm text-slate-600">{school.profile.sessionLabel}</p>

                <div className="mt-8 flex items-start justify-between gap-6">
                  <div className="space-y-3 text-sm flex-1">
                    <p><strong>Roll Number:</strong> <span className="font-mono">{printLetterStudent.rollNumber}</span></p>
                    <p><strong>Student Name:</strong> {printLetterStudent.name}</p>
                    <p><strong>Class & Section:</strong> {getClassLabel(printLetterStudent.classId)} — Section {getSectionLabel(printLetterStudent.classId, printLetterStudent.sectionId)}</p>
                    <p><strong>Father&apos;s Name:</strong> {printLetterStudent.fatherName || '—'}</p>
                    <p><strong>Mother&apos;s Name:</strong> {printLetterStudent.motherName || '—'}</p>
                    <p><strong>Contact Number:</strong> {printLetterStudent.mobile || '—'}</p>
                    <p><strong>Address:</strong> {printLetterStudent.address || '—'}</p>
                    <p><strong>Admission Date:</strong> {formatDateDisplay(printLetterStudent.admissionDate)}</p>
                  </div>
                  {printLetterStudent.photoUrl && (
                    <img src={printLetterStudent.photoUrl} alt={printLetterStudent.name} className="w-28 h-32 object-cover border border-slate-400" />
                  )}
                </div>

                <p className="mt-8 text-sm leading-relaxed text-slate-700">
                  This is to certify that <strong>{printLetterStudent.name}</strong> has been formally admitted to{' '}
                  <strong>{school.profile.schoolName}</strong> in <strong>{getClassLabel(printLetterStudent.classId)}</strong> (Section{' '}
                  {getSectionLabel(printLetterStudent.classId, printLetterStudent.sectionId)}) for {school.profile.sessionLabel}.
                </p>

                <div className="mt-20 flex items-end justify-between">
                  <div className="text-xs text-slate-500">
                    <p>Issued on: {formatDateDisplay(todayISO())}</p>
                  </div>
                  <div className="text-center">
                    {school.profile.principalSignatureUrl && (
                      <img src={school.profile.principalSignatureUrl} alt="Principal Signature" className="h-14 mx-auto object-contain" />
                    )}
                    <div className="w-48 border-t border-slate-800 pt-1 text-xs font-semibold">
                      {school.profile.principalName}
                      <br />
                      Principal
                    </div>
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

export function StudentPromotion({
  data,
  onPromoteStudents,
  onToast,
}: {
  data: SchoolWorkspaceData;
  onPromoteStudents: (studentIds: string[], targetClassId: string, targetSectionId: string) => void;
  onToast: (msg: string, type?: 'success' | 'error' | 'info' | 'warning') => void;
}) {
  const [search, setSearch] = useState('');
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [targetClassId, setTargetClassId] = useState(data.classes[data.classes.length - 1]?.id || '');
  const targetClass = data.classes.find((c) => c.id === targetClassId);
  const [targetSectionId, setTargetSectionId] = useState(targetClass?.sections[0]?.id || '');

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return data.students.filter((s) =>
      !q ? true : s.name.toLowerCase().includes(q) || s.rollNumber.toLowerCase().includes(q)
    );
  }, [data.students, search]);

  const toggleId = (id: string) => {
    setSelectedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const toggleAllVisible = () => {
    const allIds = filtered.map((s) => s.id);
    const allSelected = allIds.length > 0 && allIds.every((id) => selectedIds.includes(id));
    if (allSelected) {
      setSelectedIds((prev) => prev.filter((id) => !allIds.includes(id)));
    } else {
      setSelectedIds(Array.from(new Set([...selectedIds, ...allIds])));
    }
  };

  const handleBulkPromote = () => {
    if (selectedIds.length === 0) {
      onToast('Select at least one student to promote.', 'warning');
      return;
    }
    if (!targetClassId) {
      onToast('Please choose a target class.', 'error');
      return;
    }
    onPromoteStudents(selectedIds, targetClassId, targetSectionId || targetClass?.sections[0]?.id || '');
    setSelectedIds([]);
  };

  return (
    <div className="space-y-5">
      <div className={`${CARD_CLASS} p-5 grid grid-cols-1 md:grid-cols-12 gap-4 items-end`}>
        <div className="md:col-span-4">
          <label className={LABEL_CLASS}>Search Student</label>
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              className={`${INPUT_CLASS} pl-9`}
              placeholder="Roll number or name..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
        </div>
        <div className="md:col-span-3">
          <label className={LABEL_CLASS}>Promote To Class *</label>
          <select
            className={INPUT_CLASS}
            value={targetClassId}
            onChange={(e) => {
              setTargetClassId(e.target.value);
              const cls = data.classes.find((c) => c.id === e.target.value);
              setTargetSectionId(cls?.sections[0]?.id || '');
            }}
          >
            {data.classes.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </div>
        <div className="md:col-span-2">
          <label className={LABEL_CLASS}>New Section</label>
          <select
            className={INPUT_CLASS}
            value={targetSectionId}
            onChange={(e) => setTargetSectionId(e.target.value)}
          >
            {(targetClass?.sections || []).map((s) => (
              <option key={s.id} value={s.id}>
                Section {s.name}
              </option>
            ))}
          </select>
        </div>
        <div className="md:col-span-3">
          <button
            type="button"
            onClick={handleBulkPromote}
            className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-lg bg-blue-700 hover:bg-blue-800 text-white text-sm font-semibold cursor-pointer whitespace-nowrap"
          >
            Promote Selected ({selectedIds.length})
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      <div className={`${CARD_CLASS} overflow-hidden`}>
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-slate-50 dark:bg-slate-950/60 border-b border-slate-200 dark:border-slate-800 text-xs text-slate-500">
              <tr>
                <th className="py-3 px-4 w-10">
                  <input
                    type="checkbox"
                    checked={filtered.length > 0 && filtered.every((s) => selectedIds.includes(s.id))}
                    onChange={toggleAllVisible}
                    aria-label="Select all students"
                  />
                </th>
                <th className="py-3 px-4 font-semibold">Roll Number</th>
                <th className="py-3 px-4 font-semibold">Student Name</th>
                <th className="py-3 px-4 font-semibold">Current Class</th>
                <th className="py-3 px-4 font-semibold text-right">Quick Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
              {filtered.map((stu) => {
                const cls = data.classes.find((c) => c.id === stu.classId);
                const sec = cls?.sections.find((s) => s.id === stu.sectionId);
                return (
                  <tr key={stu.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                    <td className="py-3 px-4">
                      <input
                        type="checkbox"
                        checked={selectedIds.includes(stu.id)}
                        onChange={() => toggleId(stu.id)}
                        aria-label={`Select ${stu.name}`}
                      />
                    </td>
                    <td className="py-3 px-4 font-mono text-xs">{stu.rollNumber}</td>
                    <td className="py-3 px-4 font-semibold">{stu.name}</td>
                    <td className="py-3 px-4">
                      {cls?.name || 'Unassigned'} · Sec {sec?.name || '—'}
                    </td>
                    <td className="py-3 px-4 text-right">
                      <button
                        type="button"
                        onClick={() => {
                          if (!targetClassId) return;
                          onPromoteStudents(
                            [stu.id],
                            targetClassId,
                            targetSectionId || targetClass?.sections[0]?.id || ''
                          );
                        }}
                        className="text-xs font-semibold text-blue-700 dark:text-blue-400 hover:underline cursor-pointer"
                      >
                        Promote to {targetClass?.name || 'Target'}
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

export function StudentDocuments({
  data,
  onAddDocument,
  onDeleteDocument,
  onToast,
}: {
  data: SchoolWorkspaceData;
  onAddDocument: (studentId: string, docName: string, dataUrl: string, source: 'camera' | 'upload') => void;
  onDeleteDocument: (studentId: string, docId: string) => void;
  onToast: (msg: string, type?: 'success' | 'error' | 'info' | 'warning') => void;
}) {
  const [search, setSearch] = useState('');
  const [selectedId, setSelectedId] = useState(data.students[0]?.id || '');
  const [docName, setDocName] = useState('Aadhaar Card');
  const [cameraActive, setCameraActive] = useState(false);
  const [cameraError, setCameraError] = useState('');
  const [capturedUrl, setCapturedUrl] = useState('');
  const [capturedSource, setCapturedSource] = useState<'camera' | 'upload'>('camera');

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  const stopCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    setCameraActive(false);
  };

  useEffect(() => {
    return () => stopCamera();
  }, []);

  const filteredStudents = useMemo(() => {
    const q = search.trim().toLowerCase();
    return data.students.filter((s) =>
      !q ? true : s.name.toLowerCase().includes(q) || s.rollNumber.toLowerCase().includes(q)
    );
  }, [data.students, search]);

  const selectedStudent = data.students.find((s) => s.id === selectedId);

  const startCamera = async () => {
    setCameraError('');
    setCapturedUrl('');
    try {
      if (!navigator.mediaDevices?.getUserMedia) {
        setCameraError('Browser camera API is not available here. You can upload an image file instead.');
        return;
      }
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: 'environment' } },
      });
      streamRef.current = stream;
      setCameraActive(true);
      setTimeout(() => {
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          videoRef.current.play().catch(() => undefined);
        }
      }, 60);
    } catch {
      setCameraError('Camera permission denied or no camera detected. Please allow camera access or use Upload File.');
    }
  };

  const capturePhoto = () => {
    const video = videoRef.current;
    if (!video) return;
    const canvas = document.createElement('canvas');
    canvas.width = video.videoWidth || 1280;
    canvas.height = video.videoHeight || 720;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
    const dataUrl = canvas.toDataURL('image/jpeg', 0.85);
    setCapturedUrl(dataUrl);
    setCapturedSource('camera');
    stopCamera();
  };

  const handleFileFallback = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const res = await compressImageToDataUrl(file, 950 * 1024, 1280);
      setCapturedUrl(res.dataUrl);
      setCapturedSource('upload');
      stopCamera();
    } catch {
      onToast('Could not read document image.', 'error');
    }
  };

  const handleSaveDoc = () => {
    if (!selectedStudent) {
      onToast('Please select a student first.', 'warning');
      return;
    }
    if (!docName.trim()) {
      onToast('Please enter a document name.', 'warning');
      return;
    }
    if (!capturedUrl) {
      onToast('Capture or upload a document photo first.', 'warning');
      return;
    }
    onAddDocument(selectedStudent.id, docName.trim(), capturedUrl, capturedSource);
    setCapturedUrl('');
    onToast(`Uploaded "${docName.trim()}" for ${selectedStudent.name}.`, 'success');
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
      {/* Left: Search & Pick Student */}
      <div className={`${CARD_CLASS} p-5 lg:col-span-4 space-y-4`}>
        <h3 className="font-display font-semibold text-base text-slate-900 dark:text-white">
          Select Student
        </h3>
        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            className={`${INPUT_CLASS} pl-9`}
            placeholder="Search roll number or name..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <div className="max-h-80 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800 border border-slate-200 dark:border-slate-800 rounded-xl">
          {filteredStudents.map((stu) => {
            const cls = data.classes.find((c) => c.id === stu.classId);
            const active = stu.id === selectedId;
            return (
              <button
                key={stu.id}
                type="button"
                onClick={() => setSelectedId(stu.id)}
                className={`w-full text-left px-3.5 py-2.5 flex items-center justify-between gap-2 transition-colors cursor-pointer ${
                  active
                    ? 'bg-blue-50 dark:bg-blue-950/50 text-blue-900 dark:text-blue-100'
                    : 'hover:bg-slate-50 dark:hover:bg-slate-800/50'
                }`}
              >
                <div className="min-w-0">
                  <p className="text-sm font-semibold truncate">{stu.name}</p>
                  <p className="text-xs font-mono text-slate-500 dark:text-slate-400">
                    {stu.rollNumber} · {cls?.name || '—'}
                  </p>
                </div>
                <span className="text-xs text-slate-500 shrink-0">{stu.documents.length}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Right: Camera Capture & Documents */}
      <div className="lg:col-span-8 space-y-6">
        <div className={`${CARD_CLASS} p-5 space-y-4`}>
          {selectedStudent ? (
            <div className="flex items-center gap-3 pb-4 border-b border-slate-200 dark:border-slate-800">
              <Avatar src={selectedStudent.photoUrl} name={selectedStudent.name} size="md" />
              <div>
                <h3 className="font-display font-semibold text-base text-slate-900 dark:text-white">
                  {selectedStudent.name}
                </h3>
                <p className="text-xs font-mono text-slate-500 dark:text-slate-400">
                  Roll No: {selectedStudent.rollNumber} · Father: {selectedStudent.fatherName || '—'}
                </p>
              </div>
            </div>
          ) : (
            <p className="text-sm text-slate-500">Select a student from the left list.</p>
          )}

          <div>
            <label className={LABEL_CLASS}>Document Name *</label>
            <input
              className={INPUT_CLASS}
              value={docName}
              onChange={(e) => setDocName(e.target.value)}
              placeholder="e.g., Birth Certificate, Transfer Certificate, Aadhaar Card"
            />
          </div>

          <div className="flex flex-wrap gap-2.5">
            <button
              type="button"
              onClick={cameraActive ? stopCamera : startCamera}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-blue-700 hover:bg-blue-800 text-white text-sm font-semibold cursor-pointer"
            >
              <Camera className="w-4 h-4" />
              {cameraActive ? 'Close Camera' : 'Open Camera'}
            </button>
            <label className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg border border-slate-300 dark:border-slate-700 text-sm font-medium hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer">
              <Upload className="w-4 h-4" />
              Upload Image File
              <input type="file" accept="image/*" onChange={handleFileFallback} className="sr-only" />
            </label>
          </div>

          {cameraError && (
            <div className="rounded-lg border border-amber-200 dark:border-amber-900/60 bg-amber-50 dark:bg-amber-950/40 px-4 py-3 text-xs text-amber-800 dark:text-amber-200">
              {cameraError}
            </div>
          )}

          {cameraActive && (
            <div className="space-y-3">
              <div className="relative rounded-xl overflow-hidden bg-slate-950 border border-slate-700 aspect-video max-h-80 w-full flex items-center justify-center">
                <video ref={videoRef} playsInline muted className="w-full h-full object-contain" />
              </div>
              <button
                type="button"
                onClick={capturePhoto}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold cursor-pointer"
              >
                <Camera className="w-4 h-4" />
                Capture Document Photo
              </button>
            </div>
          )}

          {capturedUrl && (
            <div className="space-y-3">
              <div className="rounded-xl border border-slate-200 dark:border-slate-700 p-2 bg-slate-50 dark:bg-slate-950">
                <img src={capturedUrl} alt="Captured document preview" className="max-h-72 mx-auto rounded-lg object-contain" />
              </div>
              <div className="flex flex-wrap gap-2.5">
                <button
                  type="button"
                  onClick={handleSaveDoc}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-blue-700 hover:bg-blue-800 text-white text-sm font-semibold cursor-pointer"
                >
                  <Check className="w-4 h-4" />
                  Upload Document
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setCapturedUrl('');
                    if (capturedSource === 'camera') startCamera();
                  }}
                  className="px-4 py-2.5 rounded-lg border border-slate-300 dark:border-slate-700 text-sm font-medium cursor-pointer"
                >
                  Retake Photo
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Uploaded Documents List */}
        <div className={`${CARD_CLASS} p-5`}>
          <h4 className="font-display font-semibold text-base text-slate-900 dark:text-white mb-4">
            Uploaded Documents ({selectedStudent?.documents.length || 0})
          </h4>
          {!selectedStudent || selectedStudent.documents.length === 0 ? (
            <p className="text-sm text-slate-500 dark:text-slate-400">
              No documents uploaded for this student yet. Capture using camera or upload an image file above.
            </p>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {selectedStudent.documents.map((doc) => (
                <div
                  key={doc.id}
                  className="rounded-xl border border-slate-200 dark:border-slate-800 overflow-hidden bg-slate-50 dark:bg-slate-950"
                >
                  <img src={doc.imageDataUrl} alt={doc.name} className="w-full h-36 object-cover" />
                  <div className="p-3 flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-xs font-semibold truncate">{doc.name}</p>
                      <p className="text-[11px] text-slate-500">
                        {formatDateDisplay(doc.uploadedAt)} · {doc.source}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => onDeleteDocument(selectedStudent.id, doc.id)}
                      className="p-1.5 rounded-lg text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/60 cursor-pointer"
                      aria-label={`Delete ${doc.name}`}
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
