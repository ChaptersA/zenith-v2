import { useState, useMemo, useEffect, useRef } from 'react';
import { Task, Project } from '../types';
import { useAuth } from '../contexts/AuthContext';
import { db } from '../firebase';
import { updateDoc, doc, addDoc, collection, serverTimestamp } from 'firebase/firestore';
import { 
  Check, 
  Plus, 
  Lock, 
  ChevronDown, 
  MoreHorizontal, 
  Clock, 
  FileSpreadsheet, 
  Sliders, 
  X,
  Users,
  Grid,
  FileText,
  Target,
  AtSign,
  MessageSquareQuote,
  Lightbulb,
  Megaphone,
  UserCheck,
  ChevronLeft,
  ChevronRight,
  Trash2,
  Folder,
  Undo2, Redo2, Bold, Italic, Underline, Strikethrough, List, ListOrdered, Quote, Code, Sparkles, Link,
} from 'lucide-react';
import { format, isBefore, isToday } from 'date-fns';
import { cn, safeParseISO } from '../lib/utils';
import { motion, AnimatePresence } from 'motion/react';

const THEMES = [
  { id: 'default', color: '#f3f4f6', darkColor: '#1f2937', name: 'Clear Default', gradient: 'bg-[#FAF9FA] dark:bg-[#121214]', border: 'border-neutral-250', linesColor: 'rgba(0,0,0,0.035)', darkLinesColor: 'rgba(255,255,255,0.02)', isDark: false },
  { id: 'cream', color: '#ffedd5', darkColor: '#2d1e10', name: 'Warm Cream', gradient: 'bg-[#FFF9F2] dark:bg-[#1C1712]', border: 'border-amber-250', linesColor: 'rgba(180,83,9,0.045)', darkLinesColor: 'rgba(251,191,36,0.02)', isDark: false },
  { id: 'moss', color: '#ecfccb', darkColor: '#142210', name: 'Forest Moss', gradient: 'bg-[#F5FAF5] dark:bg-[#121A12]', border: 'border-lime-250', linesColor: 'rgba(16,185,129,0.045)', darkLinesColor: 'rgba(52,211,153,0.02)', isDark: false },
  { id: 'green', color: '#d1fae5', darkColor: '#0a2215', name: 'Mint Green', gradient: 'bg-[#F2FAF6] dark:bg-[#111A15]', border: 'border-emerald-250', linesColor: 'rgba(16,185,129,0.045)', darkLinesColor: 'rgba(16,185,129,0.02)', isDark: false },
  { id: 'blue', color: '#e0f2fe', darkColor: '#0c1b2b', name: 'Calm Azure', gradient: 'bg-[#F2F8FE] dark:bg-[#11161D]', border: 'border-sky-250', linesColor: 'rgba(59,130,246,0.045)', darkLinesColor: 'rgba(96,165,250,0.02)', isDark: false },
  { id: 'indigo', color: '#dbeafe', darkColor: '#0c122b', name: 'Royal Indigo', gradient: 'bg-[#F2F4FE] dark:bg-[#11131E]', border: 'border-blue-250', linesColor: 'rgba(79,70,229,0.045)', darkLinesColor: 'rgba(129,140,248,0.02)', isDark: false },
  { id: 'purple', color: '#f3e8ff', darkColor: '#1d0c2b', name: 'Cosmic Purple', gradient: 'bg-[#FAF2FE] dark:bg-[#17111E]', border: 'border-purple-250', linesColor: 'rgba(147,51,234,0.045)', darkLinesColor: 'rgba(192,132,252,0.02)', isDark: false },
  { id: 'pink', color: '#fce7f3', darkColor: '#2b0c1e', name: 'Sunset Rose', gradient: 'bg-[#FEF2F8] dark:bg-[#1E1119]', border: 'border-pink-250', linesColor: 'rgba(219,39,119,0.045)', darkLinesColor: 'rgba(244,114,182,0.02)', isDark: false },
  { id: 'charcoal', color: '#334155', darkColor: '#0f172a', name: 'Dark Slate', gradient: 'bg-[#18191B] dark:bg-[#0A0A0C]', border: 'border-zinc-700', linesColor: 'rgba(255,255,255,0.035)', darkLinesColor: 'rgba(255,255,255,0.02)', isDark: true },
  { id: 'oasis', color: '#0f766e', darkColor: '#042f2e', name: 'Oasis Teal', gradient: 'bg-[#FAFDFC] dark:bg-[#0A1211]', border: 'border-teal-250', linesColor: 'rgba(13,148,136,0.045)', darkLinesColor: 'rgba(20,184,166,0.02)', isDark: true },
  { id: 'desert', color: '#fca5a5', darkColor: '#1e0c0c', name: 'Desert Sun', gradient: 'bg-[#FFF6F6] dark:bg-[#1E1111]', border: 'border-red-250', linesColor: 'rgba(239,68,68,0.045)', darkLinesColor: 'rgba(248,113,113,0.02)', isDark: true },
];

interface AnalyticsViewProps {
  tasks: Task[];
  project: Project;
  projects?: Project[];
}

