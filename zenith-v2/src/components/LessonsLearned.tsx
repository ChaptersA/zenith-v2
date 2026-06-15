import { useState, useEffect } from 'react';
import { db } from '../firebase';
import { collection, query, onSnapshot, addDoc, serverTimestamp, deleteDoc, doc, orderBy } from 'firebase/firestore';
import { Lesson } from '../types';
import { BookOpen, Plus, Trash2, BrainCircuit, Hash } from 'lucide-react';
import { cn } from '../lib/utils';
import { motion, AnimatePresence } from 'motion/react';

interface LessonsLearnedProps {
  projectId: string;
}

export default function LessonsLearned({ projectId }: LessonsLearnedProps) {
  const [lessons, setLessons] = useState<Lesson[]>([]);
  const [isAdding, setIsAdding] = useState(false);
  const [title, setTitle] = useState('');
  const [desc, setDesc] = useState('');
  const [category, setCategory] = useState('technical');
  const [impact, setImpact] = useState<'positive' | 'negative'>('positive');

  useEffect(() => {
    const q = query(collection(db, 'projects', projectId, 'lessons'), orderBy('createdAt', 'desc'));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const ls = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Lesson));
      setLessons(ls);
    });
    return unsubscribe;
  }, [projectId]);

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title || !desc) return;
    try {
      await addDoc(collection(db, 'projects', projectId, 'lessons'), {
        title,
        description: desc,
        category,
        impact,
        createdAt: serverTimestamp()
      });
      setTitle('');
      setDesc('');
      setIsAdding(false);
    } catch (err) {
      console.error(err);
    }
  };

  const deleteLesson = async (id: string) => {
    if (!confirm("Remove this lesson?")) return;
    await deleteDoc(doc(db, 'projects', projectId, 'lessons', id));
  };

  return (
    <div className="space-y-6 max-w-5xl mx-auto">
      <div className="flex items-center justify-between px-2">
         <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-[#eef2ff] rounded flex items-center justify-center text-[#4f46e5] shadow-sm">
               <BrainCircuit size={20} />
            </div>
            <div>
               <h3 className="text-sm font-black text-[#1e293b] uppercase tracking-widest italic leading-tight">Institutional Memory Repository (LL-01)</h3>
               <p className="text-[9px] font-bold text-[#94a3b8] uppercase tracking-widest mt-0.5">Capturing Knowledge for Continuous Optimization</p>
            </div>
         </div>
         <button 
          onClick={() => setIsAdding(true)}
          className="px-6 py-2 bg-[#4f46e5] text-white text-[10px] font-black uppercase tracking-widest hover:bg-[#4338ca] shadow-lg shadow-indigo-900/10 transition-all flex items-center gap-2"
         >
           <Plus size={14} /> CAPTURE_INSIGHT
         </button>
      </div>

      <AnimatePresence>
        {isAdding && (
          <motion.div 
            initial={{ opacity: 1, scale: 1 }}
            animate={{ opacity: 1, scale: 1 }}
            className="bg-white border-2 border-[#4f46e5] p-8 shadow-2xl relative"
          >
             <div className="absolute top-0 right-0 p-4 font-black text-[#4f46e5]/10 text-4xl italic">DRAFT</div>
             <form onSubmit={handleAdd} className="space-y-6 relative z-10">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                   <div className="space-y-2">
                      <label className="text-[10px] font-black uppercase text-[#94a3b8]">Insight_Identifier</label>
                      <input 
                        required
                        type="text" 
                        value={title} 
                        onChange={e => setTitle(e.target.value)}
                        className="w-full bg-[#f8fafc] border border-[#d1d5db] px-4 py-2.5 text-xs font-bold outline-none focus:bg-white focus:ring-1 focus:ring-[#4f46e5]"
                        placeholder="e.g. Stakeholder engagement friction"
                      />
                   </div>
                   <div className="grid grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <label className="text-[10px] font-black uppercase text-[#94a3b8]">Domain</label>
                        <select value={category} onChange={e => setCategory(e.target.value)} className="w-full bg-[#f8fafc] border border-[#d1d5db] px-3 py-2.5 text-xs font-bold outline-none">
                           <option value="technical">Technical</option>
                           <option value="managerial">Managerial</option>
                           <option value="financial">Financial</option>
                           <option value="stakeholder">Stakeholder</option>
                        </select>
                      </div>
                      <div className="space-y-2">
                        <label className="text-[10px] font-black uppercase text-[#94a3b8]">Impact_type</label>
                        <select value={impact} onChange={e => setImpact(e.target.value as any)} className="w-full bg-[#f8fafc] border border-[#d1d5db] px-3 py-2.5 text-xs font-bold outline-none">
                           <option value="positive">Positive (Best Practice)</option>
                           <option value="negative">Negative (Avoidance)</option>
                        </select>
                      </div>
                   </div>
                </div>
                <div className="space-y-2">
                   <label className="text-[10px] font-black uppercase text-[#94a3b8]">Root_Cause_&_Recommendation</label>
                   <textarea 
                      required
                      value={desc}
                      onChange={e => setDesc(e.target.value)}
                      className="w-full bg-[#f8fafc] border border-[#d1d5db] px-4 py-3 text-xs outline-none focus:bg-white h-32 resize-none"
                      placeholder="Detail the scenario, the impact on metrics, and the recommendation for future projects..."
                   />
                </div>
                <div className="flex gap-4">
                   <button type="submit" className="flex-1 py-3 bg-[#4f46e5] text-white text-[10px] font-black uppercase tracking-widest italic">INDEX_TO_KNOWLEDGE_BASE</button>
                   <button type="button" onClick={() => setIsAdding(false)} className="px-8 py-3 bg-white border border-[#d1d5db] text-[#6b7280] text-[10px] font-black uppercase tracking-widest">ABORT</button>
                </div>
             </form>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {lessons.length === 0 ? (
          <div className="col-span-full h-48 border-2 border-dashed border-[#d1d5db] rounded-lg flex items-center justify-center text-[#94a3b8] font-bold uppercase tracking-widest text-[10px]">
            Knowledge base is currently empty. Capturing lessons is mandatory for Level 5 maturity.
          </div>
        ) : (
          lessons.map((lesson) => (
            <div key={lesson.id} className="bg-white border border-[#d1d5db] p-6 hover:shadow-lg transition-all group flex flex-col relative">
              <div className={cn(
                "absolute top-0 right-0 w-2 h-full",
                lesson.impact === 'positive' ? 'bg-emerald-500' : 'bg-red-500'
              )} />
              <div className="flex items-center justify-between mb-4">
                 <div className="flex items-center gap-2">
                    <Hash size={14} className="text-[#94a3b8]" />
                    <span className="text-[10px] font-black text-[#4f46e5] uppercase tracking-tighter italic">{lesson.category}</span>
                 </div>
                 <button onClick={() => deleteLesson(lesson.id)} className="opacity-0 group-hover:opacity-100 p-1 text-[#9ca3af] hover:text-red-500 transition-all">
                    <Trash2 size={16} />
                 </button>
              </div>
              <h4 className="text-xs font-black text-[#1e293b] uppercase tracking-tighter mb-2 leading-tight pr-4">{lesson.title}</h4>
              <p className="text-[10px] text-[#64748b] leading-relaxed italic line-clamp-3 mb-4">{lesson.description}</p>
              <div className="mt-auto pt-4 border-t border-[#f1f5f9] flex justify-between items-center">
                 <span className="text-[8px] font-bold text-[#94a3b8] uppercase tracking-[0.2em]">{lesson.createdAt?.toDate?.().toLocaleDateString() || 'N/A'}</span>
                 <div className={cn(
                   "text-[8px] font-black uppercase px-2 py-0.5 rounded-sm",
                   lesson.impact === 'positive' ? 'bg-emerald-50 text-emerald-600' : 'bg-red-50 text-red-600'
                 )}>
                    {lesson.impact === 'positive' ? 'Best Practice' : 'Lesson Learned'}
                 </div>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
