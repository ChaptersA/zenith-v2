import { useState, useMemo, useRef, useEffect } from 'react';
import { useDataStore, useUIStore } from '../../store/useStore';
import { 
  DndContext, 
  closestCorners, 
  KeyboardSensor, 
  PointerSensor, 
  useSensor, 
  useSensors,
  DragEndEvent,
  DragStartEvent,
} from '@dnd-kit/core';
import { 
  SortableContext, 
  sortableKeyboardCoordinates, 
  verticalListSortingStrategy,
  useSortable
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { Task } from '../../types';
import { Plus, Calendar, Check, MoreHorizontal } from 'lucide-react';
import { cn, safeParseISO } from '../../lib/utils';
import { format, isBefore, isToday } from 'date-fns';
import { db } from '../../firebase';
import { updateDoc, doc, addDoc, collection, serverTimestamp } from 'firebase/firestore';

const COLUMNS = [
  { id: 'todo', label: 'Recently assigned' },
  { id: 'in_progress', label: 'Do today' },
  { id: 'review', label: 'Do next week' },
  { id: 'blocked', label: 'Do later' },
];

function TaskCard({ task, onToggleComplete }: { task: Task; onToggleComplete: (t: Task) => void }) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: task.id,
    data: { type: 'Task', task }
  });

  const { selectedProjectId, setSelectedTaskId } = useUIStore();
  const { projects } = useDataStore();
  const currentProject = projects.find(p => p.id === selectedProjectId);
  const projectName = currentProject?.name || "Apiwe's first project";

  const style = {
    transition,
    transform: CSS.Translate.toString(transform),
  };

  const isCompleted = task.status === 'done';

  const isOverdue = useMemo(() => {
    if (!task.endDate || isCompleted) return false;
    try {
      const parsedDate = safeParseISO(task.endDate);
      const mockToday = safeParseISO('2026-06-07');
      return isBefore(parsedDate, mockToday) && !isToday(parsedDate);
    } catch {
      return false;
    }
  }, [task.endDate, isCompleted]);

  const renderDateText = () => {
    if (!task.endDate) return '';
    try {
      const parsedEnd = safeParseISO(task.endDate);
      if (isToday(parsedEnd)) return 'Today';
      
      const formattedStr = format(parsedEnd, 'MMM d');
      if (task.startDate && task.startDate !== task.endDate) {
        const parsedStart = safeParseISO(task.startDate);
        const startFmt = format(parsedStart, 'MMM d');
        // If same month and year, render like "Jun 4 – 8"
        if (parsedStart.getMonth() === parsedEnd.getMonth() && parsedStart.getFullYear() === parsedEnd.getFullYear()) {
          return `${format(parsedStart, 'MMM d')} – ${format(parsedEnd, 'd')}`;
        }
        return `${startFmt} – ${formattedStr}`;
      }
      return formattedStr;
    } catch (e) {
      return '';
    }
  };

  if (isDragging) {
    return (
      <div 
        ref={setNodeRef}
        style={style}
        className="opacity-20 border border-dashed border-zinc-300 dark:border-zinc-800 rounded-xl h-[100px] bg-zinc-50 dark:bg-zinc-900"
      />
    );
  }

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={cn(
        "group p-3.5 bg-white dark:bg-[#1e1f21] border border-zinc-200/90 dark:border-zinc-800 rounded-xl shadow-[0_1px_3px_rgba(0,0,0,0.04)] hover:shadow-md hover:border-zinc-350 dark:hover:border-zinc-700 transition relative flex flex-col gap-2.5 text-left cursor-grab active:cursor-grabbing select-none",
        isCompleted && "opacity-60 bg-zinc-50/50 dark:bg-zinc-900/60"
      )}
      onClick={() => setSelectedTaskId(task.id)}
    >
      <div className="flex items-start gap-2.5">
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onToggleComplete(task);
          }}
          className={cn(
            "w-[18px] h-[18px] rounded-full border flex items-center justify-center shrink-0 mt-0.5 cursor-pointer transition-all duration-150",
            isCompleted 
              ? "bg-[#11a579] border-[#11a579] text-white" 
              : "border-zinc-300 dark:border-zinc-600 bg-white dark:bg-[#1e1f21] text-transparent hover:text-zinc-400 hover:border-zinc-400 dark:hover:border-zinc-500"
          )}
        >
          <Check size={10} className={cn("stroke-[3.5] transition-opacity", isCompleted ? "block" : "opacity-0 group-hover:opacity-100")} />
        </button>

        <div className="flex-1 min-w-0 font-sans" {...attributes} {...listeners}>
          <h3 className={cn(
            "font-medium text-[13px] leading-snug text-neutral-800 dark:text-neutral-100 transition tracking-tight",
            isCompleted && "line-through text-neutral-400 dark:text-neutral-500 font-medium"
          )}>
            {task.title || 'Untitled task'}
          </h3>
        </div>
      </div>

      {projectName && (
        <div className="flex items-center gap-1.5" {...attributes} {...listeners}>
          <div className="flex items-center gap-1.5 px-2 py-0.5 rounded bg-[#f5f6f8] dark:bg-zinc-800/80 border border-neutral-200/5 dark:border-zinc-750/30 text-[11px] font-medium text-neutral-500 dark:text-neutral-400 max-w-full truncate leading-none">
            <span className="w-2.5 h-2.5 rounded-sm bg-neutral-300 dark:bg-neutral-600 shrink-0" />
            <span className="truncate">{projectName}</span>
          </div>
        </div>
      )}

      {task.endDate && (
        <div className="flex items-center text-[11.5px] font-semibold leading-none" {...attributes} {...listeners}>
          <span className={cn(
            isCompleted 
              ? "text-zinc-400 dark:text-zinc-500 font-medium" 
              : isOverdue 
                ? "text-[#e34f32] dark:text-rose-450 font-bold" 
                : "text-[#11a579] dark:text-emerald-400 font-medium"
          )}>
            {renderDateText()}
          </span>
        </div>
      )}
    </div>
  );
}

