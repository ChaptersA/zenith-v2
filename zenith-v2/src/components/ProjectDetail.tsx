import { Project, Task } from '../types';
import { useEffect, useState } from 'react';
import { collection, onSnapshot, query } from 'firebase/firestore';
import { db } from '../firebase';
import GanttChart from './GanttChart';

interface ProjectDetailProps {
  project: Project;
}

export default function ProjectDetail({ project }: ProjectDetailProps) {
  const [tasks, setTasks] = useState<Task[]>([]);

  useEffect(() => {
    const qTasks = query(collection(db, 'projects', project.id, 'tasks'));
    const unsubTasks = onSnapshot(qTasks, (snap) => {
      setTasks(snap.docs.map(doc => ({ id: doc.id, ...doc.data() } as Task)));
    });
    return () => unsubTasks();
  }, [project.id]);

  return (
    <div className="h-full flex flex-col bg-white border border-[#d1d5db] shadow-sm rounded-sm overflow-hidden">
      <div className="flex-1 overflow-auto">
        <GanttChart project={project} tasks={tasks} />
      </div>
    </div>
  );
}
