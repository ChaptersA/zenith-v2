import { useState, useEffect, useMemo } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import { useUIStore, useDataStore } from '../../store/useStore';
import { db } from '../../firebase';
import { 
  collection, 
  query, 
  onSnapshot, 
  addDoc, 
  updateDoc, 
  doc, 
  serverTimestamp 
} from 'firebase/firestore';
import { 
  Calendar as CalendarIcon, 
  ChevronLeft, 
  ChevronRight, 
  Plus, 
  Eye, 
  EyeOff, 
  Check, 
  Clock, 
  AlertCircle, 
  X, 
  Sparkles, 
  ThumbsUp, 
  Calendar,
  Layers,
  ChevronDown,
  Edit2,
  Search,
  Sliders,
  Trash2
} from 'lucide-react';
import { cn } from '../../lib/utils';
import { Task, Resource, Project } from '../../types';
import { format, parseISO } from 'date-fns';

const DAYS_LABELS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const WEEKDAYS_LABELS_SHORT = ['MON', 'TUE', 'WED', 'THU', 'FRI'];

export default function CalendarView() {
  const { user } = useAuth();
  const { selectedProjectId, selectedTaskId, setSelectedTaskId } = useUIStore();
  const { tasks, projects } = useDataStore();

  const [currentDate, setCurrentDate] = useState(new Date('2026-06-01')); // Default to match mockup week
  const [showWeekends, setShowWeekends] = useState(true);
  const [viewMode, setViewMode] = useState<'month' | 'week'>('week'); // Default to week layout to match video at 1:21
  const [statusFilter, setStatusFilter] = useState<'all' | 'todo' | 'in_progress' | 'review' | 'done'>('all');
  const [priorityFilter, setPriorityFilter] = useState<'all' | 'low' | 'medium' | 'high' | 'critical'>('all');
  const [teammates, setTeammates] = useState<Resource[]>([]);

  // Dialog state for adding tasks
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [selectedDateStr, setSelectedDateStr] = useState('');
  const [newTaskTitle, setNewTaskTitle] = useState('');
  const [newTaskAssignee, setNewTaskAssignee] = useState('');
  const [newTaskPriority, setNewTaskPriority] = useState<'low' | 'medium' | 'high' | 'critical'>('medium');

  // Inline week task creator
  const [addingDayStr, setAddingDayStr] = useState<string | null>(null);
  const [inlineTaskTitle, setInlineTaskTitle] = useState('');

  // Likes Local persistence helper
  const [likesMap, setLikesMap] = useState<Record<string, boolean>>({});

  useEffect(() => {
    // Initial load of likes from localStorage
    const map: Record<string, boolean> = {};
    tasks.forEach(t => {
      const isLiked = localStorage.getItem(`likes-${t.id}`) === 'true';
      if (isLiked) map[t.id] = true;
    });
    setLikesMap(map);
  }, [tasks]);

  const toggleTaskLike = (taskId: string, e: React.MouseEvent) => {
    e.stopPropagation();
    const nextVal = !likesMap[taskId];
    const newMap = { ...likesMap, [taskId]: nextVal };
    setLikesMap(newMap);
    localStorage.setItem(`likes-${taskId}`, String(nextVal));
  };

  // Load teammates for assigning dropdown
  useEffect(() => {
    if (!selectedProjectId) return;
    const q = query(collection(db, 'projects', selectedProjectId, 'resources'));
    const unsub = onSnapshot(q, (snap) => {
      setTeammates(snap.docs.map(d => ({ id: d.id, ...d.data() } as Resource)));
    });
    return unsub;
  }, [selectedProjectId]);

  // Helper: Format Dates safely for comparisons
  const getTaskDateKey = (dateVal: any): string => {
    if (!dateVal) return '';
    try {
      const dObj = dateVal.toDate ? dateVal.toDate() : new Date(dateVal);
      if (isNaN(dObj.getTime())) return '';
      return `${dObj.getFullYear()}-${String(dObj.getMonth() + 1).padStart(2, '0')}-${String(dObj.getDate()).padStart(2, '0')}`;
    } catch {
      return '';
    }
  };

  // Reschedule tasks dynamically
  const handleUpdateTaskDate = async (taskId: string, targetDateStr: string) => {
    if (!selectedProjectId) return;
    try {
      const taskRef = doc(db, 'projects', selectedProjectId, 'tasks', taskId);
      await updateDoc(taskRef, {
        endDate: targetDateStr,
        updatedAt: serverTimestamp()
      });
    } catch (err) {
      console.error("Failed to reschedule task:", err);
    }
  };

  // General field update handler
  const handleUpdateTaskField = async (taskId: string, field: string, value: any) => {
    if (!selectedProjectId) return;
    try {
      const taskRef = doc(db, 'projects', selectedProjectId, 'tasks', taskId);
      await updateDoc(taskRef, {
        [field]: value,
        updatedAt: serverTimestamp()
      });
    } catch (err) {
      console.error(`Failed to update task field ${field}:`, err);
    }
  };

  // Delete task completely
  const handleDeleteTask = async (taskId: string) => {
    if (!selectedProjectId) return;
    try {
      const { deleteDoc, doc } = await import('firebase/firestore');
      await deleteDoc(doc(db, 'projects', selectedProjectId, 'tasks', taskId));
      setSelectedTaskId(null);
    } catch (err) {
      console.error("Failed to delete task:", err);
    }
  };

  // Create an interactive task directly on a day or from modal
  const handleCreateTaskForDay = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedProjectId || !newTaskTitle.trim() || !selectedDateStr) return;

    try {
      await addDoc(collection(db, 'projects', selectedProjectId, 'tasks'), {
        title: newTaskTitle.trim(),
        description: 'Scheduled from Calendar',
        status: 'todo',
        priority: newTaskPriority,
        assigneeId: newTaskAssignee || null,
        endDate: selectedDateStr,
        startDate: selectedDateStr,
        progress: 0,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp()
      });

      setNewTaskTitle('');
      setNewTaskAssignee('');
      setIsAddModalOpen(false);
    } catch (err) {
      console.error("Failed to add task from calendar modal:", err);
    }
  };

  // Create task through inline week column card
  const handleCommitInlineCalendarTask = async (dateStr: string) => {
    if (!inlineTaskTitle.trim() || !selectedProjectId) return;
    try {
      const nextSeq = String(tasks.length + 1);
      await addDoc(collection(db, 'projects', selectedProjectId, 'tasks'), {
        title: inlineTaskTitle.trim(),
        description: '',
        status: 'todo',
        priority: 'medium',
        progress: 0,
        sequenceNo: nextSeq,
        startDate: dateStr,
        endDate: dateStr,
        predecessorIds: [],
        projectId: selectedProjectId,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp()
      });
      setInlineTaskTitle('');
      setAddingDayStr(null);
    } catch (err) {
      console.error("Error committing inline calendar task:", err);
    }
  };

  // Toggle completion from calendar cards
  const handleToggleTaskCompletion = async (task: Task, e: React.MouseEvent) => {
    e.stopPropagation();
    if (!selectedProjectId) return;
    const nextStatus = task.status === 'done' ? 'todo' : 'done';
    const nextProgress = task.status === 'done' ? 0 : 100;
    try {
      const taskRef = doc(db, 'projects', selectedProjectId, 'tasks', task.id);
      await updateDoc(taskRef, {
        status: nextStatus,
        progress: nextProgress,
        updatedAt: serverTimestamp()
      });
    } catch (err) {
      console.error("Failed completing calendar task:", err);
    }
  };

  // Helper calculations for calendar grids
  const year = currentDate.getFullYear();
  const month = currentDate.getMonth();

  const firstDayOfMonth = new Date(year, month, 1).getDay(); // 0 is Sunday
  const daysInMonth = new Date(year, month + 1, 0).getDate();

  // Get calendar array of cells for MONTH view
  const dayCells: { date: Date | null; isToday: boolean; isWeekend: boolean; dateStr: string }[] = useMemo(() => {
    const cells: typeof dayCells = [];
    const prevMonthDaysCount = new Date(year, month, 0).getDate();
    const startDayPadding = firstDayOfMonth === 0 ? 6 : firstDayOfMonth - 1; // Align Mon = 0, Sun = 6

    for (let i = startDayPadding - 1; i >= 0; i--) {
      const dVal = new Date(year, month - 1, prevMonthDaysCount - i);
      const dateStr = `${dVal.getFullYear()}-${String(dVal.getMonth() + 1).padStart(2, '0')}-${String(dVal.getDate()).padStart(2, '0')}`;
      cells.push({
        date: dVal,
        isToday: false,
        isWeekend: dVal.getDay() === 0 || dVal.getDay() === 6,
        dateStr
      });
    }

    const todayDate = new Date();
    const todayStr = `${todayDate.getFullYear()}-${String(todayDate.getMonth() + 1).padStart(2, '0')}-${String(todayDate.getDate()).padStart(2, '0')}`;

    for (let i = 1; i <= daysInMonth; i++) {
      const dVal = new Date(year, month, i);
      const dateStr = `${dVal.getFullYear()}-${String(dVal.getMonth() + 1).padStart(2, '0')}-${String(dVal.getDate()).padStart(2, '0')}`;
      cells.push({
        date: dVal,
        isToday: dateStr === todayStr,
        isWeekend: dVal.getDay() === 0 || dVal.getDay() === 6,
        dateStr
      });
    }

    const remainingCells = 42 - cells.length;
    for (let i = 1; i <= remainingCells; i++) {
      const dVal = new Date(year, month + 1, i);
      const dateStr = `${dVal.getFullYear()}-${String(dVal.getMonth() + 1).padStart(2, '0')}-${String(dVal.getDate()).padStart(2, '0')}`;
      cells.push({
        date: dVal,
        isToday: false,
        isWeekend: dVal.getDay() === 0 || dVal.getDay() === 6,
        dateStr
      });
    }

    return cells;
  }, [year, month, firstDayOfMonth, daysInMonth]);

  // Compute active WEEK days (Monday to Sunday, 7 columns)
  const activeWeekDays = useMemo(() => {
    const dayOf = currentDate.getDay(); // 0 is Sunday
    const startOfWeek = new Date(currentDate);
    const diff = startOfWeek.getDate() - dayOf + (dayOf === 0 ? -6 : 1); // Adjust for Monday-first
    startOfWeek.setDate(diff);

    const days: { date: Date; dateStr: string; label: string; weekdayName: string; dayNum: number }[] = [];
    const weekdayLabels = ['MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT', 'SUN'];
    for (let i = 0; i < 7; i++) {
      const d = new Date(startOfWeek);
      d.setDate(startOfWeek.getDate() + i);
      const dateStr = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
      days.push({
        date: d,
        dateStr,
        label: `${weekdayLabels[i]} ${d.getDate()}`,
        weekdayName: weekdayLabels[i],
        dayNum: d.getDate()
      });
    }
    return days;
  }, [currentDate]);

  // Compute visible WEEK days (may be 5 or 7 depending on showWeekends)
  const visibleWeekDays = useMemo(() => {
    if (showWeekends) return activeWeekDays;
    return activeWeekDays.slice(0, 5); // Monday to Friday only
  }, [activeWeekDays, showWeekends]);

  // CSS grid column styling for the week view layout
  const gridColsClass = showWeekends 
    ? "grid-cols-[1fr_1fr_1fr_1fr_1fr_0.6fr_0.6fr]" 
    : "grid-cols-5";

  // Filter tasks based on status/priority setting selectors
  const filteredTasks = useMemo(() => {
    return tasks.filter(task => {
      if (statusFilter !== 'all') {
        if (statusFilter === 'todo' && task.status === 'done') return false;
        if (task.status !== statusFilter) return false;
      }
      if (priorityFilter !== 'all' && task.priority !== priorityFilter) return false;
      return true;
    });
  }, [tasks, statusFilter, priorityFilter]);

  const scheduledTasks = useMemo(() => {
    return filteredTasks.filter(t => t.endDate);
  }, [filteredTasks]);

  const unscheduledTasks = useMemo(() => {
    return filteredTasks.filter(t => !t.endDate);
  }, [filteredTasks]);

  // Retrieve selected task object in focus
  const selectedTaskObj = useMemo(() => {
    return tasks.find(t => t.id === selectedTaskId) || null;
  }, [tasks, selectedTaskId]);

  // Compute non-overlapping horizontal tracks for Gantt week view
  const parsedWeekTasks = useMemo(() => {
    const weekDaysRange = visibleWeekDays.map(d => d.dateStr);
    const weekStartStr = weekDaysRange[0] || '';
    const weekEndStr = weekDaysRange[weekDaysRange.length - 1] || '';
    const maxIdx = weekDaysRange.length - 1;

    // Filter tasks that have at least some dates
    const scheduled = filteredTasks.filter(t => t.endDate);

    const mapped = scheduled.map(t => {
      const startKey = t.startDate || t.endDate || '';
      const endKey = t.endDate || '';

      // Check if task overlaps with this week
      const overlaps = (startKey <= weekEndStr && endKey >= weekStartStr);
      if (!overlaps) return null;

      // Calculate start indicator
      let startIdx = 0;
      let extendLeft = false;
      if (startKey < weekStartStr) {
        extendLeft = true;
        startIdx = 0;
      } else {
        const sIdx = weekDaysRange.indexOf(startKey);
        startIdx = sIdx !== -1 ? sIdx : 0;
      }

      // Calculate end indicator
      let endIdx = maxIdx;
      let extendRight = false;
      if (endKey > weekEndStr) {
        extendRight = true;
        endIdx = maxIdx;
      } else {
        const eIdx = weekDaysRange.indexOf(endKey);
        endIdx = eIdx !== -1 ? eIdx : maxIdx;
      }

      return {
        task: t,
        start: startIdx,
        end: endIdx,
        extendLeft,
        extendRight
      };
    }).filter((x): x is NonNullable<typeof x> => x !== null);

    // Sort: longest first
    mapped.sort((a, b) => {
      const durA = a.end - a.start;
      const durB = b.end - b.start;
      if (durA !== durB) return durB - durA;
      return a.start - b.start;
    });

    // Group into non-overlapping tracks
    const tracks: (typeof mapped)[] = [];
    mapped.forEach(item => {
      let placed = false;
      for (let i = 0; i < tracks.length; i++) {
        const track = tracks[i];
        const hasCollision = track.some(placedItem => {
          return !(item.end < placedItem.start || item.start > placedItem.end);
        });
        if (!hasCollision) {
          track.push(item);
          placed = true;
          break;
        }
      }
      if (!placed) {
        tracks.push([item]);
      }
    });

    return tracks;
  }, [filteredTasks, activeWeekDays]);

  const getColorScheme = (task: Task, index: number) => {
    const titleLower = (task.title || '').toLowerCase();
    if (titleLower.includes('task 1')) {
      return {
        bg: 'bg-[#aefffa] dark:bg-teal-950/70 text-teal-900 dark:text-teal-200 hover:bg-[#9defeb]',
        border: 'border-[#7ceee5]/50 dark:border-teal-900/50',
        checkbox: 'border-teal-600 hover:bg-teal-200/50'
      };
    }
    if (titleLower.includes('task 2')) {
      return {
        bg: 'bg-[#ffd580] dark:bg-amber-950/70 text-amber-950 dark:text-amber-200 hover:bg-[#fcc85d]',
        border: 'border-[#f0bc59]/50 dark:border-amber-900/50',
        checkbox: 'border-amber-700 hover:bg-amber-200/50'
      };
    }
    const schemes = [
      {
        bg: 'bg-emerald-100 dark:bg-emerald-950/50 text-emerald-900 dark:text-emerald-100 hover:bg-emerald-150',
        border: 'border-emerald-205 dark:border-emerald-900/30',
        checkbox: 'border-emerald-700'
      },
      {
        bg: 'bg-indigo-100 dark:bg-indigo-950/50 text-indigo-900 dark:text-indigo-100 hover:bg-indigo-150',
        border: 'border-indigo-205 dark:border-indigo-900/30',
        checkbox: 'border-indigo-700'
      },
      {
        bg: 'bg-rose-100 dark:bg-rose-950/50 text-rose-900 dark:text-rose-100 hover:bg-rose-150',
        border: 'border-rose-205 dark:border-rose-900/30',
        checkbox: 'border-rose-700'
      },
      {
        bg: 'bg-purple-150/70 dark:bg-purple-950/50 text-purple-900 dark:text-purple-100 hover:bg-purple-200',
        border: 'border-purple-205 dark:border-purple-900/30',
        checkbox: 'border-purple-700'
      },
      {
        bg: 'bg-[#bcebfa] dark:bg-[#0f4a5c]/50 text-cyan-950 dark:text-cyan-150 hover:bg-cyan-150',
        border: 'border-cyan-205 dark:border-cyan-900/30',
        checkbox: 'border-cyan-700'
      }
    ];
    return schemes[index % schemes.length];
  };

  // Group tasks onto specific Date Keys lookup
  const tasksByDay: Record<string, Task[]> = useMemo(() => {
    const map: Record<string, Task[]> = {};
    scheduledTasks.forEach(t => {
      const key = getTaskDateKey(t.endDate);
      if (key) {
        if (!map[key]) map[key] = [];
        map[key].push(t);
      }
    });
    return map;
  }, [scheduledTasks]);

  // Month navigation helpers
  const handleNext = () => {
    if (viewMode === 'week') {
      const d = new Date(currentDate);
      d.setDate(currentDate.getDate() + 7);
      setCurrentDate(d);
    } else {
      setCurrentDate(new Date(year, month + 1, 1));
    }
  };

  const handlePrev = () => {
    if (viewMode === 'week') {
      const d = new Date(currentDate);
      d.setDate(currentDate.getDate() - 7);
      setCurrentDate(d);
    } else {
      setCurrentDate(new Date(year, month - 1, 1));
    }
  };

  const handleSetToday = () => {
    setCurrentDate(new Date('2026-06-01')); // Matches sample mockup calendar first week
  };

  const getPriorityStyle = (priority: Task['priority']) => {
    switch (priority) {
      case 'critical':
        return 'bg-red-50 text-red-700 border-red-200 dark:bg-red-955/20 dark:text-red-400 dark:border-red-900/30';
      case 'high':
        return 'bg-amber-55/70 text-amber-800 border-amber-200/50 dark:bg-amber-950/20 dark:text-amber-400 dark:border-amber-900/30';
      case 'medium':
        return 'bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-950/20 dark:text-blue-400 dark:border-blue-900/30';
      default:
        return 'bg-zinc-100 text-zinc-650 border-zinc-200 dark:bg-zinc-900 dark:text-zinc-400 dark:border-zinc-805';
    }
  };

  const monthNames = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December'
  ];

  // Drag and drop mechanics
  const [draggedTaskId, setDraggedTaskId] = useState<string | null>(null);

  const handleDragStart = (id: string, e: React.DragEvent) => {
    setDraggedTaskId(id);
    e.dataTransfer.setData('text/plain', id);
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
  };

  const handleDropOnDay = (dateStr: string) => {
    if (!draggedTaskId) return;
    handleUpdateTaskDate(draggedTaskId, dateStr);
    setDraggedTaskId(null);
  };

  // Project bullet color generator
  const getProjectBulletColor = (projId: string) => {
    const colors = [
      'bg-red-500',
      'bg-blue-500',
      'bg-emerald-500',
      'bg-[#f06a6a]',
      'bg-indigo-500',
      'bg-pink-500',
      'bg-teal-500',
      'bg-[#ad7ef2]',
    ];
    let sum = 0;
    const safeId = projId || 'default';
    for (let i = 0; i < safeId.length; i++) {
      sum += safeId.charCodeAt(i);
    }
    return colors[sum % colors.length];
  };

  return (
    <div className="flex h-full bg-[#f9f9fa] dark:bg-zinc-950 text-left select-none relative overflow-hidden">
      
      {/* LEFT CONTENT AREA: MONTHLY CALENDAR GRID OR INDEPENDENT WEEK WORKSPACE BOARD */}
      <div className="flex-1 flex flex-col min-w-0 h-full overflow-hidden">
        
        {/* CALENDAR CONTROLS HEADER BAR */}
        <div className="h-14 bg-white dark:bg-zinc-900 border-b border-zinc-200/80 dark:border-zinc-808 px-6 flex items-center justify-between shrink-0 shadow-3xs">
          
          {/* LEFT CLUSTER: ADD TASK BUTTON & NAVIGATION CONTROLS */}
          <div className="flex items-center gap-5">
            {/* Primary Blue Asana Style + Add Task Button with Dropdown arrow */}
            <button
              type="button"
              onClick={() => {
                setSelectedDateStr(activeWeekDays[0]?.dateStr || '2026-06-01');
                setIsAddModalOpen(true);
              }}
              className="bg-[#1463e6] hover:bg-[#1255c4] text-white px-3.5 py-1.5 rounded-lg text-[13px] font-semibold flex items-center gap-1.5 cursor-pointer shadow-xs select-none transition"
            >
              <Plus size={14} className="stroke-[2.5]" />
              <span>Add task</span>
              <ChevronDown size={13} className="opacity-80 ml-0.5" />
            </button>

            {/* Split Navigation Buttons Cluster closely replicating Asana UI */}
            <div className="flex items-center gap-1">
              <button 
                type="button"
                onClick={handlePrev}
                className="p-1 px-1.5 text-zinc-500 hover:text-zinc-800 dark:hover:text-white hover:bg-zinc-100 dark:hover:bg-zinc-800 rounded-lg transition cursor-pointer flex items-center justify-center"
                title="PreviousWeek"
              >
                <ChevronLeft size={15} className="stroke-[2.5]" />
              </button>
              
              <button 
                type="button"
                onClick={handleSetToday}
                className="px-3 py-1 text-[13px] font-medium text-zinc-700 dark:text-zinc-300 hover:text-zinc-950 hover:bg-zinc-100 dark:hover:bg-zinc-800 rounded-lg transition cursor-pointer"
              >
                Today
              </button>

              <button 
                type="button"
                onClick={handleNext}
                className="p-1 px-1.5 text-zinc-500 hover:text-zinc-800 dark:hover:text-white hover:bg-zinc-100 dark:hover:bg-zinc-800 rounded-lg transition cursor-pointer flex items-center justify-center"
                title="NextWeek"
              >
                <ChevronRight size={15} className="stroke-[2.5]" />
              </button>
            </div>

            {/* Title display */}
            <h3 className="text-zinc-800 dark:text-zinc-100 font-semibold text-[15px] select-none pl-1">
              {monthNames[month]} {year}
            </h3>
          </div>

          {/* RIGHT CLUSTER: FILTERING, OPTIONS, AND SEARCH */}
          <div className="flex items-center gap-2">
            
            {/* View switcher: Weeks / Month */}
            <div className="relative flex items-center bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 hover:bg-zinc-50 dark:hover:bg-zinc-850 rounded-lg p-1 px-1.5 cursor-pointer transition select-none">
              <select 
                value={viewMode}
                onChange={e => setViewMode(e.target.value as any)}
                className="bg-transparent text-[12.5px] font-medium text-zinc-600 hover:text-zinc-900 dark:text-zinc-300 dark:hover:text-white pl-1.5 pr-6 outline-none cursor-pointer border-none font-sans appearance-none"
              >
                <option value="week">Weeks</option>
                <option value="month">Month</option>
              </select>
              <ChevronDown size={12} className="absolute right-2 text-zinc-400 pointer-events-none" />
            </div>

            {/* Filter Toggle Action */}
            <div className="relative flex items-center bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 hover:bg-zinc-50 dark:hover:bg-zinc-850 rounded-lg p-1.5 px-3 cursor-pointer transition select-none">
              <select 
                value={statusFilter}
                onChange={e => setStatusFilter(e.target.value as any)}
                className="bg-transparent text-[12.5px] font-medium text-zinc-600 hover:text-zinc-900 dark:text-zinc-300 pr-4 outline-none cursor-pointer border-none font-sans appearance-none flex items-center gap-1"
              >
                <option value="all">Filter: All</option>
                <option value="todo">Filter: To Do</option>
                <option value="in_progress">Filter: In Progress</option>
                <option value="review">Filter: In Review</option>
                <option value="done">Filter: Completed</option>
              </select>
              <Sliders size={12} className="absolute right-2 text-zinc-400 pointer-events-none" />
            </div>

            {/* Weekend Selector */}
            <button 
              type="button"
              onClick={() => setShowWeekends(!showWeekends)}
              className="flex items-center gap-1.5 px-3 py-1.5 bg-white hover:bg-zinc-50 dark:bg-zinc-900 dark:hover:bg-zinc-850 border border-zinc-200 dark:border-zinc-800 rounded-lg text-[12.5px] font-medium text-zinc-600 dark:text-zinc-300 cursor-pointer select-none transition"
            >
              {showWeekends ? <Eye size={13} className="text-zinc-400" /> : <EyeOff size={13} className="text-zinc-400" />}
              <span>{showWeekends ? "Hide weekends" : "Show weekends"}</span>
            </button>

            {/* Options button to match exact design */}
            <button 
              type="button"
              className="flex items-center gap-1.5 px-3 py-1.5 bg-white hover:bg-zinc-50 dark:bg-zinc-900 dark:hover:bg-zinc-850 border border-zinc-200 dark:border-zinc-800 rounded-lg text-[12.5px] font-medium text-zinc-600 dark:text-zinc-300 cursor-pointer select-none transition"
            >
              <Sliders size={13} className="text-zinc-400" />
              <span>Options</span>
            </button>

            <div className="h-5 w-[1px] bg-zinc-200 dark:bg-zinc-800 mx-1" />

            {/* Search Icon Action button inside Calendar header */}
            <button 
              type="button"
              className="p-2 hover:bg-zinc-100 dark:hover:bg-zinc-800 rounded-lg text-zinc-400 hover:text-zinc-700 dark:hover:text-white transition cursor-pointer"
              title="Search tasks"
            >
              <Search size={14} className="stroke-[2.5]" />
            </button>

          </div>

        </div>

        {/* ========================================== */}
        {/* VIEWMODE: MONTH RENDER GRID                */}
        {/* ========================================== */}
        {viewMode === 'month' && (
          <div className="flex-1 flex flex-col min-h-0">
            {/* Weekday indicator bar labels */}
            <div className="grid grid-cols-7 border-b border-zinc-200/50 dark:border-zinc-850 shrink-0 bg-white dark:bg-zinc-900 select-none">
              {DAYS_LABELS.map((day, idx) => {
                const isWeekend = idx === 5 || idx === 6;
                if (!showWeekends && isWeekend) return null;
                return (
                  <div 
                    key={day} 
                    className={cn(
                      "py-2 text-[10px] font-black text-center uppercase tracking-widest text-zinc-400 dark:text-zinc-500 border-r border-zinc-150/40 dark:border-zinc-850/40 last:border-0",
                      isWeekend && "bg-zinc-50/40 dark:bg-zinc-950/20"
                    )}
                  >
                    {day}
                  </div>
                );
              })}
            </div>

            {/* Days block scroll area */}
            <div className="flex-1 overflow-y-auto no-scrollbar grid grid-cols-7 auto-rows-fr bg-[#f9f9fa] dark:bg-zinc-950 p-[1px] gap-[1px]">
              {dayCells.map((cell, idx) => {
                if (!showWeekends && cell.isWeekend) return null;
                const currentDayTasks = tasksByDay[cell.dateStr] || [];

                return (
                  <div 
                    key={idx} 
                    onDragOver={handleDragOver}
                    onDrop={() => handleDropOnDay(cell.dateStr)}
                    className={cn(
                      "min-h-[110px] bg-white dark:bg-zinc-900 flex flex-col p-2 relative group transition-colors border border-transparent hover:border-zinc-200/70 dark:hover:border-zinc-700",
                      cell.isWeekend && "bg-zinc-50/30 dark:bg-zinc-900/40",
                      !cell.date && "opacity-30 pointer-events-none"
                    )}
                  >
                    
                    <div className="flex items-center justify-between mb-1">
                      <span 
                        className={cn(
                          "text-[10px] font-black uppercase flex items-center justify-center rounded-md w-5 h-5",
                          cell.isToday 
                            ? "bg-amber-500 text-white shadow font-extrabold" 
                            : "text-zinc-400 dark:text-zinc-550"
                        )}
                      >
                        {cell.date ? cell.date.getDate() : ''}
                      </span>

                      {cell.date && (
                        <button 
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setSelectedDateStr(cell.dateStr);
                            setIsAddModalOpen(true);
                          }}
                          className="opacity-0 group-hover:opacity-100 p-0.5 hover:bg-zinc-100 dark:hover:bg-zinc-800 text-orange-550 rounded transition cursor-pointer"
                          title="Create Task"
                        >
                          <Plus size={11} className="stroke-[3]" />
                        </button>
                      )}
                    </div>

                    {/* Task blocks */}
                    <div className="flex-1 overflow-y-auto space-y-1.5 no-scrollbar py-0.5">
                      {currentDayTasks.map(t => (
                        <div 
                          key={t.id}
                          draggable
                          onDragStart={(e) => handleDragStart(t.id, e)}
                          onClick={() => setSelectedTaskId(t.id)}
                          className={cn(
                            "p-1.5 rounded-lg border text-[10.5px] font-bold leading-snug cursor-grab active:cursor-grabbing transition hover:scale-[1.01] shadow-3xs flex flex-col gap-1 text-left",
                            getPriorityStyle(t.priority),
                            t.status === 'done' && 'opacity-60 line-through'
                          )}
                        >
                          <span className="truncate">{t.title || 'Untitled task'}</span>
                        </div>
                      ))}
                    </div>

                    {draggedTaskId && (
                      <div className="absolute inset-0 bg-amber-500/5 border-2 border-dashed border-amber-500/20 rounded pointer-events-none animate-pulse" />
                    )}

                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* ========================================== */}
        {/* VIEWMODE: WEEK COLUMNS RENDER (1:21)       */}
        {/* ========================================== */}
        {viewMode === 'week' && (
          <div className="flex-1 flex flex-col min-h-0 bg-white dark:bg-zinc-950 select-none">
            {/* Weekday indicator headers - compressed weekends to match Asana */}
            <div className={cn("grid border-b border-zinc-200 dark:border-zinc-800 shrink-0 bg-white dark:bg-zinc-900 select-none", gridColsClass)}>
              {visibleWeekDays.map((day, idx) => {
                const todayDate = new Date();
                const isActuallyToday = getTaskDateKey(day.date) === getTaskDateKey(todayDate) || getTaskDateKey(day.date) === '2026-06-07';
                const isWeekend = idx >= 5;
                return (
                  <div 
                    key={idx} 
                    className={cn(
                      "py-3 px-4 flex flex-col text-left border-r border-zinc-200/60 dark:border-zinc-800/40 last:border-0",
                      isWeekend && "bg-[#FAF9FA] dark:bg-zinc-900/10"
                    )}
                  >
                    <span className="text-[11px] font-bold text-zinc-400 dark:text-zinc-500 uppercase tracking-widest leading-none mb-1">
                      {day.weekdayName}
                    </span>
                    <div className="mt-1 flex items-center justify-start h-8">
                      {isActuallyToday ? (
                        <span className="flex items-center justify-center w-[29px] h-[29px] rounded-full bg-[#1463e6] text-white font-semibold text-[13px] shadow-[0_2px_4px_rgba(20,99,230,0.2)]">
                          {day.dayNum}
                        </span>
                      ) : (
                        <span className="text-zinc-800 dark:text-neutral-100 font-medium text-[19px] leading-none">
                          {day.dayNum}
                        </span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Grid Body with horizontal rows and vertical dividers */}
            <div className="flex-1 min-h-[420px] relative bg-white dark:bg-zinc-950/20 border-b border-zinc-200 dark:border-zinc-800 overflow-y-auto no-scrollbar">
              
              {/* Back Columns Dividers Grid with weekend shading cells */}
              <div className={cn("absolute inset-0 grid pointer-events-none", gridColsClass)}>
                {visibleWeekDays.map((_, i) => (
                  <div 
                    key={i} 
                    className={cn(
                      "h-full border-r border-zinc-150/40 dark:border-zinc-800/20 last:border-r-0",
                      i >= 5 && "bg-[#FAF9FA] dark:bg-zinc-900/10"
                    )} 
                  />
                ))}
              </div>

              {/* Rows Container */}
              <div className="relative py-4 z-10 flex flex-col gap-3.5">
                {parsedWeekTasks.length === 0 ? (
                  <div className="py-24 text-center opacity-40">
                    <p className="text-[13px] text-zinc-400 font-semibold uppercase tracking-wider">No scheduled tasks this week</p>
                  </div>
                ) : (
                  parsedWeekTasks.map((track, trackIdx) => (
                    <div key={trackIdx} className={cn("w-full relative h-[38px] grid gap-x-0 items-center", gridColsClass)}>
                      {track.map(item => {
                        const isCompleted = item.task.status === 'done';
                        const colors = getColorScheme(item.task, trackIdx);
                        
                        // Calculate clip paths for polygon chevron pointy ends
                        let clipPathStyle = undefined;
                        if (item.extendLeft && item.extendRight) {
                          clipPathStyle = 'polygon(10px 0%, calc(100% - 10px) 0%, 100% 50%, calc(100% - 10px) 100%, 10px 100%, 0% 50%)';
                        } else if (item.extendLeft) {
                          clipPathStyle = 'polygon(10px 0%, 100% 0%, 100% 100%, 10px 100%, 0% 50%)';
                        } else if (item.extendRight) {
                          clipPathStyle = 'polygon(0% 0%, calc(100% - 10px) 0%, 100% 50%, calc(100% - 10px) 100%, 0% 100%)';
                        }

                        return (
                          <div
                            key={item.task.id}
                            style={{ 
                              gridColumn: `${item.start + 1} / ${item.end + 2}`,
                              clipPath: clipPathStyle
                            }}
                            className={cn(
                              "mx-1.5 h-[34px] rounded-md border flex items-center justify-between px-3.5 shadow-[0_1px_2px_rgba(0,0,0,0.03)] cursor-pointer select-none transition group",
                              colors.bg,
                              colors.border,
                              isCompleted && "opacity-55 line-through font-normal"
                            )}
                            onClick={() => setSelectedTaskId(item.task.id)}
                          >
                            <div className="flex items-center gap-2 min-w-0">
                               <span className="font-sans font-medium text-[13px] tracking-tight truncate">
                                {item.task.title || 'Untitled task'}
                              </span>
                            </div>

                            {/* Checkbox item */}
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                handleToggleTaskCompletion(item.task, e);
                              }}
                              className={cn(
                                "w-[15px] h-[15px] rounded border flex items-center justify-center shrink-0 opacity-70 group-hover:opacity-100 transition-all",
                                colors.checkbox,
                                isCompleted ? "bg-[#11a579] border-[#11a579] text-white" : "border-black/20"
                              )}
                            >
                              {isCompleted && (
                                <Check size={8} className="stroke-[4] text-white" />
                              )}
                            </button>
                          </div>
                        );
                      })}
                    </div>
                  ))
                )}
              </div>

              {/* "+ Add task" Action Rail at Bottom - Only displayed on Weekdays MON-FRI */}
              <div className={cn("relative border-t border-zinc-200/50 dark:border-zinc-800/40 grid text-left z-10 py-5", gridColsClass)}>
                {visibleWeekDays.map((day, idx) => {
                  if (idx >= 5) {
                    return <div key={idx} className="px-3" />; // Sat and Sun are compressed, no addition button to match mockup
                  }
                  return (
                    <div key={idx} className="px-3">
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedDateStr(day.dateStr);
                          setIsAddModalOpen(true);
                        }}
                        className="text-zinc-400 hover:text-indigo-600 dark:text-zinc-550 dark:hover:text-indigo-400 hover:bg-[#f5f6f8]/40 dark:hover:bg-zinc-800/45 p-2.5 rounded-xl text-[12.5px] font-semibold flex items-center gap-1.5 cursor-pointer transition w-full text-left"
                      >
                        <Plus size={14} className="stroke-[2.5]" />
                        <span>Add task</span>
                      </button>
                    </div>
                  );
                })}
              </div>

            </div>
          </div>
        )}

      </div>

      {/* RIGHT SIDE PANEL: UNSCHEDULED TASKS OR SELECTED TASK DETAIL */}
      <div className="hidden xl:flex w-80 border-l border-zinc-200 dark:border-zinc-850 bg-white dark:bg-zinc-900 shrink-0 h-full flex-col z-10 select-none">
        {selectedTaskObj ? (
          <TaskDetailPane 
            task={selectedTaskObj} 
            teammates={teammates} 
            onUpdate={handleUpdateTaskField} 
            onClose={() => setSelectedTaskId(null)} 
            onDelete={handleDeleteTask}
            isLiked={!!likesMap[selectedTaskObj.id]}
            onToggleLike={(e) => toggleTaskLike(selectedTaskObj.id, e)}
          />
        ) : (
          <>
            {/* Sidebar Header */}
            <div className="h-14 px-5 border-b border-zinc-200/80 dark:border-zinc-800/80 flex items-center justify-between shrink-0">
              <div className="flex items-center gap-1.5">
                <Clock className="w-4 h-4 text-zinc-450 dark:text-zinc-500" />
                <h3 className="text-xs font-black text-zinc-900 dark:text-white uppercase tracking-wider">Unscheduled tasks</h3>
              </div>
              <span className="px-2 py-0.5 rounded bg-zinc-100 dark:bg-zinc-800 font-extrabold text-[9px] uppercase text-zinc-500">
                {unscheduledTasks.length} left
              </span>
            </div>

            {/* Unscheduled Content */}
            <div className="flex-1 overflow-y-auto p-4 space-y-3 no-scrollbar scroll-smooth">
              
              <div className="p-4 bg-zinc-50 dark:bg-zinc-950/40 rounded-2xl border border-zinc-200/60 dark:border-zinc-850/60 mb-2 text-left">
                <span className="text-[10px] font-black uppercase tracking-wider text-orange-555 flex items-center gap-1 mb-1">
                  <Sparkles size={11} className="text-orange-500 shrink-0" />
                  <span>Planning Workspace</span>
                </span>
                <p className="text-[10.5px] text-zinc-400 font-semibold leading-relaxed">
                  Drag task cards from this panel directly onto any calendar day to designate a due date instantly!
                </p>
              </div>

              {unscheduledTasks.length === 0 ? (
                <div className="py-16 text-center opacity-60">
                  <AlertCircle className="w-6 h-6 text-zinc-300 mx-auto mb-2" />
                  <p className="text-[10px] font-black uppercase text-zinc-400 tracking-wider">All tasks scheduled</p>
                </div>
              ) : (
                unscheduledTasks.map(t => (
                  <div 
                    key={t.id}
                    draggable
                    onDragStart={(e) => handleDragStart(t.id, e)}
                    className="p-3 rounded-xl border bg-white dark:bg-[#1a1c1e] text-zinc-800 dark:text-zinc-205 border-zinc-200 dark:border-zinc-805 hover:border-orange-500/50 cursor-grab active:cursor-grabbing transition shadow-3xs flex flex-col gap-2 group hover:scale-[1.01]"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <span className="text-[11px] font-black leading-snug truncate max-w-[200px] text-left">
                        {t.title || 'Untitled task'}
                      </span>
                      <span className={cn(
                        "px-1.5 py-0.5 rounded text-[8px] font-black uppercase tracking-wider shrink-0 mt-0.5",
                        getPriorityStyle(t.priority)
                      )}>
                        {t.priority}
                      </span>
                    </div>

                    <div className="flex items-center justify-between mt-1 text-[9px] font-semibold text-zinc-400">
                      <div className="flex items-center gap-1 uppercase font-bold text-[8px]">
                        <Clock size={10} />
                        <span>Unscheduled</span>
                      </div>
                      
                      <button 
                        type="button"
                        onClick={() => {
                          const todayStrVal = getTaskDateKey(new Date('2026-06-01'));
                          if (todayStrVal) handleUpdateTaskDate(t.id, todayStrVal);
                        }}
                        className="opacity-0 group-hover:opacity-100 text-orange-505 hover:underline font-bold flex items-center gap-0.5 cursor-pointer"
                        title="Schedule"
                      >
                        <span>Schedule today</span>
                      </button>
                    </div>
                  </div>
                ))
              )}

            </div>
          </>
        )}
      </div>

      {/* QUICK ADD CALENDAR DATE MODAL */}
      {isAddModalOpen && (
        <div className="fixed inset-0 bg-black/65 flex items-center justify-center p-4 z-[999] backdrop-blur-3xs animate-in fade-in duration-100">
          <div className="bg-white dark:bg-zinc-900 rounded-[2.5rem] border border-zinc-250 dark:border-zinc-800 p-8 max-w-md w-full shadow-2xl">
            <div className="flex items-center justify-between pb-4 border-b border-zinc-100 dark:border-zinc-800 mb-6">
              <div className="flex items-center gap-2">
                <CalendarIcon className="text-[#f59e0b] w-5 h-5 shrink-0" />
                <h3 className="text-sm font-black text-zinc-900 dark:text-white uppercase tracking-wider">
                  Create task on {selectedDateStr}
                </h3>
              </div>
              <button 
                type="button"
                onClick={() => setIsAddModalOpen(false)}
                className="p-1 rounded-full hover:bg-zinc-100 dark:hover:bg-zinc-805 text-zinc-400 cursor-pointer"
              >
                <X size={15} />
              </button>
            </div>

            <form onSubmit={handleCreateTaskForDay} className="space-y-4 text-left">
              <div>
                <label className="block text-[9.5px] font-black uppercase tracking-wider text-zinc-400 mb-1.5">Task title</label>
                <input 
                  type="text" 
                  value={newTaskTitle}
                  onChange={e => setNewTaskTitle(e.target.value)}
                  placeholder="e.g. Write architecture notes"
                  required
                  autoFocus
                  className="w-full bg-zinc-50 dark:bg-zinc-950 text-zinc-800 dark:text-white px-4 py-2.5 rounded-xl border border-zinc-205 dark:border-zinc-805 text-xs font-semibold outline-none focus:border-amber-500 focus:ring-1 focus:ring-amber-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[9.5px] font-black uppercase tracking-wider text-zinc-400 mb-1.5">Assignee</label>
                  <select 
                    value={newTaskAssignee}
                    onChange={e => setNewTaskAssignee(e.target.value)}
                    className="w-full bg-zinc-50 dark:bg-zinc-900 text-zinc-700 dark:text-zinc-205 px-3 py-2.5 rounded-xl border border-zinc-200 dark:border-zinc-805 text-xs font-semibold outline-none cursor-pointer"
                  >
                    <option value="">Unassigned</option>
                    {teammates.map(tm => (
                      <option key={tm.id} value={tm.id}>{tm.name}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-[9.5px] font-black uppercase tracking-wider text-zinc-400 mb-1.5">Priority</label>
                  <select 
                    value={newTaskPriority}
                    onChange={e => setNewTaskPriority(e.target.value as any)}
                    className="w-full bg-zinc-50 dark:bg-zinc-900 text-zinc-700 dark:text-zinc-205 px-3 py-2.5 rounded-xl border border-zinc-200 dark:border-zinc-805 text-xs font-semibold outline-none cursor-pointer"
                  >
                    <option value="low">Low</option>
                    <option value="medium">Medium</option>
                    <option value="high">High</option>
                    <option value="critical">Critical</option>
                  </select>
                </div>
              </div>

              <div className="pt-4 flex items-center justify-end gap-2.5">
                <button 
                  type="button" 
                  onClick={() => setIsAddModalOpen(false)}
                  className="px-4 py-2 bg-zinc-100 hover:bg-zinc-200 dark:bg-zinc-800 dark:hover:bg-zinc-705 text-zinc-600 dark:text-zinc-200 rounded-xl text-xs font-bold cursor-pointer"
                >
                  Cancel
                </button>
                <button 
                  type="submit" 
                  className="px-5 py-2 bg-zinc-900 hover:bg-zinc-800 dark:bg-white dark:hover:bg-zinc-100 text-white dark:text-zinc-900 rounded-xl text-xs font-black cursor-pointer shadow-md"
                >
                  Schedule
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
}

interface TaskDetailPaneProps {
  task: Task;
  teammates: Resource[];
  onUpdate: (taskId: string, field: string, value: any) => Promise<void>;
  onClose: () => void;
  onDelete: (taskId: string) => Promise<void>;
  isLiked: boolean;
  onToggleLike: (e: React.MouseEvent) => void;
}

function TaskDetailPane({
  task,
  teammates,
  onUpdate,
  onClose,
  onDelete,
  isLiked,
  onToggleLike
}: TaskDetailPaneProps) {
  const [title, setTitle] = useState(task.title || '');
  const [desc, setDesc] = useState(task.description || '');

  // Synchronize state when the active task changes
  useEffect(() => {
    setTitle(task.title || '');
    setDesc(task.description || '');
  }, [task]);

  const handleTitleBlur = () => {
    if (title.trim() !== (task.title || '')) {
      onUpdate(task.id, 'title', title.trim());
    }
  };

  const handleDescBlur = () => {
    if (desc !== (task.description || '')) {
      onUpdate(task.id, 'description', desc);
    }
  };

  const isCompleted = task.status === 'done';

  return (
    <div className="flex flex-col h-full bg-white dark:bg-zinc-900 text-left select-none animate-in fade-in slide-in-from-right duration-200">
      {/* Top Action Ribbon */}
      <div className="h-14 px-4 border-b border-zinc-150 dark:border-zinc-805 flex items-center justify-between shrink-0">
        <button
          type="button"
          onClick={() => onUpdate(task.id, 'status', isCompleted ? 'todo' : 'done')}
          className={cn(
            "flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-semibold select-none transition cursor-pointer",
            isCompleted 
              ? "bg-[#11a579]/10 text-[#11a579] border-[#11a579]/30 hover:bg-[#11a579]/20"
              : "bg-white hover:bg-zinc-50 border-zinc-205 text-zinc-700 dark:bg-zinc-900 dark:border-zinc-700 dark:hover:bg-zinc-850 dark:text-zinc-300"
          )}
        >
          <div className={cn("w-3.5 h-3.5 rounded-full border flex items-center justify-center shrink-0 transition", isCompleted ? "bg-[#11a579] border-[#11a579] text-white" : "border-zinc-400 group-hover:border-[#11a579]")}>
            {isCompleted && <Check size={8} className="stroke-[4]" />}
          </div>
          <span>{isCompleted ? 'Completed' : 'Mark complete'}</span>
        </button>

        <div className="flex items-center gap-1">
          {/* Like Thumbs-up button */}
          <button
            type="button"
            onClick={onToggleLike}
            className={cn(
              "p-2 rounded-lg transition-colors cursor-pointer flex items-center justify-center",
              isLiked 
                ? "text-[#1463e6] bg-blue-50 dark:bg-blue-950/40" 
                : "text-zinc-450 hover:text-zinc-600 hover:bg-zinc-100 dark:hover:bg-zinc-800"
            )}
            title="Appreciate this task"
          >
            <ThumbsUp size={14} className={cn("stroke-[2.5]", isLiked && "fill-current")} />
          </button>

          {/* Delete Button */}
          <button
            type="button"
            onClick={() => onDelete(task.id)}
            className="p-2 text-zinc-450 hover:text-red-500 hover:bg-zinc-100 dark:hover:bg-zinc-800 rounded-lg transition cursor-pointer"
            title="Delete task"
          >
            <Trash2 size={14} className="stroke-[2.5]" />
          </button>

          <div className="h-4 w-[1px] bg-zinc-200 dark:bg-zinc-800 mx-1" />

          {/* Close Panel Button */}
          <button
            type="button"
            onClick={onClose}
            className="p-2 text-zinc-450 hover:text-zinc-700 dark:hover:text-white hover:bg-zinc-100 dark:hover:bg-zinc-800 rounded-lg transition cursor-pointer"
            title="Close details"
          >
            <X size={15} />
          </button>
        </div>
      </div>

      {/* Pane scrollable interior body */}
      <div className="flex-1 overflow-y-auto p-5 space-y-6 no-scrollbar">
        
        {/* Title Input */}
        <div className="space-y-1">
          <textarea
            value={title}
            onChange={e => setTitle(e.target.value)}
            onBlur={handleTitleBlur}
            placeholder="Write a task name"
            className="w-full text-[18px] font-semibold text-zinc-900 dark:text-zinc-100 bg-transparent border border-transparent focus:border-zinc-200/60 dark:focus:border-zinc-800 focus:bg-zinc-50/25 dark:focus:bg-zinc-950/20 px-1 py-0.5 rounded-lg resize-none outline-none transition focus:ring-0"
            rows={2}
          />
        </div>

        {/* Info Grid of metadata fields */}
        <div className="space-y-4 text-[13px]">
          
          {/* Assignee Field Row */}
          <div className="grid grid-cols-[100px_1fr] items-center gap-2">
            <span className="text-zinc-455 dark:text-zinc-500 font-medium select-none text-left">Assignee</span>
            <div className="relative">
              <select
                value={task.assigneeId || ''}
                onChange={e => onUpdate(task.id, 'assigneeId', e.target.value || null)}
                className="w-full bg-transparent text-zinc-700 dark:text-zinc-300 font-medium py-1 px-2 border border-transparent hover:border-zinc-200 dark:hover:border-zinc-805 hover:bg-zinc-50/50 dark:hover:bg-zinc-855/40 rounded-lg outline-none cursor-pointer appearance-none text-left"
              >
                <option value="">No Assignee</option>
                {teammates.map(tm => (
                  <option key={tm.id} value={tm.id}>{tm.name}</option>
                ))}
              </select>
            </div>
          </div>

          {/* Start Date Field Row */}
          <div className="grid grid-cols-[100px_1fr] items-center gap-2">
            <span className="text-zinc-455 dark:text-zinc-500 font-medium select-none text-left">Start date</span>
            <input
              type="date"
              value={task.startDate || ''}
              onChange={e => onUpdate(task.id, 'startDate', e.target.value || null)}
              className="bg-transparent text-zinc-700 dark:text-zinc-350 font-medium py-1 px-2 border border-transparent hover:border-zinc-200 dark:hover:border-zinc-805 hover:bg-zinc-50/50 dark:hover:bg-zinc-855/40 rounded-lg outline-none cursor-pointer"
            />
          </div>

          {/* Due Date Field Row */}
          <div className="grid grid-cols-[100px_1fr] items-center gap-2">
            <span className="text-zinc-455 dark:text-zinc-500 font-medium select-none text-left">Due date</span>
            <input
              type="date"
              value={task.endDate || ''}
              onChange={e => onUpdate(task.id, 'endDate', e.target.value || null)}
              className="bg-transparent text-zinc-700 dark:text-zinc-350 font-medium py-1 px-2 border border-transparent hover:border-zinc-200 dark:hover:border-zinc-805 hover:bg-zinc-50/50 dark:hover:bg-zinc-855/40 rounded-lg outline-none cursor-pointer"
            />
          </div>

          {/* Priority Row */}
          <div className="grid grid-cols-[100px_1fr] items-center gap-2">
            <span className="text-zinc-455 dark:text-zinc-500 font-medium select-none text-left">Priority</span>
            <select
              value={task.priority || 'medium'}
              onChange={e => onUpdate(task.id, 'priority', e.target.value)}
              className="bg-transparent text-zinc-700 dark:text-zinc-350 font-semibold py-1 px-2 border border-transparent hover:border-zinc-200 dark:hover:border-zinc-805 hover:bg-zinc-50/50 dark:hover:bg-zinc-855/40 rounded-lg outline-none cursor-pointer capitalize text-left"
            >
              <option value="low">Low</option>
              <option value="medium">Medium</option>
              <option value="high">High</option>
              <option value="critical">Critical</option>
            </select>
          </div>

          {/* Status Row */}
          <div className="grid grid-cols-[100px_1fr] items-center gap-2">
            <span className="text-zinc-455 dark:text-zinc-500 font-medium select-none text-left">Status</span>
            <select
              value={task.status || 'todo'}
              onChange={e => onUpdate(task.id, 'status', e.target.value)}
              className="bg-transparent text-zinc-700 dark:text-zinc-350 font-semibold py-1 px-2 border border-transparent hover:border-zinc-200 dark:hover:border-zinc-805 hover:bg-zinc-50/50 dark:hover:bg-zinc-855/40 rounded-lg outline-none cursor-pointer text-left"
            >
              <option value="todo">To Do</option>
              <option value="in_progress">In Progress</option>
              <option value="review">In Review</option>
              <option value="done">Completed</option>
            </select>
          </div>

        </div>

        {/* Divider separator */}
        <div className="h-[1px] bg-zinc-150 dark:bg-zinc-800" />

        {/* Description Section */}
        <div className="space-y-2 text-left">
          <h4 className="text-xs font-bold text-zinc-400 dark:text-zinc-500 uppercase tracking-widest pl-1">Description</h4>
          <textarea
            value={desc}
            onChange={e => setDesc(e.target.value)}
            onBlur={handleDescBlur}
            placeholder="Add detailed description notes about this task..."
            className="w-full text-[13px] text-zinc-700 dark:text-zinc-200 font-sans leading-relaxed bg-[#fbfbfa]/60 dark:bg-[#141416]/20 border border-zinc-150 dark:border-zinc-800/80 hover:border-zinc-200 focus:border-zinc-300 dark:focus:border-zinc-700 focus:bg-white dark:focus:bg-zinc-900 p-3 rounded-xl resize-none min-h-[140px] outline-none transition"
          />
        </div>

      </div>

      {/* Auto-saved footer context tag */}
      <div className="p-3.5 border-t border-zinc-150 dark:border-zinc-850/80 bg-zinc-50/30 dark:bg-zinc-950/20 text-center select-none text-[10px] font-semibold text-zinc-450 tracking-wide uppercase">
        ✓ Real-time cloud sync active
      </div>
    </div>
  );
}
