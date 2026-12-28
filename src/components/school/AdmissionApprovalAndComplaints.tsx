import React, { useMemo, useState } from 'react';
import {
  Bell,
  CheckCheck,
  CheckCircle2,
  Eye,
  MessageSquareWarning,
  Plus,
  Search,
  Trash2,
  UserCheck,
  XCircle,
} from 'lucide-react';
import {
  AdmissionRequest,
  ConfirmState,
  SchoolNotification,
  SchoolWorkspaceData,
  StudentComplaint,
} from '../../types';
import { formatDateDisplay, generateUid, todayISO } from '../../utils/helpers';
import {
  CARD_CLASS,
  EmptyState,
  INPUT_CLASS,
  LABEL_CLASS,
  Modal,
} from '../common/UI';

export function AdmissionApprovalModule({
  data,
  onApprove,
  onReject,
  onDelete,
}: {
  data: SchoolWorkspaceData;
  onApprove: (req: AdmissionRequest) => void;
  onReject: (req: AdmissionRequest) => void;
  onDelete: (req: AdmissionRequest) => void;
}) {
  const [filter, setFilter] = useState<'All' | 'Pending' | 'Approved' | 'Rejected'>('All');
  const [search, setSearch] = useState('');
  const [viewReq, setViewReq] = useState<AdmissionRequest | null>(null);

  const requests = data.admissionRequests || [];

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return requests.filter((r) => {
      if (filter !== 'All' && r.status !== filter) return false;
      if (!q) return true;
      return (
        r.studentName.toLowerCase().includes(q) ||
        r.fatherName.toLowerCase().includes(q) ||
        r.mobile.toLowerCase().includes(q)
      );
    });
  }, [requests, filter, search]);

  const getClassName = (id: string) => data.classes.find((c) => c.id === id)?.name || '—';

  return (
    <div className="space-y-4">
      <div className={`${CARD_CLASS} overflow-hidden`}>
        <div className="p-4 sm:p-5 border-b border-slate-200 dark:border-slate-800 flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              className={`${INPUT_CLASS} pl-9`}
              placeholder="Search student, father name, or mobile..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

          <div className="flex flex-wrap gap-1 p-1 rounded-lg bg-slate-100 dark:bg-slate-800">
            {(['All', 'Pending', 'Approved', 'Rejected'] as const).map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => setFilter(tab)}
                className={`px-3 py-1.5 rounded-md text-xs font-medium cursor-pointer whitespace-nowrap ${
                  filter === tab
                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                {tab}
              </button>
            ))}
          </div>
        </div>

        {filtered.length === 0 ? (
          <div className="p-6">
            <EmptyState
              title="No admission requests"
              description="Online admission requests submitted from your School Website will appear here for approval."
            />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-slate-50 dark:bg-slate-950/60 border-b border-slate-200 dark:border-slate-800 text-xs text-slate-500">
                <tr>
                  <th className="py-3 px-4 font-semibold">Student Name</th>
                  <th className="py-3 px-4 font-semibold">Class</th>
                  <th className="py-3 px-4 font-semibold">Parent & Mobile</th>
                  <th className="py-3 px-4 font-semibold">Submitted</th>
                  <th className="py-3 px-4 font-semibold">Status</th>
                  <th className="py-3 px-4 font-semibold text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                {filtered.map((r) => (
                  <tr key={r.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                    <td className="py-3 px-4">
                      <p className="font-semibold">{r.studentName}</p>
                      {r.assignedRollNumber && (
                        <p className="text-xs font-mono text-emerald-700 dark:text-emerald-400">
                          Roll: {r.assignedRollNumber}
                        </p>
                      )}
                    </td>
                    <td className="py-3 px-4">{getClassName(r.classId)}</td>
                    <td className="py-3 px-4">
                      <p className="text-xs font-medium">{r.fatherName || '—'}</p>
                      <p className="text-xs font-mono text-slate-500">{r.mobile}</p>
                    </td>
                    <td className="py-3 px-4 font-mono text-xs">{formatDateDisplay(r.submittedAt)}</td>
                    <td className="py-3 px-4">
                      <span
                        className={`text-xs font-semibold ${
                          r.status === 'Approved'
                            ? 'text-emerald-700 dark:text-emerald-400'
                            : r.status === 'Rejected'
                            ? 'text-rose-700 dark:text-rose-400'
                            : 'text-amber-700 dark:text-amber-400'
                        }`}
                      >
                        {r.status}
                      </span>
                    </td>
                    <td className="py-3 px-4">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          type="button"
                          onClick={() => setViewReq(r)}
                          title="View Details"
                          className="p-1.5 rounded-lg hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 cursor-pointer"
                        >
                          <Eye className="w-4 h-4" />
                        </button>
                        {r.status === 'Pending' && (
                          <>
                            <button
                              type="button"
                              onClick={() => onApprove(r)}
                              title="Approve & Create Student Record"
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold cursor-pointer whitespace-nowrap"
                            >
                              <CheckCircle2 className="w-3.5 h-3.5" />
                              Approve
                            </button>
                            <button
                              type="button"
                              onClick={() => onReject(r)}
                              title="Reject Request"
                              className="p-1.5 rounded-lg text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/60 cursor-pointer"
                            >
                              <XCircle className="w-4 h-4" />
                            </button>
                          </>
                        )}
                        <button
                          type="button"
                          onClick={() => onDelete(r)}
                          title="Delete Request"
                          className="p-1.5 rounded-lg text-slate-500 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/60 cursor-pointer"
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

      <Modal
        open={Boolean(viewReq)}
        title="Admission Request Details"
        subtitle={viewReq ? `Submitted ${formatDateDisplay(viewReq.submittedAt)}` : ''}
        onClose={() => setViewReq(null)}
        size="md"
      >
        {viewReq && (
          <div className="space-y-4 text-sm">
            <div className="grid grid-cols-2 gap-4">
              <div><p className="text-xs text-slate-500">Student Name</p><p className="font-semibold">{viewReq.studentName}</p></div>
              <div><p className="text-xs text-slate-500">Applying Class</p><p className="font-medium">{getClassName(viewReq.classId)}</p></div>
              <div><p className="text-xs text-slate-500">Father&apos;s Name</p><p>{viewReq.fatherName || '—'}</p></div>
              <div><p className="text-xs text-slate-500">Mother&apos;s Name</p><p>{viewReq.motherName || '—'}</p></div>
              <div><p className="text-xs text-slate-500">Mobile</p><p className="font-mono">{viewReq.mobile}</p></div>
              <div><p className="text-xs text-slate-500">Email</p><p className="break-all">{viewReq.email || '—'}</p></div>
              <div><p className="text-xs text-slate-500">Previous School</p><p>{viewReq.previousSchool || '—'}</p></div>
              <div><p className="text-xs text-slate-500">Status</p><p className="font-semibold">{viewReq.status}</p></div>
              <div className="col-span-2"><p className="text-xs text-slate-500">Address</p><p>{viewReq.address || '—'}</p></div>
            </div>
            {viewReq.status === 'Pending' && (
              <div className="pt-3 border-t border-slate-200 dark:border-slate-800 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => {
                    onReject(viewReq);
                    setViewReq(null);
                  }}
                  className="px-4 py-2 rounded-lg border border-rose-300 text-rose-700 dark:text-rose-400 text-xs font-semibold cursor-pointer"
                >
                  Reject
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onApprove(viewReq);
                    setViewReq(null);
                  }}
                  className="px-4 py-2 rounded-lg bg-emerald-600 text-white text-xs font-semibold cursor-pointer"
                >
                  Approve & Admit Student
                </button>
              </div>
            )}
          </div>
        )}
      </Modal>
    </div>
  );
}

export function ComplaintsModule({
  data,
  onAddComplaint,
  onUpdateStatus,
  onDeleteComplaint,
  onToast,
  onConfirm,
}: {
  data: SchoolWorkspaceData;
  onAddComplaint: (complaint: StudentComplaint) => void;
  onUpdateStatus: (id: string, status: StudentComplaint['status']) => void;
  onDeleteComplaint: (id: string) => void;
  onToast: (msg: string, type?: 'success' | 'error' | 'info' | 'warning') => void;
  onConfirm: (cfg: ConfirmState) => void;
}) {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'All' | StudentComplaint['status']>('All');
  const [viewCmp, setViewCmp] = useState<StudentComplaint | null>(null);
  const [addOpen, setAddOpen] = useState(false);

  // Add complaint modal state — enforces searching & selecting a student first
  const [stuQuery, setStuQuery] = useState('');
  const [selectedStuId, setSelectedStuId] = useState('');
  const [category, setCategory] = useState<StudentComplaint['category']>('Academic');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [submittedBy, setSubmittedBy] = useState('');

  const complaints = data.complaints || [];

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return complaints.filter((c) => {
      if (statusFilter !== 'All' && c.status !== statusFilter) return false;
      if (!q) return true;
      return (
        c.studentName.toLowerCase().includes(q) ||
        c.rollNumber.toLowerCase().includes(q) ||
        c.subject.toLowerCase().includes(q) ||
        c.classTeacherName.toLowerCase().includes(q)
      );
    });
  }, [complaints, search, statusFilter]);

  const stuMatches = useMemo(() => {
    const q = stuQuery.trim().toLowerCase();
    return data.students.filter((s) =>
      !q ? true : s.name.toLowerCase().includes(q) || s.rollNumber.toLowerCase().includes(q)
    );
  }, [data.students, stuQuery]);

  const selectedStu = data.students.find((s) => s.id === selectedStuId);
  const selectedCls = selectedStu ? data.classes.find((c) => c.id === selectedStu.classId) : undefined;
  const selectedSec = selectedCls?.sections.find((s) => s.id === selectedStu?.sectionId);
  const assignedTeacher = selectedSec?.classTeacherId
    ? data.teachers.find((t) => t.id === selectedSec.classTeacherId)
    : undefined;

  const handleSubmitNew = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedStu) {
      onToast('Please search and select a student first.', 'warning');
      return;
    }
    const cmp: StudentComplaint = {
      id: generateUid('cmp'),
      studentId: selectedStu.id,
      rollNumber: selectedStu.rollNumber,
      studentName: selectedStu.name,
      classId: selectedStu.classId,
      className: selectedCls?.name || 'Unassigned',
      sectionId: selectedStu.sectionId,
      sectionName: selectedSec?.name || '—',
      classTeacherId: assignedTeacher?.id,
      classTeacherName: assignedTeacher?.name || 'Not Assigned',
      category,
      subject: subject.trim(),
      message: message.trim(),
      submittedBy: submittedBy.trim() || 'School Office',
      submittedAt: todayISO(),
      status: 'Open',
    };
    onAddComplaint(cmp);
    setAddOpen(false);
    setSelectedStuId('');
    setSubject('');
    setMessage('');
    setSubmittedBy('');
    onToast(
      assignedTeacher
        ? `Complaint saved & notified Class Teacher ${assignedTeacher.name}.`
        : 'Complaint saved & notified School Admin.',
      'success'
    );
  };

  return (
    <div className="space-y-4">
      <div className={`${CARD_CLASS} overflow-hidden`}>
        <div className="p-4 sm:p-5 border-b border-slate-200 dark:border-slate-800 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              className={`${INPUT_CLASS} pl-9`}
              placeholder="Search student, roll no, subject, or class teacher..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="flex gap-1 p-1 rounded-lg bg-slate-100 dark:bg-slate-800">
              {(['All', 'Open', 'In Review', 'Resolved'] as const).map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => setStatusFilter(s)}
                  className={`px-2.5 py-1.5 rounded-md text-xs font-medium cursor-pointer ${
                    statusFilter === s
                      ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                      : 'text-slate-600 dark:text-slate-400'
                  }`}
                >
                  {s}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() => setAddOpen(true)}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-violet-700 hover:bg-violet-800 text-white text-xs font-semibold cursor-pointer whitespace-nowrap"
            >
              <Plus className="w-3.5 h-3.5" />
              New Complaint
            </button>
          </div>
        </div>

        {filtered.length === 0 ? (
          <div className="p-6">
            <EmptyState
              title="No complaints found"
              description="Complaints submitted from your School Website or logged here will appear with their assigned class teacher."
              actionLabel="Log Complaint"
              onAction={() => setAddOpen(true)}
            />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-slate-50 dark:bg-slate-950/60 border-b border-slate-200 dark:border-slate-800 text-xs text-slate-500">
                <tr>
                  <th className="py-3 px-4">Student & Class</th>
                  <th className="py-3 px-4">Complaint Subject</th>
                  <th className="py-3 px-4">Class Teacher Notified</th>
                  <th className="py-3 px-4">Date</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                {filtered.map((c) => (
                  <tr key={c.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                    <td className="py-3 px-4">
                      <p className="font-semibold">{c.studentName}</p>
                      <p className="text-xs font-mono text-slate-500">
                        {c.rollNumber} · {c.className}-{c.sectionName}
                      </p>
                    </td>
                    <td className="py-3 px-4">
                      <p className="font-medium truncate max-w-xs">{c.subject}</p>
                      <p className="text-xs text-slate-500">{c.category}</p>
                    </td>
                    <td className="py-3 px-4 text-xs font-medium text-blue-700 dark:text-blue-400">
                      {c.classTeacherName}
                    </td>
                    <td className="py-3 px-4 font-mono text-xs">{formatDateDisplay(c.submittedAt)}</td>
                    <td className="py-3 px-4">
                      <select
                        className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-2.5 py-1 text-xs font-medium"
                        value={c.status}
                        onChange={(e) => onUpdateStatus(c.id, e.target.value as StudentComplaint['status'])}
                      >
                        <option value="Open">Open</option>
                        <option value="In Review">In Review</option>
                        <option value="Resolved">Resolved</option>
                      </select>
                    </td>
                    <td className="py-3 px-4 text-right">
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => setViewCmp(c)}
                          className="p-1.5 rounded-lg hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 cursor-pointer"
                        >
                          <Eye className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            onConfirm({
                              title: 'Delete Complaint?',
                              description: `Remove complaint "${c.subject}" for ${c.studentName}?`,
                              confirmLabel: 'Delete',
                              danger: true,
                              onConfirm: () => {
                                onDeleteComplaint(c.id);
                                onToast('Complaint deleted.', 'info');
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

      {/* View Complaint Modal */}
      <Modal
        open={Boolean(viewCmp)}
        title={viewCmp?.subject || 'Complaint Details'}
        subtitle={viewCmp ? `${viewCmp.studentName} (${viewCmp.className}-${viewCmp.sectionName})` : ''}
        onClose={() => setViewCmp(null)}
        size="md"
      >
        {viewCmp && (
          <div className="space-y-4 text-sm">
            <div className="grid grid-cols-2 gap-3 text-xs">
              <div><span className="text-slate-500">Roll Number</span><p className="font-mono font-semibold">{viewCmp.rollNumber}</p></div>
              <div><span className="text-slate-500">Category</span><p className="font-semibold">{viewCmp.category}</p></div>
              <div><span className="text-slate-500">Submitted By</span><p>{viewCmp.submittedBy}</p></div>
              <div><span className="text-slate-500">Class Teacher Notified</span><p className="font-semibold text-blue-700 dark:text-blue-400">{viewCmp.classTeacherName}</p></div>
            </div>
            <div className="rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 p-4 leading-relaxed">
              {viewCmp.message}
            </div>
          </div>
        )}
      </Modal>

      {/* Add Complaint Modal (Student-first selection) */}
      <Modal
        open={addOpen}
        title="Log Student Complaint"
        subtitle="Search and select a student to automatically notify their Class Teacher"
        onClose={() => setAddOpen(false)}
        size="lg"
      >
        <form onSubmit={handleSubmitNew} className="space-y-4">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              className={`${INPUT_CLASS} pl-9`}
              placeholder="Search student by roll number or name..."
              value={stuQuery}
              onChange={(e) => setStuQuery(e.target.value)}
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-40 overflow-y-auto">
            {stuMatches.map((s) => {
              const cls = data.classes.find((c) => c.id === s.classId);
              return (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => setSelectedStuId(s.id)}
                  className={`text-left p-2.5 rounded-lg border text-xs cursor-pointer ${
                    s.id === selectedStuId
                      ? 'border-blue-600 bg-blue-50 dark:bg-blue-950/50'
                      : 'border-slate-200 dark:border-slate-800'
                  }`}
                >
                  <p className="font-semibold">{s.name}</p>
                  <p className="font-mono text-slate-500">{s.rollNumber} · {cls?.name || '—'}</p>
                </button>
              );
            })}
          </div>

          {selectedStu && (
            <div className="p-3 rounded-lg bg-blue-50 dark:bg-blue-950/40 border border-blue-200 dark:border-blue-900/60 text-xs flex items-center gap-2">
              <UserCheck className="w-4 h-4 text-blue-700 dark:text-blue-400 shrink-0" />
              <span>
                Will notify <strong>School Admin</strong> &amp; Class Teacher{' '}
                <strong>{assignedTeacher?.name || 'Not Assigned'}</strong> ({selectedCls?.name}-{selectedSec?.name})
              </span>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className={LABEL_CLASS}>Category</label>
              <select className={INPUT_CLASS} value={category} onChange={(e) => setCategory(e.target.value as StudentComplaint['category'])}>
                <option value="Academic">Academic</option>
                <option value="Discipline">Discipline</option>
                <option value="Transport">Transport</option>
                <option value="Fee / Office">Fee / Office</option>
                <option value="Bullying / Safety">Bullying / Safety</option>
                <option value="Other">Other</option>
              </select>
            </div>
            <div>
              <label className={LABEL_CLASS}>Submitted By</label>
              <input className={INPUT_CLASS} value={submittedBy} onChange={(e) => setSubmittedBy(e.target.value)} placeholder="Parent / Office" />
            </div>
            <div className="sm:col-span-2">
              <label className={LABEL_CLASS}>Subject *</label>
              <input className={INPUT_CLASS} value={subject} onChange={(e) => setSubject(e.target.value)} required disabled={!selectedStu} />
            </div>
            <div className="sm:col-span-2">
              <label className={LABEL_CLASS}>Message *</label>
              <textarea rows={3} className={INPUT_CLASS} value={message} onChange={(e) => setMessage(e.target.value)} required disabled={!selectedStu} />
            </div>
          </div>

          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setAddOpen(false)} className="px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-medium cursor-pointer">
              Cancel
            </button>
            <button
              type="submit"
              disabled={!selectedStu}
              className="px-5 py-2 rounded-lg bg-violet-700 hover:bg-violet-800 disabled:opacity-50 text-white text-xs font-semibold cursor-pointer"
            >
              Submit Complaint
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

export function NotificationsModule({
  data,
  onMarkRead,
  onMarkAllRead,
  onDeleteNotification,
  onOpenAdmissionApproval,
  onOpenComplaints,
}: {
  data: SchoolWorkspaceData;
  onMarkRead: (id: string) => void;
  onMarkAllRead: () => void;
  onDeleteNotification: (id: string) => void;
  onOpenAdmissionApproval: () => void;
  onOpenComplaints: () => void;
}) {
  const [tab, setTab] = useState<'all' | 'admin' | 'teacher'>('all');
  const [teacherIdFilter, setTeacherIdFilter] = useState(data.teachers[0]?.id || '');

  const list = data.notifications || [];

  const filtered = useMemo(() => {
    return list.filter((n) => {
      if (tab === 'admin') return n.targetRole === 'admin' || n.targetRole === 'both';
      if (tab === 'teacher') {
        const isTeacherAlert = n.targetRole === 'teacher' || n.targetRole === 'both';
        if (!isTeacherAlert) return false;
        if (!teacherIdFilter) return true;
        return n.targetTeacherId === teacherIdFilter;
      }
      return true;
    });
  }, [list, tab, teacherIdFilter]);

  return (
    <div className="space-y-4">
      <div className={`${CARD_CLASS} p-4 sm:p-5 flex flex-wrap items-center justify-between gap-3`}>
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex gap-1 p-1 rounded-lg bg-slate-100 dark:bg-slate-800">
            {[
              { id: 'all', label: `All (${list.length})` },
              { id: 'admin', label: 'Admin Alerts' },
              { id: 'teacher', label: 'Class Teacher Inbox' },
            ].map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id as 'all' | 'admin' | 'teacher')}
                className={`px-3 py-1.5 rounded-md text-xs font-medium cursor-pointer whitespace-nowrap ${
                  tab === item.id
                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>

          {tab === 'teacher' && (
            <select
              className={`${INPUT_CLASS} py-1.5 text-xs w-auto min-w-44`}
              value={teacherIdFilter}
              onChange={(e) => setTeacherIdFilter(e.target.value)}
            >
              <option value="">All Class Teachers</option>
              {data.teachers.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.name} ({t.subject})
                </option>
              ))}
            </select>
          )}
        </div>

        <button
          type="button"
          onClick={onMarkAllRead}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-semibold hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer whitespace-nowrap"
        >
          <CheckCheck className="w-4 h-4" />
          Mark All Read
        </button>
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          title="No notifications in this view"
          description={
            tab === 'teacher'
              ? 'When a student complaint is submitted for this teacher’s class, it will appear in their notification inbox automatically.'
              : 'Admission form requests and student complaints from your School Website appear here in real time.'
          }
        />
      ) : (
        <div className="space-y-3">
          {filtered.map((n: SchoolNotification) => (
            <div
              key={n.id}
              className={`${CARD_CLASS} p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${
                !n.read ? 'border-blue-300 dark:border-blue-800 bg-blue-50/30 dark:bg-blue-950/20' : ''
              }`}
            >
              <div className="flex items-start gap-3 min-w-0">
                <div
                  className={`p-2 rounded-lg shrink-0 ${
                    n.type === 'complaint'
                      ? 'bg-violet-100 dark:bg-violet-950/60 text-violet-700 dark:text-violet-300'
                      : 'bg-blue-100 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300'
                  }`}
                >
                  {n.type === 'complaint' ? (
                    <MessageSquareWarning className="w-4 h-4" />
                  ) : (
                    <Bell className="w-4 h-4" />
                  )}
                </div>
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="text-sm font-semibold text-slate-900 dark:text-white">{n.title}</p>
                    {!n.read && (
                      <span className="text-[11px] font-semibold text-blue-700 dark:text-blue-400">
                        · Unread
                      </span>
                    )}
                  </div>
                  <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 mt-1">
                    {n.message}
                  </p>
                  <p className="text-[11px] text-slate-500 mt-1.5 font-mono">
                    {formatDateDisplay(n.createdAt)} · Sent to:{' '}
                    {n.targetRole === 'both'
                      ? `School Admin & ${n.targetTeacherName || 'Class Teacher'}`
                      : n.targetRole === 'teacher'
                      ? `Class Teacher: ${n.targetTeacherName || 'Assigned Teacher'}`
                      : 'School Admin'}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                {n.type === 'admission' && (
                  <button
                    type="button"
                    onClick={() => {
                      onMarkRead(n.id);
                      onOpenAdmissionApproval();
                    }}
                    className="px-3 py-1.5 rounded-lg bg-blue-700 hover:bg-blue-800 text-white text-xs font-semibold cursor-pointer whitespace-nowrap"
                  >
                    Review Request
                  </button>
                )}
                {n.type === 'complaint' && (
                  <button
                    type="button"
                    onClick={() => {
                      onMarkRead(n.id);
                      onOpenComplaints();
                    }}
                    className="px-3 py-1.5 rounded-lg bg-violet-700 hover:bg-violet-800 text-white text-xs font-semibold cursor-pointer whitespace-nowrap"
                  >
                    Open Complaint
                  </button>
                )}
                {!n.read && (
                  <button
                    type="button"
                    onClick={() => onMarkRead(n.id)}
                    className="px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 text-xs cursor-pointer whitespace-nowrap"
                  >
                    Mark Read
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => onDeleteNotification(n.id)}
                  className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 cursor-pointer"
                  aria-label="Delete notification"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
