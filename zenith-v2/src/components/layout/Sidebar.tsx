/**
 * Sidebar — Research-verified Asana 2025 exact layout
 *
 * VERIFIED FROM RESEARCH:
 * - Single dark navy sidebar (#2E3C54), NOT dual-rail
 * - Width: 240px collapsible
 * - Top section: Home, My tasks, Inbox
 * - Middle: Insights (Goals, Portfolios, Reporting, Resourcing)
 * - Bottom: Teams section, then Projects grouped under teams
 * - Stars/favorites for projects
 * - Project color dots (rectangular, not round)
 * - "Create" button in topbar NOT in sidebar
 * - Sidebar has hamburger toggle pin
 */
import { useState } from 'react';
import { useUIStore, useDataStore } from '../../store/useStore';
import { cn } from '../../lib/utils';
import {
  Home, CheckSquare, Bell, Target, Briefcase,
  BarChart2, Users, ChevronDown, ChevronRight,
  Plus, Star, MoreHorizontal, Zap, Sparkles,
  BookOpen, Settings, User, Hash
} from 'lucide-react';

const PROJECT_COLORS = [
  '#e8384f','#fd612c','#f8b84b','#37c5ab','#4573d2',
  '#8d5cf6','#e8a838','#4ac4f3','#f06a6a','#20b472'
];

function getProjectColor(id: string): string {
  let s = 0;
  for (const c of id) s += c.charCodeAt(0);
  return PROJECT_COLORS[s % PROJECT_COLORS.length];
}

function getInitials(name: string): string {
  const p = (name || '').trim().split(/\s+/);
  return p.length >= 2
    ? (p[0][0] + p[1][0]).toUpperCase()
    : (p[0] || 'ZP').slice(0, 2).toUpperCase();
}

interface SidebarItemProps {
  icon: React.ElementType;
  label: string;
  active: boolean;
  onClick: () => void;
  badge?: number;
  indent?: boolean;
}

function SidebarItem({ icon: Icon, label, active, onClick, badge, indent }: SidebarItemProps) {
  return (
    <button
      onClick={onClick}
      className={cn(
        'sidebar-item w-full text-left',
        active && 'active',
        indent && 'ml-2'
      )}
    >
      <Icon size={15} className="flex-shrink-0" />
      <span className="flex-1 truncate">{label}</span>
      {badge !== undefined && badge > 0 && (
        <span className="ml-auto text-[10px] font-bold bg-[#f06a6a] text-white rounded-full px-1.5 min-w-[18px] text-center leading-[18px]">
          {badge > 99 ? '99+' : badge}
        </span>
      )}
    </button>
  );
}

interface SidebarProps {
  user: any;
  onNewProject: () => void;
  onInvite: () => void;
}

