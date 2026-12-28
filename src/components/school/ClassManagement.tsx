import React, { useState } from 'react';
import { Edit3, Plus, Trash2, Users } from 'lucide-react';
import { ConfirmState, SchoolClass, SchoolWorkspaceData } from '../../types';
import { formatINR, generateUid } from '../../utils/helpers';
import { CARD_CLASS, EmptyState, INPUT_CLASS, LABEL_CLASS, Modal } from '../common/UI';

export function ClassManagement({
  data,
  onUpdateData,
  onToast,
  onConfirm,
}: {
  data: SchoolWorkspaceData;
  onUpdateData: (updater: (prev: SchoolWorkspaceData) => SchoolWorkspaceData) => void;
  onToast: (msg: string, type?: 'success' | 'error' | 'info' | 'warning') => void;
  onConfirm: (cfg: ConfirmState) => void;
}) {
  const [className, setClassName] = useState('');
  const [sessionFee, setSessionFee] = useState('15000');

  const [secClassId, setSecClassId] = useState(data.classes[0]?.id || '');
  const [secName, setSecName] = useState('');
  const [secTeacherId, setSecTeacherId] = useState('');

  const [editingClass, setEditingClass] = useState<SchoolClass | null>(null);
  const [editClassName, setEditClassName] = useState('');
  const [editClassFee, setEditClassFee] = useState('');

  const [editingSec, setEditingSec] = useState<{
    classId: string;
    sectionId: string;
    name: string;
    teacherId: string;
  } | null>(null);

  const [viewRoster, setViewRoster] = useState<{ classId: string; sectionId?: string } | null>(null);

  const handleAddClass = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = className.trim();
    if (!clean) return;
    if (data.classes.some((c) => c.name.toLowerCase() === clean.toLowerCase())) {
      onToast(`Class "${clean}" already exists. Duplicates are prevented.`, 'warning');
      return;
    }
    const newId = generateUid('cls');
    onUpdateData((prev) => ({
      ...prev,
      classes: [
        ...prev.classes,
        {
          id: newId,
          name: clean,
          defaultSessionFee: Number(sessionFee) || 0,
          sections: [{ id: generateUid('sec'), name: 'A' }],
        },
      ],
    }));
    setClassName('');
    if (!secClassId) setSecClassId(newId);
    onToast(`Added ${clean} with default Section A.`, 'success');
  };

  const handleAddSection = (e: React.FormEvent) => {
    e.preventDefault();
    const targetId = secClassId || data.classes[0]?.id;
    const clean = secName.trim().toUpperCase();
    if (!targetId || !clean) return;
    const cls = data.classes.find((c) => c.id === targetId);
    if (!cls) return;
    if (cls.sections.some((s) => s.name.toLowerCase() === clean.toLowerCase())) {
      onToast(`Section "${clean}" already exists in ${cls.name}.`, 'warning');
      return;
    }
    onUpdateData((prev) => ({
      ...prev,
      classes: prev.classes.map((c) =>
        c.id === targetId
          ? {
              ...c,
              sections: [
                ...c.sections,
                { id: generateUid('sec'), name: clean, classTeacherId: secTeacherId || undefined },
              ],
            }
          : c
      ),
    }));
    setSecName('');
    setSecTeacherId('');
    onToast(`Added Section ${clean} to ${cls.name}.`, 'success');
  };

  const handleSaveClassEdit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingClass) return;
    const clean = editClassName.trim();
    if (!clean) return;
    if (
      data.classes.some(
        (c) => c.id !== editingClass.id && c.name.toLowerCase() === clean.toLowerCase()
      )
    ) {
      onToast(`Another class named "${clean}" already exists.`, 'warning');
      return;
    }
    onUpdateData((prev) => ({
      ...prev,
      classes: prev.classes.map((c) =>
        c.id === editingClass.id
          ? { ...c, name: clean, defaultSessionFee: Number(editClassFee) || 0 }
          : c
      ),
    }));
    setEditingClass(null);
    onToast('Class updated.', 'success');
  };

  const handleDeleteClass = (cls: SchoolClass) => {
    const count = data.students.filter((s) => s.classId === cls.id).length;
    onConfirm({
      title: `Delete ${cls.name}?`,
      description:
        count > 0
          ? `There are ${count} student(s) currently in ${cls.name}. Deleting it will leave them unassigned until promoted.`
          : `This will permanently remove ${cls.name} and all its sections.`,
      confirmLabel: 'Delete Class',
      danger: true,
      onConfirm: () => {
        onUpdateData((prev) => ({
          ...prev,
          classes: prev.classes.filter((c) => c.id !== cls.id),
        }));
        onToast(`${cls.name} deleted.`, 'info');
      },
    });
  };

  const handleSaveSecEdit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingSec) return;
    const clean = editingSec.name.trim().toUpperCase();
    const cls = data.classes.find((c) => c.id === editingSec.classId);
    if (!cls || !clean) return;
    if (
      cls.sections.some(
        (s) => s.id !== editingSec.sectionId && s.name.toLowerCase() === clean.toLowerCase()
      )
    ) {
      onToast(`Section "${clean}" already exists in ${cls.name}.`, 'warning');
      return;
    }
    onUpdateData((prev) => ({
      ...prev,
      classes: prev.classes.map((c) =>
        c.id === editingSec.classId
          ? {
              ...c,
              sections: c.sections.map((s) =>
                s.id === editingSec.sectionId
                  ? { ...s, name: clean, classTeacherId: editingSec.teacherId || undefined }
                  : s
              ),
            }
          : c
      ),
    }));
    setEditingSec(null);
    onToast('Section updated.', 'success');
  };

  const handleDeleteSection = (cls: SchoolClass, secId: string, name: string) => {
    onConfirm({
      title: `Delete Section ${name} from ${cls.name}?`,
      description: 'This removes the section entry. Existing students can be reassigned via Promotion.',
      confirmLabel: 'Delete Section',
      danger: true,
      onConfirm: () => {
        onUpdateData((prev) => ({
          ...prev,
          classes: prev.classes.map((c) =>
            c.id === cls.id ? { ...c, sections: c.sections.filter((s) => s.id !== secId) } : c
          ),
        }));
        onToast(`Section ${name} removed.`, 'info');
      },
    });
  };

  const rosterStudents = viewRoster
    ? data.students.filter(
        (s) =>
          s.classId === viewRoster.classId &&
          (!viewRoster.sectionId || s.sectionId === viewRoster.sectionId)
      )
    : [];

  const rosterClass = viewRoster ? data.classes.find((c) => c.id === viewRoster.classId) : null;
  const rosterSection =
    rosterClass && viewRoster?.sectionId
      ? rosterClass.sections.find((s) => s.id === viewRoster.sectionId)
      : null;

  return (
    <div className="space-y-6">
      {/* Forms Row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <form onSubmit={handleAddClass} className={`${CARD_CLASS} p-5 space-y-4`}>
          <div>
            <h2 className="font-display font-semibold text-base text-slate-900 dark:text-white">
              Add New Class
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Unlimited classes allowed. Duplicate class names are blocked.
            </p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className={LABEL_CLASS}>Class Name *</label>
              <input
                className={INPUT_CLASS}
                value={className}
                onChange={(e) => setClassName(e.target.value)}
                placeholder="e.g., Class 11 Science"
                required
              />
            </div>
            <div>
              <label className={LABEL_CLASS}>Default Session Fee (₹)</label>
              <input
                type="number"
                className={`${INPUT_CLASS} font-mono`}
                value={sessionFee}
                onChange={(e) => setSessionFee(e.target.value)}
                min={0}
              />
            </div>
          </div>
          <button
            type="submit"
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-blue-700 hover:bg-blue-800 text-white text-sm font-semibold cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            Add Class
          </button>
        </form>

        <form onSubmit={handleAddSection} className={`${CARD_CLASS} p-5 space-y-4`}>
          <div>
            <h2 className="font-display font-semibold text-base text-slate-900 dark:text-white">
              Add Section & Assign Teacher
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Add unlimited sections to any class and link a class teacher.
            </p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className={LABEL_CLASS}>Select Class *</label>
              <select
                className={INPUT_CLASS}
                value={secClassId || data.classes[0]?.id || ''}
                onChange={(e) => setSecClassId(e.target.value)}
                required
              >
                {data.classes.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className={LABEL_CLASS}>Section Name *</label>
              <input
                className={INPUT_CLASS}
                value={secName}
                onChange={(e) => setSecName(e.target.value)}
                placeholder="e.g., C"
                required
              />
            </div>
            <div>
              <label className={LABEL_CLASS}>Class Teacher</label>
              <select
                className={INPUT_CLASS}
                value={secTeacherId}
                onChange={(e) => setSecTeacherId(e.target.value)}
              >
                <option value="">Not assigned</option>
                {data.teachers.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <button
            type="submit"
            disabled={data.classes.length === 0}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-violet-700 hover:bg-violet-800 disabled:opacity-50 text-white text-sm font-semibold cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            Add Section
          </button>
        </form>
      </div>

      {/* Class Records */}
      {data.classes.length === 0 ? (
        <EmptyState
          title="No classes added yet"
          description="Use the form above to add your first class and section."
        />
      ) : (
        <div className="space-y-4">
          {data.classes.map((cls) => {
            const totalStudents = data.students.filter((s) => s.classId === cls.id).length;
            return (
              <div key={cls.id} className={`${CARD_CLASS} overflow-hidden`}>
                <div className="p-4 sm:p-5 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h3 className="font-display font-semibold text-base text-slate-900 dark:text-white">
                      {cls.name}
                    </h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 tabular-nums">
                      {cls.sections.length} section(s) · {totalStudents} student(s) · Session fee {formatINR(cls.defaultSessionFee)}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setViewRoster({ classId: cls.id })}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                    >
                      <Users className="w-3.5 h-3.5" />
                      View Students
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setEditingClass(cls);
                        setEditClassName(cls.name);
                        setEditClassFee(String(cls.defaultSessionFee));
                      }}
                      className="p-1.5 rounded-lg text-blue-700 dark:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-950/60 cursor-pointer"
                      aria-label={`Edit ${cls.name}`}
                    >
                      <Edit3 className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteClass(cls)}
                      className="p-1.5 rounded-lg text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/60 cursor-pointer"
                      aria-label={`Delete ${cls.name}`}
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                <div className="divide-y divide-slate-100 dark:divide-slate-800/80">
                  {cls.sections.map((sec) => {
                    const teacher = data.teachers.find((t) => t.id === sec.classTeacherId);
                    const secCount = data.students.filter(
                      (s) => s.classId === cls.id && s.sectionId === sec.id
                    ).length;
                    return (
                      <div
                        key={sec.id}
                        className="px-4 sm:px-5 py-3 flex flex-wrap items-center justify-between gap-3 text-sm"
                      >
                        <div className="flex flex-wrap items-center gap-x-6 gap-y-1">
                          <span className="font-semibold text-slate-800 dark:text-slate-100">
                            Section {sec.name}
                          </span>
                          <span className="text-xs text-slate-500 dark:text-slate-400">
                            Class Teacher: {teacher ? teacher.name : 'Unassigned'}
                          </span>
                          <span className="text-xs font-mono text-slate-500 dark:text-slate-400 tabular-nums">
                            {secCount} student(s)
                          </span>
                        </div>
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => setViewRoster({ classId: cls.id, sectionId: sec.id })}
                            className="text-xs font-medium text-blue-700 dark:text-blue-400 hover:underline px-2 py-1 cursor-pointer"
                          >
                            Roster
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              setEditingSec({
                                classId: cls.id,
                                sectionId: sec.id,
                                name: sec.name,
                                teacherId: sec.classTeacherId || '',
                              })
                            }
                            className="p-1.5 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteSection(cls, sec.id, sec.name)}
                            className="p-1.5 rounded-lg text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/60 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Edit Class Modal */}
      <Modal open={Boolean(editingClass)} title="Edit Class" onClose={() => setEditingClass(null)} size="sm">
        <form onSubmit={handleSaveClassEdit} className="space-y-4">
          <div>
            <label className={LABEL_CLASS}>Class Name</label>
            <input className={INPUT_CLASS} value={editClassName} onChange={(e) => setEditClassName(e.target.value)} required />
          </div>
          <div>
            <label className={LABEL_CLASS}>Default Session Fee (₹)</label>
            <input type="number" className={`${INPUT_CLASS} font-mono`} value={editClassFee} onChange={(e) => setEditClassFee(e.target.value)} min={0} />
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setEditingClass(null)} className="px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-sm">
              Cancel
            </button>
            <button type="submit" className="px-4 py-2 rounded-lg bg-blue-700 text-white text-sm font-semibold">
              Save
            </button>
          </div>
        </form>
      </Modal>

      {/* Edit Section Modal */}
      <Modal open={Boolean(editingSec)} title="Edit Section" onClose={() => setEditingSec(null)} size="sm">
        {editingSec && (
          <form onSubmit={handleSaveSecEdit} className="space-y-4">
            <div>
              <label className={LABEL_CLASS}>Section Name</label>
              <input
                className={INPUT_CLASS}
                value={editingSec.name}
                onChange={(e) => setEditingSec((p) => (p ? { ...p, name: e.target.value } : p))}
                required
              />
            </div>
            <div>
              <label className={LABEL_CLASS}>Class Teacher</label>
              <select
                className={INPUT_CLASS}
                value={editingSec.teacherId}
                onChange={(e) => setEditingSec((p) => (p ? { ...p, teacherId: e.target.value } : p))}
              >
                <option value="">Unassigned</option>
                {data.teachers.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name}
                  </option>
                ))}
              </select>
            </div>
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setEditingSec(null)} className="px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-sm">
                Cancel
              </button>
              <button type="submit" className="px-4 py-2 rounded-lg bg-violet-700 text-white text-sm font-semibold">
                Save Section
              </button>
            </div>
          </form>
        )}
      </Modal>

      {/* View Roster Modal */}
      <Modal
        open={Boolean(viewRoster)}
        title={
          rosterClass
            ? `${rosterClass.name}${rosterSection ? ` · Section ${rosterSection.name}` : ''} Students`
            : 'Class Students'
        }
        subtitle={`${rosterStudents.length} student(s) enrolled`}
        onClose={() => setViewRoster(null)}
        size="md"
      >
        {rosterStudents.length === 0 ? (
          <p className="text-sm text-slate-500 text-center py-6">No students enrolled here yet.</p>
        ) : (
          <div className="divide-y divide-slate-200 dark:divide-slate-800">
            {rosterStudents.map((stu) => {
              const sec = rosterClass?.sections.find((s) => s.id === stu.sectionId);
              return (
                <div key={stu.id} className="py-2.5 flex items-center justify-between text-sm">
                  <div>
                    <p className="font-medium text-slate-900 dark:text-white">{stu.name}</p>
                    <p className="text-xs text-slate-500">Father: {stu.fatherName || '—'}</p>
                  </div>
                  <div className="text-right font-mono text-xs">
                    <p>{stu.rollNumber}</p>
                    <p className="text-slate-500">Sec {sec?.name || '—'}</p>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </Modal>
    </div>
  );
}
