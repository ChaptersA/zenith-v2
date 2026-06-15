import { motion } from 'motion/react';
import { Project } from '../types';
import { Plus, Briefcase, CheckCircle, Clock, AlertCircle, FileSpreadsheet, LayoutGrid, Layout, PieChart } from 'lucide-react';
import { formatDate, cn } from '../lib/utils';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip } from 'recharts';

interface DashboardProps {
  projects: Project[];
  onSelectProject: (id: string) => void;
}

export default function Dashboard({ projects, onSelectProject }: DashboardProps) {
  const activeProjects = projects.filter(p => p.status === 'active');
  
  return (
    <div className="h-full flex flex-col p-6 max-w-[1400px] mx-auto space-y-6">
      <div className="bg-white border border-[#d1d5db] overflow-hidden shadow-sm">
        <div className="bg-[#f3f4f6] px-4 py-2 border-b border-[#d1d5db] flex items-center justify-between">
           <div className="flex items-center gap-2">
              <FileSpreadsheet size={18} className="text-[#15803d]" />
              <span className="text-xs font-black text-[#374151] uppercase tracking-widest">Portfolio_Summary.xlsx • KPI Dash</span>
           </div>
        </div>
        
        <div className="grid grid-cols-1 md:grid-cols-4 divide-x divide-[#d1d5db]">
          <StatCell label="Total Portfolios" value={projects.length} icon={<Briefcase size={16}/>} />
          <StatCell label="In Execution" value={activeProjects.length} icon={<Clock size={16}/>} color="text-amber-600" />
          <StatCell label="Closed/Settled" value={projects.filter(p => p.status === 'completed').length} icon={<CheckCircle size={16}/>} color="text-emerald-600" />
          <StatCell label="Strategic Risk" value={projects.filter(p => p.status === 'on_hold').length} icon={<AlertCircle size={16}/>} color="text-red-600" />
        </div>
      </div>
      <div className="flex-1 overflow-auto p-6 bg-slate-50 border border-[#d1d5db] border-dashed text-center flex items-center justify-center font-black text-[#64748b]">
        PROJECT_PORTFOLIO_LEDGER_VIEW
      </div>
    </div>
  );
}

function StatCell({ label, value, icon, color }: { label: string, value: number, icon: any, color?: string }) {
  return (
    <div className="px-6 py-4 flex flex-col gap-1 items-start bg-white hover:bg-[#f9fafb] transition-colors group">
      <div className="flex items-center gap-2 mb-1">
         <div className={cn("p-1.5 rounded-sm bg-slate-50 border border-slate-100 group-hover:scale-110 transition-transform", color)}>
           {icon}
         </div>
         <span className="text-[9px] font-black text-[#94a3b8] uppercase tracking-widest">{label}</span>
      </div>
      <div className={cn("text-2xl font-black tabular-nums tracking-tighter", color || "text-[#0f172a]")}>
        {value.toString().padStart(2, '0')}
      </div>
    </div>
  );
}
