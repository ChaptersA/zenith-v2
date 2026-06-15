import { useState, useEffect, useMemo } from 'react';
import { Task, Project } from '../../types';
import { db } from '../../firebase';
import { collection, onSnapshot } from 'firebase/firestore';
import { 
  TrendingUp, 
  CheckCircle, 
  Clock, 
  AlertTriangle, 
  Users, 
  DollarSign, 
  Sparkles, 
  Briefcase, 
  BarChart4, 
  Activity, 
  Lock
} from 'lucide-react';
import { 
  ResponsiveContainer, 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  PieChart, 
  Pie, 
  Cell, 
  Legend, 
  AreaChart, 
  Area 
} from 'recharts';
import { cn } from '../../lib/utils';

interface ProjectDashboardViewProps {
  tasks: Task[];
  project: Project;
}

export default function ProjectDashboardView({ tasks, project }: ProjectDashboardViewProps) {
  const [resources, setResources] = useState<{ id: string; name: string; role?: string }[]>([]);

  // Subscribing to project resources to display correct collaborator names
  useEffect(() => {
    if (!project?.id) return;
    const q = collection(db, 'projects', project.id, 'resources');
    const unsubscribe = onSnapshot(q, (snapshot) => {
      setResources(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as any)));
    }, (error) => {
      console.error("Dashboard resources load error:", error);
    });
    return unsubscribe;
  }, [project?.id]);

  // Calculations for stats metrics
  const totalTasks = tasks.length;
  const completedTasksCount = tasks.filter(t => t.status === 'done').length;
  const activeTasksCount = tasks.filter(t => t.status === 'in_progress').length;
  const blockedTasksCount = tasks.filter(t => t.status === 'blocked').length;
  const reviewTasksCount = tasks.filter(t => t.status === 'review').length;
  const todoTasksCount = tasks.filter(t => t.status === 'todo').length;

  const completedRatio = totalTasks > 0 ? Math.round((completedTasksCount / totalTasks) * 100) : 0;

  // Mapped resource assignee names mapper
  const getAssigneeName = (assigneeId: string) => {
    const res = resources.find(r => r.id === assigneeId);
    return res ? res.name : 'Unassigned';
  };

  // Chart A: Status distribution metrics data
  const statusData = useMemo(() => [
    { name: 'Recently Assigned', value: todoTasksCount, color: '#9ca3af' }, // gray-400
    { name: 'Do Today', value: activeTasksCount, color: '#3b82f6' }, // blue-500
    { name: 'Do Next Week', value: reviewTasksCount, color: '#f59e0b' }, // amber-500
    { name: 'Do Later', value: blockedTasksCount, color: '#ef4444' }, // red-500
    { name: 'Completed', value: completedTasksCount, color: '#10b981' } // emerald-500
  ].filter(item => item.value > 0), [todoTasksCount, activeTasksCount, reviewTasksCount, blockedTasksCount, completedTasksCount]);

  // Chart B: Workload per collaborator
  const workloadData = useMemo(() => {
    const counts: Record<string, { name: string; todo: number; doing: number; done: number; total: number }> = {};
    
    // Seed counts with collaborator list
    resources.forEach(r => {
      counts[r.id] = { name: r.name, todo: 0, doing: 0, done: 0, total: 0 };
    });
    counts['unassigned'] = { name: 'Unassigned', todo: 0, doing: 0, done: 0, total: 0 };

    tasks.forEach(t => {
      const aId = t.assigneeId || 'unassigned';
      if (!counts[aId]) {
        counts[aId] = { name: getAssigneeName(aId), todo: 0, doing: 0, done: 0, total: 0 };
      }
      
      counts[aId].total += 1;
      if (t.status === 'done') counts[aId].done += 1;
      else if (t.status === 'in_progress') counts[aId].doing += 1;
      else counts[aId].todo += 1;
    });

    return Object.values(counts).filter(c => c.total > 0);
  }, [tasks, resources]);

  // Chart C: High/Medium/Low priority distribution
  const priorityData = useMemo(() => {
    const high = tasks.filter(t => t.priority === 'high').length;
    const med = tasks.filter(t => t.priority === 'medium').length;
    const low = tasks.filter(t => t.priority === 'low').length;
    
    return [
      { name: 'High Priority', count: high, fill: '#f43f5e' },
      { name: 'Medium Priority', count: med, fill: '#f59e0b' },
      { name: 'Low Priority', count: low, fill: '#10b981' }
    ].filter(p => p.count > 0);
  }, [tasks]);

  // Cumulative progression placeholder curve over dates
  const accumulationData = useMemo(() => {
    const sortedTasks = [...tasks]
      .sort((a, b) => {
        const dateA = a.startDate?.seconds || (a.startDate ? new Date(a.startDate).getTime() / 1000 : 0);
        const dateB = b.startDate?.seconds || (b.startDate ? new Date(b.startDate).getTime() / 1000 : 0);
        if (dateA !== dateB) return dateA - dateB;
        return (a.sequenceNo || '').localeCompare(b.sequenceNo || '');
      });

    let runningTotal = 0;
    let runningCompletions = 0;

    const dataPoints = sortedTasks.map((t, idx) => {
      runningTotal += 1;
      if (t.status === 'done') {
        runningCompletions += 1;
      }
      
      let dateLabel = `Task ${idx + 1}`;
      if (t.startDate) {
        try {
          const dateObj = t.startDate.seconds 
            ? new Date(t.startDate.seconds * 1000) 
            : new Date(t.startDate);
          if (!isNaN(dateObj.getTime())) {
            dateLabel = dateObj.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
          }
        } catch (e) {
          // Ignore parsing issues
        }
      }

      return {
        date: dateLabel,
        'Scope Workload': runningTotal,
        'Completed Milestones': runningCompletions
      };
    });

    if (dataPoints.length === 0) {
      return [
        { date: 'Initial', 'Scope Workload': 0, 'Completed Milestones': 0 },
        { date: 'Phasing', 'Scope Workload': 4, 'Completed Milestones': 1 },
        { date: 'Milestone', 'Scope Workload': 8, 'Completed Milestones': 3 }
      ];
    }
    return dataPoints;
  }, [tasks]);

  // AI Project Copilot summary narrative
  const aiSummaryText = useMemo(() => {
    if (totalTasks === 0) {
      return "Start by creating and assigning tasks inside your workspace project backlog. Zenith AI Copilot will dynamically formulation predictive indicators for cost and schedule metrics.";
    }
    const ratio = completedRatio;
    if (ratio === 105) return "Your project has reached maximum velocity. All milestones completed flawlessly, budget bounds aligned.";
    if (ratio > 70) {
      return `Project "${project.name}" exhibits healthy operational execution. ${completedTasksCount} of ${totalTasks} tasks are settled (${ratio}% completion rate). Collaborators workload is highly balanced with low active schedule bottlenecks.`;
    }
    if (blockedTasksCount > totalTasks * 0.25) {
      return `Caution: Task bottlenecks detected. ${blockedTasksCount} critical items are currently BLOCKED. Consolidate your team workload allocations to release system constraints.`;
    }
    return `Project "${project.name}" execution started, currently at ${ratio}% completion. Focus is centered on "${activeTasksCount}" items in active execution. Recommend assigning overdue backlog rows immediately to maintain critical path indices.`;
  }, [totalTasks, completedRatio, project.name, completedTasksCount, blockedTasksCount, activeTasksCount]);

  return (
    <div className="flex-1 h-full bg-[#f9f9fa] dark:bg-zinc-950 overflow-y-auto no-scrollbar p-6 lg:p-8 text-left transition-colors font-sans">
      
      {/* 1. HEADER TITLE BANNER */}
      <div className="mb-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <span className="text-[11px] font-mono text-zinc-500 tracking-wide font-normal">Project ledger & metrics</span>
          <h2 className="text-[18px] font-bold text-zinc-900 dark:text-zinc-100 tracking-tight flex items-center gap-1.5 mt-0.5 font-display-group">
            <TrendingUp size={18} className="text-primary" />
            <span>Project Dashboard</span>
          </h2>
        </div>

        {/* Project quick detail indicator card */}
        <div className="flex items-center gap-4 bg-white dark:bg-zinc-900 border border-zinc-200/50 dark:border-zinc-800 px-4 py-2 rounded-xl shadow-3xs">
          <div className="flex items-center gap-1.5 text-xs text-zinc-500 font-semibold">
            <Lock size={12} className="text-zinc-400" />
            <span>Workspace:</span>
            <span className="text-zinc-800 dark:text-zinc-200 font-mono">{project.name}</span>
          </div>
          <span className="text-zinc-200 dark:text-zinc-800">|</span>
          <span className="px-2 py-0.5 rounded bg-emerald-50 dark:bg-emerald-950/20 text-emerald-700 dark:text-emerald-400 font-bold font-mono text-[10px]">
            {project.status || 'Active'}
          </span>
        </div>
      </div>

      {/* 2. COPILOT INSIGHTS EXECUTIVE NARRATIVE */}
      <div className="mb-6 bg-zinc-50 dark:bg-zinc-900/40 w-full rounded-xl border border-zinc-200/60 dark:border-zinc-800/80 p-4 flex items-start gap-3.5">
        <div className="w-8 h-8 rounded-lg bg-primary/10 text-primary flex items-center justify-center shrink-0 border border-primary/20">
          <Sparkles size={16} />
        </div>
        <div className="space-y-0.5">
          <div className="flex items-center gap-2">
            <span className="text-[11px] font-mono text-primary dark:text-primary tracking-wide">Zenith portfolio intelligence</span>
            <span className="px-1.5 py-0.25 bg-zinc-150 dark:bg-zinc-805 text-zinc-500 dark:text-zinc-400 font-mono text-[9px] rounded">Live</span>
          </div>
          <p className="text-[13px] font-medium text-zinc-650 dark:text-zinc-350 leading-relaxed max-w-4xl text-left">
            {aiSummaryText}
          </p>
        </div>
      </div>

      {/* 3. CORE STATISTICS KILLS CELLS GRILL */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-4 mb-6">
        
        {/* Metric A: Completion meter */}
        <div className="bg-white dark:bg-zinc-900 border border-zinc-200/50 dark:border-zinc-850 p-5 rounded-xl shadow-3xs flex flex-col justify-between hover:scale-[1.01] transition">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-mono text-zinc-400 dark:text-zinc-500 font-medium tracking-tight">Completion rate</span>
            <div className="w-7 h-7 rounded-md bg-emerald-50 dark:bg-emerald-950/20 text-emerald-600 flex items-center justify-center">
              <CheckCircle size={14} className="stroke-[2]" />
            </div>
          </div>
          <div className="mt-4 text-left">
            <span className="text-2xl font-bold text-zinc-900 dark:text-white tracking-tight">{completedRatio}%</span>
            <div className="w-full bg-zinc-100 dark:bg-zinc-805 h-1.5 rounded-full mt-2 overflow-hidden">
              <div 
                className="bg-emerald-500 h-full rounded-full transition-all duration-500" 
                style={{ width: `${completedRatio}%` }} 
              />
            </div>
          </div>
        </div>

        {/* Metric B: Total backlog */}
        <div className="bg-white dark:bg-zinc-900 border border-zinc-200/50 dark:border-zinc-850 p-5 rounded-xl shadow-3xs flex flex-col justify-between hover:scale-[1.01] transition">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-mono text-zinc-400 dark:text-zinc-500 font-medium tracking-tight">Backlog scope</span>
            <div className="w-7 h-7 rounded-md bg-zinc-100 dark:bg-zinc-800 text-zinc-650 flex items-center justify-center">
              <Briefcase size={14} />
            </div>
          </div>
          <div className="mt-4 text-left">
            <span className="text-2xl font-bold text-zinc-900 dark:text-white tracking-tight">{totalTasks.toString().padStart(2, '0')}</span>
            <span className="text-[11.5px] text-zinc-450 block mt-1">Backlog task entries</span>
          </div>
        </div>

        {/* Metric C: Active Execution */}
        <div className="bg-white dark:bg-zinc-900 border border-zinc-200/50 dark:border-zinc-850 p-5 rounded-xl shadow-3xs flex flex-col justify-between hover:scale-[1.01] transition">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-mono text-zinc-400 dark:text-zinc-500 font-medium tracking-tight">Active tasks</span>
            <div className="w-7 h-7 rounded-md bg-blue-50 dark:bg-blue-950/20 text-[#e05304] flex items-center justify-center">
              <Clock size={14} className="stroke-[2]" />
            </div>
          </div>
          <div className="mt-4 text-left">
            <span className="text-2xl font-bold text-zinc-900 dark:text-white tracking-tight">{activeTasksCount.toString().padStart(2, '0')}</span>
            <span className="text-[11.5px] text-zinc-450 block mt-1">{reviewTasksCount} in validation review</span>
          </div>
        </div>

        {/* Metric D: Blocked status */}
        <div className="bg-white dark:bg-zinc-900 border border-zinc-200/50 dark:border-zinc-850 p-5 rounded-xl shadow-3xs flex flex-col justify-between hover:scale-[1.01] transition">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-mono text-zinc-400 dark:text-zinc-500 font-medium tracking-tight">Blocked tasks</span>
            <div className="w-7 h-7 rounded-md bg-red-50 dark:bg-red-950/20 text-red-500 flex items-center justify-center">
              <AlertTriangle size={14} />
            </div>
          </div>
          <div className="mt-4 text-left">
            <span className="text-2xl font-bold text-zinc-900 dark:text-white tracking-tight">{blockedTasksCount.toString().padStart(2, '0')}</span>
            <span className="text-[11.5px] text-red-600 dark:text-red-400 block mt-1">Unsettled workspace blocks</span>
          </div>
        </div>

        {/* Metric E: Budget alignment ledger */}
        <div className="bg-white dark:bg-zinc-900 border border-zinc-200/50 dark:border-zinc-850 p-5 rounded-xl shadow-3xs flex flex-col justify-between hover:scale-[1.01] transition col-span-2 lg:col-span-1">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-mono text-zinc-400 dark:text-zinc-500 font-medium tracking-tight">Project budget</span>
            <div className="w-7 h-7 rounded-md bg-orange-50 dark:bg-orange-950/20 text-[#e05304] flex items-center justify-center">
              <DollarSign size={14} />
            </div>
          </div>
          <div className="mt-4 text-left">
            <span className="text-2xl font-bold text-zinc-900 dark:text-white tracking-tight">
              ${(project.budget || 0).toLocaleString()}
            </span>
            <span className="text-[11.5px] text-zinc-450 block mt-1">Sovereign funding base</span>
          </div>
        </div>

      </div>

      {/* 4. CHARTS SECTIONS GRID */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        
        {/* CHART 1: CUMULATIVE MILESTONES CHART - spans 8 columns */}
        <div className="lg:col-span-8 bg-white dark:bg-zinc-900 border border-zinc-200/50 dark:border-zinc-850 p-5 rounded-2xl shadow-3xs flex flex-col">
          <div className="flex items-center justify-between pb-4 border-b border-zinc-100 dark:border-zinc-800 mb-4.5">
            <div className="flex items-center gap-1.5">
              <Activity size={14} className="text-indigo-505" />
              <span className="text-xs font-black text-zinc-800 dark:text-zinc-200 uppercase tracking-wider">Scope vs Completions Progression</span>
            </div>
            <span className="text-[9.5px] font-bold text-zinc-400 tracking-wider">AGGREGATED SECONDS STREAM</span>
          </div>
          
          <div className="w-full h-72">
            {totalTasks === 0 ? (
              <EmptyChartState text="Create tasks standardly to compile progression curves" />
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={accumulationData} margin={{ top: 10, right: 10, left: -25, bottom: 0 }}>
                  <defs>
                    <linearGradient id="scopeGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#4f46e5" stopOpacity={0.2}/>
                      <stop offset="95%" stopColor="#4f46e5" stopOpacity={0}/>
                    </linearGradient>
                    <linearGradient id="doneGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#10b981" stopOpacity={0.25}/>
                      <stop offset="95%" stopColor="#10b981" stopOpacity={0}/>
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e4e4e7" opacity={0.4} />
                  <XAxis dataKey="date" stroke="#888888" fontSize={9.5} tickLine={false} axisLine={false} />
                  <YAxis stroke="#888888" fontSize={9.5} tickLine={false} axisLine={false} />
                  <Tooltip 
                    contentStyle={{ 
                      borderRadius: '12px', 
                      background: '#18181b', 
                      color: '#ffffff', 
                      fontSize: '11px', 
                      border: 'none',
                      boxShadow: '0 10px 15px -3px rgba(0, 0, 0, 0.1)'
                    }} 
                  />
                  <Legend verticalAlign="top" height={36} iconType="circle" iconSize={8} wrapperStyle={{ fontSize: '10px', fontWeight: 'bold' }} />
                  <Area type="monotone" dataKey="Scope Workload" stroke="#4f46e5" strokeWidth={2} fillOpacity={1} fill="url(#scopeGrad)" />
                  <Area type="monotone" dataKey="Completed Milestones" stroke="#10b981" strokeWidth={2} fillOpacity={1} fill="url(#doneGrad)" />
                </AreaChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>

        {/* CHART 2: STATUS SPLIT - spans 4 columns */}
        <div className="lg:col-span-4 bg-white dark:bg-zinc-900 border border-zinc-200/50 dark:border-zinc-850 p-5 rounded-2xl shadow-3xs flex flex-col">
          <div className="flex items-center justify-between pb-4 border-b border-zinc-100 dark:border-zinc-800 mb-4.5">
            <span className="text-xs font-black text-zinc-800 dark:text-zinc-200 uppercase tracking-wider">Status Division</span>
            <span className="text-[10px] bg-zinc-100 dark:bg-zinc-800 text-zinc-400 font-extrabold px-1.5 py-0.5 rounded-full">{statusData.length} active</span>
          </div>

          <div className="relative w-full h-[180px] flex items-center justify-center">
            {statusData.length === 0 ? (
              <EmptyChartState text="No status metrics computed yet" />
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={statusData}
                    cx="50%"
                    cy="50%"
                    innerRadius={48}
                    outerRadius={68}
                    paddingAngle={4}
                    dataKey="value"
                  >
                    {statusData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip 
                    contentStyle={{ 
                      borderRadius: '12px', 
                      background: '#18181b', 
                      color: '#ffffff', 
                      fontSize: '11px', 
                      border: 'none',
                      boxShadow: '0 10px 15px -3px rgba(0, 0, 0, 0.1)'
                    }}
                  />
                </PieChart>
              </ResponsiveContainer>
            )}
            
            {/* Centered overall completeness badge inside donut chart */}
            {statusData.length > 0 && (
              <div className="absolute inset-0 flex flex-col items-center justify-center select-none pointer-events-none mt-1">
                <span className="text-xs font-bold text-zinc-400 uppercase tracking-widest leading-none">Complete</span>
                <span className="text-xl font-black text-zinc-805 dark:text-white leading-none mt-1">{completedRatio}%</span>
              </div>
            )}
          </div>

          {/* Legend index breakdown table */}
          <div className="mt-4 space-y-1.5 flex-1 select-none text-[10.5px]">
            {statusData.map((item, idx) => (
              <div key={idx} className="flex items-center justify-between font-semibold">
                <div className="flex items-center gap-1.5 text-zinc-600 dark:text-zinc-350">
                  <span className="w-2 h-2 rounded-full shrink-0" style={{ backgroundColor: item.color }} />
                  <span className="truncate">{item.name}</span>
                </div>
                <span className="font-extrabold text-zinc-800 dark:text-zinc-100">{item.value} tasks</span>
              </div>
            ))}
          </div>
        </div>

        {/* CHART 3: COLLABORATOR WORKLOAD - spans 6 columns */}
        <div className="lg:col-span-6 bg-white dark:bg-zinc-900 border border-zinc-200/50 dark:border-zinc-850 p-5 rounded-2xl shadow-3xs flex flex-col">
          <div className="flex items-center justify-between pb-4 border-b border-zinc-100 dark:border-zinc-800 mb-4.5">
            <div className="flex items-center gap-1.5">
              <Users size={14} className="text-pink-505" />
              <span className="text-xs font-black text-zinc-800 dark:text-zinc-200 uppercase tracking-wider">Collaborator Workload Allocation</span>
            </div>
            <span className="text-[9.5px] font-bold text-zinc-400">STACKED PILLS</span>
          </div>

          <div className="w-full h-72">
            {workloadData.length === 0 ? (
              <EmptyChartState text="Enroll and assign collaborators checklist items first" />
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={workloadData} margin={{ top: 10, right: 10, left: -25, bottom: 0 }} barSize={18}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e4e4e7" opacity={0.3} />
                  <XAxis dataKey="name" stroke="#888888" fontSize={9.5} tickLine={false} axisLine={false} />
                  <YAxis stroke="#888888" fontSize={9.5} tickLine={false} axisLine={false} />
                  <Tooltip 
                    contentStyle={{ 
                      borderRadius: '12px', 
                      background: '#18181b', 
                      color: '#ffffff', 
                      fontSize: '11px', 
                      border: 'none',
                      boxShadow: '0 10px 15px -3px rgba(0, 0, 0, 0.1)'
                    }} 
                  />
                  <Legend verticalAlign="top" height={36} iconType="circle" iconSize={8} wrapperStyle={{ fontSize: '10px', fontWeight: 'bold' }} />
                  <Bar dataKey="todo" name="To Do Blocks" stackId="workload" fill="#f4f4f5" stroke="#e4e4e7" radius={[0, 0, 0, 0]} />
                  <Bar dataKey="doing" name="In Execution" stackId="workload" fill="#3b82f6" radius={[0, 0, 0, 0]} />
                  <Bar dataKey="done" name="Milestones Settled" stackId="workload" fill="#10b981" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>

        {/* CHART 4: PRIORITY LEVEL WEIGHT - spans 6 columns */}
        <div className="lg:col-span-6 bg-white dark:bg-zinc-900 border border-zinc-200/50 dark:border-zinc-850 p-5 rounded-2xl shadow-3xs flex flex-col">
          <div className="flex items-center justify-between pb-4 border-b border-zinc-100 dark:border-zinc-800 mb-4.5">
            <div className="flex items-center gap-1.5">
              <BarChart4 size={14} className="text-amber-505" />
              <span className="text-xs font-black text-zinc-800 dark:text-zinc-200 uppercase tracking-wider">Priority Level Dist</span>
            </div>
            <span className="text-[9.5px] font-bold text-zinc-400">HIGH-RISK ALIGNMENT</span>
          </div>

          <div className="w-full h-72">
            {priorityData.length === 0 ? (
              <EmptyChartState text="Define priority weights standardly in lists/boards" />
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={priorityData} margin={{ top: 10, right: 10, left: -25, bottom: 0 }} barSize={34}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e4e4e7" opacity={0.3} />
                  <XAxis dataKey="name" stroke="#888888" fontSize={9.5} tickLine={false} axisLine={false} />
                  <YAxis stroke="#888888" fontSize={9.5} tickLine={false} axisLine={false} />
                  <Tooltip 
                    cursor={{ fill: 'transparent' }}
                    contentStyle={{ 
                      borderRadius: '12px', 
                      background: '#18181b', 
                      color: '#ffffff', 
                      fontSize: '11px', 
                      border: 'none',
                      boxShadow: '0 10px 15px -3px rgba(0, 0, 0, 0.1)'
                    }} 
                  />
                  <Bar dataKey="count" name="Metric Count" radius={[6, 6, 0, 0]}>
                    {priorityData.map((entry, idx) => (
                      <Cell key={`cell-${idx}`} fill={entry.fill} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>

      </div>

    </div>
  );
}

function EmptyChartState({ text }: { text: string }) {
  return (
    <div className="w-full h-full border border-dashed border-zinc-200 dark:border-zinc-805 rounded-xl flex flex-col items-center justify-center p-4">
      <Sparkles size={24} className="text-zinc-300 dark:text-zinc-700 mb-2 animate-bounce" />
      <p className="text-[10.5px] font-semibold text-zinc-400 dark:text-zinc-550 leading-relaxed uppercase text-center mt-1">{text}</p>
    </div>
  );
}
