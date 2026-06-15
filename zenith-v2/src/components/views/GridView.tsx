/**
 * GridView — My Tasks + Project List View
 *
 * VERIFIED FROM RESEARCH (asana.com/features, help.asana.com):
 *
 * MY TASKS SECTIONS (exact Asana labels):
 *   1. "Recently assigned"  — new tasks arrive here automatically
 *   2. "Do today"
 *   3. "Do next week"
 *   4. "Do later"
 *   (Completed tasks collapsed below)
 *
 * COLUMN LAYOUT (Asana List View):
 *   [✓] Task name | Assignee | Due date | [+ add field]
 *   - Status is NOT a default column — it's a custom field
 *   - Priority is NOT a default column — it's a custom field
 *   - Columns are separated by light dividers
 *
 * TASK ROW INTERACTIONS:
 *   - Hover → shows complete circle, row BG #fafafa
 *   - Click task name → opens task detail pane on right
 *   - Complete button (circle) → marks done with animation
 *   - Tab+N → add section
 *   - Enter in quick-add → creates task
 *
 * TOOLBAR:
 *   Add task | Filter | Sort | Group by | Fields | ··· | [view switcher]
 */
import { useState, useMemo, useEffect, useRef, Fragment } from 'react';
import { useDataStore, useUIStore } from '../../store/useStore';
import { db } from '../../firebase';
import {
  updateDoc, doc, addDoc, collection, serverTimestamp,
  deleteDoc, onSnapshot, query
} from 'firebase/firestore';
import { Task } from '../../types';
import { cn } from '../../lib/utils';
import {
  Plus, ChevronDown, ChevronRight, Filter, ArrowUpDown,
  Layers, Settings2, MoreHorizontal, Trash2, User,
  Calendar, Flag, Search, X, Download, Share2,
  CheckSquare, List, LayoutGrid, CalendarDays,
  GanttChart, BarChart2, LayoutList, AlignLeft
} from 'lucide-react';
import { format, isBefore, isToday, addDays } from 'date-fns';
import * as XLSX from 'xlsx';
import TaskDetailPane from '../TaskDetailPane';
import KanbanView from './KanbanView';
import CalendarView from './CalendarView';
import ProjectDashboardView from './ProjectDashboardView';

// ── Verified My Tasks section labels (from help.asana.com) ──
const MY_TASK_SECTIONS = [
  { key: 'recently_assigned', label: 'Recently assigned', statusMap: ['todo'] },
  { key: 'do_today',          label: 'Do today',          statusMap: ['in_progress'] },
  { key: 'do_next_week',      label: 'Do next week',      statusMap: ['review'] },
  { key: 'do_later',          label: 'Do later',          statusMap: ['blocked'] },
] as const;

// Project list sections (user-defined, here we show all tasks in one view)
const PROJECT_SECTIONS = [
  { key: 'todo',        label: 'To do',       filter: (t: Task) => t.status === 'todo' },
  { key: 'in_progress', label: 'In progress', filter: (t: Task) => t.status === 'in_progress' },
  { key: 'review',      label: 'In review',   filter: (t: Task) => t.status === 'review' },
  { key: 'blocked',     label: 'Blocked',     filter: (t: Task) => t.status === 'blocked' },
  { key: 'done',        label: 'Completed',   filter: (t: Task) => t.status === 'done' },
] as const;

type ViewTab = 'List' | 'Board' | 'Timeline' | 'Calendar' | 'Dashboard' | 'Files';
const VIEW_TABS: { id: ViewTab; icon: React.ElementType; label: string }[] = [
  { id: 'List',      icon: List,         label: 'List' },
  { id: 'Board',     icon: LayoutGrid,   label: 'Board' },
  { id: 'Timeline',  icon: GanttChart,   label: 'Timeline' },
  { id: 'Calendar',  icon: CalendarDays, label: 'Calendar' },
  { id: 'Dashboard', icon: BarChart2,    label: 'Dashboard' },
];

const PRIORITY_COLORS: Record<string, { text: string; bg: string; label: string }> = {
  critical: { text: '#e8384f', bg: '#ffeef0', label: 'Urgent' },
  high:     { text: '#fd7e47', bg: '#fff3ee', label: 'High' },
  medium:   { text: '#c78a00', bg: '#fff8e6', label: 'Medium' },
  low:      { text: '#4573d2', bg: '#e8f0ff', label: 'Low' },
};

