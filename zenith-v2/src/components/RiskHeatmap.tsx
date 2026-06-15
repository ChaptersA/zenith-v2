import { Risk } from '../types';
import { cn } from '../lib/utils';
import { ShieldAlert, Info } from 'lucide-react';

interface RiskHeatmapProps {
  risks: Risk[];
}

export default function RiskHeatmap({ risks }: RiskHeatmapProps) {
  const grid = [5, 4, 3, 2, 1]; // Impacts
  const probabilityScale = [1, 2, 3, 4, 5]; // Probabilities

  const getRiskAt = (impact: number, prob: number) => {
    return risks.filter(r => r.impact === impact && r.probability === prob && r.status !== 'closed');
  };

  const getCellColor = (impact: number, prob: number) => {
    const score = impact * prob;
    if (score >= 15) return 'bg-red-500/10 hover:bg-red-500/20 text-red-700 border-red-200';
    if (score >= 8) return 'bg-amber-500/10 hover:bg-amber-500/20 text-amber-700 border-amber-200';
    return 'bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-700 border-emerald-200';
  };

  return (
    <div className="bg-white border border-[#d1d5db] overflow-hidden flex flex-col md:flex-row">
      {/* Risk Matrix */}
      <div className="p-6 border-r border-[#d1d5db] bg-[#f9fafb] shrink-0">
         <div className="flex items-center gap-2 mb-6">
            <ShieldAlert size={18} className="text-[#15803d]" />
            <span className="text-[10px] font-black uppercase tracking-[0.2em] text-[#374151]">Risk_Heatmap_v1.2</span>
         </div>

         <div className="flex gap-2">
            {/* Impact Label */}
            <div className="flex flex-col justify-around py-10">
               <div className="text-[9px] font-black text-[#9ca3af] -rotate-90 whitespace-nowrap">IMPACT_SCALE</div>
            </div>

            <div className="flex flex-col">
               {grid.map(impact => (
                 <div key={impact} className="flex">
                    <div className="w-8 h-12 flex items-center justify-center text-[10px] font-bold text-[#64748b] bg-white border border-[#d1d5db] -mr-[1px] -mb-[1px]">
                       {impact}
                    </div>
                    {probabilityScale.map(prob => {
                      const cellRisks = getRiskAt(impact, prob);
                      return (
                        <div 
                          key={`${impact}-${prob}`}
                          className={cn(
                            "w-12 h-12 border border-[#d1d5db] -mr-[1px] -mb-[1px] transition-all flex flex-wrap items-center justify-center p-0.5 relative group",
                            getCellColor(impact, prob)
                          )}
                        >
                           {cellRisks.length > 0 && (
                             <div className="flex flex-wrap gap-0.5 justify-center">
                                {cellRisks.map((_, i) => (
                                  <div key={i} className="w-2 h-2 rounded-full bg-current shadow-sm" />
                                ))}
                             </div>
                           )}
                           
                           {/* Tooltip */}
                           <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 hidden group-hover:block z-20 pointer-events-none">
                              <div className="bg-slate-900 text-white text-[9px] px-2 py-1 rounded shadow-xl whitespace-nowrap font-black uppercase">
                                {cellRisks.length} Risks (Impact: {impact}, Prob: {prob})
                              </div>
                           </div>
                        </div>
                      );
                    })}
                 </div>
               ))}
               
               {/* Probability Labels */}
               <div className="flex ml-8">
                  {probabilityScale.map(prob => (
                    <div key={prob} className="w-12 h-8 flex items-center justify-center text-[10px] font-bold text-[#64748b]">
                       {prob}
                    </div>
                  ))}
               </div>
               <div className="text-center ml-8 text-[9px] font-black text-[#9ca3af] uppercase tracking-widest mt-2">Probability_Matrix</div>
            </div>
         </div>
      </div>

      {/* Risk Metrics Dashboard */}
      <div className="flex-1 p-6 space-y-6">
         <div className="space-y-4">
            <div className="flex items-center gap-2">
               <Info size={14} className="text-[#9ca3af]" />
               <span className="text-[10px] font-extrabold text-[#64748b] uppercase tracking-widest">Statistical_Exposure</span>
            </div>

            <div className="grid grid-cols-2 lg:grid-cols-3 gap-4">
               <div className="bg-[#f8fafc] border border-[#e2e8f0] p-4">
                  <p className="text-[8px] font-black text-[#94a3b8] uppercase mb-1">Max_Score</p>
                  <p className="text-xl font-black text-red-600">
                    {Math.max(0, ...risks.map(r => r.impact * r.probability))}
                  </p>
               </div>
               <div className="bg-[#f8fafc] border border-[#e2e8f0] p-4">
                  <p className="text-[8px] font-black text-[#94a3b8] uppercase mb-1">Avg_Severity</p>
                  <p className="text-xl font-black text-amber-600">
                    {risks.length > 0 
                      ? (risks.reduce((acc, r) => acc + (r.impact * r.probability), 0) / risks.length).toFixed(1)
                      : '0.0'}
                  </p>
               </div>
               <div className="bg-[#f8fafc] border border-[#e2e8f0] p-4">
                  <p className="text-[8px] font-black text-[#94a3b8] uppercase mb-1">Alert_Nodes</p>
                  <p className="text-xl font-black text-red-600">
                    {risks.filter(r => r.impact * r.probability >= 15).length}
                  </p>
               </div>
            </div>
         </div>

         <div className="p-4 bg-emerald-50 border border-emerald-100 rounded text-[10px] text-emerald-800 font-bold leading-relaxed">
            <p className="uppercase font-black mb-1 tracking-widest underline decoration-emerald-300 decoration-2">Governance Note:</p>
            Risk heatmap is updated in real-time. Nodes in red quadrants require immediate mitigation plans and stakeholder notification according to the Risk Management Framework v4.0.
         </div>
      </div>
    </div>
  );
}
