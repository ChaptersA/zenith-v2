import { useState, useRef, useEffect } from 'react';
import { useUIStore, useDataStore } from '../../store/useStore';
import { 
  Zap, 
  Send, 
  X, 
  MessageSquare, 
  Sparkles, 
  ChevronRight, 
  RotateCcw,
  Target,
  AlertCircle,
  Lightbulb
} from 'lucide-react';
import { cn } from '../../lib/utils';
import ReactMarkdown from 'react-markdown';
import { getCopilotResponse } from '../../services/gemini';

export default function AICopilotSidebar() {
  const { aiSidebarOpen, setAISidebarOpen, selectedProjectId } = useUIStore();
  const { projects, tasks } = useDataStore();
  const [messages, setMessages] = useState<{role: 'user' | 'assistant', content: string}[]>([
    { role: 'assistant', content: "Hello! I'm your Zenith AI Co-pilot. I can help you analyze your project, generate tasks, or identify risks. What's on your mind?" }
  ]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  const selectedProject = projects.find(p => p.id === selectedProjectId);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, isLoading]);

  const handleSend = async () => {
    if (!input.trim() || isLoading) return;
    
    const userMessageText = input;
    setInput('');
    setMessages(prev => [...prev, { role: 'user', content: userMessageText }]);
    setIsLoading(true);

    try {
      const response = await getCopilotResponse(userMessageText, selectedProject, tasks);
      setMessages(prev => [...prev, { role: 'assistant', content: response }]);
    } catch (err) {
      console.error(err);
      setMessages(prev => [...prev, { role: 'assistant', content: "Sorry, I encountered an error while communicating with the AI. Please check your config." }]);
    } finally {
      setIsLoading(false);
    }
  };

  const PROMPTS = [
    { icon: Target, label: "Identify Critical Path" },
    { icon: AlertCircle, label: "Find Risks" },
    { icon: Lightbulb, label: "Suggest Optimizations" },
  ];

  if (!aiSidebarOpen) return null;

  return (
    <div className="absolute right-0 top-0 bottom-0 w-80 sm:w-96 max-w-[calc(100vw-64px)] h-full border-l border-zinc-200/80 dark:border-zinc-800 bg-white/95 dark:bg-zinc-950/95 backdrop-blur-md flex flex-col shadow-2xl z-40 animate-in slide-in-from-right duration-300">
      {/* Header */}
      <div className="p-4 border-b border-zinc-100 dark:border-zinc-800 flex items-center justify-between bg-primary/5">
        <div className="flex items-center gap-2">
          <div className="p-1.5 bg-primary rounded-lg shadow-lg shadow-primary/20">
            <Zap className="w-4 h-4 text-white" />
          </div>
          <h2 className="font-bold text-sm tracking-tight">AI Co-pilot</h2>
        </div>
        <button 
          onClick={() => setAISidebarOpen(false)}
          className="p-1.5 hover:bg-zinc-100 dark:hover:bg-zinc-800 rounded-full transition-colors"
        >
          <X className="w-4 h-4 text-zinc-400" />
        </button>
      </div>

      {/* Chat Area */}
      <div 
        ref={scrollRef}
        className="flex-1 overflow-y-auto p-4 space-y-4 scroll-smooth custom-scrollbar"
      >
        {messages.map((m, i) => (
          <div key={i} className={cn(
            "flex flex-col gap-1.5 max-w-[90%]",
            m.role === 'user' ? "ml-auto items-end" : "items-start"
          )}>
            <div className={cn(
              "p-3 rounded-2xl text-sm shadow-sm",
              m.role === 'user' 
                ? "bg-primary text-white rounded-tr-none" 
                : "bg-zinc-100 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-tl-none"
            )}>
              <ReactMarkdown>{m.content}</ReactMarkdown>
            </div>
            <span className="text-[10px] text-zinc-400 px-1 uppercase tracking-tighter font-semibold">
              {m.role === 'user' ? 'You' : 'Co-pilot'}
            </span>
          </div>
        ))}
        {isLoading && (
          <div className="flex items-center gap-2 text-zinc-400 animate-pulse p-2">
            <Sparkles className="w-4 h-4 text-primary" />
            <span className="text-xs italic">Co-pilot is thinking...</span>
          </div>
        )}
      </div>

      {/* Quick Prompts */}
      {messages.length === 1 && (
        <div className="px-4 pb-4 grid grid-cols-1 gap-2">
          {PROMPTS.map((p, i) => (
            <button 
              key={i}
              onClick={() => { setInput(p.label); }}
              className="flex items-center gap-3 p-3 bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl hover:border-primary/50 hover:bg-primary/5 transition-all text-xs font-medium text-left group"
            >
              <div className="p-2 bg-zinc-50 dark:bg-zinc-800 rounded-lg group-hover:bg-primary/10 transition-colors">
                <p.icon className="w-4 h-4 text-zinc-400 group-hover:text-primary" />
              </div>
              {p.label}
              <ChevronRight className="w-3 h-3 ml-auto text-zinc-300 opacity-0 group-hover:opacity-100 transition-all translate-x-[-4px] group-hover:translate-x-0" />
            </button>
          ))}
        </div>
      )}

      {/* Input */}
      <div className="p-4 border-t border-zinc-100 dark:border-zinc-800 bg-zinc-50/50 dark:bg-zinc-900/50">
        <div className="relative group">
          <textarea
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && !e.shiftKey && (e.preventDefault(), handleSend())}
            placeholder="Ask anything about this project..."
            className="w-full bg-white dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-2xl pl-4 pr-12 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary min-h-[50px] max-h-[150px] transition-all resize-none shadow-sm"
          />
          <button 
            onClick={handleSend}
            disabled={!input.trim() || isLoading}
            className="absolute right-2 top-2 p-2 bg-primary text-white rounded-xl disabled:bg-zinc-300 disabled:shadow-none hover:bg-primary-hover shadow-lg shadow-primary/20 transition-all"
          >
            <Send className="w-4 h-4" />
          </button>
        </div>
        <div className="mt-2 flex items-center justify-between">
            <span className="text-[9px] text-zinc-400 font-medium">Powered by Gemini Pro 2026</span>
            <button className="text-[9px] text-zinc-400 hover:text-primary transition-colors flex items-center gap-1 font-medium">
              <RotateCcw className="w-2.5 h-2.5" /> Reset Context
            </button>
        </div>
      </div>
    </div>
  );
}
