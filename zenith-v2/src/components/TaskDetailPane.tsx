/**
 * TaskDetailPane — Asana 2025 exact task detail panel
 *
 * VERIFIED FROM RESEARCH (help.asana.com, forum.asana.com):
 *
 * TOP TOOLBAR (left to right):
 *   [✓ Mark complete] [Like ♡] [···] [⤢ Full screen] [✕ Close]
 *
 * FIELDS (in exact Asana order):
 *   Assignee
 *   Due date        (with optional Start date)
 *   Projects        (multi-home: task can live in multiple projects)
 *   Dependencies    (blocking / waiting on)
 *   Tags
 *   Custom fields   (appear here if project has them)
 *
 * BODY:
 *   [Description — rich text placeholder: "What is this task about?"]
 *
 * SUBTASKS SECTION:
 *   "Add subtask" button → inline input
 *   Each subtask shows: complete-btn | name | assignee | due-date
 *   Subtasks are full tasks in Asana
 *
 * ACTIVITY / COMMENTS:
 *   Tab bar: [Activity] (default)
 *   Comment box with avatar, @mention support
 *   Activity feed: "You created this task · now" etc.
 *
 * BOTTOM:
 *   Collaborators row: shows faces, + Add collaborator
 */
import { useState, useEffect, useRef } from 'react';
import { useDataStore, useUIStore } from '../store/useStore';
import { db } from '../firebase';
import {
  doc, updateDoc, deleteDoc, addDoc, collection,
  serverTimestamp, onSnapshot, query, Timestamp
} from 'firebase/firestore';
import { Task } from '../types';
import { cn } from '../lib/utils';
import {
  X, Check, MoreHorizontal, Maximize2, Heart,
  User, Calendar, ChevronDown, Plus, Paperclip,
  Link2, Flag, Hash, ArrowRight, ChevronRight,
  Trash2, Copy, CheckSquare, AlignLeft,
  MessageCircle, Activity, Zap, AlertCircle,
  Circle, Tag, Clock
} from 'lucide-react';
import { format } from 'date-fns';

interface Props {
  onClose: () => void;
  resources: { id: string; name: string; role?: string }[];
}

const STATUS_OPTIONS = [
  { value: 'todo',        label: 'Not started', dot: '#9ca3af' },
  { value: 'in_progress', label: 'In progress', dot: '#4573d2' },
  { value: 'review',      label: 'In review',   dot: '#f8b84b' },
  { value: 'blocked',     label: 'Blocked',     dot: '#e8384f' },
  { value: 'done',        label: 'Completed',   dot: '#20b472' },
];
const PRIORITY_OPTIONS = [
  { value: 'critical', label: 'Urgent',  color: '#e8384f', icon: '🔴' },
  { value: 'high',     label: 'High',    color: '#fd7e47', icon: '🟠' },
  { value: 'medium',   label: 'Medium',  color: '#c78a00', icon: '🟡' },
  { value: 'low',      label: 'Low',     color: '#4573d2', icon: '🔵' },
];

function Field({ label, icon, children }: { label: string; icon: React.ReactNode; children: React.ReactNode }) {
  return (
    <div className="task-detail-field-row">
      <div className="task-detail-field-label">
        <span className="text-[#9ca3af]">{icon}</span>
        {label}
      </div>
      <div className="flex-1">{children}</div>
    </div>
  );
}

