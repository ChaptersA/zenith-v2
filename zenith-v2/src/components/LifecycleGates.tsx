import { useState, useEffect } from 'react';
import { db } from '../firebase';
import { collection, query, onSnapshot, addDoc, serverTimestamp, orderBy, deleteDoc, doc, updateDoc } from 'firebase/firestore';
import { PhaseGate } from '../types';
import { CheckCircle2, Circle, AlertCircle, ShieldCheck, ChevronRight, Lock } from 'lucide-react';
import { cn } from '../lib/utils';

interface LifecycleGatesProps {
  projectId: string;
}

const PHASES = [
  { id: 'initiation', label: 'PHASE 01: INITIATION', desc: 'Project definition and charter approval' },
  { id: 'planning', label: 'PHASE 02: PLANNING', desc: 'WBS, Budgeting, and Resource allocation' },
  { id: 'execution', label: 'PHASE 03: EXECUTION', desc: 'Directing and managing project work' },
  { id: 'closure', label: 'PHASE 04: CLOSURE', desc: 'Handover and lessons learned capture' },
];

export default function LifecycleGates({ projectId }: LifecycleGatesProps) {
  const [gates, setGates] = useState<PhaseGate[]>([]);

  useEffect(() => {
    const q = query(collection(db, 'projects', projectId, 'gates'));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const gs = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as PhaseGate));
      setGates(gs);
    });
    return unsubscribe;
  }, [projectId]);

  const approvePhase = async (phaseName: string) => {
    if (!confirm(`Authorize transition out of ${phaseName}? This is a formal sign-off.`)) return;
    try {
      await addDoc(collection(db, 'projects', projectId, 'gates'), {
        phaseName,
        status: 'approved',
        approvedAt: serverTimestamp(),
        approvedBy: 'Authenticated_Manager'
      });
      // Optionally update project status
    } catch (err) {
      console.error(err);
    }
  };

  return (
    <div className="space-y-8 max-w-4xl mx-auto py-6">
      <div className="text-center space-y-2 mb-10">
         <h2 className="text-sm font-black text-[#1e293b] uppercase tracking-[0.3em]">Project_Lifecycle_Governance</h2>
         <p className="text-[10px] font-bold text-[#64748b] uppercase tracking-widest">Formal Phase-Gate Control System</p>
      </div>

      <div className="space-y-4">
        {PHASES.map((phase, idx) => {
          const isApproved = gates.some(g => g.phaseName === phase.id && g.status === 'approved');
          const isCurrent = !isApproved && (idx === 0 || gates.some(g => g.phaseName === PHASES[idx-1].id && g.status === 'approved'));

          return (
            <div 
              key={phase.id} 
              className={cn(
                "relative bg-white border p-6 flex items-center gap-6 transition-all",
                isApproved ? "border-emerald-200 shadow-sm" : 
                isCurrent ? "border-[#1e293b] ring-1 ring-[#1e293b] shadow-xl" : "border-[#d1d5db] opacity-60"
              )}
            >
              <div className={cn(
                "w-12 h-12 flex items-center justify-center shrink-0 border-2 rounded-full",
                isApproved ? "bg-emerald-500 border-emerald-500 text-white" : 
                isCurrent ? "bg-white border-[#1e293b] text-[#1e293b] animate-pulse" : "bg-slate-50 border-[#d1d5db] text-[#94a3b8]"
              )}>
                 {isApproved ? <ShieldCheck size={24} /> : <span className="font-black italic">0{idx + 1}</span>}
              </div>

              <div className="flex-1">
                 <h4 className={cn("text-xs font-black uppercase tracking-widest", isApproved ? "text-emerald-700" : "text-[#1e293b]")}>
                   {phase.label}
                 </h4>
                 <p className="text-[10px] text-[#64748b] font-medium mt-1 uppercase italic tracking-tighter">{phase.desc}</p>
                 
                 {isApproved && (
                   <div className="mt-3 flex items-center gap-4">
                      <span className="text-[8px] font-black text-emerald-600 uppercase bg-emerald-50 px-2 py-0.5 rounded-sm">SIGNED_OFF_AUTHORITATIVE</span>
                      <span className="text-[8px] font-bold text-[#94a3b8] uppercase tracking-widest">
                        SIGNED: {gates.find(g => g.phaseName === phase.id)?.approvedAt?.toDate?.().toLocaleDateString()}
                      </span>
                   </div>
                 )}
              </div>

              <div>
                {!isApproved && isCurrent && (
                  <button 
                    onClick={() => approvePhase(phase.id)}
                    className="px-6 py-2 bg-[#1e293b] text-white text-[9px] font-black uppercase tracking-widest hover:bg-emerald-600 transition-colors flex items-center gap-2"
                  >
                    AUTHORIZE_TRANSITION <ChevronRight size={12} />
                  </button>
                )}
                {!isApproved && !isCurrent && (
                  <div className="text-[#94a3b8] flex items-center gap-2">
                     <Lock size={14} />
                     <span className="text-[9px] font-black uppercase tracking-widest">PHASE_LOCKED</span>
                  </div>
                )}
              </div>

              {/* Connector Line */}
              {idx < PHASES.length - 1 && (
                <div className="absolute -bottom-4 left-12 w-0.5 h-4 bg-[#d1d5db]" />
              )}
            </div>
          );
        })}
      </div>

      <div className="bg-[#f8fafc] border border-dashed border-[#d1d5db] p-8 text-center mt-12">
         <p className="text-[9px] font-black text-[#94a3b8] uppercase tracking-[0.2em] leading-relaxed">
            Note: Phase-gate sign-offs are permanent audit artifacts. <br/>
            Transition between stages requires 100% agreement from the steering committee.
         </p>
      </div>
    </div>
  );
}
