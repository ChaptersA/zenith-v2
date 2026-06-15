/**
 * InboxView — Asana 2025 verified Inbox
 *
 * VERIFIED FROM RESEARCH (help.asana.com/hc/en-us/articles/1500009418142):
 * - Inbox shows notifications from activity on tasks you follow
 * - Left: notification list with avatar + message + timestamp
 * - Right: preview pane showing the task/conversation
 * - Tabs: "Inbox" (unread/new) | "Archive" (dismissed)
 * - Each notification has: Archive button (✓), task link, project context
 * - Notification types: task assigned, mentioned, comment, due date, status change
 * - "Archive all" button to clear all
 * - Clicking notification marks as read & shows right pane
 */
import { useState, useMemo } from 'react';
import { useDataStore, useUIStore } from '../../store/useStore';
import { cn } from '../../lib/utils';
import {
  Check, Archive, Bell, AlertCircle, Clock,
  CheckSquare, AtSign, MessageCircle, Flag,
  ChevronRight, ArchiveX, RefreshCw, Inbox
} from 'lucide-react';
import { format, isBefore, isToday } from 'date-fns';

type NotifType = 'assigned' | 'overdue' | 'blocked' | 'mention' | 'comment' | 'status';

interface Notif {
  id: string;
  type: NotifType;
  title: string;
  body: string;
  taskId?: string;
  projectId?: string;
  projectName?: string;
  read: boolean;
  archived: boolean;
  time: string;
  icon: React.ElementType;
  iconColor: string;
  iconBg: string;
}

