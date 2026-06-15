import { useMemo, useCallback, useState, useRef, useEffect } from 'react';
import { Task, Project } from '../types';
import {
  startOfToday,
  addDays,
  format,
  eachDayOfInterval,
  getISOWeek,
  getYear,
  startOfMonth,
  endOfMonth,
  getQuarter,
  startOfISOWeek,
} from 'date-fns';
import { useUIStore } from '../store/useStore';
import { cn, safeDate as globalSafeDate } from '../lib/utils';
import { 
  Calendar, 
  Award, 
  Users, 
  CheckSquare, 
  Layers, 
  Compass, 
  ShieldAlert, 
  Sparkles, 
  TrendingUp, 
  Plus, 
  Search, 
  Download, 
  SlidersHorizontal,
  ChevronDown,
  ChevronRight,
  Info,
  Clock,
  User,
  ExternalLink,
  Percent,
  Edit2,
  X,
  Check
} from 'lucide-react';
import { recalcDependencies } from '../lib/cpmEngine';

// ── constants ──────────────────────────────────────────────────────────────────
const ROW_HEIGHT = 44; 
const BAR_HEIGHT = 22; 
const HEADER_HEIGHT = 56;
const LEFT_PANE_WIDTH = 662;
const DAY_PX = 20;

const STATUS_COLORS: Record<string, string> = {
  todo:        '#3b82f6', // Asana blue
  in_progress: '#f59e0b', // Amber
  review:      '#a855f7', // Purple
  done:        '#10b981', // Emerald green
  blocked:     '#ef4444', // Red
  on_hold:     '#6b7280', // Slate gray
  cancelled:   '#d1d5db', // Light gray
};

const STATUS_LABELS: Record<string, string> = {
  todo:        'To Do',
  in_progress: 'In Progress',
  review:      'In Review',
  done:        'Completed',
  blocked:     'Blocked',
  on_hold:     'On Hold',
  cancelled:   'Cancelled',
};

const LEFT_COLS = [
  { label: 'S. No',       width: 52  },
  { label: 'Task Title',  width: 220 },
  { label: 'Assigned To', width: 80  },
  { label: 'Start Date',  width: 82  },
  { label: 'Due Date',    width: 82  },
  { label: 'Duration',    width: 56  },
  { label: 'Task Status', width: 90  },
];

// ── helpers ────────────────────────────────────────────────────────────────────
function weekdaysInInterval(start: Date, end: Date): Date[] {
  if (start > end) return [];
  try {
    return eachDayOfInterval({ start, end }).filter(d => d.getDay() !== 0 && d.getDay() !== 6);
  } catch { return []; }
}

function isWeekend(d: Date) { return d.getDay() === 0 || d.getDay() === 6; }

function addWorkingDays(start: Date, days: number): Date {
  if (days <= 0 || isNaN(days)) return start;
  const safeDays = Math.min(Math.max(0, days), 3650); 
  let count = 0;
  let current = new Date(start);
  let iterations = 0;
  while (count < safeDays && iterations < 10000) {
    iterations++;
    current = addDays(current, 1);
    const day = current.getDay();
    if (day !== 0 && day !== 6) count++;
  }
  return current;
}

// Generates avatar styling initials
function getInitials(name?: string): string {
  if (!name) return 'U';
  return name.split(' ').map(n => n[0]).join('').slice(0, 2).toUpperCase();
}

// Unique hash color generator for avatars
function getAvatarBg(name?: string): string {
  if (!name) return 'bg-zinc-400';
  const colors = [
    'bg-rose-500 text-white',
    'bg-orange-500 text-white',
    'bg-amber-500 text-zinc-900',
    'bg-emerald-500 text-white',
    'bg-teal-500 text-white',
    'bg-sky-500 text-white',
    'bg-indigo-500 text-white',
    'bg-fuchsia-500 text-white',
  ];
  let sum = 0;
  for (let i = 0; i < name.length; i++) {
    sum += name.charCodeAt(i);
  }
  return colors[sum % colors.length];
}

interface GanttChartProps {
  project: Project;
  tasks: Task[];
  taskCalcs?: Record<string, any>;
  selectedTaskId?: string | null;
  onSelectTask?: (taskId: string) => void;
  onUpdateTask?: (taskId: string, updates: Partial<Task>) => void;
  users?: { id: string; name: string }[];
}

