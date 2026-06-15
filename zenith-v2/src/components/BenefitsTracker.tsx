import { useState, useEffect } from 'react';
import { db } from '../firebase';
import { collection, query, onSnapshot, addDoc, serverTimestamp, deleteDoc, doc, updateDoc } from 'firebase/firestore';
import { Benefit } from '../types';
import { Target, TrendingUp, Filter, Plus, Trash2, CheckCircle2, AlertCircle } from 'lucide-react';
import { cn } from '../lib/utils';

interface BenefitsTrackerProps {
  projectId: string;
}

export default function BenefitsTracker({ projectId }: BenefitsTrackerProps) {
  const [benefits, setBenefits] = useState<Benefit[]>([]);
  const [isAdding, setIsAdding] = useState(false);
  const [desc, setDesc] = useState('');
  const [kpi, setKpi] = useState('');
  const [target, setTarget] = useState('');

  useEffect(() => {
    const q = query(collection(db, 'projects', projectId, 'benefits'));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const bs = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Benefit));
      setBenefits(bs);
    });
    return unsubscribe;
  }, [projectId]);

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!desc || !kpi || !target) return;
    try {
      await addDoc(collection(db, 'projects', projectId, 'benefits'), {
        description: desc,
        kpi,
        targetValue: Number(target),
        actualValue: 0,
        status: 'pending'
      });
      setDesc('');
      setKpi('');
      setTarget('');
      setIsAdding(false);
    } catch (err) {
      console.error(err);
    }
  };

  const updateActual = async (id: string, val: string) => {
    const actual = Number(val);
    const bene = benefits.find(b => b.id === id);
    if (!bene) return;
    
    let status: any = 'pending';
    if (actual >= bene.targetValue) status = 'achieved';
    else if (actual > 0) status = 'pending';

    await updateDoc(doc(db, 'projects', projectId, 'benefits', id), { 
      actualValue: actual,
      status
    });
  };

  const deleteBenefit = async (id: string) => {
    if (!confirm("Delete this benefit tracker?")) return;
    await deleteDoc(doc(db, 'projects', projectId, 'benefits', id));
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between px-2">
         <div className="flex items-center gap-3">
            <Target size={24} className="text-[#0891b2]" />
            <div>
               <h3 className="text-xs font-black text-[#1e293b] uppercase tracking-widest italic">Value & Benefits Realization Ledger (BR-MAP)</h3>
               <p className="text-[10px] font-bold text-[#94a3b8] uppercase tracking-widest mt-0.5">Mapping Outputs to Strategic KPIs</p>
            </div>
         </div>
         <button 
          onClick={() => setIsAdding(true)}
          className="px-6 py-2 bg-[#0891b2] text-white text-[10px] font-black uppercase tracking-widest hover:bg-[#0e7490] shadow-lg shadow-cyan-900/10 transition-all flex items-center gap-2"
         >
           <Plus size={14} /> DEFINE_VALUE_NODE
         </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Input Card */}
        {isAdding && (
          <div className="bg-white border-2 border-[#0891b2] p-6 shadow-xl relative animate-in fade-in slide-in-from-top-2">
             <form onSubmit={handleAdd} className="space-y-4">
                <div className="space-y-1">
                   <label className="text-[9px] font-black uppercase text-[#94a3b8]">Benefit_Outcome</label>
                   <textarea 
                    autoFocus
                    required
                    value={desc} 
                    onChange={e => setDesc(e.target.value)}
                    className="w-full bg-[#f9fafb] border border-[#d1d5db] px-3 py-2 text-xs font-bold outline-none h-20 resize-none"
                    placeholder="e.g. 25% Reduction in logistics overhead"
                   />
                </div>
                <div className="grid grid-cols-2 gap-4">
                   <div className="space-y-1">
                      <label className="text-[9px] font-black uppercase text-[#94a3b8]">Baseline_KPI</label>
                      <input 
                        required
                        type="text" 
                        value={kpi} 
                        onChange={e => setKpi(e.target.value)}
                        className="w-full bg-[#f9fafb] border border-[#d1d5db] px-3 py-1.5 text-xs font-bold outline-none"
                        placeholder="OPEX_RATIO"
                      />
                   </div>
                   <div className="space-y-1">
                      <label className="text-[9px] font-black uppercase text-[#94a3b8]">Target_Value</label>
                      <input 
                        required
                        type="number" 
                        value={target} 
                        onChange={e => setTarget(e.target.value)}
                        className="w-full bg-[#f9fafb] border border-[#d1d5db] px-3 py-1.5 text-xs font-bold outline-none"
                      />
                   </div>
                </div>
                <div className="flex gap-2 pt-2">
                   <button type="submit" className="flex-1 py-1.5 bg-[#0891b2] text-white text-[9px] font-black uppercase tracking-widest">COMMIT_BENEFIT</button>
                   <button type="button" onClick={() => setIsAdding(false)} className="px-4 py-1.5 bg-white border border-[#d1d5db] text-[#6b7280] text-[9px] font-black uppercase tracking-widest">ABORT</button>
                </div>
             </form>
          </div>
        )}

        {/* Benefits Grid */}
        {benefits.length === 0 && !isAdding ? (
          <div className="col-span-full h-40 border border-dashed border-[#d1d5db] flex items-center justify-center text-[#94a3b8] italic text-xs font-bold uppercase tracking-widest">
            Benefits mapping currently uninitialized.
          </div>
        ) : (
          benefits.map((bene) => (
            <div key={bene.id} className="bg-white border border-[#d1d5db] flex flex-col group relative overflow-hidden">
               <div className={cn(
                 "absolute top-0 right-0 w-16 h-16 opacity-10 -mr-6 -mt-6 rotate-12",
                 bene.status === 'achieved' ? 'text-emerald-500' : 'text-[#0891b2]'
               )}>
                  <Target size={64} />
               </div>

               <div className="p-6 flex-1">
                  <div className="flex items-center gap-2 mb-3">
                     <span className="text-[8px] font-black text-[#0891b2] border border-[#0891b2] px-1.5 py-0.5 uppercase tracking-widest">{bene.kpi}</span>
                     {bene.status === 'achieved' && (
                       <span className="text-[8px] font-black text-emerald-600 bg-emerald-50 px-1.5 py-0.5 uppercase flex items-center gap-1">
                          <CheckCircle2 size={10} /> CRITICAL_VALUE_REALIZED
                       </span>
                     )}
                  </div>
                  <h4 className="text-xs font-black text-[#1e293b] uppercase tracking-tighter leading-tight mb-4 min-h-[2rem]">{bene.description}</h4>
                  
                  <div className="space-y-4">
                     <div className="flex items-center justify-between">
                        <span className="text-[9px] font-black text-[#94a3b8] uppercase tracking-widest">Target: {bene.targetValue}</span>
                        <div className="flex items-center gap-2">
                           <span className="text-[9px] font-black text-[#374151] uppercase tracking-widest">Actual:</span>
                           <input 
                              type="number"
                              value={bene.actualValue}
                              onChange={e => updateActual(bene.id, e.target.value)}
                              className="w-16 bg-[#f9fafb] border border-[#d1d5db] px-2 py-0.5 text-[10px] font-bold outline-none text-right focus:bg-white"
                           />
                        </div>
                     </div>

                     {/* Progress Gauge */}
                     <div className="space-y-1">
                        <div className="h-1.5 bg-[#f3f4f6] rounded-full overflow-hidden border border-[#d1d5db]">
                           <div 
                              className={cn(
                                "h-full transition-all duration-1000",
                                bene.status === 'achieved' ? 'bg-emerald-500' : 'bg-[#0891b2]'
                              )}
                              style={{ width: `${Math.min(100, (bene.actualValue / bene.targetValue) * 100)}%` }}
                           />
                        </div>
                        <div className="flex justify-between text-[8px] font-black uppercase text-[#94a3b8]">
                           <span>{((bene.actualValue / bene.targetValue) * 100).toFixed(0)}% REALIZED</span>
                           {bene.status !== 'achieved' && <span>GAP: {Math.max(0, bene.targetValue - bene.actualValue)} Units</span>}
                        </div>
                     </div>
                  </div>
               </div>

               <button 
                  onClick={() => deleteBenefit(bene.id)}
                  className="p-2 border-t border-[#f1f5f9] flex items-center justify-center text-slate-300 hover:text-red-500 hover:bg-slate-50 transition-all opacity-0 group-hover:opacity-100"
               >
                  <Trash2 size={14} /> <span className="ml-2 text-[9px] font-black uppercase">Purge Benefit Node</span>
               </button>
            </div>
          ))
        )}
      </div>

      <div className="bg-[#f8fafc] border-y border-[#d1d5db] p-8 mt-12 grid grid-cols-1 md:grid-cols-3 divide-y md:divide-y-0 md:divide-x divide-[#d1d5db]">
         <div className="py-4 md:py-0 md:px-6">
            <h5 className="text-[10px] font-black text-[#0891b2] uppercase tracking-[0.2em] mb-2">Benefit Accumulation</h5>
            <p className="text-[20px] font-black text-[#1e293b] tabular-nums">{(benefits.reduce((acc, b) => acc + (b.actualValue / b.targetValue), 0) / (benefits.length || 1) * 100).toFixed(1)}%</p>
            <p className="text-[9px] font-bold text-[#94a3b8] uppercase tracking-widest mt-1">Average Portfolio Realization</p>
         </div>
         <div className="py-4 md:py-0 md:px-6">
            <h5 className="text-[10px] font-black text-[#0891b2] uppercase tracking-[0.2em] mb-2">strategic nodes</h5>
            <p className="text-[20px] font-black text-[#1e293b] tabular-nums">{benefits.length.toString().padStart(2, '0')}</p>
            <p className="text-[9px] font-bold text-[#94a3b8] uppercase tracking-widest mt-1">Mapped Deliverables</p>
         </div>
         <div className="py-4 md:py-0 md:px-6">
            <h5 className="text-[10px] font-black text-[#0891b2] uppercase tracking-[0.2em] mb-2">Value variance</h5>
            <p className="text-[20px] font-black text-amber-600 tabular-nums">-{benefits.filter(b => b.status === 'pending').length}</p>
            <p className="text-[9px] font-bold text-[#94a3b8] uppercase tracking-widest mt-1">Pending Achievement</p>
         </div>
      </div>
    </div>
  );
}
