import { useState, useEffect } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import { useUIStore, useDataStore } from '../../store/useStore';
import { db } from '../../firebase';
import { 
  collection, 
  query, 
  where, 
  onSnapshot, 
  addDoc, 
  updateDoc, 
  deleteDoc, 
  doc, 
  serverTimestamp 
} from 'firebase/firestore';
import { 
  Briefcase, 
  HelpCircle, 
  Plus, 
  TrendingUp, 
  Users, 
  Calendar, 
  FolderPlus, 
  MoreHorizontal, 
  Trash2, 
  ExternalLink, 
  ChevronRight, 
  DollarSign, 
  Layers, 
  CheckCircle,
  Clock,
  ArrowRight
} from 'lucide-react';
import { cn } from '../../lib/utils';
import { Project, Task } from '../../types';

// Row Component that monitors its own tasks for real-time progress calculation
function PortfolioProjectRow({ 
  project, 
  onSelect, 
  onDelete 
}: { 
  project: Project; 
  onSelect: () => void; 
  onDelete: () => void; 
}) {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusDropdownOpen, setStatusDropdownOpen] = useState(false);

  useEffect(() => {
    const qTasks = query(collection(db, 'projects', project.id, 'tasks'));
    const unsubscribe = onSnapshot(qTasks, (snap) => {
      const tks = snap.docs.map(doc => ({ id: doc.id, ...doc.data() } as Task));
      setTasks(tks);
      setLoading(false);
    }, (err) => {
      console.error("Error loading portfolio metrics:", err);
      setLoading(false);
    });
    return unsubscribe;
  }, [project.id]);

  const totalTasks = tasks.length;
  const completedTasks = tasks.filter(t => t.status === 'done').length;
  const percentComplete = totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0;

  const updateProjectStatus = async (status: Project['status']) => {
    try {
      const projectRef = doc(db, 'projects', project.id);
      await updateDoc(projectRef, { status });
      setStatusDropdownOpen(false);
    } catch (e) {
      console.error("Failed to update status in Portfolio:", e);
    }
  };

  const statusColors = {
    active: 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/20 dark:text-emerald-400 dark:border-emerald-900/30',
    on_hold: 'bg-amber-50 text-amber-700 border-amber-250 dark:bg-amber-950/20 dark:text-amber-400 dark:border-amber-900/30',
    completed: 'bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-950/20 dark:text-blue-400 dark:border-blue-900/40',
    cancelled: 'bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/20 dark:text-rose-400 dark:border-rose-900/40'
  };

  const formattedStatusText = {
    active: 'On Track',
    on_hold: 'At Risk',
    completed: 'Completed',
    cancelled: 'Off Track'
  };

  // Determine bullet colors
  const getProjectBulletColor = (id: string) => {
    const colors = [
      'bg-red-500 shadow-red-500/25',
      'bg-blue-500 shadow-blue-500/25',
      'bg-emerald-500 shadow-emerald-500/25',
      'bg-amber-500 shadow-amber-500/25',
      'bg-indigo-500 shadow-indigo-500/25',
      'bg-pink-500 shadow-pink-500/25',
      'bg-teal-500 shadow-teal-500/25',
      'bg-violet-600 shadow-violet-500/25',
    ];
    let sum = 0;
    for (let i = 0; i < id.length; i++) sum += id.charCodeAt(i);
    return colors[sum % colors.length];
  };

  return (
    <tr className="border-b border-zinc-150/60 dark:border-zinc-850 hover:bg-zinc-50/45 dark:hover:bg-zinc-900/20 transition-all font-semibold group">
      
      {/* 1. Project Bullet, Name, Description */}
      <td className="py-4 pl-6 pr-3 max-w-sm">
        <div className="flex items-start gap-3">
          <span className={cn("w-3 h-3 rounded-md shrink-0 mt-1 shadow-md", getProjectBulletColor(project.id))} />
          <div className="text-left min-w-0">
            <button 
              onClick={onSelect}
              className="text-zinc-900 dark:text-white font-extrabold hover:text-orange-500 dark:hover:text-orange-400 text-xs transition cursor-pointer flex items-center gap-1 leading-snug group/lnk"
            >
              <span className="truncate max-w-[200px]">{project.name || 'Untitled Project'}</span>
              <ExternalLink size={10} className="opacity-0 group-hover/lnk:opacity-100 text-zinc-400 transition" />
            </button>
            <p className="text-[10px] text-zinc-400 font-semibold truncate max-w-[240px] mt-0.5 leading-relaxed">
              {project.description || 'No workspace target outlined.'}
            </p>
          </div>
        </div>
      </td>

      {/* 2. Interactive Status Badge Dropdown */}
      <td className="py-4 px-3 relative">
        <button 
          onClick={(e) => { e.stopPropagation(); setStatusDropdownOpen(!statusDropdownOpen); }}
          className={cn(
            "px-2.5 py-1 text-[10px] font-black uppercase tracking-wider rounded-lg border cursor-pointer hover:brightness-95 active:scale-98 transition flex items-center gap-1.5 focus:outline-none",
            statusColors[project.status || 'active']
          )}
        >
          <span className="w-1.5 h-1.5 rounded-full bg-current" />
          <span>{formattedStatusText[project.status || 'active']}</span>
        </button>

        {statusDropdownOpen && (
          <>
            <div className="fixed inset-0 z-40" onClick={() => setStatusDropdownOpen(false)} />
            <div className="absolute left-3 mt-1 bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl shadow-xl p-1 z-50 w-36 text-left animate-in fade-in duration-100">
              <button 
                onClick={() => updateProjectStatus('active')}
                className="w-full text-left px-3 py-1.5 hover:bg-zinc-100 dark:hover:bg-zinc-805 text-[10.5px] font-extrabold text-emerald-600 rounded-lg cursor-pointer"
              >
                On Track
              </button>
              <button 
                onClick={() => updateProjectStatus('on_hold')}
                className="w-full text-left px-3 py-1.5 hover:bg-zinc-100 dark:hover:bg-[#2d3033] text-[10.5px] font-extrabold text-amber-600 rounded-lg cursor-pointer"
              >
                At Risk
              </button>
              <button 
                onClick={() => updateProjectStatus('cancelled')}
                className="w-full text-left px-3 py-1.5 hover:bg-zinc-100 dark:hover:bg-zinc-805 text-[10.5px] font-extrabold text-rose-600 rounded-lg cursor-pointer"
              >
                Off Track
              </button>
              <button 
                onClick={() => updateProjectStatus('completed')}
                className="w-full text-left px-3 py-1.5 hover:bg-zinc-100 dark:hover:bg-zinc-805 text-[10.5px] font-extrabold text-blue-600 rounded-lg cursor-pointer"
              >
                Completed
              </button>
            </div>
          </>
        )}
      </td>

      {/* 3. Task Progress Tracker with live counts */}
      <td className="py-4 px-3">
        {loading ? (
          <span className="text-[10px] text-zinc-400 animate-pulse font-normal">Calculating...</span>
        ) : (
          <div className="flex items-center gap-2 max-w-[150px]">
            <div className="h-2 w-full bg-zinc-100 dark:bg-zinc-800 rounded-full overflow-hidden">
              <div 
                className={cn(
                  "h-full rounded-full transition-all duration-500",
                  percentComplete >= 80 ? "bg-emerald-500" :
                  percentComplete >= 40 ? "bg-amber-500" : "bg-rose-500"
                )}
                style={{ width: `${percentComplete}%` }}
              />
            </div>
            <div className="text-right shrink-0">
              <span className="text-[10px] font-extrabold text-zinc-800 dark:text-zinc-250 block">{percentComplete}%</span>
              <span className="text-[8px] font-bold text-zinc-450 block leading-none">{completedTasks}/{totalTasks} tasks</span>
            </div>
          </div>
        )}
      </td>

      {/* 4. Target Project Budget Limit */}
      <td className="py-4 px-3 text-zinc-700 dark:text-zinc-300 font-extrabold text-xs">
        {project.budget ? (
          <div className="flex items-center gap-0.5 text-zinc-900 dark:text-zinc-200">
            <span className="text-[10px] text-zinc-400 font-bold">$</span>
            <span>{project.budget?.toLocaleString()}</span>
          </div>
        ) : (
          <span className="text-[10px] text-zinc-400 font-semibold italic">Unspecified</span>
        )}
      </td>

      {/* 5. Phase / Stage tag */}
      <td className="py-4 px-3">
        <span className="px-2 py-0.5 rounded-md bg-zinc-100 dark:bg-zinc-850 text-zinc-500 dark:text-zinc-450 font-bold text-[9px] uppercase tracking-wider">
          {project.lifecyclePhase || project.status}
        </span>
      </td>

      {/* 6. Date badge */}
      <td className="py-4 px-3 text-zinc-500 font-medium">
        <div className="flex items-center gap-1 text-[10px]">
          <Calendar size={11} className="text-zinc-350" />
          <span>{project.endDate ? String(project.endDate) : 'No due date'}</span>
        </div>
      </td>

      {/* 7. Delete project option */}
      <td className="py-4 pr-6 text-center text-zinc-400">
        <div className="flex items-center justify-end gap-1">
          <button 
            onClick={onSelect}
            className="p-1 px-1.5 hover:bg-zinc-100 dark:hover:bg-zinc-800 text-[10.5px] hover:text-orange-500 dark:hover:text-orange-400 font-black rounded-lg transition cursor-pointer"
            title="Open Workbook"
          >
            Open Project
          </button>
          
          <button 
            onClick={(e) => { e.stopPropagation(); onDelete(); }}
            className="p-1 text-zinc-350 hover:text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/20 rounded-lg opacity-0 group-hover:opacity-100 transition cursor-pointer"
            title="Delete Project workbook"
          >
            <Trash2 size={12} />
          </button>
        </div>
      </td>

    </tr>
  );
}

