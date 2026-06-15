/**
 * App.tsx — Asana-faithful root with verified routing
 */
import { useState, useEffect } from 'react';
import { useAuth } from './contexts/AuthContext';
import {
  collection, query, where, onSnapshot, addDoc, serverTimestamp, Unsubscribe
} from 'firebase/firestore';
import { db } from './firebase';
import { Project, Task } from './types';
import { useUIStore, useDataStore } from './store/useStore';
import { Zap } from 'lucide-react';

// Layout shell
import Layout from './components/layout/Layout';

// Primary views
import HomeView     from './components/views/HomeView';
import InboxView    from './components/views/InboxView';
import GridView     from './components/views/GridView';
import KanbanView   from './components/views/KanbanView';
import CalendarView from './components/views/CalendarView';
import GanttView    from './components/views/GanttView';
import OverviewView from './components/views/OverviewView';

// Dashboard / analytics
import ProjectDashboardView from './components/views/ProjectDashboardView';

// PM views
import ResourceAllocation  from './components/ResourceAllocation';
import WBSView             from './components/WBSView';
import Financials          from './components/Financials';
import RiskManagement      from './components/RiskManagement';

// Insight views
import GoalsView       from './components/views/GoalsView';
import PortfoliosView  from './components/views/PortfoliosView';
import GlobalResourceView from './components/GlobalResourceView';

// People views
import AITeammatesView from './components/views/AITeammatesView';
import ProfileView     from './components/views/ProfileView';

// Analytics fallback
import AnalyticsView from './components/AnalyticsView';

