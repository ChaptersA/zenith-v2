import { useState, useEffect } from 'react';
import { QualityMetric } from '../types';
import { db } from '../firebase';
import { collection, query, onSnapshot, addDoc, serverTimestamp, updateDoc, doc } from 'firebase/firestore';
import { Table, Plus, ShieldCheck, Target, TrendingUp } from 'lucide-react';
import { cn } from '../lib/utils';
import { motion, AnimatePresence } from 'motion/react';

interface QualityManagementProps {
  projectId: string;
}

export default function QualityManagement({ projectId }: QualityManagementProps) {
  const [metrics, setMetrics] = useState<QualityMetric[]>([]);
  const [isAdding, setIsAdding] = useState(false);
  const [newName, setNewName] = useState('');
  const [newTarget, setNewTarget] = useState(100);

  useEffect(() => {
    const q = query(collection(db, 'projects', projectId, 'qualityMetrics'));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const ms = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as QualityMetric));
      setMetrics(ms);
    });
    return unsubscribe;
  }, [projectId]);

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName) return;
    try {
      await addDoc(collection(db, 'projects', projectId, 'qualityMetrics'), {
        name: newName,
        target: newTarget,
        actual: 0,
        status: 'on_track',
        projectId,
        createdAt: serverTimestamp()
      });
      setNewName('');
      setIsAdding(false);
    } catch (err) {
      console.error(err);
    }
  };

  const updateActual = async (id: string, actual: number, target: number) => {
    const status = actual >= target ? 'on_track' : 'at_risk';
    try {
      await updateDoc(doc(db, 'projects', projectId, 'qualityMetrics', id), { actual, status });
    } catch (err) {
      console.error(err);
    }
  };

  const headers = [
    { label: 'QUALITY INDICATOR', width: 'flex-1' },
    { label: 'TARGET VAL.', width: 'w-32' },
    { label: 'ACTUAL VAL.', width: 'w-32' },
    { label: 'VARIANCE', width: 'w-32' },
    { label: 'KPI STATUS', width: 'w-32' },
    { label: 'ACTION', width: 'w-24' },
  ];

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between px-2">
        <div className="flex items-center gap-2">
           <Table size={18} className="text-[#15803d]" /> 
           <h3 className="text-xs font-black text-[#374151] uppercase tracking-widest italic">Quality Control Workbook (KPI-SHEET)</h3>
        </div>
        <button 
          onClick={() => setIsAdding(true)}
          className="flex items-center gap-1.5 px-3 py-1.5 bg-[#15803d] text-white rounded shadow-sm hover:bg-[#166534] transition-all text-[10px] font-black uppercase tracking-widest"
        >
          <Plus size={14} /> New Metric
        </button>
      </div>

      <AnimatePresence>
        {isAdding && (
          <motion.div 
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="bg-[#f0f9ff] p-6 border border-[#bae6fd] shadow-inner"
          >
            <form onSubmit={handleAdd} className="flex gap-4">
              <input 
                autoFocus
                type="text" 
                value={newName}
                onChange={e => setNewName(e.target.value)}
                className="flex-1 bg-white border border-[#bae6fd] px-3 py-2 text-xs outline-none focus:border-blue-500"
                placeholder="Indicator name (e.g. Test Coverage %)..."
              />
              <div className="flex flex-col gap-1">
                 <label className="text-[9px] font-bold text-blue-600 uppercase">Target Baseline</label>
                 <input 
                   type="number"
                   value={newTarget}
                   onChange={e => setNewTarget(parseInt(e.target.value))}
                   className="w-24 bg-white border border-[#bae6fd] px-3 py-2 text-xs outline-none font-bold"
                 />
              </div>
              <div className="flex items-end">
                <button type="submit" className="px-6 py-2 bg-blue-600 text-white rounded text-[10px] font-black uppercase tracking-widest shadow-sm">LOAD_KPI</button>
                <button type="button" onClick={() => setIsAdding(false)} className="ml-2 px-6 py-2 bg-white border border-[#bae6fd] text-blue-600 rounded text-[10px] font-black uppercase tracking-widest">EXIT</button>
              </div>
            </form>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="bg-white border border-[#d1d5db] text-[11px] font-sans">
        {/* Table Head */}
        <div className="flex bg-[#f3f4f6] border-b border-[#d1d5db]">
          <div className="w-10 border-r border-[#d1d5db] flex items-center justify-center font-bold text-[#6b7280] shrink-0">#</div>
          {headers.map((h, i) => (
            <div key={i} className={cn(h.width, "px-4 py-2 border-r border-[#d1d5db] font-extrabold text-[#374151] uppercase tracking-tighter shrink-0 flex items-center")}>
              {h.label}
            </div>
          ))}
        </div>

        {/* Rows */}
        {metrics.length === 0 ? (
          <div className="h-40 flex items-center justify-center text-[#9ca3af] italic border-b border-[#d1d5db] bg-white">
            No Quality Control Parameters defined for this project cycle.
          </div>
        ) : (
          metrics.map((ms, idx) => (
            <div key={ms.id} className="flex border-b border-[#d1d5db] hover:bg-[#f0f9ff]/40 group transition-colors">
              <div className="w-10 border-r border-[#d1d5db] bg-[#f9fafb] flex items-center justify-center font-bold text-[#9ca3af] group-hover:bg-blue-600 group-hover:text-white transition-colors shrink-0">
                {idx + 1}
              </div>
              <div className="flex-1 px-4 py-3 border-r border-[#d1d5db] font-bold text-[#0f172a] flex items-center shrink-0 gap-3">
                <div className="w-6 h-6 rounded bg-blue-50 border border-blue-100 flex items-center justify-center text-blue-400">
                   <ShieldCheck size={12} />
                </div>
                {ms.name}
              </div>
              <div className="w-32 px-4 py-3 border-r border-[#d1d5db] flex items-center justify-center shrink-0 font-mono text-[#334155] bg-slate-50/30">
                {ms.target}%
              </div>
              <div className="w-32 px-4 py-3 border-r border-[#d1d5db] flex items-center justify-center shrink-0">
                <input 
                  type="number"
                  value={ms.actual}
                  onChange={e => updateActual(ms.id, parseInt(e.target.value), ms.target)}
                  className="w-16 bg-white border border-[#d1d5db] px-1 py-0.5 rounded text-center font-bold text-blue-600 focus:ring-1 focus:ring-blue-500 outline-none"
                />
              </div>
              <div className="w-32 px-4 py-3 border-r border-[#d1d5db] flex items-center justify-center shrink-0 font-bold">
                 <span className={cn(
                   "text-[10px]",
                   ms.actual >= ms.target ? "text-emerald-600" : "text-red-600"
                 )}>
                   {ms.actual - ms.target}%
                 </span>
              </div>
              <div className="w-32 px-4 py-3 border-r border-[#d1d5db] flex items-center justify-center shrink-0">
                <span className={cn(
                  "px-2 py-0.5 rounded-sm text-[8px] font-black border uppercase tracking-tighter shadow-sm",
                  ms.status === 'on_track' ? "bg-emerald-50 text-emerald-600 border-emerald-100" : "bg-red-50 text-red-600 border-red-100"
                )}>
                  {ms.status.replace('_', ' ')}
                </span>
              </div>
              <div className="w-24 px-4 py-3 flex items-center justify-center gap-2 shrink-0 opacity-0 group-hover:opacity-100 transition-opacity">
                <button className="p-1 hover:bg-blue-50 text-[#94a3b8] hover:text-blue-600 rounded"><Target size={14}/></button>
                <button className="p-1 hover:bg-blue-50 text-[#94a3b8] hover:text-blue-600 rounded"><TrendingUp size={14}/></button>
              </div>
            </div>
          ))
        )}

        {/* Workbook Metadata */}
        <div className="flex bg-[#f3f4f6] h-8 items-center border-b border-[#d1d5db] text-[9px] font-black text-[#94a3b8] uppercase tracking-[0.2em]">
           <div className="w-10 border-r border-[#d1d5db] h-full" />
           <div className="px-6 h-full flex items-center">
              Total KPIs: {metrics.length} | Governance Rating: {metrics.length > 0 ? Math.round((metrics.filter(m => m.status === 'on_track').length / metrics.length) * 100) : 0}% Green
           </div>
        </div>
      </div>
    </div>
  );
}
