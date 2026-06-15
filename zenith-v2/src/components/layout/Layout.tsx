/**
 * Layout — Asana 2025 verified shell
 *
 * Structure (verified from asana.com screenshots, forum posts):
 *
 *  ┌─────────────────────────────────────────────────────┐
 *  │  TopBar (dark navy, 44px)                           │
 *  ├──────────┬──────────────────────────────────────────┤
 *  │ Sidebar  │  Project header bar (white, ~52px)       │
 *  │ (240px)  ├──────────────────────────────────────────┤
 *  │ dark     │  View tabs row (if project open)         │
 *  │ navy     ├──────────────────────────────────────────┤
 *  │          │  Main content area                       │
 *  │          │                                          │
 *  └──────────┴──────────────────────────────────────────┘
 *
 * Project header shows:
 *   - Project name (editable on click)
 *   - Health status dot + label (dropdown)
 *   - Star button
 *   - Share button
 *   - Co-pilot button
 */
import { ReactNode, useState, useEffect } from 'react';
import { useUIStore, useDataStore } from '../../store/useStore';
import Sidebar from './Sidebar';
import TopBar from './TopBar';
import AICopilotSidebar from '../ai/AICopilotSidebar';
import { db } from '../../firebase';
import { addDoc, collection, serverTimestamp, updateDoc, doc, deleteDoc } from 'firebase/firestore';
import { cn } from '../../lib/utils';
import {
  Star, ChevronDown, Check, UserPlus, Sparkles,
  Edit3, Trash2, X, Users, DollarSign, Folder, Plus
} from 'lucide-react';

const HEALTH = [
  { key: 'on_track',  label: 'On track',  dot: '#20b472' },
  { key: 'at_risk',   label: 'At risk',   dot: '#f8b84b' },
  { key: 'off_track', label: 'Off track', dot: '#e8384f' },
  { key: 'on_hold',   label: 'On hold',   dot: '#9ca3af' },
] as const;

const PROJECT_VIEW_TABS = [
  { id: 'overview',  label: 'Overview' },
  { id: 'grid',      label: 'List' },
  { id: 'kanban',    label: 'Board' },
  { id: 'calendar',  label: 'Calendar' },
  { id: 'gantt',     label: 'Timeline' },
  { id: 'dashboard', label: 'Dashboard' },
  { id: 'resource',  label: 'Workload' },
  { id: 'wbs',       label: 'Work breakdown' },
] as const;

const PROJECT_COLORS = [
  '#e8384f','#fd612c','#f8b84b','#37c5ab','#4573d2',
  '#8d5cf6','#e8a838','#4ac4f3','#f06a6a','#20b472'
];
function getProjectColor(id: string) {
  let s = 0; for (const c of id) s += c.charCodeAt(0);
  return PROJECT_COLORS[s % PROJECT_COLORS.length];
}

interface LayoutProps {
  children: ReactNode;
  user: any;
  onLogout: () => void;
}