export default function GanttChart({
  project,
  tasks,
  taskCalcs,
  selectedTaskId,
  onSelectTask,
  onUpdateTask,
  users,
}: GanttChartProps) {
  const { 
    theme, 
    setSelectedTaskId, 
    showCriticalPath, 
    showArrows, 
    showFloat, 
    showBaseline, 
    viewMode, 
    setViewMode, 
    setShowCriticalPath, 
    setShowArrows, 
    setShowFloat, 
    setShowBaseline 
  } = useUIStore();

  const [hoveredTaskId, setHoveredTaskId] = useState<string | null>(null);
  const [tooltipPos, setTooltipPos] = useState<{ x: number; y: number } | null>(null);
  
  const [dragState, setDragState] = useState<{
    taskId: string;
    type: 'move' | 'resize';
    startX: number;
    originalStart: Date;
    originalEnd: Date;
  } | null>(null);
  
  const [ghostBar, setGhostBar] = useState<{
    taskId: string;
    left: number;
    width: number;
  } | null>(null);

  const [editingTaskId, setEditingTaskId] = useState<string | null>(null);
  const [editValues, setEditValues] = useState<{
    title: string;
    startDate: string;
    endDate: string;
    status: string;
    assigneeId: string;
  }>({ title: '', startDate: '', endDate: '', status: '', assigneeId: '' });

  const [progressPopover, setProgressPopover] = useState<{
    taskId: string;
    value: number;
    anchorX: number;
    anchorY: number;
  } | null>(null);

  const [isExporting, setIsExporting] = useState(false);
  const [shiftToast, setShiftToast] = useState<string | null>(null);
  const [collapsedGroups, setCollapsedGroups] = useState<Record<string, boolean>>({});
  
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const taskRowRefs = useRef<Record<string, HTMLDivElement>>({});

  const today = useMemo(() => startOfToday(), []);
  const safeDate = useCallback((v: any): Date => {
    const d = globalSafeDate(v);
    return !d || isNaN(d.getTime()) ? today : d;
  }, [today]);

  const zoom = useMemo(() => {
    switch (viewMode) {
      case 'Month': return 'month';
      case 'Week':  return 'week';
      case 'Day':   return 'day';
      default: return 'week';
    }
  }, [viewMode]);

  const projectStart = useMemo(() => safeDate(project.startDate), [project.startDate, safeDate]);

  const sortedTasks = useMemo(() =>
    [...tasks].sort((a, b) => {
        if (a.id === b.id) return 0;
        const sA = String(a.sequenceNo || '999');
        const sB = String(b.sequenceNo || '999');
        return sA.localeCompare(sB, undefined, { numeric: true });
    }), [tasks]);

  const resourceGroups = useMemo(() => {
    const groups = new Map<string, { assigneeId: string; name: string; tasks: Task[] }>();
    sortedTasks.forEach(t => {
      const id = t.assigneeId ?? '__unassigned__';
      const name = users?.find(u => u.id === id)?.name
        ?? (id === '__unassigned__' ? 'Unassigned' : (id.length > 12 ? id.slice(0, 8) + '…' : id));
      if (!groups.has(id)) groups.set(id, { assigneeId: id, name, tasks: [] });
      groups.get(id)!.tasks.push(t);
    });
    return Array.from(groups.values());
  }, [sortedTasks, users]);

  // Collapsed groups control for resource grouping list
  const toggleGroup = (assigneeId: string) => {
    setCollapsedGroups(prev => ({ ...prev, [assigneeId]: !prev[assigneeId] }));
  };

  const getAllocationForDay = useCallback((assigneeId: string, dayDate: Date): number => {
    const group = resourceGroups.find(g => g.assigneeId === assigneeId);
    if (!group) return 0;
    return group.tasks.filter(t => {
      const calc = taskCalcs?.[t.id];
      const start = calc ? addWorkingDays(projectStart, calc.es) : safeDate(t.startDate);
      const end = calc ? addWorkingDays(projectStart, calc.ef) : safeDate(t.endDate);
      return dayDate >= start && dayDate <= end;
    }).length;
  }, [resourceGroups, taskCalcs, projectStart, safeDate]);

  const { allDays } = useMemo(() => {
    let minD = today, maxD = today;
    if (tasks.length) {
      const dates: number[] = [];
      tasks.forEach(t => {
        const calc = taskCalcs?.[t.id];
        if (calc) {
          dates.push(addWorkingDays(projectStart, calc.es).getTime());
          dates.push(addWorkingDays(projectStart, calc.ef).getTime());
        } else {
          dates.push(safeDate(t.startDate).getTime());
          dates.push(safeDate(t.endDate).getTime());
        }
      });
      minD = new Date(Math.min(...dates));
      maxD = new Date(Math.max(...dates));
    }
    if (maxD < minD) maxD = minD;
    const rs = addDays(minD, -15);
    const re = addDays(maxD, 45);
    return { allDays: eachDayOfInterval({ start: rs, end: re }) };
  }, [tasks, safeDate, today, taskCalcs, projectStart]);

  const weekdayCols = useMemo(() => allDays.filter(d => !isWeekend(d)), [allDays]);

  const weekCols = useMemo((): any[] => {
    const list: any[] = [];
    let lastKey = '';
    let currentLeft = 0;
    allDays.forEach(d => {
      const wNum = getISOWeek(d);
      const wYear = getYear(d);
      const key = `${wYear}-W${wNum}`;
      if (key !== lastKey) {
        list.push({ weekNum: wNum, year: wYear, month: d.getMonth(), left: currentLeft, width: 5 * DAY_PX, mondayDate: startOfISOWeek(d) });
        currentLeft += 5 * DAY_PX;
        lastKey = key;
      }
    });
    return list;
  }, [allDays]);

  const monthCols = useMemo((): any[] => {
    const list: any[] = [];
    let lastKey = '';
    let currentLeft = 0;
    allDays.forEach(d => {
      const m = d.getMonth();
      const y = d.getFullYear();
      const key = `${y}-${m}`;
      if (key !== lastKey) {
        const start = startOfMonth(d);
        const end = endOfMonth(d);
        const wDays = weekdaysInInterval(start, end).length;
        list.push({ month: m, year: y, quarter: getQuarter(d), left: currentLeft, width: Math.max(wDays, 1) * DAY_PX, startDate: start, endDate: end });
        currentLeft += Math.max(wDays, 1) * DAY_PX;
        lastKey = key;
      }
    });
    return list;
  }, [allDays]);

  const { timelineWidth, colOffsets, colWidths } = useMemo(() => {
    if (zoom === 'month') {
      const widths = monthCols.map(m => m.width);
      const offsets = monthCols.map(m => m.left);
      return { timelineWidth: monthCols.length ? monthCols[monthCols.length - 1].left + monthCols[monthCols.length - 1].width : 0, colOffsets: offsets, colWidths: widths };
    }
    if (zoom === 'week') {
      const widths = weekCols.map(w => w.width);
      const offsets = weekCols.map(w => w.left);
      return { timelineWidth: weekCols.length ? weekCols[weekCols.length - 1].left + weekCols[weekCols.length - 1].width : 0, colOffsets: offsets, colWidths: widths };
    }
    const widths = weekdayCols.map(() => DAY_PX);
    const offsets = weekdayCols.map((_, i) => i * DAY_PX);
    return { timelineWidth: weekdayCols.length * DAY_PX, colOffsets: offsets, colWidths: widths };
  }, [zoom, monthCols, weekCols, weekdayCols]);

  const getColIdx = useCallback((date: Date): number => {
    if (zoom === 'month') {
      return monthCols.findIndex(m => m.month === date.getMonth() && m.year === date.getFullYear());
    }
    if (zoom === 'week') {
      return weekCols.findIndex(w => getISOWeek(date) === w.weekNum && getYear(date) === w.year);
    }
    let d = new Date(date);
    let jump = 0;
    while (isWeekend(d) && jump < 7) { 
      d = addDays(d, 1);
      jump++;
    }
    return weekdayCols.findIndex(c =>
      c.getFullYear() === d.getFullYear() &&
      c.getMonth() === d.getMonth() &&
      c.getDate() === d.getDate()
    );
  }, [zoom, monthCols, weekCols, weekdayCols]);

  const getPosXGlobal = useCallback((date: Date, isEnd: boolean): number => {
    if (zoom === 'month') {
      const idx = monthCols.findIndex(m => date.getMonth() === m.month && date.getFullYear() === m.year);
      return idx >= 0 ? (isEnd ? monthCols[idx].left + monthCols[idx].width : monthCols[idx].left) : 0;
    }
    if (zoom === 'week') {
      const idx = weekCols.findIndex(w => getISOWeek(date) === w.weekNum && getYear(date) === w.year);
      return idx >= 0 ? (isEnd ? weekCols[idx].left + weekCols[idx].width : weekCols[idx].left) : 0;
    }
    const idx = getColIdx(date);
    return idx >= 0 ? (isEnd ? colOffsets[idx] + colWidths[idx] : colOffsets[idx]) : 0;
  }, [zoom, monthCols, weekCols, getColIdx, colOffsets, colWidths]);

  const todayIdx = useMemo(() => getColIdx(today), [today, getColIdx]);

  useEffect(() => {
    if (selectedTaskId && taskRowRefs.current[selectedTaskId]) {
        taskRowRefs.current[selectedTaskId].scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
  }, [selectedTaskId]);

  useEffect(() => {
    if (!dragState) return;
  
    const handleMouseMove = (e: MouseEvent) => {
      const deltaPx = e.clientX - dragState.startX;
      let deltaDays: number;
  
      if (zoom === 'month') {
        deltaDays = Math.round(deltaPx / (DAY_PX * 5));
      } else if (zoom === 'week') {
        deltaDays = Math.round(deltaPx / DAY_PX);
      } else {
        deltaDays = Math.round(deltaPx / DAY_PX);
      }
  
      const newStart = dragState.type === 'move'
        ? addWorkingDays(dragState.originalStart, deltaDays)
        : dragState.originalStart;
      const newEnd = dragState.type === 'move'
        ? addWorkingDays(dragState.originalEnd, deltaDays)
        : addWorkingDays(dragState.originalEnd, deltaDays);
  
      const newLeft = getPosXGlobal(newStart, false);
      const newRight = getPosXGlobal(newEnd, true);
      setGhostBar({ taskId: dragState.taskId, left: newLeft, width: Math.max(newRight - newLeft, 8) });
    };
  
    const handleMouseUp = (e: MouseEvent) => {
      if (!dragState || !ghostBar) { setDragState(null); setGhostBar(null); return; }
      const deltaPx = e.clientX - dragState.startX;
      let deltaDays: number;
      if (zoom === 'month') {
        deltaDays = Math.round(deltaPx / (DAY_PX * 5));
      } else if (zoom === 'week') {
        deltaDays = Math.round(deltaPx / DAY_PX);
      } else {
        deltaDays = Math.round(deltaPx / DAY_PX);
      }
  
      const newStart = dragState.type === 'move'
        ? addWorkingDays(dragState.originalStart, deltaDays)
        : dragState.originalStart;
      const newEnd = addWorkingDays(dragState.originalEnd, deltaDays);
  
      if (Math.abs(deltaDays) > 0) {
        onUpdateTask?.(dragState.taskId, {
          startDate: newStart,
          endDate: newEnd,
        });
  
        const shiftedNames = recalcDependencies(dragState.taskId, newEnd, tasks, (id, updates) => {
            onUpdateTask?.(id, updates);
        });
        if (shiftedNames.length > 0) {
            setShiftToast(`${shiftedNames.length} task${shiftedNames.length > 1 ? 's' : ''} rescheduled: ${shiftedNames.slice(0, 3).join(', ')}${shiftedNames.length > 3 ? '…' : ''}`);
            setTimeout(() => setShiftToast(null), 4000);
        }
      }
  
      setDragState(null);
      setGhostBar(null);
    };
  
    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('mouseup', handleMouseUp);
    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleMouseUp);
    };
  }, [dragState, ghostBar, zoom, getPosXGlobal, tasks, safeDate, onUpdateTask, shiftToast]);

  useEffect(() => {
    if (!editingTaskId) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') cancelEdit();
      if (e.key === 'Enter') commitEdit();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [editingTaskId, editValues]);

  useEffect(() => {
    if (!progressPopover) return;
    const handleClickOutside = (e: MouseEvent) => {
      const target = e.target as HTMLElement;
      if (!target.closest('[data-progress-popover]')) {
        setProgressPopover(null);
      }
    };
    window.addEventListener('mousedown', handleClickOutside);
    return () => window.removeEventListener('mousedown', handleClickOutside);
  }, [progressPopover]);

  const startEditing = (t: Task) => {
    const calc = taskCalcs?.[t.id];
    const start = calc ? addWorkingDays(projectStart, calc.es) : safeDate(t.startDate);
    const end = calc ? addWorkingDays(projectStart, calc.ef) : safeDate(t.endDate);
    setEditingTaskId(t.id);
    setEditValues({
      title: t.title,
      startDate: format(start, 'yyyy-MM-dd'),
      endDate: format(end, 'yyyy-MM-dd'),
      status: t.status,
      assigneeId: t.assigneeId ?? '',
    });
  };

  const commitEdit = () => {
    if (!editingTaskId) return;
    onUpdateTask?.(editingTaskId, {
      title: editValues.title,
      startDate: new Date(editValues.startDate),
      endDate: new Date(editValues.endDate),
      status: editValues.status as Task['status'],
      assigneeId: editValues.assigneeId,
    });
    setEditingTaskId(null);
  };

  const cancelEdit = () => setEditingTaskId(null);

  const exportPDF = async () => {
    if (isExporting) return;
    setIsExporting(true);
    try {
      const { default: html2canvas } = await import('html2canvas');
      const { default: jsPDF } = await import('jspdf');
      const container = document.getElementById('gantt-export-container');
      if (!container) return;
      const canvas = await html2canvas(container, {
        scale: 2,
        useCORS: true,
        backgroundColor: isDark ? '#09090b' : '#ffffff',
        logging: false,
      });
      const imgData = canvas.toDataURL('image/png');
      const pdf = new jsPDF({ orientation: 'landscape', unit: 'px', format: 'a3' });
      const pdfW = pdf.internal.pageSize.getWidth();
      const pdfH = pdf.internal.pageSize.getHeight();
      const ratio = pdfW / canvas.width;
      const imgH = canvas.height * ratio;
      let yOffset = 0;
      let pageNum = 1;
      while (yOffset < imgH) {
        if (pageNum > 1) pdf.addPage();
        pdf.addImage(imgData, 'PNG', 0, -yOffset, pdfW, imgH);
        pdf.setFontSize(8);
        pdf.setTextColor(150);
        pdf.text(`${project.name} — Gantt Chart   |   Page ${pageNum}   |   Exported ${format(today, 'dd MMM yyyy')}`, 12, pdfH - 8);
        yOffset += pdfH;
        pageNum++;
      }
      pdf.save(`${project.name.replace(/\s+/g, '-')}-gantt-${format(today, 'yyyy-MM-dd')}.pdf`);
    } catch (err) {
      console.error('PDF export failed:', err);
    } finally {
      setIsExporting(false);
    }
  };

  const scrollToToday = () => {
    if (colOffsets[todayIdx] !== undefined && scrollContainerRef.current) {
        const containerWidth = scrollContainerRef.current.clientWidth;
        scrollContainerRef.current.scrollTo(colOffsets[todayIdx] - containerWidth / 2 + (colWidths[todayIdx] / 2), 0);
    }
  };

  const { monthBandsForWeekView, quarterBands, dayRow2, dayMonthBands } = useMemo(() => {
    const mbw: any[] = [];
    let curMonthKey = '', curPx = 0;
    weekCols.forEach((w, i) => {
      const lbl = format(w.mondayDate, 'MMMM yyyy');
      if (lbl !== curMonthKey) {
        if (curPx > 0) mbw.push({ label: curMonthKey, px: curPx, key: `mbw-${i}` });
        curMonthKey = lbl; curPx = w.width;
      } else curPx += w.width;
    });
    if (curPx > 0) mbw.push({ label: curMonthKey, px: curPx, key: 'mbw-last' });

    const qb: any[] = [];
    let curQKey = '', curQPx = 0;
    monthCols.forEach((m, i) => {
      const lbl = `Q${m.quarter} ${m.year}`;
      if (lbl !== curQKey) {
        if (curQPx > 0) qb.push({ label: curQKey, px: curQPx, key: `qb-${i}` });
        curQKey = lbl; curQPx = m.width;
      } else curQPx += m.width;
    });
    if (curQPx > 0) qb.push({ label: curQKey, px: curQPx, key: 'qb-last' });

    const dmb: any[] = [];
    let curDmbKey = '', curDmbPx = 0;
    weekdayCols.forEach((d, i) => {
      const lbl = format(d, 'MMMM yyyy');
      if (lbl !== curDmbKey) {
        if (curDmbPx > 0) dmb.push({ label: curDmbKey, px: curDmbPx, key: `dmb-${i}` });
        curDmbKey = lbl; curDmbPx = DAY_PX;
      } else curDmbPx += DAY_PX;
    });
    if (curDmbPx > 0) dmb.push({ label: curDmbKey, px: curDmbPx, key: 'dmb-last' });

    const dr2 = weekdayCols.map((d, i) => ({ 
      label: String(d.getDate()), 
      px: DAY_PX, 
      key: `dr2-${i}`, 
      d 
    }));

    return { monthBandsForWeekView: mbw, quarterBands: qb, dayRow2: dr2, dayMonthBands: dmb };
  }, [weekCols, monthCols, weekdayCols]);

  const parentIds = useMemo(() => {
    const ids = new Set<string>();
    tasks.forEach(t => { if (t.parentId) ids.add(t.parentId); });
    return ids;
  }, [tasks]);

  const isParent = (t: Task) => parentIds.has(t.id);
  const isDark = theme === 'dark';
  
  const overallProgress = useMemo(() => {
    if (!tasks.length) return 0;
    return Math.round(tasks.reduce((s, t) => s + (t.progress || 0), 0) / tasks.length);
  }, [tasks]);

  const handleTaskClick = (taskId: string) => {
    onSelectTask?.(taskId);
    setSelectedTaskId(taskId);
  };

  // Pre-calculate mapped list of visible layout rows
  // Implements the same mapping for left-table spreadsheet and right-table timeline bars.
  const visibleRows = useMemo(() => {
    if (viewMode === 'Resource' && resourceGroups) {
      const list: { 
        type: 'header' | 'task' | 'workload'; 
        id: string; 
        task?: Task; 
        groupName?: string; 
        assigneeId?: string; 
      }[] = [];
      
      resourceGroups.forEach(g => {
        const isCollapsed = collapsedGroups[g.assigneeId] || false;
        list.push({ type: 'header', id: `head-${g.assigneeId}`, groupName: g.name, assigneeId: g.assigneeId });
        
        if (!isCollapsed) {
          g.tasks.forEach(t => {
            list.push({ type: 'task', id: t.id, task: t });
          });
          list.push({ type: 'workload', id: `work-${g.assigneeId}`, groupName: g.name, assigneeId: g.assigneeId });
        }
      });
      return list;
    }
    
    // Default hierarchical / sequence view
    return sortedTasks.map(t => ({ type: 'task' as const, id: t.id, task: t }));
  }, [viewMode, sortedTasks, resourceGroups, collapsedGroups]);

  return (
    <div className="h-full w-full flex flex-col overflow-hidden bg-zinc-50 dark:bg-zinc-950 text-zinc-900 dark:text-zinc-100 text-[11px] font-sans antialiased">
        
        {/* --- High Fidelity Modern PM Header (Asana/Monday design style) --- */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 px-6 py-4 bg-white dark:bg-zinc-900 border-b border-zinc-200 dark:border-zinc-800">
            <div className="flex items-center gap-3">
              <div className="p-2.5 bg-blue-600/10 dark:bg-blue-600/20 text-blue-600 dark:text-blue-400 rounded-xl shadow-inner">
                <SlidersHorizontal size={20} className="stroke-[2.5]" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h1 className="text-sm font-bold tracking-tight text-zinc-800 dark:text-zinc-50 uppercase">Gantt Workspace</h1>
                  <span className="px-1.5 py-0.5 text-[9px] font-extrabold uppercase bg-emerald-100 dark:bg-emerald-950/40 text-emerald-600 dark:text-emerald-400 rounded-md">Live Sync</span>
                </div>
                <p className="text-[11px] text-zinc-500 dark:text-zinc-400 mt-0.5">Interactive CPM critical path planning, resource scheduling and allocations</p>
              </div>
            </div>

            {/* Quick Stats overview panel */}
            <div className="flex items-center gap-6 text-[10px] bg-zinc-50 dark:bg-zinc-950 px-4 py-2 rounded-xl border border-zinc-150 dark:border-zinc-800">
              <div className="flex flex-col">
                <span className="text-zinc-400 font-medium">Tasks count</span>
                <span className="text-xs font-bold text-zinc-700 dark:text-zinc-200 mt-0.5">{tasks.length} active</span>
              </div>
              <div className="h-6 w-[1px] bg-zinc-200 dark:bg-zinc-800" />
              <div className="flex flex-col">
                <span className="text-zinc-400 font-medium">Overall progress</span>
                <span className="text-xs font-bold font-mono text-emerald-600 dark:text-emerald-400 mt-0.5">{overallProgress}%</span>
              </div>
              <div className="h-6 w-[1px] bg-zinc-200 dark:bg-zinc-800" />
              <div className="flex flex-col">
                <span className="text-zinc-400 font-medium">Critical task count</span>
                <span className="text-xs font-bold text-rose-500 mt-0.5">
                  {Object.values(taskCalcs || {}).filter(c => c?.isCritical).length}
                </span>
              </div>
            </div>
        </div>

        {/* --- Sub-Toolbar (Control selectors like ClickUp) --- */}
        <div className="flex flex-wrap items-center justify-between gap-3 px-6 py-2 bg-zinc-50 dark:bg-zinc-900/50 border-b border-zinc-200 dark:border-zinc-800">
            {/* CPM / View Toggle buttons */}
            <div className="flex items-center gap-1.5">
              <span className="text-zinc-400 font-bold uppercase tracking-wider text-[9px] mr-1.5">Gantt Overlays:</span>
              {[ 
                  { lbl: 'Critical Path', val: showCriticalPath, setter: setShowCriticalPath, accent: 'bg-rose-500' },
                  { lbl: 'Arrows', val: showArrows, setter: setShowArrows, accent: 'bg-blue-500' },
                  { lbl: 'Free Float', val: showFloat, setter: setShowFloat, accent: 'bg-indigo-500' },
                  { lbl: 'Baseline', val: showBaseline, setter: setShowBaseline, accent: 'bg-amber-500' },
              ].map(t => (
                  <button 
                    key={t.lbl} 
                    onClick={() => t.setter(!t.val)} 
                    className={cn(
                      'px-2.5 py-1.5 rounded-lg text-[10px] font-bold transition-all duration-200 border flex items-center gap-1.5 cursor-pointer shadow-sm', 
                      t.val 
                        ? 'bg-zinc-900 border-zinc-950 text-white dark:bg-zinc-100 dark:border-white dark:text-zinc-950 font-black' 
                        : 'bg-white dark:bg-zinc-800 border-zinc-200 dark:border-zinc-700 text-zinc-650 hover:bg-zinc-100 dark:hover:bg-zinc-750 text-zinc-655 dark:text-zinc-300'
                    )}
                  >
                    <span className={cn('w-1.5 h-1.5 rounded-full', t.val ? 'bg-emerald-400' : 'bg-zinc-350')} />
                    {t.lbl}
                  </button>
              ))}
            </div>

            {/* Scale view switcher tabs (Day, Week, Month, Resource) */}
            <div className="flex items-center gap-1 bg-zinc-100 dark:bg-zinc-950 p-1 rounded-xl border border-zinc-200 dark:border-zinc-800">
              {(['Day', 'Week', 'Month', 'Resource'] as const).map(mode => (
                <button
                  key={mode}
                  onClick={() => setViewMode(mode)}
                  className={cn(
                    'px-3 py-1 text-[10px] font-bold rounded-lg transition-all cursor-pointer',
                    viewMode === mode 
                      ? 'bg-white dark:bg-zinc-850 text-blue-600 dark:text-blue-400 shadow-sm font-extrabold' 
                      : 'text-zinc-500 dark:text-zinc-400 hover:text-zinc-800 dark:hover:text-zinc-200'
                  )}
                >
                  {mode === 'Resource' ? '👥 Allocation' : mode}
                </button>
              ))}
            </div>

            {/* Quick Actions */}
            <div className="flex items-center gap-1.5">
              <button 
                onClick={scrollToToday} 
                className="px-3 py-1.5 rounded-lg text-[10px] font-bold border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 hover:bg-zinc-100 dark:hover:bg-zinc-750 transition flex items-center gap-1.5 shadow-sm text-zinc-600 dark:text-zinc-300 cursor-pointer"
              >
                <Calendar size={13} className="text-zinc-500" />
                Jump to Today
              </button>
              <button
                onClick={exportPDF}
                disabled={isExporting}
                className={cn(
                  'px-3 py-1.5 rounded-lg text-[10px] font-bold border flex items-center gap-1.5 transition shadow-sm cursor-pointer',
                  isExporting 
                    ? 'bg-zinc-100 dark:bg-zinc-800 opacity-60 cursor-not-allowed text-zinc-400' 
                    : 'bg-blue-600 dark:bg-blue-600 text-white border-blue-700 hover:bg-blue-700'
                )}
              >
                {isExporting ? (
                  <svg className="animate-spin w-3.0 h-3.0" viewBox="0 0 24 24" fill="none">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/>
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8z"/>
                  </svg>
                ) : (
                  <Download size={13} />
                )}
                {isExporting ? 'Exporting...' : 'Export PDF'}
              </button>
            </div>
        </div>

        {/* --- MAIN DOUBLE-PANE INTERACTIVE GRID --- */}
        <div className="flex-1 overflow-auto divide-y divide-zinc-200 dark:divide-zinc-800" ref={scrollContainerRef}>
          <div id="gantt-export-container" className="h-full relative select-none">
            
            {/* The main grid layout container containing Left Header and Right Timeline Columns */}
            <div 
              className="relative relative-grid-wrapper bg-white dark:bg-zinc-950" 
              style={{ 
                display: 'grid', 
                gridTemplateColumns: `${LEFT_PANE_WIDTH}px ${timelineWidth}px`, 
                minWidth: LEFT_PANE_WIDTH + timelineWidth 
              }}
            >
              
              {/* === B1: STICKY LEFT PANE COLUMN HEADER === */}
              <div 
                className="sticky left-0 z-40 flex items-center border-b border-r border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 shadow-[2px_0_5px_-3px_rgba(0,0,0,0.06)]"
                style={{ height: HEADER_HEIGHT }}
              >
                {LEFT_COLS.map((col, idx) => (
                  <div 
                    key={col.label}
                    className={cn(
                      "h-full px-3 flex items-center font-bold tracking-wider text-[10px] text-zinc-400 dark:text-zinc-500 uppercase select-none",
                      idx === 0 ? "justify-center" : idx === LEFT_COLS.length - 1 ? "justify-center" : "justify-start"
                    )}
                    style={{ width: col.width }}
                  >
                    {col.label}
                  </div>
                ))}
              </div>

              {/* === B2: TIMELINE ZOOM SCALE HEADER === */}
              <div 
                className="relative overflow-hidden border-b border-zinc-200 dark:border-zinc-800 bg-zinc-50/40 dark:bg-zinc-900/40 flex flex-col justify-between"
                style={{ height: HEADER_HEIGHT }}
              >
                {/* Upper Chrono header (Month, Quarter or Year band level) */}
                <div className="flex-1 flex border-b border-zinc-100 dark:border-zinc-855 font-semibold text-zinc-500 dark:text-zinc-450 text-[10px]">
                  {zoom === 'day' && dayMonthBands.map(b => (
                    <div 
                      key={b.key} 
                      className="shrink-0 h-full border-r border-zinc-100/65 dark:border-zinc-900/40 flex items-center justify-center bg-zinc-100/30 dark:bg-zinc-850/20 font-medium"
                      style={{ width: b.px }}
                    >
                      {b.label}
                    </div>
                  ))}
                  {zoom === 'week' && monthBandsForWeekView.map(b => (
                    <div 
                      key={b.key} 
                      className="shrink-0 h-full border-r border-zinc-100/65 dark:border-zinc-900/40 flex items-center justify-center bg-zinc-100/30 dark:bg-zinc-850/20 font-medium"
                      style={{ width: b.px }}
                    >
                      {b.label}
                    </div>
                  ))}
                  {zoom === 'month' && quarterBands.map(b => (
                    <div 
                      key={b.key} 
                      className="shrink-0 h-full border-r border-zinc-100/65 dark:border-zinc-900/40 flex items-center justify-center bg-zinc-100/30 dark:bg-zinc-850/20 font-medium"
                      style={{ width: b.px }}
                    >
                      {b.label}
                    </div>
                  ))}
                </div>

                {/* Lower Chrono level (Dates, W# badges, Month names) */}
                <div className="h-7 flex font-medium text-zinc-400 dark:text-zinc-500 text-[10px]">
                  {zoom === 'day' && dayRow2.map(col => (
                    <div 
                      key={col.key}
                      className={cn(
                        'shrink-0 h-full border-r border-zinc-100/65 dark:border-zinc-900/40 flex items-center justify-center font-mono',
                        isWeekend(col.d) ? 'bg-zinc-100/40 dark:bg-zinc-900/30 text-rose-500 dark:text-rose-400/80 font-bold' : ''
                      )}
                      style={{ width: col.px }}
                    >
                      {col.label}
                    </div>
                  ))}
                  {zoom === 'week' && weekCols.map(col => (
                    <div 
                      key={`${col.year}-W${col.weekNum}`}
                      className="shrink-0 h-full border-r border-zinc-100/65 dark:border-zinc-900/40 flex items-center justify-center px-1 font-mono text-[9px]"
                      style={{ width: col.width }}
                    >
                      W{col.weekNum}
                    </div>
                  ))}
                  {zoom === 'month' && monthCols.map(col => (
                    <div 
                      key={`${col.year}-${col.month}`}
                      className="shrink-0 h-full border-r border-zinc-100/65 dark:border-zinc-900/40 flex items-center px-2 font-mono uppercase text-[9px]"
                      style={{ width: col.width }}
                    >
                      {format(new Date(col.year, col.month, 1), 'MMM')}
                    </div>
                  ))}
                </div>
              </div>

              {/* === B3 & B4 VIEWPORTS === */}
              {visibleRows.map((rowItem, rowIndex) => {
                
                // 1. Group Headers for Resource View mode
                if (rowItem.type === 'header') {
                  const isCollapsed = collapsedGroups[rowItem.assigneeId!] || false;
                  return (
                    <div 
                      key={rowItem.id}
                      className="col-span-2 flex items-center bg-zinc-100 dark:bg-zinc-700/30 border-b border-zinc-250 dark:border-zinc-800 hover:bg-zinc-150 transition"
                      style={{ height: ROW_HEIGHT }}
                    >
                      {/* Left sticky pane for Group Name */}
                      <div 
                        className="sticky left-0 z-30 flex items-center h-full px-4 border-r border-zinc-200 dark:border-zinc-800 text-[11px] font-bold text-slate-800 dark:text-zinc-200 cursor-pointer shadow-sm shadow-zinc-100"
                        style={{ width: LEFT_PANE_WIDTH }}
                        onClick={() => toggleGroup(rowItem.assigneeId!)}
                      >
                        <div className="mr-2 text-zinc-400">
                          {isCollapsed ? <ChevronRight size={14} /> : <ChevronDown size={14} />}
                        </div>
                        <Users size={12} className="mr-1.5 text-blue-500" />
                        <span>{rowItem.groupName}</span>
                        <span className="ml-2 font-mono text-[9px] px-1.5 py-0.5 bg-zinc-200 dark:bg-zinc-800 text-zinc-550 dark:text-zinc-400 rounded-full">
                          {resourceGroups.find(g => g.assigneeId === rowItem.assigneeId)?.tasks.length ?? 0}
                        </span>
                      </div>
                      
                      {/* Right timeline placeholder for group row */}
                      <div 
                        className="h-full relative bg-zinc-50/40 dark:bg-zinc-900/10 flex items-center justify-center text-[9px] font-bold uppercase tracking-wider text-zinc-350"
                        style={{ width: timelineWidth }}
                      >
                        {/* Shaded space */}
                      </div>
                    </div>
                  );
                }

                // 2. Daily User Load Workload heat map row (ClickUp capacity model)
                if (rowItem.type === 'workload') {
                  const assigneeId = rowItem.assigneeId!;
                  return (
                    <div 
                      key={rowItem.id}
                      className="col-span-2 flex items-center bg-zinc-50 dark:bg-zinc-950/45 border-b border-zinc-200 dark:border-zinc-800"
                      style={{ height: ROW_HEIGHT }}
                    >
                      {/* Left Load KPI label */}
                      <div 
                        className="sticky left-0 z-30 flex items-center h-full px-8 border-r border-zinc-200 dark:border-zinc-800 font-bold bg-white dark:bg-zinc-950 text-zinc-400 tracking-wider text-[9px] uppercase shadow-sm"
                        style={{ width: LEFT_PANE_WIDTH }}
                      >
                        <TrendingUp size={11} className="mr-2 text-indigo-500" />
                        Allocated Resource Load Index
                      </div>

                      {/* Right Grid indicating Allocations day-by-day */}
                      <div 
                        className="h-full relative flex divide-x divide-zinc-100 dark:divide-zinc-850"
                        style={{ width: timelineWidth }}
                      >
                        {/* Only applicable for Days zoom mode */}
                        {zoom === 'day' ? (
                          weekdayCols.map((day, idx) => {
                            const loadCount = getAllocationForDay(assigneeId, day);
                            let bgClr = 'bg-transparent';
                            let textClr = 'text-zinc-300';
                            let statusText = '';
                            if (loadCount > 1) {
                              bgClr = 'bg-rose-500/10 dark:bg-rose-900/20 text-rose-500';
                              statusText = `${loadCount} Ov`;
                            } else if (loadCount === 1) {
                              bgClr = 'bg-emerald-500/15 dark:bg-emerald-950/30 text-emerald-600 dark:text-emerald-400';
                              statusText = '1 OK';
                            }
                            return (
                              <div 
                                key={idx} 
                                className={cn('h-full flex flex-col items-center justify-center px-1 font-mono text-[9px] font-bold transition-colors', bgClr, textClr)}
                                style={{ width: DAY_PX }}
                                title={`${rowItem.groupName} allocation on ${format(day, 'dd MMM')}: ${loadCount} tasks`}
                              >
                                {statusText}
                              </div>
                            );
                          })
                        ) : (
                          <div className="h-full w-full flex items-center pl-4 text-[9px] font-medium text-zinc-400 italic">
                            Workload capacity matrix only available in Day zoom scale view!
                          </div>
                        )}
                      </div>
                    </div>
                  );
                }

                // 3. Regular Task Rows
                const t = rowItem.task!;
                const calc = taskCalcs?.[t.id];
                const isCritical = calc?.isCritical || false;
                const isSelected = selectedTaskId === t.id;
                const isHovered = hoveredTaskId === t.id;
                
                // Dates calculation based on CPM values (Early Start es, Early Finish ef)
                const start = calc ? addWorkingDays(projectStart, calc.es) : safeDate(t.startDate);
                const end = calc ? addWorkingDays(projectStart, calc.ef) : safeDate(t.endDate);
                
                // Positioning calculation
                const left = getPosXGlobal(start, false);
                const right = getPosXGlobal(end, true);
                const width = Math.max(right - left, 12);

                const cpmFloat = calc?.tf ?? 0; // Total float / slack days
                const durationDays = weekdaysInInterval(start, end).length + 1;

                const assigneeName = users?.find(u => u.id === t.assigneeId)?.name || 'Unassigned';

                return (
                  <div 
                    key={t.id}
                    ref={el => { if (el) { taskRowRefs.current[t.id] = el; } }}
                    onMouseEnter={() => setHoveredTaskId(t.id)}
                    onMouseLeave={() => setHoveredTaskId(null)}
                    onClick={() => handleTaskClick(t.id)}
                    className={cn(
                      'col-span-2 flex items-center border-b border-zinc-150 dark:border-zinc-800 transition-all duration-150',
                      isSelected ? 'bg-blue-50/40 dark:bg-blue-950/15' : 'hover:bg-zinc-50/60 dark:hover:bg-zinc-900/30'
                    )}
                    style={{ height: ROW_HEIGHT }}
                  >
                    
                    {/* === B3: LEFT SHEET EDITABLE ROW (Asana Table interface) === */}
                    <div 
                      className={cn(
                        'sticky left-0 z-30 h-full flex items-center border-r border-zinc-250 dark:border-zinc-800 bg-white dark:bg-zinc-950 select-text transition-all',
                        isSelected ? 'bg-blue-50/40 dark:bg-zinc-900/40 border-l border-l-blue-600' : ''
                      )}
                      style={{ width: LEFT_PANE_WIDTH }}
                      onDoubleClick={() => startEditing(t)}
                    >
                      {editingTaskId === t.id ? (
                        /* Inline Row editing panel */
                        <div className="w-full h-full flex items-center gap-1.5 px-3 bg-blue-50/25 dark:bg-blue-950/20 select-none">
                          <input 
                            type="text" 
                            className="text-[11px] px-2 py-1 bg-white dark:bg-zinc-850 border border-zinc-200 dark:border-zinc-750 focus:border-blue-500 focus:ring-1 focus:ring-blue-500 rounded-md w-[202px] focus:outline-none transition-all shadow-sm font-medium" 
                            value={editValues.title} 
                            onChange={e => setEditValues({ ...editValues, title: e.target.value })}
                            autoFocus
                          />
                          <select 
                            className="text-[10px] bg-white dark:bg-zinc-850 border border-zinc-200 dark:border-zinc-750 py-1 px-1.5 rounded-md w-[80px] focus:outline-none focus:border-blue-500"
                            value={editValues.assigneeId}
                            onChange={e => setEditValues({ ...editValues, assigneeId: e.target.value })}
                          >
                            <option value="">Unassigned</option>
                            {users?.map(u => <option key={u.id} value={u.id}>{u.name}</option>)}
                          </select>
                          <input 
                            type="date" 
                            className="text-[10px] max-w-[80px] bg-white dark:bg-zinc-850 border border-zinc-200 dark:border-zinc-750 py-1 rounded-md px-1.5 focus:outline-none focus:border-blue-500" 
                            value={editValues.startDate} 
                            onChange={e => setEditValues({ ...editValues, startDate: e.target.value })}
                          />
                          <input 
                            type="date" 
                            className="text-[10px] max-w-[80px] bg-white dark:bg-zinc-850 border border-zinc-205 py-1 rounded-md px-1.5 focus:outline-none focus:border-blue-500" 
                            value={editValues.endDate} 
                            onChange={e => setEditValues({ ...editValues, endDate: e.target.value })}
                          />
                          <select 
                            className="text-[10px] bg-white dark:bg-zinc-850 border border-zinc-200 dark:border-zinc-750 py-1 px-1 rounded-md w-[88px] focus:outline-none focus:border-blue-500"
                            value={editValues.status}
                            onChange={e => setEditValues({ ...editValues, status: e.target.value })}
                          >
                            {Object.entries(STATUS_LABELS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
                          </select>
                          <div className="flex gap-1 ml-auto">
                            <button onClick={commitEdit} className="p-1.5 bg-emerald-600 text-white rounded-md cursor-pointer hover:bg-emerald-700 transition shadow-sm"><Check size={11}/></button>
                            <button onClick={cancelEdit} className="p-1.5 bg-zinc-400 text-white rounded-md cursor-pointer hover:bg-zinc-500 transition shadow-sm"><X size={11}/></button>
                          </div>
                        </div>
                      ) : (
                        /* Standard Sheet Data Fields */
                        <>
                          {/* S. No / Interactive Completion Circle Checkbox (Asana Style) */}
                          <div 
                            className="w-[52px] flex items-center justify-center relative cursor-pointer group/chk select-none shrink-0" 
                            onClick={(e) => {
                              e.stopPropagation();
                              const newStatus = t.status === 'done' ? 'todo' : 'done';
                              onUpdateTask?.(t.id, { status: newStatus });
                            }}
                            title={t.status === 'done' ? "Mark task as incomplete" : "Mark task as completed"}
                          >
                            {t.status === 'done' ? (
                              <div className="w-5 h-5 rounded-full bg-emerald-500 hover:bg-emerald-600 border border-emerald-600 dark:border-emerald-500 text-white flex items-center justify-center shadow-xs transition-all hover:scale-110">
                                <Check size={11} className="stroke-[3.5]" />
                              </div>
                            ) : (
                              <div className="w-5 h-5 rounded-full border border-zinc-300 dark:border-zinc-700 hover:border-blue-500 dark:hover:border-blue-400 flex items-center justify-center bg-white dark:bg-zinc-900 transition-all hover:scale-110">
                                <span className="text-[9px] font-bold text-zinc-400 dark:text-zinc-500 group-hover/chk:hidden">#{t.sequenceNo}</span>
                                <Check size={10} className="text-blue-500 dark:text-blue-400 hidden group-hover/chk:block stroke-[3.5]" />
                              </div>
                            )}
                          </div>

                          {/* Task Title with Sub-task Hierarchies */}
                          <div 
                            className="px-3 w-[220px] flex items-center justify-between group/title truncate shrink-0"
                          >
                            <div className="flex items-center gap-2 overflow-hidden w-full">
                              {t.parentId && (
                                <div className="ml-1 w-2.5 h-2.5 border-l-2 border-b-2 border-zinc-300 dark:border-zinc-700 mr-0.5 shrink-0 rounded-bl-sm" />
                              )}
                              <span className={cn(
                                'font-medium tracking-tight text-zinc-700 dark:text-zinc-200 truncate select-all',
                                isParent(t) ? 'font-black text-zinc-900 dark:text-zinc-50' : '',
                                t.status === 'done' ? 'line-through text-zinc-400 dark:text-zinc-500' : ''
                              )}>
                                {t.title || 'Untitled Task'}
                              </span>
                              {isCritical && showCriticalPath && (
                                <span title="CPM Critical Path" className="shrink-0">
                                  <Sparkles size={11} className="text-rose-500 fill-rose-500/10" />
                                </span>
                              )}
                            </div>
                            <button onClick={() => startEditing(t)} className="opacity-0 group-hover/title:opacity-100 transition-opacity p-0.5 text-zinc-400 hover:text-blue-500 dark:hover:text-blue-400 cursor-pointer">
                              <Edit2 size={10} />
                            </button>
                          </div>

                          {/* Assigned To User Bubble Avatars */}
                          <div className="px-2 w-[80px] flex items-center justify-center shrink-0">
                            {t.assigneeId ? (
                              <div className="flex items-center gap-1.5 overflow-hidden">
                                <div className={cn('w-6 h-6 rounded-full flex items-center justify-center text-[9px] font-black uppercase ring-1 ring-zinc-200/50 dark:ring-zinc-800 shrink-0 shadow-sm transition-transform hover:scale-105', getAvatarBg(assigneeName))}>
                                  {getInitials(assigneeName)}
                                </div>
                                <span className="text-[10px] text-zinc-500 dark:text-zinc-400 font-medium truncate max-w-[42px]" title={assigneeName}>
                                  {assigneeName.split(' ')[0]}
                                </span>
                              </div>
                            ) : (
                              <div className="w-6 h-6 rounded-full border border-dashed border-zinc-350 dark:border-zinc-700 flex items-center justify-center text-zinc-350 dark:text-zinc-600 hover:border-blue-500/40 transition">
                                <User size={10} />
                              </div>
                            )}
                          </div>

                          {/* Start Date */}
                          <div className="px-2 w-[82px] flex items-center justify-center shrink-0">
                            <span className="text-zinc-500 dark:text-zinc-350 text-center text-[10px] font-medium tracking-tight">
                              {format(start, 'dd MMM')}
                            </span>
                          </div>

                          {/* Due Date Overdue Aware Capsule */}
                          <div className="px-2 w-[82px] flex items-center justify-center shrink-0">
                            {(() => {
                              const isOverdue = t.status !== 'done' && end < today;
                              return (
                                <span 
                                  className={cn(
                                    "px-1.5 py-0.5 rounded text-[10px] font-medium text-center tracking-tight",
                                    isOverdue 
                                      ? "bg-rose-50 dark:bg-rose-950/20 text-rose-600 dark:text-rose-400 font-bold border border-rose-200/50 dark:border-rose-900/40 relative group/due"
                                      : "text-zinc-500 dark:text-zinc-350"
                                  )}
                                  title={isOverdue ? "Item is past current schedule due date!" : ""}
                                >
                                  {format(end, 'dd MMM')}
                                  {isOverdue && (
                                    <span className="absolute -top-1 -right-1 w-2 h-2 rounded-full bg-rose-500 animate-ping" />
                                  )}
                                </span>
                              );
                            })()}
                          </div>

                          {/* Duration Working Days */}
                          <div className="px-2 w-[56px] flex items-center justify-center shrink-0">
                            <span className="bg-zinc-100/80 dark:bg-zinc-850 hover:bg-zinc-200/60 dark:hover:bg-zinc-800 text-zinc-650 dark:text-zinc-400 text-[10px] px-2 py-0.5 rounded-full font-bold font-mono transition">
                              {durationDays}d
                            </span>
                          </div>

                          {/* Task Status Pill Badge (Asana Capsule style) */}
                          <div className="px-3 w-[90px] flex items-center justify-center shrink-0">
                            <span 
                              className="px-2.5 py-0.5 rounded-full text-[9px] font-bold tracking-wide uppercase w-full truncate text-center shadow-xs border transition-colors"
                              style={{ 
                                backgroundColor: `${STATUS_COLORS[t.status]}12`, 
                                color: STATUS_COLORS[t.status],
                                borderColor: `${STATUS_COLORS[t.status]}35`
                              }}
                            >
                              {STATUS_LABELS[t.status]}
                            </span>
                          </div>
                        </>
                      )}
                    </div>

                    {/* === B4: VISUAL TIMELINE WITH BARS & GRID LINES === */}
                    <div 
                      className="h-full relative divide-x divide-zinc-100 dark:divide-zinc-900 flex"
                      style={{ width: timelineWidth }}
                    >
                      {/* Sub-grid weekend cell backgrounds */}
                      {zoom === 'day' && weekdayCols.map((day, idx) => (
                        <div 
                          key={idx} 
                          className={cn(
                            'h-full border-r border-zinc-100 dark:border-zinc-900/35 shrink-0 pointer-events-none',
                            day.getDay() === 1 ? 'border-l-2 border-l-zinc-250 dark:border-l-zinc-800/60' : ''
                          )}
                          style={{ width: DAY_PX }}
                        />
                      ))}

                      {/* TODAY Indicator column highlighted line overlay */}
                      {todayIdx >= 0 && (
                        <div 
                          className="absolute top-0 bottom-0 border-l border-amber-500 bg-amber-500/5 z-10 pointer-events-none"
                          style={{ 
                            left: todayIdx * (zoom === 'month' ? monthCols[todayIdx]?.left : zoom === 'week' ? weekCols[todayIdx]?.left : DAY_PX),
                            width: zoom === 'day' ? DAY_PX : 2
                          }}
                        >
                          {/* Beautiful Floating Indicator */}
                          {zoom === 'day' && (
                            <div className="absolute top-1 left-1.5 text-[8px] font-extrabold uppercase bg-amber-500 text-white rounded px-1 py-0.5 shadow-sm transform rotate-[-3deg]">
                              Current
                            </div>
                          )}
                        </div>
                      )}

                      {/* Main Task Bar visual overlay representation */}
                      {(!ghostBar || ghostBar.taskId !== t.id) && (
                        <div
                          style={{
                            position: 'absolute',
                            left: left,
                            width: width,
                            top: (ROW_HEIGHT - BAR_HEIGHT) / 2,
                            height: BAR_HEIGHT,
                            backgroundColor: isParent(t) ? 'transparent' : STATUS_COLORS[t.status],
                            backgroundImage: isParent(t) 
                              ? 'none' 
                              : `linear-gradient(to right, ${STATUS_COLORS[t.status]}, ${STATUS_COLORS[t.status]}ee)`,
                            opacity: 0.95
                          }}
                          onMouseEnter={(e) => {
                            setTooltipPos({ x: e.clientX, y: e.clientY });
                          }}
                          onMouseMove={(e) => {
                            setTooltipPos({ x: e.clientX + 10, y: e.clientY + 10 });
                          }}
                          className={cn(
                            'group/bar select-none flex items-center relative transition-all duration-200 cursor-grab active:cursor-grabbing',
                            isParent(t) ? 'h-3' : 'rounded-full shadow-sm',
                            isCritical && showCriticalPath 
                              ? 'ring-2 ring-rose-500 ring-offset-1 dark:ring-offset-zinc-900 shadow-md shadow-rose-500/20' 
                              : 'shadow-xs',
                            isSelected ? 'ring-2 ring-blue-500 ring-offset-1 dark:ring-offset-zinc-900' : ''
                          )}
                        >
                          {/* Inner details structure */}
                          {isParent(t) ? (
                            <div className="absolute inset-x-0 bottom-0 bg-zinc-850 dark:bg-zinc-350 rounded-xs h-[5px] self-end w-full">
                              <div className="absolute left-0 top-0 w-[5px] h-2 bg-zinc-850 dark:bg-zinc-300 rounded-b-xs" />
                              <div className="absolute right-0 top-0 w-[5px] h-2 bg-zinc-850 dark:bg-zinc-300 rounded-b-xs" />
                              <div className="absolute left-3 top-[-15px] pointer-events-none text-[9.5px] font-extrabold text-zinc-700 dark:text-zinc-300 truncate tracking-tight uppercase max-w-[200px]">
                                {t.title} ({t.progress}%)
                              </div>
                            </div>
                          ) : (
                            <>
                          {/* CPM Slack / Free Float trailing wings representation */}
                          {showFloat && cpmFloat > 0 && (
                            <div 
                              className="absolute top-0 bottom-0 bg-zinc-300/40 dark:bg-zinc-700/40 border-y border-r border-dashed border-zinc-400 dark:border-zinc-500 rounded-r-full flex items-center justify-end px-1.5 pointer-events-none text-[8px] font-bold font-mono text-zinc-500"
                              style={{
                                left: width,
                                width: cpmFloat * DAY_PX,
                              }}
                              title={`Slack Float Float: ${cpmFloat} working days`}
                            >
                              + {cpmFloat}d
                            </div>
                          )}

                          {/* Milestone Diamond representation */}
                          {t.isMilestone ? (
                            <div 
                              className="absolute bg-orange-500 dark:bg-orange-600 border border-white dark:border-zinc-800 rotate-45 flex items-center justify-center shadow-lg"
                              style={{
                                left: -6,
                                top: (BAR_HEIGHT - 14) / 2,
                                width: 14,
                                height: 14,
                              }}
                              title="Milestone Delivery Marker"
                            >
                              <Award size={8} className="text-white -rotate-45" />
                            </div>
                          ) : (
                            /* Sub Progress Filled internal segment */
                            <div 
                              className="h-full bg-black/15 dark:bg-black/30 pointer-events-none rounded-l-full relative overflow-hidden"
                              style={{ width: `${t.progress}%` }}
                            >
                              {/* Slanted lines for visual texture */}
                              <div className="absolute inset-0 bg-[linear-gradient(45deg,rgba(255,255,255,0.15)_25%,transparent_25%,transparent_50%,rgba(255,255,255,0.15)_50%,rgba(255,255,255,0.15)_75%,transparent_75%,transparent)] bg-[length:8px_8px]" />
                            </div>
                          )}

                          {/* Task Bar Title Text Overlay labels */}
                          {!t.isMilestone && (
                            <div className="absolute inset-0 flex items-center justify-between px-3 pointer-events-none text-white font-bold select-none truncate text-[10px]">
                              <span className="truncate drop-shadow-sm leading-none mr-2">{t.title}</span>
                              <span className="font-mono text-[9px] drop-shadow-sm font-black text-white/90 shrink-0 leading-none">
                                {t.progress}%
                              </span>
                            </div>
                          )}

                          {/* Left Drag Resizing anchor tab */}
                          <div 
                            className="absolute left-0 top-0 bottom-0 w-2.5 bg-black/10 hover:bg-black/20 hover:scale-x-125 hover:w-3 border-r border-white/20 rounded-l-full cursor-col-resize transition-all z-20 pointer-events-auto opacity-0 group-hover/bar:opacity-100"
                            onMouseDown={(e) => {
                              e.stopPropagation();
                              setDragState({
                                taskId: t.id,
                                type: 'resize',
                                startX: e.clientX,
                                originalStart: start,
                                originalEnd: end
                              });
                            }}
                          />

                          {/* Task progress percentage click/edit anchor popover node */}
                          <button
                            className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-4 h-4 rounded-full bg-white dark:bg-zinc-800 border-2 border-zinc-700 flex items-center justify-center shadow-md opacity-0 group-hover/bar:opacity-100 hover:scale-125 hover:border-blue-500 transition cursor-pointer z-30 pointer-events-auto"
                            onClick={(e) => {
                              e.stopPropagation();
                              setProgressPopover({
                                taskId: t.id,
                                value: t.progress,
                                anchorX: e.clientX,
                                anchorY: e.clientY
                              });
                            }}
                          >
                            <Percent size={8} className="text-zinc-650 dark:text-zinc-400" />
                          </button>

                          {/* Right Drag Resizing anchor tab */}
                          <div 
                            className="absolute right-0 top-0 bottom-0 w-2.5 bg-black/10 hover:bg-black/20 hover:scale-x-125 hover:w-3 border-l border-white/20 rounded-r-full cursor-col-resize transition-all z-20 pointer-events-auto opacity-0 group-hover/bar:opacity-100"
                            onMouseDown={(e) => {
                              e.stopPropagation();
                              setDragState({
                                taskId: t.id,
                                type: 'resize',
                                startX: e.clientX,
                                originalStart: start,
                                originalEnd: end
                              });
                            }}
                          />

                          {/* Master drag-and-move workspace helper overlay */}
                          <div 
                            className="absolute inset-2 top-0 bottom-0 cursor-move z-10"
                            onMouseDown={(e) => {
                              // Avoid triggers if clicking resize handles or editing buttons
                              setDragState({
                                taskId: t.id,
                                type: 'move',
                                startX: e.clientX,
                                originalStart: start,
                                originalEnd: end
                              });
                            }}
                          />
                            </>
                          )}
                        </div>
                      )}

                      {/* Dragging ghost visual helper bar overlay matching colors */}
                      {ghostBar && ghostBar.taskId === t.id && (
                        <div 
                          className="absolute rounded-full border border-dashed animate-pulse"
                          style={{
                            left: ghostBar.left,
                            width: ghostBar.width,
                            top: (ROW_HEIGHT - BAR_HEIGHT) / 2,
                            height: BAR_HEIGHT,
                            backgroundColor: `${STATUS_COLORS[t.status]}60`,
                            borderColor: STATUS_COLORS[t.status],
                            zIndex: 40
                          }}
                        />
                      )}

                      {/* Baseline Schedule comparison outline underneath */}
                      {showBaseline && t.baselineStartDate && t.baselineEndDate && (
                        <div 
                          className="absolute rounded-full border-2 border-spacing-1 border-dotted z-0 opacity-40 hover:opacity-100 transition-opacity"
                          style={{
                            left: getPosXGlobal(safeDate(t.baselineStartDate), false),
                            width: Math.max(getPosXGlobal(safeDate(t.baselineEndDate), true) - getPosXGlobal(safeDate(t.baselineStartDate), false), 10),
                            top: (ROW_HEIGHT - BAR_HEIGHT) / 2 + 13,
                            height: 6,
                            borderColor: STATUS_COLORS[t.status],
                          }}
                          title={`Original Baseline Plan: ${format(safeDate(t.baselineStartDate), 'dd MMM')} - ${format(safeDate(t.baselineEndDate), 'dd MMM')}`}
                        />
                      )}

                    </div>

                  </div>
                );
              })}

              {/* === B5: CONNECTING DEPENDENCY ARROWS VECTOR CANVAS === */}
              {showArrows && (
                <svg 
                  className="absolute pointer-events-none top-0 left-0 w-full h-full mix-blend-multiply dark:mix-blend-screen"
                  style={{ 
                    zIndex: 25,
                    width: timelineWidth + LEFT_PANE_WIDTH,
                    height: visibleRows.length * ROW_HEIGHT + HEADER_HEIGHT
                  }}
                >
                  {/* Marker head definitions */}
                  <defs>
                    <marker id="arrow-standard" viewBox="0 0 10 10" refX="6" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
                      <path d="M 0 1 L 10 5 L 0 9 z" fill="#a1a1aa" />
                    </marker>
                    <marker id="arrow-critical" viewBox="0 0 10 10" refX="6" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
                      <path d="M 0 1 L 10 5 L 0 9 z" fill="#ef4444" />
                    </marker>
                  </defs>

                  {/* Draw each dependency relation */}
                  {sortedTasks.map(t => {
                    const predecessors = t.predecessorIds || [];
                    if (!predecessors.length) return null;

                    const succRowIdx = visibleRows.findIndex(row => row.type === 'task' && row.id === t.id);
                    if (succRowIdx < 0) return null;

                    const calc = taskCalcs?.[t.id];
                    const sStart = calc ? addWorkingDays(projectStart, calc.es) : safeDate(t.startDate);
                    const isSuccCritical = calc?.isCritical || false;

                    return predecessors.map(predId => {
                      const predTask = tasks.find(pt => pt.id === predId);
                      if (!predTask) return null;

                      const predRowIdx = visibleRows.findIndex(row => row.type === 'task' && row.id === predId);
                      if (predRowIdx < 0) return null;

                      const predCalc = taskCalcs?.[predId];
                      const pEnd = predCalc ? addWorkingDays(projectStart, predCalc.ef) : safeDate(predTask.endDate);
                      const isPredCritical = predCalc?.isCritical || false;

                      // Coordinate transformations
                      const x1 = LEFT_PANE_WIDTH + getPosXGlobal(pEnd, true);
                      const x2 = LEFT_PANE_WIDTH + getPosXGlobal(sStart, false);
                      
                      const y1 = HEADER_HEIGHT + predRowIdx * ROW_HEIGHT + ROW_HEIGHT / 2;
                      const y2 = HEADER_HEIGHT + succRowIdx * ROW_HEIGHT + ROW_HEIGHT / 2;

                      const isLineCritical = isSuccCritical && isPredCritical && showCriticalPath;
                      const strokeColor = isLineCritical ? '#f43f5e' : '#cbd5e1';
                      const strokeWidth = isLineCritical ? 1.75 : 1.0;
                      const markerId = isLineCritical ? 'url(#arrow-critical)' : 'url(#arrow-standard)';

                      // Elegant Bezier connecting curves tracing
                      let pathD = '';
                      if (x2 >= x1 + 10) {
                        pathD = `M ${x1} ${y1} C ${x1 + 16} ${y1}, ${x2 - 16} ${y2}, ${x2} ${y2}`;
                      } else {
                        // Loop back curve for overlap dependencies
                        const midY = (y1 + y2) / 2;
                        pathD = `M ${x1} ${y1} C ${x1 + 12} ${y1}, ${x1 + 12} ${midY}, ${x2 - 12} ${midY} C ${x2 - 12} ${y2}, ${x2 - 6} ${y2}, ${x2} ${y2}`;
                      }

                      return (
                        <path 
                          key={`${predId}-${t.id}`}
                          d={pathD}
                          fill="none"
                          stroke={strokeColor}
                          strokeWidth={strokeWidth}
                          strokeDasharray={isLineCritical ? 'none' : '2 2'}
                          markerEnd={markerId}
                          className="transition-all duration-300 opacity-60 hover:opacity-100 hover:stroke-blue-500"
                        />
                      );
                    });
                  })}
                </svg>
              )}

            </div>
          </div>
        </div>

        {/* --- D4: BOTTOM WORKSPACE LEGEND & DESCRIPTIONS PANEL (Asana design style) --- */}
        <div className="shrink-0 px-6 py-3 border-t border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 flex flex-wrap items-center justify-between gap-4 text-[10px]">
          <div className="flex flex-wrap items-center gap-4 text-zinc-500 dark:text-zinc-400 font-medium">
            <span className="flex items-center gap-1.5 font-bold uppercase tracking-wider text-[9px] text-zinc-400">Legend Info:</span>
            <div className="flex items-center gap-1">
              <span className="w-2.5 h-2.5 rounded bg-blue-500" />
              <span>Standard Gantt Task</span>
            </div>
            <div className="flex items-center gap-1">
              <span className="w-2.5 h-2.5 rounded bg-emerald-500" />
              <span>Completed Task</span>
            </div>
            <div className="flex items-center gap-1">
              <span className="w-2.5 h-2.5 rounded bg-amber-500" />
              <span>In Progress / Priority</span>
            </div>
            <div className="flex items-center gap-1">
              <span className="w-2.5 h-2.5 rounded rotate-45 border border-white dark:border-zinc-800 bg-orange-500" style={{ width: 8, height: 8 }} />
              <span>Milestone Delivery</span>
            </div>
            {showCriticalPath && (
              <div className="flex items-center gap-1">
                <span className="w-3.5 h-3.5 rounded border-2 border-rose-500 bg-rose-500/10 shadow-sm animate-pulse" />
                <span className="text-rose-600 font-bold dark:text-rose-455">Critical Path Item</span>
              </div>
            )}
            {showFloat && (
              <div className="flex items-center gap-1">
                <span className="w-4 h-2 bg-zinc-300/40 border border-zinc-400 border-dashed rounded" />
                <span>Slack Float Days</span>
              </div>
            )}
            {showBaseline && (
              <div className="flex items-center gap-1">
                <span className="w-4 h-1 border-b-2 border-dotted border-indigo-400" />
                <span>Original Plan Baseline</span>
              </div>
            )}
          </div>

          <div className="flex items-center gap-1 font-mono text-zinc-450 dark:text-zinc-500">
            <Info size={12} className="text-zinc-400 mr-0.5" />
            Double-click row to inline edit. Drag Gantt pills to reschedule tasks.
          </div>
        </div>

        {/* === SHIFTING NOTIFICATION TOAST (CPM Reschedule warning) === */}
        {shiftToast && (
          <div 
            style={{ position: 'fixed', bottom: 32, left: '50%', transform: 'translateX(-50%)', zIndex: 99999 }}
            className="bg-amber-550 dark:bg-amber-600 border border-amber-620 dark:border-amber-500 text-white text-[11px] font-bold px-4 py-2.5 rounded-xl shadow-2xl flex items-center gap-2.5 animate-bounce"
          >
            <ShieldAlert size={14} className="text-white shrink-0" />
            <span>{shiftToast}</span>
            <button onClick={() => setShiftToast(null)} className="ml-2 font-black text-[12px] opacity-70 hover:opacity-100 transition">✕</button>
          </div>
        )}

        {/* === PERCENT PROGRESS MODIFIER POPOVER === */}
        {progressPopover && (
          <div 
            data-progress-popover
            style={{ 
              position: 'fixed', 
              left: Math.min(progressPopover.anchorX - 100, window.innerWidth - 220), 
              top: Math.min(progressPopover.anchorY + 12, window.innerHeight - 150),
              zIndex: 99000 
            }}
            className="w-52 p-3.5 bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl shadow-2xl flex flex-col gap-2 bg-gradient-to-b from-white to-zinc-50"
          >
            <div className="flex items-center justify-between pb-1.5 border-b border-zinc-100 dark:border-zinc-800">
              <span className="font-bold text-[10px] text-zinc-500 uppercase tracking-widest">Adjust Task Progress</span>
              <button onClick={() => setProgressPopover(null)} className="text-zinc-400 hover:text-zinc-650"><X size={12} /></button>
            </div>
            
            <div className="flex items-center justify-between text-xs font-mono font-bold py-1">
              <span className="text-zinc-400">Percent Done:</span>
              <span className="text-blue-600 dark:text-blue-400 text-sm font-black">{progressPopover.value}%</span>
            </div>

            <input 
              type="range" 
              className="w-full accent-blue-600 h-1.5 bg-zinc-200 dark:bg-zinc-850 rounded-lg cursor-pointer"
              min="0" 
              max="100" 
              step="5"
              value={progressPopover.value} 
              onChange={(e) => {
                const val = parseInt(e.target.value);
                setProgressPopover(prev => prev ? { ...prev, value: val } : null);
              }}
            />

            <button 
              onClick={() => {
                onUpdateTask?.(progressPopover.taskId, { progress: progressPopover.value });
                setProgressPopover(null);
                setShiftToast(`Task progress updated successfully to ${progressPopover.value}%`);
                setTimeout(() => setShiftToast(null), 3000);
              }}
              className="mt-2 w-full py-1.5 bg-blue-600 text-white rounded-lg font-bold hover:bg-blue-700 transition shadow cursor-pointer text-[10px]"
            >
              Apply Progress Update
            </button>
          </div>
        )}

        {/* === DETAILED TIMELINE HOVER TOOLTIP CARD === */}
        {hoveredTaskId && tooltipPos && (
          <div 
            style={{ 
              position: 'fixed', 
              left: Math.min(tooltipPos.x + 12, window.innerWidth - 260), 
              top: Math.min(tooltipPos.y + 12, window.innerHeight - 250),
              zIndex: 99500 
            }}
            className="w-64 p-4 bg-zinc-950/95 dark:bg-zinc-900/95 border border-zinc-800 text-white rounded-xl shadow-2xl flex flex-col gap-2 font-sans select-none"
          >
            {(() => {
              const taskItem = tasks.find(item => item.id === hoveredTaskId);
              if (!taskItem) return null;
              
              const calcItem = taskCalcs?.[hoveredTaskId];
              const tStart = calcItem ? addWorkingDays(projectStart, calcItem.es) : safeDate(taskItem.startDate);
              const tEnd = calcItem ? addWorkingDays(projectStart, calcItem.ef) : safeDate(taskItem.endDate);
              const isCrit = calcItem?.isCritical || false;

              return (
                <>
                  <div className="flex items-center justify-between pb-1.5 border-b border-zinc-800">
                    <span className="font-bold text-[9px] uppercase text-zinc-400 tracking-wider">GANTT TASK METRICS</span>
                    {taskItem.isMilestone && (
                      <span className="text-[8px] px-1 py-0.5 bg-amber-500/10 text-amber-400 border border-amber-500/30 rounded font-black max-h-[14px]">MILESTONE</span>
                    )}
                  </div>

                  <h4 className="font-black text-xs text-white leading-tight pr-4 truncate">{taskItem.title}</h4>
                  
                  {taskItem.description && (
                    <p className="text-[10px] text-zinc-400 leading-normal line-clamp-2 italic">{taskItem.description}</p>
                  )}

                  <div className="grid grid-cols-2 gap-y-1.5 gap-x-3 pt-1 border-t border-zinc-850/65 text-[10px] font-mono text-zinc-300">
                    <div className="flex flex-col">
                      <span className="text-[8px] uppercase font-bold text-zinc-500">Scheduled Start</span>
                      <span>{format(tStart, 'dd-MMM-yyyy')}</span>
                    </div>
                    <div className="flex flex-col">
                      <span className="text-[8px] uppercase font-bold text-zinc-500">Scheduled Due</span>
                      <span>{format(tEnd, 'dd-MMM-yyyy')}</span>
                    </div>
                    <div className="flex flex-col">
                      <span className="text-[8px] uppercase font-bold text-zinc-500">Duration Work days</span>
                      <span>{weekdaysInInterval(tStart, tEnd).length + 1} working days</span>
                    </div>
                    <div className="flex flex-col">
                      <span className="text-[8px] uppercase font-bold text-zinc-500">Percent Progress</span>
                      <span className="font-extrabold text-blue-400">{taskItem.progress}%</span>
                    </div>
                    
                    {calcItem && (
                      <>
                        <div className="flex flex-col col-span-2 select-text p-1.5 bg-zinc-900 border border-zinc-800 rounded mt-1">
                          <span className="text-[8px] uppercase font-bold text-zinc-500 mb-0.5">Critical Path Method Slack Indices:</span>
                          <div className="grid grid-cols-2 gap-1.5 select-text text-zinc-400 leading-none">
                            <span>Early Start: <strong className="text-zinc-200">d+{calcItem.es}</strong></span>
                            <span>Early Finish: <strong className="text-zinc-200">d+{calcItem.ef}</strong></span>
                            <span>Late Start: <strong className="text-zinc-200">d+{calcItem.ls}</strong></span>
                            <span>Late Finish: <strong className="text-zinc-200">d+{calcItem.lf}</strong></span>
                            <span className="col-span-2 border-t border-zinc-800 pt-1 flex items-center justify-between">
                              Total Free Slack: 
                              <strong className={cn(calcItem.tf === 0 ? 'text-rose-500 font-extrabold' : 'text-emerald-400')}>
                                {calcItem.tf} days {isCrit ? '(Critical)' : ''}
                              </strong>
                            </span>
                          </div>
                        </div>
                      </>
                    )}
                  </div>
                </>
              );
            })()}
          </div>
        )}

    </div>
  );
}
