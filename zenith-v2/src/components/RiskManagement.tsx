import { useState, useEffect } from 'react';
import { Risk } from '../types';
import { db } from '../firebase';
import { collection, query, onSnapshot, addDoc, serverTimestamp, deleteDoc, doc } from 'firebase/firestore';
import { AlertTriangle, Wand2, Trash2, Table } from 'lucide-react';
import { assessrisks } from '../services/gemini';
import { cn } from '../lib/utils';
import { motion, AnimatePresence } from 'motion/react';

interface RiskManagementProps {
  projectId: string;
  projectDescription: string;
}

export default function RiskManagement({ projectId, projectDescription }: RiskManagementProps) {
  const [risks, setRisks] = useState<Risk[]>([]);
  const [isGenerating, setIsGenerating] = useState(false);

  useEffect(() => {
    const q = query(collection(db, 'projects', projectId, 'risks'));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const rs = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Risk));
      setRisks(rs);
    });
    return unsubscribe;
  }, [projectId]);

  const handleGenerateRisks = async () => {
    setIsGenerating(true);
    try {
      const generated = await assessrisks(projectDescription);
      const batch = generated.map((r: any) => 
        addDoc(collection(db, 'projects', projectId, 'risks'), {
          ...r,
          projectId,
          status: 'identified',
          createdAt: serverTimestamp()
        })
      );
      await Promise.all(batch);
    } catch (err) {
      console.error(err);
    } finally {
      setIsGenerating(false);
    }
  };

  const deleteRisk = async (id: string) => {
    try {
      await deleteDoc(doc(db, 'projects', projectId, 'risks', id));
    } catch (err) {
      console.error(err);
    }
  };

  const headers = [
    { label: 'RISK_ID', width: 'w-20' },
    { label: 'EVENT DESCRIPTION', width: 'flex-1' },
    { label: 'IMPACT', width: 'w-24' },
    { label: 'PROBABILITY', width: 'w-24' },
    { label: 'RISK_SCORE', width: 'w-28' },
    { label: 'MITIGATION STRATEGY', width: 'flex-1' },
    { label: 'ACTION', width: 'w-16' },
  ];

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between px-2">
        <div className="flex items-center gap-2">
           <Table size={18} className="text-[#92400e]" /> 
           <h3 className="text-xs font-black text-[#374151] uppercase tracking-widest italic text-left">Quantitative Risk Register (RISK-LOG)</h3>
        </div>
        <button 
          onClick={handleGenerateRisks}
          disabled={isGenerating}
          className="flex items-center gap-1.5 px-3 py-1.5 bg-[#92400e] text-white rounded shadow-sm hover:bg-[#78350f] transition-all text-[10px] font-black uppercase tracking-widest"
        >
          {isGenerating ? 'Recalculating...' : <><Wand2 size={14} /> Run AI Simulation</>}
        </button>
      </div>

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
        {risks.length === 0 ? (
          <div className="h-40 flex items-center justify-center text-[#9ca3af] italic border-b border-[#d1d5db] bg-white">
            Current theoretical project risk is zero. Run AI assessment to simulate threats.
          </div>
        ) : (
          risks.map((risk, idx) => {
            const score = risk.impact * risk.probability;
            return (
              <div key={risk.id} className="flex border-b border-[#d1d5db] hover:bg-amber-50 group transition-colors">
                <div className="w-10 border-r border-[#d1d5db] bg-[#f9fafb] flex items-center justify-center font-bold text-[#9ca3af] group-hover:bg-[#92400e] group-hover:text-white transition-colors shrink-0">
                  {idx + 1}
                </div>
                <div className="w-20 px-4 py-3 border-r border-[#d1d5db] font-mono text-[#64748b] flex items-center shrink-0">
                  R-{idx+1}
                </div>
                <div className="flex-1 px-4 py-3 border-r border-[#d1d5db] font-bold text-[#0f172a] shrink-0 flex items-center gap-3 text-left">
                  <AlertTriangle size={14} className={cn(score > 15 ? 'text-red-500 animate-pulse' : 'text-amber-500')} />
                  {risk.title}
                </div>
                <div className="w-24 px-4 py-3 border-r border-[#d1d5db] flex items-center justify-center font-bold text-slate-400">
                   {risk.impact}/5
                </div>
                <div className="w-24 px-4 py-3 border-r border-[#d1d5db] flex items-center justify-center font-bold text-slate-400">
                   {risk.probability}/5
                </div>
                <div className="w-28 px-4 py-3 border-r border-[#d1d5db] flex items-center justify-center shrink-0">
                  <span className={cn(
                    "px-3 py-1 rounded-sm text-[9px] font-black border uppercase tracking-widest shadow-sm",
                    score > 15 ? "bg-red-600 text-white border-red-700" :
                    score > 8 ? "bg-amber-100 text-amber-700 border-amber-200" :
                    "bg-blue-100 text-blue-700 border-blue-200"
                  )}>
                    SCORE: {score}
                  </span>
                </div>
                <div className="flex-1 px-4 py-3 border-r border-[#d1d5db] text-[#475569] font-medium shrink-0 flex items-center text-left italic leading-relaxed">
                   {risk.mitigationPlan}
                </div>
                <div className="w-16 px-4 py-3 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity shrink-0">
                  <button 
                    onClick={() => deleteRisk(risk.id)}
                    className="p-1.5 hover:bg-red-50 text-[#94a3b8] hover:text-red-500 rounded transition-colors"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              </div>
            );
          })
        )}

        {/* Footer Audit */}
        <div className="bg-[#f3f4f6] h-8 flex items-center px-10 text-[9px] font-black text-[#94a3b8] uppercase tracking-[0.2em] border-t border-[#d1d5db]">
          Identified Hazards: {risks.length} | Severity Index: {risks.filter(r => r.impact*r.probability > 15).length} High Impact
        </div>
      </div>
    </div>
  );
}
