import { useState, useEffect } from 'react';
import { FinancialSnapshot } from '../types';
import { db } from '../firebase';
import { collection, query, onSnapshot, addDoc, serverTimestamp, orderBy } from 'firebase/firestore';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, AreaChart, Area } from 'recharts';
import { DollarSign, BarChart2, TrendingUp, Filter } from 'lucide-react';
import { cn, safeDate } from '../lib/utils';

interface FinancialsProps {
  projectId: string;
  projectBudget: number;
}

export default function Financials({ projectId, projectBudget }: FinancialsProps) {
  const [snapshots, setSnapshots] = useState<FinancialSnapshot[]>([]);
  const [isAdding, setIsAdding] = useState(false);
  const [newPV, setNewPV] = useState('');
  const [newAC, setNewAC] = useState('');
  const [newEV, setNewEV] = useState('');

  useEffect(() => {
    const q = query(collection(db, 'projects', projectId, 'financials'), orderBy('date', 'asc'));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const is = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as FinancialSnapshot));
      setSnapshots(is);
    });
    return unsubscribe;
  }, [projectId]);

  const handleAddSnapshot = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await addDoc(collection(db, 'projects', projectId, 'financials'), {
        plannedValue: Number(newPV),
        actualCost: Number(newAC),
        earnedValue: Number(newEV),
        date: serverTimestamp(),
      });
      setNewPV('');
      setNewAC('');
      setNewEV('');
      setIsAdding(false);
    } catch (err) {
      console.error(err);
    }
  };

  const latest = snapshots[snapshots.length - 1];
  const cpi = latest ? (latest.earnedValue / latest.actualCost) || 0 : 1;
  const spi = latest ? (latest.earnedValue / latest.plannedValue) || 0 : 1;

  const chartData = snapshots.map(s => ({
    ...s,
    dateLabel: safeDate(s.date)?.toLocaleDateString() || 'N/A'
  }));

  return (
    <div className="space-y-6">
      {/* EVM Key Metrics */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <KPICard 
          label="Budget At Completion (BAC)" 
          value={projectBudget} 
          icon={<DollarSign size={16}/>} 
        />
        <KPICard 
          label="Cost Performance Index (CPI)" 
          value={cpi.toFixed(2)} 
          subLabel={cpi < 1 ? "OVER BUDGET" : "UNDER BUDGET"}
          status={cpi < 1 ? 'error' : 'success'}
          icon={<Filter size={16}/>} 
        />
        <KPICard 
          label="Schedule Performance Index (SPI)" 
          value={spi.toFixed(2)} 
          subLabel={spi < 1 ? "BEHIND SCHEDULE" : "AHEAD OF SCHEDULE"}
          status={spi < 1 ? 'error' : 'success'}
          icon={<TrendingUp size={16}/>} 
        />
        <KPICard 
          label="Estimate At Completion (EAC)" 
          value={latest ? (projectBudget / cpi).toFixed(0) : projectBudget} 
          icon={<BarChart2 size={16}/>} 
        />
      </div>

      <div className="flex flex-col lg:flex-row gap-6">
        {/* S-Curve Chart */}
        <div className="flex-1 bg-white border border-[#d1d5db] p-6 shadow-sm flex flex-col min-h-[400px]">
          <div className="flex items-center justify-between mb-6">
             <div className="flex items-center gap-2">
                <div className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                <h3 className="text-xs font-black text-[#374151] uppercase tracking-widest italic">Performance Baseline Analysis (S-Curve)</h3>
             </div>
             <button 
              onClick={() => setIsAdding(true)}
              className="text-[9px] font-black uppercase text-emerald-600 border border-emerald-600 px-3 py-1 hover:bg-emerald-50 transition-all"
             >
                LOG_PERIOD_DATA
             </button>
          </div>

          <div className="flex-1 min-h-[300px]">
             <ResponsiveContainer width="100%" height="100%" minWidth={0} minHeight={0}>
                <AreaChart data={chartData}>
                  <defs>
                    <linearGradient id="colorPV" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#15803d" stopOpacity={0.1}/>
                      <stop offset="95%" stopColor="#15803d" stopOpacity={0}/>
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                  <XAxis dataKey="dateLabel" hide />
                  <YAxis tick={{ fontSize: 10, fontWeight: 'bold', fill: '#64748b' }} axisLine={false} tickLine={false} />
                  <Tooltip 
                    contentStyle={{ borderRadius: '0px', border: '1px solid #d1d5db', fontSize: '10px', textTransform: 'uppercase', fontWeight: 800 }}
                  />
                  <Legend wrapperStyle={{ fontSize: '10px', fontWeight: 800, textTransform: 'uppercase' }} />
                  <Area type="monotone" dataKey="plannedValue" name="Planned Value (PV)" stroke="#15803d" fillOpacity={1} fill="url(#colorPV)" />
                  <Area type="monotone" dataKey="actualCost" name="Actual Cost (AC)" stroke="#ef4444" fillOpacity={0} />
                  <Area type="monotone" dataKey="earnedValue" name="Earned Value (EV)" stroke="#3b82f6" fillOpacity={0} />
                </AreaChart>
             </ResponsiveContainer>
          </div>
        </div>

        {/* Narrative & Entry */}
        <div className="w-full lg:w-80 space-y-6">
           {isAdding && (
             <div className="bg-[#f8fafc] border border-[#d1d5db] p-6 space-y-4">
                <h4 className="text-[10px] font-black text-[#374151] uppercase tracking-widest border-b border-[#d1d5db] pb-2">Periodic financial Input</h4>
                <form onSubmit={handleAddSnapshot} className="space-y-4">
                   <EntryField label="Planned Value" value={newPV} onChange={setNewPV} />
                   <EntryField label="Actual Cost" value={newAC} onChange={setNewAC} />
                   <EntryField label="Earned Value" value={newEV} onChange={setNewEV} />
                   <div className="flex gap-2">
                      <button type="submit" className="flex-1 py-1.5 bg-[#15803d] text-white text-[9px] font-black uppercase tracking-widest">COMMIT</button>
                      <button onClick={() => setIsAdding(false)} className="px-4 py-1.5 bg-white border border-[#d1d5db] text-[#6b7280] text-[9px] font-black uppercase tracking-widest">ABORT</button>
                   </div>
                </form>
             </div>
           )}

           <div className="bg-white border border-[#d1d5db] p-4 text-[10px] font-bold text-[#64748b] leading-relaxed">
              <span className="text-[#15803d] font-black">EVM ANALYSIS:</span> Under Level 5 PMO maturity, we track variance from the baseline in real-time. 
              {cpi < 1 && " Current data indicates cost inefficiency (CPI < 1.0). "}
              {spi < 1 && " Schedule slippage detected (SPI < 1.0). "}
              Corrective actions should be logged via a Change Request if variance exceeds 10%.
           </div>
        </div>
      </div>
    </div>
  );
}

