import { useState, useMemo } from 'react';
import { Task } from '../types';
import { 
  ChevronDown, 
  Wand2, 
  LayoutDashboard,
  List as ListIcon,
  Network,
  Table
} from 'lucide-react';
import { cn } from '../lib/utils';
import { motion, AnimatePresence } from 'motion/react';

interface WBSViewProps {
  projectId: string;
  tasks: Task[];
  onGenerate: () => void;
  isGenerating: boolean;
}

export default function WBSView({ tasks, onGenerate, isGenerating }: WBSViewProps) {
  const [expandedNodes, setExpandedNodes] = useState<Record<string, boolean>>({});
  const [viewMode, setViewMode] = useState<'list' | 'tree'>('list');

  const toggleNode = (id: string) => {
    setExpandedNodes(prev => ({ ...prev, [id]: !prev[id] }));
  };

  const rootTasks = useMemo(() => {
    const roots = tasks.filter(t => !t.parentId);
    const getChildren = (parentId: string) => {
      const directChildren = tasks.filter(t => t.parentId === parentId);
      return directChildren.map(child => ({
        ...child,
        children: getChildren(child.id)
      }));
    };
    
    return roots.map(root => ({
      ...root,
      children: getChildren(root.id)
    }));
  }, [tasks]);

  if (tasks.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center p-20 text-center space-y-6 bg-white border border-[#d1d5db]">
        <div className="w-16 h-16 bg-[#f3f4f6] border border-[#d1d5db] flex items-center justify-center text-[#15803d]">
          <Network size={32} />
        </div>
        <div className="space-y-1">
          <h4 className="text-sm font-black text-[#374151] uppercase tracking-widest">Work Breakdown Structure Generator</h4>
          <p className="text-[11px] text-[#6b7280] max-w-sm font-medium">Initialize deliverables hierarchy for portfolio stream.</p>
        </div>
        <button 
          onClick={onGenerate}
          disabled={isGenerating}
          className="px-8 py-3 bg-[#15803d] text-white text-[10px] font-black uppercase tracking-widest hover:bg-[#166534] disabled:opacity-50 transition-all border border-[#15803d]"
        >
          {isGenerating ? 'Analyzing System...' : 'Decompose via AI Engine'}
        </button>
      </div>
    );
  }

  return (
    <div className="bg-white border border-[#d1d5db] flex flex-col h-full font-sans">
      <div className="px-4 py-2 bg-[#f3f4f6] border-b border-[#d1d5db] flex items-center justify-between shrink-0">
        <div className="flex items-center gap-6">
          <div className="flex bg-white border border-[#d1d5db] p-0.5">
            <button 
              onClick={() => setViewMode('tree')}
              className={cn(
                "flex items-center gap-2 px-3 py-1 text-[9px] font-black uppercase tracking-widest transition-all",
                viewMode === 'tree' ? "bg-[#15803d] text-white" : "text-[#6b7280] hover:bg-slate-50"
              )}
            >
              <LayoutDashboard size={12} /> Visual Tree
            </button>
            <button 
              onClick={() => setViewMode('list')}
              className={cn(
                "flex items-center gap-2 px-3 py-1 text-[9px] font-black uppercase tracking-widest transition-all",
                viewMode === 'list' ? "bg-[#15803d] text-white" : "text-[#6b7280] hover:bg-slate-50"
              )}
            >
              <ListIcon size={12} /> Hierarchical List
            </button>
          </div>
          <div className="h-4 w-px bg-[#d1d5db]" />
          <p className="text-[10px] text-[#15803d] font-black uppercase tracking-[0.2em] italic">Scope Management Unit :: AS-BUILT</p>
        </div>
        <button 
          onClick={onGenerate}
          disabled={isGenerating}
          className="flex items-center gap-2 px-3 py-1 bg-white text-[#374151] border border-[#d1d5db] text-[9px] font-black uppercase tracking-widest hover:bg-[#f9fafb] disabled:opacity-50"
        >
          <Wand2 size={12} /> {isGenerating ? 'Processing...' : 'Sync with AI'}
        </button>
      </div>

      <div className="flex-1 overflow-auto bg-[#f9fafb] relative min-h-[600px] no-scrollbar">
        {viewMode === 'list' ? (
          <div className="bg-white border-b border-[#d1d5db] min-w-max">
            <table className="w-full border-collapse text-[11px]">
              <thead>
                <tr className="bg-[#f3f4f6] border-b border-[#d1d5db] text-[9px] text-[#374151] font-black uppercase tracking-tighter">
                  <th className="w-12 p-3 text-center border-r border-[#d1d5db]">IDX</th>
                  <th className="p-3 text-left border-r border-[#d1d5db]">ELEMENT / DELIVERABLE / WORK PACKAGE</th>
                  <th className="w-24 p-3 text-center border-r border-[#d1d5db]">LEVEL</th>
                  <th className="w-32 p-3 text-center border-r border-[#d1d5db]">PRIORITY</th>
                  <th className="w-48 p-3 text-center">UTILIZATION_DASH</th>
                </tr>
              </thead>
              <tbody>
                {rootTasks.map((root, i) => (
                  <WBSRow 
                    key={root.id} 
                    task={root} 
                    level={1} 
                    index={i + 1}
                    expandedNodes={expandedNodes}
                    onToggle={toggleNode}
                  />
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="flex flex-col items-center min-w-max p-20">
            <div className="mb-16 relative flex flex-col items-center">
              <div className="px-10 py-5 bg-white border-2 border-[#15803d] shadow-sm z-10">
                <p className="text-[9px] font-black text-[#15803d] uppercase tracking-[0.4em] mb-1 text-center">Project Baseline</p>
                <h4 className="text-xl font-black text-[#374151] tracking-tighter uppercase italic">Work Breakdown Structure</h4>
              </div>
              <div className="w-px h-16 bg-[#d1d5db]" />
            </div>

            <div className="flex gap-16 items-start justify-center relative">
              <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[calc(100%-12rem)] h-px bg-[#d1d5db]" />
              {rootTasks.map((root, i) => (
                <WBSNode key={root.id} task={root} index={i + 1} />
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

function WBSNode({ task, index }: { task: any, index: string | number }) {
  const hasChildren = task.children && task.children.length > 0;

  return (
    <div className="flex flex-col items-center space-y-12 relative">
      <div className="w-px h-12 bg-[#d1d5db]" />
      
      <motion.div 
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        className="w-56 bg-white border border-[#d1d5db] p-4 shadow-sm relative group hover:border-[#15803d] transition-all"
      >
        <div className="flex justify-between items-start mb-2">
          <span className="text-[9px] font-black text-[#9ca3af]">{index}</span>
          <span className={cn(
            "text-[7px] px-1.5 py-0.5 font-black uppercase tracking-tighter border",
            task.priority === 'critical' ? 'bg-red-50 text-red-600 border-red-100' : 'bg-slate-50 text-slate-500 border-slate-100'
          )}>
            {task.priority || 'MEDIUM'}
          </span>
        </div>
        <h5 className="text-[11px] font-black text-[#374151] uppercase tracking-tighter leading-tight mb-3 group-hover:text-[#15803d] h-8 line-clamp-2">
          {task.title}
        </h5>
        <div className="h-1 bg-slate-100 border border-slate-200 overflow-hidden">
            <div className="h-full bg-[#15803d] transition-all" style={{ width: `${task.progress || 0}%` }} />
        </div>
      </motion.div>

      {hasChildren && (
        <>
          <div className="w-px h-12 bg-[#d1d5db]" />
          <div className="flex gap-8 relative">
             <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[calc(100%-4rem)] h-px bg-[#d1d5db]" />
             {task.children.map((child: any, cIdx: number) => (
                <WBSNode key={child.id} task={child} index={`${index}.${cIdx + 1}`} />
             ))}
          </div>
        </>
      )}
    </div>
  );
}

function WBSRow({ task, level, index, expandedNodes, onToggle }: { 
  task: any, 
  level: number, 
  index: string | number, 
  expandedNodes: Record<string, boolean>,
  onToggle: (id: string) => void 
}) {
  const isExpanded = expandedNodes[task.id];
  const hasChildren = task.children && task.children.length > 0;

  return (
    <>
      <tr className={cn(
        "group transition-all border-b border-[#d1d5db] hover:bg-[#e8f5e9]/30",
        level === 1 ? "bg-[#f9fafb]" : "bg-white"
      )}>
        <td className="p-3 text-center border-r border-[#d1d5db] font-black text-[#9ca3af] bg-[#fdfdfd] group-hover:bg-[#15803d] group-hover:text-white transition-colors">
          {index}
        </td>
        <td className="p-3 border-r border-[#d1d5db]">
          <div className="flex items-center gap-2" style={{ paddingLeft: `${(level - 1) * 20}px` }}>
            {hasChildren ? (
              <button 
                onClick={() => onToggle(task.id)}
                className="p-1 hover:bg-[#15803d] rounded-sm text-[#9ca3af] hover:text-white transition-all border border-[#d1d5db]"
                style={{ transform: isExpanded ? 'rotate(180deg)' : 'rotate(0deg)' }}
              >
                <ChevronDown size={10} />
              </button>
            ) : (
              <div className="w-5" />
            )}
            <p className={cn("truncate uppercase tracking-tight", level === 1 ? "font-black text-[#374151]" : "text-[#4b5563] font-bold")}>
              {task.title}
            </p>
          </div>
        </td>
        <td className="p-3 text-center border-r border-[#d1d5db] font-black text-[#9ca3af] italic">
          L_0{level}
        </td>
        <td className="p-3 text-center border-r border-[#d1d5db]">
          <span className={cn(
            "text-[8px] px-2 py-0.5 font-black uppercase tracking-widest border",
            task.priority === 'critical' ? 'bg-red-50 text-red-600 border-red-100' : 'bg-slate-50 text-slate-500 border-slate-100'
          )}>
            {task.priority || 'MEDIUM'}
          </span>
        </td>
        <td className="p-3">
          <div className="flex items-center gap-3 justify-center">
            <div className="w-24 h-2 bg-slate-100 border border-slate-200 overflow-hidden">
              <div className="h-full bg-[#15803d]" style={{ width: `${task.progress || 0}%` }} />
            </div>
            <span className="text-[10px] font-black text-[#9ca3af] tabular-nums">{task.progress || 0}%</span>
          </div>
        </td>
      </tr>
      <AnimatePresence>
        {isExpanded && hasChildren && task.children.map((child: any, cIdx: number) => (
          <WBSRow 
            key={child.id} 
            task={child} 
            level={level + 1} 
            index={`${index}.${cIdx + 1}`}
            expandedNodes={expandedNodes}
            onToggle={onToggle}
          />
        ))}
      </AnimatePresence>
    </>
  );
}
