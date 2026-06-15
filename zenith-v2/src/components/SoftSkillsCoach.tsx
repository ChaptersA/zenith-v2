import { useState } from 'react';
import { Project, Task } from '../types';
import { GoogleGenAI } from '@google/genai';
import { MessageSquare, BrainCircuit, Heart, ShieldAlert, Sparkles, Table, Send, X } from 'lucide-react';
import Markdown from 'react-markdown';
import { motion, AnimatePresence } from 'motion/react';
import { cn } from '../lib/utils';

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY || '' });

interface SoftSkillsCoachProps {
  project: Project;
  tasks: Task[];
}

export default function SoftSkillsCoach({ project, tasks }: SoftSkillsCoachProps) {
  const [loading, setLoading] = useState(false);
  const [advice, setAdvice] = useState<string | null>(null);
  const [topic, setTopic] = useState<'leadership' | 'communication' | 'conflict' | 'empathy'>('leadership');

  const getAdvice = async (selectedTopic: string) => {
    setLoading(true);
    setAdvice(null);
    try {
      const result = await ai.models.generateContent({
        model: "gemini-1.5-flash",
        contents: `You are a world-class Executive Project Management Coach (PMP, MBA).
        Project: ${project.name}
        Description: ${project.description}
        Current Task Progress: ${tasks.filter(t => t.status === 'done').length}/${tasks.length} tasks completed.
        
        Provide actionable "Soft Skills" advice for a Project Manager dealing with this project, specifically focusing on the topic of: ${selectedTopic.toUpperCase()}.
        
        Focus on leadership mindset, high-stakes communication, or emotional intelligence. 
        Format the output in professional Markdown with sections for:
        1. Contextual Insight
        2. Recommended Actions
        3. Communication Script (if applicable)
        4. A "PM Mindset" Mantra
        
        Keep it brief, punchy, and highly practical. Avoid generic advice. Use the project context provided.`
      });
      
      setAdvice(result.text || '');
    } catch (err) {
      console.error(err);
      setAdvice("Failed to summon the coach. Please check your connection.");
    } finally {
      setLoading(false);
    }
  };

  const topics = [
    { id: 'leadership', label: 'Leadership', icon: <BrainCircuit size={16} /> },
    { id: 'communication', label: 'Comm_Flow', icon: <MessageSquare size={16} /> },
    { id: 'conflict', label: 'Risk_Mitigate', icon: <ShieldAlert size={16} /> },
    { id: 'empathy', label: 'E_Intel', icon: <Heart size={16} /> },
  ];

  return (
    <div className="flex flex-col h-full bg-white border border-[#d1d5db] font-sans">
      {/* Workbook Header */}
      <div className="px-6 py-4 bg-[#f9fafb] border-b border-[#d1d5db]">
         <div className="flex items-center gap-2 mb-1">
            <Table size={18} className="text-[#15803d]" />
            <span className="text-xs font-black text-[#374151] uppercase tracking-widest italic">Executive Advisory System :: LEADER_POD</span>
         </div>
         <p className="text-[9px] font-bold text-[#9ca3af] uppercase tracking-widest">Model: Gemini_Flash_V2 • Environment: High_Stakes_PM</p>
      </div>

      <div className="flex-1 overflow-auto p-8 bg-[#f3f4f6]">
        <div className="max-w-4xl mx-auto space-y-8">
          {/* Topic Select Grid */}
          <div className="bg-white border border-[#d1d5db] shadow-sm">
             <div className="bg-[#f3f4f6] px-4 py-2 border-b border-[#d1d5db] font-black text-[10px] text-[#374151] uppercase tracking-widest">
                Select_Knowledge_Pillar (C2:F4)
             </div>
             <div className="grid grid-cols-2 md:grid-cols-4 divide-x divide-[#d1d5db]">
                {topics.map((t) => (
                  <button
                    key={t.id}
                    disabled={loading}
                    onClick={() => { setTopic(t.id as any); getAdvice(t.id); }}
                    className={cn(
                      "flex flex-col items-center justify-center p-6 transition-all group relative",
                      topic === t.id ? "bg-[#15803d] text-white" : "bg-white text-[#6b7280] hover:bg-slate-50"
                    )}
                  >
                    <div className="mb-2 shrink-0">{t.icon}</div>
                    <span className="text-[10px] font-black uppercase tracking-tighter">{t.label}</span>
                    {topic === t.id && <div className="absolute bottom-0 inset-x-0 h-1.5 bg-emerald-300" />}
                  </button>
                ))}
             </div>
          </div>

          <div className="min-h-[500px] relative">
            <AnimatePresence mode="wait">
              {loading ? (
                <motion.div 
                  key="loading"
                  initial={{ opacity: 0 }} 
                  animate={{ opacity: 1 }} 
                  exit={{ opacity: 0 }}
                  className="bg-white border border-[#d1d5db] p-24 flex flex-col items-center justify-center space-y-6"
                >
                  <div className="w-12 h-12 border-2 border-slate-100 border-t-[#15803d] animate-spin" />
                  <p className="text-[10px] font-black text-[#9ca3af] uppercase tracking-[0.5em] animate-pulse">Consulting_Neural_PM_Advisory...</p>
                </motion.div>
              ) : advice ? (
                <motion.div 
                  key="advice"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="bg-white border border-[#d1d5db] shadow-xl p-16 font-sans relative"
                >
                  {/* Formal Report Header */}
                  <div className="border-b-4 border-[#15803d] pb-8 mb-10">
                     <h3 className="text-[10px] font-black text-[#15803d] uppercase tracking-[0.4em] mb-2">Subject: Executive_Session_Report</h3>
                     <h2 className="text-3xl font-black text-[#374151] uppercase tracking-tighter italic">Advisory_Memo :: {topic.toUpperCase()}</h2>
                     <div className="mt-4 flex items-center gap-4 text-[9px] font-bold text-[#9ca3af] uppercase tracking-widest">
                        <span>Cluster: {project.name}_Context</span>
                        <div className="h-3 w-px bg-[#d1d5db]" />
                        <span>Timestamp: {new Date().toLocaleTimeString()}</span>
                     </div>
                  </div>

                  <div className="prose prose-sm max-w-none prose-headings:text-[#374151] prose-headings:font-black prose-headings:uppercase prose-headings:tracking-widest prose-headings:text-[11px] prose-p:text-[#4b5563] prose-p:font-medium prose-strong:text-[#15803d] italic border-l-2 border-[#15803d] pl-8 py-4 bg-slate-50/50">
                    <Markdown>{advice}</Markdown>
                  </div>
                  
                  <div className="mt-12 pt-8 border-t border-[#d1d5db] flex items-center justify-between">
                     <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded bg-[#f3f4f6] border border-[#d1d5db] flex items-center justify-center">
                           <Sparkles size={14} className="text-[#15803d]" />
                        </div>
                        <span className="text-[9px] font-black text-[#9ca3af] uppercase tracking-widest italic">Digitally Signed: Antigravity_Advisor</span>
                     </div>
                     <button onClick={() => setAdvice(null)} className="text-[9px] font-black text-red-600 uppercase tracking-widest hover:bg-red-50 px-3 py-1 border border-transparent hover:border-red-100 transition-all">Clear_Report</button>
                  </div>
                </motion.div>
              ) : (
                <motion.div 
                  key="empty"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  className="bg-white border-2 border-dashed border-[#d1d5db] p-32 flex flex-col items-center justify-center text-center space-y-6 group cursor-pointer hover:bg-emerald-50/50 transition-colors"
                  onClick={() => getAdvice('leadership')}
                >
                  <div className="w-16 h-16 bg-[#f3f4f6] border border-[#d1d5db] flex items-center justify-center text-[#9ca3af] group-hover:text-[#15803d] transition-colors">
                    <BrainCircuit size={32} />
                  </div>
                  <div className="space-y-1">
                    <h4 className="text-sm font-black text-[#374151] uppercase tracking-widest">Awaiting_Advisory_Signal</h4>
                    <p className="text-[10px] text-[#6b7280] font-bold uppercase tracking-widest max-w-[240px] mx-auto">Select a pillar above to initiate high-stakes executive guidance stream.</p>
                  </div>
                  <button className="px-8 py-3 bg-[#15803d] text-white text-[9px] font-black uppercase tracking-widest border border-[#15803d] hover:bg-[#166534] shadow-lg shadow-emerald-900/10">
                    INITIATE_SESSION
                  </button>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>
      </div>
      
      {/* Sheet Footer */}
      <div className="bg-[#f3f4f6] h-8 flex items-center px-10 text-[9px] font-black text-[#94a3b8] uppercase tracking-[0.2em] border-t border-[#d1d5db]">
         Advisory Status: Online • Neural Weights: 4-Refined • Session Secure
      </div>
    </div>
  );
}