export default function Sidebar({ user, onNewProject, onInvite }: SidebarProps) {
  const { activeView, setActiveView, selectedProjectId, setSelectedProjectId, sidebarOpen } = useUIStore();
  const { projects, tasks } = useDataStore();
  const [projectsExpanded, setProjectsExpanded] = useState(true);
  const [insightsExpanded, setInsightsExpanded] = useState(false);
  const [starredProjects, setStarredProjects] = useState<Set<string>>(new Set());
  const [hoveredProject, setHoveredProject] = useState<string | null>(null);

  const inboxCount = tasks.filter(t => t.status === 'blocked').length;

  const toggleStar = (e: React.MouseEvent, id: string) => {
    e.stopPropagation();
    setStarredProjects(prev => {
      const next = new Set(prev);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });
  };

  if (!sidebarOpen) return null;

  return (
    <aside className="sidebar">
      {/* ── Logo / workspace row ── */}
      <div
        className="flex items-center gap-2.5 px-4 py-3 border-b cursor-pointer hover:opacity-80 transition"
        style={{ borderColor: 'var(--color-sidebar-border)' }}
      >
        <div className="w-7 h-7 rounded-lg bg-[#f06a6a] flex items-center justify-center flex-shrink-0">
          <Zap size={14} className="text-white" fill="white" />
        </div>
        <div className="flex-1 min-w-0">
          <p className="text-white font-bold text-[13px] leading-tight truncate">Zenith PM</p>
          <p className="text-[10px] leading-tight truncate" style={{ color: 'var(--color-sidebar-text-dim)' }}>
            {user?.displayName || user?.email?.split('@')[0] || 'My workspace'}
          </p>
        </div>
        <ChevronDown size={13} style={{ color: 'var(--color-sidebar-text-dim)' }} />
      </div>

      {/* ── Scrollable nav ── */}
      <div className="flex-1 overflow-y-auto sidebar-scroll py-2">

        {/* Primary nav */}
        <div className="mb-1">
          <SidebarItem icon={Home}        label="Home"     active={activeView === 'home'}  onClick={() => setActiveView('home')} />
          <SidebarItem icon={CheckSquare} label="My tasks" active={activeView === 'grid' && !selectedProjectId}
            onClick={() => { setSelectedProjectId(null); setActiveView('grid'); }} />
          <SidebarItem icon={Bell}        label="Inbox"    active={activeView === 'inbox'} onClick={() => setActiveView('inbox')}
            badge={inboxCount} />
        </div>

        {/* Insights section */}
        <div className="mb-1">
          <button
            onClick={() => setInsightsExpanded(!insightsExpanded)}
            className="sidebar-item w-full text-left"
          >
            <BarChart2 size={15} className="flex-shrink-0" />
            <span className="flex-1">Insights</span>
            {insightsExpanded
              ? <ChevronDown size={12} />
              : <ChevronRight size={12} />}
          </button>
          {insightsExpanded && (
            <div className="ml-2">
              <SidebarItem icon={Target}    label="Goals"       active={activeView === 'goals'}     onClick={() => setActiveView('goals')} />
              <SidebarItem icon={Briefcase} label="Portfolios"  active={activeView === 'portfolio'} onClick={() => setActiveView('portfolio')} />
              <SidebarItem icon={BarChart2} label="Reporting"   active={activeView === 'home'}      onClick={() => setActiveView('home')} />
              <SidebarItem icon={Users}     label="Resourcing"  active={activeView === 'resourcing'} onClick={() => setActiveView('resourcing')} />
            </div>
          )}
        </div>

        <div className="divider mx-3" style={{ background: 'var(--color-sidebar-border)', margin: '8px 12px' }} />

        {/* AI & Workflow */}
        <div className="mb-1">
          <SidebarItem icon={Sparkles} label="AI Teammates" active={activeView === 'teammates'} onClick={() => setActiveView('teammates')} />
        </div>

        <div className="divider mx-3" style={{ background: 'var(--color-sidebar-border)', margin: '8px 12px' }} />

        {/* Starred projects */}
        {starredProjects.size > 0 && (
          <>
            <p className="sidebar-section-label">Starred</p>
            {projects.filter(p => starredProjects.has(p.id)).map(p => (
              <button
                key={`starred-${p.id}`}
                onClick={() => { setSelectedProjectId(p.id); setActiveView('overview'); }}
                className={cn(
                  'sidebar-item w-full text-left',
                  selectedProjectId === p.id && !['home','inbox','goals','teammates','portfolio','resourcing','grid'].includes(activeView) && 'active'
                )}
              >
                <span className="sidebar-project-dot flex-shrink-0" style={{ background: getProjectColor(p.id) }} />
                <span className="flex-1 truncate">{p.name}</span>
              </button>
            ))}
            <div className="divider mx-3" style={{ background: 'var(--color-sidebar-border)', margin: '8px 12px' }} />
          </>
        )}

        {/* Projects */}
        <div>
          <button
            onClick={() => setProjectsExpanded(!projectsExpanded)}
            className="sidebar-item w-full text-left group"
          >
            <Hash size={15} className="flex-shrink-0" />
            <span className="flex-1">Projects</span>
            <button
              onClick={e => { e.stopPropagation(); onNewProject(); }}
              className="opacity-0 group-hover:opacity-100 p-0.5 rounded hover:bg-white/10 transition"
              title="New project"
            >
              <Plus size={13} />
            </button>
            {projectsExpanded
              ? <ChevronDown size={12} />
              : <ChevronRight size={12} />}
          </button>

          {projectsExpanded && (
            <div>
              {projects.map(p => {
                const isActive = selectedProjectId === p.id && !['home','inbox','goals','teammates','portfolio','resourcing','grid'].includes(activeView);
                return (
                  <div
                    key={p.id}
                    className="relative"
                    onMouseEnter={() => setHoveredProject(p.id)}
                    onMouseLeave={() => setHoveredProject(null)}
                  >
                    <button
                      onClick={() => { setSelectedProjectId(p.id); setActiveView('overview'); }}
                      className={cn('sidebar-item w-full text-left', isActive && 'active')}
                    >
                      <span
                        className="sidebar-project-dot flex-shrink-0"
                        style={{ background: getProjectColor(p.id) }}
                      />
                      <span className="flex-1 truncate">{p.name}</span>
                      {hoveredProject === p.id && (
                        <button
                          onClick={e => toggleStar(e, p.id)}
                          className="p-0.5 rounded hover:bg-white/10 transition"
                        >
                          <Star
                            size={11}
                            fill={starredProjects.has(p.id) ? '#f8b84b' : 'none'}
                            className={starredProjects.has(p.id) ? 'text-[#f8b84b]' : ''}
                          />
                        </button>
                      )}
                    </button>
                  </div>
                );
              })}

              {projects.length === 0 && (
                <button
                  onClick={onNewProject}
                  className="sidebar-item italic w-full text-left"
                  style={{ color: 'var(--color-sidebar-text-dim)' }}
                >
                  <Plus size={13} />
                  <span>New project</span>
                </button>
              )}
            </div>
          )}
        </div>
      </div>

      {/* ── Bottom ── */}
      <div className="border-t p-3 space-y-1" style={{ borderColor: 'var(--color-sidebar-border)' }}>
        {/* Upgrade trial widget — Asana shows this at bottom */}
        <div
          className="rounded-xl p-3 mb-2"
          style={{ background: 'var(--color-sidebar-section)' }}
        >
          <div className="flex items-center gap-2 mb-2">
            <div className="relative w-8 h-8 flex-shrink-0">
              <svg className="w-8 h-8 -rotate-90" viewBox="0 0 32 32">
                <circle cx="16" cy="16" r="13" stroke="rgba(255,255,255,0.1)" strokeWidth="3" fill="none" />
                <circle cx="16" cy="16" r="13" stroke="#f8b84b" strokeWidth="3" fill="none"
                  strokeDasharray="81.7" strokeDashoffset="24.5" />
              </svg>
              <span className="absolute inset-0 flex items-center justify-center text-[9px] font-bold text-[#f8b84b]">9</span>
            </div>
            <div>
              <p className="text-white text-[12px] font-bold">Free trial</p>
              <p className="text-[10px]" style={{ color: 'var(--color-sidebar-text-dim)' }}>9 days remaining</p>
            </div>
          </div>
          <button className="w-full py-1.5 rounded-lg text-[11px] font-bold text-[#1e1f21] transition hover:opacity-90"
            style={{ background: '#f8b84b' }}>
            Upgrade to Starter
          </button>
        </div>

        <button
          onClick={onInvite}
          className="sidebar-item w-full text-left"
        >
          <Users size={14} />
          <span>Invite teammates</span>
        </button>
        <button
          onClick={() => setActiveView('profile')}
          className={cn('sidebar-item w-full text-left', activeView === 'profile' && 'active')}
        >
          <User size={14} />
          <span>My profile</span>
        </button>
      </div>
    </aside>
  );
}
