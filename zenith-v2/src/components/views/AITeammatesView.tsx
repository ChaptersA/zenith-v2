import { useState, useEffect, useRef } from 'react';
import { useUIStore, useDataStore } from '../../store/useStore';
import { 
  Sparkles, 
  HelpCircle, 
  Plus, 
  ChevronRight, 
  Bot, 
  CheckCircle2, 
  FileText, 
  Calendar, 
  TrendingUp, 
  ChevronDown, 
  Info,
  Layers,
  Zap,
  Globe,
  Loader2,
  Play,
  Pause,
  Volume2,
  VolumeX,
  Maximize,
  Settings
} from 'lucide-react';
import { cn } from '../../lib/utils';
import { db } from '../../firebase';
import { collection, addDoc, serverTimestamp } from 'firebase/firestore';

export default function AITeammatesView() {
  const { theme, selectedProjectId, setAISidebarOpen } = useUIStore();
  const { tasks, projects } = useDataStore();
  const selectedProject = projects.find(p => p.id === selectedProjectId);
  
  const [activeTab, setActiveTab] = useState<'ai_teammates' | 'work'>('ai_teammates');
  const [waitlistJoined, setWaitlistJoined] = useState(false);
  const [isRunningAgent, setIsRunningAgent] = useState<string | null>(null);
  const [agentOutput, setAgentOutput] = useState<string | null>(null);

  // High-Fidelity Custom Video simulation (matches screenshots 10:31 - 11:14 playbar)
  const [isPlaying, setIsPlaying] = useState(true); // default true for animated feel
  const [progress, setProgress] = useState(6); // current progress 0:06 match
  const [isMuted, setIsMuted] = useState(false);
  const [volume, setVolume] = useState(80);
  const [ccEnabled, setCcEnabled] = useState(true);
  const [showSpeedMenu, setShowSpeedMenu] = useState(false);
  const [playbackSpeed, setPlaybackSpeed] = useState(1);

  // Playback incrementer
  useEffect(() => {
    if (!isPlaying) return;
    const interval = setInterval(() => {
      setProgress((prev) => {
        if (prev >= 37) {
          return 0; // loop back
        }
        return prev + 1;
      });
    }, 1000 / playbackSpeed);
    return () => clearInterval(interval);
  }, [isPlaying, playbackSpeed]);

  const getCurrentCaptions = (sec: number) => {
    if (sec <= 4) return "Introducing AI Teammates: the next level of collaborative intelligence.";
    if (sec <= 10) return "They come pre-onboarded, operating alongside your human team from day one.";
    if (sec <= 16) return "Ready to carry out complex tasks, synchronize schedules, and track key goals.";
    if (sec <= 22) return "Generate deep market trend summaries and executive portfolio briefs instantly.";
    if (sec <= 28) return "Every task, roadmap milestone, and stakeholder check aligns dynamically.";
    if (sec <= 34) return "Experience workflow authority that keeps pacing in complete type safety.";
    return "Designed seamlessly for modern teams, only in Zenith PM.";
  };

  // Status reporter helper: Draft brief portfolio status report
  const runStatusReporter = async () => {
    setIsRunningAgent('status_reporter');
    setAgentOutput(null);
    
    // Simulate thinking of AI Teammate
    setTimeout(async () => {
      const activeCount = tasks.filter(t => t.status !== 'done').length;
      const completedCount = tasks.filter(t => t.status === 'done').length;
      const criticalCount = tasks.filter(t => t.priority === 'critical' || t.priority === 'high').length;
      
      const report = `### 📋 EXECUTIVE PORTFOLIO STATUS REPORT
**Project:** ${selectedProject?.name || 'My Workspace'}
**Date:** ${new Date().toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}

#### 📈 SCOPE SUMMARY:
* **Active Working Tasks:** ${activeCount} rows
* **Completed Deliverables:** ${completedCount} items
* **High-Priority Bottlenecks:** ${criticalCount} rows

#### 🧠 STRATEGIC RECOMMENDATIONS:
1. Progress is currently pacing at **${Math.round((completedCount / (tasks.length || 1)) * 100)}%**. Suggest allocating structural resourcing to critical elements path.
2. Resolve high-risk blockages immediately prior to the next scheduled phase gate audit.
3. Schedule team sync to reassess budget constraints.`;
      
      setAgentOutput(report);
      setIsRunningAgent(null);
    }, 1500);
  };

  // Launch Planner helper: Create prebuilt milestone checklist directly in project!
  const runLaunchPlanner = async () => {
    if (!selectedProjectId) return;
    setIsRunningAgent('launch_planner');
    setAgentOutput(null);

    try {
      const defaultMilestones = [
        { title: 'Kickoff: Align Stakeholder KPI Matrix', seq: 'M1', priority: 'high' },
        { title: 'Milestone: Complete Alpha Architecture Review', seq: 'M2', priority: 'critical' },
        { title: 'Milestone: Finalize Budget audit and validation', seq: 'M3', priority: 'medium' }
      ];

      for (const m of defaultMilestones) {
        await addDoc(collection(db, 'projects', selectedProjectId, 'tasks'), {
          title: m.title,
          sequenceNo: m.seq,
          startDate: new Date().toISOString().split('T')[0],
          endDate: new Date(Date.now() + 86400000 * 5).toISOString().split('T')[0],
          status: 'todo',
          priority: m.priority,
          progress: 0,
          predecessorIds: [],
          isMilestone: true,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp()
        });
      }

      setTimeout(() => {
        setAgentOutput(`### 🚀 LAUNCH PLANNING COMPLETED SUCCESSFULLY!
Three new prebuilt master milestones have been appended to your project **List and Timeline** views:
1. **Kickoff: Align Stakeholder KPI Matrix** (M1)
2. **Milestone: Complete Alpha Architecture Review** (M2)
3. **Milestone: Finalize Budget audit and validation** (M3)

You can check these milestones now on your Kanban, Timeline (Gantt), or List boards!`);
        setIsRunningAgent(null);
      }, 1500);

    } catch (err) {
      console.error("Failed to commit milestones:", err);
      setIsRunningAgent(null);
    }
  };

  // Market researcher: Draft quick competitive comparison based on typical project titles
  const runMarketResearcher = async () => {
    setIsRunningAgent('market_researcher');
    setAgentOutput(null);

    setTimeout(() => {
      const research = `### 🌐 COMPETITIVE INTELLIGENCE DIARY
**Target Domain:** SaaS Project Management & Teamwork Operations

#### 📊 INDUSTRY DRIFT MAP:
* **Competitor A (Monday.com):** Major scaling shift towards visual CRM features. Custom databases workflows are heavily commoditized.
* **Competitor B (Asana OS):** Direct visual integration of "Ready-to-go AI Teammates" to automate triggers, progress reporting, and goals tracking in parallel.
* **Competitor C (ClickUp):** Attempting heavy consolidation of text wikis, document structures, and Gantt timelines at lower margins.

#### 🎯 RECOMMENDED PLATFORM POSITIONING:
* High-performing teams require structural type safety (Gantt, WBS charts, and resource matrix metrics). Combine these with Zenith's interactive real-time Firebase syncing to secure an unfair delivery speed advantage.`;
      
      setAgentOutput(research);
      setIsRunningAgent(null);
    }, 1500);
  };

  return (
    <div className="flex flex-col h-full bg-[#f9f9fa] dark:bg-zinc-950 overflow-y-auto no-scrollbar pb-16">
      
      {/* 1. VIEW ACTION HEADER BAR WITH ASANA STYLING */}
      <div className="h-14 bg-white dark:bg-zinc-900 border-b border-zinc-200/80 dark:border-zinc-800/80 px-6 flex items-center justify-between shrink-0">
        <div className="flex items-center gap-2">
          <Sparkles className="w-5 h-5 text-indigo-500" />
          <h1 className="text-sm font-black text-zinc-900 dark:text-white tracking-tight flex items-center gap-1.5 cursor-pointer">
            <span>Workflow</span>
            <ChevronRight size={14} className="text-zinc-400" />
            <span className="text-zinc-500 text-xs font-semibold">AI Teammates</span>
          </h1>
        </div>
        <div className="flex items-center gap-2 text-xs font-bold text-zinc-500">
          <span className="cursor-pointer hover:text-zinc-808 dark:hover:text-zinc-250 flex items-center gap-1">
            <HelpCircle size={13} />
            <span>AI workspace principles</span>
          </span>
        </div>
      </div>

      {/* 2. TABBED CATEGORIES: MATCHES SCREENSHOT 3 */}
      <div className="h-11 bg-white dark:bg-zinc-900/95 border-b border-zinc-200/60 dark:border-zinc-800/60 px-6 flex items-center gap-6 shrink-0 shadow-3xs">
        <button
          onClick={() => setActiveTab('ai_teammates')}
          className={cn(
            "h-full pb-0.5 flex items-center text-xs font-bold tracking-tight transition-all relative border-b-2 cursor-pointer",
            activeTab === 'ai_teammates' 
              ? "border-orange-500 text-orange-600 dark:text-orange-400 font-extrabold" 
              : "border-transparent text-zinc-500 hover:text-zinc-805"
          )}
        >
          <span>AI Teammates</span>
          {activeTab === 'ai_teammates' && (
            <span className="absolute bottom-0 inset-x-0 h-[2.5px] bg-orange-500 rounded-full" />
          )}
        </button>

        <button
          onClick={() => setActiveTab('work')}
          className={cn(
            "h-full pb-0.5 flex items-center text-xs font-bold tracking-tight transition-all relative border-b-2 cursor-pointer",
            activeTab === 'work' 
              ? "border-orange-500 text-orange-600 dark:text-orange-400 font-extrabold" 
              : "border-transparent text-zinc-500 hover:text-zinc-805"
          )}
        >
          <span>Work</span>
          {activeTab === 'work' && (
            <span className="absolute bottom-0 inset-x-0 h-[2.5px] bg-orange-500 rounded-full" />
          )}
        </button>
      </div>

      {/* 3. PROMOTIONAL HERO CONTAINER (Asana Header banner replica with live interactive video walk) */}
      <div className="p-6 md:p-8 max-w-5xl mx-auto w-full text-left">
        <div className="bg-white dark:bg-zinc-900 p-6 md:p-8 rounded-[2.2rem] border border-zinc-200/80 dark:border-zinc-850 shadow-sm relative overflow-hidden">
          <div className="max-w-3xl relative">
            <span className="text-[10px] font-black uppercase text-orange-500 tracking-widest bg-orange-50 dark:bg-orange-950/25 px-2.5 py-1 rounded-full border border-orange-100/10">WORKFLOW ASSISTANCE READY</span>
            
            <h2 className="text-xl md:text-2xl font-black text-[#131416] dark:text-white mt-4 tracking-tight leading-snug">
              Ready-to-go AI Teammates that get the right work done
            </h2>
            <p className="text-zinc-500 dark:text-zinc-400 text-xs md:text-xs mt-2.5 font-semibold leading-relaxed">
              Your team just got smarter. AI Teammates come pre-onboarded and ready to execute alongside your team from day one, operating from the same live plan — and getting smarter with every cycle.
            </p>

            <div className="flex flex-wrap items-center gap-3.5 mt-5">
              <button 
                onClick={() => setWaitlistJoined(!waitlistJoined)}
                className={cn(
                  "px-5 py-2.5 font-extrabold text-xs tracking-tight rounded-xl transition duration-200 cursor-pointer text-center",
                  waitlistJoined 
                    ? "bg-emerald-600 hover:bg-emerald-700 text-white"
                    : "bg-[#0935cf] hover:bg-[#072491] text-white"
                )}
              >
                {waitlistJoined ? '✓ Joined Waitlist' : 'Join waitlist'}
              </button>
              
              <button 
                onClick={() => setAISidebarOpen(true)}
                className="px-5 py-2.5 bg-zinc-50 dark:bg-zinc-800 hover:bg-zinc-100 dark:hover:bg-zinc-700 border border-zinc-200 dark:border-zinc-700 text-zinc-700 dark:text-zinc-200 rounded-xl font-black text-xs cursor-pointer text-center transition"
              >
                Learn more
              </button>
            </div>
          </div>

          {/* ASANA BRANDED LIVE VIDEO PLAYER SIMULATOR */}
          <div className="relative mt-8 rounded-2xl overflow-hidden bg-black aspect-video border border-zinc-200/50 dark:border-zinc-800/80 shadow-lg group/video select-none text-left flex flex-col justify-between">
            
            {/* Ambient Background Dotted Mesh Grid */}
            <div className="absolute inset-0 pointer-events-none opacity-40 z-0">
               <div className="w-full h-full dark:bg-[radial-gradient(#ffffff0a_1px,transparent_1px)] bg-[radial-gradient(#1e1e1e0a_1px,transparent_1px)] [background-size:16px_16px]" />
            </div>

            {/* Simulated Frame Canvas Animations */}
            <div className="flex-1 flex flex-col items-center justify-center relative p-6 z-10 overflow-hidden bg-[#FAF9FB] dark:bg-[#111214]">
              
              {progress <= 5 ? (
                /* 0:00 - 0:05 Intro branding canvas */
                <div className="flex flex-col items-center justify-center animate-in fade-in duration-300 p-2">
                  <div className="flex flex-col gap-1 items-center scale-150 transform hover:scale-160 transition duration-300 max-w-sm mb-4">
                     <div className="w-3 h-3 rounded-full bg-[#f06a6a] animate-pulse" />
                     <div className="flex gap-1">
                        <div className="w-3 h-3 rounded-full bg-[#f06a6a]" />
                        <div className="w-3 h-3 rounded-full bg-[#f06a6a]" />
                     </div>
                  </div>
                  <h3 className="text-sm font-black lowercase tracking-tighter text-zinc-900 dark:text-white mt-1">asana</h3>
                  <span className="text-[10px] font-bold text-zinc-400 dark:text-zinc-500 tracking-wider uppercase mt-1">AI Teammate Introduction</span>
                </div>
              ) : (
                /* 0:06 onwards rotating smileys canvas matching frame 10:39 */
                <div className="flex items-center justify-center relative w-full h-full animate-in fade-in duration-350 p-2">
                  {/* Subtle connection guide lines under the characters */}
                  <svg className="absolute inset-0 w-full h-full pointer-events-none opacity-40">
                     <line x1="30%" y1="50%" x2="50%" y2="40%" stroke="#cbd5e1" strokeWidth="2" strokeDasharray="3 3" />
                     <line x1="50%" y1="40%" x2="70%" y2="50%" stroke="#cbd5e1" strokeWidth="2" strokeDasharray="3 3" />
                     <line x1="30%" y1="50%" x2="70%" y2="50%" stroke="#cbd5e1" strokeWidth="2" strokeDasharray="3 3" />
                  </svg>

                  {/* Character A: Yellow/Orange Smiley (left side) */}
                  <div className="absolute left-[25%] top-[40%] flex flex-col items-center animate-bounce duration-1000 p-1">
                     <div className="w-14 h-14 rounded-full bg-amber-400 border-2 border-white shadow-md flex items-center justify-center relative transform hover:rotate-6 transition select-none">
                        <div className="flex flex-col gap-1 items-center justify-center w-full">
                           <div className="flex gap-3">
                              <div className="w-1.5 h-1.5 rounded-full bg-neutral-900" />
                              <div className="w-1.5 h-1.5 rounded-full bg-neutral-900" />
                           </div>
                           <div className="w-6 h-3 rounded-b-full border-b-2 border-neutral-900" />
                        </div>
                     </div>
                     <span className="text-[9px] font-bold text-zinc-500 uppercase tracking-wide mt-2 bg-white/80 dark:bg-zinc-800/80 px-2 py-0.5 rounded border border-zinc-200/50 dark:border-zinc-700/50">Status Reporter</span>
                  </div>

                  {/* Character B: Emerald Green Smiley (top center) */}
                  <div className="absolute left-[45%] top-[15%] flex flex-col items-center animate-bounce duration-1200 p-1">
                     <div className="w-16 h-14 rounded-full bg-emerald-400 border-2 border-white shadow-md flex items-center justify-center relative transform -rotate-3 hover:rotate-0 transition select-none">
                        <div className="flex flex-col gap-1 items-center justify-center w-full">
                           <div className="flex gap-4">
                              <div className="w-1.5 h-1.5 rounded-full bg-neutral-900" />
                              <div className="w-1.5 h-1.5 rounded-full bg-neutral-900" />
                           </div>
                           <div className="w-7 h-2.5 rounded-b-full border-b-2 border-neutral-900" />
                        </div>
                     </div>
                     <span className="text-[9px] font-bold text-zinc-500 uppercase tracking-wide mt-2 bg-white/80 dark:bg-zinc-800/80 px-2 py-0.5 rounded border border-zinc-200/50 dark:border-zinc-700/50">Launch Planner</span>
                  </div>

                  {/* Character C: Sky Blue Smiley (right side) */}
                  <div className="absolute right-[25%] top-[40%] flex flex-col items-center animate-bounce duration-1500 p-1">
                     <div className="w-14 h-14 rounded-full bg-sky-400 border-2 border-white shadow-md flex items-center justify-center relative transform hover:-rotate-12 transition select-none">
                        <div className="flex flex-col gap-1 items-center justify-center w-full">
                           <div className="flex gap-3">
                              <div className="w-1.5 h-1.5 rounded-full bg-neutral-900" />
                              <div className="w-1.5 h-1.5 rounded-full bg-neutral-900" />
                           </div>
                           <div className="w-5 h-3 rounded-b-full border-b-2 border-neutral-900" />
                        </div>
                     </div>
                     <span className="text-[9px] font-bold text-zinc-500 uppercase tracking-wide mt-2 bg-white/80 dark:bg-zinc-800/80 px-2 py-0.5 rounded border border-zinc-200/50 dark:border-zinc-700/50">Market Researcher</span>
                  </div>
                </div>
              )}

              {/* CC Closed Captions subtitles overlay box */}
              {ccEnabled && (
                <div className="absolute bottom-5 inset-x-6 z-25 flex items-center justify-center p-1 text-center pointer-events-none">
                   <p className="bg-neutral-900/90 dark:bg-neutral-950/90 text-white font-semibold text-[11px] sm:text-xs px-4 py-2 rounded-xl shadow-lg border border-neutral-805 leading-relaxed max-w-lg mb-2">
                     {getCurrentCaptions(progress)}
                   </p>
                </div>
              )}
            </div>

            {/* Sub-playbar track display */}
            <div className="w-full bg-neutral-800 dark:bg-neutral-950 h-[3.5px] relative group/scrub opacity-90 hover:h-[5.5px] transition-all cursor-pointer z-35">
               <div 
                 onClick={(e) => {
                   const rect = e.currentTarget.getBoundingClientRect();
                   const pct = (e.clientX - rect.left) / rect.width;
                   setProgress(Math.round(pct * 37));
                 }}
                 className="absolute inset-0 bg-neutral-750 dark:bg-neutral-805 cursor-pointer"
               />
               <div 
                 onClick={(e) => {
                   const rect = e.currentTarget.getBoundingClientRect();
                   const pct = (e.clientX - rect.left) / rect.width;
                   setProgress(Math.round(pct * 37));
                 }}
                 style={{ width: `${(progress / 37) * 100}%` }}
                 className="absolute left-0 top-0 bottom-0 bg-orange-500 relative transition-all duration-300"
               >
                  <div className="absolute right-0 top-1/2 -translate-y-1/2 w-2.5 h-2.5 rounded-full bg-orange-600 scale-0 group-hover/scrub:scale-100 transition shadow-sm" />
               </div>
            </div>

            {/* VIDEO PLAYER CONTROLS FOOTER */}
            <div className="h-11 bg-zinc-900 border-t border-neutral-805/45 px-4 flex items-center justify-between z-30 shrink-0 text-white select-none">
              <div className="flex items-center gap-4">
                
                {/* Play/Pause Button */}
                <button 
                  onClick={() => setIsPlaying(!isPlaying)}
                  className="hover:text-orange-500 text-zinc-200 transition cursor-pointer"
                >
                  {isPlaying ? <Pause size={15} fill="currentColor" /> : <Play size={15} fill="currentColor" />}
                </button>

                {/* Progress Time Reader: e.g. 0:06 / 0:37 */}
                <span className="text-[11px] font-bold text-zinc-350 tracking-wide font-mono">
                  0:{progress < 10 ? `0${progress}` : progress} / 0:37
                </span>

              </div>

              <div className="flex items-center gap-4">
                
                {/* Volume slider */}
                <div className="flex items-center gap-1.5 group/vol relative">
                   <button 
                     onClick={() => setIsMuted(!isMuted)}
                     className="hover:text-orange-500 text-zinc-200 transition cursor-pointer"
                   >
                     {isMuted || volume === 0 ? <VolumeX size={15} /> : <Volume2 size={15} />}
                   </button>
                   <input 
                     type="range"
                     min="0"
                     max="100"
                     value={isMuted ? 0 : volume}
                     onChange={(e) => {
                       setVolume(Number(e.target.value));
                       if (isMuted) setIsMuted(false);
                     }}
                     className="w-14 accent-orange-500 h-[3px] cursor-pointer rounded-full bg-zinc-700 outline-none select-none"
                   />
                </div>

                {/* Subtitles CC Button */}
                <button 
                  onClick={() => setCcEnabled(!ccEnabled)}
                  className={cn(
                    "text-[10px] font-black border tracking-wider p-0.5 px-1 rounded-sm uppercase cursor-pointer leading-none transition select-none outline-none font-sans",
                    ccEnabled ? "text-orange-500 border-orange-500" : "text-zinc-500 border-zinc-700 hover:text-white"
                  )}
                  title="Toggle subtitles"
                >
                  CC
                </button>

                {/* Settings Selector */}
                <div className="relative">
                   <button 
                     onClick={() => setShowSpeedMenu(!showSpeedMenu)}
                     className={cn(
                       "hover:text-orange-500 text-zinc-200 transition cursor-pointer",
                       showSpeedMenu && "text-orange-500"
                     )}
                   >
                     <Settings size={15} />
                   </button>

                   {showSpeedMenu && (
                     <>
                       <div className="fixed inset-0 z-35" onClick={() => setShowSpeedMenu(false)} />
                       <div className="absolute right-0 bottom-full mb-2 w-32 bg-[#1c1c1e] border border-neutral-805 p-1 rounded-lg text-left shadow-xl z-40 text-[10.5px]">
                          <span className="block px-2.5 py-1 text-zinc-500 uppercase tracking-widest font-black text-[8px] mb-1">Playback Speed</span>
                          {[0.5, 1, 1.5, 2].map((s) => (
                            <button
                              key={s}
                              onClick={() => {
                                setPlaybackSpeed(s);
                                setShowSpeedMenu(false);
                              }}
                              className="w-full text-left px-2.5 py-1.5 rounded hover:bg-neutral-800 text-zinc-200 flex items-center justify-between"
                            >
                              <span>{s === 1 ? 'Normal' : `${s}x`}</span>
                              {playbackSpeed === s && <span className="w-1.5 h-1.5 rounded-full bg-orange-500" />}
                            </button>
                          ))}
                       </div>
                     </>
                   )}
                </div>

                {/* Fullscreen Button */}
                <button 
                  onClick={() => {
                    setProgress(0); // Restart and play as a simulated fullscreen cycle 
                    setIsPlaying(true);
                  }}
                  className="hover:text-orange-500 text-zinc-200 transition cursor-pointer"
                  title="Replay intro sequence"
                >
                  <Maximize size={14} />
                </button>

              </div>
            </div>

          </div>
        </div>

        {/* 4. DYNAMIC OUTPUT WIDGET */}
        {agentOutput && (
          <div className="mt-8 p-6 bg-indigo-50/40 dark:bg-[#15161c] border border-indigo-100/50 dark:border-indigo-950/20 rounded-[1.8rem] text-left animate-in fade-in slide-in-from-top-4 duration-300 shadow-md">
            <div className="flex items-center justify-between pb-3 border-b border-indigo-100/30 mb-4">
              <div className="flex items-center gap-2">
                <div className="w-6 h-6 rounded-lg bg-indigo-600 text-white flex items-center justify-center">
                  <Sparkles size={11} className="animate-spin" />
                </div>
                <h3 className="text-xs font-extrabold text-indigo-700 dark:text-indigo-400 uppercase tracking-widest leading-none">Agent Output Stream</h3>
              </div>
              <button 
                onClick={() => setAgentOutput(null)}
                className="text-[10px] bg-red-100 hover:bg-red-200 dark:bg-red-950/20 text-red-700 dark:text-red-400 px-3 py-1 rounded-full font-bold cursor-pointer transition"
              >
                Clear Stream
              </button>
            </div>
            
            <div className="whitespace-pre-line text-xs font-semibold text-zinc-701 dark:text-zinc-300 leading-relaxed font-sans max-w-4xl p-1">
              {agentOutput}
            </div>
          </div>
        )}

        {/* 5. PREBUILT AGENTS SECTION (Replica of Screenshot 3 Card layout) */}
        <div className="mt-12 text-left">
          <div className="flex items-center gap-2 mb-6">
            <Info size={14} className="text-indigo-500" />
            <h3 className="text-[11px] font-black uppercase tracking-wider text-zinc-400">Prebuilt AI Teammates ready to work</h3>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            
            {/* Status Reporter CARD */}
            <div className="bg-white dark:bg-zinc-900 border border-zinc-200/80 dark:border-zinc-850 p-6 rounded-[1.8rem] shadow-xs flex flex-col justify-between transition-all hover:scale-101 duration-150">
              <div>
                <div className="flex items-center justify-between">
                  <div className="w-10 h-10 rounded-2xl bg-zinc-100 dark:bg-zinc-800 flex items-center justify-center shadow-3xs">
                    <FileText className="text-zinc-500 stroke-[2]" size={20} />
                  </div>
                  <span className="text-[9px] font-black text-indigo-600 bg-indigo-50 px-2 py-0.5 rounded-full dark:bg-indigo-950/30">LOCKED</span>
                </div>

                <h4 className="text-xs font-extrabold text-[#111] dark:text-white mt-4 font-black">Status Reporter</h4>
                <p className="text-zinc-505 dark:text-zinc-400 text-[11px] mt-1.5 leading-relaxed font-semibold">
                  Drafts executive-ready reports on portfolio and goal progress.
                </p>

                {/* Pill Tags */}
                <div className="flex flex-wrap gap-1.5 mt-5">
                  <span className="px-2 py-1 bg-zinc-50 dark:bg-zinc-800/80 text-[9px] font-bold text-zinc-500 rounded-lg">Goal tracking</span>
                  <span className="px-2 py-1 bg-zinc-50 dark:bg-zinc-800/80 text-[9px] font-bold text-zinc-500 rounded-lg">Progress summary</span>
                  <span className="px-1.5 py-1 bg-zinc-50 dark:bg-zinc-800/80 text-[9px] font-bold text-zinc-400 rounded-lg">+1</span>
                </div>
              </div>

              <button
                onClick={runStatusReporter}
                disabled={isRunningAgent !== null}
                className="mt-6 w-full py-2 bg-zinc-50 hover:bg-zinc-100 dark:bg-zinc-805 dark:hover:bg-zinc-800 text-[#222] dark:text-zinc-200 font-bold text-xs rounded-xl shadow-2xs border border-zinc-205/30 hover:border-zinc-300 flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-40 transition"
              >
                {isRunningAgent === 'status_reporter' ? (
                  <>
                    <Loader2 size={12} className="animate-spin text-indigo-505" />
                    <span>Analyzing system...</span>
                  </>
                ) : (
                  <span>Draft Progress Report</span>
                )}
              </button>
            </div>

            {/* Launch Planner CARD */}
            <div className="bg-white dark:bg-zinc-900 border border-zinc-200/80 dark:border-zinc-850 p-6 rounded-[1.8rem] shadow-xs flex flex-col justify-between transition-all hover:scale-101 duration-150">
              <div>
                <div className="flex items-center justify-between">
                  <div className="w-10 h-10 rounded-2xl bg-[#ecfdf5] dark:bg-emerald-950/20 flex items-center justify-center shadow-3xs">
                    <Calendar className="text-emerald-500 stroke-[2]" size={20} />
                  </div>
                  <span className="text-[9px] font-black text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded-full dark:bg-emerald-950/30">READY TO ACT</span>
                </div>

                <h4 className="text-xs font-extrabold text-[#111] dark:text-white mt-4 font-black font-semibold">Launch Planner</h4>
                <p className="text-zinc-550 dark:text-zinc-400 text-[11px] mt-1.5 leading-relaxed font-semibold">
                  Builds launch timelines with clear milestones based on your projects.
                </p>

                {/* Pill Tags */}
                <div className="flex flex-wrap gap-1.5 mt-5">
                  <span className="px-2 py-1 bg-zinc-50 dark:bg-zinc-800/80 text-[9px] font-bold text-zinc-500 rounded-lg">Timeline coordination</span>
                  <span className="px-2 py-1 bg-zinc-50 dark:bg-zinc-800/80 text-[9px] font-bold text-zinc-500 rounded-lg">Launch sequence</span>
                  <span className="px-1.5 py-1 bg-zinc-50 dark:bg-zinc-800/80 text-[9px] font-bold text-zinc-400 rounded-lg">+1</span>
                </div>
              </div>

              <button
                onClick={runLaunchPlanner}
                disabled={isRunningAgent !== null || !selectedProjectId}
                className="mt-6 w-full py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs rounded-xl shadow-md shadow-emerald-600/10 flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-40 transition"
              >
                {isRunningAgent === 'launch_planner' ? (
                  <>
                    <Loader2 size={12} className="animate-spin text-white" />
                    <span>Writing tasks...</span>
                  </>
                ) : (
                  <span>Commit Prebuilt Milestones</span>
                )}
              </button>
            </div>

            {/* Competitive Market Researcher CARD */}
            <div className="bg-white dark:bg-zinc-900 border border-zinc-200/80 dark:border-zinc-850 p-6 rounded-[1.8rem] shadow-xs flex flex-col justify-between transition-all hover:scale-101 duration-150">
              <div>
                <div className="flex items-center justify-between">
                  <div className="w-10 h-10 rounded-2xl bg-[#eff6ff] dark:bg-blue-950/20 flex items-center justify-center shadow-3xs">
                    <Globe className="text-blue-500 stroke-[2]" size={20} />
                  </div>
                  <span className="text-[9px] font-black text-indigo-600 bg-indigo-50 px-2 py-0.5 rounded-full dark:bg-indigo-950/30">LOCKED</span>
                </div>

                <h4 className="text-xs font-extrabold text-[#111] dark:text-white mt-4 font-black">Competitive Market Researcher</h4>
                <p className="text-zinc-550 dark:text-zinc-400 text-[11px] mt-1.5 leading-relaxed font-semibold">
                  Summarizes market data into clear comparisons.
                </p>

                {/* Pill Tags */}
                <div className="flex flex-wrap gap-1.5 mt-5">
                  <span className="px-2 py-1 bg-zinc-50 dark:bg-zinc-800/80 text-[9px] font-bold text-zinc-500 rounded-lg">Competitor analysis</span>
                  <span className="px-2 py-1 bg-zinc-50 dark:bg-zinc-800/80 text-[9px] font-bold text-zinc-500 rounded-lg">Market trends</span>
                  <span className="px-1.5 py-1 bg-zinc-50 dark:bg-zinc-800/80 text-[9px] font-bold text-zinc-400 rounded-lg">+1</span>
                </div>
              </div>

              <button
                onClick={runMarketResearcher}
                disabled={isRunningAgent !== null}
                className="mt-6 w-full py-2 bg-zinc-50 hover:bg-zinc-100 dark:bg-zinc-805 dark:hover:bg-zinc-800 text-[#222] dark:text-zinc-200 font-bold text-xs rounded-xl shadow-2xs border border-zinc-205/30 hover:border-zinc-300 flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-40 transition"
              >
                {isRunningAgent === 'market_researcher' ? (
                  <>
                    <Loader2 size={12} className="animate-spin text-indigo-555" />
                    <span>Reading competitive records...</span>
                  </>
                ) : (
                  <span>Audit Competitors</span>
                )}
              </button>
            </div>

          </div>
        </div>

      </div>

    </div>
  );
}
