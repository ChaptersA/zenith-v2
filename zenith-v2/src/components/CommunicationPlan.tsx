import { useState, useEffect } from 'react';
import { CommunicationChannel } from '../types';
import { db } from '../firebase';
import { collection, query, onSnapshot, addDoc, serverTimestamp, deleteDoc, doc } from 'firebase/firestore';
import { Table, Plus, Trash2, Mail, Users, MessageSquare } from 'lucide-react';
import { cn } from '../lib/utils';
import { motion, AnimatePresence } from 'motion/react';

interface CommunicationPlanProps {
  projectId: string;
}

export default function CommunicationPlan({ projectId }: CommunicationPlanProps) {
  const [channels, setChannels] = useState<CommunicationChannel[]>([]);
  const [isAdding, setIsAdding] = useState(false);
  const [newType, setNewType] = useState('');
  const [newStakeholder, setNewStakeholder] = useState('');
  const [newFreq, setNewFreq] = useState('');

  useEffect(() => {
    const q = query(collection(db, 'projects', projectId, 'communication'));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const cs = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as CommunicationChannel));
      setChannels(cs);
    });
    return unsubscribe;
  }, [projectId]);

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newType) return;
    try {
      await addDoc(collection(db, 'projects', projectId, 'communication'), {
        method: newType,
        stakeholderGroup: newStakeholder,
        frequency: newFreq,
        projectId,
        createdAt: serverTimestamp()
      });
      setNewType('');
      setNewStakeholder('');
      setNewFreq('');
      setIsAdding(false);
    } catch (err) {
      console.error(err);
    }
  };

  const deleteChannel = async (id: string) => {
    if (!confirm("Delete this plan?")) return;
    try {
      await deleteDoc(doc(db, 'projects', projectId, 'communication', id));
    } catch (err) {
      console.error(err);
    }
  };

  const headers = [
    { label: 'CHANNEL / ARTIFACT', width: 'flex-1' },
    { label: 'TARGET AUDIENCE', width: 'w-64' },
    { label: 'FREQUENCY', width: 'w-48' },
    { label: 'OWNER', width: 'w-32' },
    { label: 'ACTION', width: 'w-16' },
  ];

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between px-2">
        <div className="flex items-center gap-2">
           <Table size={18} className="text-[#0369a1]" /> 
           <h3 className="text-xs font-black text-[#374151] uppercase tracking-widest italic">Communication Management Matrix (COMM-PLAN)</h3>
        </div>
        <button 
          onClick={() => setIsAdding(true)}
          className="flex items-center gap-1.5 px-3 py-1.5 bg-[#0369a1] text-white rounded shadow-sm hover:bg-[#075985] transition-all text-[10px] font-black uppercase tracking-widest"
        >
          <Plus size={14} /> New Channel
        </button>
      </div>

      <AnimatePresence>
        {isAdding && (
          <motion.div 
            initial={{ opacity: 0, scale: 0.98 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.98 }}
            className="bg-[#f0f9ff] p-6 border border-[#bae6fd] shadow-inner"
          >
            <form onSubmit={handleAdd} className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              <div className="space-y-1">
                <label className="text-[10px] font-bold text-blue-600 uppercase">Communication Type</label>
                <input 
                  autoFocus
                  type="text" 
                  value={newType}
                  onChange={e => setNewType(e.target.value)}
                  className="w-full bg-white border border-[#bae6fd] px-3 py-2 text-xs outline-none focus:border-blue-500"
                  placeholder="e.g. Weekly Status Report"
                />
              </div>
              <div className="space-y-1">
                <label className="text-[10px] font-bold text-blue-600 uppercase">Audience</label>
                <input 
                  type="text" 
                  value={newStakeholder}
                  onChange={e => setNewStakeholder(e.target.value)}
                  className="w-full bg-white border border-[#bae6fd] px-3 py-2 text-xs outline-none focus:border-blue-500"
                  placeholder="e.g. Steering Committee"
                />
              </div>
              <div className="space-y-1">
                <label className="text-[10px] font-bold text-blue-600 uppercase">Frequency</label>
                <input 
                  type="text" 
                  value={newFreq}
                  onChange={e => setNewFreq(e.target.value)}
                  className="w-full bg-white border border-[#bae6fd] px-3 py-2 text-xs outline-none focus:border-blue-500"
                  placeholder="e.g. Every Friday 10AM"
                />
              </div>
              <div className="lg:col-span-3 flex justify-end gap-2 pt-2">
                <button type="submit" className="px-8 py-2 bg-blue-600 text-white rounded text-[10px] font-black uppercase tracking-widest shadow-sm">REGISTER_COMM</button>
                <button type="button" onClick={() => setIsAdding(false)} className="px-8 py-2 bg-white border border-[#bae6fd] text-blue-600 rounded text-[10px] font-black uppercase tracking-widest">DISMISS</button>
              </div>
            </form>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="bg-white border border-[#d1d5db] text-[11px] font-sans overflow-hidden">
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
        {channels.length === 0 ? (
          <div className="h-40 flex items-center justify-center text-[#9ca3af] italic border-b border-[#d1d5db] bg-white">
            Communication matrix undefined. Identify information requirements.
          </div>
        ) : (
          channels.map((c, idx) => (
            <div key={c.id} className="flex border-b border-[#d1d5db] hover:bg-sky-50 transition-colors group">
              <div className="w-10 border-r border-[#d1d5db] bg-[#f9fafb] flex items-center justify-center font-bold text-[#9ca3af] group-hover:bg-blue-600 group-hover:text-white transition-colors shrink-0">
                {idx + 1}
              </div>
              <div className="flex-1 px-4 py-3 border-r border-[#d1d5db] font-bold text-[#0f172a] flex items-center shrink-0 gap-3">
                <div className="w-6 h-6 rounded bg-sky-50 border border-sky-100 flex items-center justify-center text-sky-500">
                   <MessageSquare size={12} />
                </div>
                {c.method}
              </div>
              <div className="w-64 px-4 py-3 border-r border-[#d1d5db] text-[#475569] flex items-center font-medium shrink-0 italic">
                <Users size={12} className="mr-2 opacity-30" />
                {c.stakeholderGroup}
              </div>
              <div className="w-48 px-4 py-3 border-r border-[#d1d5db] flex items-center text-[#64748b] font-black tracking-widest text-[9px] shrink-0">
                {c.frequency.toUpperCase()}
              </div>
              <div className="w-32 px-4 py-3 border-r border-[#d1d5db] flex items-center justify-center shrink-0">
                 <div className="w-6 h-6 rounded bg-[#e2e8f0] flex items-center justify-center text-[10px] font-bold text-[#475569] border border-[#cbd5e1] shadow-inner">
                    PM
                 </div>
              </div>
              <div className="w-16 px-4 py-3 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity shrink-0">
                <button 
                  onClick={() => deleteChannel(c.id)}
                  className="p-1.5 hover:bg-sky-100 text-[#94a3b8] hover:text-blue-600 rounded transition-colors"
                >
                  <Trash2 size={14} />
                </button>
              </div>
            </div>
          ))
        )}

        {/* Workbook Metadata */}
        <div className="flex bg-[#f3f4f6] h-8 items-center border-b border-[#d1d5db] text-[9px] font-black text-[#94a3b8] uppercase tracking-[0.2em]">
           <div className="w-10 border-r border-[#d1d5db] h-full" />
           <div className="px-6 h-full flex items-center">
              Active Sync Points: {channels.length} | Governance Model: Formal
           </div>
        </div>
      </div>
    </div>
  );
}
