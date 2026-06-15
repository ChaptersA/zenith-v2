import { useState, useEffect, useRef } from 'react';
import { db } from '../../firebase';
import { useUIStore } from '../../store/useStore';
import { collection, doc, setDoc, onSnapshot, serverTimestamp } from 'firebase/firestore';
import { FileText, Save, Sparkles, Check, Trash2 } from 'lucide-react';

export default function NoteView({ tabId }: { tabId: string }) {
  const { selectedProjectId } = useUIStore();
  const [title, setTitle] = useState('Meeting Notes');
  const [content, setContent] = useState('');
  const [saveStatus, setSaveStatus] = useState<'saved' | 'saving' | 'error'>('saved');
  const [history, setHistory] = useState<{ id: string; title: string; updatedAt: any }[]>([]);
  const saveTimeoutRef = useRef<any>(null);

  // Sync Note Content from Firestore
  useEffect(() => {
    if (!selectedProjectId || !tabId) return;

    const noteRef = doc(db, 'projects', selectedProjectId, 'notes', tabId);
    const unsubscribe = onSnapshot(noteRef, (docSnap) => {
      if (docSnap.exists()) {
        const data = docSnap.data();
        setTitle(data.title || 'Untitled Note');
        setContent(data.content || '');
      } else {
        // Initialize note if it doesn't exist
        setDoc(noteRef, {
          title: 'Meeting Notes',
          content: '',
          updatedAt: serverTimestamp()
        }, { merge: true });
      }
    });

    return () => unsubscribe();
  }, [selectedProjectId, tabId]);

  // Load list of all notes in this project for a little sidebar history
  useEffect(() => {
    if (!selectedProjectId) return;
    const q = collection(db, 'projects', selectedProjectId, 'notes');
    const unsub = onSnapshot(q, (snap) => {
      setHistory(snap.docs.map(d => ({
        id: d.id,
        title: d.data().title || 'Untitled Note',
        updatedAt: d.data().updatedAt
      })));
    });
    return unsub;
  }, [selectedProjectId]);

  // Auto-Save effect when content changes
  const saveNote = async (updatedTitle: string, updatedContent: string) => {
    if (!selectedProjectId || !tabId) return;
    setSaveStatus('saving');
    try {
      const noteRef = doc(db, 'projects', selectedProjectId, 'notes', tabId);
      await setDoc(noteRef, {
        title: updatedTitle,
        content: updatedContent,
        updatedAt: serverTimestamp()
      }, { merge: true });
      setSaveStatus('saved');
    } catch (err) {
      console.error("Failed to auto-save note:", err);
      setSaveStatus('error');
    }
  };

  const handleContentChange = (val: string) => {
    setContent(val);
    setSaveStatus('saving');
    if (saveTimeoutRef.current) clearTimeout(saveTimeoutRef.current);
    saveTimeoutRef.current = setTimeout(() => {
      saveNote(title, val);
    }, 1200);
  };

  const handleTitleChange = (val: string) => {
    setTitle(val);
    setSaveStatus('saving');
    if (saveTimeoutRef.current) clearTimeout(saveTimeoutRef.current);
    saveTimeoutRef.current = setTimeout(() => {
      saveNote(val, content);
    }, 1200);
  };

  useEffect(() => {
    return () => {
      if (saveTimeoutRef.current) clearTimeout(saveTimeoutRef.current);
    };
  }, []);

  return (
    <div className="h-full bg-[#f9f9fa] dark:bg-zinc-950 flex flex-col md:flex-row text-left font-sans select-none overflow-hidden" id="note-view-root">
      {/* Sidebar history list */}
      <div className="w-full md:w-64 border-b md:border-b-0 md:border-r border-zinc-200/50 dark:border-zinc-805 bg-white dark:bg-[#1c1c1e] p-4 flex flex-col shrink-0">
        <h3 className="text-xs font-bold text-neutral-400 dark:text-neutral-500 uppercase tracking-widest mb-4">Project Docs & Notes</h3>
        <div className="flex-1 overflow-y-auto space-y-2 pr-1 no-scrollbar">
          {history.map(item => (
            <div 
              key={item.id}
              className={`p-3 rounded-xl border flex items-center gap-3 cursor-pointer transition text-xs font-semibold ${
                item.id === tabId 
                  ? 'bg-blue-50/40 dark:bg-blue-900/10 border-blue-200/50 dark:border-blue-800/20 text-blue-600 dark:text-blue-400' 
                  : 'bg-transparent border-transparent text-neutral-600 dark:text-neutral-400 hover:bg-zinc-55 hover:dark:bg-zinc-800/40'
              }`}
            >
              <FileText size={15} className={`${item.id === tabId ? 'text-blue-500' : 'text-neutral-400'}`} />
              <span className="truncate flex-1">{item.title}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Primary Notepad Canvas */}
      <div className="flex-1 bg-[#FAF9FA] dark:bg-zinc-950 p-6 md:p-10 flex flex-col min-w-0 h-full overflow-y-auto no-scrollbar relative">
        <div className="max-w-3xl w-full mx-auto flex flex-col h-full bg-white dark:bg-[#1c1c1e] rounded-3xl border border-zinc-200/50 dark:border-zinc-800 shadow-sm p-6 md:p-8 flex-1">
          {/* Header toolbar */}
          <div className="flex items-center justify-between mb-4 pb-4 border-b border-zinc-150/50 dark:border-zinc-800">
            <div className="flex items-center gap-2 text-zinc-400 dark:text-zinc-500 text-xs font-medium">
              <Sparkles size={14} className="text-amber-500 animate-pulse" />
              <span>Real-time Workspace Document</span>
            </div>
            
            <div className="flex items-center gap-1.5 text-xs text-zinc-400 bg-zinc-50 dark:bg-zinc-805 px-3 py-1 rounded-full border border-zinc-205/30">
              {saveStatus === 'saving' && (
                <>
                  <div className="w-1.5 h-1.5 rounded-full bg-amber-400 animate-ping" />
                  <span>Saving changes...</span>
                </>
              )}
              {saveStatus === 'saved' && (
                <>
                  <Check size={12} className="text-emerald-500 stroke-[3]" />
                  <span className="text-emerald-600 dark:text-emerald-400 font-bold">Saved in project</span>
                </>
              )}
              {saveStatus === 'error' && (
                <span className="text-rose-500 font-bold">Offline / Sync Error</span>
              )}
            </div>
          </div>

          {/* Note Title Input */}
          <input 
            type="text"
            value={title}
            onChange={(e) => handleTitleChange(e.target.value)}
            placeholder="Document title..."
            className="w-full bg-transparent border-none outline-none font-sans font-black text-2xl mb-4 text-neutral-850 dark:text-neutral-105 placeholder:text-neutral-300 dark:placeholder:text-neutral-700 tracking-tight"
          />

          {/* Note Content Text Area */}
          <textarea 
            value={content}
            onChange={(e) => handleContentChange(e.target.value)}
            placeholder="Start typing your team meeting minutes, product requirements, or project roadmap plans here... (autofocused and autosaved instantly to space)"
            className="w-full flex-1 bg-transparent border-none outline-none font-sans text-neutral-700 dark:text-neutral-300 placeholder:text-neutral-350 dark:placeholder:text-neutral-600 text-sm leading-relaxed resize-none focus:ring-0 whitespace-pre-wrap"
          />
        </div>
      </div>
    </div>
  );
}
