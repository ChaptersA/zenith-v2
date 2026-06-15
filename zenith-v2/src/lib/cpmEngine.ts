import { Task } from '../types';
import { addDays } from 'date-fns';

function isWeekend(d: Date) { return d.getDay() === 0 || d.getDay() === 6; }

export function addWorkingDays(start: Date, days: number): Date {
  if (days <= 0) return start;
  let count = 0;
  let current = new Date(start);
  let iter = 0;
  while (count < days && iter < 10000) {
    iter++;
    current = addDays(current, 1);
    if (!isWeekend(current)) count++;
  }
  return current;
}

export function workingDaysBetween(start: Date, end: Date): number {
  if (end <= start) return 0;
  let count = 0;
  let current = new Date(start);
  while (current < end) {
    current = addDays(current, 1);
    if (!isWeekend(current)) count++;
  }
  return count;
}

export function recalcDependencies(
  changedTaskId: string,
  newEndDate: Date,
  tasks: Task[],
  updateFn: (id: string, updates: Partial<Task>) => void
): string[] {
  const shifted: string[] = [];
  const visited = new Set<string>();

  const shift = (taskId: string, endDate: Date, depth: number) => {
    if (depth > 50) return;
    tasks.forEach(successor => {
      if (visited.has(successor.id)) return;
      if (successor.isPinned) return;
      if (successor.status === 'done' || (successor.status as string) === 'cancelled') return;
      if (!successor.predecessorIds?.includes(taskId)) return;
      const succStart = successor.startDate instanceof Date ? successor.startDate : new Date(successor.startDate as any);
      const succEnd = successor.endDate instanceof Date ? successor.endDate : new Date(successor.endDate as any);
      if (endDate > succStart) {
        const overlapDays = workingDaysBetween(succStart, endDate);
        const newSuccStart = addWorkingDays(succStart, overlapDays);
        const duration = workingDaysBetween(succStart, succEnd);
        const newSuccEnd = addWorkingDays(newSuccStart, duration);
        visited.add(successor.id);
        shifted.push(successor.title ?? successor.id);
        updateFn(successor.id, { startDate: newSuccStart, endDate: newSuccEnd });
        shift(successor.id, newSuccEnd, depth + 1);
      }
    });
  };

  shift(changedTaskId, newEndDate, 0);
  return shifted;
}
