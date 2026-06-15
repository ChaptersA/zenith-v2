import { useState, useEffect } from 'react';
import { GovernanceRecord } from '../types';
import { db } from '../firebase';
import { collection, query, onSnapshot, addDoc, serverTimestamp, orderBy, deleteDoc, doc } from 'firebase/firestore';
import { Landmark, Calendar, MessageSquare, ShieldCheck, Plus, Trash2, ChevronRight } from 'lucide-react';
import { cn } from '../lib/utils';
import { motion, AnimatePresence } from 'motion/react';

interface GovernanceLogProps {
  projectId: string;
}

export default function GovernanceLog({ projectId }: GovernanceLogProps) {
  const [records, setRecords] = useState<GovernanceRecord[]>([]);
  const [isAdding, setIsAdding] = useState(false);
  const [type, setType] = useState<'meeting' | 'decision'>('meeting');
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');

  useEffect(() => {
    const q = query(collection(db, 'projects', projectId, 'governance'), orderBy('date', 'desc'));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const rs = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as GovernanceRecord));
      setRecords(rs);
    });
    return unsubscribe;
  }, [projectId]);

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title || !content) return;
    try {
      await addDoc(collection(db, 'projects', projectId, 'governance'), {
        type,
        title,
        content,
        date: serverTimestamp(),
      });
      setTitle('');
      setContent('');
      setIsAdding(false);
    } catch (err) {
      console.error(err);
    }
  };

  const deleteRecord = async (id: string) => {
    if (!confirm("Remove this governance record?")) return;
    await deleteDoc(doc(db, 'projects', projectId, 'governance', id));
  };

  return (
    <div className="flex flex-col lg:flex-row gap-6 h-full">
      {/* Sidebar Controls */}
      <div className="w-full lg:w-64 flex flex-col gap-4">
         <button 
          onClick={() => setIsAdding(true)}
          className="w-full py-3 bg-[#1e293b] text-white text-[10px] font-black uppercase tracking-[0.2em] shadow-lg shadow-slate-900/10 flex items-center justify-center gap-2 hover:bg-slate-800 transition-all"
         >
           <Plus size={14} /> NEW_GOVERNANCE_ENTRY
         </button>
         
         <div className="bg-white border border-[#d1d5db] p-4 text-[10px] font-bold text-[#64748b] leading-relaxed">
            <span className="text-[#1e293b] font-black block mb-2 underline tracking-widest uppercase">Steering Committee Note:</span>
            Governance logs serve as the official record of authorization. Decisions logged here are considered binding under the enterprise project charter.
         </div>
      </div>

      <div className="flex-1 flex flex-col space-y-4 overflow-hidden">
        <AnimatePresence>
          {isAdding && (
            <motion.div 
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              className="overflow-hidden"
            >
              <div className="bg-white border border-[#d1d5db] p-6 shadow-xl mb-4 relative">
                <div className="absolute top-0 left-0 w-full h-1 bg-[#1e293b]" />
                <form onSubmit={handleAdd} className="space-y-4">
                  <div className="flex gap-4">
                     <div className="flex-1 space-y-1">
                        <label className="text-[9px] font-black uppercase text-[#94a3b8]">Entry_Type</label>
                        <select 
                          value={type} 
                          onChange={e => setType(e.target.value as any)}
                          className="w-full bg-[#f9fafb] border border-[#d1d5db] px-3 py-1.5 text-xs font-bold outline-none"
                        >
                          <option value="meeting">Board Meeting Minutes</option>
                          <option value="decision">Critical Decision Log</option>
                        </select>
                     </div>
                     <div className="flex-[2] space-y-1">
                        <label className="text-[9px] font-black uppercase text-[#94a3b8]">Subject_Heading</label>
                        <input 
                          type="text" 
                          value={title}
                          onChange={e => setTitle(e.target.value)}
                          className="w-full bg-[#f9fafb] border border-[#d1d5db] px-3 py-1.5 text-xs font-bold outline-none focus:bg-white"
                          placeholder="e.g. Budget Uplift Approval"
                        />
                     </div>
                  </div>
                  <div className="space-y-1">
                     <label className="text-[9px] font-black uppercase text-[#94a3b8]">Record_Details</label>
                     <textarea 
                        value={content}
                        onChange={e => setContent(e.target.value)}
                        className="w-full bg-[#f9fafb] border border-[#d1d5db] px-3 py-2 text-xs outline-none focus:bg-white h-32 resize-none"
                        placeholder="Minutes or decision impact assessment..."
                     />
                  </div>
                  <div className="flex gap-2 justify-end">
                    <button type="submit" className="px-6 py-2 bg-[#15803d] text-white text-[9px] font-black uppercase tracking-widest">PUBLISH_RECORDS</button>
                    <button type="button" onClick={() => setIsAdding(false)} className="px-6 py-2 bg-white border border-[#d1d5db] text-[#6b7280] text-[9px] font-black uppercase tracking-widest">CANCEL</button>
                  </div>
                </form>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        <div className="flex-1 overflow-y-auto pr-2 space-y-4 no-scrollbar">
          {records.length === 0 ? (
            <div className="h-40 flex items-center justify-center text-[#9ca3af] italic text-xs border-2 border-dashed border-[#d1d5db] font-bold uppercase tracking-widest">
              Audit trail empty. No governance records detected.
            </div>
          ) : (
            records.map((r) => (
              <div key={r.id} className="bg-white border-l-4 border-l-[#1e293b] border-y border-r border-[#d1d5db] p-6 group hover:shadow-md transition-all">
                <div className="flex items-center justify-between mb-4">
                  <div className="flex items-center gap-3">
                    <div className={cn("p-2 rounded-sm", r.type === 'decision' ? 'bg-amber-50 text-amber-600' : 'bg-blue-50 text-blue-600')}>
                       {r.type === 'decision' ? <ShieldCheck size={18} /> : <MessageSquare size={18} />}
                    </div>
                    <div>
                      <h4 className="text-[11px] font-black text-[#0f172a] uppercase tracking-tighter">{r.title}</h4>
                      <div className="flex items-center gap-3 mt-0.5">
                        <span className="text-[8px] font-black text-[#94a3b8] uppercase tracking-widest flex items-center gap-1">
                          <Landmark size={10} /> {r.type}
                        </span>
                        <span className="text-[8px] font-black text-[#94a3b8] uppercase tracking-widest flex items-center gap-1">
                          <Calendar size={10} /> {r.date?.toDate?.().toLocaleDateString() || 'N/A'}
                        </span>
                      </div>
                    </div>
                  </div>
                  <button 
                    onClick={() => deleteRecord(r.id)}
                    className="opacity-0 group-hover:opacity-100 p-2 text-slate-300 hover:text-red-500 transition-all"
                  >
                    <Trash2 size={16} />
                  </button>
                </div>
                <p className="text-[11px] text-[#475569] leading-relaxed italic whitespace-pre-wrap pl-11">
                  {r.content}
                </p>
                <div className="mt-4 pt-4 border-t border-[#f1f5f9] flex justify-between items-center text-[8px] font-black text-[#94a3b8] uppercase tracking-[0.2em] pl-11">
                  <span>AUDIT_REF: {r.id.substring(0, 8)}</span>
                  <div className="flex items-center gap-1 text-emerald-600">
                    <ShieldCheck size={10} /> VERIFIED_RECORD
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