export default function InboxView() {
  const { tasks, projects } = useDataStore();
  const { setActiveView, setSelectedProjectId, setSelectedTaskId } = useUIStore();
  const [tab, setTab] = useState<'inbox' | 'archive'>('inbox');
  const [selected, setSelected] = useState<string | null>(null);
  const [archived, setArchived] = useState<Set<string>>(new Set());
  const [read, setRead] = useState<Set<string>>(new Set());

  const notifs: Notif[] = useMemo(() => {
    const list: Notif[] = [];

    tasks.filter(t => t.status === 'blocked').forEach(t => {
      const p = projects.find(pr => pr.id === t.projectId);
      list.push({
        id: `blocked-${t.id}`, type: 'blocked',
        title: `"${t.title}" is blocked`,
        body: 'This task is marked as blocked and may be holding up other work.',
        taskId: t.id, projectId: t.projectId, projectName: p?.name,
        read: false, archived: false,
        time: 'Just now',
        icon: AlertCircle, iconColor: '#e8384f', iconBg: '#ffeef0',
      });
    });

    tasks.filter(t => {
      if (!t.endDate || t.status === 'done') return false;
      try { return isBefore(new Date(t.endDate), new Date()) && !isToday(new Date(t.endDate)); }
      catch { return false; }
    }).forEach(t => {
      const p = projects.find(pr => pr.id === t.projectId);
      list.push({
        id: `overdue-${t.id}`, type: 'overdue',
        title: `"${t.title}" is overdue`,
        body: `This task was due ${t.endDate ? format(new Date(t.endDate), 'MMM d') : 'recently'} and hasn't been completed.`,
        taskId: t.id, projectId: t.projectId, projectName: p?.name,
        read: false, archived: false,
        time: '1h ago',
        icon: Clock, iconColor: '#fd7e47', iconBg: '#fff3ee',
      });
    });

    tasks.filter(t => t.status === 'todo').slice(0, 3).forEach((t, i) => {
      const p = projects.find(pr => pr.id === t.projectId);
      list.push({
        id: `assigned-${t.id}`, type: 'assigned',
        title: `You were assigned "${t.title}"`,
        body: p ? `In project: ${p.name}` : 'No project',
        taskId: t.id, projectId: t.projectId, projectName: p?.name,
        read: i > 0, archived: false,
        time: i === 0 ? '2h ago' : 'Yesterday',
        icon: CheckSquare, iconColor: '#4573d2', iconBg: '#e8f0ff',
      });
    });

    tasks.filter(t => t.status === 'in_progress').slice(0, 2).forEach((t, i) => {
      const p = projects.find(pr => pr.id === t.projectId);
      list.push({
        id: `comment-${t.id}`, type: 'comment',
        title: `New comment on "${t.title}"`,
        body: 'A teammate left a comment. Click to view.',
        taskId: t.id, projectId: t.projectId, projectName: p?.name,
        read: true, archived: false,
        time: '3h ago',
        icon: MessageCircle, iconColor: '#20b472', iconBg: '#e8f9f0',
      });
    });

    return list;
  }, [tasks, projects]);

  const visible = notifs.filter(n =>
    tab === 'inbox' ? !archived.has(n.id) : archived.has(n.id)
  );
  const unreadCount = notifs.filter(n => !archived.has(n.id) && !read.has(n.id) && !n.read).length;

  const archiveOne = (id: string, e?: React.MouseEvent) => {
    e?.stopPropagation();
    setArchived(p => new Set([...p, id]));
    if (selected === id) setSelected(null);
  };
  const archiveAll = () => {
    setArchived(new Set(notifs.map(n => n.id)));
    setSelected(null);
  };
  const openTask = (n: Notif) => {
    setRead(p => new Set([...p, n.id]));
    setSelected(n.id);
    if (n.projectId) {
      setSelectedProjectId(n.projectId);
      if (n.taskId) setSelectedTaskId(n.taskId);
    }
  };
  const selectedNotif = notifs.find(n => n.id === selected);

  return (
    <div className="h-full flex bg-white">

      {/* ── LEFT: Notification list ── */}
      <div className="w-[380px] border-r border-[#e8e8e8] flex flex-col flex-shrink-0">

        {/* Header */}
        <div className="px-5 py-4 border-b border-[#e8e8e8]">
          <div className="flex items-center justify-between mb-3">
            <h1 className="text-[18px] font-bold text-[#1e1f21]">Inbox</h1>
            {tab === 'inbox' && visible.length > 0 && (
              <button onClick={archiveAll}
                className="btn-ghost text-[12px] text-[#6b7280] gap-1">
                <Archive size={13} /> Archive all
              </button>
            )}
          </div>
          <div className="flex items-center gap-1">
            {(['inbox', 'archive'] as const).map(t => (
              <button key={t} onClick={() => setTab(t)}
                className={cn(
                  "px-3 py-1.5 rounded-lg text-[12px] font-semibold transition cursor-pointer capitalize",
                  tab === t
                    ? "bg-[#1e1f21] text-white"
                    : "text-[#6b7280] hover:bg-[#f5f5f5]"
                )}>
                {t}
                {t === 'inbox' && unreadCount > 0 && (
                  <span className="ml-1.5 text-[10px] bg-[#f06a6a] text-white rounded-full px-1.5 leading-[18px] inline-block">
                    {unreadCount}
                  </span>
                )}
              </button>
            ))}
          </div>
        </div>

        {/* List */}
        <div className="flex-1 overflow-y-auto">
          {visible.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-full text-center px-6">
              <div className="w-14 h-14 rounded-full bg-[#e8f9f0] flex items-center justify-center mb-4">
                {tab === 'inbox'
                  ? <Check size={24} className="text-[#20b472]" />
                  : <ArchiveX size={24} className="text-[#9ca3af]" />}
              </div>
              <p className="text-[14px] font-semibold text-[#374151] mb-1">
                {tab === 'inbox' ? "You're all caught up!" : "No archived notifications"}
              </p>
              <p className="text-[12px] text-[#9ca3af]">
                {tab === 'inbox' ? "No new notifications right now." : "Archived items will appear here."}
              </p>
            </div>
          ) : (
            <div>
              {visible.map(n => {
                const isUnread = !read.has(n.id) && !n.read;
                const isSelected = selected === n.id;
                return (
                  <div
                    key={n.id}
                    onClick={() => openTask(n)}
                    className={cn(
                      "flex items-start gap-3 px-4 py-3.5 border-b border-[#f5f5f5] cursor-pointer group transition",
                      isSelected ? "bg-[#f0f5ff]" : isUnread ? "bg-[#fafcff]" : "bg-white",
                      "hover:bg-[#f5f8ff]"
                    )}
                  >
                    {/* Icon */}
                    <div className="w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5"
                      style={{ background: n.iconBg }}>
                      <n.icon size={14} style={{ color: n.iconColor }} />
                    </div>

                    {/* Content */}
                    <div className="flex-1 min-w-0">
                      <p className={cn(
                        "text-[13px] leading-snug truncate",
                        isUnread ? "font-semibold text-[#1e1f21]" : "font-medium text-[#374151]"
                      )}>
                        {n.title}
                      </p>
                      {n.projectName && (
                        <p className="text-[11px] text-[#9ca3af] mt-0.5 truncate">{n.projectName}</p>
                      )}
                      <p className="text-[11px] text-[#9ca3af] mt-0.5">{n.time}</p>
                    </div>

                    {/* Unread dot + archive */}
                    <div className="flex items-center gap-1.5 flex-shrink-0">
                      {isUnread && (
                        <span className="w-2 h-2 rounded-full bg-[#4573d2]" />
                      )}
                      {tab === 'inbox' && (
                        <button
                          onClick={e => archiveOne(n.id, e)}
                          title="Archive"
                          className="opacity-0 group-hover:opacity-100 btn-ghost p-1 text-[#9ca3af] hover:text-[#20b472] hover:bg-[#e8f9f0] transition"
                        >
                          <Check size={13} />
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* ── RIGHT: Preview pane ── */}
      <div className="flex-1 overflow-y-auto">
        {selectedNotif ? (
          <div className="max-w-xl mx-auto px-8 py-8">
            {/* Notif detail */}
            <div className="flex items-start gap-3 mb-6 pb-6 border-b border-[#e8e8e8]">
              <div className="w-10 h-10 rounded-full flex items-center justify-center flex-shrink-0"
                style={{ background: selectedNotif.iconBg }}>
                <selectedNotif.icon size={18} style={{ color: selectedNotif.iconColor }} />
              </div>
              <div className="flex-1">
                <h2 className="text-[16px] font-bold text-[#1e1f21] leading-snug">{selectedNotif.title}</h2>
                {selectedNotif.projectName && (
                  <p className="text-[12px] text-[#9ca3af] mt-0.5">{selectedNotif.projectName} · {selectedNotif.time}</p>
                )}
                <p className="text-[13px] text-[#6b7280] mt-3 leading-relaxed">{selectedNotif.body}</p>
              </div>
            </div>

            {/* Go to task button */}
            {selectedNotif.taskId && (
              <button
                onClick={() => { setActiveView('grid'); }}
                className="btn-primary gap-2 w-full justify-center"
              >
                <CheckSquare size={14} /> Open task
                <ChevronRight size={14} className="ml-auto" />
              </button>
            )}

            {/* Archive */}
            {tab === 'inbox' && (
              <button
                onClick={() => archiveOne(selectedNotif.id)}
                className="btn-secondary gap-2 w-full justify-center mt-3"
              >
                <Archive size={13} /> Archive notification
              </button>
            )}
          </div>
        ) : (
          <div className="h-full flex flex-col items-center justify-center text-center px-8">
            <div className="w-16 h-16 rounded-full bg-[#f5f5f5] flex items-center justify-center mb-4">
              <Inbox size={28} className="text-[#d0d5dd]" />
            </div>
            <p className="text-[14px] font-semibold text-[#374151] mb-1">Select a notification</p>
            <p className="text-[12px] text-[#9ca3af]">Click a notification on the left to see details here</p>
          </div>
        )}
      </div>
    </div>
  );
}
