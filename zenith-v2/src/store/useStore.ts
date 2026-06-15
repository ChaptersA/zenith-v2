import { create } from 'zustand';
import { Project, Task } from '../types';

type ViewType = 'grid' | 'kanban' | 'gantt' | 'dashboard' | 'wbs' | 'resource' |
  'resourcing' | 'financials' | 'risks' | 'inbox' | 'home' | 'goals' |
  'teammates' | 'profile' | 'portfolio' | 'calendar' | 'overview' | 'reporting';

interface UIStore {
  activeView: ViewType;
  sidebarOpen: boolean;
  aiSidebarOpen: boolean;
  zoom: number;
  theme: 'light' | 'dark';
  selectedProjectId: string | null;
  selectedTaskId: string | null;

  // Gantt
  showCriticalPath: boolean;
  showArrows: boolean;
  showFloat: boolean;
  showBaseline: boolean;
  viewMode: 'Day' | 'Week' | 'Month' | 'Resource';

  setActiveView: (view: ViewType) => void;
  setSidebarOpen: (open: boolean) => void;
  setAISidebarOpen: (open: boolean) => void;
  setZoom: (zoom: number) => void;
  setTheme: (theme: UIStore['theme']) => void;
  setSelectedProjectId: (id: string | null) => void;
  setSelectedTaskId: (id: string | null) => void;
  setShowCriticalPath: (show: boolean) => void;
  setShowArrows: (show: boolean) => void;
  setShowFloat: (show: boolean) => void;
  setShowBaseline: (show: boolean) => void;
  setViewMode: (mode: UIStore['viewMode']) => void;
}

export const useUIStore = create<UIStore>((set) => ({
  activeView: 'home',       // ← Asana opens to Home by default
  sidebarOpen: true,
  aiSidebarOpen: false,
  zoom: 1,
  theme: 'light',
  selectedProjectId: null,
  selectedTaskId: null,
  showCriticalPath: false,
  showArrows: true,
  showFloat: false,
  showBaseline: false,
  viewMode: 'Week',

  setActiveView: (view) => set({ activeView: view }),
  setSidebarOpen: (sidebarOpen) => set({ sidebarOpen }),
  setAISidebarOpen: (aiSidebarOpen) => set({ aiSidebarOpen }),
  setZoom: (zoom) => set({ zoom }),
  setTheme: (theme) => set({ theme }),
  setSelectedProjectId: (selectedProjectId) => set({ selectedProjectId }),
  setSelectedTaskId: (selectedTaskId) => set({ selectedTaskId }),
  setShowCriticalPath: (showCriticalPath) => set({ showCriticalPath }),
  setShowArrows: (showArrows) => set({ showArrows }),
  setShowFloat: (showFloat) => set({ showFloat }),
  setShowBaseline: (showBaseline) => set({ showBaseline }),
  setViewMode: (viewMode) => set({ viewMode }),
}));

interface DataStore {
  projects: Project[];
  tasks: Task[];
  setProjects: (projects: Project[]) => void;
  setTasks: (tasks: Task[]) => void;
}

export const useDataStore = create<DataStore>((set) => ({
  projects: [],
  tasks: [],
  setProjects: (projects) => set({ projects }),
  setTasks: (tasks) => set({ tasks }),
}));