function formatDueDate(dateStr?: string) {
  if (!dateStr) return null;
  try {
    const d = new Date(dateStr);
    if (isToday(d)) return { label: 'Today', color: '#f8b84b' };
    if (isBefore(d, new Date())) return { label: format(d, 'MMM d'), color: '#e8384f' };
    return { label: format(d, 'MMM d'), color: '#6b7280' };
  } catch { return null; }
}

export default function GridView() {
  const { tasks, projects } = useDataStore();
  const { selectedProjectId, selectedTaskId, setSelectedTaskId } = useUIStore();
  const selectedProject = projects.find(p => p.id === selectedProjectId);
  const isMyTasks = !selectedProjectId;

  const [activeTab, setActiveTab] = useState<ViewTab>('List');
  const [collapsed, setCollapsed] = useState<Record<string, boolean>>(
    Object.fromEntries([...MY_TASK_SECTIONS, ...PROJECT_SECTIONS].map(s => [s.key, true]))
  );
  const [quickAdd, setQuickAdd] = useState<Record<string, string>>({});
  const [search, setSearch] = useState('');
  const [showSearch, setShowSearch] = useState(false);
  const [resources, setResources] = useState<{ id: string; name: string }[]>([]);
  const [openPicker, setOpenPicker] = useState<{ taskId: string; field: string } | null>(null);

  useEffect(() => {
    if (!selectedProjectId) { setResources([]); return; }
    const q = query(collection(db, 'projects', selectedProjectId, 'resources'));
    return onSnapshot(q, snap => setResources(snap.docs.map(d => ({ id: d.id, ...d.data() } as any))));
  }, [selectedProjectId]);

  const filteredTasks = useMemo(() =>
    tasks.filter(t => !search || t.title?.toLowerCase().includes(search.toLowerCase())),
    [tasks, search]
  );

  const sections = isMyTasks ? MY_TASK_SECTIONS : PROJECT_SECTIONS;

  const getSectionTasks = (key: string) => {
    if (isMyTasks) {
      const sec = MY_TASK_SECTIONS.find(s => s.key === key);
      return sec ? filteredTasks.filter(t => sec.statusMap.includes(t.status as any)) : [];
    }
    const sec = PROJECT_SECTIONS.find(s => s.key === key);
    return sec ? filteredTasks.filter(sec.filter) : [];
  };

  const getStatusForSection = (key: string): Task['status'] => {
    const map: Record<string, Task['status']> = {
      recently_assigned: 'todo', do_today: 'in_progress',
      do_next_week: 'review', do_later: 'blocked',
      todo: 'todo', in_progress: 'in_progress',
      review: 'review', blocked: 'blocked', done: 'done'
    };
    return map[key] || 'todo';
  };

  const saveTask = (id: string, field: string, value: any) => {
    if (!selectedProjectId) return;
    updateDoc(doc(db, 'projects', selectedProjectId, 'tasks', id), {
      [field]: value, updatedAt: serverTimestamp()
    }).catch(console.error);
  };

  const markComplete = (task: Task) => {
    if (!selectedProjectId) return;
    const next = task.status === 'done' ? 'todo' : 'done';
    saveTask(task.id, 'status', next);
    if (next === 'done') saveTask(task.id, 'progress', 100);
  };

  const addTask = async (sectionKey: string, title: string) => {
    if (!title.trim() || !selectedProjectId) return;
    await addDoc(collection(db, 'projects', selectedProjectId, 'tasks'), {
      title: title.trim(),
      status: getStatusForSection(sectionKey),
      priority: 'medium',
      progress: 0,
      sequenceNo: String(tasks.length + 1),
      description: '',
      startDate: new Date().toISOString().split('T')[0],
      endDate: addDays(new Date(), 3).toISOString().split('T')[0],
      predecessorIds: [],
      projectId: selectedProjectId,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  };

  const deleteTask = (id: string) => {
    if (!selectedProjectId || !confirm('Delete task?')) return;
    deleteDoc(doc(db, 'projects', selectedProjectId, 'tasks', id));
    if (selectedTaskId === id) setSelectedTaskId(null);
  };

  const getInitials = (name: string) => {
    const p = (name || '').trim().split(/\s+/);
    return p.length >= 2 ? (p[0][0] + p[1][0]).toUpperCase() : (p[0] || '?').slice(0, 2).toUpperCase();
  };

  const exportXLSX = () => {
    const data = tasks.map(t => ({
      'Task name': t.title,
      'Status': t.status,
      'Priority': t.priority,
      'Assignee': resources.find(r => r.id === t.assigneeId)?.name || '',
      'Due date': t.endDate || '',
      'Progress': `${t.progress || 0}%`,
    }));
    const ws = XLSX.utils.json_to_sheet(data);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Tasks');
    XLSX.writeFile(wb, `${selectedProject?.name || 'my-tasks'}.xlsx`);
  };

  if (!isMyTasks && !selectedProject) return null;

  return (
    <div className="flex h-full bg-white overflow-hidden">
      <div className="flex-1 flex flex-col overflow-hidden min-w-0">

        {/* ── Project/Page header ── */}
        <div className="px-8 pt-5 pb-0 border-b border-[#e8e8e8] shrink-0">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <h1 className="text-[20px] font-bold text-[#1e1f21] tracking-tight">
                {isMyTasks ? 'My tasks' : selectedProject?.name}
              </h1>
              {!isMyTasks && <ChevronDown size={16} className="text-[#9ca3af]" />}
            </div>
            <div className="flex items-center gap-2">
              <button onClick={exportXLSX} className="btn-secondary text-[12px] gap-1.5 py-1.5">
                <Download size={13} /> Export
              </button>
              <button className="btn-secondary text-[12px] gap-1.5 py-1.5">
                <Share2 size={13} /> Share
              </button>
            </div>
          </div>

          {/* View tabs — verified from Asana: List, Board, Timeline, Calendar, Dashboard */}
          <div className="flex items-center gap-0 -mb-px">
            {VIEW_TABS.map(tab => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={cn(
                  "flex items-center gap-1.5 px-3 py-2.5 text-[13px] font-medium border-b-2 transition cursor-pointer",
                  activeTab === tab.id
                    ? "border-[#1e1f21] text-[#1e1f21] font-semibold"
                    : "border-transparent text-[#6b7280] hover:text-[#374151]"
                )}
              >
                <tab.icon size={14} />
                {tab.label}
              </button>
            ))}
            <button className="px-2 py-2.5 text-[#9ca3af] hover:text-[#374151] border-b-2 border-transparent transition">
              <Plus size={16} />
            </button>
          </div>
        </div>

        {/* ── Non-List views ── */}
        {activeTab !== 'List' ? (
          <div className="flex-1 overflow-hidden">
            {activeTab === 'Board'     && <KanbanView />}
            {activeTab === 'Calendar'  && <CalendarView />}
            {activeTab === 'Dashboard' && selectedProject && (
              <ProjectDashboardView tasks={tasks} project={selectedProject} />
            )}
            {activeTab === 'Timeline' && (
              <div className="h-full flex items-center justify-center text-[#9ca3af] text-sm">
                Timeline view — switch to Gantt tab for full view
              </div>
            )}
          </div>
        ) : (
          <>
            {/* ── Toolbar ── */}
            <div className="px-8 py-2 border-b border-[#e8e8e8] flex items-center gap-3 shrink-0">
              {/* Add task */}
              {selectedProjectId && (
                <div className="flex rounded-lg overflow-hidden" style={{ border: '1px solid #4573d2' }}>
                  <button
                    onClick={() => addTask('todo', 'New task')}
                    className="flex items-center gap-1.5 px-3 py-1.5 text-[12px] font-semibold text-white"
                    style={{ background: '#4573d2' }}
                  >
                    <Plus size={13} strokeWidth={2.5} /> Add task
                  </button>
                  <button
                    className="px-2 text-white border-l border-white/20"
                    style={{ background: '#4573d2' }}
                  >
                    <ChevronDown size={13} />
                  </button>
                </div>
              )}

              <div className="flex items-center gap-3 text-[13px] text-[#6b7280] ml-auto">
                {/* Search */}
                {showSearch ? (
                  <div className="flex items-center gap-1.5 border border-[#e8e8e8] rounded-lg px-2.5 py-1 bg-white">
                    <Search size={12} />
                    <input
                      autoFocus
                      value={search}
                      onChange={e => setSearch(e.target.value)}
                      onBlur={() => { if (!search) setShowSearch(false); }}
                      placeholder="Search tasks…"
                      className="text-[12px] outline-none w-32"
                    />
                    {search && <button onClick={() => { setSearch(''); setShowSearch(false); }}><X size={11} /></button>}
                  </div>
                ) : (
                  <button onClick={() => setShowSearch(true)} className="btn-ghost text-[#6b7280]">
                    <Search size={15} />
                  </button>
                )}
                <button className="btn-ghost gap-1"><Filter size={13} /> Filter</button>
                <button className="btn-ghost gap-1"><ArrowUpDown size={13} /> Sort</button>
                <button className="btn-ghost gap-1"><Layers size={13} /> Group by</button>
                <button className="btn-ghost gap-1"><Settings2 size={13} /> Fields</button>
              </div>
            </div>

            {/* ── List table ── */}
            <div className="flex-1 overflow-y-auto">
              {/* Column headers */}
              <div className="col-header-row sticky top-0 bg-white z-10">
                <div className="col-header" style={{ borderLeft: 'none', padding: '0 0 0 8px' }} />
                <div className="col-header" style={{ borderLeft: 'none' }}>Task name</div>
                <div className="col-header">Assignee</div>
                <div className="col-header">Due date</div>
                <div className="col-header" />
              </div>

              {sections.map(sec => {
                const sectionTasks = getSectionTasks(sec.key);
                const isOpen = collapsed[sec.key];

                return (
                  <Fragment key={sec.key}>
                    {/* Section header */}
                    <div className="section-row group">
                      <button
                        onClick={() => setCollapsed(p => ({ ...p, [sec.key]: !p[sec.key] }))}
                        className="flex items-center gap-1.5 flex-1"
                      >
                        {isOpen
                          ? <ChevronDown size={14} className="text-[#9ca3af] flex-shrink-0" />
                          : <ChevronRight size={14} className="text-[#9ca3af] flex-shrink-0" />}
                        <span className="section-name">{sec.label}</span>
                        {sectionTasks.length > 0 && (
                          <span className="text-[11px] text-[#9ca3af] ml-1">{sectionTasks.length}</span>
                        )}
                      </button>
                    </div>

                    {isOpen && (
                      <>
                        {sectionTasks.map(task => {
                          const assignee = resources.find(r => r.id === task.assigneeId);
                          const dueDate = formatDueDate(task.endDate);
                          const isSelected = selectedTaskId === task.id;
                          const isDone = task.status === 'done';

                          return (
                            <div
                              key={task.id}
                              className={cn('task-row group cursor-pointer', isSelected && 'selected')}
                              onClick={() => setSelectedTaskId(isSelected ? null : task.id)}
                            >
                              {/* Complete btn */}
                              <div className="flex items-center justify-center pl-2">
                                <button
                                  onClick={e => { e.stopPropagation(); markComplete(task); }}
                                  className={cn('complete-btn', isDone && 'completed')}
                                />
                              </div>

                              {/* Task name */}
                              <div className="px-2 py-0 flex items-center min-w-0">
                                <input
                                  type="text"
                                  value={task.title}
                                  onClick={e => e.stopPropagation()}
                                  onChange={e => saveTask(task.id, 'title', e.target.value)}
                                  className={cn(
                                    "w-full bg-transparent border-none outline-none text-[13px] py-2",
                                    isDone ? "text-[#9ca3af] line-through" : "text-[#1e1f21] font-medium"
                                  )}
                                />
                                {/* Priority badge — shown on hover */}
                                {task.priority && task.priority !== 'medium' && (
                                  <span
                                    className="priority-badge ml-2 opacity-0 group-hover:opacity-100 transition flex-shrink-0"
                                    style={{
                                      color: PRIORITY_COLORS[task.priority]?.text,
                                      background: PRIORITY_COLORS[task.priority]?.bg,
                                    }}
                                  >
                                    <Flag size={9} fill="currentColor" />
                                    {PRIORITY_COLORS[task.priority]?.label}
                                  </span>
                                )}
                              </div>

                              {/* Assignee */}
                              <div className="px-3 border-l border-[#f5f5f5] relative">
                                {assignee ? (
                                  <button
                                    onClick={e => { e.stopPropagation(); setOpenPicker({ taskId: task.id, field: 'assignee' }); }}
                                    className="flex items-center gap-1.5 hover:bg-[#f5f5f5] rounded-md px-1 py-1 transition w-full"
                                  >
                                    <div
                                      className="avatar avatar-sm flex-shrink-0"
                                      style={{ background: '#4573d2', width: 20, height: 20, fontSize: 8 }}
                                    >
                                      {getInitials(assignee.name)}
                                    </div>
                                    <span className="text-[12px] text-[#1e1f21] truncate">{assignee.name}</span>
                                  </button>
                                ) : (
                                  <button
                                    onClick={e => { e.stopPropagation(); setOpenPicker({ taskId: task.id, field: 'assignee' }); }}
                                    className="opacity-0 group-hover:opacity-100 flex items-center gap-1 text-[11px] text-[#9ca3af] hover:text-[#6b7280] px-1 py-1 transition"
                                  >
                                    <User size={13} /> Assign
                                  </button>
                                )}

                                {openPicker?.taskId === task.id && openPicker?.field === 'assignee' && (
                                  <>
                                    <div className="fixed inset-0 z-30" onClick={() => setOpenPicker(null)} />
                                    <div className="dropdown absolute left-0 top-9 w-48 z-40 anim-scale">
                                      <div className="dropdown-item text-[#6b7280]" onClick={() => { saveTask(task.id, 'assigneeId', ''); setOpenPicker(null); }}>
                                        <User size={13} /> No assignee
                                      </div>
                                      <div className="dropdown-divider" />
                                      {resources.map(r => (
                                        <div key={r.id} className="dropdown-item"
                                          onClick={() => { saveTask(task.id, 'assigneeId', r.id); setOpenPicker(null); }}>
                                          <div className="avatar avatar-sm" style={{ background: '#4573d2', width: 20, height: 20, fontSize: 8 }}>
                                            {getInitials(r.name)}
                                          </div>
                                          {r.name}
                                        </div>
                                      ))}
                                    </div>
                                  </>
                                )}
                              </div>

                              {/* Due date */}
                              <div className="px-3 border-l border-[#f5f5f5]">
                                <input
                                  type="date"
                                  value={task.endDate || ''}
                                  onClick={e => e.stopPropagation()}
                                  onChange={e => saveTask(task.id, 'endDate', e.target.value)}
                                  className="text-[12px] font-medium bg-transparent border-none outline-none cursor-pointer hover:bg-[#f5f5f5] rounded px-1 py-0.5 transition"
                                  style={{ color: dueDate?.color || '#9ca3af' }}
                                />
                              </div>

                              {/* Actions */}
                              <div className="row-actions flex items-center justify-center px-1 border-l border-[#f5f5f5]">
                                <button
                                  onClick={e => { e.stopPropagation(); deleteTask(task.id); }}
                                  className="btn-ghost p-1 text-[#c0c0c0] hover:text-[#e8384f] hover:bg-[#ffeef0]"
                                >
                                  <Trash2 size={13} />
                                </button>
                              </div>
                            </div>
                          );
                        })}

                        {/* Quick-add row — only for non-done sections */}
                        {sec.key !== 'done' && selectedProjectId && (
                          <div className="task-row border-b border-[#f5f5f5]">
                            <div className="pl-2">
                              <div className="complete-btn opacity-30" />
                            </div>
                            <div className="px-2">
                              <input
                                type="text"
                                value={quickAdd[sec.key] || ''}
                                placeholder="Add task…"
                                onChange={e => setQuickAdd(p => ({ ...p, [sec.key]: e.target.value }))}
                                onKeyDown={e => {
                                  if (e.key === 'Enter') {
                                    addTask(sec.key, quickAdd[sec.key] || '');
                                    setQuickAdd(p => ({ ...p, [sec.key]: '' }));
                                  }
                                }}
                                className="w-full text-[13px] bg-transparent border-none outline-none py-2 text-[#9ca3af] placeholder-[#c0c0c0]"
                              />
                            </div>
                          </div>
                        )}
                      </>
                    )}
                  </Fragment>
                );
              })}

              {/* Add section */}
              {selectedProjectId && (
                <div className="px-8 py-4">
                  <button className="btn-ghost text-[#9ca3af] gap-1.5 text-[13px]">
                    <Plus size={15} /> Add section
                  </button>
                </div>
              )}
            </div>
          </>
        )}
      </div>

      {/* ── Task detail pane ── */}
      {selectedTaskId && (
        <TaskDetailPane onClose={() => setSelectedTaskId(null)} resources={resources} />
      )}
    </div>
  );
}
