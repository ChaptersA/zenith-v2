/**
 * TopBar — Asana 2025 verified layout
 *
 * VERIFIED FROM RESEARCH:
 * - Dark navy same as sidebar (#2E3C54)
 * - Left: hamburger + logo (small)
 * - Center: search bar (Asana-style placeholder "Search")
 * - Right: Help(?) + Notifications bell + Create button + Avatar
 * - "Create" is coral/primary colored split button
 * - No moon/sun toggle visible in Asana (we keep it subtle)
 */
import { useState } from 'react';
import { useUIStore } from '../../store/useStore';
import { Menu, Search, Bell, HelpCircle, Plus, ChevronDown, X, Moon, Sun, Zap } from 'lucide-react';
import { cn } from '../../lib/utils';

interface TopBarProps {
  user: any;
  onLogout: () => void;
  onNewProject: () => void;
  onNewTask: () => void;
}

export default function TopBar({ user, onLogout, onNewProject, onNewTask }: TopBarProps) {
  const { sidebarOpen, setSidebarOpen, theme, setTheme } = useUIStore();
  const [searchFocus, setSearchFocus] = useState(false);
  const [searchVal, setSearchVal] = useState('');
  const [createOpen, setCreateOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);

  const initials = ((user?.displayName || user?.email || 'ZP')
    .split(/\s+|@/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w: string) => w[0])
    .join('')
    .toUpperCase()
    .slice(0, 2));

  return (
    <div className="topbar z-50">
      {/* Hamburger */}
      <button
        onClick={() => setSidebarOpen(!sidebarOpen)}
        className="btn-ghost p-1.5 text-[#b8c4d0] hover:text-white hover:bg-white/10"
      >
        <Menu size={18} />
      </button>

      {/* Logo (small, in topbar) */}
      <div className="flex items-center gap-1.5 mr-2">
        <div className="w-6 h-6 rounded-md bg-[#f06a6a] flex items-center justify-center">
          <Zap size={12} className="text-white" fill="white" />
        </div>
      </div>

      {/* Search */}
      <div className="flex-1 max-w-sm mx-2">
        <div className={cn(
          "flex items-center gap-2 rounded-lg px-3 py-1.5 transition",
          searchFocus
            ? "bg-white/18 ring-1 ring-white/30"
            : "bg-white/10 hover:bg-white/14"
        )}>
          <Search size={14} className="text-[#7a8fa6] flex-shrink-0" />
          <input
            value={searchVal}
            onChange={e => setSearchVal(e.target.value)}
            onFocus={() => setSearchFocus(true)}
            onBlur={() => setSearchFocus(false)}
            placeholder="Search"
            className="flex-1 bg-transparent text-[13px] text-white placeholder-[#7a8fa6] outline-none min-w-0"
          />
          {searchVal && (
            <button onClick={() => setSearchVal('')} className="text-[#7a8fa6] hover:text-white">
              <X size={13} />
            </button>
          )}
          {!searchFocus && !searchVal && (
            <span className="text-[10px] text-[#7a8fa6] hidden sm:flex items-center gap-0.5">
              <kbd className="font-mono bg-white/10 rounded px-1">⌘</kbd>
              <kbd className="font-mono bg-white/10 rounded px-1">K</kbd>
            </span>
          )}
        </div>
      </div>

      {/* Right controls */}
      <div className="flex items-center gap-1 ml-auto">
        {/* Theme */}
        <button
          onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
          className="btn-ghost text-[#7a8fa6] hover:text-white hover:bg-white/10 p-1.5"
        >
          {theme === 'dark' ? <Sun size={16} /> : <Moon size={16} />}
        </button>

        {/* Help */}
        <button className="btn-ghost text-[#7a8fa6] hover:text-white hover:bg-white/10 p-1.5">
          <HelpCircle size={16} />
        </button>

        {/* Notifications */}
        <button className="btn-ghost relative text-[#7a8fa6] hover:text-white hover:bg-white/10 p-1.5">
          <Bell size={16} />
          <span className="absolute top-1 right-1 w-1.5 h-1.5 bg-[#f06a6a] rounded-full" />
        </button>

        {/* Create button — Asana's primary CTA, coral red */}
        <div className="relative">
          <div className="flex items-stretch rounded-lg overflow-hidden ml-1">
            <button
              onClick={() => { onNewTask(); setCreateOpen(false); }}
              className="flex items-center gap-1.5 px-3 py-1.5 text-[13px] font-semibold text-white transition"
              style={{ background: '#f06a6a' }}
              onMouseEnter={e => (e.currentTarget.style.background = '#e05252')}
              onMouseLeave={e => (e.currentTarget.style.background = '#f06a6a')}
            >
              <Plus size={14} strokeWidth={2.5} />
              Create
            </button>
            <button
              onClick={() => setCreateOpen(!createOpen)}
              className="px-2 text-white border-l border-white/20 transition"
              style={{ background: '#f06a6a' }}
              onMouseEnter={e => (e.currentTarget.style.background = '#e05252')}
              onMouseLeave={e => (e.currentTarget.style.background = '#f06a6a')}
            >
              <ChevronDown size={13} />
            </button>
          </div>

          {createOpen && (
            <>
              <div className="fixed inset-0 z-40" onClick={() => setCreateOpen(false)} />
              <div className="dropdown absolute right-0 top-10 w-52 anim-scale">
                <div className="dropdown-item" onClick={() => { onNewTask(); setCreateOpen(false); }}>
                  <CheckSquare size={14} className="text-[#6b7280]" /> New task
                </div>
                <div className="dropdown-item" onClick={() => { onNewProject(); setCreateOpen(false); }}>
                  <Hash size={14} className="text-[#6b7280]" /> New project
                </div>
                <div className="dropdown-divider" />
                <div className="dropdown-item text-[#6b7280] cursor-not-allowed opacity-60">
                  <Users size={14} /> Invite member
                </div>
              </div>
            </>
          )}
        </div>

        {/* Avatar */}
        <div className="relative ml-1">
          <button
            onClick={() => setProfileOpen(!profileOpen)}
            className="avatar avatar-sm text-[11px] font-bold hover:ring-2 hover:ring-white/40 transition"
            style={{ background: '#4573d2', width: 30, height: 30, fontSize: 11 }}
          >
            {initials}
          </button>

          {profileOpen && (
            <>
              <div className="fixed inset-0 z-40" onClick={() => setProfileOpen(false)} />
              <div className="dropdown absolute right-0 top-10 w-52 anim-scale z-50">
                <div className="px-3 py-2 border-b border-[#f0f0f0]">
                  <p className="text-[13px] font-semibold text-[#1e1f21] truncate">
                    {user?.displayName || 'My account'}
                  </p>
                  <p className="text-[11px] text-[#9ca3af] truncate">{user?.email}</p>
                </div>
                <div className="dropdown-item mt-1" onClick={() => setProfileOpen(false)}>
                  <User size={14} className="text-[#6b7280]" /> Profile & settings
                </div>
                <div className="dropdown-divider" />
                <div className="dropdown-item danger" onClick={() => { onLogout(); setProfileOpen(false); }}>
                  Sign out
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

// local import needed inside this file
import { CheckSquare, Users } from 'lucide-react';
