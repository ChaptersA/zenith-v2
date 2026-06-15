import { useState, useEffect } from 'react';
import { ProjectIssue } from '../types';
import { db } from '../firebase';
import { collection, query, onSnapshot, addDoc, serverTimestamp, updateDoc, doc } from 'firebase/firestore';
import { Table, Plus, Bug, AlertCircle, CheckCircle2 } from 'lucide-react';
import { cn } from '../lib/utils';
import { motion, AnimatePresence } from 'motion/react';

interface IssueTrackingProps {
  projectId: string;
}

export default function IssueTracking({ projectId }: IssueTrackingProps) {
  const [issues, setIssues] = useState<ProjectIssue[]>([]);
  const [isAdding, setIsAdding] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newSeverity, setNewSeverity] = useState<'low' | 'medium' | 'high' | 'critical'>('medium');

  useEffect(() => {
    const q = query(collection(db, 'projects', projectId, 'issues'));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const is = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as ProjectIssue));
      setIssues(is);
    });
    return unsubscribe;
  }, [projectId]);

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle) return;
    try {
      await addDoc(collection(db, 'projects', projectId, 'issues'), {
        title: newTitle,
        severity: newSeverity,
        status: 'open',
        projectId,
        createdAt: serverTimestamp()
      });
      setNewTitle('');
      setIsAdding(false);
    } catch (err) {
      console.error(err);
    }
  };

  const updateStatus = async (id: string, status: string) => {
    try {
      await updateDoc(doc(db, 'projects', projectId, 'issues', id), { status });
    } catch (err) {
      console.error(err);
    }
  };

  const headers = [
    { label: 'ISSUE ID', width: 'w-24' },
    { label: 'DESCRIPTION', width: 'flex-1' },
    { label: 'SEVERITY', width: 'w-32' },
    { label: 'STATUS', width: 'w-32' },
    { label: 'ACTION', width: 'w-32' },
  ];

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between px-2">
        <div className="flex items-center gap-2">
           <Table size={18} className="text-[#dc2626]" /> 
           <h3 className="text-xs font-black text-[#374151] uppercase tracking-widest italic">Defect & Incident Tracker (QA-LOG)</h3>
        </div>
        <button 
          onClick={() => setIsAdding(true)}
          className="flex items-center gap-1.5 px-3 py-1.5 bg-[#dc2626] text-white rounded shadow-sm hover:bg-[#b91c1c] transition-all text-[10px] font-black uppercase tracking-widest"
        >
          <Plus size={14} /> Log Issue
        </button>
      </div>

      <AnimatePresence>
        {isAdding && (
          <motion.div 
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="bg-[#fef2f2] p-6 border border-[#fecaca] shadow-inner"
          >
            <form onSubmit={handleAdd} className="flex gap-4">
              <input 
                autoFocus
                type="text" 
                value={newTitle}
                onChange={e => setNewTitle(e.target.value)}
                className="flex-1 bg-white border border-[#fecaca] px-3 py-2 text-xs outline-none focus:border-[#dc2626]"
                placeholder="Describe current project defect..."
              />
              <select 
                value={newSeverity}
                onChange={e => setNewSeverity(e.target.value as any)}
                className="w-32 bg-white border border-[#fecaca] px-3 py-2 text-xs outline-none font-bold"
              >
                <option value="low">LOW</option>
                <option value="medium">MEDIUM</option>
                <option value="high">HIGH</option>
                <option value="critical">CRITICAL</option>
              </select>
              <button type="submit" className="px-6 py-2 bg-[#dc2626] text-white rounded text-[10px] font-black uppercase tracking-widest shadow-sm">COMMIT_BUG</button>
              <button type="button" onClick={() => setIsAdding(false)} className="px-6 py-2 bg-white border border-[#fecaca] text-red-600 rounded text-[10px] font-black uppercase tracking-widest">CANCEL</button>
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
        {issues.length === 0 ? (
          <div className="h-40 flex items-center justify-center text-[#9ca3af] italic border-b border-[#d1d5db] bg-white">
            Current defect count: 0 | Structural integrity: Optimal
          </div>
        ) : (
          issues.map((is, idx) => (
            <div key={is.id} className="flex border-b border-[#d1d5db] hover:bg-[#fff1f2]/40 group transition-colors">
              <div className="w-10 border-r border-[#d1d5db] bg-[#f9fafb] flex items-center justify-center font-bold text-[#9ca3af] group-hover:bg-[#dc2626] group-hover:text-white transition-colors shrink-0">
                {idx + 1}
              </div>
              <div className="w-24 px-4 py-3 border-r border-[#d1d5db] font-mono text-[#64748b] flex items-center shrink-0">
                ISS-{(idx+1).toString().padStart(3, '0')}
              </div>
              <div className="flex-1 px-4 py-3 border-r border-[#d1d5db] font-bold text-[#0f172a] flex items-center shrink-0 gap-3 group-hover:text-red-900">
                <Bug size={14} className={cn(is.severity === 'critical' ? 'text-red-600 animate-bounce' : 'text-slate-300')} />
                {is.title}
              </div>
              <div className="w-32 px-4 py-3 border-r border-[#d1d5db] flex items-center justify-center shrink-0">
                <span className={cn(
                  "px-2 py-0.5 rounded text-[8px] font-black border uppercase tracking-tighter shadow-sm",
                  is.severity === 'critical' ? "bg-red-600 text-white border-red-700" :
                  is.severity === 'high' ? "bg-red-100 text-red-700 border-red-200" :
                  is.severity === 'medium' ? "bg-amber-100 text-amber-700 border-amber-200" :
                  "bg-blue-100 text-blue-700 border-blue-200"
                )}>
                  {is.severity}
                </span>
              </div>
              <div className="w-32 px-4 py-3 border-r border-[#d1d5db] flex items-center justify-center shrink-0">
                <span className={cn(
                  "px-2 py-1 rounded-sm text-[9px] font-bold border",
                  is.status === 'open' ? "bg-[#fff1f2] text-red-600 border-red-100" : "bg-emerald-50 text-emerald-600 border-emerald-100"
                )}>
                  {is.status.toUpperCase()}
                </span>
              </div>
              <div className="w-32 px-4 py-3 flex items-center justify-center gap-2 shrink-0">
                 {is.status === 'open' ? (
                   <button 
                     onClick={() => updateStatus(is.id, 'resolved')}
                     className="px-3 py-1 bg-emerald-600 text-white rounded text-[9px] font-bold uppercase tracking-widest hover:bg-emerald-700 shadow-sm"
                   >
                     CLOSE_LOG
                   </button>
                 ) : (
                   <div className="flex items-center gap-1 text-emerald-600 font-bold uppercase text-[9px]">
                      <CheckCircle2 size={12} /> VERIFIED
                   </div>
                 )}
              </div>
            </div>
          ))
        )}

        {/* Totals / QA Summary */}
        <div className="flex bg-[#f3f4f6] h-8 items-center border-b border-[#d1d5db] text-[9px] font-black text-[#94a3b8] uppercase tracking-[0.2em]">
           <div className="w-10 border-r border-[#d1d5db] h-full" />
           <div className="px-6 h-full flex items-center text-red-600">
              Open Anomalies: {issues.filter(i => i.status === 'open').length} | Resolved: {issues.filter(i => i.status === 'resolved').length}
           </div>
        </div>
      </div>
    </div>
  );
}
