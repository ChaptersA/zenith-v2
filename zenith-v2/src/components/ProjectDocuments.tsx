import { useState } from 'react';
import { 
  FileBox, 
  Globe, 
  Plus, 
  Search, 
  Share2, 
  Wand2, 
  ShieldCheck, 
  ShoppingBag,
  Table,
  FileText,
  X
} from 'lucide-react';
import { cn } from '../lib/utils';
import { motion } from 'motion/react';

interface ProjectDocumentsProps {
  projectId: string;
}

export default function ProjectDocuments({ projectId }: ProjectDocumentsProps) {
  const [activeDoc, setActiveDoc] = useState<string>('charter');

  const docTypes = [
    { id: 'charter', label: 'Project_Charter', icon: <FileBox size={14} /> },
    { id: 'comm_plan', label: 'Comm_Plan_Matrix', icon: <Globe size={14} /> },
    { id: 'qmp', label: 'Quality_Regime', icon: <ShieldCheck size={14} /> },
    { id: 'procurement', label: 'Procure_Log', icon: <ShoppingBag size={14} /> },
  ];

  return (
    <div className="flex bg-white border border-[#d1d5db] overflow-hidden min-h-[750px] font-sans">
      {/* Doc Sidebar - Excel Style Navigation */}
      <div className="w-64 bg-[#f3f4f6] border-r border-[#d1d5db] flex flex-col">
        <div className="px-6 py-4 border-b border-[#d1d5db] bg-[#f9fafb]">
           <p className="text-[10px] font-black text-[#9ca3af] uppercase tracking-[0.3em] mb-1 italic">Knowledge_Log</p>
           <h4 className="text-xs font-black text-[#374151] uppercase tracking-tighter">Workbook_Artifacts</h4>
        </div>
        
        <div className="flex-1 py-4 px-2 space-y-1">
          {docTypes.map(doc => (
            <button
              key={doc.id}
              onClick={() => setActiveDoc(doc.id)}
              className={cn(
                "w-full flex items-center gap-3 px-4 py-2 text-left transition-all group border-l-4",
                activeDoc === doc.id 
                  ? "bg-[#15803d] text-white border-[#15803d]" 
                  : "text-[#6b7280] hover:bg-[#e2e8f0] border-transparent font-bold text-[11px] uppercase tracking-tighter"
              )}
            >
              <div className={cn(
                "p-1.5 flex items-center justify-center transition-all",
                activeDoc === doc.id ? "text-white" : "text-[#9ca3af] group-hover:text-[#374151]"
              )}>
                {doc.icon}
              </div>
              <span className={cn(activeDoc === doc.id ? "font-black" : "font-bold")}>{doc.label}</span>
            </button>
          ))}
        </div>

        <div className="p-4 border-t border-[#d1d5db] bg-[#fdfdfd]">
          <button className="w-full flex items-center justify-center gap-2 px-4 py-2 bg-white border border-[#d1d5db] text-[#6b7280] text-[9px] font-black uppercase tracking-widest hover:bg-[#f3f4f6] transition-all">
            <Plus size={14} /> Insert_Artifact
          </button>
        </div>
      </div>

      {/* Editor / Viewer Area - Embedded Doc Style */}
      <div className="flex-1 flex flex-col bg-[#e5e7eb] relative overflow-hidden">
        {/* Toolbar */}
        <div className="px-8 h-12 border-b border-[#d1d5db] flex items-center justify-between bg-white z-10 shrink-0">
           <div className="flex items-center gap-6">
              <div className="flex items-center gap-2">
                 <FileText size={16} className="text-[#15803d]" />
                 <span className="text-[10px] font-black text-[#374151] uppercase tracking-widest">{docTypes.find(d => d.id === activeDoc)?.label}.doc</span>
              </div>
              <div className="h-4 w-px bg-[#d1d5db]" />
              <div className="flex gap-1">
                 {['File', 'Edit', 'View', 'Insert', 'Tools'].map(t => (
                    <button key={t} className="px-2 py-0.5 text-[9px] font-black uppercase tracking-tighter text-[#6b7280] hover:bg-[#f3f4f6]">{t}</button>
                 ))}
              </div>
           </div>
           <div className="flex items-center gap-3">
              <button className="p-1 px-2 flex items-center gap-2 bg-[#15803d] text-white text-[9px] font-black uppercase tracking-widest hover:bg-[#166534] transition-all">
                <Wand2 size={12} /> AI_Expand
              </button>
              <button className="p-1.5 text-[#9ca3af] hover:text-[#374151]"><Share2 size={14} /></button>
           </div>
        </div>

        {/* Scrollable Doc Workspace */}
        <div className="flex-1 overflow-auto p-12 custom-scrollbar">
           {/* Document Page */}
           <motion.div 
             key={activeDoc}
             initial={{ opacity: 0, scale: 0.98 }}
             animate={{ opacity: 1, scale: 1 }}
             className="max-w-[850px] mx-auto bg-white shadow-2xl border border-[#d1d5db] min-h-[1000px] p-20"
           >
              {/* Internal Doc Header */}
              <div className="border-b-[4px] border-[#374151] pb-10 mb-16 relative">
                 <div className="absolute top-0 right-0 font-mono text-[9px] font-black text-[#d1d5db] tracking-tighter">
                    REF_ID: ZEN_{activeDoc.toUpperCase()}_{projectId.slice(0, 4)}
                 </div>
                 <h1 className="text-4xl font-black text-[#374151] uppercase tracking-tighter leading-none mb-4">
                    {docTypes.find(d => d.id === activeDoc)?.label.replace('_', ' ')}
                 </h1>
                 <div className="flex items-center gap-4 text-[9px] font-black text-[#9ca3af] uppercase tracking-[0.2em]">
                    <span>RELEASE: OPT_v.1.04</span>
                    <div className="w-1 h-1 rounded-full bg-[#d1d5db]" />
                    <span>STATUS: DRAFT_SECURE</span>
                    <div className="w-1 h-1 rounded-full bg-[#d1d5db]" />
                    <span>DATE: {new Date().toLocaleDateString()}</span>
                 </div>
              </div>

              {/* Content Body */}
              <div className="space-y-12">
                 <section>
                    <h3 className="text-[10px] font-black text-[#15803d] uppercase tracking-[0.4em] mb-6 flex items-center gap-2">
                       <span className="w-6 h-[2px] bg-[#15803d]/20" /> 1.0 MISSION_STRATEGY
                    </h3>
                    <div className="p-8 bg-[#f9fafb] border border-[#d1d5db] text-xs font-bold text-[#4b5563] leading-relaxed italic border-l-4 border-l-[#15803d]">
                       This workbook artifact serves as the primary authorization for internal cluster resources. It establishes baseline objectives, fiscal boundaries, and expected high-level deliverables for the current operational cycle.
                    </div>
                 </section>

                 <section>
                    <h3 className="text-[10px] font-black text-[#15803d] uppercase tracking-[0.4em] mb-6 flex items-center gap-2">
                       <span className="w-6 h-[2px] bg-[#15803d]/20" /> 2.0 SUCCESS_METRICS
                    </h3>
                    <div className="grid grid-cols-1 gap-4">
                       {[
                         "Deploy 100% of defined WBS structure within established fiscal constraints.",
                         "Maintain stakeholder satisfaction index above 9.0/10.0.",
                         "Ensure zero critical security vulnerabilities in delivered repository."
                       ].map((item, i) => (
                         <div key={i} className="flex gap-4 p-5 bg-white border border-[#d1d5db] group hover:border-[#15803d] transition-all">
                            <span className="text-[10px] font-black text-[#d1d5db] group-hover:text-[#15803d]">0{i+1}</span>
                            <p className="text-[11px] font-bold text-[#374151] uppercase tracking-tighter">{item}</p>
                         </div>
                       ))}
                    </div>
                 </section>

                 {/* AI Intervention Area */}
                 <section className="bg-[#15803d] p-10 text-white relative overflow-hidden group">
                    <div className="absolute top-0 right-0 p-8 opacity-10 scale-150 rotate-12 group-hover:scale-125 transition-transform duration-700">
                       <Wand2 size={48} />
                    </div>
                    <div className="relative z-10">
                       <h3 className="text-[9px] font-black text-emerald-300 uppercase tracking-[0.4em] mb-4 flex items-center gap-2">
                          INTELLIGENT_ASSET_EXPANSION
                       </h3>
                       <p className="text-sm font-black uppercase tracking-tighter mb-8 max-w-sm leading-snug">
                          Global assumptions and detailed risk profiles are currently MISSING from this record. 
                          Generate via AI Cluster?
                       </p>
                       <button className="px-8 py-3 bg-white text-[#15803d] text-[10px] font-black uppercase tracking-widest hover:bg-[#f3f4f6] transition-all">
                          RECONCILE_VIA_AI
                       </button>
                    </div>
                 </section>
              </div>
           </motion.div>
        </div>
      </div>
    </div>
  );
}
