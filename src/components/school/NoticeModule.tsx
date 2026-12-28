import React, { useState } from 'react';
import { Megaphone, Plus, Trash2, Edit3 } from 'lucide-react';
import { ConfirmState, SchoolNotice, SchoolWorkspaceData } from '../../types';
import { formatDateDisplay, generateUid, todayISO } from '../../utils/helpers';
import { CARD_CLASS, EmptyState, INPUT_CLASS, LABEL_CLASS, Modal } from '../common/UI';

export function NoticeModule({
  data,
  creatorRole = 'admin',
  creatorName = 'School Admin',
  onAddNotice,
  onUpdateNotice,
  onDeleteNotice,
  onToast,
  onConfirm,
}: {
  data: SchoolWorkspaceData;
  creatorRole?: 'admin' | 'principal';
  creatorName?: string;
  onAddNotice: (notice: SchoolNotice) => void;
  onUpdateNotice: (notice: SchoolNotice) => void;
  onDeleteNotice: (id: string) => void;
  onToast: (msg: string, type?: 'success' | 'error' | 'info' | 'warning') => void;
  onConfirm: (cfg: ConfirmState) => void;
}) {
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<SchoolNotice | null>(null);
  const [title, setTitle] = useState('');
  const [message, setMessage] = useState('');
  const [audience, setAudience] = useState<SchoolNotice['audience']>('all');

  const notices = data.notices || [];

  const openNew = () => {
    setEditing(null);
    setTitle('');
    setMessage('');
    setAudience('all');
    setModalOpen(true);
  };

  const openEdit = (n: SchoolNotice) => {
    setEditing(n);
    setTitle(n.title);
    setMessage(n.message);
    setAudience(n.audience);
    setModalOpen(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !message.trim()) {
      onToast('Notice title and message are required.', 'error');
      return;
    }
    if (editing) {
      onUpdateNotice({
        ...editing,
        title: title.trim(),
        message: message.trim(),
        audience,
      });
      onToast('Notice updated.', 'success');
    } else {
      onAddNotice({
        id: generateUid('ntc'),
        title: title.trim(),
        message: message.trim(),
        audience,
        createdByRole: creatorRole,
        createdByName: creatorName,
        createdAt: todayISO(),
      });
      onToast('Notice published to Student & Teacher Apps.', 'success');
    }
    setModalOpen(false);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display font-bold text-xl text-slate-900 dark:text-white flex items-center gap-2">
            <Megaphone className="w-5 h-5 text-blue-700 dark:text-blue-400" />
            School Notice Board
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Notices created here appear immediately in the Student App and Teacher/Principal App.
          </p>
        </div>
        <button
          type="button"
          onClick={openNew}
          className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg bg-blue-700 hover:bg-blue-800 text-white text-sm font-semibold cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          Publish Notice
        </button>
      </div>

      {notices.length === 0 ? (
        <div className={CARD_CLASS}>
          <EmptyState
            title="No notices published yet"
            description="Create your first notice for students, parents, or teachers."
            actionLabel="Create Notice"
            onAction={openNew}
          />
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {notices.map((n) => (
            <div key={n.id} className={`${CARD_CLASS} p-5 flex flex-col justify-between gap-4`}>
              <div>
                <div className="flex items-start justify-between gap-2">
                  <h3 className="font-display font-bold text-base text-slate-900 dark:text-white">
                    {n.title}
                  </h3>
                  <span
                    className={`text-[11px] font-semibold px-2 py-0.5 rounded capitalize shrink-0 ${
                      n.createdByRole === 'principal'
                        ? 'bg-violet-50 dark:bg-violet-950/60 text-violet-700 dark:text-violet-300'
                        : 'bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300'
                    }`}
                  >
                    {n.createdByRole}
                  </span>
                </div>
                <p className="text-sm text-slate-600 dark:text-slate-300 mt-2 leading-relaxed whitespace-pre-line">
                  {n.message}
                </p>
              </div>
              <div className="pt-3 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2 text-xs text-slate-500">
                <div>
                  <span className="font-medium text-slate-700 dark:text-slate-300">
                    {n.createdByName}
                  </span>{' '}
                  · {formatDateDisplay(n.createdAt)} ·{' '}
                  <span className="capitalize">For: {n.audience}</span>
                </div>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => openEdit(n)}
                    className="p-1.5 rounded-lg text-blue-700 dark:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-950/60 cursor-pointer"
                    title="Edit Notice"
                  >
                    <Edit3 className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      onConfirm({
                        title: 'Delete Notice?',
                        description: `Remove "${n.title}" from the notice board and mobile apps?`,
                        confirmLabel: 'Delete Notice',
                        danger: true,
                        onConfirm: () => {
                          onDeleteNotice(n.id);
                          onToast('Notice deleted.', 'info');
                        },
                      })
                    }
                    className="p-1.5 rounded-lg text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/60 cursor-pointer"
                    title="Delete Notice"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      <Modal
        open={modalOpen}
        title={editing ? 'Edit School Notice' : 'Publish New Notice'}
        subtitle="Visible on Student & Teacher/Principal Apps"
        onClose={() => setModalOpen(false)}
        size="md"
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className={LABEL_CLASS}>Notice Title *</label>
            <input
              className={INPUT_CLASS}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Holiday Notice / Exam Date Sheet"
              required
            />
          </div>
          <div>
            <label className={LABEL_CLASS}>Audience</label>
            <select
              className={INPUT_CLASS}
              value={audience}
              onChange={(e) => setAudience(e.target.value as SchoolNotice['audience'])}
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
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="Write full notice details..."
              required
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-sm cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 rounded-lg bg-blue-700 hover:bg-blue-800 text-white text-sm font-semibold cursor-pointer"
            >
              {editing ? 'Update Notice' : 'Publish Notice'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