function KPICard({ label, value, subLabel, status, icon }: { label: string, value: string | number, subLabel?: string, status?: 'success' | 'error', icon: any }) {
  return (
    <div className="bg-white border border-[#d1d5db] p-4 group hover:border-[#15803d] transition-colors relative overflow-hidden">
      <div className="absolute top-0 left-0 w-1 h-full bg-[#f3f4f6] group-hover:bg-[#15803d]" />
      <div className="flex items-center gap-2 mb-2">
         <div className="p-1.5 rounded-sm bg-slate-50 border border-slate-100 text-[#64748b]">
            {icon}
         </div>
         <span className="text-[9px] font-black text-[#94a3b8] uppercase tracking-widest">{label}</span>
      </div>
      <div className="flex items-baseline gap-2">
         <span className={cn("text-xl font-black tabular-nums tracking-tighter", status === 'error' ? 'text-red-600' : status === 'success' ? 'text-emerald-600' : 'text-[#0f172a]')}>
            {typeof value === 'number' ? `$${value.toLocaleString()}` : value}
         </span>
         {subLabel && <span className={cn("text-[8px] font-black uppercase", status === 'error' ? 'text-red-500' : 'text-emerald-500')}>{subLabel}</span>}
      </div>
    </div>
  );
}

function EntryField({ label, value, onChange }: { label: string, value: string, onChange: (v: string) => void }) {
  return (
    <div className="space-y-1">
      <label className="text-[9px] font-black uppercase text-[#94a3b8]">{label}</label>
      <input 
        type="number"
        value={value}
        onChange={e => onChange(e.target.value)}
        className="w-full bg-white border border-[#d1d5db] px-2 py-1 text-xs outline-none focus:ring-1 focus:ring-[#15803d]"
      />
    </div>
  );
}
