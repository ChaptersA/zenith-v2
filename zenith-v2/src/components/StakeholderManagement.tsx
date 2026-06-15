import { useState, useEffect } from 'react';
import { Stakeholder } from '../types';
import { db } from '../firebase';
import { collection, query, onSnapshot, addDoc, serverTimestamp, deleteDoc, doc } from 'firebase/firestore';
import { Table, UserPlus, Trash2, Mail, MessageSquare } from 'lucide-react';
import { cn } from '../lib/utils';
import { motion, AnimatePresence } from 'motion/react';

interface StakeholderManagementProps {
  projectId: string;
}

export default function StakeholderManagement({ projectId }: StakeholderManagementProps) {
  const [stakeholders, setStakeholders] = useState<Stakeholder[]>([]);
  const [isAdding, setIsAdding] = useState(false);
  const [newName, setNewName] = useState('');
  const [newRole, setNewRole] = useState('');
  const [newInfluence, setNewInfluence] = useState<'low' | 'medium' | 'high'>('medium');
  const [newInterest, setNewInterest] = useState<'low' | 'medium' | 'high'>('medium');

  useEffect(() => {
    const q = query(collection(db, 'projects', projectId, 'stakeholders'));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const shs = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Stakeholder));
      setStakeholders(shs);
    });
    return unsubscribe;
  }, [projectId]);

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName) return;
    try {
      await addDoc(collection(db, 'projects', projectId, 'stakeholders'), {
        name: newName,
        role: newRole,
        influence: newInfluence,
        interest: newInterest,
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

  const deleteStakeholder = async (id: string) => {
    if (!confirm("Are you sure?")) return;
    try {
      await deleteDoc(doc(db, 'projects', projectId, 'stakeholders', id));
    } catch (err) {
      console.error(err);
    }
  };

  const headers = [
    { label: 'STAKEHOLDER NAME', width: 'flex-1' },
    { label: 'PROJECT ROLE', width: 'w-48' },
    { label: 'INFLUENCE', width: 'w-32' },
    { label: 'INTEREST', width: 'w-32' },
    { label: 'STRATEGY', width: 'w-48' },
    { label: 'ACTIONS', width: 'w-24' },
  ];

  const getStrategy = (influence: string, interest: string) => {
    if (influence === 'high' && interest === 'high') return 'MANAGE CLOSELY';
    if (influence === 'high' && interest === 'low') return 'KEEP SATISFIED';
    if (influence === 'low' && interest === 'high') return 'KEEP INFORMED';
    return 'MONITOR';
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between px-2">
        <div className="flex items-center gap-2">
           <Table size={18} className="text-[#15803d]" />
           <h3 className="text-xs font-black text-[#374151] uppercase tracking-widest">Stakeholder Analysis Log</h3>
        </div>
        <button 
          onClick={() => setIsAdding(true)}
          className="flex items-center gap-1.5 px-3 py-1.5 bg-[#15803d] text-white rounded shadow-sm hover:bg-[#166534] transition-all text-[10px] font-black uppercase tracking-widest"
        >
          <UserPlus size={14} /> Add Stakeholder
        </button>
      </div>

      <AnimatePresence>
        {isAdding && (
          <motion.div 
            initial={{ opacity: 0, scale: 0.98 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.98 }}
            className="bg-[#f3f4f6] p-6 rounded-sm border border-[#d1d5db] shadow-inner"
          >
            <form onSubmit={handleAdd} className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="space-y-1">
                <label className="text-[10px] font-bold text-[#6b7280] uppercase">Name</label>
                <input 
                  autoFocus
                  type="text" 
                  value={newName}
                  onChange={e => setNewName(e.target.value)}
                  className="w-full bg-white border border-[#d1d5db] px-3 py-2 text-xs outline-none focus:border-[#15803d]"
                />
              </div>
              <div className="space-y-1">
                <label className="text-[10px] font-bold text-[#6b7280] uppercase">Role</label>
                <input 
                  type="text" 
                  value={newRole}
                  onChange={e => setNewRole(e.target.value)}
                  className="w-full bg-white border border-[#d1d5db] px-3 py-2 text-xs outline-none focus:border-[#15803d]"
                />
              </div>
              <div className="space-y-1">
                <label className="text-[10px] font-bold text-[#6b7280] uppercase">Influence</label>
                <select 
                  value={newInfluence}
                  onChange={e => setNewInfluence(e.target.value as any)}
                  className="w-full bg-white border border-[#d1d5db] px-3 py-2 text-xs outline-none font-bold"
                >
                  <option value="low">LOW</option>
                  <option value="medium">MEDIUM</option>
                  <option value="high">HIGH</option>
                </select>
              </div>
              <div className="space-y-1">
                <label className="text-[10px] font-bold text-[#6b7280] uppercase">Interest</label>
                <select 
                  value={newInterest}
                  onChange={e => setNewInterest(e.target.value as any)}
                  className="w-full bg-white border border-[#d1d5db] px-3 py-2 text-xs outline-none font-bold"
                >
                  <option value="low">LOW</option>
                  <option value="medium">MEDIUM</option>
                  <option value="high">HIGH</option>
                </select>
              </div>
              <div className="lg:col-span-4 flex justify-end gap-2 mt-2">
                <button type="submit" className="px-6 py-2 bg-[#15803d] text-white rounded text-[10px] font-black uppercase tracking-widest shadow-sm">REGISTER_IN_COL-C</button>
                <button type="button" onClick={() => setIsAdding(false)} className="px-6 py-2 bg-white border border-[#d1d5db] text-[#6b7280] rounded text-[10px] font-black uppercase tracking-widest">CANCEL</button>
              </div>
            </form>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="bg-white border border-[#d1d5db] overflow-hidden text-[11px]">
        {/* Table Head */}
        <div className="flex bg-[#f3f4f6] border-b border-[#d1d5db]">
          <div className="w-10 border-r border-[#d1d5db] flex items-center justify-center font-bold text-[#6b7280]">#</div>
          {headers.map((h, i) => (
            <div key={i} className={cn(h.width, "px-4 py-2 border-r border-[#d1d5db] font-extrabold text-[#374151] uppercase tracking-tighter")}>
              {h.label}
            </div>
          ))}
        </div>

        {/* Content Rows */}
        {stakeholders.length === 0 ? (
          <div className="h-40 flex items-center justify-center text-[#9ca3af] italic border-b border-[#d1d5db]">
            No stakeholder identified in current assessment cycle.
          </div>
        ) : (
          stakeholders.map((sh, idx) => (
            <div key={sh.id} className="flex border-b border-[#d1d5db] hover:bg-[#f0f9ff]/50 group transition-colors">
              <div className="w-10 border-r border-[#d1d5db] bg-[#f9fafb] flex items-center justify-center font-bold text-[#9ca3af] group-hover:text-blue-600">
                {idx + 1}
              </div>
              <div className="flex-1 px-4 py-3 border-r border-[#d1d5db] font-bold text-[#0f172a] flex items-center uppercase tracking-tight">
                {sh.name}
              </div>
              <div className="w-48 px-4 py-3 border-r border-[#d1d5db] text-[#64748b] flex items-center italic">
                {sh.role}
              </div>
              <div className="w-32 px-4 py-3 border-r border-[#d1d5db] flex items-center justify-center">
                <span className={cn(
                  "px-2 py-0.5 rounded text-[8px] font-black border",
                  sh.influence === 'high' ? "bg-red-50 text-red-600 border-red-100" : "bg-slate-50 text-slate-500 border-slate-100"
                )}>
                  INFLUENCE: {sh.influence.toUpperCase()}
                </span>
              </div>
              <div className="w-32 px-4 py-3 border-r border-[#d1d5db] flex items-center justify-center">
                <span className={cn(
                  "px-2 py-0.5 rounded text-[8px] font-black border",
                  sh.interest === 'high' ? "bg-emerald-50 text-emerald-600 border-emerald-100" : "bg-slate-50 text-slate-500 border-slate-100"
                )}>
                  INTEREST: {sh.interest.toUpperCase()}
                </span>
              </div>
              <div className="w-48 px-4 py-3 border-r border-[#d1d5db] flex items-center text-blue-600 font-black italic tracking-widest text-[9px]">
                {getStrategy(sh.influence, sh.interest)}
              </div>
              <div className="w-24 px-4 py-3 flex items-center justify-end gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                <button className="p-1.5 hover:bg-blue-50 text-[#94a3b8] hover:text-blue-600 rounded"><Mail size={14} /></button>
                <button 
                  onClick={() => deleteStakeholder(sh.id)}
                  className="p-1.5 hover:bg-red-50 text-[#94a3b8] hover:text-red-500 rounded"
                >
                  <Trash2 size={14} />
                </button>
              </div>
            </div>
          ))
        )}

        {/* Footer */}
        <div className="bg-[#f3f4f6] h-8 flex items-center px-10 text-[9px] font-black text-[#94a3b8] uppercase tracking-[0.2em]">
          End of Stakeholder Matrix • Current Data Confidence: High
        </div>
      </div>
    </div>
  );
}
