import { useState, useEffect } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import { useUIStore, useDataStore } from '../../store/useStore';
import { db } from '../../firebase';
import { collection, query, onSnapshot, addDoc, updateDoc, doc, serverTimestamp, setDoc } from 'firebase/firestore';
import { 
  Target, 
  HelpCircle, 
  Plus, 
  Percent, 
  Sparkles, 
  Lock, 
  CheckCircle, 
  Trash2, 
  ChevronRight, 
  TrendingUp,
  Settings,
  MoreHorizontal
} from 'lucide-react';
import { cn } from '../../lib/utils';

interface Goal {
  id: string;
  title: string;
  timePeriod: string;
  progress: number; // 0 - 100
  targetValue: number;
  currentValue: number;
  metric: string;
  ownerId: string;
  parentId?: string | null;
  status: 'on_track' | 'at_risk' | 'off_track' | 'achieved';
  createdAt?: any;
}

export default function GoalsView() {
  const { user } = useAuth();
  const { theme, selectedProjectId } = useUIStore();
  const [activeTab, setActiveTab] = useState<'strategy' | 'team' | 'my'>('strategy');
  
  // Real time goals list
  const [goals, setGoals] = useState<Goal[]>([]);
  
  // Goal Creator Form States
  const [goalTitle, setGoalTitle] = useState('');
  const [goalPeriod, setGoalPeriod] = useState('Q2 FY26');
  const [goalTarget, setGoalTarget] = useState('100');
  const [goalMetric, setGoalMetric] = useState('% completion');
  const [selectedParentId, setSelectedParentId] = useState<string>('root');

  const userName = user?.displayName ? user.displayName.split(' ')[0] : 'Apiwe';
  const getInitials = () => {
    if (user?.displayName) {
      const parts = user.displayName.trim().split(/\s+/);
      if (parts.length >= 2) return (parts[0][0] + parts[1][0]).toUpperCase();
      return parts[0].slice(0, 2).toUpperCase();
    }
    return 'AS';
  };

  // Seed default goals if database is empty to start users with high-fidelity visual context
  useEffect(() => {
    if (!user || !selectedProjectId) return;

    const q = query(collection(db, 'projects', selectedProjectId, 'goals'));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const loadedGoals = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Goal));
      
      if (loadedGoals.length === 0) {
        // Initialize default premium seed goals mapped to screenshot 2
        const defaultGoals: Partial<Goal>[] = [
          {
            title: 'Modernize Platform Architecture',
            timePeriod: 'Q2 FY26',
            progress: 75,
            targetValue: 100,
            currentValue: 75,
            metric: '% migration',
            ownerId: user.uid,
            parentId: 'root',
            status: 'on_track'
          },
          {
            title: 'Optimize Core Performance metrics',
            timePeriod: 'Q2 FY26',
            progress: 40,
            targetValue: 100,
            currentValue: 40,
            metric: '% speedup',
            ownerId: user.uid,
            parentId: 'root',
            status: 'at_risk'
          },
          {
            title: 'Reduce Infrastructure Server Latency',
            timePeriod: 'Q2 FY26',
            progress: 90,
            targetValue: 50,
            currentValue: 45,
            metric: 'ms target',
            ownerId: user.uid,
            parentId: 'root',
            status: 'on_track'
          }
        ];

        // Seed write helper
        defaultGoals.forEach(async (dg) => {
          try {
            await addDoc(collection(db, 'projects', selectedProjectId, 'goals'), {
              ...dg,
              createdAt: serverTimestamp()
            });
          } catch (e) {
            console.error("Seeding goal failed", e);
          }
        });
      } else {
        setGoals(loadedGoals);
      }
    });

    return unsubscribe;
  }, [user, selectedProjectId]);

  // Handle Form creator submit
  const handleCreateGoal = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!goalTitle.trim() || !selectedProjectId || !user) return;

    try {
      const targetNumeric = Number(goalTarget) || 100;
      await addDoc(collection(db, 'projects', selectedProjectId, 'goals'), {
        title: goalTitle,
        timePeriod: goalPeriod,
        progress: 0,
        targetValue: targetNumeric,
        currentValue: 0,
        metric: goalMetric,
        ownerId: user.uid,
        parentId: selectedParentId === 'root' ? 'root' : selectedParentId,
        status: 'on_track',
        createdAt: serverTimestamp()
      });

      // Reset Form State nicely
      setGoalTitle('');
      setGoalTarget('100');
    } catch (err) {
      console.error("Failed to commit goal entry:", err);
    }
  };

  // Delete a goal
  const handleDeleteGoal = async (goalId: string) => {
    if (!selectedProjectId) return;
    try {
      const { deleteDoc } = await import('firebase/firestore');
      await deleteDoc(doc(db, 'projects', selectedProjectId, 'goals', goalId));
    } catch (err) {
      console.error("Error deleting goal:", err);
    }
  };

  // Fast direct update of goal progress percent
  const handleUpdateProgress = async (goalId: string, current: number, target: number) => {
    if (!selectedProjectId) return;
    try {
      const nextProgress = Math.min(100, Math.max(0, Math.round((current / target) * 105)));
      const goalRef = doc(db, 'projects', selectedProjectId, 'goals', goalId);
      
      let nextStatus: Goal['status'] = 'on_track';
      if (nextProgress >= 100) nextStatus = 'achieved';
      else if (nextProgress < 30) nextStatus = 'off_track';
      else if (nextProgress < 65) nextStatus = 'at_risk';

      await updateDoc(goalRef, {
        currentValue: current,
        progress: nextProgress,
        status: nextStatus
      });
    } catch (err) {
      console.error("Progress update failed:", err);
    }
  };

  return (
    <div className="flex flex-col h-full bg-[#f9f9fa] dark:bg-zinc-950 overflow-y-auto no-scrollbar">
      
      {/* 1. ASANA GOALS HEADER BAR */}
      <div className="h-14 bg-white dark:bg-zinc-900 border-b border-zinc-200/80 dark:border-zinc-800/80 px-6 flex items-center justify-between shrink-0">
        <div className="flex items-center gap-2">
          <Target className="w-5 h-5 text-indigo-500 animate-pulse" />
          <h1 className="text-sm font-black text-zinc-900 dark:text-white tracking-tight flex items-center gap-1.5 cursor-pointer">
            <span>Goals</span>
            <ChevronRight size={14} className="text-zinc-400" />
            <span className="text-zinc-500 text-xs font-semibold">Strategy map</span>
          </h1>
        </div>
        <div className="flex items-center gap-2 text-xs font-bold text-zinc-500">
          <span className="cursor-pointer hover:text-zinc-800 dark:hover:text-zinc-250 flex items-center gap-1">
            <HelpCircle size={13} />
            <span>How goals work</span>
          </span>
        </div>
      </div>

      {/* 2. TABBED CATEGORIES: MATCHES SCREENSHOT 2 */}
      <div className="h-11 bg-white dark:bg-zinc-900/95 border-b border-zinc-200/60 dark:border-zinc-800/60 px-6 flex items-center gap-6 shrink-0 shadow-3xs">
        {[
          { id: 'strategy', label: 'Strategy map' },
          { id: 'team', label: 'Team goals' },
          { id: 'my', label: 'My goals' }
        ].map(tab => {
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as any)}
              className={cn(
                "h-full pb-0.5 flex items-center text-xs font-bold tracking-tight transition-all relative border-b-2 cursor-pointer",
                isActive 
                  ? "border-orange-500 text-orange-600 dark:text-orange-400 font-extrabold" 
                  : "border-transparent text-zinc-500 hover:text-zinc-800 dark:hover:text-zinc-300"
              )}
            >
              <span>{tab.label}</span>
              {isActive && (
                <span className="absolute bottom-0 inset-x-0 h-[2.5px] bg-orange-500 rounded-full" />
              )}
            </button>
          )
        })}
      </div>

      {/* 3. MAIN WORKSPACE VIEW PANEL FRAME */}
      <div className="flex-1 p-6 md:p-8 max-w-7xl mx-auto w-full">
        
        {activeTab === 'strategy' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 text-left items-start animate-fade-in duration-150">
            
            {/* Strategy Left sidebar: Step Creator Form (Matches Screenshot 2 Exactly) */}
            <div className="lg:col-span-4 bg-white dark:bg-zinc-900 border border-zinc-200/80 dark:border-zinc-850 p-6 rounded-[1.6rem] shadow-xs">
              <span className="text-[10px] font-black uppercase text-indigo-500 tracking-widest bg-indigo-50 dark:bg-indigo-950/35 px-2.5 py-1 rounded-full">Step 1 of 2</span>
              
              <h2 className="text-lg font-black text-zinc-900 dark:text-white mt-4 tracking-tight leading-snug">
                Welcome to goals strategy map
              </h2>
              <p className="text-zinc-500 dark:text-zinc-400 text-xs mt-3 leading-relaxed font-semibold">
                Test strategy map by creating a goal that only you can see. You can invite members and add details to the goal later.
              </p>

              <form onSubmit={handleCreateGoal} className="mt-6 space-y-4 pt-4 border-t border-zinc-100 dark:border-zinc-800">
                <div>
                  <label className="block text-[9.5px] font-black uppercase tracking-wider text-zinc-400 mb-1.5">Goal title</label>
                  <input 
                    type="text"
                    required
                    value={goalTitle}
                    onChange={e => setGoalTitle(e.target.value)}
                    placeholder="e.g. Modernize Platform Architecture..."
                    className="w-full bg-zinc-50 dark:bg-zinc-950 text-zinc-905 dark:text-white px-3.5 py-2.5 rounded-xl border border-zinc-200 dark:border-zinc-850 text-xs font-semibold outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 transition"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[9.5px] font-black uppercase tracking-wider text-zinc-400 mb-1.5">Time period</label>
                    <select
                      value={goalPeriod}
                      onChange={e => setGoalPeriod(e.target.value)}
                      className="w-full bg-zinc-50 dark:bg-zinc-950 text-zinc-700 dark:text-zinc-205 px-3 py-2 rounded-xl border border-zinc-200 dark:border-zinc-850 text-xs font-semibold outline-none cursor-pointer"
                    >
                      <option value="Q2 FY26">Q2 FY26</option>
                      <option value="Q3 FY26">Q3 FY26</option>
                      <option value="Q4 FY26">Q4 FY26</option>
                      <option value="FY27">Full Year FY27</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-[9.5px] font-black uppercase tracking-wider text-zinc-400 mb-1.5">Target Value</label>
                    <input 
                      type="number"
                      required
                      value={goalTarget}
                      onChange={e => setGoalTarget(e.target.value)}
                      placeholder="e.g. 100"
                      className="w-full bg-zinc-50 dark:bg-zinc-950 text-zinc-905 dark:text-white px-3 py-21 rounded-xl border border-zinc-200 dark:border-zinc-850 text-xs font-semibold outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 transition"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-[9.5px] font-black uppercase tracking-wider text-zinc-400 mb-1.5">KPI Metric unit</label>
                  <input 
                    type="text"
                    required
                    value={goalMetric}
                    onChange={e => setGoalMetric(e.target.value)}
                    placeholder="e.g. % migration / ms / items"
                    className="w-full bg-zinc-50 dark:bg-zinc-950 text-zinc-905 dark:text-white px-3.5 py-2.5 rounded-xl border border-zinc-200 dark:border-zinc-850 text-xs font-semibold outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 transition"
                  />
                </div>

                <div>
                  <label className="block text-[9.5px] font-black uppercase tracking-wider text-zinc-400 mb-1.5">Links dynamically to parent</label>
                  <select
                    value={selectedParentId}
                    onChange={e => setSelectedParentId(e.target.value)}
                    className="w-full bg-zinc-50 dark:bg-zinc-950 text-zinc-700 dark:text-zinc-205 px-3 py-2.5 rounded-xl border border-zinc-200 dark:border-zinc-850 text-xs font-semibold outline-none cursor-pointer"
                  >
                    <option value="root">My workspace (Global Parent)</option>
                    {goals.map(g => (
                      <option key={g.id} value={g.id}>{g.title}</option>
                    ))}
                  </select>
                </div>

                <button
                  type="submit"
                  className="w-full py-3 bg-zinc-900 hover:bg-zinc-800 dark:bg-white dark:hover:bg-zinc-100 text-white dark:text-zinc-900 font-extrabold text-xs rounded-xl tracking-tight transition shadow-lg flex items-center justify-center gap-1.5 cursor-pointer mt-2"
                >
                  <Plus size={14} className="stroke-[3]" />
                  <span>Create Strategy Goal</span>
                </button>
              </form>
            </div>

            {/* Strategy Right Panel: Tree flow list of linked cards (Matches Screenshot 2 Tree layout perfectly) */}
            <div className="lg:col-span-8 flex flex-col items-center justify-center pt-4 relative">
              
              {/* Parent root workspace tag */}
              <div className="bg-[#fff1f2] border border-rose-100 dark:bg-rose-950/25 px-5 py-2.5 rounded-full shadow-sm text-[#4c0519] dark:text-rose-250 flex items-center gap-2 relative z-10 w-64 justify-center">
                <Lock size={12} className="text-rose-500" />
                <span className="text-xs font-black uppercase tracking-widest">My workspace (Zenith PM)</span>
              </div>

              {/* Connected tree visual vertical trunk line */}
              <div className="w-0.5 h-10 bg-zinc-200 dark:bg-zinc-800 relative" />

              {/* Child Cards collection stack container */}
              <div className="w-full space-y-6 flex flex-col items-center">
                {goals.length === 0 ? (
                  <div className="p-10 bg-white dark:bg-zinc-900 rounded-[1.8rem] text-center w-full max-w-md border border-zinc-200/50 dark:border-zinc-850 shadow-xs">
                    <p className="text-xs font-bold text-zinc-400 uppercase tracking-widest">Seeding workspace strategy...</p>
                    <p className="text-[10.5px] italic text-zinc-500 mt-1">Append your first custom workspace goal in the left panel to launch.</p>
                  </div>
                ) : (
                  goals.map((g, index) => {
                    const isEven = index % 2 === 0;
                    return (
                      <div key={g.id} className="relative flex flex-col items-center w-full max-w-lg select-none">
                        
                        {/* Connecting branch curve (fake with lines or dots if not first index) */}
                        {index > 0 && (
                          <div className="absolute -top-6 w-[2px] h-6 bg-zinc-200 dark:bg-zinc-800" />
                        )}

                        <div className="w-full bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-850 p-4.5 rounded-2xl shadow-sm hover:shadow-md transition-all group duration-200 hover:-translate-y-0.5">
                          
                          {/* Inner card header row */}
                          <div className="flex items-start justify-between gap-4">
                            <div className="flex items-center gap-1.5">
                              <span className={cn(
                                "w-2.5 h-2.5 rounded-full shadow-xs shrink-0 animate-pulse",
                                g.status === 'on_track' ? "bg-emerald-500" :
                                g.status === 'at_risk' ? "bg-amber-500" :
                                g.status === 'off_track' ? "bg-red-500" : "bg-blue-500"
                              )} />
                              <span className="text-[9.5px] font-black uppercase tracking-wider text-zinc-400">
                                {g.timePeriod} — {g.status.replace('_', ' ')}
                              </span>
                            </div>

                            <button
                              onClick={() => handleDeleteGoal(g.id)}
                              className="opacity-0 group-hover:opacity-100 p-1 rounded-md hover:bg-zinc-50 dark:hover:bg-zinc-800 text-zinc-400 hover:text-rose-500 transition cursor-pointer"
                              title="Dismiss plan goal"
                            >
                              <Trash2 size={12} />
                            </button>
                          </div>

                          {/* Goal Body Text */}
                          <h3 className="text-xs font-extrabold text-zinc-900 dark:text-white mt-1.5 leading-snug tracking-tight text-left">
                            {g.title}
                          </h3>

                          {/* Progress slider bar & input logger */}
                          <div className="mt-4 flex items-center justify-between gap-4">
                            
                            {/* Visual Progress slider */}
                            <div className="flex-1">
                              <div className="h-1.5 w-full bg-zinc-100 dark:bg-zinc-800 rounded-full overflow-hidden">
                                <div 
                                  className={cn(
                                    "h-full rounded-full transition-all duration-300",
                                    g.status === 'on_track' ? "bg-emerald-500" :
                                    g.status === 'at_risk' ? "bg-amber-500" :
                                    g.status === 'off_track' ? "bg-red-500" : "bg-blue-500"
                                  )} 
                                  style={{ width: `${g.progress}%` }}
                                />
                              </div>
                              
                              <div className="flex items-center justify-between text-[9px] font-bold text-zinc-400 mt-1.5">
                                <span>{g.currentValue}/{g.targetValue} {g.metric}</span>
                                <span className="text-zinc-650 dark:text-zinc-300">{g.progress}% Complete</span>
                              </div>
                            </div>

                            {/* Incrementor buttons / actions */}
                            <div className="flex items-center gap-1 shrink-0 bg-zinc-50 dark:bg-zinc-805 p-1 rounded-xl">
                              <button 
                                onClick={() => handleUpdateProgress(g.id, Math.max(0, g.currentValue - 10), g.targetValue)}
                                className="px-2 py-1 text-zinc-500 hover:bg-zinc-200 dark:hover:bg-zinc-700 text-[10px] font-bold rounded cursor-pointer transition"
                              >
                                -10
                              </button>
                              <button 
                                onClick={() => handleUpdateProgress(g.id, Math.min(g.targetValue, g.currentValue + 10), g.targetValue)}
                                className="px-2 py-1 text-zinc-900 dark:text-white hover:bg-zinc-200 dark:hover:bg-zinc-700 text-[10px] font-black rounded cursor-pointer transition bg-zinc-200 dark:bg-zinc-800 shadow-3xs"
                              >
                                +10
                              </button>
                            </div>

                          </div>

                          {/* Collaborator Badge Row */}
                          <div className="mt-4 pt-3 border-t border-zinc-100 dark:border-zinc-800/60 flex items-center justify-between">
                            <span className="text-[9px] font-bold text-zinc-400">Owner</span>
                            <div className="flex items-center gap-1.5">
                              <div className="w-5 h-5 rounded-full bg-indigo-600 text-white flex items-center justify-center text-[7.5px] font-black leading-none shrink-0 border border-white">
                                {getInitials()}
                              </div>
                              <span className="text-[10px] font-black text-zinc-600 dark:text-zinc-400">{userName}</span>
                            </div>
                          </div>

                        </div>
                      </div>
                    );
                  })
                )}
              </div>

            </div>

          </div>
        )}

        {/* Team Goals / My Goals View blocks */}
        {(activeTab === 'team' || activeTab === 'my') && (
          <div className="bg-white dark:bg-zinc-900 border border-zinc-200/80 dark:border-zinc-850 p-6 rounded-[1.8rem] shadow-xs text-left animate-in fade-in duration-120">
            <div className="flex items-center justify-between mb-6 pb-3 border-b border-zinc-100 dark:border-zinc-800/80">
              <div>
                <h3 className="text-sm font-black text-zinc-900 dark:text-white uppercase tracking-wider">
                  {activeTab === 'team' ? 'My team workspace objectives' : `${userName}'s registered goals checklist`}
                </h3>
                <p className="text-zinc-400 text-xs font-semibold mt-0.5">Configure, update, and manage core deliverables.</p>
              </div>
              <span className="text-zinc-500 font-bold text-xs uppercase tracking-wide">{goals.length} metrics registered</span>
            </div>

            {goals.length === 0 ? (
              <div className="py-16 text-center opacity-65 flex flex-col justify-center items-center">
                <Target size={32} className="text-zinc-300 dark:text-zinc-700 mb-2" />
                <p className="text-xs font-bold text-zinc-400 uppercase tracking-widest">No Goals Declared</p>
                <p className="text-[10px] text-zinc-450 italic mt-0.5">Toggle back to 'Strategy map' to append workspace items standardly.</p>
              </div>
            ) : (
              <div className="divide-y divide-zinc-100 dark:divide-zinc-850">
                {goals.map(g => (
                  <div key={g.id} className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 group">
                    <div className="flex items-start gap-3 flex-1 min-w-0">
                      <div className="mt-1">
                        <CheckCircle size={15} className={cn(
                          g.progress >= 100 ? "text-emerald-500 stroke-[2.5]" : "text-zinc-300 dark:text-zinc-750"
                        )} />
                      </div>
                      <div className="text-left">
                        <span className="text-[9.5px] font-black uppercase text-indigo-500 tracking-wider block mb-0.5">{g.timePeriod}</span>
                        <h4 className="text-xs font-extrabold text-zinc-900 dark:text-white leading-tight truncate max-w-[400px]">{g.title}</h4>
                        <span className="text-[9px] font-bold text-zinc-405 block mt-1">Metric KPI: {g.metric}</span>
                      </div>
                    </div>

                    <div className="flex items-center gap-6 shrink-0">
                      
                      {/* Metric summary */}
                      <div className="text-right">
                        <span className="text-xs font-black text-zinc-900 dark:text-white">{g.currentValue} / {g.targetValue}</span>
                        <span className="text-[9.5px] font-bold text-zinc-400 block mt-0.5">{g.progress}% Complete</span>
                      </div>

                      {/* Status pill */}
                      <span className={cn(
                        "px-2.5 py-1 text-[9px] font-black uppercase tracking-wider rounded-lg shrink-0",
                        g.status === 'on_track' ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/20 dark:text-emerald-400" :
                        g.status === 'at_risk' ? "bg-amber-50 text-amber-700 dark:bg-amber-950/20 dark:text-amber-400" :
                        "bg-red-50 text-red-700 dark:bg-red-950/20 dark:text-red-400"
                      )}>
                        {g.status.replace('_', ' ')}
                      </span>

                      {/* Quick progress slider incremental adder */}
                      <div className="flex gap-1 bg-zinc-50 dark:bg-zinc-800 p-0.5 rounded-lg border border-zinc-100 dark:border-zinc-700">
                        <button 
                          onClick={() => handleUpdateProgress(g.id, Math.min(g.targetValue, g.currentValue + 5), g.targetValue)}
                          className="px-2 py-0.5 bg-white dark:bg-zinc-900 hover:bg-zinc-100 text-[10px] font-bold text-zinc-705 dark:text-zinc-250 rounded shadow-3xs cursor-pointer transition border border-zinc-200/40"
                        >
                          +5
                        </button>
                      </div>

                      {/* Delete */}
                      <button
                        onClick={() => handleDeleteGoal(g.id)}
                        className="opacity-0 group-hover:opacity-100 p-1.5 rounded hover:bg-zinc-50 dark:hover:bg-zinc-800 text-zinc-400 hover:text-rose-500 cursor-pointer transition"
                      >
                        <Trash2 size={13} />
                      </button>

                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

      </div>

    </div>
  );
}