export default function KanbanView() {
  const { tasks, setTasks } = useDataStore();
  const { selectedProjectId } = useUIStore();
  const [activeTask, setActiveTask] = useState<Task | null>(null);

  // Column-specific inline adding state
  const [addingColumnId, setAddingColumnId] = useState<string | null>(null);
  const [newCardTitle, setNewCardTitle] = useState('');
  const [newCardDate, setNewCardDate] = useState('');

  const composerRef = useRef<HTMLDivElement>(null);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
  );

  const groupedTasks = useMemo(() => {
    return COLUMNS.map(col => {
      const colTasks = tasks.filter(t => {
        if (col.id === 'todo') {
          return t.status === 'todo' || t.status === 'done';
        }
        return t.status === col.id;
      });
      return {
        ...col,
        tasks: colTasks
      };
    });
  }, [tasks]);

  const onDragStart = (event: DragStartEvent) => {
    if (event.active.data.current?.type === 'Task') {
      setActiveTask(event.active.data.current.task);
    }
  };

  const onDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    if (!over) {
      setActiveTask(null);
      return;
    }

    const activeId = active.id;
    const overId = over.id;

    if (activeId === overId) {
      setActiveTask(null);
      return;
    }

    const activeTaskObj = tasks.find(t => t.id === activeId);
    
    let targetColumnId = '';
    const overColumn = COLUMNS.find(c => c.id === overId);
    if (overColumn) {
      targetColumnId = overColumn.id;
    } else {
      const overTask = tasks.find(t => t.id === overId);
      if (overTask) {
        targetColumnId = overTask.status === 'done' ? 'todo' : overTask.status;
      }
    }

    if (activeTaskObj && targetColumnId && selectedProjectId) {
        const updatedTasks = tasks.map(t => 
          t.id === activeId ? { ...t, status: targetColumnId as any } : t
        );
        setTasks(updatedTasks);

        const taskRef = doc(db, 'projects', selectedProjectId, 'tasks', String(activeId));
        updateDoc(taskRef, {
          status: targetColumnId,
          updatedAt: serverTimestamp()
        }).catch(err => {
          console.error("Firestore status move drag error:", err);
        });
    }
    setActiveTask(null);
  };

  const handleToggleComplete = async (task: Task) => {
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
      console.error("Failed completing Board Task inline:", err);
    }
  };

  const handleCommitInlineTask = async (colId: string) => {
    if (!newCardTitle.trim() || !selectedProjectId) {
      setAddingColumnId(null);
      return;
    }
    try {
      const nextSeq = String(tasks.length + 1);
      const chosenDate = newCardDate || new Date().toISOString().split('T')[0];
      await addDoc(collection(db, 'projects', selectedProjectId, 'tasks'), {
        title: newCardTitle.trim(),
        description: '',
        status: colId,
        priority: 'medium',
        progress: 0,
        sequenceNo: nextSeq,
        startDate: new Date().toISOString().split('T')[0],
        endDate: chosenDate,
        predecessorIds: [],
        projectId: selectedProjectId,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp()
      });
      setNewCardTitle('');
      setNewCardDate('');
      setAddingColumnId(null);
    } catch (err) {
      console.error("Error creating inline board card:", err);
    }
  };

  // Close composer when clicking outside
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (composerRef.current && !composerRef.current.contains(event.target as Node)) {
        if (addingColumnId) {
          handleCommitInlineTask(addingColumnId);
        }
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [addingColumnId, newCardTitle, newCardDate]);

  return (
    <div className="h-full bg-white dark:bg-zinc-950 p-6 overflow-x-auto custom-scrollbar select-none">
      <DndContext
        sensors={sensors}
        collisionDetection={closestCorners}
        onDragStart={onDragStart}
        onDragEnd={onDragEnd}
      >
        <div className="flex gap-6 h-full min-w-fit items-start pb-12">
          {groupedTasks.map(column => (
            <div 
              key={column.id}
              className="flex flex-col w-[310px] shrink-0 text-left gap-3.5"
            >
              {/* Column Header */}
              <div className="flex items-center justify-between px-1.5 py-0.5 font-sans">
                <div className="flex items-center gap-2">
                  <h3 className="font-semibold text-[14px] text-zinc-800 dark:text-zinc-150 tracking-tight leading-none">
                    {column.label}
                  </h3>
                  <span className="text-[13px] font-normal text-zinc-400 dark:text-zinc-500">
                    {column.tasks.length}
                  </span>
                </div>
                <button type="button" className="text-zinc-400 hover:text-zinc-650 dark:hover:text-zinc-200 transition cursor-pointer">
                  <MoreHorizontal size={15} />
                </button>
              </div>

              {/* Tasks List container */}
              <div className="flex flex-col gap-3 min-h-[40px] max-h-[66vh] overflow-y-auto custom-scrollbar pr-1.5 pb-2">
                
                {/* Inline Card Input (Composer) */}
                {addingColumnId === column.id && (
                  <div 
                    ref={composerRef}
                    className="p-3.5 bg-white dark:bg-[#1e1f21] border border-zinc-200 dark:border-zinc-800 rounded-xl shadow-[0_1px_3px_rgba(0,0,0,0.06)] flex flex-col gap-3"
                  >
                    <div className="flex items-center gap-2.5">
                      <div className="w-[18px] h-[18px] rounded-full border border-zinc-300 dark:border-zinc-650 bg-transparent shrink-0" />
                      <input 
                        type="text"
                        value={newCardTitle}
                        onChange={e => setNewCardTitle(e.target.value)}
                        onKeyDown={e => {
                          if (e.key === 'Enter') handleCommitInlineTask(column.id);
                          if (e.key === 'Escape') setAddingColumnId(null);
                        }}
                        placeholder="Write a task name"
                        className="bg-transparent text-[13px] font-medium text-neutral-800 dark:text-neutral-100 placeholder:text-neutral-400 outline-none border-none focus:ring-0 flex-1 p-0 leading-normal"
                        autoFocus
                      />
                      <div className="w-1.5 h-1.5 rounded-full bg-indigo-500 shrink-0 mr-1" />
                    </div>
                    
                    <div className="flex items-center justify-between pt-2 border-t border-zinc-100 dark:border-zinc-800/80">
                      <div className="flex items-center gap-2">
                        <div className="relative group/cal cursor-pointer">
                          <label className="flex items-center justify-center w-7 h-7 rounded-full border border-dashed border-zinc-300 dark:border-zinc-700 text-zinc-400 hover:text-indigo-600 hover:border-indigo-150 dark:hover:border-indigo-900 transition-colors pointer-events-auto cursor-pointer">
                            <Calendar size={13} />
                            <input 
                              type="date" 
                              value={newCardDate} 
                              onChange={e => setNewCardDate(e.target.value)}
                              className="absolute inset-0 opacity-0 cursor-pointer w-7 h-7"
                            />
                          </label>
                        </div>
                        {newCardDate && (
                          <span className="text-[11px] bg-emerald-50 dark:bg-emerald-950/20 text-[#11a579] font-semibold px-2 py-0.5 rounded border border-emerald-100/50">
                            {format(safeParseISO(newCardDate), 'MMM d')}
                          </span>
                        )}
                      </div>

                      <div className="flex items-center gap-1.5">
                        <button 
                          type="button" 
                          onClick={() => setAddingColumnId(null)}
                          className="px-2 py-1 hover:bg-zinc-100 dark:hover:bg-zinc-800 rounded text-[11px] font-bold text-zinc-400 cursor-pointer"
                        >
                          Cancel
                        </button>
                        <button 
                          type="button" 
                          onClick={() => handleCommitInlineTask(column.id)}
                          className="px-2.5 py-1 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-[11px] font-bold cursor-pointer transition-colors"
                        >
                          Add
                        </button>
                      </div>
                    </div>
                  </div>
                )}

                <SortableContext 
                  items={column.tasks.map(t => t.id)} 
                  strategy={verticalListSortingStrategy}
                >
                  {column.tasks.map(task => (
                    <TaskCard key={task.id} task={task} onToggleComplete={handleToggleComplete} />
                  ))}
                  
                  {/* Empty Column Placeholder matching Asana design */}
                  {column.tasks.length === 0 && addingColumnId !== column.id && (
                    <button 
                      onClick={() => {
                        setAddingColumnId(column.id);
                        setNewCardTitle('');
                      }}
                      className="w-full py-4 px-3.5 bg-neutral-100/40 hover:bg-neutral-100 dark:bg-zinc-900/10 dark:hover:bg-zinc-900/30 rounded-xl flex items-center gap-2 cursor-pointer transition border border-transparent hover:border-zinc-200/50 dark:hover:border-zinc-805/50 text-neutral-400 hover:text-neutral-600 dark:text-zinc-500 dark:hover:text-zinc-400 text-[13px] font-semibold"
                    >
                      <Plus size={14} className="opacity-70" />
                      <span>Add task</span>
                    </button>
                  )}
                </SortableContext>
              </div>

              {/* Add task button at bottom of columns */}
              <button 
                type="button"
                onClick={() => {
                  setAddingColumnId(column.id);
                  setNewCardTitle('');
                }}
                className="w-fit py-1.5 px-2 bg-transparent text-zinc-400 hover:text-indigo-600 hover:bg-[#f5f6f8]/40 dark:hover:bg-zinc-900 rounded-lg transition text-[12.5px] font-extrabold flex items-center gap-1.5 self-start cursor-pointer mt-0.5"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add task</span>
              </button>
            </div>
          ))}
        </div>
      </DndContext>
    </div>
  );
}
