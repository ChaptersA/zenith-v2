import { Task } from '../types';
import { db, auth } from '../firebase';
import { doc, updateDoc } from 'firebase/firestore';
import { handleFirestoreError } from '../lib/firebase-errors';
import { ChevronRight, ChevronLeft, LayoutGrid, Check } from 'lucide-react';
import { cn } from '../lib/utils';

interface KanbanBoardProps {
  projectId: string;
  tasks: Task[];
}

export default function KanbanBoard({ projectId, tasks }: KanbanBoardProps) {
  const columns = [
    { id: 'todo', label: 'To do', color: 'bg-zinc-500' },
    { id: 'in_progress', label: 'In progress', color: 'bg-amber-500' },
    { id: 'review', label: 'In review', color: 'bg-blue-500' },
    { id: 'done', label: 'Completed', color: 'bg-emerald-600' },
  ];

  const handleMove = async (taskId: string, currentStatus: string, direction: 'forward' | 'backward') => {
    const statusOrder: any[] = ['todo', 'in_progress', 'review', 'done'];
    const currentIndex = statusOrder.indexOf(currentStatus);
    let nextIndex = direction === 'forward' ? currentIndex + 1 : currentIndex - 1;
    
    if (nextIndex >= 0 && nextIndex < statusOrder.length) {
      const nextStatus = statusOrder[nextIndex];
      try {
        await updateDoc(doc(db, 'projects', projectId, 'tasks', taskId), {
          status: nextStatus,
          progress: nextStatus === 'done' ? 100 : (nextStatus === 'todo' ? 0 : (nextStatus === 'review' ? 90 : 50))
        });
      } catch (err) {
        handleFirestoreError(err, 'update', `projects/${projectId}/tasks/${taskId}`, auth);
      }
    }
  };

  return (
    <div className="flex flex-col h-full bg-slate-50/50 dark:bg-zinc-950/20 font-sans">
      {/* Kanban Header */}
      <div className="px-6 py-4 bg-white dark:bg-zinc-900 border-b border-zinc-200 dark:border-zinc-800">
         <div className="flex items-center gap-2">
            <LayoutGrid size={16} className="text-[#f25c05]" />
            <span className="text-[14px] font-bold text-zinc-800 dark:text-zinc-200 tracking-tight">Board view</span>
         </div>
      </div>

      <div className="flex-1 overflow-x-auto overflow-y-hidden p-6 no-scrollbar">
        <div className="flex gap-4 h-full min-w-max">
          {columns.map((column, colIdx) => {
            const columnTasks = tasks.filter(t => t.status === column.id);
            return (
              <div 
                key={column.id} 
                className="w-72 flex flex-col bg-zinc-100/50 dark:bg-zinc-900/60 rounded-xl border border-zinc-200/60 dark:border-zinc-800/60 shadow-subtle overflow-hidden h-full max-h-[calc(100vh-14rem)]"
              >
                {/* Column Header */}
                <div className="bg-white dark:bg-zinc-900 border-b border-zinc-200/65 dark:border-zinc-800/65 p-3.5 px-4 flex items-center justify-between select-none">
                  <div className="flex items-center gap-2 min-w-0">
                    <span className={cn("w-2 h-2 rounded-full", column.color)} />
                    <h4 className="font-bold text-zinc-800 dark:text-zinc-200 text-[13px] tracking-tight truncate">
                      {column.label}
                    </h4>
                  </div>
                  <span className="text-[10px] font-mono font-bold text-zinc-400 bg-zinc-100 dark:bg-zinc-800 px-2 py-0.5 rounded-full">
                    {columnTasks.length}
                  </span>
                </div>

                {/* Task Cells List */}
                <div className="flex-1 overflow-y-auto p-3 space-y-2.5 no-scrollbar bg-transparent">
                  {columnTasks.length === 0 ? (
                    <div className="py-8 text-center text-zinc-400 dark:text-zinc-650 text-[11px] font-semibold flex flex-col items-center justify-center border border-dashed border-zinc-200 dark:border-zinc-850 rounded-lg">
                      No cards in this stage
                    </div>
                  ) : (
                    columnTasks.map(task => (
                      <div 
                        key={task.id} 
                        className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800/80 rounded-lg shadow-2xs hover:border-[#f25c05] transition duration-150 cursor-pointer relative group/card text-left"
                      >
                        <div className="p-3">
                           <div className="flex justify-between items-start mb-2">
                              <span className={cn(
                                "text-[10px] px-1.5 py-0.5 tracking-tight font-mono font-bold",
                                task.priority === 'high' || task.priority === 'critical' 
                                  ? "bg-rose-50 dark:bg-rose-950/20 text-rose-600 dark:text-rose-400" 
                                  : "bg-zinc-100 dark:bg-zinc-800 text-zinc-550 dark:text-zinc-400"
                              )}>
                                {task.priority ? task.priority.toLowerCase() : 'medium'}
                              </span>
                              <span className="text-[10px] font-mono text-zinc-400 dark:text-zinc-550 font-medium">
                                T{task.sequenceNo || '?'}
                              </span>
                           </div>
                           <h5 className="font-semibold text-[13px] text-zinc-800 dark:text-zinc-200 tracking-tight mb-3 line-clamp-2 leading-snug">
                             {task.title}
                           </h5>
                           
                           <div className="flex items-center justify-between pt-2.5 border-t border-zinc-100/60 dark:border-zinc-800/60">
                              <button 
                                onClick={() => handleMove(task.id, task.status, 'backward')}
                                className={cn(
                                  "p-1.5 rounded hover:bg-zinc-100 dark:hover:bg-zinc-800 text-zinc-450 hover:text-zinc-800 dark:hover:text-zinc-200 transition-all cursor-pointer",
                                  column.id === 'todo' ? "opacity-0 pointer-events-none" : ""
                                )}
                                title="Move status backward"
                              >
                                <ChevronLeft size={13} />
                              </button>
                              
                              <div className="flex items-center gap-2">
                                  <select
                                    value={task.assigneeId || ''}
                                    onChange={async (e) => {
                                      try {
                                        await updateDoc(doc(db, 'projects', projectId, 'tasks', task.id), {
                                          assigneeId: e.target.value || null
                                        });
                                      } catch (err) {
                                        console.error(err);
                                      }
                                    }}
                                    className="text-[10px] font-bold text-zinc-500 bg-transparent outline-none border-none p-0 cursor-pointer text-center select-none"
                                  >
                                    <option value="">-- Assign --</option>
                                    <option value="alice">Alice</option>
                                    <option value="bob">Bob</option>
                                    <option value="charlie">Charlie</option>
                                  </select>
                                 <span className="text-[12px] font-mono font-bold text-[#f25c05]">{task.progress}%</span>
                              </div>

                              <button 
                                onClick={() => handleMove(task.id, task.status, 'forward')}
                                className={cn(
                                  "p-1.5 rounded hover:bg-zinc-100 dark:hover:bg-zinc-800 text-zinc-450 hover:text-zinc-800 dark:hover:text-zinc-200 transition-all cursor-pointer",
                                  column.id === 'done' ? "opacity-0 pointer-events-none" : ""
                                )}
                                title="Move status forward"
                              >
                                <ChevronRight size={13} />
                              </button>
                           </div>
                        </div>
                        {/* Progress bar accent line */}
                        <div className="h-[2px] bg-zinc-120 dark:bg-zinc-800 w-full">
                           <div className="h-full bg-gradient-to-r from-[#f25c05] to-orange-400 transition-all" style={{ width: `${task.progress}%` }} />
                        </div>
                      </div>
                    ))
                  )}
                </div>

              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
