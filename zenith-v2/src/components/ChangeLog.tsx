import { useState, useEffect } from 'react';
import { ChangeRequest } from '../types';
import { db } from '../firebase';
import { collection, query, onSnapshot, addDoc, serverTimestamp, updateDoc, doc } from 'firebase/firestore';
import { Table, Plus, CheckCircle2, XCircle, FileText } from 'lucide-react';
import { cn } from '../lib/utils';
import { motion, AnimatePresence } from 'motion/react';

interface ChangeLogProps {
  projectId: string;
}

export default function ChangeLog({ projectId }: ChangeLogProps) {
  const [requests, setRequests] = useState<ChangeRequest[]>([]);
  const [isAdding, setIsAdding] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newReason, setNewReason] = useState('');
  const [newImpact, setNewImpact] = useState('');

  useEffect(() => {
    const q = query(collection(db, 'projects', projectId, 'changeRequests'));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const rs = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as ChangeRequest));
      setRequests(rs);
    });
    return unsubscribe;
  }, [projectId]);

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle) return;
    try {
      await addDoc(collection(db, 'projects', projectId, 'changeRequests'), {
        title: newTitle,
        reason: newReason,
        impactAssessment: newImpact,
        status: 'submitted',
        projectId,
        requestedBy: 'Senior PM', 
        requestedAt: serverTimestamp()
      });
      setNewTitle('');
      setNewReason('');
      setNewImpact('');
      setIsAdding(false);
    } catch (err) {
      console.error(err);
    }
  };

  const updateStatus = async (id: string, status: 'approved' | 'rejected') => {
    try {
      await updateDoc(doc(db, 'projects', projectId, 'changeRequests', id), { status });
    } catch (err) {
      console.error(err);
    }
  };

  const headers = [
    { label: 'CR-SPEC', width: 'w-24' },
    { label: 'CHANGE DESCRIPTION', width: 'flex-1' },
    { label: 'IMPACT ANALYSIS', width: 'w-64' },
    { label: 'REQUESTED BY', width: 'w-32' },
    { label: 'STATUS', width: 'w-24' },
    { label: 'BOARD_ACTION', width: 'w-40' },
  ];

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between px-2">
        <div className="flex items-center gap-2">
           <Table size={18} className="text-[#334155]" /> 
           <h3 className="text-xs font-black text-[#374151] uppercase tracking-widest italic text-left">Integrated Change Control Register (CCB-LOG)</h3>
        </div>
        <button 
          onClick={() => setIsAdding(true)}
          className="flex items-center gap-1.5 px-3 py-1.5 bg-[#334155] text-white rounded shadow-sm hover:bg-[#1e293b] transition-all text-[10px] font-black uppercase tracking-widest"
        >
          <Plus size={14} /> New CR
        </button>
      </div>

      <AnimatePresence>
        {isAdding && (
          <motion.div 
            initial={{ opacity: 0, y: -5 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -5 }}
            className="bg-[#f8fafc] p-6 border border-[#cbd5e1] shadow-inner text-left"
          >
            <form onSubmit={handleAdd} className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="space-y-1">
                <label className="text-[10px] font-bold text-[#64748b] uppercase">Change Title</label>
                <input 
                  autoFocus
                  type="text" 
                  value={newTitle}
                  onChange={e => setNewTitle(e.target.value)}
                  className="w-full bg-white border border-[#d1d5db] px-3 py-2 text-xs outline-none focus:border-[#334155]"
                />
              </div>
              <div className="space-y-1">
                <label className="text-[10px] font-bold text-[#64748b] uppercase">Justification</label>
                <input 
                  type="text" 
                  value={newReason}
                  onChange={e => setNewReason(e.target.value)}
                  className="w-full bg-white border border-[#d1d5db] px-3 py-2 text-xs outline-none focus:border-[#334155]"
                />
              </div>
              <div className="space-y-1">
                <label className="text-[10px] font-bold text-[#64748b] uppercase">Impact</label>
                <input 
                  type="text" 
                  value={newImpact}
                  onChange={e => setNewImpact(e.target.value)}
                  className="w-full bg-white border border-[#d1d5db] px-3 py-2 text-xs outline-none focus:border-[#334155]"
                />
              </div>
              <div className="flex items-end gap-2">
                <button type="submit" className="flex-1 py-2 bg-[#334155] text-white rounded text-[10px] font-black uppercase tracking-widest shadow-sm">COMMIT_CR</button>
                <button type="button" onClick={() => setIsAdding(false)} className="px-6 py-2 bg-white border border-[#d1d5db] text-[#64748b] rounded text-[10px] font-black uppercase tracking-widest">EXIT</button>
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
        {requests.length === 0 ? (
          <div className="h-40 flex items-center justify-center text-[#9ca3af] italic border-b border-[#d1d5db] bg-white">
            Formal Change Control empty. Scope baseline intact.
          </div>
        ) : (
          requests.sort((a,b) => (b.requestedAt?.seconds || 0) - (a.requestedAt?.seconds || 0)).map((req, idx) => (
            <div key={req.id} className="flex border-b border-[#d1d5db] hover:bg-slate-50 transition-colors group">
              <div className="w-10 border-r border-[#d1d5db] bg-[#f9fafb] flex items-center justify-center font-bold text-[#9ca3af] group-hover:bg-[#334155] group-hover:text-white transition-colors shrink-0">
                {idx + 1}
              </div>
              <div className="w-24 px-4 py-3 border-r border-[#d1d5db] font-mono text-[#64748b] flex items-center shrink-0">
                CR-{idx+100}
              </div>
              <div className="flex-1 px-4 py-3 border-r border-[#d1d5db] font-bold text-[#0f172a] shrink-0 flex items-center gap-3 text-left">
                <FileText size={14} className="text-slate-300 group-hover:text-blue-500" />
                <div className="truncate">
                   <p>{req.title}</p>
                   <p className="text-[9px] font-normal text-[#94a3b8] truncate italic">Reason: {req.reason}</p>
                </div>
              </div>
              <div className="w-64 px-4 py-3 border-r border-[#d1d5db] text-[#475569] font-medium shrink-0 flex items-center h-full text-left">
                {req.impactAssessment}
              </div>
              <div className="w-32 px-4 py-3 border-r border-[#d1d5db] flex items-center shrink-0 h-full text-left font-black text-[9px] uppercase tracking-widest text-[#94a3b8]">
                {req.requestedBy}
              </div>
              <div className="w-24 px-4 py-3 border-r border-[#d1d5db] flex items-center justify-center shrink-0">
                <span className={cn(
                  "px-2 py-0.5 rounded text-[8px] font-black border uppercase tracking-tighter shadow-sm",
                  req.status === 'approved' ? "bg-emerald-50 text-emerald-600 border-emerald-100" :
                  req.status === 'rejected' ? "bg-red-50 text-red-600 border-red-100" : "bg-slate-50 text-slate-500 border-slate-100"
                )}>
                  {req.status.toUpperCase()}
                </span>
              </div>
              <div className="w-40 px-4 py-3 flex items-center justify-center gap-2 shrink-0">
                {req.status === 'submitted' ? (
                  <div className="flex gap-1">
                    <button 
                      onClick={() => updateStatus(req.id, 'approved')}
                      className="px-2 py-1 bg-emerald-600 text-white rounded-[2px] text-[8px] font-black uppercase hover:bg-emerald-700"
                    >
                      APPROVE
                    </button>
                    <button 
                      onClick={() => updateStatus(req.id, 'rejected')}
                      className="px-2 py-1 bg-white border border-red-100 text-red-600 rounded-[2px] text-[8px] font-black uppercase hover:bg-red-50"
                    >
                      REJECT
                    </button>
                  </div>
                ) : (
                  <div className="flex items-center gap-1 text-[8px] font-black uppercase tracking-widest text-slate-400">
                    {req.status === 'approved' ? <CheckCircle2 size={12} className="text-emerald-500" /> : <XCircle size={12} className="text-red-500" />}
                    CLOSED
                  </div>
                )}
              </div>
            </div>
          ))
        )}

        {/* Footer Summary */}
        <div className="bg-[#f3f4f6] h-8 flex items-center px-10 text-[9px] font-black text-[#94a3b8] uppercase tracking-[0.2em] border-t border-[#d1d5db]">
          Requests In-Flight: {requests.filter(r => r.status === 'submitted').length} | Total Processed: {requests.filter(r => r.status !== 'submitted').length}
        </div>
      </div>
    </div>
  );
}