export default function App() {
  const { user, login, logout } = useAuth();
  const {
    activeView, selectedProjectId, setSelectedProjectId
  } = useUIStore();
  const { setProjects, setTasks, projects, tasks } = useDataStore();
  const [loading, setLoading] = useState(true);

  // Store user globally for HomeView greeting
  useEffect(() => {
    (window as any).__zenith_user = user;
  }, [user]);

  // Load projects
  useEffect(() => {
    if (!user) { setLoading(false); return; }
    const q = query(collection(db, 'projects'), where('ownerId', '==', user.uid));
    const unsub: Unsubscribe = onSnapshot(q, snap => {
      const projs = snap.docs.map(d => ({ id: d.id, ...d.data() } as Project));
      setProjects(projs);
      setLoading(false);
      if (projs.length > 0 && !projs.some(p => p.id === selectedProjectId)) {
        setSelectedProjectId(projs[0].id);
      }
    }, () => setLoading(false));
    return unsub;
  }, [user]);

  // Load tasks for selected project
  useEffect(() => {
    if (!selectedProjectId) { setTasks([]); return; }
    const q = query(collection(db, 'projects', selectedProjectId, 'tasks'));
    return onSnapshot(q, snap => {
      const tks = snap.docs.map(d => ({ id: d.id, ...d.data() } as Task))
        .sort((a, b) =>
          String(a.sequenceNo || 999).localeCompare(String(b.sequenceNo || 999), undefined, { numeric: true })
        );
      setTasks(tks);
    });
  }, [selectedProjectId]);

  // Seed workspace for new users
  useEffect(() => {
    if (!user || loading || projects.length > 0) return;
    const seed = async () => {
      const snap = await import('firebase/firestore').then(fb =>
        fb.getDocs(fb.query(fb.collection(db, 'projects'), fb.where('ownerId', '==', user.uid)))
      );
      if (!snap.empty) return;
      const ref = await addDoc(collection(db, 'projects'), {
        name: 'My first project',
        description: 'Welcome to Zenith PM — your Asana-grade project workspace.',
        ownerId: user.uid, status: 'active', healthStatus: 'on_track',
        budget: 0, createdAt: serverTimestamp(), updatedAt: serverTimestamp(),
      });
      const sampleTasks = [
        { title: 'Set up project details',    status: 'todo',        priority: 'high',   sequenceNo: '1', progress: 0 },
        { title: 'Invite team members',       status: 'todo',        priority: 'medium', sequenceNo: '2', progress: 0 },
        { title: 'Review timeline on Gantt',  status: 'in_progress', priority: 'medium', sequenceNo: '3', progress: 30 },
        { title: 'Kick-off meeting notes',    status: 'in_progress', priority: 'high',   sequenceNo: '4', progress: 50 },
        { title: 'Define project budget',     status: 'review',      priority: 'medium', sequenceNo: '5', progress: 80 },
        { title: 'Risk register review',      status: 'done',        priority: 'low',    sequenceNo: '6', progress: 100 },
      ];
      for (const t of sampleTasks) {
        await addDoc(collection(db, 'projects', ref.id, 'tasks'), {
          ...t, description: '', predecessorIds: [], projectId: ref.id,
          startDate: new Date().toISOString().split('T')[0],
          endDate: new Date(Date.now() + 86400000 * (parseInt(t.sequenceNo) * 2)).toISOString().split('T')[0],
          createdAt: serverTimestamp(), updatedAt: serverTimestamp(),
        });
      }
    };
    seed().catch(console.error);
  }, [user, loading, projects.length]);

  const selectedProject = projects.find(p => p.id === selectedProjectId);

  // ── AUTH SCREEN ──
  if (!user) {
    return (
      <div className="min-h-screen flex items-center justify-center p-4"
        style={{ background: '#f9f8f8' }}>
        <div className="w-full max-w-[360px] bg-white rounded-2xl shadow-xl overflow-hidden border border-[#e8e8e8]">
          {/* Gradient accent */}
          <div className="h-1" style={{ background: 'linear-gradient(90deg, #f06a6a, #4573d2, #20b472)' }} />
          <div className="px-10 py-10 text-center">
            {/* Logo */}
            <div className="w-14 h-14 rounded-2xl mx-auto flex items-center justify-center mb-5 shadow-sm"
              style={{ background: '#2e3c54' }}>
              <Zap size={24} className="text-[#f06a6a]" fill="#f06a6a" />
            </div>
            <h1 className="text-[24px] font-bold text-[#1e1f21] tracking-tight mb-1">Zenith PM</h1>
            <p className="text-[12px] text-[#9ca3af] uppercase tracking-widest font-semibold mb-8">
              Professional · Asana-grade
            </p>

            <button
              onClick={login}
              className="w-full flex items-center justify-center gap-3 py-3 rounded-xl font-semibold text-[14px] text-white transition shadow-sm"
              style={{ background: '#2e3c54' }}
              onMouseEnter={e => (e.currentTarget.style.background = '#3a4d6b')}
              onMouseLeave={e => (e.currentTarget.style.background = '#2e3c54')}
            >
              {/* Google G */}
              <svg viewBox="0 0 24 24" className="w-5 h-5">
                <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
                <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
                <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"/>
                <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/>
              </svg>
              Continue with Google
            </button>

            <p className="text-[11px] text-[#c0c0c0] mt-6 leading-relaxed">
              Enterprise-grade project management.<br />Your data stays private and secure.
            </p>
          </div>
        </div>
      </div>
    );
  }

  // ── LOADING ──
  if (loading) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-white">
        <div className="w-6 h-6 border-2 border-[#e8e8e8] border-t-[#4573d2] rounded-full anim-spin mb-3" />
        <p className="text-[12px] text-[#9ca3af] font-medium">Loading workspace…</p>
      </div>
    );
  }

  // ── MAIN APP ──
  return (
    <Layout user={user} onLogout={logout}>
      {/* Global views (no project needed) */}
      {activeView === 'home'       && <HomeView />}
      {activeView === 'inbox'      && <InboxView />}
      {activeView === 'goals'      && <GoalsView />}
      {activeView === 'portfolio'  && <PortfoliosView />}
      {activeView === 'teammates'  && <AITeammatesView />}
      {activeView === 'profile'    && <ProfileView />}
      {activeView === 'resourcing' && <GlobalResourceView projects={projects} />}

      {/* My Tasks (no project context) */}
      {activeView === 'grid' && !selectedProjectId && <GridView />}

      {/* Project-scoped views */}
      {selectedProject && (
        <>
          {activeView === 'overview'   && <OverviewView />}
          {activeView === 'grid'       && selectedProjectId && <GridView />}
          {activeView === 'kanban'     && <KanbanView />}
          {activeView === 'calendar'   && <CalendarView />}
          {activeView === 'gantt'      && <GanttView key={`gantt-${selectedProjectId}`} />}
          {activeView === 'dashboard'  && (
            <ProjectDashboardView tasks={tasks} project={selectedProject} />
          )}
          {activeView === 'resource'   && (
            <div className="h-full overflow-y-auto p-6 bg-[#f9f8f8]">
              <ResourceAllocation projectId={selectedProject.id} />
            </div>
          )}
          {activeView === 'wbs'        && (
            <div className="h-full overflow-y-auto p-6 bg-[#f9f8f8]">
              <WBSView projectId={selectedProject.id} tasks={tasks} onGenerate={() => {}} isGenerating={false} />
            </div>
          )}
          {activeView === 'financials' && (
            <div className="h-full overflow-y-auto p-6 bg-[#f9f8f8]">
              <Financials projectId={selectedProject.id} projectBudget={selectedProject.budget || 0} />
            </div>
          )}
          {activeView === 'risks'      && (
            <div className="h-full overflow-y-auto p-6 bg-[#f9f8f8]">
              <RiskManagement projectId={selectedProject.id} projectDescription={selectedProject.description || ''} />
            </div>
          )}
        </>
      )}
    </Layout>
  );
}
