import { useState, useEffect } from 'react';
import { db } from '../firebase';
import { collection, query, onSnapshot, addDoc, serverTimestamp, deleteDoc, doc } from 'firebase/firestore';
import { Table, Plus, Trash2, UserCircle2 } from 'lucide-react';
import { cn } from '../lib/utils';
import { motion, AnimatePresence } from 'motion/react';

interface Resource {
  id: string;
  name: string;
  role: string;
  type: 'human' | 'material' | 'equipment';
  allocation: number;
}

interface ResourceAllocationProps {
  projectId: string;
}

export default function ResourceAllocation({ projectId }: ResourceAllocationProps) {
  const [resources, setResources] = useState<Resource[]>([]);
  const [isAdding, setIsAdding] = useState(false);
  const [newName, setNewName] = useState('');
  const [newRole, setNewRole] = useState('');
  const [newType, setNewType] = useState<'human' | 'material' | 'equipment'>('human');
  const [newAlloc, setNewAlloc] = useState(100);

  useEffect(() => {
    const q = query(collection(db, 'projects', projectId, 'resources'));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const res = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Resource));
      setResources(res);
    });
    return unsubscribe;
  }, [projectId]);

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName) return;
    try {
      await addDoc(collection(db, 'projects', projectId, 'resources'), {
        name: newName,
        role: newRole,
        type: newType,
        allocation: newAlloc,
        projectId,
        createdAt: serverTimestamp()
      });
      setNewName('');
      setNewRole('');
      setIsAdding(false);
    } catch (err) {
      console.error(err);
    }
  };

  const deleteResource = async (id: string) => {
    if (!confirm("Remove this entry?")) return;
    try {
      await deleteDoc(doc(db, 'projects', projectId, 'resources', id));
    } catch (err) {
      console.error(err);
    }
  };

  const headers = [
    { label: 'RESOURCE NAME', width: 'flex-1' },
    { label: 'FUNCTIONAL ROLE', width: 'w-48' },
    { label: 'CATEGORY', width: 'w-32' },
    { label: 'UTILIZATION (%)', width: 'w-32' },
    { label: 'STATUS', width: 'w-24' },
    { label: 'DEL', width: 'w-12' },
  ];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between px-2">
        <div className="flex items-center gap-2">
           <Table size={18} className="text-[#15803d]" />
           <h3 className="text-xs font-black text-zinc-700 dark:text-zinc-300 uppercase tracking-widest italic">Resource Utilization Workbook</h3>
        </div>
        <button 
          onClick={() => setIsAdding(true)}
          className="flex items-center gap-1.5 px-3 py-1.5 bg-[#15803d] text-white rounded-full shadow-sm hover:bg-[#166534] transition-all text-[10px] font-black uppercase tracking-widest cursor-pointer"
        >
          <Plus size={14} /> Allocate New
        </button>
      </div>

      <AnimatePresence>
        {isAdding && (
          <motion.div 
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="bg-zinc-50 dark:bg-zinc-900 p-6 border border-zinc-200 dark:border-zinc-800 shadow-inner rounded-2xl"
          >
            <form onSubmit={handleAdd} className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="space-y-1">
                <label className="text-[10px] font-bold text-zinc-500 dark:text-zinc-400 uppercase">Identifier</label>
                <input 
                  autoFocus
                  type="text" 
                  value={newName}
                  onChange={e => setNewName(e.target.value)}
                  className="w-full bg-white dark:bg-zinc-850 border border-zinc-250 dark:border-zinc-750 px-3 py-2 text-xs outline-none focus:bg-emerald-50 dark:focus:bg-emerald-950/20 text-zinc-900 dark:text-zinc-100 rounded-lg"
                  placeholder="e.g. Senior Dev / Azure Instances"
                />
              </div>
              <div className="space-y-1">
                <label className="text-[10px] font-bold text-zinc-500 dark:text-zinc-400 uppercase">Role/Spec</label>
                <input 
                  type="text" 
                  value={newRole}
                  onChange={e => setNewRole(e.target.value)}
                  className="w-full bg-white dark:bg-zinc-850 border border-zinc-250 dark:border-zinc-750 px-3 py-2 text-xs outline-none focus:bg-emerald-50 dark:focus:bg-emerald-955/20 text-zinc-900 dark:text-zinc-100 rounded-lg"
                  placeholder="Functional spec..."
                />
              </div>
              <div className="space-y-1">
                <label className="text-[10px] font-bold text-zinc-500 dark:text-zinc-400 uppercase">Class</label>
                <select 
                  value={newType}
                  onChange={e => setNewType(e.target.value as any)}
                  className="w-full bg-white dark:bg-zinc-850 border border-zinc-250 dark:border-zinc-750 px-3 py-2 text-xs outline-none font-bold text-zinc-900 dark:text-zinc-100 rounded-lg"
                >
                  <option value="human">HUMAN</option>
                  <option value="equipment">EQUIPMENT</option>
                  <option value="material">MATERIAL</option>
                </select>
              </div>
              <div className="space-y-1">
                <label className="text-[10px] font-bold text-zinc-500 dark:text-zinc-400 uppercase">Load %</label>
                <input 
                   type="number"
                   value={newAlloc}
                   onChange={e => setNewAlloc(parseInt(e.target.value))}
                   className="w-full bg-white dark:bg-zinc-855 border border-zinc-250 dark:border-zinc-750 px-3 py-2 text-xs outline-none text-zinc-900 dark:text-zinc-100 rounded-lg"
                />
              </div>
              <div className="lg:col-span-4 flex justify-end gap-2 pt-2">
                <button type="submit" className="px-6 py-2 bg-[#15803d] text-white rounded-full text-[10px] font-black uppercase tracking-widest shadow-sm cursor-pointer">APPEND_RECORD</button>
                <button type="button" onClick={() => setIsAdding(false)} className="px-6 py-2 bg-white dark:bg-zinc-800 border border-zinc-250 dark:border-zinc-700 text-zinc-500 dark:text-zinc-400 rounded-full text-[10px] font-black uppercase tracking-widest cursor-pointer">DISCARD</button>
              </div>
            </form>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800/80 rounded-2xl overflow-hidden shadow-xs text-[11px] font-sans">
        {/* Table Head */}
        <div className="flex bg-zinc-50 dark:bg-zinc-850 border-b border-zinc-200 dark:border-zinc-800/85">
          <div className="w-10 border-r border-zinc-200 dark:border-zinc-805 flex items-center justify-center font-bold text-zinc-400 dark:text-zinc-505 shrink-0">#</div>
          {headers.map((h, i) => (
            <div key={i} className={cn(h.width, "px-4 py-2 border-r border-zinc-200 dark:border-zinc-805 font-extrabold text-zinc-700 dark:text-zinc-300 uppercase tracking-tighter shrink-0 flex items-center")}>
              {h.label}
            </div>
          ))}
        </div>

        {/* Rows */}
        {resources.length === 0 ? (
          <div className="h-40 flex items-center justify-center text-zinc-400 dark:text-zinc-505 italic border-b border-zinc-200 dark:border-zinc-800/80">
            Zero assets currently allocated to project stream.
          </div>
        ) : (
          resources.map((res, idx) => (
            <div key={res.id} className="flex border-b border-zinc-200/50 dark:border-zinc-800/80 hover:bg-emerald-50/10 dark:hover:bg-emerald-950/15 group transition-colors">
              <div className="w-10 border-r border-zinc-200/50 dark:border-zinc-800/80 bg-zinc-50 dark:bg-zinc-900/40 flex items-center justify-center font-bold text-zinc-400 dark:text-zinc-500 group-hover:bg-[#15803d] group-hover:text-white transition-colors shrink-0">
                {idx + 1}
              </div>
              <div className="flex-1 px-4 py-3 border-r border-zinc-200/50 dark:border-zinc-800/80 font-bold text-zinc-900 dark:text-zinc-100 flex items-center uppercase tracking-tight shrink-0 gap-3">
                <div className="w-5 h-5 rounded-sm bg-zinc-100 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 flex items-center justify-center text-zinc-400 dark:text-zinc-500 group-hover:text-[#15803d] transition-colors">
                   <UserCircle2 size={12} />
                </div>
                {res.name}
              </div>
              <div className="w-48 px-4 py-3 border-r border-zinc-200/50 dark:border-zinc-800/80 text-zinc-550 dark:text-zinc-400 flex items-center italic truncate shrink-0">
                {res.role}
              </div>
              <div className="w-32 px-4 py-3 border-r border-zinc-200/50 dark:border-zinc-800/80 flex items-center justify-center shrink-0">
                <span className={cn(
                  "px-2 py-0.5 rounded text-[8px] font-black border uppercase tracking-tighter shadow-sm",
                  res.type === 'human' ? "bg-blue-50 dark:bg-blue-950/30 text-blue-600 dark:text-blue-400 border-blue-105 dark:border-blue-900/40" :
                  res.type === 'equipment' ? "bg-amber-50 dark:bg-amber-950/30 text-amber-600 dark:text-amber-400 border-amber-105 dark:border-amber-900/40" :
                  "bg-slate-50 dark:bg-zinc-800 text-slate-500 dark:text-zinc-400 border-slate-105 dark:border-zinc-700"
                )}>
                  {res.type}
                </span>
              </div>
              <div className="w-32 px-4 py-3 border-r border-zinc-200/50 dark:border-zinc-800/80 flex flex-col justify-center shrink-0">
                <div className="flex items-center justify-between mb-1">
                   <span className="text-[9px] font-bold text-zinc-500 dark:text-zinc-400">{res.allocation}%</span>
                </div>
                <div className="w-full h-1 bg-zinc-100 dark:bg-zinc-800 rounded-full overflow-hidden border border-zinc-200 dark:border-zinc-750 shadow-inner">
                   <div className={cn("h-full transition-all", res.allocation > 90 ? "bg-red-500" : "bg-emerald-500")} style={{ width: `${res.allocation}%` }} />
                </div>
              </div>
              <div className="w-24 px-4 py-3 border-r border-zinc-200/50 dark:border-zinc-800/80 flex items-center justify-center shrink-0">
                 <span className={cn(
                   "text-[9px] font-black italic",
                   res.allocation > 100 ? "text-red-655 dark:text-red-400 animate-pulse" : "text-[#15803d] dark:text-emerald-500"
                 )}>
                   {res.allocation > 100 ? 'OVERALLOCATED' : 'STABLE'}
                 </span>
              </div>
              <div className="w-12 px-4 py-3 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity shrink-0">
                <button 
                  onClick={() => deleteResource(res.id)}
                  className="p-1.5 hover:bg-red-50 dark:hover:bg-red-950/40 text-zinc-400 hover:text-red-500 rounded transition-colors cursor-pointer"
                >
                  <Trash2 size={14} />
                </button>
              </div>
            </div>
          ))
        )}

        {/* Totals / Workbook Status */}
        <div className="flex bg-zinc-50 dark:bg-zinc-850 h-8 items-center text-[9px] font-black text-zinc-500 dark:text-zinc-400 uppercase tracking-[0.2em]">
           <div className="w-10 border-r border-zinc-250 dark:border-zinc-800/80 h-full" />
           <div className="px-6 h-full flex items-center">
              Active Headcount: {resources.filter(r => r.type === 'human').length} | Avg. Utilization: {resources.length > 0 ? Math.round(resources.reduce((acc, r) => acc + r.allocation, 0) / resources.length) : 0}%
           </div>
        </div>
      </div>
    </div>
  );
}
