import { useState, useEffect } from 'react';
import { ProcurementItem } from '../types';
import { db } from '../firebase';
import { collection, query, onSnapshot, addDoc, serverTimestamp, updateDoc, doc, deleteDoc } from 'firebase/firestore';
import { Table, Plus, Trash2, ShoppingBag, Truck } from 'lucide-react';
import { cn } from '../lib/utils';
import { motion, AnimatePresence } from 'motion/react';

interface ProcurementTrackerProps {
  projectId: string;
}

export default function ProcurementTracker({ projectId }: ProcurementTrackerProps) {
  const [items, setItems] = useState<ProcurementItem[]>([]);
  const [isAdding, setIsAdding] = useState(false);
  const [newItem, setNewItem] = useState('');
  const [newVendor, setNewVendor] = useState('');

  useEffect(() => {
    const q = query(collection(db, 'projects', projectId, 'procurement'));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const is = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as ProcurementItem));
      setItems(is);
    });
    return unsubscribe;
  }, [projectId]);

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newItem) return;
    try {
      await addDoc(collection(db, 'projects', projectId, 'procurement'), {
        item: newItem,
        vendor: newVendor,
        status: 'pending',
        projectId,
        createdAt: serverTimestamp()
      });
      setNewItem('');
      setNewVendor('');
      setIsAdding(false);
    } catch (err) {
      console.error(err);
    }
  };

  const updateStatus = async (id: string, status: string) => {
    try {
      await updateDoc(doc(db, 'projects', projectId, 'procurement', id), { status });
    } catch (err) {
      console.error(err);
    }
  };

  const deleteItem = async (id: string) => {
    if (!confirm("Delete this requisition?")) return;
    try {
      await deleteDoc(doc(db, 'projects', projectId, 'procurement', id));
    } catch (err) {
      console.error(err);
    }
  };

  const headers = [
    { label: 'ITEM DESCRIPTION', width: 'flex-1' },
    { label: 'VENDOR / SUPPLIER', width: 'w-64' },
    { label: 'REQ_STATUS', width: 'w-32' },
    { label: 'LOGISTICS', width: 'w-48' },
    { label: 'ACTION', width: 'w-16' },
  ];

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between px-2">
        <div className="flex items-center gap-2">
           <Table size={18} className="text-[#1e293b]" /> 
           <h3 className="text-xs font-black text-[#374151] uppercase tracking-widest italic">Procurement & Supply Chain Workbook (PR-LOG)</h3>
        </div>
        <button 
          onClick={() => setIsAdding(true)}
          className="flex items-center gap-1.5 px-3 py-1.5 bg-[#1e293b] text-white rounded shadow-sm hover:bg-[#0f172a] transition-all text-[10px] font-black uppercase tracking-widest"
        >
          <Plus size={14} /> New Requisition
        </button>
      </div>

      <AnimatePresence>
        {isAdding && (
          <motion.div 
            initial={{ opacity: 0, y: -5 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -5 }}
            className="bg-[#f8fafc] p-6 border border-[#e2e8f0] shadow-inner"
          >
            <form onSubmit={handleAdd} className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              <div className="space-y-1">
                <label className="text-[10px] font-bold text-[#64748b] uppercase">Item Details</label>
                <input 
                  autoFocus
                  type="text" 
                  value={newItem}
                  onChange={e => setNewItem(e.target.value)}
                  className="w-full bg-white border border-[#d1d5db] px-3 py-2 text-xs outline-none focus:border-[#1e293b]"
                />
              </div>
              <div className="space-y-1">
                <label className="text-[10px] font-bold text-[#64748b] uppercase">Vendor</label>
                <input 
                  type="text" 
                  value={newVendor}
                  onChange={e => setNewVendor(e.target.value)}
                  className="w-full bg-white border border-[#d1d5db] px-3 py-2 text-xs outline-none focus:border-[#1e293b]"
                />
              </div>
              <div className="flex items-end gap-2">
                <button type="submit" className="flex-1 py-2 bg-[#1e293b] text-white rounded text-[10px] font-black uppercase tracking-widest">SUBMIT_PR</button>
                <button type="button" onClick={() => setIsAdding(false)} className="px-6 py-2 bg-white border border-[#d1d5db] text-[#64748b] rounded text-[10px] font-black uppercase tracking-widest">CANCEL</button>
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
        {items.length === 0 ? (
          <div className="h-40 flex items-center justify-center text-[#9ca3af] italic border-b border-[#d1d5db] bg-white">
            Procurement queue empty. No pending requisitions.
          </div>
        ) : (
          items.map((it, idx) => (
            <div key={it.id} className="flex border-b border-[#d1d5db] hover:bg-slate-50 group transition-colors">
              <div className="w-10 border-r border-[#d1d5db] bg-[#f9fafb] flex items-center justify-center font-bold text-[#9ca3af] group-hover:bg-[#1e293b] group-hover:text-white transition-colors shrink-0">
                {idx + 1}
              </div>
              <div className="flex-1 px-4 py-3 border-r border-[#d1d5db] font-bold text-[#0f172a] flex items-center shrink-0 gap-3">
                <div className="w-6 h-6 rounded bg-slate-50 border border-slate-100 flex items-center justify-center text-slate-400">
                   <ShoppingBag size={12} />
                </div>
                {it.item}
              </div>
              <div className="w-64 px-4 py-3 border-r border-[#d1d5db] text-[#475569] flex items-center font-medium shrink-0 italic">
                {it.vendor || 'UNSPECIFIED VENDOR'}
              </div>
              <div className="w-32 px-4 py-3 border-r border-[#d1d5db] flex items-center justify-center shrink-0">
                <select 
                  value={it.status}
                  onChange={e => updateStatus(it.id, e.target.value)}
                  className={cn(
                    "w-full bg-white border border-[#d1d5db] px-2 py-0.5 rounded text-[10px] font-black uppercase text-center outline-none",
                    it.status === 'delivered' ? "text-emerald-600 border-emerald-100" : "text-[#1e293b] border-slate-200"
                  )}
                >
                  <option value="pending">PENDING</option>
                  <option value="ordered">ORDERED</option>
                  <option value="shipped">SHIPPED</option>
                  <option value="delivered">DELIVERED</option>
                </select>
              </div>
              <div className="w-48 px-4 py-3 border-r border-[#d1d5db] flex items-center gap-2 shrink-0">
                 <div className="flex-1 h-1.5 bg-slate-100 rounded-full overflow-hidden border border-slate-200">
                    <div className={cn(
                      "h-full transition-all",
                      it.status === 'delivered' ? "w-full bg-emerald-500" :
                      it.status === 'shipped' ? "w-2/3 bg-blue-500" :
                      it.status === 'ordered' ? "w-1/3 bg-amber-500" : "w-0"
                    )} />
                 </div>
                 <Truck size={14} className={cn("shrink-0", it.status === 'shipped' ? "text-blue-500 animate-pulse text-xs" : "text-slate-300")} />
              </div>
              <div className="w-16 px-4 py-3 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity shrink-0">
                <button 
                  onClick={() => deleteItem(it.id)}
                  className="p-1.5 hover:bg-red-50 text-[#94a3b8] hover:text-red-500 rounded transition-colors"
                >
                  <Trash2 size={14} />
                </button>
              </div>
            </div>
          ))
        )}

        {/* Footer Summary */}
        <div className="bg-[#f3f4f6] h-8 flex items-center px-10 text-[9px] font-black text-[#94a3b8] uppercase tracking-[0.2em] border-t border-[#d1d5db]">
          Items Ordered: {items.filter(i => i.status !== 'pending').length} | Fulfilled: {items.filter(i => i.status === 'delivered').length}
        </div>
      </div>
    </div>
  );
}