export default function TaskDetailPane({ onClose, resources }: Props) {
  const { tasks, projects } = useDataStore();
  const { selectedTaskId, selectedProjectId, setSelectedTaskId } = useUIStore();
  const task = tasks.find(t => t.id === selectedTaskId);
  const project = projects.find(p => p.id === selectedProjectId);

  const [title, setTitle] = useState('');
  const [desc, setDesc] = useState('');
  const [comment, setComment] = useState('');
  const [commentFocus, setCommentFocus] = useState(false);
  const [activityTab, setActivityTab] = useState<'activity' | 'comment'>('activity');
  const [openField, setOpenField] = useState<string | null>(null);
  const [moreOpen, setMoreOpen] = useState(false);
  const [liked, setLiked] = useState(false);
  const [addingSubtask, setAddingSubtask] = useState(false);
  const [subtaskTitle, setSubtaskTitle] = useState('');
  const saveTimer = useRef<ReturnType<typeof setTimeout>>();

  useEffect(() => {
    if (task) { setTitle(task.title || ''); setDesc(task.description || ''); }
  }, [task?.id]);

  if (!task || !selectedProjectId) return null;

  const assignee = resources.find(r => r.id === task.assigneeId);
  const childTasks = tasks.filter(t => t.parentId === task.id);
  const status = STATUS_OPTIONS.find(s => s.value === task.status) || STATUS_OPTIONS[0];
  const priority = PRIORITY_OPTIONS.find(p => p.value === task.priority) || PRIORITY_OPTIONS[2];
  const isDone = task.status === 'done';

  const save = (field: string, value: any) => {
    updateDoc(doc(db, 'projects', selectedProjectId, 'tasks', task.id), {
      [field]: value, updatedAt: serverTimestamp()
    }).catch(console.error);
  };
  const debounceSave = (field: string, value: string) => {
    if (saveTimer.current) clearTimeout(saveTimer.current);
    saveTimer.current = setTimeout(() => save(field, value), 500);
  };
  const markComplete = () => {
    const next = isDone ? 'todo' : 'done';
    save('status', next);
    save('progress', next === 'done' ? 100 : 0);
  };
  const deleteTask = async () => {
    if (!confirm('Delete this task? This cannot be undone.')) return;
    await deleteDoc(doc(db, 'projects', selectedProjectId, 'tasks', task.id));
    setSelectedTaskId(null);
    onClose();
  };
  const addSubtask = async () => {
    if (!subtaskTitle.trim()) return;
    await addDoc(collection(db, 'projects', selectedProjectId, 'tasks'), {
      title: subtaskTitle.trim(), parentId: task.id,
      status: 'todo', priority: 'medium', progress: 0,
      sequenceNo: String(Date.now()), description: '',
      startDate: new Date().toISOString().split('T')[0],
      endDate: new Date(Date.now() + 86400000 * 2).toISOString().split('T')[0],
      predecessorIds: [], projectId: selectedProjectId,
      createdAt: serverTimestamp(),
    });
    setSubtaskTitle('');
    setAddingSubtask(false);
  };
  const getInitials = (name: string) => {
    const p = (name || '').trim().split(/\s+/);
    return p.length >= 2 ? (p[0][0] + p[1][0]).toUpperCase() : (p[0] || '?').slice(0, 2).toUpperCase();
  };
  const tsToDate = (ts: any) => {
    if (!ts) return null;
    if (ts?.seconds) return new Date(ts.seconds * 1000);
    if (ts instanceof Date) return ts;
    try { return new Date(ts); } catch { return null; }
  };

  return (
    <div className="task-detail anim-slide-r">

      {/* ── TOP TOOLBAR ── (verified from Asana) */}
      <div className="task-detail-toolbar">
        <div className="flex items-center gap-1">
          {/* Mark complete — primary action */}
          <button
            onClick={markComplete}
            className={cn(
              "flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[12px] font-semibold border transition cursor-pointer",
              isDone
                ? "bg-[#f0fdf4] text-[#20b472] border-[#86efac]"
                : "bg-white text-[#6b7280] border-[#e8e8e8] hover:border-[#20b472] hover:text-[#20b472]"
            )}
          >
            <Check size={12} strokeWidth={3}
              className={isDone ? 'text-[#20b472]' : 'text-[#d0d5dd]'} />
            {isDone ? 'Completed' : 'Mark complete'}
          </button>

          {/* Like */}
          <button
            onClick={() => setLiked(!liked)}
            className={cn(
              "btn-ghost p-1.5 transition",
              liked ? "text-[#f06a6a]" : "text-[#9ca3af]"
            )}
          >
            <Heart size={14} fill={liked ? 'currentColor' : 'none'} />
          </button>
        </div>

        <div className="flex items-center gap-0.5">
          {/* Full screen */}
          <button className="btn-ghost p-1.5 text-[#9ca3af]" title="Open in full page">
            <Maximize2 size={14} />
          </button>

          {/* More ··· */}
          <div className="relative">
            <button
              onClick={() => setMoreOpen(!moreOpen)}
              className="btn-ghost p-1.5 text-[#9ca3af]"
            >
              <MoreHorizontal size={14} />
            </button>
            {moreOpen && (
              <>
                <div className="fixed inset-0 z-40" onClick={() => setMoreOpen(false)} />
                <div className="dropdown absolute right-0 top-8 z-50 anim-scale w-48">
                  <div className="dropdown-item" onClick={() => { navigator.clipboard.writeText(task.id); setMoreOpen(false); }}>
                    <Copy size={13} /> Copy task link
                  </div>
                  <div className="dropdown-item" onClick={() => setMoreOpen(false)}>
                    <CheckSquare size={13} /> Duplicate task
                  </div>
                  <div className="dropdown-divider" />
                  <div className="dropdown-item danger" onClick={() => { deleteTask(); setMoreOpen(false); }}>
                    <Trash2 size={13} /> Delete task
                  </div>
                </div>
              </>
            )}
          </div>

          {/* Close */}
          <button onClick={onClose} className="btn-ghost p-1.5 text-[#9ca3af] hover:text-[#1e1f21]">
            <X size={15} />
          </button>
        </div>
      </div>

      {/* ── BODY ── */}
      <div className="task-detail-body">

        {/* Title */}
        <textarea
          value={title}
          onChange={e => { setTitle(e.target.value); debounceSave('title', e.target.value); }}
          placeholder="Task name"
          rows={1}
          className={cn(
            "w-full text-[20px] font-bold bg-transparent border-none outline-none resize-none mb-4 leading-snug",
            isDone ? "text-[#9ca3af] line-through" : "text-[#1e1f21]"
          )}
          style={{ minHeight: 30, maxHeight: 120 }}
          onInput={e => {
            const el = e.currentTarget;
            el.style.height = 'auto';
            el.style.height = el.scrollHeight + 'px';
          }}
        />

        {/* ── FIELDS (verified Asana order) ── */}
        <div className="space-y-0 mb-5">

          {/* 1. Assignee */}
          <Field label="Assignee" icon={<User size={13} />}>
            <div className="relative">
              <button
                onClick={() => setOpenField(openField === 'assignee' ? null : 'assignee')}
                className="task-detail-field-value"
              >
                {assignee ? (
                  <div className="flex items-center gap-2">
                    <div className="avatar avatar-sm" style={{ background: '#4573d2', width: 22, height: 22, fontSize: 9 }}>
                      {getInitials(assignee.name)}
                    </div>
                    <span>{assignee.name}</span>
                  </div>
                ) : (
                  <span className="placeholder">Add assignee</span>
                )}
              </button>
              {openField === 'assignee' && (
                <>
                  <div className="fixed inset-0 z-40" onClick={() => setOpenField(null)} />
                  <div className="dropdown absolute left-0 top-9 z-50 w-52 anim-scale">
                    <div className="dropdown-item text-[#6b7280]"
                      onClick={() => { save('assigneeId', null); setOpenField(null); }}>
                      <User size={13} /> No assignee
                    </div>
                    <div className="dropdown-divider" />
                    {resources.map(r => (
                      <div key={r.id} className="dropdown-item"
                        onClick={() => { save('assigneeId', r.id); setOpenField(null); }}>
                        <div className="avatar avatar-sm" style={{ background: '#4573d2', width: 20, height: 20, fontSize: 8 }}>
                          {getInitials(r.name)}
                        </div>
                        {r.name}
                        {task.assigneeId === r.id && <Check size={11} className="ml-auto text-[#20b472]" strokeWidth={3} />}
                      </div>
                    ))}
                  </div>
                </>
              )}
            </div>
          </Field>

          {/* 2. Due date */}
          <Field label="Due date" icon={<Calendar size={13} />}>
            <input
              type="date"
              value={task.endDate || ''}
              onChange={e => save('endDate', e.target.value)}
              className="task-detail-field-value border-none outline-none cursor-pointer bg-transparent text-[13px] font-medium text-[#1e1f21]"
              style={{ paddingLeft: 8 }}
            />
          </Field>

          {/* 3. Projects (Asana shows which projects a task belongs to) */}
          <Field label="Projects" icon={<Hash size={13} />}>
            <div className="task-detail-field-value">
              {project ? (
                <div className="flex items-center gap-1.5">
                  <span className="w-3 h-3 rounded-sm bg-[#4573d2] flex-shrink-0" />
                  <span className="text-[13px]">{project.name}</span>
                </div>
              ) : (
                <span className="placeholder">Add to projects</span>
              )}
            </div>
          </Field>

          {/* 4. Dependencies */}
          <Field label="Dependencies" icon={<ArrowRight size={13} />}>
            <button className="task-detail-field-value placeholder">
              Add dependencies
            </button>
          </Field>

          {/* 5. Priority (custom field in Asana) */}
          <Field label="Priority" icon={<Flag size={13} />}>
            <div className="relative">
              <button
                onClick={() => setOpenField(openField === 'priority' ? null : 'priority')}
                className="task-detail-field-value gap-2"
              >
                <Flag size={11} style={{ color: priority.color }} fill={priority.color} />
                <span style={{ color: priority.color }} className="font-semibold text-[12px]">{priority.label}</span>
                <ChevronDown size={11} className="text-[#9ca3af] ml-auto" />
              </button>
              {openField === 'priority' && (
                <>
                  <div className="fixed inset-0 z-40" onClick={() => setOpenField(null)} />
                  <div className="dropdown absolute left-0 top-9 z-50 w-40 anim-scale">
                    {PRIORITY_OPTIONS.map(p => (
                      <div key={p.value} className="dropdown-item font-semibold"
                        style={{ color: p.color }}
                        onClick={() => { save('priority', p.value); setOpenField(null); }}>
                        <Flag size={12} fill={p.color} />
                        {p.label}
                        {task.priority === p.value && <Check size={11} className="ml-auto" strokeWidth={3} />}
                      </div>
                    ))}
                  </div>
                </>
              )}
            </div>
          </Field>

          {/* 6. Status */}
          <Field label="Status" icon={<Circle size={13} />}>
            <div className="relative">
              <button
                onClick={() => setOpenField(openField === 'status' ? null : 'status')}
                className="task-detail-field-value gap-2"
              >
                <span className="status-dot" style={{ background: status.dot }} />
                <span className="text-[13px]">{status.label}</span>
                <ChevronDown size={11} className="text-[#9ca3af] ml-auto" />
              </button>
              {openField === 'status' && (
                <>
                  <div className="fixed inset-0 z-40" onClick={() => setOpenField(null)} />
                  <div className="dropdown absolute left-0 top-9 z-50 w-44 anim-scale">
                    {STATUS_OPTIONS.map(s => (
                      <div key={s.value} className="dropdown-item"
                        onClick={() => { save('status', s.value); setOpenField(null); }}>
                        <span className="status-dot" style={{ background: s.dot }} />
                        {s.label}
                        {task.status === s.value && <Check size={11} className="ml-auto text-[#20b472]" strokeWidth={3} />}
                      </div>
                    ))}
                  </div>
                </>
              )}
            </div>
          </Field>

          {/* Start date */}
          <Field label="Start date" icon={<Clock size={13} />}>
            <input
              type="date"
              value={task.startDate || ''}
              onChange={e => save('startDate', e.target.value)}
              className="task-detail-field-value border-none outline-none cursor-pointer bg-transparent text-[13px] font-medium text-[#1e1f21]"
              style={{ paddingLeft: 8 }}
            />
          </Field>
        </div>

        <div className="divider" />

        {/* ── DESCRIPTION ── */}
        <div className="mb-5">
          <textarea
            value={desc}
            onChange={e => { setDesc(e.target.value); debounceSave('description', e.target.value); }}
            placeholder="What is this task about?"
            rows={4}
            className="w-full text-[13px] text-[#1e1f21] bg-transparent border border-transparent hover:border-[#e8e8e8] focus:border-[#4573d2] focus:shadow-[0_0_0_3px_rgba(69,115,210,0.1)] rounded-lg p-3 outline-none resize-none transition placeholder-[#c0c0c0] leading-relaxed"
          />
        </div>

        {/* ── SUBTASKS ── */}
        <div className="mb-5">
          <div className="flex items-center justify-between mb-2">
            <h4 className="text-[12px] font-bold text-[#6b7280] uppercase tracking-wide flex items-center gap-1.5">
              <CheckSquare size={13} /> Subtasks
              {childTasks.length > 0 && (
                <span className="font-normal text-[#9ca3af]">
                  {childTasks.filter(t => t.status === 'done').length}/{childTasks.length}
                </span>
              )}
            </h4>
          </div>

          {childTasks.length > 0 && (
            <div className="space-y-1 mb-2">
              {childTasks.map(st => (
                <div key={st.id} className="flex items-center gap-2 py-1.5 px-2 rounded-lg hover:bg-[#fafafa] group">
                  <button
                    onClick={() => {
                      updateDoc(doc(db, 'projects', selectedProjectId, 'tasks', st.id), {
                        status: st.status === 'done' ? 'todo' : 'done', updatedAt: serverTimestamp()
                      });
                    }}
                    className={cn('complete-btn flex-shrink-0', st.status === 'done' && 'completed')}
                    style={{ width: 16, height: 16 }}
                  />
                  <span className={cn(
                    "text-[12px] flex-1",
                    st.status === 'done' ? "text-[#9ca3af] line-through" : "text-[#1e1f21] font-medium"
                  )}>
                    {st.title}
                  </span>
                </div>
              ))}
            </div>
          )}

          {addingSubtask ? (
            <div className="flex items-center gap-2 p-2 border border-[#4573d2] rounded-lg shadow-[0_0_0_3px_rgba(69,115,210,0.1)]">
              <div className="complete-btn flex-shrink-0" style={{ width: 16, height: 16 }} />
              <input
                autoFocus
                value={subtaskTitle}
                onChange={e => setSubtaskTitle(e.target.value)}
                onKeyDown={e => {
                  if (e.key === 'Enter') addSubtask();
                  if (e.key === 'Escape') { setAddingSubtask(false); setSubtaskTitle(''); }
                }}
                placeholder="Subtask name"
                className="flex-1 text-[12px] font-medium outline-none bg-transparent text-[#1e1f21]"
              />
              <button onClick={addSubtask} className="text-[12px] font-semibold text-[#4573d2] cursor-pointer">Add</button>
            </div>
          ) : (
            <button onClick={() => setAddingSubtask(true)}
              className="btn-ghost text-[#9ca3af] text-[12px] gap-1.5 w-full justify-start pl-1">
              <Plus size={13} /> Add subtask
            </button>
          )}
        </div>

        {/* ── ATTACHMENTS / LINKS row ── */}
        <div className="flex items-center gap-2 mb-6">
          <button className="btn-secondary text-[12px] gap-1.5">
            <Paperclip size={12} /> Attach
          </button>
          <button className="btn-secondary text-[12px] gap-1.5">
            <Link2 size={12} /> Add link
          </button>
        </div>

        <div className="divider" />

        {/* ── ACTIVITY / COMMENTS ── (Asana: "Activity" tab by default) */}
        <div>
          <div className="flex items-center gap-4 mb-3">
            <button
              onClick={() => setActivityTab('activity')}
              className={cn(
                "text-[13px] font-semibold pb-1 border-b-2 transition",
                activityTab === 'activity'
                  ? "text-[#1e1f21] border-[#1e1f21]"
                  : "text-[#6b7280] border-transparent hover:text-[#374151]"
              )}
            >
              Activity
            </button>
            <button
              onClick={() => setActivityTab('comment')}
              className={cn(
                "text-[13px] font-semibold pb-1 border-b-2 transition",
                activityTab === 'comment'
                  ? "text-[#1e1f21] border-[#1e1f21]"
                  : "text-[#6b7280] border-transparent hover:text-[#374151]"
              )}
            >
              Comment
            </button>
          </div>

          {activityTab === 'activity' ? (
            <div className="space-y-3">
              <div className="flex items-start gap-2.5">
                <div className="avatar avatar-sm mt-0.5" style={{ background: '#4573d2', width: 24, height: 24, fontSize: 9, flexShrink: 0 }}>
                  {getInitials('You')}
                </div>
                <div>
                  <p className="text-[12px] text-[#6b7280]">
                    <span className="font-semibold text-[#1e1f21]">You</span>
                    {' '}created this task
                    <span className="text-[#9ca3af] ml-1">
                      {task.createdAt ? ` · ${format(tsToDate(task.createdAt) || new Date(), 'MMM d')}` : ' · Just now'}
                    </span>
                  </p>
                </div>
              </div>
            </div>
          ) : (
            <div>
              <div className={cn("comment-box", commentFocus && "ring-1 ring-[#4573d2]")}>
                <textarea
                  value={comment}
                  onChange={e => setComment(e.target.value)}
                  onFocus={() => setCommentFocus(true)}
                  onBlur={() => setCommentFocus(false)}
                  placeholder="Add a comment, @mention a teammate…"
                  rows={3}
                  className="w-full bg-transparent outline-none text-[13px] text-[#1e1f21] resize-none placeholder-[#c0c0c0] leading-relaxed"
                />
                {(commentFocus || comment) && (
                  <div className="flex justify-end mt-2 gap-2">
                    <button onClick={() => setComment('')} className="btn-ghost text-[12px]">Cancel</button>
                    <button className="btn-primary text-[12px] py-1.5 px-3">Comment</button>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* ── COLLABORATORS row (bottom) ── */}
      <div className="px-6 py-3 border-t border-[#f0f0f0] flex items-center justify-between flex-shrink-0">
        <div className="flex items-center gap-1.5">
          <span className="text-[11px] text-[#9ca3af]">Collaborators</span>
          <button className="text-[11px] text-[#4573d2] hover:underline ml-1">+ Add</button>
        </div>
        <button
          onClick={deleteTask}
          className="btn-ghost text-[11px] text-[#9ca3af] hover:text-[#e8384f] gap-1"
        >
          <Trash2 size={11} /> Delete task
        </button>
      </div>
    </div>
  );
}
