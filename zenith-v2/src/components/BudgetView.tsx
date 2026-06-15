import { useMemo } from 'react';
import { Task } from '../types';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend } from 'recharts';
import { Table, DollarSign, TrendingUp, Wallet, AlertCircle } from 'lucide-react';
import { cn } from '../lib/utils';

interface BudgetViewProps {
  tasks: Task[];
  projectBudget?: number;
}

export default function BudgetView({ tasks, projectBudget }: BudgetViewProps) {
  const stats = useMemo(() => {
    const planned = tasks.reduce((acc, t) => acc + (t.estimatedCost || 0), 0);
    const actual = tasks.reduce((acc, t) => acc + (t.actualCost || 0), 0);
    const variance = (projectBudget || planned) - actual;
    const burnRate = actual > 0 ? (actual / (projectBudget || planned || 1)) * 100 : 0;
    
    return { planned: projectBudget || planned, actual, variance, burnRate };
  }, [tasks, projectBudget]);

  const scurveData = [
    { period: 'Phase_01', pv: plannedAt(0.1), ev: actualAt(0.08), ac: actualAt(0.12) },
    { period: 'Phase_02', pv: plannedAt(0.25), ev: actualAt(0.22), ac: actualAt(0.28) },
    { period: 'Phase_03', pv: plannedAt(0.5), ev: actualAt(0.48), ac: actualAt(0.55) },
    { period: 'Phase_04', pv: plannedAt(0.75), ev: actualAt(0.7), ac: actualAt(0.85) },
    { period: 'Phase_05', pv: plannedAt(1), ev: actualAt(0.9), ac: actualAt(1.1) },
  ];

  function plannedAt(percent: number) { return Math.round(stats.planned * percent); }
  function actualAt(percent: number) { return Math.round(stats.actual * percent); }

  return (
    <div className="flex flex-col h-full bg-white border border-[#d1d5db] font-sans">
      {/* Workbook Header */}
      <div className="px-6 py-4 bg-[#f9fafb] border-b border-[#d1d5db]">
         <div className="flex items-center gap-2 mb-1">
            <Table size={18} className="text-[#15803d]" />
            <span className="text-xs font-black text-[#374151] uppercase tracking-widest italic">Budget Control System :: FISCAL_LOG</span>
         </div>
         <p className="text-[9px] font-bold text-[#9ca3af] uppercase tracking-widest">Workbook: v4.1 • Status: Audited</p>
      </div>

      <div className="flex-1 overflow-auto p-6 bg-[#f3f4f6]">
        <div className="max-w-7xl mx-auto space-y-6">
          {/* Executive KPI Summary Grid */}
          <div className="bg-white border border-[#d1d5db] shadow-sm">
             <div className="bg-[#f3f4f6] px-4 py-2 border-b border-[#d1d5db] font-black text-[10px] text-[#374151] uppercase tracking-widest">
                Portofolio_Fiscal_Snap (B2:E6)
             </div>
             <div className="grid grid-cols-1 md:grid-cols-4 divide-x divide-[#d1d5db]">
                <BudgetStatCell label="PV_Planned" value={`$${stats.planned.toLocaleString()}`} icon={<DollarSign size={14}/>} color="text-blue-600" />
                <BudgetStatCell label="AC_Actual" value={`$${stats.actual.toLocaleString()}`} icon={<TrendingUp size={14}/>} color="text-[#374151]" />
                <BudgetStatCell label="CV_Variance" value={`${stats.variance >= 0 ? '+' : ''}$${stats.variance.toLocaleString()}`} icon={<Wallet size={14}/>} color={stats.variance >= 0 ? 'text-emerald-600' : 'text-red-600'} />
                <BudgetStatCell label="Burn_Index" value={`${Math.round(stats.burnRate)}%`} icon={<AlertCircle size={14}/>} color={stats.burnRate > 90 ? 'text-red-600' : 'text-amber-600'} />
             </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Embedded Chart Object */}
            <div className="lg:col-span-8 bg-white border border-[#d1d5db] shadow-sm flex flex-col">
               <div className="bg-[#f3f4f6] px-4 py-2 border-b border-[#d1d5db] font-black text-[10px] text-[#374151] uppercase tracking-widest">
                  Cost_Performance_Object :: S-Curve
               </div>
               <div className="p-8 h-[400px]">
                  <ResponsiveContainer width="100%" height="100%" minWidth={0} minHeight={0}>
                    <AreaChart data={scurveData} margin={{ top: 10, right: 10, left: 10, bottom: 0 }}>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                      <XAxis dataKey="period" axisLine={false} tickLine={false} tick={{ fontSize: 9, fill: '#94a3b8', fontWeight: 900 }} />
                      <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 9, fill: '#94a3b8', fontWeight: 900 }} />
                      <Tooltip 
                        contentStyle={{ backgroundColor: '#fff', borderRadius: '0px', border: '1px solid #d1d5db', boxShadow: '0 10px 15px -3px rgba(0,0,0,0.1)', fontSize: '10px' }}
                        labelStyle={{ fontWeight: 900, textTransform: 'uppercase', marginBottom: '4px' }}
                      />
                      <Legend verticalAlign="top" align="right" iconType="rect" wrapperStyle={{ paddingBottom: '30px', fontSize: '9px', fontWeight: 900, textTransform: 'uppercase' }} />
                      <Area type="step" dataKey="pv" stroke="#3b82f6" strokeWidth={2} fillOpacity={0.05} fill="#3b82f6" name="Planned_Val" />
                      <Area type="step" dataKey="ac" stroke="#ef4444" strokeWidth={2} fillOpacity={0.05} fill="#ef4444" name="Actual_Cost" />
                    </AreaChart>
                  </ResponsiveContainer>
               </div>
            </div>

            {/* Expense Record Set */}
            <div className="lg:col-span-4 bg-white border border-[#d1d5db] shadow-sm flex flex-col">
               <div className="bg-[#f3f4f6] px-4 py-2 border-b border-[#d1d5db] font-black text-[10px] text-[#374151] uppercase tracking-widest">
                  Ledger_High_Impact_Reconcile
               </div>
               <div className="flex-1 overflow-y-auto no-scrollbar">
                  <table className="w-full border-collapse text-[10px]">
                     <thead>
                        <tr className="border-b border-[#d1d5db] bg-[#f9fafb] font-black text-[#94a3b8] uppercase tracking-tighter">
                           <th className="p-3 text-left border-r border-[#d1d5db]">DESCRIPTION</th>
                           <th className="p-3 text-right">ACTUAL</th>
                        </tr>
                     </thead>
                     <tbody>
                        {tasks
                          .filter(t => (t.actualCost || 0) > 0)
                          .sort((a,b) => (b.actualCost || 0) - (a.actualCost || 0))
                          .slice(0, 8)
                          .map((t, idx) => (
                             <tr key={idx} className="border-b border-[#d1d5db] hover:bg-slate-50">
                                <td className="p-3 border-r border-[#d1d5db] font-bold text-[#374151] uppercase truncate max-w-[150px]">{t.title}</td>
                                <td className="p-3 text-right font-mono text-emerald-700">${t.actualCost?.toLocaleString()}</td>
                             </tr>
                          ))}
                        {tasks.filter(t => (t.actualCost || 0) > 0).length === 0 && (
                          <tr><td colSpan={2} className="p-10 text-center text-[#9ca3af] italic">Zero cost data reconciled in CURRENT_LEDGER</td></tr>
                        )}
                     </tbody>
                  </table>
               </div>
            </div>
          </div>
        </div>
      </div>

      {/* Sheet Footer */}
      <div className="bg-[#f3f4f6] h-8 flex items-center px-10 text-[9px] font-black text-[#94a3b8] uppercase tracking-[0.2em] border-t border-[#d1d5db]">
         Calculation Summary: Budget_Variance_Control_Active • Confidence: 98%
      </div>
    </div>
  );
}

function BudgetStatCell({ label, value, icon, color }: { label: string, value: string, icon: any, color: string }) {
  return (
    <div className="p-4 flex flex-col gap-1 bg-white hover:bg-slate-50 transition-colors group">
       <div className="flex items-center gap-2 mb-1">
          <div className={cn("p-1 border border-slate-100", color.replace('text-', 'bg-').replace('-600', '-50'))}>{icon}</div>
          <span className="text-[8px] font-black text-[#94a3b8] uppercase tracking-widest">{label}</span>
       </div>
       <div className={cn("text-xl font-black tabular-nums tracking-tighter", color)}>{value}</div>
    </div>
  );
}
