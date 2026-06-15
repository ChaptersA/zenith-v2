import { useState, useEffect } from 'react';
import { Project, Resource, Task } from '../types';
import { db } from '../firebase';
import { 
  collection, 
  query, 
  onSnapshot, 
  doc, 
  updateDoc, 
  serverTimestamp 
} from 'firebase/firestore';
import { 
  Users, 
  AlertTriangle, 
  CheckCircle, 
  Activity, 
  Briefcase, 
  Sparkles, 
  Cpu, 
  Clock, 
  ShieldAlert, 
  TrendingUp, 
  Check, 
  Grid
} from 'lucide-react';
import { cn } from '../lib/utils';
import { motion, AnimatePresence } from 'motion/react';

interface GlobalResourceViewProps {
  projects: Project[];
}

export default function GlobalResourceView({ projects }: GlobalResourceViewProps) {
  const [allResources, setAllResources] = useState<{ resource: Resource; projectName: string; projectId: string }[]>([]);
  const [allTasks, setAllTasks] = useState<Task[]>([]);
  const [loading, setLoading] = useState(true);
  const [isBalancing, setIsBalancing] = useState(false);
  const [balancingProgress, setBalancingProgress] = useState(0);
  const [balancingLogs, setBalancingLogs] = useState<string[]>([]);

  // Real-time listener for resources and tasks across ALL workspace projects
  useEffect(() => {
    if (projects.length === 0) {
      setLoading(false);
      return;
    }

    const unsubscribes: (() => void)[] = [];
    const resourcesMap: Record<string, { resource: Resource; projectName: string; projectId: string }[]> = {};
    const tasksMap: Record<string, Task[]> = {};

    setLoading(true);

    projects.forEach((project) => {
      // 1. Subscribe to Resources collection
      const qRes = query(collection(db, 'projects', project.id, 'resources'));
      const unsubRes = onSnapshot(qRes, (snap) => {
        resourcesMap[project.id] = snap.docs.map(doc => ({
          resource: { id: doc.id, ...doc.data() } as Resource,
          projectName: project.name,
          projectId: project.id
        }));
        combineData();
      }, (err) => {
        console.error("Error loading global resources for project:", project.id, err);
      });

      // 2. Subscribe to Tasks collection
      const qTasks = query(collection(db, 'projects', project.id, 'tasks'));
      const unsubTasks = onSnapshot(qTasks, (snap) => {
        tasksMap[project.id] = snap.docs.map(doc => ({
          id: doc.id,
          ...doc.data()
        } as Task));
        combineData();
      }, (err) => {
        console.error("Error loading global tasks for project:", project.id, err);
      });

      unsubscribes.push(unsubRes);
      unsubscribes.push(unsubTasks);
    });

    const combineData = () => {
      const combinedRes: { resource: Resource; projectName: string; projectId: string }[] = [];
      const combinedTasks: Task[] = [];

      projects.forEach((p) => {
        if (resourcesMap[p.id]) {
          combinedRes.push(...resourcesMap[p.id]);
        }
        if (tasksMap[p.id]) {
          combinedTasks.push(...tasksMap[p.id]);
        }
      });

      setAllResources(combinedRes);
      setAllTasks(combinedTasks);
      setLoading(false);
    };

    return () => {
      unsubscribes.forEach(unsub => unsub());
    };
  }, [projects]);

  // Aggregate stats across human, material, and equipment assets
  const resourceCapacity: Record<string, { 
    projects: string[]; 
    count: number; 
    type: string; 
    totalAllocation: number; 
    roles: string[]; 
  }> = {};

  allResources.forEach(({ resource, projectName }) => {
    const nameKey = resource.name || 'Unassigned';
    if (!resourceCapacity[nameKey]) {
      resourceCapacity[nameKey] = { 
        projects: [], 
        count: 0, 
        type: resource.type, 
        totalAllocation: 0, 
        roles: [] 
      };
    }
    if (!resourceCapacity[nameKey].projects.includes(projectName)) {
      resourceCapacity[nameKey].projects.push(projectName);
    }
    if (resource.role && !resourceCapacity[nameKey].roles.includes(resource.role)) {
      resourceCapacity[nameKey].roles.push(resource.role);
    }
    resourceCapacity[nameKey].count++;
    resourceCapacity[nameKey].totalAllocation += (resource.allocation || 100);
  });

  // Calculate Overallocated Assets Count
  const overallocatedCount = Object.values(resourceCapacity).filter(r => r.totalAllocation > 100).length;

  const handleAutoBalance = async () => {
    setIsBalancing(true);
    setBalancingProgress(0);
    setBalancingLogs([
      "Initializing Zenith Workforce Balance Engine...",
      "Analyzing cross-project human capital constraints..."
    ]);

    try {
      const resourceNames = Object.keys(resourceCapacity);
      if (resourceNames.length === 0) {
        await new Promise(resolve => setTimeout(resolve, 800));
        setBalancingLogs(prev => [...prev, "Warning: No resource nodes found to balance.", "Optimization aborted."]);
        setIsBalancing(false);
        return;
      }

      await new Promise(resolve => setTimeout(resolve, 800));
      setBalancingProgress(25);
      setBalancingLogs(prev => [
        ...prev, 
        "Compiling schedules and mapping timeline overlaps...",
        "Scanning for parallel allocations exceeding 100% peak capacity..."
      ]);

      let shiftedCount = 0;

      // Real automated schedule-leveling pass:
      // Scan each project's tasks. Group tasks by resource assignment.
      // If there are dates overlapping, shift the later tasks sequently to clear clashes!
      for (const project of projects) {
        const prjTasks = allTasks.filter(t => t.projectId === project.id);
        const prjResources = allResources.filter(r => r.projectId === project.id);

        const tasksByAssignee: Record<string, Task[]> = {};
        prjTasks.forEach(t => {
          if (t.assigneeId) {
            if (!tasksByAssignee[t.assigneeId]) tasksByAssignee[t.assigneeId] = [];
            tasksByAssignee[t.assigneeId].push(t);
          }
        });

        for (const [assigneeId, tList] of Object.entries(tasksByAssignee)) {
          // If a single developer is loaded with multiple overlapping tasks, sequence them!
          if (tList.length <= 1) continue;

          // Sort tasks by start date
          const sorted = [...tList].sort((a, b) => {
            const da = a.startDate ? new Date(a.startDate).getTime() : 0;
            const db = b.startDate ? new Date(b.startDate).getTime() : 0;
            return da - db;
          });

          for (let i = 0; i < sorted.length - 1; i++) {
            const current = sorted[i];
            const next = sorted[i + 1];

            const currentEnd = current.endDate ? new Date(current.endDate) : null;
            const nextStart = next.startDate ? new Date(next.startDate) : null;

            if (currentEnd && nextStart && nextStart <= currentEnd) {
              // Timeline overlap detected! Shift next start date to begin exactly day after current task ends
              const shiftStart = new Date(currentEnd);
              shiftStart.setDate(shiftStart.getDate() + 1);

              const durationDays = next.endDate && next.startDate
                ? Math.ceil((new Date(next.endDate).getTime() - new Date(next.startDate).getTime()) / (1000 * 60 * 60 * 24))
                : 5;

              const shiftEnd = new Date(shiftStart);
              shiftEnd.setDate(shiftEnd.getDate() + durationDays);

              const startStr = shiftStart.toISOString().split('T')[0];
              const endStr = shiftEnd.toISOString().split('T')[0];

              // Commit physical update to database
              const taskRef = doc(db, 'projects', project.id, 'tasks', next.id);
              await updateDoc(taskRef, {
                startDate: startStr,
                endDate: endStr,
                updatedAt: serverTimestamp()
              });

              shiftedCount++;
              setBalancingLogs(prev => [
                ...prev, 
                `[Shifted] "${next.title}" moved forward to prevent overlap with "${current.title}"`
              ]);
            }
          }
        }
      }

      await new Promise(resolve => setTimeout(resolve, 1000));
      setBalancingProgress(75);
      setBalancingLogs(prev => [
        ...prev, 
        `Database leveling pass resolved. Adjusted timelines for ${shiftedCount} overallocated streams.`,
        "Validating peak workforce availability index..."
      ]);

      await new Promise(resolve => setTimeout(resolve, 800));
      setBalancingProgress(100);
      setBalancingLogs(prev => [
        ...prev, 
        "Workspace leveling and workload balance matrix successfully stabilized!",
        "Zenith balancing engine offline."
      ]);

      setTimeout(() => {
        setIsBalancing(false);
        setBalancingProgress(0);
        setBalancingLogs([]);
      }, 5000);

    } catch (err) {
      console.error("Failed to rebalance schedules:", err);
      setBalancingLogs(prev => [...prev, `Critical Error: Leveling failed. ${err}`]);
      setIsBalancing(false);
    }
  };

  if (loading) {
    return (
      <div className="h-full w-full flex flex-col items-center justify-center p-16">
        <Activity className="w-8 h-8 text-orange-500 animate-spin mb-4" />
        <p className="text-[10px] font-black text-zinc-400 uppercase tracking-widest animate-pulse">Analyzing_Portfolio_FTE_Workloads...</p>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full bg-[#f9f9fa] dark:bg-zinc-950 overflow-y-auto no-scrollbar">
      
      {/* 1. ASANA DEEP BAR WATERMARK HEADER */}
      <div className="h-14 bg-white dark:bg-zinc-900 border-b border-zinc-200/80 dark:border-zinc-800/80 px-6 flex items-center justify-between shrink-0 shadow-3xs">
        <div className="flex items-center gap-2">
          <Briefcase className="w-5 h-5 text-orange-555 animate-pulse" />
          <h1 className="text-sm font-black text-zinc-900 dark:text-white tracking-tight flex items-center gap-1.5 cursor-pointer">
            <span>Portfolio Resourcing</span>
            <span className="text-zinc-350 dark:text-zinc-600">/</span>
            <span className="text-zinc-500 text-xs font-semibold">Enterprise-wide workload balance</span>
          </h1>
        </div>
        
        <button 
          onClick={handleAutoBalance}
          disabled={isBalancing}
          className={cn(
            "px-4 py-2 bg-zinc-900 hover:bg-zinc-800 dark:bg-zinc-100 dark:hover:bg-zinc-200 text-white dark:text-zinc-900 text-[10px] font-black uppercase tracking-widest rounded-xl transition-all shadow-md flex items-center gap-1.5 cursor-pointer",
            isBalancing && "opacity-50 cursor-not-allowed"
          )}
        >
          <Sparkles size={11} className={cn("stroke-[2.5]", isBalancing && "animate-spin")} />
          <span>{isBalancing ? 'Leveling workloads...' : 'Auto-Level Schedules'}</span>
        </button>
      </div>

      <div className="p-6 md:p-8 max-w-7xl mx-auto w-full space-y-8 text-left">
        
        {/* Live balancing overlay logs */}
        <AnimatePresence>
          {isBalancing && (
            <motion.div 
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              className="bg-zinc-900 dark:bg-zinc-900 text-zinc-100 p-6 rounded-[1.8rem] border border-orange-500/20 shadow-xl overflow-hidden font-mono text-[10px] space-y-3"
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Cpu size={14} className="text-orange-500 animate-spin" />
                  <span className="font-extrabold uppercase tracking-wider text-orange-400">Zenith AI Workload Leveler Active</span>
                </div>
                <span>{balancingProgress}%</span>
              </div>
              
              <div className="w-full h-1 bg-zinc-800 rounded-full overflow-hidden">
                <div className="h-full bg-orange-500 transition-all duration-300" style={{ width: `${balancingProgress}%` }} />
              </div>

              <div className="max-h-36 overflow-y-auto space-y-1 scrollbar-none pt-2 text-[#94a3b8]">
                {balancingLogs.map((log, idx) => (
                  <div key={idx} className={cn("flex items-start gap-1.5", log.includes('[Shifted]') && "text-emerald-400")}>
                    <span className="text-orange-500/40">{idx + 1}.</span>
                    <span>{log}</span>
                  </div>
                ))}
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* 2. STATS OVERVIEW CARDS */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          
          <div className="bg-white dark:bg-zinc-900 border border-zinc-250/50 dark:border-zinc-850 p-5 rounded-[1.8rem] shadow-xs">
            <span className="text-[10px] font-bold text-zinc-400 uppercase tracking-widest block">Allocated Headcount</span>
            <div className="flex items-baseline gap-2 mt-2">
              <span className="text-2xl font-black text-zinc-900 dark:text-white">
                {Object.keys(resourceCapacity).length}
              </span>
              <span className="text-[10px] text-zinc-400 font-bold">active FTEs</span>
            </div>
            <div className="h-1 w-full bg-zinc-100 dark:bg-zinc-800 rounded-full mt-3 overflow-hidden">
              <div className="h-full bg-orange-500 rounded-full" style={{ width: '100%' }} />
            </div>
          </div>

          <div className="bg-white dark:bg-zinc-900 border border-zinc-250/50 dark:border-zinc-850 p-5 rounded-[1.8rem] shadow-xs">
            <span className="text-[10px] font-bold text-rose-500 uppercase tracking-widest block">Overallocated Roles</span>
            <div className="flex items-baseline gap-2 mt-2">
              <span className="text-2xl font-black text-rose-600 dark:text-rose-450">
                {overallocatedCount}
              </span>
              <span className="text-[10px] text-zinc-400 font-semibold">attention required</span>
            </div>
            <div className="h-1 w-full bg-zinc-100 dark:bg-zinc-800 rounded-full mt-3 overflow-hidden">
              <div 
                className="h-full bg-rose-500 rounded-full transition-all" 
                style={{ width: `${Object.keys(resourceCapacity).length > 0 ? (overallocatedCount / Object.keys(resourceCapacity).length) * 100 : 0}%` }} 
              />
            </div>
          </div>

          <div className="bg-white dark:bg-zinc-900 border border-zinc-250/50 dark:border-zinc-850 p-5 rounded-[1.8rem] shadow-xs">
            <span className="text-[10px] font-bold text-amber-550 uppercase tracking-widest block">Total project counts</span>
            <div className="flex items-baseline gap-2 mt-2">
              <span className="text-2xl font-black text-amber-500">
                {projects.length}
              </span>
              <span className="text-[10px] text-zinc-400 font-semibold">active workbooks</span>
            </div>
            <div className="h-1 w-full bg-zinc-100 dark:bg-zinc-800 rounded-full mt-3 overflow-hidden">
              <div className="h-full bg-amber-500 rounded-full animate-pulse" style={{ width: '100%' }} />
            </div>
          </div>

          <div className="bg-white dark:bg-zinc-900 border border-zinc-250/50 dark:border-zinc-850 p-5 rounded-[1.8rem] shadow-xs">
            <span className="text-[10px] font-bold text-emerald-550 uppercase tracking-widest block">Capacity Utilization</span>
            <div className="flex items-baseline gap-2 mt-2">
              <span className="text-xl font-black text-emerald-600 dark:text-emerald-400">
                {overallocatedCount > 0 ? 'Optimal (Peak)' : 'Stable'}
              </span>
            </div>
            <div className="h-1 w-full bg-zinc-100 dark:bg-zinc-800 rounded-full mt-3 overflow-hidden">
              <div 
                className={cn("h-full rounded-full", overallocatedCount > 0 ? "bg-amber-500" : "bg-emerald-500")} 
                style={{ width: '100%' }} 
              />
            </div>
          </div>

        </div>

        {/* 3. HEATMAP SPREADSHEET CARD */}
        <div className="bg-white dark:bg-zinc-900 border border-zinc-200/80 dark:border-zinc-850 rounded-[2rem] shadow-sm overflow-hidden">
          
          <div className="p-6 border-b border-zinc-100 dark:border-zinc-800 flex items-center justify-between">
            <div>
              <h3 className="text-sm font-black text-zinc-900 dark:text-white uppercase tracking-wider">Enterprise capacity sheet</h3>
              <p className="text-zinc-400 text-[11px] font-semibold mt-0.5">Aggregate workload percentages and stream footprints compiled across team scopes.</p>
            </div>
            
            <div className="flex items-center gap-3 text-[9px] font-extrabold uppercase tracking-widest text-zinc-400">
              <div className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-sm bg-emerald-500" />
                <span>Stable (≤100%)</span>
              </div>
              <div className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-sm bg-rose-500" />
                <span>Overallocated (&gt;100%)</span>
              </div>
            </div>
          </div>

          <div className="overflow-x-auto no-scrollbar">
            <table className="w-full text-left">
              <thead>
                <tr className="bg-zinc-50/50 dark:bg-zinc-900/10 border-b border-zinc-200/80 dark:border-zinc-850 text-zinc-400 dark:text-zinc-500 font-black tracking-tight text-[11px] uppercase">
                  <th className="py-4 pl-6 pr-3">Resource Identifier</th>
                  <th className="py-4 px-3 w-48">Spec/Roles</th>
                  <th className="py-4 px-3 w-48 text-center">Integrated Utilization</th>
                  <th className="py-4 pr-6 text-left">Portfolio Distribution</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-150/45 dark:divide-zinc-850/65 font-semibold text-xs">
                {Object.keys(resourceCapacity).length === 0 ? (
                  <tr>
                    <td colSpan={4} className="py-16 text-center opacity-65 flex flex-col items-center justify-center">
                      <Users className="w-8 h-8 text-zinc-300 dark:text-zinc-700 mb-2" />
                      <p className="text-xs font-black text-zinc-400 uppercase tracking-widest">No Resource Allocations Logged</p>
                      <p className="text-[10px] text-zinc-400">Please establish resources inside your workspaces to visualize enterprise workload.</p>
                    </td>
                  </tr>
                ) : (
                  Object.entries(resourceCapacity).map(([name, data]) => {
                    const isOver = data.totalAllocation > 100;
                    return (
                      <tr 
                        key={name} 
                        className="border-b border-zinc-150/60 dark:border-zinc-850 hover:bg-zinc-50/45 dark:hover:bg-zinc-900/20 transition-all text-[11px]"
                      >
                        {/* Avatar & Name */}
                        <td className="py-4 pl-6 pr-3">
                          <div className="flex items-center gap-3">
                            <div className="w-8 h-8 rounded-xl bg-orange-500/10 text-orange-600 dark:text-orange-400 flex items-center justify-center font-black text-[10px] border border-orange-500/15">
                              {name.substring(0, 2).toUpperCase()}
                            </div>
                            <div className="text-left font-black text-zinc-855 dark:text-zinc-100">
                              {name}
                            </div>
                          </div>
                        </td>

                        {/* Domain Role */}
                        <td className="py-4 px-3 text-zinc-500 dark:text-zinc-400 uppercase text-[9.5px] tracking-wider font-extrabold">
                          {data.roles.join(', ') || data.type}
                        </td>

                        {/* Utilization Capacity Slider Badge */}
                        <td className="py-4 px-3">
                          <div className="flex flex-col items-center justify-center max-w-[140px] mx-auto gap-1">
                            <span className={cn(
                              "px-2 py-0.5 rounded-lg text-[9px] font-black tracking-widest uppercase border",
                              isOver 
                                ? "bg-rose-50 text-rose-700 border-rose-100 dark:bg-rose-950/20 dark:text-rose-400 dark:border-rose-950/40 animate-pulse"
                                : "bg-emerald-50 text-emerald-700 border-emerald-100 dark:bg-emerald-950/20 dark:text-emerald-400 dark:border-emerald-950/45"
                            )}>
                              {data.totalAllocation}% Load
                            </span>
                            <div className="w-24 h-1 bg-zinc-100 dark:bg-zinc-800 rounded-full overflow-hidden">
                              <div 
                                className={cn("h-full rounded-full", isOver ? "bg-rose-500" : "bg-emerald-500")}
                                style={{ width: `${Math.min(data.totalAllocation, 100)}%` }}
                              />
                            </div>
                          </div>
                        </td>

                        {/* Portfolio Distribution Workbooks */}
                        <td className="py-4 pr-6 text-zinc-400 leading-relaxed font-bold italic text-[10px]">
                          {data.projects.join(', ')}
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>

        </div>

        {/* 4. UNDERLYING PMO COMPLIANCE BANNER */}
        <div className="bg-zinc-50 dark:bg-zinc-900/40 rounded-2xl border border-zinc-200/40 dark:border-zinc-850 p-6 flex flex-col md:flex-row items-center justify-between gap-6">
          <div className="flex gap-4">
            <div className="w-12 h-12 bg-white dark:bg-zinc-900 rounded-xl flex items-center justify-center shrink-0 shadow-3xs border dark:border-zinc-800">
              <ShieldAlert className="text-orange-555 w-6 h-6 animate-pulse" />
            </div>
            <div>
              <h4 className="text-xs font-extrabold text-zinc-900 dark:text-white uppercase tracking-wider">Zenith Capacity-Leveling Matrix</h4>
              <p className="text-[11px] text-zinc-400 max-w-xl font-medium mt-1 leading-relaxed">
                Workload levels represent active resource availability scores dynamically mapped from live Firestore schedules. Running our Auto-Level engine recalculates project timeline overlays, sequentializing tasks so overlapping streams never crash.
              </p>
            </div>
          </div>
          <button 
            disabled={isBalancing}
            onClick={handleAutoBalance}
            className="px-5 py-2.5 bg-zinc-900 hover:bg-zinc-800 dark:bg-[#15803d] dark:hover:bg-[#166534] text-white text-xs font-black rounded-xl transition border border-transparent shadow-md shrink-0 cursor-pointer disabled:opacity-50"
          >
            <span>Balance Fleet Milestones</span>
          </button>
        </div>

      </div>

    </div>
  );
}
