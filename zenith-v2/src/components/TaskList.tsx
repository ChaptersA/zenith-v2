import { useState } from 'react';
import { Task } from '../types';
import { Plus, Trash2, CheckCircle2, Circle } from 'lucide-react';
import { db } from '../firebase';
import { collection, addDoc, doc, updateDoc, deleteDoc, serverTimestamp } from 'firebase/firestore';
import { cn, safeDate } from '../lib/utils';

interface TaskListProps {
  projectId: string;
  tasks: Task[];
}

export default function TaskList({ projectId, tasks }: TaskListProps) {
  const [isAddingTask, setIsAddingTask] = useState(false);
  const [newTaskTitle, setNewTaskTitle] = useState('');

  const handleAddTask = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTaskTitle) return;

    try {
      await addDoc(collection(db, 'projects', projectId, 'tasks'), {
        title: newTaskTitle,
        status: 'todo',
        priority: 'medium',
        progress: 0,
        sequenceNo: String(tasks.length + 1),
        predecessorIds: [],
        createdAt: serverTimestamp(),
      });
      setNewTaskTitle('');
      setIsAddingTask(false);
    } catch (err) {
      console.error(err);
    }
  };

  const toggleTaskStatus = async (taskId: string, currentStatus: string) => {
    const nextStatus = currentStatus === 'done' ? 'todo' : 'done';
    try {
      await updateDoc(doc(db, 'projects', projectId, 'tasks', taskId), {
        status: nextStatus,
        progress: nextStatus === 'done' ? 100 : 0
      });
    } catch (err) {
      console.error(err);
    }
  };

  const handleDeleteTask = async (taskId: string) => {
    if (!confirm("Delete this task?")) return;
    try {
      await deleteDoc(doc(db, 'projects', projectId, 'tasks', taskId));
    } catch (err) {
      console.error(err);
    }
  };

  const headers = [
    { label: 'STATUS', width: 'w-16' },
    { label: 'TASK NAME', width: 'flex-1' },
    { label: 'PRIORITY', width: 'w-24' },
    { label: 'ASSIGNEE', width: 'w-32' },
    { label: 'DUE DATE', width: 'w-32' },
    { label: 'ACTION', width: 'w-12' },
  ];

  const sortedTasks = [...tasks].sort((a,b) => 
    (a.sequenceNo || '999').localeCompare(b.sequenceNo || '999', undefined, { numeric: true })
  );

  return (
    <div className="bg-white border border-[#d1d5db] font-sans text-xs">
      {/* Table Header Wrapper */}
      <div className="flex bg-[#f3f4f6] border-b border-[#d1d5db]">
        <div className="w-10 flex-shrink-0 border-r border-[#d1d5db] bg-[#f3f4f6] flex items-center justify-center font-bold text-[#6b7280]">
           #
        </div>
        {headers.map((h, i) => (
          <div 
            key={i} 
            className={cn(
              h.width, 
              "px-3 py-2 border-r border-[#d1d5db] font-bold text-[#374151] flex items-center uppercase tracking-tighter"
            )}
          >
            {h.label}
          </div>
        ))}
      </div>

      {/* Adding Row */}
      {isAddingTask ? (
        <div className="flex bg-white border-b border-[#d1d5db] items-center">
           <div className="w-10 flex-shrink-0 border-r border-[#d1d5db] bg-[#f3f4f6] h-10 flex items-center justify-center font-bold text-[#15803d]">*</div>
           <form onSubmit={handleAddTask} className="flex-1 flex items-center">
             <input 
               autoFocus
               type="text" 
               value={newTaskTitle}
               onChange={e => setNewTaskTitle(e.target.value)}
               className="flex-1 px-3 py-2 outline-none bg-emerald-50 focus:bg-white"
               placeholder="Enter new task name..."
             />
             <div className="px-2 flex gap-1">
               <button type="submit" className="px-2 py-1 bg-[#15803d] text-white rounded text-[10px] font-bold">SAVE</button>
               <button type="button" onClick={() => setIsAddingTask(false)} className="px-2 py-1 bg-white border border-[#d1d5db] text-[#6b7280] rounded text-[10px] font-bold">ESC</button>
             </div>
           </form>
        </div>
      ) : (
        <div 
          onClick={() => setIsAddingTask(true)}
          className="flex bg-white border-b border-[#d1d5db] items-center hover:bg-slate-50 cursor-pointer group"
        >
          <div className="w-10 flex-shrink-0 border-r border-[#d1d5db] bg-[#f3f4f6] h-8 flex items-center justify-center font-bold text-[#d1d5db]">
             +
          </div>
          <div className="flex-1 px-3 py-2 text-[#9ca3af] italic">
             Click here to add a new task...
          </div>
        </div>
      )}

      {/* Task Rows */}
      {tasks.length === 0 && !isAddingTask ? (
        <div className="flex bg-white h-24 items-center justify-center text-[#9ca3af] italic border-b border-[#d1d5db]">
           No task data available in this workbook.
        </div>
      ) : (
        sortedTasks.map((task, index) => (
          <div 
            key={task.id} 
            className="flex bg-white border-b border-[#d1d5db] items-center hover:bg-[#e8f5e9]/40 group transition-colors"
          >
            {/* Row Number */}
            <div className="w-10 flex-shrink-0 border-r border-[#d1d5db] bg-[#f3f4f6] self-stretch flex items-center justify-center font-bold text-[#6b7280] group-hover:bg-[#15803d] group-hover:text-white transition-colors">
              {task.sequenceNo || index + 1}
            </div>

            {/* Status Cell */}
            <div className="w-16 h-10 border-r border-[#d1d5db] flex items-center justify-center">
              <button 
                onClick={() => toggleTaskStatus(task.id, task.status)}
                className={cn("transition-colors", task.status === 'done' ? "text-[#15803d]" : "text-[#d1d5db] group-hover:text-[#94a3b8]")}
              >
                {task.status === 'done' ? <CheckCircle2 size={18} /> : <Circle size={18} />}
              </button>
            </div>

            {/* Task Name Cell */}
            <div className="flex-1 h-10 border-r border-[#d1d5db] px-3 flex items-center font-bold text-[#374151] truncate">
              <span className={cn(task.status === 'done' && "line-through text-[#9ca3af] font-normal")}>
                {task.title}
              </span>
            </div>

            {/* Priority Cell */}
            <div className="w-24 h-10 border-r border-[#d1d5db] flex items-center justify-center">
              <span className={cn(
                "px-2 py-0.5 rounded text-[9px] font-black uppercase tracking-tighter border",
                task.priority === 'high' || task.priority === 'critical' ? "bg-red-50 text-red-600 border-red-200" : 
                task.priority === 'medium' ? "bg-blue-50 text-blue-600 border-blue-200" :
                "bg-slate-50 text-slate-500 border-slate-200"
              )}>
                {task.priority || 'MEDIUM'}
              </span>
            </div>

            {/* Assignee Cell */}
            <div className="w-32 h-10 border-r border-[#d1d5db] px-3 flex items-center gap-2">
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
                 className="w-full text-[10px] bg-transparent outline-none border-none p-0 cursor-pointer"
               >
                 <option value="">Unassigned</option>
                 <option value="alice">Alice</option>
                 <option value="bob">Bob</option>
                 <option value="charlie">Charlie</option>
               </select>
            </div>

            {/* Due Date Cell */}
            <div className="w-32 h-10 border-r border-[#d1d5db] px-3 flex items-center text-[#64748b] font-mono">
               {safeDate(task.endDate)?.toLocaleDateString() || 'N/A'}
            </div>

            {/* Action Cell */}
            <div className="w-12 h-10 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
              <button 
                onClick={() => handleDeleteTask(task.id)}
                className="p-1.5 text-[#94a3b8] hover:text-red-600 hover:bg-red-50 rounded transition-all"
              >
                <Trash2 size={14} />
              </button>
            </div>
          </div>
        ))
      )}

      {/* Footer / Summary Row */}
      <div className="flex bg-[#f3f4f6] items-center h-8 border-t border-[#d1d5db]">
         <div className="w-10 h-full border-r border-[#d1d5db]" />
         <div className="flex-1 h-full px-4 flex items-center text-[10px] font-bold text-[#6b7280] uppercase tracking-widest">
            Total Records: {tasks.length} | Completed: {tasks.filter(t => t.status === 'done').length}
         </div>
         <div className="w-32 h-full px-4 flex items-center justify-end text-[10px] font-black text-[#15803d]">
            {tasks.length > 0 ? Math.round((tasks.filter(t => t.status === 'done').length / tasks.length) * 100) : 0}% COMPLETE
         </div>
      </div>
    </div>
  );
}
