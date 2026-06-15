/**
 * HomeView — Asana 2025 verified Home page
 *
 * VERIFIED FROM RESEARCH:
 * - Greeting: "Good morning/afternoon, [name]" at top
 * - Widget grid, customizable, drag-and-drop (we implement fixed layout)
 * - Widgets verified from asana.com/features/project-management/home:
 *     1. My priorities (upcoming/overdue tasks)
 *     2. My recent projects (with task counts)
 *     3. Task completion chart (weekly/monthly)
 *     4. Project status updates
 *     5. People (frequent collaborators)
 *     6. Private notepad
 *     7. Assigned by me (tasks you've delegated)
 * - Background color selector (we default to white)
 * - "Customize" button to add/remove widgets
 */
import { useState, useMemo } from 'react';
import { useDataStore, useUIStore } from '../../store/useStore';
import { cn } from '../../lib/utils';
import {
  CheckSquare, Calendar, TrendingUp, Users,
  FileText, ArrowRight, Plus, MoreHorizontal,
  CheckCircle2, Clock, AlertCircle, ChevronRight,
  Sliders, Sun, Sunset, Moon
} from 'lucide-react';
import { format, isToday, isBefore, addDays, isThisWeek } from 'date-fns';

function getGreeting(name: string) {
  const h = new Date().getHours();
  const greeting = h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening';
  const firstName = (name || 'there').split(' ')[0];
  return `${greeting}, ${firstName}`;
}

function GreetingIcon() {
  const h = new Date().getHours();
  if (h < 12) return <Sun size={22} className="text-[#f8b84b]" />;
  if (h < 17) return <Sunset size={22} className="text-[#fd7e47]" />;
  return <Moon size={22} className="text-[#8d5cf6]" />;
}

function WidgetHeader({ title, action, onAction }: { title: string; action?: string; onAction?: () => void }) {
  return (
    <div className="home-widget-header">
      <span className="home-widget-title">{title}</span>
      <div className="flex items-center gap-2">
        {action && (
          <button onClick={onAction} className="text-[12px] text-[#4573d2] font-medium hover:underline cursor-pointer">
            {action}
          </button>
        )}
        <button className="btn-ghost p-0.5 text-[#9ca3af]"><MoreHorizontal size={14} /></button>
      </div>
    </div>
  );
}