export default function AnalyticsView({ tasks = [], project, projects = [] }: AnalyticsViewProps) {
  const { user } = useAuth();
  
  // Tab selector inside My tasks card
  const [activeTab, setActiveTab] = useState<'upcoming' | 'overdue' | 'completed'>('upcoming');
  const [isAddingTask, setIsAddingTask] = useState(false);
  const [newTaskTitle, setNewTaskTitle] = useState('');
  
  // Sidebar config panel triggers
  const [isCustomizing, setIsCustomizing] = useState(false);
  const [isCreatingProject, setIsCreatingProject] = useState(false);
  const [newProjectName, setNewProjectName] = useState('');

  // Floating notifications
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const triggerToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3000);
  };

  // Widget customizer states (persisted via localStorage)
  const [isLearnRemoved, setIsLearnRemoved] = useState<boolean>(() => {
    return localStorage.getItem('asana_learn_removed') === 'true';
  });
  const [peopleTab, setPeopleTab] = useState<'week' | 'month'>('week');
  const [learnSize, setLearnSize] = useState<'half' | 'full'>(() => {
    const saved = localStorage.getItem('asana_learn_size');
    return (saved === 'half' || saved === 'full') ? saved : 'full';
  });
  const [showLearnMenu, setShowLearnMenu] = useState(false);

  const [isTasksRemoved, setIsTasksRemoved] = useState<boolean>(() => {
    return localStorage.getItem('asana_tasks_removed') === 'true';
  });
  const [tasksSize, setTasksSize] = useState<'half' | 'full'>(() => {
    const saved = localStorage.getItem('asana_tasks_size');
    return (saved === 'half' || saved === 'full') ? saved : 'full';
  });
  const [showTasksMenu, setShowTasksMenu] = useState(false);

  const [isProjectsRemoved, setIsProjectsRemoved] = useState<boolean>(() => {
    return localStorage.getItem('asana_projects_removed') === 'true';
  });
  const [projectsSize, setProjectsSize] = useState<'half' | 'full'>(() => {
    const saved = localStorage.getItem('asana_projects_size');
    return (saved === 'half' || saved === 'full') ? saved : 'full';
  });
  const [showProjectsMenu, setShowProjectsMenu] = useState(false);

  // Background Customizer Preset state
  const [selectedBg, setSelectedBg] = useState<string>(() => {
    return localStorage.getItem('asana_selected_bg') || 'default';
  });

  // Toggled additional widgets states
  const [isPeopleRemoved, setIsPeopleRemoved] = useState<boolean>(() => {
    const saved = localStorage.getItem('asana_people_removed');
    return saved === null ? false : saved === 'true';
  });
  const [peopleSize, setPeopleSize] = useState<'half' | 'full'>(() => {
    const saved = localStorage.getItem('asana_people_size');
    return (saved === 'half' || saved === 'full') ? saved : 'half';
  });
  const [showPeopleMenu, setShowPeopleMenu] = useState(false);

  const [isTasksAssignedRemoved, setIsTasksAssignedRemoved] = useState<boolean>(() => {
    const saved = localStorage.getItem('asana_assigned_removed');
    return saved === null ? false : saved === 'true';
  });
  const [tasksAssignedSize, setTasksAssignedSize] = useState<'half' | 'full'>(() => {
    const saved = localStorage.getItem('asana_assigned_size');
    return (saved === 'half' || saved === 'full') ? saved : 'half';
  });
  const [showTasksAssignedMenu, setShowTasksAssignedMenu] = useState(false);

  const [isGoalsRemoved, setIsGoalsRemoved] = useState<boolean>(() => {
    const saved = localStorage.getItem('asana_goals_removed');
    return saved === null ? false : saved === 'true';
  });
  const [goalsSize, setGoalsSize] = useState<'half' | 'full'>(() => {
    const saved = localStorage.getItem('asana_goals_size');
    return (saved === 'half' || saved === 'full') ? saved : 'half';
  });
  const [showGoalsMenu, setShowGoalsMenu] = useState(false);

  const [isPortfoliosRemoved, setIsPortfoliosRemoved] = useState<boolean>(() => {
    const saved = localStorage.getItem('asana_portfolios_removed');
    return saved === null ? false : saved === 'true';
  });
  const [portfoliosSize, setPortfoliosSize] = useState<'half' | 'full'>(() => {
    const saved = localStorage.getItem('asana_portfolios_size');
    return (saved === 'half' || saved === 'full') ? saved : 'half';
  });
  const [showPortfoliosMenu, setShowPortfoliosMenu] = useState(false);

  const [isStatusUpdatesRemoved, setIsStatusUpdatesRemoved] = useState<boolean>(() => {
    const saved = localStorage.getItem('asana_status_removed');
    return saved === null ? false : saved === 'true';
  });
  const [statusUpdatesSize, setStatusUpdatesSize] = useState<'half' | 'full'>(() => {
    const saved = localStorage.getItem('asana_status_size');
    return (saved === 'half' || saved === 'full') ? saved : 'half';
  });
  const [showStatusUpdatesMenu, setShowStatusUpdatesMenu] = useState(false);

  const [isNotepadRemoved, setIsNotepadRemoved] = useState<boolean>(() => {
    const saved = localStorage.getItem('asana_notepad_removed');
    return saved === null ? false : saved === 'true';
  });
  const [notepadSize, setNotepadSize] = useState<'half' | 'full'>(() => {
    const saved = localStorage.getItem('asana_notepad_size');
    return (saved === 'half' || saved === 'full') ? saved : 'half';
  });
  const [showNotepadMenu, setShowNotepadMenu] = useState(false);

  const [isDraftsRemoved, setIsDraftsRemoved] = useState<boolean>(() => {
    const saved = localStorage.getItem('asana_drafts_removed');
    return saved === null ? false : saved === 'true';
  });
  const [draftsSize, setDraftsSize] = useState<'half' | 'full'>(() => {
    const saved = localStorage.getItem('asana_drafts_size');
    return (saved === 'half' || saved === 'full') ? saved : 'half';
  });
  const [showDraftsMenu, setShowDraftsMenu] = useState(false);

  const [isFormsRemoved, setIsFormsRemoved] = useState<boolean>(() => {
    const saved = localStorage.getItem('asana_forms_removed');
    return saved === null ? false : saved === 'true';
  });
  const [formsSize, setFormsSize] = useState<'half' | 'full'>(() => {
    const saved = localStorage.getItem('asana_forms_size');
    return (saved === 'half' || saved === 'full') ? saved : 'half';
  });
  const [showFormsMenu, setShowFormsMenu] = useState(false);

  const [isMentionsRemoved, setIsMentionsRemoved] = useState<boolean>(() => {
    const saved = localStorage.getItem('asana_mentions_removed');
    return saved === null ? false : saved === 'true';
  });
  const [mentionsSize, setMentionsSize] = useState<'half' | 'full'>(() => {
    const saved = localStorage.getItem('asana_mentions_size');
    return (saved === 'half' || saved === 'full') ? saved : 'half';
  });
  const [showMentionsMenu, setShowMentionsMenu] = useState(false);

  const [isAiRemoved, setIsAiRemoved] = useState<boolean>(() => {
    const saved = localStorage.getItem('asana_ai_removed');
    return saved === null ? false : saved === 'true';
  });
  const [aiSize, setAiSize] = useState<'half' | 'full'>(() => {
    const saved = localStorage.getItem('asana_ai_size');
    return (saved === 'half' || saved === 'full') ? saved : 'half';
  });
  const [showAiMenu, setShowAiMenu] = useState(false);

  // Interactive Private Notepad Text
  const [isNotepadFocused, setIsNotepadFocused] = useState(false);
  const [notepadText, setNotepadText] = useState<string>(() => {
    return localStorage.getItem('asana_notepad_text') || 'Meeting Agenda:\n- Discuss Product Launch timelines\n- Align on Drizzle sync protocols\n- Invite collaborators to test';
  });

  // Interactive AI Companion Chat state
  const [aiChatHistory, setAiChatHistory] = useState<Array<{ sender: 'user' | 'agent', text: string }>>([
    { sender: 'agent', text: "Welcome to Zenith Intelligence! Click any prompt below or ask me about task counts, goals, active schedules, or workspace updates." }
  ]);
  const [aiInput, setAiInput] = useState('');

  const learnCarouselRef = useRef<HTMLDivElement>(null);

  const scrollLearn = (direction: 'left' | 'right') => {
    if (learnCarouselRef.current) {
      const scrollAmount = 300;
      learnCarouselRef.current.scrollBy({
        left: direction === 'left' ? -scrollAmount : scrollAmount,
        behavior: 'smooth'
      });
    }
  };

  // Sync to local storage
  useEffect(() => {
    localStorage.setItem('asana_learn_removed', String(isLearnRemoved));
  }, [isLearnRemoved]);

  useEffect(() => {
    localStorage.setItem('asana_learn_size', learnSize);
  }, [learnSize]);

  useEffect(() => {
    localStorage.setItem('asana_tasks_removed', String(isTasksRemoved));
  }, [isTasksRemoved]);

  useEffect(() => {
    localStorage.setItem('asana_tasks_size', tasksSize);
  }, [tasksSize]);

  useEffect(() => {
    localStorage.setItem('asana_projects_removed', String(isProjectsRemoved));
  }, [isProjectsRemoved]);

  useEffect(() => {
    localStorage.setItem('asana_projects_size', projectsSize);
  }, [projectsSize]);

  // Sync back custom widgets and settings
  useEffect(() => {
    localStorage.setItem('asana_selected_bg', selectedBg);
  }, [selectedBg]);

  useEffect(() => {
    localStorage.setItem('asana_people_removed', String(isPeopleRemoved));
  }, [isPeopleRemoved]);

  useEffect(() => {
    localStorage.setItem('asana_people_size', peopleSize);
  }, [peopleSize]);

  useEffect(() => {
    localStorage.setItem('asana_assigned_removed', String(isTasksAssignedRemoved));
  }, [isTasksAssignedRemoved]);

  useEffect(() => {
    localStorage.setItem('asana_assigned_size', tasksAssignedSize);
  }, [tasksAssignedSize]);

  useEffect(() => {
    localStorage.setItem('asana_goals_removed', String(isGoalsRemoved));
  }, [isGoalsRemoved]);

  useEffect(() => {
    localStorage.setItem('asana_goals_size', goalsSize);
  }, [goalsSize]);

  useEffect(() => {
    localStorage.setItem('asana_portfolios_removed', String(isPortfoliosRemoved));
  }, [isPortfoliosRemoved]);

  useEffect(() => {
    localStorage.setItem('asana_portfolios_size', portfoliosSize);
  }, [portfoliosSize]);

  useEffect(() => {
    localStorage.setItem('asana_status_removed', String(isStatusUpdatesRemoved));
  }, [isStatusUpdatesRemoved]);

  useEffect(() => {
    localStorage.setItem('asana_status_size', statusUpdatesSize);
  }, [statusUpdatesSize]);

  useEffect(() => {
    localStorage.setItem('asana_notepad_removed', String(isNotepadRemoved));
  }, [isNotepadRemoved]);

  useEffect(() => {
    localStorage.setItem('asana_notepad_size', notepadSize);
  }, [notepadSize]);

  useEffect(() => {
    localStorage.setItem('asana_drafts_removed', String(isDraftsRemoved));
  }, [isDraftsRemoved]);

  useEffect(() => {
    localStorage.setItem('asana_drafts_size', draftsSize);
  }, [draftsSize]);

  useEffect(() => {
    localStorage.setItem('asana_forms_removed', String(isFormsRemoved));
  }, [isFormsRemoved]);

  useEffect(() => {
    localStorage.setItem('asana_forms_size', formsSize);
  }, [formsSize]);

  useEffect(() => {
    localStorage.setItem('asana_mentions_removed', String(isMentionsRemoved));
  }, [isMentionsRemoved]);

  useEffect(() => {
    localStorage.setItem('asana_mentions_size', mentionsSize);
  }, [mentionsSize]);

  useEffect(() => {
    localStorage.setItem('asana_ai_removed', String(isAiRemoved));
  }, [isAiRemoved]);

  useEffect(() => {
    localStorage.setItem('asana_ai_size', aiSize);
  }, [aiSize]);

  useEffect(() => {
    localStorage.setItem('asana_notepad_text', notepadText);
  }, [notepadText]);

  const learnCards = useMemo(() => [
    {
      id: 'help_center',
      time: '2 min',
      title: 'Explore the Zenith PM help center',
      desc: 'Find guides, tutorials, and resources to get the most out of Zenith PM.',
      icon: (
        <svg width="40" height="40" viewBox="0 0 48 48" fill="none" xmlns="http://www.w3.org/2000/svg" className="text-[#f43f5e]">
          <path d="M12 36C8 36 6 34 6 26C6 18 10 14 20 14C30 14 34 18 34 26C34 34 30 36 20 36H16L12 40V36Z" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" fill="currentColor" fillOpacity="0.1"/>
          <path d="M30 12C32 12 42 14 42 22C42 28 38 30 34 30" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" opacity="0.5"/>
          <path d="M18.5 21.5C18.5 20.5 19.5 19.5 20.5 19.5C21.5 19.5 22.5 20.5 22.5 21.5C22.5 23 20.5 23.5 20.5 24.5" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round"/>
          <circle cx="20.5" cy="28.5" r="1.5" fill="currentColor"/>
        </svg>
      )
    },
    {
      id: 'certified',
      time: '5 min',
      title: 'Get certified',
      desc: 'Verify collaborative work management best practices and earn official Zenith PM credentials.',
      icon: (
        <svg width="40" height="40" viewBox="0 0 48 48" fill="none" xmlns="http://www.w3.org/2000/svg" className="text-[#f43f5e]">
          <circle cx="24" cy="20" r="11" stroke="currentColor" strokeWidth="2.5" fill="currentColor" fillOpacity="0.1"/>
          <path d="M19 28L15 42L24 37L33 42L29 28" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" fill="currentColor" fillOpacity="0.2"/>
          <path d="M20.5 20L23 22.5L28 17.5" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"/>
        </svg>
      )
    },
    {
      id: 'live_training',
      time: '12 min',
      title: 'Join a live Zenith training',
      desc: 'Register for upcoming live sessions to learn Zenith PM from experts.',
      icon: (
        <svg width="40" height="40" viewBox="0 0 48 48" fill="none" xmlns="http://www.w3.org/2000/svg" className="text-[#f43f5e]">
          <rect x="6" y="8" width="36" height="24" rx="4" stroke="currentColor" strokeWidth="2.5" fill="currentColor" fillOpacity="0.1"/>
          <path d="M16 32L12 40H36L32 32" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"/>
          <line x1="24" y1="8" x2="24" y2="32" stroke="currentColor" strokeWidth="2" opacity="0.3"/>
          <circle cx="15" cy="16" r="3" fill="currentColor"/>
          <path d="M10 24C10 21.5 12 20.5 15 20.5C18 20.5 20 21.5 20 24" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/>
          <circle cx="33" cy="16" r="3" fill="currentColor"/>
          <path d="M28 24C28 21.5 30 20.5 33 20.5C36 20.5 38 21.5 38 24" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/>
        </svg>
      )
    },
    {
      id: 'getting_started',
      time: '3 min',
      title: 'Getting started',
      desc: 'Learn the basics and see how Zenith PM helps you get work done.',
      icon: (
        <svg width="40" height="40" viewBox="0 0 48 48" fill="none" xmlns="http://www.w3.org/2000/svg" className="text-[#f43f5e]">
          <path d="M24 4L29 16H19L24 4Z" fill="currentColor" opacity="0.4"/>
          <path d="M24 12C28 12 31 17 31 27C31 28 29.5 30 24 30C18.5 30 17 28 17 27C17 17 20 12 24 12Z" fill="currentColor" />
          <path d="M15 26C15 26 10 30 11 34C12 35.5 16 33 16 33" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round"/>
          <path d="M33 26C33 26 38 30 37 34C36 35.5 32 33 32 33" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round"/>
          <circle cx="24" cy="20" r="2.5" fill="#FFF5F6"/>
          <path d="M24 34V40" stroke="currentColor" strokeWidth="2" strokeDasharray="2 2" strokeLinecap="round"/>
        </svg>
      )
    },
    {
      id: 'automate',
      time: '3 min',
      title: 'Automate work with rules',
      desc: 'Learn how to streamline work by automating tasks in Zenith PM.',
      icon: (
        <svg width="40" height="40" viewBox="0 0 48 48" fill="none" xmlns="http://www.w3.org/2000/svg" className="text-[#f43f5e]">
          <rect x="8" y="10" width="12" height="12" rx="3.5" fill="currentColor" opacity="0.4"/>
          <rect x="28" y="26" width="12" height="12" rx="3.5" fill="currentColor" />
          <path d="M20 16H24C26 16 26 32 28 32" stroke="currentColor" strokeWidth="3" strokeLinecap="round"/>
          <path d="M22 21L25 24L21 27" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"/>
        </svg>
      )
    },
    {
      id: 'projects_guide',
      time: '15 min',
      title: 'Manage projects in Zenith PM',
      desc: 'Plan, organize, and manage your projects effectively.',
      icon: (
        <svg width="40" height="40" viewBox="0 0 48 48" fill="none" xmlns="http://www.w3.org/2000/svg" className="text-[#f43f5e]">
          <rect x="12" y="10" width="28" height="6" rx="2" fill="currentColor" opacity="0.3"/>
          <rect x="18" y="20" width="22" height="6" rx="2" fill="currentColor" opacity="0.6"/>
          <rect x="12" y="30" width="18" height="6" rx="2" fill="currentColor" />
          <line x1="8" y1="6" x2="8" y2="42" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round"/>
        </svg>
      )
    },
    {
      id: 'meetings_guide',
      time: '5 min',
      title: 'Avoid meeting overload',
      desc: 'Coordinate work smoothly with teammates without infinite alignment calls.',
      icon: (
        <svg width="40" height="40" viewBox="0 0 48 48" fill="none" xmlns="http://www.w3.org/2000/svg" className="text-[#f43f5e]">
          <circle cx="15" cy="16" r="5" fill="currentColor" opacity="0.4"/>
          <circle cx="33" cy="16" r="5" fill="currentColor" />
          <path d="M6 34C6 29.5 9.5 26 15 26C19 26 22 28.5 23.5 31" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round"/>
          <path d="M24 34C24 29.5 27.5 26 33 26C37.5 26 41 29.5 41 34" fill="currentColor"/>
        </svg>
      )
    }
  ], []);

  // 1:1 Dynamic Greeting message
  const greetingText = useMemo(() => {
    const hours = new Date().getHours();
    if (hours < 12) return 'Good morning';
    if (hours < 17) return 'Good afternoon';
    return 'Good evening';
  }, []);

  const greetingName = useMemo(() => {
    if (user?.displayName) return user.displayName.split(' ')[0];
    if (user?.email) return user.email.split('@')[0].split('.')[0].replace(/^\w/, c => c.toUpperCase());
    return 'Apiwe';
  }, [user]);

  const greetingInitials = useMemo(() => {
    if (greetingName.toLowerCase() === 'apiwe') return 'AS';
    return greetingInitials;
  }, [greetingName]);

  // Saturday, June 6 matching video frame dates
  const todayFormatted = useMemo(() => {
    try {
      return format(new Date(), 'EEEE, MMMM d');
    } catch {
      return 'Saturday, June 6';
    }
  }, []);

  // Classify Tasks based on due states
  const taskBuckets = useMemo(() => {
    const today = new Date();
    today.setHours(23, 59, 59, 999);

    const upcoming = tasks.filter(t => {
      if (t.status === 'done') return false;
      if (!t.endDate) return true;
      try {
        const d = safeParseISO(t.endDate);
        return !isBefore(d, today);
      } catch {
        return true;
      }
    });

    const overdue = tasks.filter(t => {
      if (t.status === 'done') return false;
      if (!t.endDate) return false;
      try {
        const d = safeParseISO(t.endDate);
        return isBefore(d, today);
      } catch {
        return false;
      }
    });

    const completed = tasks.filter(t => t.status === 'done');

    return { upcoming, overdue, completed };
  }, [tasks]);

  const activeTaskList = useMemo(() => {
    if (activeTab === 'overdue') return taskBuckets.overdue;
    if (activeTab === 'completed') return taskBuckets.completed;
    return taskBuckets.upcoming;
  }, [activeTab, taskBuckets]);

  // Toggle tasks status securely connected to Firestore
  const handleToggleTaskStatus = async (task: Task) => {
    const projId = project?.id || (projects.length > 0 ? projects[0].id : null);
    if (!projId) {
      triggerToast("Please select or create an active project to track tasks.");
      return;
    }
    try {
      const nextDone = task.status !== 'done';
      const ref = doc(db, 'projects', projId, 'tasks', task.id);
      await updateDoc(ref, {
        status: nextDone ? 'done' : 'todo',
        progress: nextDone ? 100 : 0,
        updatedAt: serverTimestamp()
      });
      triggerToast(nextDone ? `Marked "${task.title}" as completed!` : `Marked "${task.title}" as incomplete.`);
    } catch (err) {
      console.error(err);
      triggerToast("Error communicating with workspace database.");
    }
  };

  // Submit direct new tasks inside local spreadsheet
  const handleAddTaskSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTaskTitle.trim()) return;

    const projId = project?.id || (projects.length > 0 ? projects[0].id : null);
    if (!projId) {
      triggerToast("Select or create a project folder first.");
      return;
    }

    try {
      const nextSeq = String(tasks.length + 1);
      await addDoc(collection(db, 'projects', projId, 'tasks'), {
        title: newTaskTitle.trim(),
        description: 'Created through direct home manager',
        status: activeTab === 'completed' ? 'done' : 'todo',
        priority: 'medium',
        progress: activeTab === 'completed' ? 100 : 0,
        sequenceNo: nextSeq,
        startDate: new Date().toISOString().split('T')[0],
        endDate: new Date(Date.now() + 86400000).toISOString().split('T')[0],
        predecessorIds: [],
        projectId: projId,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp()
      });

      setNewTaskTitle('');
      setIsAddingTask(false);
      triggerToast("Task appended successfully!");
    } catch (err) {
      console.error(err);
      triggerToast("Failed to write milestone to database");
    }
  };

  // Create new project inline
  const handleCreateProjectSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newProjectName.trim()) return;

    try {
      await addDoc(collection(db, 'projects'), {
        name: newProjectName.trim(),
        description: 'Standard Project Workspace',
        ownerId: user?.uid || 'anonymous',
        status: 'active',
        healthStatus: 'on_track',
        lifecyclePhase: 'initiation',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp()
      });

      setNewProjectName('');
      setIsCreatingProject(false);
      triggerToast("🎉 Created " + newProjectName.trim() + " workspace!");
    } catch (err) {
      console.error(err);
      triggerToast("Error updating corporate directories.");
    }
  };

  const currentTheme = useMemo(() => {
    return THEMES.find(t => t.id === selectedBg) || THEMES[0];
  }, [selectedBg]);

  return (
    <div className={cn("flex flex-col h-full font-sans antialiased overflow-y-auto no-scrollbar pb-12 selection:bg-rose-100 dark:selection:bg-rose-950/45 relative transition-all duration-300", currentTheme.gradient)}>
      
      {/* Background Graphic curves */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none select-none z-0">
        <svg className="absolute top-0 left-0 w-full h-[640px]" fill="none" xmlns="http://www.w3.org/2000/svg">
          <path 
            className="transition-colors duration-300"
            d="M-100 120 C 350 260, 450 -100, 1300 80 M-100 190 C 370 330, 470 -30, 1300 150 M-100 260 C 390 400, 490 40, 1300 220 M-100 330 C 410 470, 510 110, 1300 290" 
            stroke={currentTheme.linesColor} 
            strokeWidth="1.2" 
          />
          <path 
            className="transition-colors duration-300"
            d="M1300 380 C 850 180, 655 580, -100 420 M1300 450 C 870 250, 675 650, -100 490 M1300 520 C 890 320, 695 720, -100 560" 
            stroke={currentTheme.linesColor} 
            strokeWidth="1" 
          />
        </svg>
      </div>

      {/* Toast alert indicator */}
      <AnimatePresence>
        {toastMessage && (
          <motion.div 
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 15 }}
            className="fixed bottom-6 right-6 z-50 bg-[#1e1e1e] text-white px-4 py-2.5 rounded-xl text-xs font-semibold shadow-lg border border-neutral-850 flex items-center gap-2"
          >
            <div className="w-1.5 h-1.5 rounded-full bg-rose-500 animate-pulse" />
            <span>{toastMessage}</span>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="p-6 md:p-8 max-w-[1140px] w-full mx-auto space-y-6 text-left flex flex-col justify-start relative z-10">
        
        {/* ======================================================== */}
        {/* TOP GREETING METRICS (Saturday, June 6 | Good afternoon, Apiwe) */}
        {/* ======================================================== */}
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 border-b border-zinc-200/40 pb-5">
          <div className="flex items-center gap-4">
            <div className="space-y-0.5">
              <p className="text-[11.5px] font-medium text-neutral-500 font-sans tracking-wide">
                Saturday, June 6
              </p>
              <h1 className="text-xl sm:text-[23px] font-semibold text-neutral-800 dark:text-neutral-100 tracking-tight leading-none text-left">
                Good evening, Apiwe
              </h1>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3 text-xs font-semibold">
            
            {/* My week Selector dropdown */}
            <div className="flex items-center gap-4 px-3 py-1.5 bg-white dark:bg-[#1c1c1e] border border-neutral-200/50 dark:border-zinc-805 rounded-lg text-neutral-605 dark:text-neutral-300 transition h-8 shadow-3xs">
              <button className="flex items-center gap-1.5 hover:text-neutral-900 transition font-sans cursor-pointer">
                <span>My week</span>
                <ChevronDown size={13} className="text-neutral-400" />
              </button>

              <div className="flex items-center gap-4 border-l border-neutral-200 dark:border-neutral-800 pl-4 h-full">
                 <div className="flex items-center gap-1.5 group cursor-help">
                    <div className="w-4 h-4 rounded-full border border-neutral-300 dark:border-neutral-700 flex items-center justify-center">
                       <Check size={10} className="text-neutral-400 opacity-0 group-hover:opacity-100 transition-opacity" />
                    </div>
                    <span className="text-neutral-500">0 tasks completed</span>
                 </div>

                 <div className="flex items-center gap-1.5 group cursor-help">
                    <div className="w-4 h-4 rounded-full bg-sky-200 dark:bg-sky-900/40 border border-sky-300 dark:border-sky-800 flex items-center justify-center overflow-hidden">
                       <div className="w-full h-full bg-sky-500" />
                    </div>
                    <span className="text-neutral-500 font-medium">1 collaborator</span>
                 </div>
              </div>
            </div>

            {/* Customize home button (Asana style trigger) */}
            <button 
              onClick={() => setIsCustomizing(true)}
              className="flex items-center gap-1.5 px-3 py-1.5 bg-white dark:bg-[#1c1c1e] border border-neutral-200/50 dark:border-zinc-805 rounded-lg text-neutral-605 dark:text-neutral-300 hover:bg-[#FAF9FA] hover:dark:bg-[#252528] transition cursor-pointer font-sans h-8 shadow-3xs"
            >
              <div className="grid grid-cols-2 gap-[2px] opacity-70 shrink-0">
                <div className="w-[4.5px] h-[4.5px] bg-red-400 rounded-sm" />
                <div className="w-[4.5px] h-[4.5px] bg-orange-400 rounded-sm" />
                <div className="w-[4.5px] h-[4.5px] bg-sky-400 rounded-sm" />
                <div className="w-[4.5px] h-[4.5px] bg-purple-400 rounded-sm" />
              </div>
              <span>Customize</span>
            </button>

          </div>
        </div>
        {/* ======================================================== */}
        {/* LAYOUT CONTAINER GRID */}
        {/* ======================================================== */}
        <div className="grid grid-cols-1 lg:grid-cols-6 gap-6 items-start pt-2">
          
          {/* ======================================================== */}
          {/* MY TASKS RECTANGULAR CONTAINER (Exact look in Frame 1) */}
          {/* ======================================================== */}
          {!isTasksRemoved && (
            <div className={cn(
              "bg-white dark:bg-[#1C1C1E] rounded-xl border border-neutral-200/60 dark:border-neutral-800/80 shadow-[0_1px_2px_rgba(0,0,0,0.02)] flex flex-col overflow-hidden text-left transition-all duration-300",
              tasksSize === 'full' ? "col-span-1 lg:col-span-6" : "col-span-1 lg:col-span-3 h-full"
            )}>
              
              {/* Card Top Title bar */}
              <div className="p-4 px-5 border-b border-zinc-100 dark:border-neutral-850/60 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-7 h-7 rounded-full bg-pink-500 text-white font-extrabold text-xs flex items-center justify-center tracking-tight shadow-3xs select-none">
                    {greetingInitials}
                  </div>
                  <div className="flex items-center gap-1.5">
                    <h2 className="text-[13.5px] font-bold text-neutral-800 dark:text-neutral-200 tracking-tight">My tasks</h2>
                    <Lock size={12} className="text-neutral-500" />
                  </div>
                </div>

                <div className="relative">
                  <button 
                    onClick={() => setShowTasksMenu(!showTasksMenu)}
                    className="p-1 text-neutral-400 hover:text-neutral-600 dark:hover:text-neutral-200 rounded-full transition cursor-pointer hover:bg-neutral-50 dark:hover:bg-neutral-800"
                  >
                    <MoreHorizontal size={15} />
                  </button>
                  {showTasksMenu && (
                    <>
                      <div className="fixed inset-0 z-10" onClick={() => setShowTasksMenu(false)} />
                      <div className="absolute right-0 mt-1 w-48 bg-white dark:bg-[#1c1c1e] border border-neutral-200 dark:border-zinc-800 rounded-xl shadow-xl py-1.5 z-20 text-xs text-left">
                        <button
                          type="button"
                          onClick={() => {
                            setTasksSize('half');
                            setShowTasksMenu(false);
                          }}
                          className="w-full text-left px-4 py-2 hover:bg-neutral-100 dark:hover:bg-neutral-850 flex items-center justify-between text-neutral-700 dark:text-neutral-200 font-semibold"
                        >
                          <span>Half size</span>
                          {tasksSize === 'half' && <Check size={13} className="text-rose-500 stroke-[3]" />}
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setTasksSize('full');
                            setShowTasksMenu(false);
                          }}
                          className="w-full text-left px-4 py-2 hover:bg-neutral-100 dark:hover:bg-neutral-850 flex items-center justify-between text-neutral-700 dark:text-neutral-200 font-semibold"
                        >
                          <span>Full size</span>
                          {tasksSize === 'full' && <Check size={13} className="text-rose-500 stroke-[3]" />}
                        </button>
                        <div className="h-px bg-neutral-200/50 dark:bg-neutral-800 my-1" />
                        <button
                          type="button"
                          onClick={() => {
                            setIsTasksRemoved(true);
                            setShowTasksMenu(false);
                            triggerToast("Removed 'My tasks' widget. Restored from Customize drawer.");
                          }}
                          className="w-full text-left px-4 py-2 hover:bg-rose-50 dark:hover:bg-rose-950/20 text-rose-600 dark:text-rose-400 font-bold flex items-center gap-2"
                        >
                          <Trash2 size={13} />
                          <span>Remove widget</span>
                        </button>
                      </div>
                    </>
                  )}
                </div>
              </div>

              {/* Selector Sub Navigation tabs inside the My tasks card */}
              <div className="px-5 pt-2 flex items-center gap-6 border-b border-neutral-100 dark:border-neutral-850/60">
                {[
                  { id: 'upcoming', label: 'Upcoming', count: taskBuckets.upcoming.length },
                  { id: 'overdue', label: 'Overdue', count: taskBuckets.overdue.length },
                  { id: 'completed', label: 'Completed', count: taskBuckets.completed.length }
                ].map(tb => {
                  const isActive = activeTab === tb.id;
                  return (
                    <button
                      key={tb.id}
                      onClick={() => setActiveTab(tb.id as any)}
                      className={cn(
                        "pb-2 text-[12.5px] font-semibold tracking-tight border-b-2 transition-all relative cursor-pointer",
                        isActive 
                          ? "border-rose-500 text-neutral-850 dark:text-neutral-100 font-bold" 
                          : "border-transparent text-neutral-450 hover:text-neutral-650 dark:hover:text-neutral-300 font-medium"
                      )}
                    >
                      {tb.label}
                      {tb.count > 0 ? (
                        <span className="ml-1.5 text-neutral-400 font-normal text-[10.5px]">({tb.count})</span>
                      ) : null}
                    </button>
                  );
                })}
              </div>

              {/* List panel */}
              <div className="divide-y divide-zinc-150/40 dark:divide-neutral-850">
                
                {/* Inline create task handle */}
                <div className="p-3 px-5 flex items-center bg-transparent">
                  {isAddingTask ? (
                    <form onSubmit={handleAddTaskSubmit} className="flex items-center gap-3 w-full">
                      <div className="w-4 h-4 rounded-full border border-neutral-300 animate-pulse shrink-0" />
                      <input
                        type="text"
                        value={newTaskTitle}
                        onChange={(e) => setNewTaskTitle(e.target.value)}
                        placeholder="Compare product components & press Enter..."
                        className="flex-1 bg-transparent border-none outline-none text-xs text-neutral-800 dark:text-neutral-200 p-0.5 focus:ring-0 placeholder:text-neutral-400 font-semibold"
                        autoFocus
                        onBlur={() => {
                          if (!newTaskTitle.trim()) {
                            setIsAddingTask(false);
                          }
                        }}
                      />
                      <div className="flex gap-1.5 shrink-0">
                        <button type="submit" className="text-[10px] bg-rose-500 hover:bg-rose-600 text-white font-bold p-1 px-2.5 rounded shadow-3xs">
                          Save
                        </button>
                        <button type="button" onClick={() => setIsAddingTask(false)} className="text-[10px] bg-neutral-100 dark:bg-neutral-800 text-neutral-600 dark:text-neutral-300 p-1 px-2.5 rounded">
                          Cancel
                        </button>
                      </div>
                    </form>
                  ) : (
                    <button
                      onClick={() => setIsAddingTask(true)}
                      className="flex items-center gap-2 text-neutral-400 hover:text-rose-500 font-semibold text-xs py-0.5 transition cursor-pointer w-full text-left"
                    >
                      <Plus size={14} className="text-neutral-400 shrink-0" />
                      <span>Create task</span>
                    </button>
                  )}
                </div>

                {/* Live items loop */}
                {activeTaskList.length === 0 ? (
                  <div className="py-12 text-center text-neutral-400/80 flex flex-col items-center justify-center bg-transparent">
                    <Check size={18} className="text-emerald-500/50 mb-1.5" />
                    <p className="text-[11.5px] font-bold text-neutral-500 dark:text-neutral-400 tracking-tight">No milestones due here</p>
                    <p className="text-[10.5px] text-neutral-400 mt-0.5">Click 'Create task' to append lists to this workbook segment.</p>
                  </div>
                ) : (
                  activeTaskList.map(item => (
                    <div 
                      key={item.id} 
                      className="p-3 px-5 flex items-center justify-between gap-4 text-xs font-semibold hover:bg-neutral-50/50 dark:hover:bg-neutral-800/15 group transition duration-150 bg-transparent text-left"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <button
                          onClick={() => handleToggleTaskStatus(item)}
                          className={cn(
                            "w-5 h-5 rounded-full border flex items-center justify-center transition cursor-pointer shrink-0 relative",
                            item.status === 'done' 
                              ? "bg-emerald-500 border-emerald-600 text-white" 
                              : "border-neutral-350 dark:border-neutral-700 bg-white dark:bg-neutral-900 text-transparent hover:border-emerald-500"
                          )}
                        >
                          {item.status === 'done' ? (
                            <Check size={11} className="stroke-[3.5]" />
                          ) : (
                            <Check size={11} className="stroke-[3.5] group-hover:text-neutral-300 hover:text-neutral-300 block" />
                          )}
                        </button>

                        <span className={cn(
                          "text-[12.5px] font-semibold text-neutral-700 dark:text-neutral-250 truncate",
                          item.status === 'done' && "line-through text-neutral-400 dark:text-neutral-500"
                        )}>
                          {item.title}
                        </span>
                      </div>

                      {/* Right hand pill indicator containing assignee capsule + date range */}
                      {(() => {
                        const tProject = (projects || []).find(p => p.id === item.projectId) || project;
                        const hasEndDate = !!item.endDate;
                        const isOverdue = hasEndDate ? (isBefore(safeParseISO(item.endDate), new Date()) && !isToday(safeParseISO(item.endDate))) : false;
                        
                        const formatItemDate = (endDateStr?: string) => {
                          if (!endDateStr) return '—';
                          try {
                            const d = safeParseISO(endDateStr);
                            if (isToday(d)) return 'Today';
                            return format(d, 'MMM d');
                          } catch {
                            return '—';
                          }
                        };

                        return (
                          <div className="flex items-center gap-3 shrink-0 select-none">
                            
                            {/* Project capsule */}
                            <div className="flex items-center gap-1.5 px-2 py-0.5 bg-neutral-100 dark:bg-neutral-800/80 rounded transition cursor-pointer border border-neutral-200/50 dark:border-neutral-700/50">
                              <div className="w-3 h-3 rounded-sm bg-neutral-300 dark:bg-neutral-600 shrink-0" />
                              <span className="text-[11px] text-neutral-500 dark:text-neutral-400 font-medium truncate max-w-[80px]">
                                {tProject?.name || "Apiwe's first project"}
                              </span>
                            </div>

                            {/* Date badge */}
                            <span className={cn(
                              "text-[11px] font-medium transition cursor-pointer",
                              item.status === 'done'
                                ? "text-emerald-600 dark:text-emerald-400 font-bold"
                                : isOverdue
                                  ? "text-rose-500 font-bold"
                                  : "text-neutral-500 dark:text-neutral-450 hover:text-neutral-800"
                            )}>
                              {formatItemDate(item.endDate)}
                            </span>

                          </div>
                        );
                      })()}
                    </div>
                  ))
                )}
              </div>
            </div>
          )}

          {/* ======================================================== */}
          {/* PROJECTS WIDGET SECTION (Adjustable width) */}
          {/* ======================================================== */}
          {!isProjectsRemoved && (
            <div className={cn(
              "bg-white dark:bg-[#1C1C1E] rounded-xl border border-neutral-200/60 dark:border-neutral-800/80 shadow-[0_1px_2px_rgba(0,0,0,0.02)] flex flex-col overflow-hidden text-left transition-all duration-300 relative",
              projectsSize === 'full' ? "col-span-1 lg:col-span-6" : "col-span-1 lg:col-span-3 h-full"
            )}>
              <div className="flex items-center justify-between border-b border-zinc-100 dark:border-neutral-850/60 p-4 px-5">
                <div className="flex items-center gap-2">
                  <h3 className="text-[14.5px] font-bold text-neutral-800 dark:text-neutral-200 tracking-tight flex items-center gap-1.5">
                    <Folder size={14} className="text-indigo-500" />
                    <span>Projects</span>
                  </h3>
                  <button 
                    onClick={() => triggerToast("Viewing recent active workbook projects.")}
                    className="text-[10px] bg-neutral-100 dark:bg-neutral-800 px-2 py-0.5 rounded font-black text-neutral-450 dark:text-neutral-350 cursor-pointer select-none hover:bg-neutral-200 dark:hover:bg-neutral-700 transition"
                  >
                    Recent
                  </button>
                </div>

                <div className="relative">
                  <button 
                    onClick={() => setShowProjectsMenu(!showProjectsMenu)}
                    className="p-1 text-neutral-400 hover:text-neutral-600 dark:hover:text-neutral-200 rounded-full transition cursor-pointer hover:bg-neutral-50 dark:hover:bg-neutral-800"
                  >
                    <MoreHorizontal size={15} />
                  </button>
                  {showProjectsMenu && (
                    <>
                      <div className="fixed inset-0 z-10" onClick={() => setShowProjectsMenu(false)} />
                      <div className="absolute right-0 mt-1 w-48 bg-white dark:bg-[#1c1c1e] border border-neutral-200 dark:border-zinc-800 rounded-xl shadow-xl py-1.5 z-20 text-xs text-left">
                        <button
                          type="button"
                          onClick={() => {
                            setProjectsSize('half');
                            setShowProjectsMenu(false);
                          }}
                          className="w-full text-left px-4 py-2 hover:bg-neutral-100 dark:hover:bg-neutral-850 flex items-center justify-between text-neutral-700 dark:text-neutral-200 font-semibold"
                        >
                          <span>Half size</span>
                          {projectsSize === 'half' && <Check size={13} className="text-rose-500 stroke-[3]" />}
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setProjectsSize('full');
                            setShowProjectsMenu(false);
                          }}
                          className="w-full text-left px-4 py-2 hover:bg-neutral-100 dark:hover:bg-neutral-850 flex items-center justify-between text-neutral-700 dark:text-neutral-200 font-semibold"
                        >
                          <span>Full size</span>
                          {projectsSize === 'full' && <Check size={13} className="text-rose-500 stroke-[3]" />}
                        </button>
                        <div className="h-px bg-neutral-200/50 dark:bg-neutral-800 my-1" />
                        <button
                          type="button"
                          onClick={() => {
                            setIsProjectsRemoved(true);
                            setShowProjectsMenu(false);
                            triggerToast("Removed 'Projects' widget. Restored from Customize drawer.");
                          }}
                          className="w-full text-left px-4 py-2 hover:bg-rose-50 dark:hover:bg-rose-950/20 text-rose-600 dark:text-rose-400 font-bold flex items-center gap-2"
                        >
                          <Trash2 size={13} />
                          <span>Remove widget</span>
                        </button>
                      </div>
                    </>
                  )}
                </div>
              </div>

              {/* Grid display layout */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 p-5">
                
                {/* Creator Trigger Card */}
                <div 
                  onClick={() => setIsCreatingProject(true)}
                  className="bg-white/40 dark:bg-zinc-950/20 border-2 border-dashed border-neutral-200 hover:border-rose-450 dark:border-neutral-800 dark:hover:border-rose-600 rounded-xl p-5 flex flex-col items-center justify-center min-h-[110px] text-center cursor-pointer transition duration-150 group"
                >
                  <div className="w-8 h-8 rounded-lg border border-dashed border-neutral-300 dark:border-neutral-700 flex items-center justify-center transition mb-2">
                    <Plus size={16} className="text-neutral-500 stroke-[3]" />
                  </div>
                  <span className="text-[12.5px] font-semibold text-neutral-600 dark:text-neutral-300 group-hover:text-neutral-800 dark:group-hover:text-neutral-100 transition">
                    Create project
                  </span>
                </div>

                {/* Dynamic connected workbooks loops */}
                {projects.length === 0 ? (
                  <div 
                    onClick={() => triggerToast(`Connecting workbook workspace: Apiwe's first project`)}
                    className="bg-white dark:bg-[#1C1C1E] border border-neutral-200/60 dark:border-neutral-800/80 rounded-xl p-5 flex items-center justify-between shadow-[0_1px_2px_rgba(0,0,0,0.015)] hover:shadow-xs transition duration-150 group text-left cursor-pointer"
                  >
                    <div className="flex items-center gap-3.5 min-w-0">
                      <div className="w-9 h-9 rounded-lg flex items-center justify-center text-white shrink-0 shadow-sm bg-[#5e5e5e] dark:bg-neutral-700">
                        <List size={18} className="stroke-[3]" />
                      </div>
                      <div className="text-left font-semibold min-w-0">
                        <p className="text-[13px] font-bold text-neutral-800 dark:text-neutral-100 truncate max-w-[170px] leading-tight">
                          Apiwe's first project
                        </p>
                        <p className="text-[11px] text-neutral-400 mt-0.5 leading-none font-medium">
                          0 tasks due soon
                        </p>
                      </div>
                    </div>
                    <button className="p-1.5 text-neutral-300 hover:text-neutral-500 rounded-full transition opacity-0 group-hover:opacity-100 cursor-pointer h-7 w-7 flex items-center justify-center">
                      <MoreHorizontal size={14} />
                    </button>
                  </div>
                ) : (
                  projects.slice(0, 3).map((p, index) => {
                    const activeCount = tasks.filter(t => t.projectId === p.id && t.status !== 'done').length;
                    return (
                      <div 
                        key={p.id}
                        onClick={() => triggerToast(`Connecting workbook workspace: ${p.name}`)}
                        className="bg-white dark:bg-[#1C1C1E] border border-neutral-200/60 dark:border-neutral-800/80 rounded-xl p-5 flex items-center justify-between shadow-[0_1px_2px_rgba(0,0,0,0.015)] hover:shadow-xs transition duration-150 group text-left cursor-pointer"
                      >
                        <div className="flex items-center gap-3.5 min-w-0">
                          {/* Gantt / list structured layout emblem indicator */}
                          <div className="w-9 h-9 rounded-lg flex items-center justify-center text-white shrink-0 shadow-sm bg-[#5e5e5e] dark:bg-neutral-700">
                            {p.name.toLowerCase().includes('timeline') ? (
                              <div className="flex flex-col gap-[3px]">
                                <div className="w-4 h-[2px] bg-white rounded-full opacity-60 ml-0.5" />
                                <div className="w-4 h-[2px] bg-white rounded-full ml-1" />
                                <div className="w-4 h-[2px] bg-white rounded-full opacity-40" />
                              </div>
                            ) : (
                              <List size={18} className="stroke-[3]" />
                            )}
                          </div>

                          <div className="text-left font-semibold min-w-0">
                            <p className="text-[13px] font-bold text-neutral-800 dark:text-neutral-100 truncate max-w-[170px] leading-tight">
                              {p.name}
                            </p>
                            <p className="text-[11px] text-neutral-400 mt-0.5 leading-none font-medium">
                              {activeCount} tasks due soon
                            </p>
                          </div>
                        </div>

                        <button className="p-1.5 text-neutral-300 hover:text-neutral-500 rounded-full transition opacity-0 group-hover:opacity-100 cursor-pointer h-7 w-7 flex items-center justify-center">
                          <MoreHorizontal size={14} />
                        </button>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          )}

          {/* ======================================================== */}
          {/* LEARN ASANA SECTION */}
          {/* ======================================================== */}
          {!isLearnRemoved && (
            <div className={cn(
              "bg-white dark:bg-[#1C1C1E] rounded-xl border border-neutral-200/60 dark:border-neutral-800/80 shadow-[0_1px_2px_rgba(0,0,0,0.02)] flex flex-col overflow-hidden text-left transition-all duration-300 relative",
              learnSize === 'full' ? "col-span-1 lg:col-span-6" : "col-span-1 lg:col-span-3 h-full"
            )}>
              <div className="flex items-center justify-between border-b border-zinc-100 dark:border-neutral-850/60 p-4 px-5">
                <h3 className="text-[14.5px] font-bold text-neutral-800 dark:text-neutral-250 tracking-tight flex items-center gap-1.5">
                  <Lightbulb size={15} className="text-amber-500" />
                  <span>Learn Zenith</span>
                </h3>

                <div className="relative">
                  <button 
                    onClick={() => setShowLearnMenu(!showLearnMenu)}
                    className="p-1 text-neutral-400 hover:text-neutral-600 dark:hover:text-neutral-200 rounded-full hover:bg-neutral-50 dark:hover:bg-neutral-800 transition cursor-pointer"
                  >
                    <MoreHorizontal size={15} />
                  </button>
                  {showLearnMenu && (
                    <>
                      <div className="fixed inset-0 z-10" onClick={() => setShowLearnMenu(false)} />
                      <div className="absolute right-0 mt-1 w-48 bg-white dark:bg-[#1C1C1E] border border-neutral-200 dark:border-neutral-800 rounded-xl shadow-xl py-1.5 z-20 text-xs">
                        <button
                          type="button"
                          onClick={() => {
                            setLearnSize('half');
                            setShowLearnMenu(false);
                          }}
                          className="w-full text-left px-4 py-2 hover:bg-neutral-100 dark:hover:bg-neutral-850 flex items-center justify-between text-neutral-700 dark:text-neutral-200 font-semibold"
                        >
                          <span>Half size</span>
                          {learnSize === 'half' && <Check size={13} className="text-rose-500 stroke-[3]" />}
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setLearnSize('full');
                            setShowLearnMenu(false);
                          }}
                          className="w-full text-left px-4 py-2 hover:bg-neutral-100 dark:hover:bg-neutral-850 flex items-center justify-between text-neutral-700 dark:text-neutral-200 font-semibold"
                        >
                          <span>Full size</span>
                          {learnSize === 'full' && <Check size={13} className="text-rose-500 stroke-[3]" />}
                        </button>
                        <div className="h-px bg-neutral-200/50 dark:bg-neutral-800 my-1" />
                        <button
                          type="button"
                          onClick={() => {
                            setIsLearnRemoved(true);
                            setShowLearnMenu(false);
                            triggerToast("Removed 'Learn Zenith' widget. Restored from Customize drawer.");
                          }}
                          className="w-full text-left px-4 py-2 hover:bg-rose-50 dark:hover:bg-rose-950/20 text-rose-600 dark:text-rose-400 font-bold flex items-center gap-2"
                        >
                          <Trash2 size={13} />
                          <span>Remove widget</span>
                        </button>
                      </div>
                    </>
                  )}
                </div>
              </div>

              {/* Slider Carousel with Overlapping Buttons */}
              <div className="relative group/carousel p-5 flex-1 flex flex-col justify-center">
                {/* Left overlap action button */}
                <button
                  type="button"
                  onClick={() => scrollLearn('left')}
                  className="absolute left-[-16px] top-1/2 -translate-y-1/2 z-10 w-9 h-9 bg-white dark:bg-[#1c1c1e] text-neutral-500 dark:text-neutral-300 rounded-full shadow-[0_4px_12px_rgba(0,0,0,0.12)] border border-neutral-200/70 dark:border-neutral-800 flex items-center justify-center hover:scale-105 active:scale-95 transition cursor-pointer select-none"
                >
                  <ChevronLeft size={16} strokeWidth={2.5} />
                </button>

                {/* Scroller layout */}
                <div 
                  ref={learnCarouselRef}
                  className="flex gap-4 overflow-x-auto scroll-smooth no-scrollbar pb-1.5 snap-x snap-mandatory"
                  style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}
                >
                  {learnCards.map((card) => (
                    <div
                      key={card.id}
                      className="bg-[#FFF5F6] dark:bg-[#1a1112] border border-[#FFE1E3] dark:border-rose-955/20 rounded-xl p-5 flex flex-col justify-between min-h-[200px] w-[270px] shrink-0 shadow-[0_1px_2px_rgba(0,0,0,0.01)] transition hover:scale-[1.01] duration-150 text-left cursor-default group/card snap-start"
                    >
                      <div className="space-y-2">
                        <span className="inline-flex items-center gap-1.5 px-2 py-0.5 bg-[#FFE1E3] dark:bg-[#3d1a1e] text-[#f43f5e] rounded-full text-[10px] font-black uppercase tracking-tight">
                          <Clock size={11} strokeWidth={3} />
                          {card.time}
                        </span>
                        <h3 className="text-[12.5px] font-extrabold text-[#5c1c24] dark:text-rose-250 tracking-tight leading-snug">
                          {card.title}
                        </h3>
                        <p className="text-[11.5px] text-[#803c45] dark:text-rose-400 leading-relaxed font-semibold">
                          {card.desc}
                        </p>
                      </div>

                      <div className="flex justify-end select-none pointer-events-none opacity-95 group-hover/card:scale-105 transition-transform duration-300 pt-2">
                        {card.icon}
                      </div>
                    </div>
                  ))}
                </div>

                {/* Right overlap action button */}
                <button
                  type="button"
                  onClick={() => scrollLearn('right')}
                  className="absolute right-[-16px] top-1/2 -translate-y-1/2 z-10 w-9 h-9 bg-white dark:bg-[#1c1c1e] text-neutral-500 dark:text-neutral-300 rounded-full shadow-[0_4px_12px_rgba(0,0,0,0.12)] border border-neutral-200/70 dark:border-neutral-800 flex items-center justify-center hover:scale-105 active:scale-95 transition cursor-pointer select-none"
                >
                  <ChevronRight size={16} strokeWidth={2.5} />
                </button>
              </div>
            </div>
          )}

          {/* ======================================================== */}
          {/* DRAG AND DROP DUMMY METRICS WIDGET CUSTOMIZER (Balances layout row) */}
          {/* ======================================================== */}
          <div className={cn(
            "space-y-4 text-left flex flex-col justify-between transition-all duration-300 self-stretch",
            isProjectsRemoved ? "col-span-1 lg:col-span-6" : (projectsSize === 'full' ? "col-span-1 lg:col-span-2" : "col-span-1 lg:col-span-3")
          )}>
            <h3 className="text-[14.5px] font-bold text-neutral-850 dark:text-neutral-200 tracking-tight invisible select-none h-[18px]">
              Customize Space
            </h3>

            {/* Customize Home Dotted Drag block */}
            <div className="relative rounded-xl bg-[#ececed] dark:bg-neutral-800/50 p-5 flex flex-col items-center justify-center text-center flex-1 min-h-[300px] h-full shadow-[inset_0px_1px_3px_rgba(0,0,0,0.02)] border border-transparent">
              {/* Close Button Top Right */}
              <button 
                type="button" 
                className="absolute top-4 right-4 text-neutral-500 hover:text-neutral-800 dark:hover:text-neutral-200 cursor-pointer p-1"
                aria-label="Close"
              >
                <X size={16} className="stroke-[2]" />
              </button>

              <span className="text-neutral-700 dark:text-neutral-300 font-medium text-[15px] mb-4 tracking-tight">
                Drag and drop new widgets
              </span>
              
              <button 
                type="button"
                onClick={() => setIsCustomizing(true)}
                className="flex items-center gap-1.5 px-3 py-1.5 bg-white dark:bg-[#1c1c1e] border border-neutral-200/80 dark:border-zinc-800 rounded-lg text-[13px] font-semibold text-neutral-600 dark:text-neutral-300 hover:bg-[#FAF9FA] shadow-sm cursor-pointer transition duration-150 font-sans"
              >
                {/* 4 coloured squares icon simulation */}
                <div className="grid grid-cols-2 gap-[2px] opacity-80 shrink-0">
                  <div className="w-[5px] h-[5px] bg-red-400 rounded-sm" />
                  <div className="w-[5px] h-[5px] bg-orange-400 rounded-sm" />
                  <div className="w-[5px] h-[5px] bg-sky-400 rounded-sm" />
                  <div className="w-[5px] h-[5px] bg-purple-400 rounded-sm" />
                </div>
                <span>Customize</span>
              </button>
            </div>
          </div>

          {/* ======================================================== */}
          {/* ADDITIONAL INTEGRATED WIDGETS (Renders if user toggles them in the panel) */}
          {/* ======================================================== */}

          {/* 1. People Section */}
          {!isPeopleRemoved && (
            <div className={cn(
              "bg-white dark:bg-[#1C1C1E] rounded-xl border border-neutral-200/60 dark:border-neutral-800/80 shadow-[0_1px_2px_rgba(0,0,0,0.02)] flex flex-col overflow-hidden text-left transition-all duration-300",
              peopleSize === 'full' ? "col-span-1 lg:col-span-6" : "col-span-1 lg:col-span-3 h-full"
            )}>
              <div className="p-4 px-5 border-b border-zinc-100 dark:border-neutral-850/60 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <h3 className="text-[14.5px] font-bold text-neutral-850 dark:text-neutral-200 tracking-tight">People</h3>
                  <button className="flex items-center gap-1.5 text-neutral-500 hover:text-neutral-800 dark:hover:text-neutral-300 text-[11.5px] font-semibold transition cursor-pointer">
                    <span>Frequent collaborators</span>
                    <ChevronDown size={13} />
                  </button>
                </div>
                <div className="relative">
                  <button onClick={() => setShowPeopleMenu(!showPeopleMenu)} className="p-1 hover:bg-neutral-100 dark:hover:bg-neutral-800 rounded-full transition cursor-pointer">
                    <MoreHorizontal size={14} className="text-neutral-400" />
                  </button>
                  {showPeopleMenu && (
                    <div className="absolute right-0 top-full mt-1 w-36 bg-white dark:bg-[#1c1c1e] rounded-xl shadow-xl border border-neutral-200/80 dark:border-zinc-800 py-1.5 z-10 font-bold overflow-hidden">
                      <button onClick={() => { setPeopleSize('half'); setShowPeopleMenu(false); }} className="w-full text-left px-3 py-1.5 text-xs text-neutral-600 dark:text-neutral-300 hover:bg-neutral-50 dark:hover:bg-zinc-800 flex items-center justify-between cursor-pointer">
                        <span>Half size</span>
                        {peopleSize === 'half' && <Check size={13} className="text-rose-500 stroke-[3]" />}
                      </button>
                      <button onClick={() => { setPeopleSize('full'); setShowPeopleMenu(false); }} className="w-full text-left px-3 py-1.5 text-xs text-neutral-600 dark:text-neutral-300 hover:bg-neutral-50 dark:hover:bg-zinc-800 flex items-center justify-between cursor-pointer">
                        <span>Full size</span>
                        {peopleSize === 'full' && <Check size={13} className="text-rose-500 stroke-[3]" />}
                      </button>
                      <hr className="my-1 border-neutral-100 dark:border-zinc-800" />
                      <button onClick={() => { setIsPeopleRemoved(true); setShowPeopleMenu(false); triggerToast("Removed 'People' widget. Restored from Customize drawer."); }} className="w-full text-left px-3 py-1.5 text-xs text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-500/10 cursor-pointer">
                        Remove widget
                      </button>
                    </div>
                  )}
                </div>
              </div>

              {/* People Tabs */}
              <div className="px-5 pt-2 flex items-center gap-6 border-b border-neutral-100 dark:border-neutral-850/60">
                {[
                  { id: 'week', label: 'This week' },
                  { id: 'month', label: 'This month' }
                ].map(tab => (
                  <button
                    key={tab.id}
                    onClick={() => setPeopleTab(tab.id as any)}
                    className={cn(
                      "pb-2 text-[12.5px] font-semibold tracking-tight border-b-2 transition-all cursor-pointer",
                      peopleTab === tab.id 
                        ? "border-rose-500 text-neutral-850 dark:text-neutral-100 font-bold" 
                        : "border-transparent text-neutral-450 hover:text-neutral-650"
                    )}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
              
              <div className="p-5 flex-1 flex flex-col justify-start">
                {/* Person Item */}
                <div className="flex items-center justify-between gap-4 py-2 group cursor-pointer border-b border-neutral-50 dark:border-neutral-900 last:border-0">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-8 h-8 rounded-full bg-sky-500 flex items-center justify-center text-white text-[11px] font-bold shrink-0 border border-white dark:border-neutral-800">
                      99
                    </div>
                    <span className="text-[13.5px] font-medium text-neutral-700 dark:text-neutral-300 truncate">
                      99kevinsa@gmail.com
                    </span>
                  </div>
                  
                  <div className="flex items-center gap-1.5 shrink-0">
                    <div className="bg-rose-50 dark:bg-rose-950/20 px-2 py-0.5 rounded text-[11px] font-medium text-rose-600 dark:text-rose-400">
                      0 overdue
                    </div>
                    <div className="bg-emerald-50 dark:bg-emerald-950/20 px-2 py-0.5 rounded text-[11px] font-medium text-emerald-600 dark:text-emerald-400">
                       0 completed
                    </div>
                    <div className="bg-neutral-100 dark:bg-neutral-800 px-2 py-0.5 rounded text-[11px] font-medium text-neutral-500 dark:text-neutral-400">
                       0 upcoming
                    </div>
                  </div>
                </div>

                {/* Invite teaser */}
                <button 
                  onClick={() => triggerToast("Invitation sent!")}
                  className="mt-4 flex items-center gap-2 text-neutral-500 hover:text-neutral-800 dark:hover:text-neutral-200 transition cursor-pointer"
                >
                  <Plus size={14} className="text-neutral-400" />
                  <span className="text-[12.5px] font-medium">Invite teammate</span>
                </button>
              </div>
            </div>
          )}

          {/* 2. Tasks I've Assigned Section */}
          {!isTasksAssignedRemoved && (
            <div className={`col-span-1 bg-white dark:bg-[#1C1C1E] rounded-xl border border-neutral-200/60 dark:border-neutral-800/80 shadow-[0_1px_2px_rgba(0,0,0,0.02)] p-5 flex flex-col justify-between gap-3 text-left transition-all duration-150 relative ${
              tasksAssignedSize === 'full' ? "lg:col-span-6" : "lg:col-span-3 h-full"
            }`}>
              <div className="flex items-center justify-between border-b border-zinc-100 dark:border-neutral-850/60 pb-2.5">
                <h3 className="text-[13.5px] font-bold text-neutral-800 dark:text-neutral-200 tracking-tight flex items-center gap-1.5">
                  <UserCheck size={14} className="text-blue-500" />
                  <span>Tasks I've assigned</span>
                </h3>
                <div className="flex items-center gap-2">
                  <div className="relative">
                    <button onClick={() => setShowTasksAssignedMenu(!showTasksAssignedMenu)} className="p-1 hover:bg-neutral-100 dark:hover:bg-neutral-800 rounded transition cursor-pointer">
                      <MoreHorizontal size={14} className="text-neutral-400" />
                    </button>
                    {showTasksAssignedMenu && (
                      <div className="absolute right-0 top-full mt-1 w-36 bg-white dark:bg-[#1c1c1e] rounded-xl shadow-xl border border-neutral-200/80 dark:border-zinc-800 py-1.5 z-10 font-bold overflow-hidden">
                        <button onClick={() => { setTasksAssignedSize('half'); setShowTasksAssignedMenu(false); }} className="w-full text-left px-3 py-1.5 text-xs text-neutral-600 dark:text-neutral-300 hover:bg-neutral-50 dark:hover:bg-zinc-800 flex items-center justify-between cursor-pointer">
                          <span>Half size</span>
                          {tasksAssignedSize === 'half' && <Check size={13} className="text-rose-500 stroke-[3]" />}
                        </button>
                        <button onClick={() => { setTasksAssignedSize('full'); setShowTasksAssignedMenu(false); }} className="w-full text-left px-3 py-1.5 text-xs text-neutral-600 dark:text-neutral-300 hover:bg-neutral-50 dark:hover:bg-zinc-800 flex items-center justify-between cursor-pointer">
                          <span>Full size</span>
                          {tasksAssignedSize === 'full' && <Check size={13} className="text-rose-500 stroke-[3]" />}
                        </button>
                        <hr className="my-1 border-neutral-100 dark:border-zinc-800" />
                        <button onClick={() => { setIsTasksAssignedRemoved(true); setShowTasksAssignedMenu(false); triggerToast("Removed 'Tasks I've assigned' widget. Restored from Customize drawer."); }} className="w-full text-left px-3 py-1.5 text-xs text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-500/10 cursor-pointer">
                          Remove widget
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              </div>

              <div className="divide-y divide-zinc-100 dark:divide-neutral-850/65 font-semibold space-y-1 my-1">
                <div className="py-2 flex items-center justify-between text-xs gap-3">
                  <div className="min-w-0 flex-1">
                    <p className="text-xs text-neutral-750 dark:text-neutral-200 truncate font-semibold leading-tight">Validate design specs & curves</p>
                    <p className="text-[10px] text-yellow-600 dark:text-yellow-450 mt-0.5 leading-none">Due tomorrow</p>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <div className="w-5 h-5 rounded-full bg-sky-500 text-white flex items-center justify-center text-[9px] font-black uppercase">ON</div>
                    <span className="text-[9px] bg-amber-500 text-white px-1.5 py-0.5 rounded font-black uppercase tracking-wider scale-90">Doing</span>
                  </div>
                </div>

                <div className="py-2 pt-2.5 flex items-center justify-between text-xs gap-3">
                  <div className="min-w-0 flex-1">
                    <p className="text-xs text-neutral-750 dark:text-neutral-200 truncate font-semibold leading-tight">Integrate advanced trial toggle stats</p>
                    <p className="text-[10px] text-zinc-400 mt-0.5 leading-none">Completed yesterday</p>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <div className="w-5 h-5 rounded-full bg-rose-450 text-white flex items-center justify-center text-[9px] font-black uppercase">ST</div>
                    <span className="text-[9px] bg-emerald-500 text-white px-1.5 py-0.5 rounded font-black uppercase tracking-wider scale-90">Done</span>
                  </div>
                </div>
              </div>

              <button 
                onClick={() => triggerToast("Workspace assignments synchronized.")}
                className="w-full text-center py-1 bg-transparent hover:bg-neutral-50 dark:hover:bg-neutral-800 text-[10.5px] font-bold text-neutral-450 hover:text-neutral-700 dark:hover:text-neutral-300 transition cursor-pointer"
              >
                View all assignment sheets
              </button>
            </div>
          )}

          {/* 3. Goals Section */}
          {!isGoalsRemoved && (
            <div className={`col-span-1 bg-white dark:bg-[#1C1C1E] rounded-xl border border-neutral-200/60 dark:border-neutral-800/80 shadow-[0_1px_2px_rgba(0,0,0,0.02)] p-5 flex flex-col justify-between gap-4 text-left transition-all duration-150 relative ${
              goalsSize === 'full' ? "lg:col-span-6" : "lg:col-span-3 h-full"
            }`}>
              <div className="flex items-center justify-between border-b border-zinc-100 dark:border-neutral-850/60 pb-2.5">
                <h3 className="text-[13.5px] font-bold text-neutral-800 dark:text-neutral-200 tracking-tight flex items-center gap-1.5">
                  <Target size={14} className="text-amber-500" />
                  <span>Goals</span>
                </h3>
                <div className="flex items-center gap-2">
                  <div className="relative">
                    <button onClick={() => setShowGoalsMenu(!showGoalsMenu)} className="p-1 hover:bg-neutral-100 dark:hover:bg-neutral-800 rounded transition cursor-pointer">
                      <MoreHorizontal size={14} className="text-neutral-400" />
                    </button>
                    {showGoalsMenu && (
                      <div className="absolute right-0 top-full mt-1 w-36 bg-white dark:bg-[#1c1c1e] rounded-xl shadow-xl border border-neutral-200/80 dark:border-zinc-800 py-1.5 z-10 font-bold overflow-hidden">
                        <button onClick={() => { setGoalsSize('half'); setShowGoalsMenu(false); }} className="w-full text-left px-3 py-1.5 text-xs text-neutral-600 dark:text-neutral-300 hover:bg-neutral-50 dark:hover:bg-zinc-800 flex items-center justify-between cursor-pointer">
                          <span>Half size</span>
                          {goalsSize === 'half' && <Check size={13} className="text-rose-500 stroke-[3]" />}
                        </button>
                        <button onClick={() => { setGoalsSize('full'); setShowGoalsMenu(false); }} className="w-full text-left px-3 py-1.5 text-xs text-neutral-600 dark:text-neutral-300 hover:bg-neutral-50 dark:hover:bg-zinc-800 flex items-center justify-between cursor-pointer">
                          <span>Full size</span>
                          {goalsSize === 'full' && <Check size={13} className="text-rose-500 stroke-[3]" />}
                        </button>
                        <hr className="my-1 border-neutral-100 dark:border-zinc-800" />
                        <button onClick={() => { setIsGoalsRemoved(true); setShowGoalsMenu(false); triggerToast("Removed 'Goals' widget."); }} className="w-full text-left px-3 py-1.5 text-xs text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-500/10 cursor-pointer">
                          Remove widget
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              </div>

              <div className="space-y-4 my-1">
                <div>
                  <div className="flex justify-between text-[11px] font-bold text-neutral-600 dark:text-neutral-355 mb-1 leading-snug">
                    <span>Q2 Launch Readiness</span>
                    <span className="text-rose-500">78%</span>
                  </div>
                  <div className="w-full bg-neutral-100 dark:bg-neutral-800 h-2 rounded-full overflow-hidden">
                    <div className="bg-rose-500 h-full rounded-full transition-all duration-500" style={{ width: '78%' }} />
                  </div>
                </div>

                <div>
                  <div className="flex justify-between text-[11px] font-bold text-neutral-600 dark:text-neutral-355 mb-1 leading-snug">
                    <span>Drizzle SQLite Integration</span>
                    <span className="text-emerald-500">100%</span>
                  </div>
                  <div className="w-full bg-neutral-100 dark:bg-neutral-800 h-2 rounded-full overflow-hidden">
                    <div className="bg-emerald-500 h-full rounded-full transition-all duration-500" style={{ width: '100%' }} />
                  </div>
                </div>
              </div>

              <button 
                onClick={() => {
                  triggerToast("Updating priority strategic objectives tracker.");
                }}
                className="w-full py-1.5 bg-neutral-50 hover:bg-neutral-100 dark:bg-[#252528] text-[11px] font-extrabold text-neutral-650 hover:text-neutral-800 dark:hover:text-white rounded-lg transition text-center cursor-pointer"
              >
                + Plan new workspace goal
              </button>
            </div>
          )}

          {/* 4. Portfolios Section */}
          {!isPortfoliosRemoved && (
            <div className={`col-span-1 bg-white dark:bg-[#1C1C1E] rounded-xl border border-neutral-200/60 dark:border-neutral-800/80 shadow-[0_1px_2px_rgba(0,0,0,0.02)] p-5 flex flex-col justify-between gap-3 text-left transition-all duration-150 relative ${
              portfoliosSize === 'full' ? "lg:col-span-6" : "lg:col-span-3 h-full"
            }`}>
              <div className="flex items-center justify-between border-b border-zinc-100 dark:border-neutral-850/60 pb-2.5">
                <h3 className="text-[13.5px] font-bold text-neutral-800 dark:text-neutral-200 tracking-tight flex items-center gap-1.5">
                  <Grid size={14} className="text-indigo-500" />
                  <span>Portfolios</span>
                </h3>
                <div className="flex items-center gap-2">
                  <span className="text-[10px] bg-neutral-100 dark:bg-neutral-800 px-2 py-0.5 rounded font-black text-neutral-450 dark:text-neutral-350">Folders</span>
                  <div className="relative">
                    <button onClick={() => setShowPortfoliosMenu(!showPortfoliosMenu)} className="p-1 hover:bg-neutral-100 dark:hover:bg-neutral-800 rounded transition cursor-pointer">
                      <MoreHorizontal size={14} className="text-neutral-400" />
                    </button>
                    {showPortfoliosMenu && (
                      <div className="absolute right-0 top-full mt-1 w-36 bg-white dark:bg-[#1c1c1e] rounded-xl shadow-xl border border-neutral-200/80 dark:border-zinc-800 py-1.5 z-10 font-bold overflow-hidden">
                        <button onClick={() => { setPortfoliosSize('half'); setShowPortfoliosMenu(false); }} className="w-full text-left px-3 py-1.5 text-xs text-neutral-600 dark:text-neutral-300 hover:bg-neutral-50 dark:hover:bg-zinc-800 flex items-center justify-between cursor-pointer">
                          <span>Half size</span>
                          {portfoliosSize === 'half' && <Check size={13} className="text-rose-500 stroke-[3]" />}
                        </button>
                        <button onClick={() => { setPortfoliosSize('full'); setShowPortfoliosMenu(false); }} className="w-full text-left px-3 py-1.5 text-xs text-neutral-600 dark:text-neutral-300 hover:bg-neutral-50 dark:hover:bg-zinc-800 flex items-center justify-between cursor-pointer">
                          <span>Full size</span>
                          {portfoliosSize === 'full' && <Check size={13} className="text-rose-500 stroke-[3]" />}
                        </button>
                        <hr className="my-1 border-neutral-100 dark:border-zinc-800" />
                        <button onClick={() => { setIsPortfoliosRemoved(true); setShowPortfoliosMenu(false); triggerToast("Removed 'Portfolios' widget."); }} className="w-full text-left px-3 py-1.5 text-xs text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-500/10 cursor-pointer">
                          Remove widget
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              </div>

              <div className="space-y-2.5 font-semibold my-1">
                <div className="p-2 border border-neutral-150 dark:border-neutral-850 rounded-lg flex items-center justify-between text-xs bg-[#FAF9FA]/40 dark:bg-[#151517]/30">
                  <div className="flex items-center gap-2">
                    <div className="w-2.5 h-2.5 rounded-full bg-emerald-500 shrink-0" />
                    <span className="text-neutral-700 dark:text-neutral-200 font-bold truncate max-w-[150px]">Marketing launch prep</span>
                  </div>
                  <span className="text-[10px] text-neutral-400 shrink-0">4 tasks ok</span>
                </div>

                <div className="p-2 border border-neutral-150 dark:border-neutral-850 rounded-lg flex items-center justify-between text-xs bg-[#FAF9FA]/40 dark:bg-[#151517]/30">
                  <div className="flex items-center gap-2">
                    <div className="w-2.5 h-2.5 rounded-full bg-yellow-500 shrink-0" />
                    <span className="text-neutral-700 dark:text-neutral-200 font-bold truncate max-w-[150px]">Engineering sprints</span>
                  </div>
                  <span className="text-[10px] text-neutral-400 shrink-0">2 at risk</span>
                </div>
              </div>

              <button 
                onClick={() => triggerToast("Opening portfolio configurations...")}
                className="w-full text-center py-1 bg-transparent hover:bg-neutral-50 dark:hover:bg-neutral-800 text-[10.5px] font-bold text-neutral-450 hover:text-neutral-700 dark:hover:text-neutral-300 transition cursor-pointer"
              >
                Go to Portfolios
              </button>
            </div>
          )}

          {/* 5. Status Updates Section */}
          {!isStatusUpdatesRemoved && (
            <div className={`col-span-1 bg-white dark:bg-[#1C1C1E] rounded-xl border border-neutral-200/60 dark:border-neutral-800/80 shadow-[0_1px_2px_rgba(0,0,0,0.02)] p-5 flex flex-col justify-between gap-4.5 text-left transition-all duration-150 relative ${
              statusUpdatesSize === 'full' ? "lg:col-span-6" : "lg:col-span-3 h-full"
            }`}>
              <div className="flex items-center justify-between border-b border-zinc-100 dark:border-neutral-850/60 pb-2.5">
                <h3 className="text-[13.5px] font-bold text-neutral-800 dark:text-neutral-200 tracking-tight flex items-center gap-1.5">
                  <Megaphone size={14} className="text-emerald-500" />
                  <span>Status updates</span>
                </h3>
                <div className="flex items-center gap-2">
                  <span className="text-[10px] bg-emerald-50 dark:bg-emerald-950/25 text-emerald-500 px-2 py-0.5 rounded font-black">On Track</span>
                  <div className="relative">
                    <button onClick={() => setShowStatusUpdatesMenu(!showStatusUpdatesMenu)} className="p-1 hover:bg-neutral-100 dark:hover:bg-neutral-800 rounded transition cursor-pointer">
                      <MoreHorizontal size={14} className="text-neutral-400" />
                    </button>
                    {showStatusUpdatesMenu && (
                      <div className="absolute right-0 top-full mt-1 w-36 bg-white dark:bg-[#1c1c1e] rounded-xl shadow-xl border border-neutral-200/80 dark:border-zinc-800 py-1.5 z-10 font-bold overflow-hidden">
                        <button onClick={() => { setStatusUpdatesSize('half'); setShowStatusUpdatesMenu(false); }} className="w-full text-left px-3 py-1.5 text-xs text-neutral-600 dark:text-neutral-300 hover:bg-neutral-50 dark:hover:bg-zinc-800 flex items-center justify-between cursor-pointer">
                          <span>Half size</span>
                          {statusUpdatesSize === 'half' && <Check size={13} className="text-rose-500 stroke-[3]" />}
                        </button>
                        <button onClick={() => { setStatusUpdatesSize('full'); setShowStatusUpdatesMenu(false); }} className="w-full text-left px-3 py-1.5 text-xs text-neutral-600 dark:text-neutral-300 hover:bg-neutral-50 dark:hover:bg-zinc-800 flex items-center justify-between cursor-pointer">
                          <span>Full size</span>
                          {statusUpdatesSize === 'full' && <Check size={13} className="text-rose-500 stroke-[3]" />}
                        </button>
                        <hr className="my-1 border-neutral-100 dark:border-zinc-800" />
                        <button onClick={() => { setIsStatusUpdatesRemoved(true); setShowStatusUpdatesMenu(false); triggerToast("Removed 'Status updates' widget."); }} className="w-full text-left px-3 py-1.5 text-xs text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-500/10 cursor-pointer">
                          Remove widget
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              </div>

              <div className="space-y-3 font-semibold p-1">
                <div className="flex items-center gap-2">
                  <span className="w-2.5 h-2.5 bg-emerald-500 rounded-full inline-block shrink-0" />
                  <span className="text-xs font-black text-neutral-800 dark:text-neutral-200 leading-none">On track</span>
                  <span className="text-[10.5px] text-neutral-400">Zenith Enterprise workspace</span>
                </div>
                <p className="text-[11.5px] text-neutral-550 dark:text-neutral-400 leading-relaxed italic">
                  "Our Advanced Free Trial timelines are locked. Interactive mock-up customization widgets are successfully applied."
                </p>
                <div className="flex items-center gap-2">
                  <div className="w-5 h-5 rounded-full bg-purple-500 text-white flex items-center justify-center text-[9px] font-black uppercase">AP</div>
                  <span className="text-[9.5px] text-neutral-400 font-semibold">{greetingName} • Today at 10:45 AM</span>
                </div>
              </div>
            </div>
          )}

          {/* 6. Private Notepad Section */}
          {!isNotepadRemoved && (
            <div className={`col-span-1 bg-white dark:bg-[#1C1C1E] rounded-xl border border-neutral-200/60 dark:border-neutral-800/80 shadow-[0_1px_2px_rgba(0,0,0,0.02)] p-5 flex flex-col gap-3 text-left transition-all duration-150 relative ${
              notepadSize === 'full' ? "lg:col-span-6" : "lg:col-span-3 h-full"
            }`}>
              <div className="flex items-center justify-between border-b border-zinc-100 dark:border-neutral-850/60 pb-2.5">
                <h3 className="text-[13.5px] font-bold text-neutral-800 dark:text-neutral-200 tracking-tight flex items-center gap-1.5">
                  <Lock size={14} className="text-zinc-400" />
                  <span>Private notepad</span>
                </h3>
                <div className="flex items-center gap-2">
                  <span className="text-[10px] bg-neutral-100 dark:bg-neutral-800 px-2 py-0.5 rounded font-black text-neutral-450 dark:text-neutral-350 select-none">Private</span>
                  <div className="relative">
                    <button onClick={() => setShowNotepadMenu(!showNotepadMenu)} className="p-1 hover:bg-neutral-100 dark:hover:bg-neutral-800 rounded transition cursor-pointer">
                      <MoreHorizontal size={14} className="text-neutral-400" />
                    </button>
                    {showNotepadMenu && (
                      <div className="absolute right-0 top-full mt-1 w-36 bg-white dark:bg-[#1c1c1e] rounded-xl shadow-xl border border-neutral-200/80 dark:border-zinc-800 py-1.5 z-10 font-bold overflow-hidden">
                        <button onClick={() => { setNotepadSize('half'); setShowNotepadMenu(false); }} className="w-full text-left px-3 py-1.5 text-xs text-neutral-600 dark:text-neutral-300 hover:bg-neutral-50 dark:hover:bg-zinc-800 flex items-center justify-between cursor-pointer">
                          <span>Half size</span>
                          {notepadSize === 'half' && <Check size={13} className="text-rose-500 stroke-[3]" />}
                        </button>
                        <button onClick={() => { setNotepadSize('full'); setShowNotepadMenu(false); }} className="w-full text-left px-3 py-1.5 text-xs text-neutral-600 dark:text-neutral-300 hover:bg-neutral-50 dark:hover:bg-zinc-800 flex items-center justify-between cursor-pointer">
                          <span>Full size</span>
                          {notepadSize === 'full' && <Check size={13} className="text-rose-500 stroke-[3]" />}
                        </button>
                        <hr className="my-1 border-neutral-100 dark:border-zinc-800" />
                        <button onClick={() => { setIsNotepadRemoved(true); setShowNotepadMenu(false); triggerToast("Removed 'Private notepad' widget."); }} className="w-full text-left px-3 py-1.5 text-xs text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-500/10 cursor-pointer">
                          Remove widget
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              </div>

              <div className={`relative flex flex-col flex-1 border rounded-lg transition-colors duration-200 ${isNotepadFocused ? 'border-neutral-300 dark:border-neutral-700 bg-white dark:bg-[#1C1C1E]' : 'border-transparent bg-transparent'}  min-h-[140px]`}>
                <textarea
                  value={notepadText}
                  onChange={(e) => setNotepadText(e.target.value)}
                  onFocus={() => setIsNotepadFocused(true)}
                  onBlur={() => setIsNotepadFocused(false)}
                  placeholder={isNotepadFocused && !notepadText ? "Type / for menu" : "Jot down a quick note or add a link to an important resource."}
                  className="flex-1 w-full text-[13px] text-neutral-800 dark:text-neutral-200 bg-transparent border-none outline-none resize-none p-3 leading-relaxed placeholder:text-neutral-500 placeholder:font-normal custom-scrollbar"
                  spellCheck={false}
                />
                
                {/* Note Formatting Toolbar */}
                <div className={`flex items-center gap-1 p-1.5 border-t transition-opacity duration-200 ${isNotepadFocused ? 'border-neutral-200 dark:border-neutral-800 opacity-100' : 'border-transparent opacity-50'}`}>
                  <button className="p-1 hover:bg-neutral-100 dark:hover:bg-neutral-800 rounded text-neutral-500 transition-colors cursor-pointer mr-2">
                    <Plus size={16} />
                  </button>
                  <div className="w-px h-4 bg-neutral-200 dark:bg-neutral-800 mx-1"></div>
                  <button className="p-1 hover:bg-neutral-100 dark:hover:bg-neutral-800 rounded text-neutral-400 hover:text-neutral-600 dark:hover:text-neutral-300 transition-colors cursor-pointer"><Undo2 size={14} /></button>
                  <button className="p-1 hover:bg-neutral-100 dark:hover:bg-neutral-800 rounded text-neutral-400 hover:text-neutral-600 dark:hover:text-neutral-300 transition-colors cursor-pointer"><Redo2 size={14} /></button>
                  <div className="w-px h-4 bg-neutral-200 dark:bg-neutral-800 mx-1"></div>
                  <button className="p-1 hover:bg-neutral-100 dark:hover:bg-neutral-800 rounded text-neutral-400 hover:text-neutral-600 dark:hover:text-neutral-300 transition-colors cursor-pointer"><Bold size={14} /></button>
                  <button className="p-1 hover:bg-neutral-100 dark:hover:bg-neutral-800 rounded text-neutral-400 hover:text-neutral-600 dark:hover:text-neutral-300 transition-colors cursor-pointer"><Italic size={14} /></button>
                  <button className="p-1 hover:bg-neutral-100 dark:hover:bg-neutral-800 rounded text-neutral-400 hover:text-neutral-600 dark:hover:text-neutral-300 transition-colors cursor-pointer"><Underline size={14} /></button>
                  <button className="p-1 hover:bg-neutral-100 dark:hover:bg-neutral-800 rounded text-neutral-400 hover:text-neutral-600 dark:hover:text-neutral-300 transition-colors cursor-pointer"><Strikethrough size={14} /></button>
                  <div className="w-px h-4 bg-neutral-200 dark:bg-neutral-800 mx-1"></div>
                  <button className="p-1 hover:bg-neutral-100 dark:hover:bg-neutral-800 rounded text-neutral-400 hover:text-neutral-600 dark:hover:text-neutral-300 transition-colors cursor-pointer"><List size={14} /></button>
                  <button className="p-1 hover:bg-neutral-100 dark:hover:bg-neutral-800 rounded text-neutral-400 hover:text-neutral-600 dark:hover:text-neutral-300 transition-colors cursor-pointer"><ListOrdered size={14} /></button>
                  <div className="w-px h-4 bg-neutral-200 dark:bg-neutral-800 mx-1"></div>
                  <button className="p-1 hover:bg-neutral-100 dark:hover:bg-neutral-800 rounded text-neutral-400 hover:text-neutral-600 dark:hover:text-neutral-300 transition-colors cursor-pointer"><Quote size={14} /></button>
                  <button className="p-1 hover:bg-neutral-100 dark:hover:bg-neutral-800 rounded text-neutral-400 hover:text-neutral-600 dark:hover:text-neutral-300 transition-colors cursor-pointer"><Link size={14} /></button>
                  <button className="p-1 hover:bg-neutral-100 dark:hover:bg-neutral-800 rounded text-neutral-400 hover:text-neutral-600 dark:hover:text-neutral-300 transition-colors cursor-pointer"><Code size={14} /></button>
                  <div className="w-px h-4 bg-neutral-200 dark:bg-neutral-800 mx-1"></div>
                  <button className="p-1 hover:bg-neutral-100 dark:hover:bg-neutral-800 rounded text-neutral-400 hover:text-indigo-500 dark:hover:text-indigo-400 transition-colors cursor-pointer ml-auto">
                    <Sparkles size={14} />
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* 7. Draft Comments Section */}
          {!isDraftsRemoved && (
            <div className={`col-span-1 bg-white dark:bg-[#1C1C1E] rounded-xl border border-neutral-200/60 dark:border-neutral-800/80 shadow-[0_1px_2px_rgba(0,0,0,0.02)] p-5 flex flex-col justify-between gap-3 text-left transition-all duration-150 relative ${
              draftsSize === 'full' ? "lg:col-span-6" : "lg:col-span-3 h-full"
            }`}>
              <div className="flex items-center justify-between border-b border-zinc-100 dark:border-neutral-850/60 pb-2.5">
                <h3 className="text-[13.5px] font-bold text-neutral-800 dark:text-neutral-200 tracking-tight flex items-center gap-1.5">
                  <MessageSquareQuote size={14} className="text-blue-500" />
                  <span>Draft comments</span>
                </h3>
                <div className="flex items-center gap-2">
                  <span className="text-[10px] bg-rose-50 dark:bg-rose-950/25 text-rose-500 px-2 py-0.5 rounded font-black">Pending (1)</span>
                  <div className="relative">
                    <button onClick={() => setShowDraftsMenu(!showDraftsMenu)} className="p-1 hover:bg-neutral-100 dark:hover:bg-neutral-800 rounded transition cursor-pointer">
                      <MoreHorizontal size={14} className="text-neutral-400" />
                    </button>
                    {showDraftsMenu && (
                      <div className="absolute right-0 top-full mt-1 w-36 bg-white dark:bg-[#1c1c1e] rounded-xl shadow-xl border border-neutral-200/80 dark:border-zinc-800 py-1.5 z-10 font-bold overflow-hidden">
                        <button onClick={() => { setDraftsSize('half'); setShowDraftsMenu(false); }} className="w-full text-left px-3 py-1.5 text-xs text-neutral-600 dark:text-neutral-300 hover:bg-neutral-50 dark:hover:bg-zinc-800 flex items-center justify-between cursor-pointer">
                          <span>Half size</span>
                          {draftsSize === 'half' && <Check size={13} className="text-rose-500 stroke-[3]" />}
                        </button>
                        <button onClick={() => { setDraftsSize('full'); setShowDraftsMenu(false); }} className="w-full text-left px-3 py-1.5 text-xs text-neutral-600 dark:text-neutral-300 hover:bg-neutral-50 dark:hover:bg-zinc-800 flex items-center justify-between cursor-pointer">
                          <span>Full size</span>
                          {draftsSize === 'full' && <Check size={13} className="text-rose-500 stroke-[3]" />}
                        </button>
                        <hr className="my-1 border-neutral-100 dark:border-zinc-800" />
                        <button onClick={() => { setIsDraftsRemoved(true); setShowDraftsMenu(false); triggerToast("Removed 'Draft comments' widget."); }} className="w-full text-left px-3 py-1.5 text-xs text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-500/10 cursor-pointer">
                          Remove widget
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              </div>

              <div className="p-3 bg-neutral-50 dark:bg-[#1e1e21]/45 rounded-xl border border-neutral-200/60 dark:border-neutral-800 font-semibold space-y-1.5 my-1">
                <div className="flex justify-between text-[10px] text-neutral-400 leading-none">
                  <span>Draft in workbook "Marketing specs"</span>
                  <span>June 5</span>
                </div>
                <p className="text-xs text-neutral-700 dark:text-neutral-300 italic">
                  "Let's make sure our customization options match up perfectly..."
                </p>
              </div>

              <button 
                onClick={() => triggerToast("Draft comments editor loaded.")}
                className="w-full text-center py-1 bg-transparent hover:bg-neutral-50 dark:hover:bg-neutral-800 text-[10.5px] font-bold text-neutral-450 hover:text-neutral-700 dark:hover:text-neutral-300 transition cursor-pointer"
              >
                Resume draft writing
              </button>
            </div>
          )}

          {/* 8. Forms Section */}
          {!isFormsRemoved && (
            <div className={`col-span-1 bg-white dark:bg-[#1C1C1E] rounded-xl border border-neutral-200/60 dark:border-neutral-800/80 shadow-[0_1px_2px_rgba(0,0,0,0.02)] p-5 flex flex-col gap-4.5 text-left transition-all duration-150 justify-between relative ${
              formsSize === 'full' ? "lg:col-span-6" : "lg:col-span-3 h-full"
            }`}>
              <div className="flex items-center justify-between border-b border-zinc-100 dark:border-neutral-850/60 pb-2.5">
                <h3 className="text-[13.5px] font-bold text-neutral-800 dark:text-neutral-200 tracking-tight flex items-center gap-1.5">
                  <FileSpreadsheet size={14} className="text-purple-500" />
                  <span>Forms</span>
                </h3>
                <div className="flex items-center gap-2">
                  <span className="text-[10px] bg-purple-50 dark:bg-purple-950/25 text-purple-600 px-2 py-0.5 rounded font-black">Intakes</span>
                  <div className="relative">
                    <button onClick={() => setShowFormsMenu(!showFormsMenu)} className="p-1 hover:bg-neutral-100 dark:hover:bg-neutral-800 rounded transition cursor-pointer">
                      <MoreHorizontal size={14} className="text-neutral-400" />
                    </button>
                    {showFormsMenu && (
                      <div className="absolute right-0 top-full mt-1 w-36 bg-white dark:bg-[#1c1c1e] rounded-xl shadow-xl border border-neutral-200/80 dark:border-zinc-800 py-1.5 z-10 font-bold overflow-hidden">
                        <button onClick={() => { setFormsSize('half'); setShowFormsMenu(false); }} className="w-full text-left px-3 py-1.5 text-xs text-neutral-600 dark:text-neutral-300 hover:bg-neutral-50 dark:hover:bg-zinc-800 flex items-center justify-between cursor-pointer">
                          <span>Half size</span>
                          {formsSize === 'half' && <Check size={13} className="text-rose-500 stroke-[3]" />}
                        </button>
                        <button onClick={() => { setFormsSize('full'); setShowFormsMenu(false); }} className="w-full text-left px-3 py-1.5 text-xs text-neutral-600 dark:text-neutral-300 hover:bg-neutral-50 dark:hover:bg-zinc-800 flex items-center justify-between cursor-pointer">
                          <span>Full size</span>
                          {formsSize === 'full' && <Check size={13} className="text-rose-500 stroke-[3]" />}
                        </button>
                        <hr className="my-1 border-neutral-100 dark:border-zinc-800" />
                        <button onClick={() => { setIsFormsRemoved(true); setShowFormsMenu(false); triggerToast("Removed 'Forms' widget."); }} className="w-full text-left px-3 py-1.5 text-xs text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-500/10 cursor-pointer">
                          Remove widget
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              </div>

              <div className="space-y-3 font-semibold my-1">
                <p className="text-xs text-neutral-550 dark:text-neutral-400 leading-normal">
                  Submit internal intake briefs straight to workbook sheets instantly.
                </p>

                <div className="flex gap-2">
                  <button 
                    onClick={() => {
                      triggerToast("Corporate requirement format template downloaded!");
                    }}
                    className="flex-1 py-1.5 bg-neutral-50 hover:bg-neutral-100 dark:bg-[#222528] dark:hover:bg-zinc-800 border border-neutral-200 dark:border-neutral-800 text-xs font-bold text-neutral-650 hover:text-neutral-800 dark:text-neutral-200 rounded-xl transition text-center cursor-pointer"
                  >
                    Brief Format
                  </button>
                  <button 
                    onClick={() => {
                      triggerToast("Opening requests form workbook...");
                    }}
                    className="flex-1 py-1.5 bg-rose-500 hover:bg-rose-600 text-white text-xs font-bold rounded-xl transition text-center cursor-pointer"
                  >
                    Submit Form
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* 9. Comments Mentioning Me Section */}
          {!isMentionsRemoved && (
            <div className={`col-span-1 bg-white dark:bg-[#1C1C1E] rounded-xl border border-neutral-200/60 dark:border-neutral-800/80 shadow-[0_1px_2px_rgba(0,0,0,0.02)] p-5 flex flex-col justify-between gap-3 text-left transition-all duration-150 relative ${
              mentionsSize === 'full' ? "lg:col-span-6" : "lg:col-span-3 h-full"
            }`}>
              <div className="flex items-center justify-between border-b border-zinc-100 dark:border-neutral-850/60 pb-2.5">
                <h3 className="text-[13.5px] font-bold text-neutral-800 dark:text-neutral-200 tracking-tight flex items-center gap-1.5">
                  <AtSign size={14} className="text-teal-500" />
                  <span>Comments mentioning me</span>
                </h3>
                <div className="flex items-center gap-2">
                  <span className="text-[10px] bg-teal-50 dark:bg-teal-950/25 text-indigo-500 px-2 py-0.5 rounded font-black">Inbox</span>
                  <div className="relative">
                    <button onClick={() => setShowMentionsMenu(!showMentionsMenu)} className="p-1 hover:bg-neutral-100 dark:hover:bg-neutral-800 rounded transition cursor-pointer">
                      <MoreHorizontal size={14} className="text-neutral-400" />
                    </button>
                    {showMentionsMenu && (
                      <div className="absolute right-0 top-full mt-1 w-36 bg-white dark:bg-[#1c1c1e] rounded-xl shadow-xl border border-neutral-200/80 dark:border-zinc-800 py-1.5 z-10 font-bold overflow-hidden">
                        <button onClick={() => { setMentionsSize('half'); setShowMentionsMenu(false); }} className="w-full text-left px-3 py-1.5 text-xs text-neutral-600 dark:text-neutral-300 hover:bg-neutral-50 dark:hover:bg-zinc-800 flex items-center justify-between cursor-pointer">
                          <span>Half size</span>
                          {mentionsSize === 'half' && <Check size={13} className="text-rose-500 stroke-[3]" />}
                        </button>
                        <button onClick={() => { setMentionsSize('full'); setShowMentionsMenu(false); }} className="w-full text-left px-3 py-1.5 text-xs text-neutral-600 dark:text-neutral-300 hover:bg-neutral-50 dark:hover:bg-zinc-800 flex items-center justify-between cursor-pointer">
                          <span>Full size</span>
                          {mentionsSize === 'full' && <Check size={13} className="text-rose-500 stroke-[3]" />}
                        </button>
                        <hr className="my-1 border-neutral-100 dark:border-zinc-800" />
                        <button onClick={() => { setIsMentionsRemoved(true); setShowMentionsMenu(false); triggerToast("Removed 'Mentions' widget."); }} className="w-full text-left px-3 py-1.5 text-xs text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-500/10 cursor-pointer">
                          Remove widget
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              </div>

              <div className="space-y-3 font-semibold my-1">
                <div className="text-xs p-1">
                  <div className="flex items-center gap-1.5 mb-1">
                    <div className="w-5 h-5 rounded-full bg-sky-500 text-white flex items-center justify-center text-[9px] font-black uppercase">ON</div>
                    <span className="text-[9.5px] text-zinc-400">Ondela Ntlaza • 2 hours ago</span>
                  </div>
                  <p className="text-neutral-750 dark:text-neutral-200 leading-relaxed font-semibold">
                    "@Apiwe, can you verify the curve designs of our customizable background preset?"
                  </p>
                </div>
              </div>

              <button 
                onClick={() => triggerToast("Direct chat messaging opened.")}
                className="w-full text-center py-1 bg-transparent hover:bg-neutral-50 dark:hover:bg-neutral-800 text-[10.5px] font-bold text-neutral-450 hover:text-neutral-700 dark:hover:text-neutral-300 transition cursor-pointer"
              >
                Reply to Ondela
              </button>
            </div>
          )}

          {/* 10. Zenith Intelligence Section */}
          {!isAiRemoved && (
            <div className={`col-span-1 bg-white dark:bg-[#1C1C1E] rounded-xl border border-neutral-200/60 dark:border-neutral-800/80 shadow-[0_1px_2px_rgba(0,0,0,0.02)] p-5 flex flex-col gap-3 text-left transition-all duration-150 min-h-[200px] justify-between relative ${
              aiSize === 'full' ? "lg:col-span-6" : "lg:col-span-3 h-full"
            }`}>
              <div className="flex items-center justify-between border-b border-zinc-100 dark:border-neutral-850/60 pb-2.5">
                <h3 className="text-[13.5px] font-bold text-neutral-800 dark:text-[#a78bfa] tracking-tight flex items-center gap-1.5 font-sans">
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" className="text-purple-500 animate-pulse">
                    <path d="M12 2L14.7 9.3L22 12L14.7 14.7L12 22L9.3 14.7L2 12L9.3 9.3L12 2Z" fill="currentColor"/>
                  </svg>
                  <span>Zenith Intelligence</span>
                </h3>
                <div className="flex items-center gap-2">
                  <span className="text-[10px] bg-purple-50 dark:bg-purple-950/25 text-purple-500 px-2 py-0.5 rounded font-bold">Bot</span>
                  <div className="relative">
                    <button onClick={() => setShowAiMenu(!showAiMenu)} className="p-1 hover:bg-neutral-100 dark:hover:bg-neutral-800 rounded transition cursor-pointer">
                      <MoreHorizontal size={14} className="text-neutral-400" />
                    </button>
                    {showAiMenu && (
                      <div className="absolute right-0 top-full mt-1 w-36 bg-white dark:bg-[#1c1c1e] rounded-xl shadow-xl border border-neutral-200/80 dark:border-zinc-800 py-1.5 z-10 font-bold overflow-hidden">
                        <button onClick={() => { setAiSize('half'); setShowAiMenu(false); }} className="w-full text-left px-3 py-1.5 text-xs text-neutral-600 dark:text-neutral-300 hover:bg-neutral-50 dark:hover:bg-zinc-800 flex items-center justify-between cursor-pointer">
                          <span>Half size</span>
                          {aiSize === 'half' && <Check size={13} className="text-rose-500 stroke-[3]" />}
                        </button>
                        <button onClick={() => { setAiSize('full'); setShowAiMenu(false); }} className="w-full text-left px-3 py-1.5 text-xs text-neutral-600 dark:text-neutral-300 hover:bg-neutral-50 dark:hover:bg-zinc-800 flex items-center justify-between cursor-pointer">
                          <span>Full size</span>
                          {aiSize === 'full' && <Check size={13} className="text-rose-500 stroke-[3]" />}
                        </button>
                        <hr className="my-1 border-neutral-100 dark:border-zinc-800" />
                        <button onClick={() => { setIsAiRemoved(true); setShowAiMenu(false); triggerToast("Removed 'Zenith Intelligence' widget."); }} className="w-full text-left px-3 py-1.5 text-xs text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-500/10 cursor-pointer">
                          Remove widget
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {/* Mini history */}
              <div className="space-y-1.5 max-h-24 overflow-y-auto no-scrollbar p-2 bg-neutral-50/50 dark:bg-zinc-900/40 border border-neutral-150 dark:border-neutral-800 rounded-lg">
                {aiChatHistory.map((item, idx) => (
                  <div key={idx} className={cn("text-[11px] leading-relaxed p-1.5 rounded-md font-semibold", item.sender === 'user' ? "text-right bg-purple-500/10 text-purple-700 dark:text-purple-300 ml-3" : "text-left bg-neutral-100/60 dark:bg-neutral-800/65 text-neutral-600 dark:text-neutral-200 mr-3")}>
                    {item.text}
                  </div>
                ))}
              </div>

              <div className="space-y-2 font-semibold">
                {/* Fast shortcut queries */}
                <div className="flex flex-wrap gap-1 text-[9px]">
                  {[
                    { cmd: "Check goals", ans: "You have 2 active strategic goals: Q2 Launch Readiness (78%) and Integration (100%)." },
                    { cmd: "Analyze tasks", ans: `You currently have ${taskBuckets.upcoming.length} upcoming milestones and ${taskBuckets.completed.length} completed tasks.` },
                    { cmd: "Trial duration", ans: "You have 11 days remaining in your Advanced Free Trial! Tap the billing link in the left rail to activate." }
                  ].map((btn, bidx) => (
                    <button
                      key={bidx}
                      type="button"
                      onClick={() => {
                        setAiChatHistory(h => [...h, { sender: 'user', text: btn.cmd }, { sender: 'agent', text: btn.ans }]);
                      }}
                      className="px-2 py-0.5 bg-neutral-100/60 dark:bg-[#2c2c30]/50 hover:bg-neutral-200/50 border border-neutral-200/30 dark:border-neutral-800/60 rounded text-neutral-600 dark:text-neutral-300 transition cursor-pointer"
                    >
                      {btn.cmd}
                    </button>
                  ))}
                </div>

                <div className="flex gap-1.5">
                  <input
                    type="text"
                    value={aiInput}
                    onChange={(e) => setAiInput(e.target.value)}
                    placeholder="Ask Zenith Intelligence..."
                    className="flex-1 bg-neutral-50 dark:bg-zinc-900 border border-neutral-200 dark:border-neutral-800/85 p-1.5 text-xs rounded-xl outline-none focus:border-purple-400 text-neutral-800 dark:text-white"
                  />
                  <button 
                    type="button" 
                    onClick={() => {
                      if (!aiInput.trim()) return;
                      const prompt = aiInput.trim();
                      setAiInput('');
                      setAiChatHistory(h => [...h, { sender: 'user', text: prompt }]);
                      setTimeout(() => {
                        let answerText = "Ask me details about active goals, tasks count, free trial period, or user schedules!";
                        if (prompt.toLowerCase().includes("overdue")) {
                          answerText = `You have ${taskBuckets.overdue.length} overdue checklist items inside your active projects.`;
                        } else if (prompt.toLowerCase().includes("trial")) {
                          answerText = "Your corporate Zenith premium trial runs for exactly 11 more days.";
                        }
                        setAiChatHistory(h => [...h, { sender: 'agent', text: answerText }]);
                      }, 500);
                    }}
                    className="bg-purple-600 text-white text-[11px] font-black px-2.5 rounded-xl hover:bg-purple-700 transition cursor-pointer"
                  >
                    Send
                  </button>
                </div>
              </div>
            </div>
          )}

        </div>

      </div>

      {/* ======================================================== */}
      {/* DIALOG MODAL: ADD DYNAMIC WORKBOOK */}
      {/* ======================================================== */}
      <AnimatePresence>
        {isCreatingProject && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/45 backdrop-blur-xs">
            <motion.div 
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-white dark:bg-[#1c1c1e] rounded-2xl w-full max-w-sm border border-neutral-200/80 dark:border-zinc-800 shadow-2xl overflow-hidden p-6"
            >
              <div className="flex justify-between items-center pb-3 border-b border-zinc-100 dark:border-zinc-800 mb-4">
                <h3 className="text-sm font-black uppercase text-neutral-800 dark:text-neutral-200 tracking-widest">
                  New Project Workbook
                </h3>
                <button 
                  onClick={() => setIsCreatingProject(false)}
                  className="p-1 hover:bg-neutral-100 dark:hover:bg-zinc-800 rounded-full transition cursor-pointer"
                >
                  <X size={15} />
                </button>
              </div>

              <form onSubmit={handleCreateProjectSubmit} className="space-y-4">
                <div className="text-left">
                  <label className="block text-[9.5px] uppercase font-black tracking-widest text-neutral-400 mb-1.5">
                    Workbook Title
                  </label>
                  <input
                    type="text"
                    required
                    value={newProjectName}
                    onChange={(e) => setNewProjectName(e.target.value)}
                    placeholder="E.g., Apiwe's first project"
                    className="w-full text-xs bg-neutral-50 dark:bg-zinc-900 p-3 border border-neutral-200 dark:border-zinc-800 rounded-xl outline-none focus:border-rose-350 transition leading-none text-neutral-800 dark:text-white"
                  />
                </div>

                <div className="flex justify-end gap-2 pt-2 text-xs">
                  <button
                    type="button"
                    onClick={() => setIsCreatingProject(false)}
                    className="px-4 py-2 bg-neutral-100 dark:bg-neutral-800 hover:bg-neutral-200 dark:hover:bg-neutral-700 text-neutral-600 dark:text-neutral-300 rounded-xl font-bold transition cursor-pointer"
                  >
                    Discard
                  </button>
                  <button
                    type="submit"
                    className="px-4 py-2 bg-rose-500 hover:bg-rose-600 text-white rounded-xl font-bold shadow-xs transition cursor-pointer"
                  >
                    Create
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* ======================================================== */}
      {/* CUSTOMIZE DRAWER (Slide Panel with Theme Circles & 13 Toggles) */}
      {/* ======================================================== */}
      <AnimatePresence>
        {isCustomizing && (
          <div className="fixed inset-0 z-50 flex justify-end bg-black/25 backdrop-blur-3xs">
            {/* Backdrop click dismiss */}
            <div className="absolute inset-0 z-0" onClick={() => setIsCustomizing(false)} />
            
            <motion.div 
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={{ type: 'spring', damping: 26, stiffness: 220 }}
              className="bg-white dark:bg-[#121214] w-[340px] h-full shadow-2xl flex flex-col justify-between border-l border-neutral-250 dark:border-neutral-800 z-10 relative"
            >
              {/* Header section (Non-scrolling) */}
              <div className="p-5 border-b border-zinc-100 dark:border-zinc-800/80">
                <div className="flex justify-between items-center">
                  <h3 className="text-sm font-black uppercase text-neutral-850 dark:text-neutral-100 tracking-wider">
                    Customize Home
                  </h3>
                  <button 
                    onClick={() => setIsCustomizing(false)}
                    className="p-1 hover:bg-neutral-100 dark:hover:bg-zinc-805 rounded-full transition cursor-pointer"
                  >
                    <X size={16} />
                  </button>
                </div>
              </div>

              {/* Scrollable contents wrapper */}
              <div className="flex-1 overflow-y-auto no-scrollbar p-5 space-y-6 text-left">
                
                {/* 1. BACKGROUND PRESENTS SELECTOR */}
                <div className="space-y-3">
                  <h4 className="text-[12px] font-extrabold text-neutral-800 dark:text-neutral-200 uppercase tracking-widest leading-none">
                    Background
                  </h4>
                  <p className="text-[11px] text-neutral-400 font-semibold leading-relaxed">
                    Set a visual mood theme for your daily Zenith PM workspace.
                  </p>
                  
                  {/* Grid of 11 Circles */}
                  <div className="grid grid-cols-6 gap-2 pt-1.5">
                    {THEMES.map((theme) => {
                      const isSelected = selectedBg === theme.id;
                      return (
                        <button
                          key={theme.id}
                          type="button"
                          onClick={() => {
                            setSelectedBg(theme.id);
                            triggerToast(`Applied "${theme.name}" background!`);
                          }}
                          style={{ backgroundColor: theme.color }}
                          className={cn(
                            "w-9 h-9 rounded-full relative transition duration-150 cursor-pointer shadow-3xs flex items-center justify-center border hover:scale-105 active:scale-95 border-black/10 dark:border-white/10",
                            isSelected ? "ring-2 ring-rose-500 ring-offset-2 dark:ring-offset-[#121214]" : ""
                          )}
                          title={theme.name}
                        >
                          {isSelected && (
                            <Check 
                              size={12} 
                              className={cn(
                                "stroke-[3]",
                                theme.isDark ? "text-white" : "text-neutral-900"
                              )} 
                            />
                          )}
                        </button>
                      );
                    })}

                    {/* Circle 11: Plus button indicator */}
                    <button
                      type="button"
                      onClick={() => triggerToast("Advanced custom user image uploads require a corporate license Upgrade.")}
                      className="w-9 h-9 rounded-full border-2 border-dashed border-neutral-305 dark:border-neutral-700 bg-transparent flex items-center justify-center text-neutral-400 dark:text-neutral-500 hover:text-neutral-600 dark:hover:text-neutral-300 transition hover:border-neutral-400 cursor-pointer"
                      title="Upload custom image"
                    >
                      <Plus size={14} className="stroke-[3]" />
                    </button>
                  </div>
                </div>

                {/* 2. DYNAMIC WORKSPACE WIDGETS TOGGLES */}
                <div className="space-y-3">
                  <div className="border-t border-zinc-100 dark:border-zinc-800/80 pt-5" />
                  <h4 className="text-[12px] font-extrabold text-neutral-800 dark:text-neutral-200 uppercase tracking-widest leading-none">
                    Widgets
                  </h4>
                  <p className="text-[11px] text-neutral-400 font-semibold leading-relaxed">
                    Toggle or arrange components to show on your screen. You can also reorder elements directly.
                  </p>

                  <div className="space-y-2 pt-2.5">
                    
                    {[
                      {
                        key: 'tasks',
                        label: 'My Tasks',
                        removed: isTasksRemoved,
                        setRemoved: setIsTasksRemoved,
                        thumbnail: (
                          <div className="w-5 h-5 bg-emerald-500/10 rounded flex items-center justify-center text-emerald-500 text-[10px] font-black">✔</div>
                        )
                      },
                      {
                        key: 'learn',
                        label: 'Learn Zenith',
                        removed: isLearnRemoved,
                        setRemoved: setIsLearnRemoved,
                        thumbnail: (
                          <div className="w-5 h-5 bg-pink-500/10 rounded flex items-center justify-center text-pink-500 text-[10px] font-black">📖</div>
                        )
                      },
                      {
                        key: 'projects',
                        label: 'Projects',
                        removed: isProjectsRemoved,
                        setRemoved: setIsProjectsRemoved,
                        thumbnail: (
                          <div className="w-5 h-5 bg-indigo-500/10 rounded flex items-center justify-center text-indigo-500 text-[10px] font-black">📁</div>
                        )
                      },
                      {
                        key: 'people',
                        label: 'People',
                        removed: isPeopleRemoved,
                        setRemoved: setIsPeopleRemoved,
                        thumbnail: (
                          <div className="w-5 h-5 bg-orange-500/10 rounded flex items-center justify-center text-orange-500 text-[10px] font-black">👥</div>
                        )
                      },
                      {
                        key: 'assigned',
                        label: "Tasks I've assigned",
                        removed: isTasksAssignedRemoved,
                        setRemoved: setIsTasksAssignedRemoved,
                        thumbnail: (
                          <div className="w-5 h-5 bg-blue-500/10 rounded flex items-center justify-center text-blue-500 text-[10px] font-black">📄</div>
                        )
                      },
                      {
                        key: 'goals',
                        label: 'Goals',
                        removed: isGoalsRemoved,
                        setRemoved: setIsGoalsRemoved,
                        thumbnail: (
                          <div className="w-5 h-5 bg-amber-500/10 rounded flex items-center justify-center text-amber-500 text-[10px] font-black">🎯</div>
                        )
                      },
                      {
                        key: 'portfolios',
                        label: 'Portfolios',
                        removed: isPortfoliosRemoved,
                        setRemoved: setIsPortfoliosRemoved,
                        thumbnail: (
                          <div className="w-5 h-5 bg-indigo-400/10 rounded flex items-center justify-center text-indigo-400 text-[10px] font-black">💼</div>
                        )
                      },
                      {
                        key: 'status',
                        label: 'Status updates',
                        removed: isStatusUpdatesRemoved,
                        setRemoved: setIsStatusUpdatesRemoved,
                        thumbnail: (
                          <div className="w-5 h-5 bg-teal-500/10 rounded flex items-center justify-center text-teal-500 text-[10px] font-black">📈</div>
                        )
                      },
                      {
                        key: 'notepad',
                        label: 'Private notepad',
                        removed: isNotepadRemoved,
                        setRemoved: setIsNotepadRemoved,
                        thumbnail: (
                          <div className="w-5 h-5 bg-purple-500/10 rounded flex items-center justify-center text-purple-500 text-[10px] font-black">📝</div>
                        )
                      },
                      {
                        key: 'drafts',
                        label: 'Draft comments',
                        removed: isDraftsRemoved,
                        setRemoved: setIsDraftsRemoved,
                        thumbnail: (
                          <div className="w-5 h-5 bg-rose-500/10 rounded flex items-center justify-center text-rose-500 text-[10px] font-black">💬</div>
                        )
                      },
                      {
                        key: 'forms',
                        label: 'Forms',
                        removed: isFormsRemoved,
                        setRemoved: setIsFormsRemoved,
                        thumbnail: (
                          <div className="w-5 h-5 bg-violet-500/10 rounded flex items-center justify-center text-violet-500 text-[10px] font-black">📋</div>
                        )
                      },
                      {
                        key: 'mentions',
                        label: 'Comments mentioning me',
                        removed: isMentionsRemoved,
                        setRemoved: setIsMentionsRemoved,
                        thumbnail: (
                          <div className="w-5 h-5 bg-teal-400/10 rounded flex items-center justify-center text-teal-400 text-[10px] font-black">🔔</div>
                        )
                      },
                      {
                        key: 'ai',
                        label: 'Zenith Intelligence',
                        removed: isAiRemoved,
                        setRemoved: setIsAiRemoved,
                        thumbnail: (
                          <div className="w-5 h-5 bg-yellow-500/10 rounded flex items-center justify-center text-yellow-500 text-[10px] font-black">✨</div>
                        )
                      }
                    ].map((widget) => (
                      <div 
                        key={widget.key}
                        className="p-2.5 border border-neutral-150 dark:border-neutral-850 rounded-xl flex items-center justify-between hover:bg-neutral-50/50 dark:hover:bg-[#1a1a1c]/45 transition bg-white dark:bg-[#18181A]"
                      >
                        <div className="flex items-center gap-2.5 min-w-0 font-semibold">
                          {/* Drag indication dots */}
                          <div className="flex flex-col gap-0.5 opacity-35 select-none shrink-0">
                            <div className="flex gap-0.5">
                              <span className="w-0.5 h-0.5 rounded-full bg-neutral-600 dark:bg-neutral-400" />
                              <span className="w-0.5 h-0.5 rounded-full bg-neutral-600 dark:bg-neutral-400" />
                            </div>
                            <div className="flex gap-0.5">
                              <span className="w-0.5 h-0.5 rounded-full bg-neutral-600 dark:bg-neutral-400" />
                              <span className="w-0.5 h-0.5 rounded-full bg-neutral-600 dark:bg-neutral-400" />
                            </div>
                            <div className="flex gap-0.5">
                              <span className="w-0.5 h-0.5 rounded-full bg-neutral-600 dark:bg-neutral-400" />
                              <span className="w-0.5 h-0.5 rounded-full bg-neutral-600 dark:bg-neutral-400" />
                            </div>
                          </div>

                          {/* Mini Thumbnail Representation */}
                          {widget.thumbnail}

                          <span className="text-xs font-bold text-neutral-700 dark:text-neutral-200 truncate leading-none">
                            {widget.label}
                          </span>
                        </div>

                        {/* Standard Switch Toggle Switch */}
                        <button
                          type="button"
                          onClick={() => {
                            widget.setRemoved(!widget.removed);
                            triggerToast(widget.removed ? `Added "${widget.label}" to home dashboard!` : `Removed "${widget.label}" from dashboard.`);
                          }}
                          className={cn(
                            "relative inline-flex h-5 w-9 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none",
                            !widget.removed ? "bg-emerald-50" : "bg-neutral-200 dark:bg-neutral-805"
                          )}
                        >
                          <span
                            aria-hidden="true"
                            className={cn(
                              "pointer-events-none inline-block h-4 w-4 transform rounded-full bg-white shadow-sm ring-0 transition duration-200 ease-in-out",
                              !widget.removed ? "translate-x-4" : "translate-x-0"
                            )}
                          />
                        </button>
                      </div>
                    ))}

                  </div>
                </div>

              </div>

              {/* Close footer area (Non-scrolling) */}
              <div className="p-5 border-t border-neutral-150 dark:border-neutral-850 bg-neutral-50/50 dark:bg-[#151517]">
                <button
                  type="button"
                  onClick={() => setIsCustomizing(false)}
                  className="w-full py-2.5 bg-neutral-900 dark:bg-white text-white dark:text-neutral-950 rounded-xl text-xs font-black uppercase tracking-widest hover:opacity-90 transition cursor-pointer"
                >
                  Close customization panel
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

    </div>
  );
}