export default function Layout({ children, user, onLogout }: LayoutProps) {
  const {
    activeView, setActiveView, theme,
    aiSidebarOpen, setAISidebarOpen,
    selectedProjectId, setSelectedProjectId,
    sidebarOpen
  } = useUIStore();
  const { projects, tasks } = useDataStore();
  const currentProject = projects.find(p => p.id === selectedProjectId);

  const [projectModal, setProjectModal] = useState(false);
  const [inviteModal, setInviteModal] = useState(false);
  const [healthOpen, setHealthOpen] = useState(false);
  const [starred, setStarred] = useState(false);
  const [editingName, setEditingName] = useState(false);
  const [editName, setEditName] = useState('');
  const [projectSettingsOpen, setProjectSettingsOpen] = useState(false);

  // Form state
  const [pName, setPName] = useState('');
  const [pDesc, setPDesc]  = useState('');
  const [pBudget, setPBudget] = useState('');
  const [iName, setIName] = useState('');
  const [iRole, setIRole]  = useState('');

  useEffect(() => {
    if (currentProject) setEditName(currentProject.name || '');
  }, [currentProject?.id]);

  const health = HEALTH.find(h => h.key === (currentProject?.healthStatus || 'on_track')) || HEALTH[0];

  const saveName = async () => {
    if (!selectedProjectId || !editName.trim()) { setEditingName(false); return; }
    await updateDoc(doc(db, 'projects', selectedProjectId), { name: editName.trim(), updatedAt: serverTimestamp() });
    setEditingName(false);
  };
  const saveHealth = async (key: string) => {
    if (!selectedProjectId) return;
    await updateDoc(doc(db, 'projects', selectedProjectId), { healthStatus: key, updatedAt: serverTimestamp() });
    setHealthOpen(false);
  };
  const deleteProject = async () => {
    if (!selectedProjectId || !confirm('Delete this project?')) return;
    await deleteDoc(doc(db, 'projects', selectedProjectId));
    const rest = projects.filter(p => p.id !== selectedProjectId);
    setSelectedProjectId(rest[0]?.id || null);
    setProjectSettingsOpen(false);
  };
  const saveProject = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!pName.trim() || !user) return;
    const ref = await addDoc(collection(db, 'projects'), {
      name: pName, description: pDesc, ownerId: user.uid,
      status: 'active', budget: Number(pBudget) || 0,
      healthStatus: 'on_track',
      createdAt: serverTimestamp(), updatedAt: serverTimestamp()
    });
    setSelectedProjectId(ref.id);
    setActiveView('overview');
    setProjectModal(false);
    setPName(''); setPDesc(''); setPBudget('');
  };
  const saveInvite = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!iName.trim() || !selectedProjectId) return;
    await addDoc(collection(db, 'projects', selectedProjectId, 'resources'), {
      name: iName, role: iRole || 'Member', createdAt: serverTimestamp()
    });
    setInviteModal(false);
    setIName(''); setIRole('');
  };
  const quickAddTask = () => {
    if (!selectedProjectId) return;
    addDoc(collection(db, 'projects', selectedProjectId, 'tasks'), {
      title: 'New task', status: 'todo', priority: 'medium', progress: 0,
      sequenceNo: String(Date.now()), description: '',
      startDate: new Date().toISOString().split('T')[0],
      endDate: new Date(Date.now() + 86400000 * 3).toISOString().split('T')[0],
      predecessorIds: [], projectId: selectedProjectId,
      createdAt: serverTimestamp(), updatedAt: serverTimestamp()
    });
  };

  const showProjectHeader = !!currentProject && !['home','inbox','goals','teammates','portfolio','resourcing','grid'].includes(activeView);
  const showProjectTabs = showProjectHeader;

  return (
    <div className={cn("flex flex-col h-screen overflow-hidden", theme === 'dark' ? 'dark' : '')}>

      {/* ── TOP BAR ── */}
      <TopBar
        user={user}
        onLogout={onLogout}
        onNewProject={() => setProjectModal(true)}
        onNewTask={quickAddTask}
      />

      <div className="flex flex-1 overflow-hidden">

        {/* ── SIDEBAR ── */}
        <Sidebar
          user={user}
          onNewProject={() => setProjectModal(true)}
          onInvite={() => setInviteModal(true)}
        />

        {/* ── MAIN ── */}
        <div className="flex-1 flex flex-col overflow-hidden bg-white">

          {/* Project header bar */}
          {showProjectHeader && (
            <div className="h-[52px] border-b border-[#e8e8e8] bg-white flex items-center px-6 gap-3 shrink-0">
              {/* Color dot */}
              <span className="w-3 h-3 rounded-sm flex-shrink-0"
                style={{ background: getProjectColor(currentProject.id) }} />

              {/* Name */}
              {editingName ? (
                <input
                  autoFocus
                  value={editName}
                  onChange={e => setEditName(e.target.value)}
                  onBlur={saveName}
                  onKeyDown={e => { if (e.key === 'Enter') saveName(); if (e.key === 'Escape') setEditingName(false); }}
                  className="text-[14px] font-bold text-[#1e1f21] border border-[#4573d2] rounded-md px-2 py-0.5 outline-none shadow-[0_0_0_3px_rgba(69,115,210,0.1)]"
                />
              ) : (
                <button
                  onClick={() => setEditingName(true)}
                  className="text-[14px] font-bold text-[#1e1f21] hover:bg-[#f5f5f5] px-1.5 py-0.5 rounded-md transition truncate max-w-[220px]"
                >
                  {currentProject.name}
                </button>
              )}

              {/* Settings dropdown */}
              <div className="relative">
                <button onClick={() => setProjectSettingsOpen(!projectSettingsOpen)}
                  className="btn-ghost p-1 text-[#9ca3af]">
                  <ChevronDown size={13} strokeWidth={2.5} />
                </button>
                {projectSettingsOpen && (
                  <>
                    <div className="fixed inset-0 z-40" onClick={() => setProjectSettingsOpen(false)} />
                    <div className="dropdown absolute left-0 top-8 w-52 z-50 anim-scale">
                      <div className="dropdown-item" onClick={() => { setEditingName(true); setProjectSettingsOpen(false); }}>
                        <Edit3 size={13} className="text-[#6b7280]" /> Rename project
                      </div>
                      <div className="dropdown-item" onClick={() => { setInviteModal(true); setProjectSettingsOpen(false); }}>
                        <UserPlus size={13} className="text-[#6b7280]" /> Share & invite
                      </div>
                      <div className="dropdown-divider" />
                      <div className="dropdown-item danger" onClick={deleteProject}>
                        <Trash2 size={13} /> Delete project
                      </div>
                    </div>
                  </>
                )}
              </div>

              {/* Star */}
              <button onClick={() => setStarred(!starred)}
                className={cn("btn-ghost p-1 transition", starred ? "text-[#f8b84b]" : "text-[#d0d5dd] hover:text-[#9ca3af]")}>
                <Star size={14} fill={starred ? 'currentColor' : 'none'} />
              </button>

              <div className="w-px h-4 bg-[#e8e8e8] mx-1" />

              {/* Health */}
              <div className="relative">
                <button
                  onClick={() => setHealthOpen(!healthOpen)}
                  className="flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold border transition cursor-pointer"
                  style={{ color: health.dot, borderColor: `${health.dot}40`, background: `${health.dot}14` }}
                >
                  <span className="w-1.5 h-1.5 rounded-full flex-shrink-0" style={{ background: health.dot }} />
                  {health.label}
                  <ChevronDown size={10} strokeWidth={2.5} />
                </button>
                {healthOpen && (
                  <>
                    <div className="fixed inset-0 z-40" onClick={() => setHealthOpen(false)} />
                    <div className="dropdown absolute left-0 top-9 w-44 z-50 anim-scale">
                      {HEALTH.map(h => (
                        <div key={h.key} className="dropdown-item" onClick={() => saveHealth(h.key)}>
                          <span className="status-dot" style={{ background: h.dot }} />
                          {h.label}
                          {(currentProject.healthStatus || 'on_track') === h.key && (
                            <Check size={11} className="ml-auto text-[#20b472]" strokeWidth={3} />
                          )}
                        </div>
                      ))}
                    </div>
                  </>
                )}
              </div>

              <div className="flex items-center gap-2 ml-auto">
                <button onClick={() => setInviteModal(true)} className="btn-secondary text-[12px] gap-1.5 py-1.5">
                  <UserPlus size={12} /> Share
                </button>
                <button
                  onClick={() => setAISidebarOpen(!aiSidebarOpen)}
                  className={cn(
                    "btn-secondary text-[12px] gap-1.5 py-1.5 transition",
                    aiSidebarOpen && "bg-[#1e1f21] text-white border-[#1e1f21]"
                  )}
                >
                  <Sparkles size={12} className="text-[#f06a6a]" /> Co-pilot
                </button>
              </div>
            </div>
          )}

          {/* Project view tabs */}
          {showProjectTabs && (
            <nav className="h-10 border-b border-[#e8e8e8] bg-white flex items-end px-6 gap-0 shrink-0">
              {PROJECT_VIEW_TABS.map(tab => (
                <button
                  key={tab.id}
                  onClick={() => setActiveView(tab.id as any)}
                  className={cn(
                    "px-3 h-full text-[13px] font-medium border-b-2 transition cursor-pointer",
                    activeView === tab.id
                      ? "border-[#1e1f21] text-[#1e1f21] font-semibold"
                      : "border-transparent text-[#6b7280] hover:text-[#374151]"
                  )}
                >
                  {tab.label}
                </button>
              ))}
              <div className="ml-auto flex items-center pb-1">
                <button onClick={quickAddTask} className="btn-primary text-[12px] py-1.5 px-3 gap-1">
                  <Plus size={12} strokeWidth={2.5} /> Add task
                </button>
              </div>
            </nav>
          )}

          {/* Content */}
          <div className="flex-1 overflow-hidden flex relative">
            <main className="flex-1 h-full overflow-hidden">{children}</main>
            <AICopilotSidebar />
          </div>
        </div>
      </div>

      {/* ── PROJECT MODAL ── */}
      {projectModal && (
        <div className="modal-overlay anim-fade" onClick={e => e.target === e.currentTarget && setProjectModal(false)}>
          <div className="modal anim-scale">
            <div className="modal-header">
              <h3 className="modal-title flex items-center gap-2">
                <Folder size={17} className="text-[#4573d2]" /> Create project
              </h3>
              <button onClick={() => setProjectModal(false)} className="btn-ghost p-1">
                <X size={15} />
              </button>
            </div>
            <form onSubmit={saveProject}>
              <div className="modal-body space-y-4">
                <div className="form-group">
                  <label className="form-label">Project name *</label>
                  <input required value={pName} onChange={e => setPName(e.target.value)}
                    placeholder="e.g. Q3 Marketing Campaign" className="form-input" />
                </div>
                <div className="form-group">
                  <label className="form-label">Description</label>
                  <textarea value={pDesc} onChange={e => setPDesc(e.target.value)} rows={2}
                    placeholder="What's this project about?" className="form-input resize-none" />
                </div>
                <div className="form-group mb-0">
                  <label className="form-label">Budget (optional)</label>
                  <div className="relative">
                    <DollarSign size={13} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#9ca3af]" />
                    <input type="number" value={pBudget} onChange={e => setPBudget(e.target.value)}
                      placeholder="0" className="form-input pl-8" />
                  </div>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" onClick={() => setProjectModal(false)} className="btn-secondary">Cancel</button>
                <button type="submit" className="btn-primary">Create project</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ── INVITE MODAL ── */}
      {inviteModal && (
        <div className="modal-overlay anim-fade" onClick={e => e.target === e.currentTarget && setInviteModal(false)}>
          <div className="modal anim-scale">
            <div className="modal-header">
              <h3 className="modal-title flex items-center gap-2">
                <Users size={17} className="text-[#4573d2]" /> Invite teammate
              </h3>
              <button onClick={() => setInviteModal(false)} className="btn-ghost p-1"><X size={15} /></button>
            </div>
            <form onSubmit={saveInvite}>
              <div className="modal-body space-y-4">
                <div className="form-group">
                  <label className="form-label">Full name *</label>
                  <input required value={iName} onChange={e => setIName(e.target.value)}
                    placeholder="e.g. Jane Smith" className="form-input" />
                </div>
                <div className="form-group mb-0">
                  <label className="form-label">Role</label>
                  <input value={iRole} onChange={e => setIRole(e.target.value)}
                    placeholder="e.g. Designer" className="form-input" />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" onClick={() => setInviteModal(false)} className="btn-secondary">Cancel</button>
                <button type="submit" className="btn-primary">Add teammate</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