export default function HomeView() {
  const { tasks, projects } = useDataStore();
  const { setActiveView, setSelectedProjectId, setSelectedTaskId } = useUIStore();
  const [note, setNote] = useState('');
  const [noteFocus, setNoteFocus] = useState(false);

  const user = (window as any).__zenith_user;
  const userName = user?.displayName || user?.email?.split('@')[0] || 'there';

  // My priorities: overdue + due today + due this week
  const myPriorities = useMemo(() => {
    const now = new Date();
    return tasks
      .filter(t => t.status !== 'done')
      .map(t => {
        let urgency = 0;
        if (t.endDate) {
          const d = new Date(t.endDate);
          if (isBefore(d, now))   urgency = 3;
          else if (isToday(d))    urgency = 2;
          else if (isThisWeek(d)) urgency = 1;
        }
        return { ...t, urgency };
      })
      .filter(t => t.urgency > 0)
      .sort((a, b) => b.urgency - a.urgency)
      .slice(0, 6);
  }, [tasks]);

  const overdueTasks  = tasks.filter(t => t.endDate && isBefore(new Date(t.endDate), new Date()) && t.status !== 'done');
  const todayTasks    = tasks.filter(t => t.endDate && isToday(new Date(t.endDate)) && t.status !== 'done');
  const completedThisWeek = tasks.filter(t => t.status === 'done').length;
  const totalTasks    = tasks.length;
  const completionPct = totalTasks > 0 ? Math.round((tasks.filter(t => t.status === 'done').length / totalTasks) * 100) : 0;

  const recentProjects = projects.slice(0, 6);

  const getProjectColor = (id: string) => {
    const colors = ['#e8384f','#fd612c','#f8b84b','#37c5ab','#4573d2','#8d5cf6','#e8a838','#4ac4f3'];
    let s = 0; for (const c of id) s += c.charCodeAt(0);
    return colors[s % colors.length];
  };

  const getProjectTasks = (id: string) => tasks.filter(t => t.projectId === id);

  const formatDate = (d: string) => {
    try {
      const date = new Date(d);
      if (isToday(date)) return 'Today';
      return format(date, 'MMM d');
    } catch { return ''; }
  };

  return (
    <div className="h-full overflow-y-auto bg-[#f9f8f8]">
      <div className="max-w-5xl mx-auto px-8 py-8">

        {/* ── GREETING ── */}
        <div className="flex items-center gap-3 mb-8">
          <GreetingIcon />
          <div>
            <h1 className="text-[24px] font-bold text-[#1e1f21] tracking-tight">
              {getGreeting(userName)}
            </h1>
            <p className="text-[13px] text-[#6b7280] mt-0.5">
              {todayTasks.length > 0
                ? `You have ${todayTasks.length} task${todayTasks.length > 1 ? 's' : ''} due today`
                : overdueTasks.length > 0
                ? `You have ${overdueTasks.length} overdue task${overdueTasks.length > 1 ? 's' : ''}`
                : 'You\'re all caught up!'}
            </p>
          </div>
          <button className="ml-auto btn-ghost text-[#6b7280] gap-1.5 text-[12px]">
            <Sliders size={13} /> Customize
          </button>
        </div>

        {/* ── STATS ROW ── */}
        <div className="grid grid-cols-4 gap-3 mb-6">
          {[
            { label: 'Total tasks',   value: totalTasks,            icon: CheckSquare,   color: '#4573d2', bg: '#e8f0ff' },
            { label: 'Due today',     value: todayTasks.length,     icon: Calendar,      color: '#f8b84b', bg: '#fff8e6' },
            { label: 'Overdue',       value: overdueTasks.length,   icon: AlertCircle,   color: '#e8384f', bg: '#ffeef0' },
            { label: 'Completed',     value: completedThisWeek,     icon: CheckCircle2,  color: '#20b472', bg: '#e8f9f0' },
          ].map(s => (
            <div key={s.label} className="home-widget p-4 flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0"
                style={{ background: s.bg }}>
                <s.icon size={18} style={{ color: s.color }} />
              </div>
              <div>
                <p className="text-[22px] font-bold text-[#1e1f21] leading-tight">{s.value}</p>
                <p className="text-[11px] text-[#9ca3af] font-medium">{s.label}</p>
              </div>
            </div>
          ))}
        </div>

        {/* ── MAIN GRID ── */}
        <div className="grid grid-cols-3 gap-4">

          {/* ── My priorities widget (2/3 width) ── */}
          <div className="col-span-2 space-y-4">

            <div className="home-widget">
              <WidgetHeader title="My priorities" action="View all"
                onAction={() => { setSelectedProjectId(null); setActiveView('grid'); }} />
              <div className="divide-y divide-[#f5f5f5]">
                {myPriorities.length === 0 ? (
                  <div className="px-5 py-8 text-center text-[#9ca3af] text-[13px]">
                    <CheckCircle2 size={24} className="mx-auto mb-2 text-[#20b472]" />
                    No urgent tasks right now
                  </div>
                ) : myPriorities.map(t => {
                  const isOverdue = t.endDate && isBefore(new Date(t.endDate), new Date()) && !isToday(new Date(t.endDate));
                  const p = projects.find(p => p.id === t.projectId);
                  return (
                    <div key={t.id}
                      onClick={() => { if (t.projectId) { setSelectedProjectId(t.projectId); setSelectedTaskId(t.id); setActiveView('grid'); } }}
                      className="flex items-center gap-3 px-5 py-3 hover:bg-[#fafafa] cursor-pointer group">
                      <div className={cn(
                        'complete-btn flex-shrink-0',
                        t.status === 'done' && 'completed'
                      )} style={{ width: 16, height: 16 }} />
                      <div className="flex-1 min-w-0">
                        <p className="text-[13px] font-medium text-[#1e1f21] truncate">{t.title}</p>
                        {p && <p className="text-[11px] text-[#9ca3af] truncate">{p.name}</p>}
                      </div>
                      {t.endDate && (
                        <span className={cn(
                          "text-[11px] font-semibold flex-shrink-0",
                          isOverdue ? "text-[#e8384f]" : isToday(new Date(t.endDate)) ? "text-[#f8b84b]" : "text-[#9ca3af]"
                        )}>
                          {isOverdue ? '⚠ ' : ''}{formatDate(t.endDate)}
                        </span>
                      )}
                      <ChevronRight size={13} className="text-[#d0d5dd] opacity-0 group-hover:opacity-100 transition flex-shrink-0" />
                    </div>
                  );
                })}
              </div>
            </div>

            {/* ── Assigned by me (tasks delegated to others) ── */}
            <div className="home-widget">
              <WidgetHeader title="Assigned by me" />
              <div className="px-5 py-4">
                {tasks.filter(t => t.assigneeId && t.status !== 'done').length === 0 ? (
                  <p className="text-[13px] text-[#9ca3af] italic">No tasks assigned to others yet</p>
                ) : (
                  <div className="space-y-2">
                    {tasks.filter(t => t.assigneeId && t.status !== 'done').slice(0, 4).map(t => (
                      <div key={t.id} className="flex items-center gap-2 py-1">
                        <div className="complete-btn flex-shrink-0" style={{ width: 14, height: 14 }} />
                        <span className="text-[13px] text-[#1e1f21] flex-1 truncate">{t.title}</span>
                        {t.endDate && (
                          <span className="text-[11px] text-[#9ca3af] flex-shrink-0">{formatDate(t.endDate)}</span>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* ── Completion progress ── */}
            <div className="home-widget">
              <WidgetHeader title="Task completion" />
              <div className="px-5 py-5">
                <div className="flex items-end justify-between mb-3">
                  <div>
                    <p className="text-[32px] font-bold text-[#1e1f21] leading-none">{completionPct}%</p>
                    <p className="text-[12px] text-[#9ca3af] mt-1">{tasks.filter(t => t.status === 'done').length} of {totalTasks} tasks completed</p>
                  </div>
                  <TrendingUp size={20} className="text-[#20b472] mb-1" />
                </div>
                <div className="h-2.5 bg-[#f0f0f0] rounded-full overflow-hidden">
                  <div className="h-full rounded-full transition-all duration-700"
                    style={{ width: `${completionPct}%`, background: '#20b472' }} />
                </div>
                <div className="flex items-center justify-between mt-3 text-[11px] text-[#9ca3af]">
                  {[
                    { label: 'Not started', count: tasks.filter(t => t.status === 'todo').length, dot: '#9ca3af' },
                    { label: 'In progress', count: tasks.filter(t => t.status === 'in_progress').length, dot: '#4573d2' },
                    { label: 'Blocked',     count: tasks.filter(t => t.status === 'blocked').length, dot: '#e8384f' },
                    { label: 'Done',        count: tasks.filter(t => t.status === 'done').length, dot: '#20b472' },
                  ].map(s => (
                    <div key={s.label} className="flex items-center gap-1">
                      <span className="w-2 h-2 rounded-full flex-shrink-0" style={{ background: s.dot }} />
                      <span className="font-semibold text-[#374151]">{s.count}</span> {s.label}
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* ── RIGHT COLUMN ── */}
          <div className="space-y-4">

            {/* Recent projects */}
            <div className="home-widget">
              <WidgetHeader title="Recent projects" action="See all"
                onAction={() => setActiveView('portfolio')} />
              <div className="divide-y divide-[#f5f5f5]">
                {recentProjects.length === 0 ? (
                  <div className="px-4 py-6 text-center">
                    <p className="text-[12px] text-[#9ca3af] mb-3">No projects yet</p>
                  </div>
                ) : recentProjects.map(p => {
                  const ptasks = getProjectTasks(p.id);
                  const done = ptasks.filter(t => t.status === 'done').length;
                  const pct = ptasks.length > 0 ? Math.round((done / ptasks.length) * 100) : 0;
                  return (
                    <button key={p.id}
                      onClick={() => { setSelectedProjectId(p.id); setActiveView('overview'); }}
                      className="w-full text-left px-4 py-3 hover:bg-[#fafafa] transition flex items-center gap-3">
                      <span className="w-3 h-3 rounded-sm flex-shrink-0"
                        style={{ background: getProjectColor(p.id) }} />
                      <div className="flex-1 min-w-0">
                        <p className="text-[12px] font-semibold text-[#1e1f21] truncate">{p.name}</p>
                        <div className="flex items-center gap-2 mt-0.5">
                          <div className="flex-1 h-1 bg-[#f0f0f0] rounded-full overflow-hidden">
                            <div className="h-full rounded-full" style={{ width: `${pct}%`, background: getProjectColor(p.id) }} />
                          </div>
                          <span className="text-[10px] text-[#9ca3af] flex-shrink-0">{ptasks.length} tasks</span>
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Project status updates */}
            <div className="home-widget">
              <WidgetHeader title="Project status" />
              <div className="divide-y divide-[#f5f5f5]">
                {projects.slice(0, 4).map(p => {
                  const h = p.healthStatus || 'on_track';
                  const dotColor = h === 'on_track' ? '#20b472' : h === 'at_risk' ? '#f8b84b' : h === 'off_track' ? '#e8384f' : '#9ca3af';
                  const label = h === 'on_track' ? 'On track' : h === 'at_risk' ? 'At risk' : h === 'off_track' ? 'Off track' : 'On hold';
                  return (
                    <button key={p.id}
                      onClick={() => { setSelectedProjectId(p.id); setActiveView('overview'); }}
                      className="w-full text-left px-4 py-2.5 hover:bg-[#fafafa] transition flex items-center gap-2.5">
                      <span className="w-2 h-2 rounded-full flex-shrink-0" style={{ background: dotColor }} />
                      <span className="text-[12px] font-medium text-[#1e1f21] flex-1 truncate">{p.name}</span>
                      <span className="text-[10px] font-semibold flex-shrink-0" style={{ color: dotColor }}>{label}</span>
                    </button>
                  );
                })}
                {projects.length === 0 && (
                  <p className="px-4 py-4 text-[12px] text-[#9ca3af] italic">No projects yet</p>
                )}
              </div>
            </div>

            {/* Private notepad — verified Asana feature */}
            <div className="home-widget">
              <WidgetHeader title="Private notepad" />
              <div className="p-4">
                <textarea
                  value={note}
                  onChange={e => setNote(e.target.value)}
                  onFocus={() => setNoteFocus(true)}
                  onBlur={() => setNoteFocus(false)}
                  placeholder="Jot down ideas, reminders, or anything else. Only you can see this."
                  rows={5}
                  className={cn(
                    "w-full text-[12px] text-[#1e1f21] bg-transparent outline-none resize-none placeholder-[#c0c0c0] leading-relaxed border rounded-lg p-2 transition",
                    noteFocus ? "border-[#4573d2] shadow-[0_0_0_3px_rgba(69,115,210,0.1)]" : "border-transparent hover:border-[#e8e8e8]"
                  )}
                />
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