export default function PortfoliosView() {
  const { user } = useAuth();
  const { theme, setSelectedProjectId, setActiveView } = useUIStore();
  const { projects } = useDataStore();

  // Create Project Overlay modal form triggers
  const [isNewProjectModal, setIsNewProjectModal] = useState(false);
  const [newProjName, setNewProjName] = useState('');
  const [newProjDesc, setNewProjDesc] = useState('');
  const [newProjBudget, setNewProjBudget] = useState('');
  const [newProjPhase, setNewProjPhase] = useState<'initiation' | 'planning' | 'execution' | 'closure'>('initiation');

  // Statistics calculation helpers
  const totalCount = projects.length;
  const onTrackCount = projects.filter(p => !p.status || p.status === 'active').length;
  const atRiskCount = projects.filter(p => p.status === 'on_hold').length;
  const offTrackCount = projects.filter(p => p.status === 'cancelled').length;
  const totalBudgetVal = projects.reduce((sum, p) => sum + (p.budget || 0), 0);

  const handleCreateNewProject = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newProjName.trim() || !user) return;
    try {
      await addDoc(collection(db, 'projects'), {
        name: newProjName,
        description: newProjDesc || '',
        ownerId: user.uid,
        status: 'active',
        budget: Number(newProjBudget) || 0,
        lifecyclePhase: newProjPhase,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp()
      });
      // reset forms
      setNewProjName('');
      setNewProjDesc('');
      setNewProjBudget('');
      setIsNewProjectModal(false);
    } catch (err) {
      console.error("Failed to append workbook project to portfolio:", err);
    }
  };

  const handleDeleteProject = async (id: string) => {
    if (confirm("Are you sure you want to delete this project and clear it from the Portfolio? This cannot be undone.")) {
      try {
        await deleteDoc(doc(db, 'projects', id));
      } catch (e) {
        console.error("Failed to delete project:", e);
      }
    }
  };

  const handleSelectProject = (projectId: string) => {
    setSelectedProjectId(projectId);
    setActiveView('grid'); // switch immediately to Grid (List) view
  };

  return (
    <div className="flex flex-col h-full bg-[#f9f9fa] dark:bg-zinc-950 overflow-y-auto no-scrollbar">
      
      {/* 1. ASANA DEEP WATERMARK HEADER BAR */}
      <div className="h-14 bg-white dark:bg-zinc-900 border-b border-zinc-200/80 dark:border-zinc-800/80 px-6 flex items-center justify-between shrink-0 shadow-3xs">
        <div className="flex items-center gap-2">
          <Briefcase className="w-5 h-5 text-indigo-505 animate-pulse" />
          <h1 className="text-sm font-black text-zinc-900 dark:text-white tracking-tight flex items-center gap-1.5 cursor-pointer">
            <span>Portfolios</span>
            <ChevronRight size={14} className="text-zinc-400" />
            <span className="text-zinc-500 text-xs font-semibold">Workspace tracking</span>
          </h1>
        </div>
        <div className="flex items-center gap-4 text-xs font-bold text-zinc-500">
          <button 
            onClick={() => setIsNewProjectModal(true)}
            className="px-4 py-2 bg-zinc-90 w-full bg-zinc-900 hover:bg-zinc-800 dark:bg-zinc-100 dark:hover:bg-zinc-200 text-white dark:text-zinc-900 text-[10.5px] font-black uppercase tracking-wider rounded-xl cursor-pointer flex items-center gap-1 shadow-md"
          >
            <Plus size={12} className="stroke-[3]" />
            <span>New Portfolio Project</span>
          </button>
        </div>
      </div>

      {/* 2. STATS HIGHLIGHTS RAILS */}
      <div className="p-6 md:p-8 max-w-7xl mx-auto w-full space-y-8 text-left">
        
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          
          {/* Card 1: Portfoli projects Count */}
          <div className="bg-white dark:bg-zinc-900 border border-zinc-250/50 dark:border-zinc-850 p-5 rounded-[1.8rem] shadow-xs">
            <span className="text-[10px] font-bold text-zinc-400 uppercase tracking-widest block">Workbook projects</span>
            <div className="flex items-baseline gap-2 mt-2">
              <span className="text-2xl font-black text-zinc-900 dark:text-white">{totalCount}</span>
              <span className="text-[10px] text-zinc-400 font-bold">active tracks</span>
            </div>
            <div className="h-1 w-full bg-zinc-100 dark:bg-zinc-800 rounded-full mt-3 overflow-hidden">
              <div className="h-full bg-indigo-550 rounded-full" style={{ width: '100%' }} />
            </div>
          </div>

          {/* Card 2: On Track */}
          <div className="bg-white dark:bg-zinc-900 border border-zinc-250/50 dark:border-zinc-850 p-5 rounded-[1.8rem] shadow-xs">
            <span className="text-[10px] font-bold text-emerald-550 uppercase tracking-widest block">On Track Status</span>
            <div className="flex items-baseline gap-2 mt-2">
              <span className="text-2xl font-black text-emerald-600 dark:text-emerald-400">{onTrackCount}</span>
              <span className="text-[10px] text-zinc-400 font-bold">of {totalCount} total</span>
            </div>
            <div className="h-1 w-full bg-zinc-100 dark:bg-zinc-800 rounded-full mt-3 overflow-hidden">
              <div 
                className="h-full bg-emerald-500 rounded-full" 
                style={{ width: `${totalCount > 0 ? (onTrackCount / totalCount) * 100 : 0}%` }} 
              />
            </div>
          </div>

          {/* Card 3: At Risk (Hold / Warning) */}
          <div className="bg-white dark:bg-zinc-900 border border-zinc-250/50 dark:border-zinc-850 p-5 rounded-[1.8rem] shadow-xs">
            <span className="text-[10px] font-bold text-amber-550 uppercase tracking-widest block">At Risk / Warning</span>
            <div className="flex items-baseline gap-2 mt-2">
              <span className="text-2xl font-black text-amber-600 dark:text-amber-400">{atRiskCount}</span>
              <span className="text-[10px] text-zinc-400 font-bold">pending review</span>
            </div>
            <div className="h-1 w-full bg-zinc-100 dark:bg-zinc-800 rounded-full mt-3 overflow-hidden">
              <div 
                className="h-full bg-amber-500 rounded-full" 
                style={{ width: `${totalCount > 0 ? (atRiskCount / totalCount) * 100 : 0}%` }} 
              />
            </div>
          </div>

          {/* Card 4: Total Portfolio Capital Allocation */}
          <div className="bg-white dark:bg-zinc-900 border border-zinc-250/50 dark:border-zinc-850 p-5 rounded-[1.8rem] shadow-xs">
            <span className="text-[10px] font-bold text-rose-550 uppercase tracking-widest block">Total Budget Pool</span>
            <div className="flex items-baseline gap-2 mt-2 leading-none">
              <span className="text-[11px] font-semibold text-zinc-450">$</span>
              <span className="text-xl font-black text-zinc-900 dark:text-white">{totalBudgetVal.toLocaleString()}</span>
            </div>
            <div className="h-1 w-full bg-zinc-100 dark:bg-zinc-800 rounded-full mt-3 overflow-hidden">
              <div className="h-full bg-gradient-to-r from-orange-500 to-rose-500 rounded-full" style={{ width: '100%' }} />
            </div>
          </div>

        </div>

        {/* 3. MULTI PROJECT WORKBOOK TABLE LIST */}
        <div className="bg-white dark:bg-zinc-900 border border-zinc-200/80 dark:border-zinc-850 rounded-[2rem] shadow-sm overflow-hidden">
          
          <div className="p-6 border-b border-zinc-100 dark:border-zinc-800 flex items-center justify-between">
            <div>
              <h3 className="text-sm font-black text-zinc-900 dark:text-white uppercase tracking-wider">All project workbooks</h3>
              <p className="text-zinc-400 text-[11px] font-semibold mt-0.5">A single status cockpit monitoring milestones and cash flows across workspaces.</p>
            </div>
            
            {/* Legend guide */}
            <div className="flex items-center gap-4 text-[9px] font-extrabold uppercase tracking-widest text-zinc-400">
              <div className="flex items-center gap-1">
                <span className="w-2 h-2 rounded-full bg-emerald-505" />
                <span>On Track</span>
              </div>
              <div className="flex items-center gap-1">
                <span className="w-2 h-2 rounded-full bg-amber-505" />
                <span>At Risk</span>
              </div>
              <div className="flex items-center gap-1">
                <span className="w-2 h-2 rounded-full bg-rose-505" />
                <span>Off Track</span>
              </div>
            </div>
          </div>

          <div className="overflow-x-auto no-scrollbar">
            <table className="w-full text-left">
              <thead>
                <tr className="bg-zinc-50/50 dark:bg-zinc-900/10 border-b border-zinc-200/80 dark:border-zinc-850 text-zinc-400 dark:text-zinc-500 font-black tracking-tight text-[11px] uppercase">
                  <th className="py-4 pl-6 pr-3">Portfolio project</th>
                  <th className="py-4 px-3 w-32">Status</th>
                  <th className="py-4 px-3 w-44">Task progress</th>
                  <th className="py-4 px-3 w-32">Starting budget</th>
                  <th className="py-4 px-3 w-32">Stage/Phase</th>
                  <th className="py-4 px-3 w-32">Due date</th>
                  <th className="py-4 pr-6 text-center w-40">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-150/45 dark:divide-zinc-850/65">
                {projects.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="py-16 text-center opacity-65 flex flex-col items-center justify-center">
                      <Briefcase className="w-8 h-8 text-zinc-300 dark:text-zinc-755 mb-2" />
                      <p className="text-xs font-black text-zinc-400 uppercase tracking-widest">No Projects Added to Portfolio</p>
                      <button 
                        onClick={() => setIsNewProjectModal(true)}
                        className="mt-4 px-4 py-2 bg-orange-500 hover:bg-orange-600 text-white rounded-xl text-xs font-black shadow-lg"
                      >
                        Create Project Workbook
                      </button>
                    </td>
                  </tr>
                ) : (
                  projects.map(p => (
                    <PortfolioProjectRow 
                      key={p.id} 
                      project={p}
                      onSelect={() => handleSelectProject(p.id)}
                      onDelete={() => handleDeleteProject(p.id)}
                    />
                  ))
                )}
              </tbody>
            </table>
          </div>

        </div>

        {/* 4. EXPLANATORY HERO BOX MOCK UP */}
        <div className="bg-zinc-50 dark:bg-zinc-900/40 rounded-2xl border border-zinc-200/40 dark:border-zinc-850 p-6 flex flex-col md:flex-row items-center justify-between gap-6">
          <div className="flex gap-4">
            <div className="w-12 h-12 bg-white dark:bg-zinc-900 rounded-xl flex items-center justify-center shrink-0 shadow-3xs border dark:border-zinc-800">
              <Clock className="text-orange-555 w-6 h-6 animate-pulse" />
            </div>
            <div>
              <h4 className="text-xs font-extrabold text-zinc-900 dark:text-white uppercase tracking-wider">How Zenith Portfolios keep you in sync</h4>
              <p className="text-[11px] text-zinc-400 max-w-xl font-medium mt-1 leading-relaxed">
                Portfolios aggregates live milestones status checkpoints and resource allocations from individual project columns instantly. Any updates in Grid table, due dates completed, or budgets are synced to this PMO viewport immediately.
              </p>
            </div>
          </div>
          <button 
            onClick={() => setIsNewProjectModal(true)}
            className="px-5 py-2.5 bg-zinc-100 hover:bg-zinc-200 dark:bg-zinc-805 dark:hover:bg-zinc-800 text-zinc-850 dark:text-zinc-200 text-xs font-bold rounded-xl transition border border-zinc-205/40 flex items-center gap-1.5 shrink-0"
          >
            <span>Launch active workspace</span>
            <ArrowRight size={12} className="stroke-[2.5]" />
          </button>
        </div>

      </div>

      {/* NEW PORTFOLIO PROJECT DIALOG MODAL */}
      {isNewProjectModal && (
        <div className="fixed inset-0 bg-black/65 flex items-center justify-center p-4 z-[999] backdrop-blur-sm animate-in fade-in duration-155">
          <div className="bg-white dark:bg-zinc-900 rounded-[2rem] border border-zinc-205 dark:border-zinc-805 p-8 max-w-md w-full shadow-2xl text-left">
            <div className="flex items-center justify-between pb-4 border-b border-zinc-100 dark:border-zinc-800 mb-6 col">
              <div className="flex items-center gap-2">
                <FolderPlus className="text-orange-500 w-5 h-5" />
                <h3 className="text-base font-extrabold text-zinc-900 dark:text-white">Add Project to Portfolio</h3>
              </div>
              <button 
                onClick={() => setIsNewProjectModal(false)}
                className="p-1 rounded-full hover:bg-zinc-100 dark:hover:bg-zinc-805 text-zinc-400 cursor-pointer"
              >
                <Plus size={16} className="rotate-45" />
              </button>
            </div>

            <form onSubmit={handleCreateNewProject} className="space-y-4">
              <div>
                <label className="block text-[9.5px] font-black uppercase tracking-wider text-zinc-400 mb-1.5">Project workbook name</label>
                <input 
                  type="text" 
                  value={newProjName}
                  onChange={e => setNewProjName(e.target.value)}
                  placeholder="e.g. Apollo Migration Specs"
                  required
                  className="w-full bg-zinc-50 dark:bg-zinc-950 text-zinc-800 dark:text-white px-4 py-2.5 rounded-xl border border-zinc-200 dark:border-zinc-805 text-xs font-semibold outline-none focus:border-orange-500 focus:ring-1 focus:ring-orange-505"
                />
              </div>

              <div>
                <label className="block text-[9.5px] font-black uppercase tracking-wider text-zinc-400 mb-1.5">Short Description</label>
                <textarea 
                  value={newProjDesc}
                  onChange={e => setNewProjDesc(e.target.value)}
                  placeholder="Insert short workbook targets..."
                  rows={2}
                  className="w-full bg-zinc-50 dark:bg-zinc-950 text-zinc-850 dark:text-white px-4 py-2.5 rounded-xl border border-zinc-200 dark:border-zinc-805 text-xs font-semibold outline-none focus:border-orange-505 focus:ring-1 focus:ring-orange-505 resize-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[9.5px] font-black uppercase tracking-wider text-zinc-400 mb-1.5">Starting currency cap ($)</label>
                  <input 
                    type="number" 
                    value={newProjBudget}
                    onChange={e => setNewProjBudget(e.target.value)}
                    placeholder="e.g. 50000"
                    className="w-full bg-zinc-50 dark:bg-zinc-950 text-zinc-850 dark:text-white px-3.5 py-2.5 rounded-xl border border-zinc-200 dark:border-zinc-805 text-xs font-semibold outline-none focus:border-orange-505 focus:ring-1 focus:ring-orange-505"
                  />
                </div>

                <div>
                  <label className="block text-[9.5px] font-black uppercase tracking-wider text-zinc-400 mb-1.5">Initial stage</label>
                  <select 
                    value={newProjPhase}
                    onChange={e => setNewProjPhase(e.target.value as any)}
                    className="w-full bg-zinc-50 dark:bg-zinc-950 text-zinc-700 dark:text-zinc-205 px-3 py-2.5 rounded-xl border border-zinc-200 dark:border-zinc-805 text-xs font-semibold outline-none cursor-pointer"
                  >
                    <option value="initiation">Initiation</option>
                    <option value="planning">Planning</option>
                    <option value="execution">Execution</option>
                    <option value="closure">Closure</option>
                  </select>
                </div>
              </div>

              <div className="pt-4 flex items-center justify-end gap-2.5">
                <button 
                  type="button" 
                  onClick={() => setIsNewProjectModal(false)}
                  className="px-4 py-2 bg-zinc-100 hover:bg-zinc-200 dark:bg-zinc-800 dark:hover:bg-zinc-755 text-zinc-600 dark:text-zinc-200 rounded-xl text-xs font-bold cursor-pointer"
                >
                  Cancel
                </button>
                <button 
                  type="submit" 
                  className="px-5 py-2 bg-zinc-900 hover:bg-zinc-800 dark:bg-white dark:hover:bg-zinc-100 text-white dark:text-zinc-900 rounded-xl text-xs font-black cursor-pointer shadow-md"
                >
                  Create and add
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
}
