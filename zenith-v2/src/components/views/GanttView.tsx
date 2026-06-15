import React, { useMemo, useState, useEffect } from 'react';
import GanttChart from '../GanttChart';
import { useDataStore, useUIStore } from '../../store/useStore';
import { Layers } from 'lucide-react';
import { calculatePMOMetrics } from '../../lib/pmoCalculations';
import { collection, query, onSnapshot } from 'firebase/firestore';
import { db } from '../../firebase';

/**
 * Enhanced GanttView Component with live resources matching PM design requirements
 */
export default function GanttView() {
  const { tasks, projects } = useDataStore();
  const { selectedProjectId, setSelectedTaskId } = useUIStore();
  const [resources, setResources] = useState<{ id: string; name: string }[]>([]);

  const selectedProject = projects.find(p => p.id === selectedProjectId);

  // Load project-specific collaborators/resources
  useEffect(() => {
    if (!selectedProjectId) {
      setResources([]);
      return;
    }
    const q = query(collection(db, 'projects', selectedProjectId, 'resources'));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      setResources(snapshot.docs.map(doc => ({ id: doc.id, name: doc.data().name })));
    }, (error) => {
      console.error("GanttView error loading resources:", error);
    });
    return unsubscribe;
  }, [selectedProjectId]);

  // Calculate PMO Scheduling Metrics for automatic schedule drawing & Critical Path
  const metrics = useMemo(() => {
    if (!selectedProject || tasks.length === 0) return null;
    return calculatePMOMetrics(tasks, selectedProject);
  }, [tasks, selectedProject]);

  if (!selectedProjectId || !selectedProject) {
    return <div className="h-full flex items-center justify-center bg-zinc-50 dark:bg-zinc-950 text-zinc-400 italic">Select a project to view Gantt Chart</div>;
  }

  if (tasks.length === 0) {
    return (
      <div className="h-full flex flex-col items-center justify-center bg-zinc-50 dark:bg-zinc-950 p-10">
        <div className="w-16 h-16 bg-zinc-200 dark:bg-zinc-800 rounded-2xl flex items-center justify-center mb-4 opacity-50">
           <Layers className="text-zinc-400" />
        </div>
        <h3 className="text-zinc-500 font-bold uppercase tracking-widest text-xs mb-2">Empty Schedule</h3>
        <p className="text-zinc-400 text-sm italic">Add tasks to visualize your project timeline</p>
      </div>
    );
  }

  return (
    <div className="h-full w-full">
      <GanttChart
        project={selectedProject}
        tasks={tasks}
        taskCalcs={metrics?.taskCalcs}
        users={resources}
        onSelectTask={(taskId) => {
            setSelectedTaskId(taskId);
        }}
      />
    </div>
  );
}