import { Task, Project } from '../types';
import { addDays, format, startOfToday, isAfter } from 'date-fns';

function workingDaysBetween(start: Date, end: Date): number {
  if (isNaN(start.getTime()) || isNaN(end.getTime())) return 0;
  let count = 0;
  let current = new Date(start);
  let iterations = 0;
  while (current < end && iterations < 10000) {
    iterations++;
    const day = current.getDay();
    if (day !== 0 && day !== 6) count++;
    current = addDays(current, 1);
  }
  return count;
}

function addWorkingDays(start: Date, days: number): Date {
  if (days <= 0 || isNaN(days)) return start;
  let count = 0;
  let current = new Date(start);
  let iterations = 0;
  const safeDays = Math.min(Math.max(0, days), 3650);
  while (count < safeDays && iterations < 20000) {
    iterations++;
    current = addDays(current, 1);
    const day = current.getDay();
    if (day !== 0 && day !== 6) count++;
  }
  return current;
}

export interface PMOMetrics {
  // Schedule
  criticalPathIds: string[];
  projectedEndDate: Date;
  sv: number; // Schedule Variance
  spi: number; // Schedule Performance Index
  
  // Cost
  pv: number; // Planned Value
  ev: number; // Earned Value
  ac: number; // Actual Cost
  cv: number; // Cost Variance
  cpi: number; // Cost Performance Index
  bac: number; // Budget at Completion
  eac: number; // Estimate at Completion
  etc: number; // Estimate to Complete
  vac: number; // Variance at Completion
  burnRate: number;

  // Risk
  totalRiskExposure: number;
  avgRiskScore: number;

  // Performance
  onTimeRate: number;
  velocity: number;
  avgTaskDuration: number;
  tcpi: number; // To-Complete Performance Index
  workloadBalanceScore: number; // 0-100
  weeklyDemand: { week: string; demand: number; capacity: number }[];
  history: { date: string; pv: number; ev: number }[];
  throughput: number; // tasks per day
  hasCycles: boolean;

  // Task overrides (for rendering)
  taskCalcs: Record<string, {
    es: number; // Early Start
    ef: number; // Early Finish
    ls: number; // Late Start
    lf: number; // Late Finish
    tf: number; // Total Float
    ff: number; // Free Float
    isCritical: boolean;
    leveledStart?: number; // Suggested start to avoid resource clash
  }>;
}

export function calculatePMOMetrics(tasks: Task[], project: Project): PMOMetrics {
  const today = startOfToday();
  
  const toDate = (val: any) => {
    if (!val) return today;
    if (typeof val.toDate === 'function') return val.toDate();
    if (val instanceof Date) return isNaN(val.getTime()) ? today : val;
    if (typeof val === 'object' && 'seconds' in val) {
      const d = new Date(val.seconds * 1000);
      return isNaN(d.getTime()) ? today : d;
    }
    const parsed = new Date(val);
    return isNaN(parsed.getTime()) ? today : parsed;
  };

  const projectStart = toDate(project.startDate);
  
  const tasksWithDates = tasks.map(t => {
    const start = toDate(t.startDate);
    const end = toDate(t.endDate);
    const duration = Math.max(1, workingDaysBetween(start, end));
    return { ...t, start, end, duration };
  });

  // 1. Dependency Analysis & Topological Sort
  const adjacency = new Map<string, string[]>();
  const inDegree = new Map<string, number>();
  const idToTask = new Map(tasksWithDates.map(t => [t.id, t]));
  const seqToId = new Map(tasksWithDates.map(t => [String(t.sequenceNo || ''), t.id]));

  tasksWithDates.forEach(t => {
    inDegree.set(t.id, 0);
    adjacency.set(t.id, []);
  });

  tasksWithDates.forEach(t => {
    (t.predecessorIds || []).forEach(pId => {
      const predId = seqToId.get(String(pId)) || pId;
      if (adjacency.has(predId)) {
        adjacency.get(predId)!.push(t.id);
        inDegree.set(t.id, (inDegree.get(t.id) || 0) + 1);
      }
    });
  });

  const queue: string[] = [];
  inDegree.forEach((deg, id) => {
    if (deg === 0) queue.push(id);
  });

  const topoOrder: string[] = [];
  let topoIterations = 0;
  while (queue.length > 0 && topoIterations < 10000) {
    topoIterations++;
    const u = queue.shift()!;
    topoOrder.push(u);
    adjacency.get(u)?.forEach(v => {
      inDegree.set(v, inDegree.get(v)! - 1);
      if (inDegree.get(v) === 0) queue.push(v);
    });
  }

  const hasCycles = topoOrder.length < tasks.length;
  // If cycles exist, we fallback to simple sort for safety but flag it
  const processingOrder = hasCycles ? [...tasksWithDates].sort((a,b) => a.start.getTime() - b.start.getTime()).map(t => t.id) : topoOrder;

  const successorsMap = new Map<string, string[]>();
  tasksWithDates.forEach(t => successorsMap.set(t.id, []));
  tasksWithDates.forEach(t => {
    (t.predecessorIds || []).forEach(pId => {
      const predId = seqToId.get(String(pId)) || pId;
      if (successorsMap.has(predId)) successorsMap.get(predId)!.push(t.id);
    });
  });

  // 2. Schedule Calculations (CPM)
  const taskCalcs: PMOMetrics['taskCalcs'] = {};
  
  // Forward Pass
  processingOrder.forEach(id => {
    const t = idToTask.get(id);
    if (!t) return;

    const preds = (t.predecessorIds || []).map(pId => seqToId.get(String(pId)) || pId);
    let es = workingDaysBetween(projectStart, t.start);
    
    preds.forEach(pId => {
      const pCalc = taskCalcs[pId];
      if (pCalc) es = Math.max(es, pCalc.ef);
    });
    
    taskCalcs[t.id] = {
      es: Math.max(0, es),
      ef: Math.max(0, es) + t.duration,
      ls: 0,
      lf: 0,
      tf: 0,
      ff: 0,
      isCritical: false
    };
  });

  const projectDuration = Math.max(...Object.values(taskCalcs).map(c => c.ef), 1);

  // Backward Pass
  [...processingOrder].reverse().forEach(id => {
    const t = idToTask.get(id);
    if (!t) return;
    
    // Find successors using optimized map
    const succIds = successorsMap.get(id) || [];
    let lf = projectDuration;
    
    if (succIds.length > 0) {
      lf = Math.min(...succIds.map(sid => taskCalcs[sid]?.ls ?? projectDuration));
    }
    
    const calc = taskCalcs[t.id];
    if (calc) {
      calc.lf = lf;
      calc.ls = lf - t.duration;
      calc.tf = calc.ls - calc.es;
    }
  });

  // Resource Leveling Pass (Heuristic: push tasks if resource is busy)
  const resourceAvail = new Map<string, number>();
  processingOrder.forEach(id => {
    const t = idToTask.get(id);
    if (!t) return;
    const res = t.assigneeId || 'Unassigned';
    const currentTaskStart = taskCalcs[t.id].es;
    const avail = resourceAvail.get(res) || 0;
    
    const leveledStart = Math.max(currentTaskStart, avail);
    taskCalcs[t.id].leveledStart = leveledStart;
    resourceAvail.set(res, leveledStart + t.duration);
  });

  // Free Float and Critical Path
  tasksWithDates.forEach(t => {
    const calc = taskCalcs[t.id];
    if (!calc) return;
    const succIds = successorsMap.get(t.id) || [];
    if (succIds.length > 0) {
      const minSuccEs = Math.min(...succIds.map(sid => taskCalcs[sid]?.es ?? projectDuration));
      calc.ff = Math.max(0, minSuccEs - calc.ef);
    } else {
      calc.ff = Math.max(0, projectDuration - calc.ef);
    }
    if (calc.tf <= 0.1) calc.isCritical = true;
  });

  const criticalPathIds = tasksWithDates.filter(t => taskCalcs[t.id]?.isCritical).map(t => t.id);

  // 3. EVM Calculations
  let totalPV = 0;
  let totalEV = 0;
  let totalAC = 0;
  let totalBAC = project.budget || 0;
  
  tasks.forEach(t => {
    const budget = t.estimatedCost || (totalBAC / Math.max(1, tasks.length));
    const start = toDate(t.startDate);
    const end = toDate(t.endDate);
    const duration = Math.max(1, workingDaysBetween(start, end));
    const elapsed = Math.max(0, Math.min(duration, workingDaysBetween(start, today)));
    
    const taskPV = budget * (elapsed / duration);
    const taskEV = budget * ((t.progress || 0) / 100);
    const taskAC = t.actualCost || 0;
    
    totalPV += taskPV;
    totalEV += taskEV;
    totalAC += taskAC;
  });

  const spi = totalPV > 0 ? totalEV / totalPV : 1;
  const cpi = totalAC > 0 ? totalEV / totalAC : 1;
  const eac = cpi > 0 ? totalBAC / cpi : totalBAC;
  const etc = Math.max(0, eac - totalAC);
  const vac = totalBAC - eac;

  // TCPI: (BAC - EV) / (BAC - AC)
  const tcpi = (totalBAC - totalAC) > 0 ? (totalBAC - totalEV) / (totalBAC - totalAC) : 1;

  // 4. Resource & Workload balance
  const resources = tasks.reduce((acc, t) => {
    const res = t.assigneeId || 'Unassigned';
    acc[res] = (acc[res] || 0) + 1;
    return acc;
  }, {} as Record<string, number>);

  const resourceCounts = Object.values(resources);
  const avgTasks = resourceCounts.length > 0 ? tasks.length / resourceCounts.length : 0;
  // Simple variance score
  const variance = resourceCounts.reduce((acc, c) => acc + Math.pow(c - avgTasks, 2), 0) / Math.max(1, resourceCounts.length);
  const workloadBalanceScore = Math.max(0, 100 - (variance * 10));

  // 5. Performance Metrics
  const completedTasks = tasks.filter(t => t.status === 'done');
  const onTimeTasks = completedTasks.filter(t => {
    const end = toDate(t.endDate);
    return !isAfter(today, end);
  });
  
  const onTimeRate = completedTasks.length > 0 ? (onTimeTasks.length / completedTasks.length) * 100 : 100;
  const elapsedDays = Math.max(1, workingDaysBetween(projectStart, today));
  const velocity = (completedTasks.length / elapsedDays) * 7;
  const avgTaskDuration = tasks.length > 0 
    ? tasks.reduce((acc, t) => acc + Math.max(0, workingDaysBetween(toDate(t.startDate), toDate(t.endDate))), 0) / tasks.length 
    : 0;

  const remainingTasks = Math.max(0, tasks.length - completedTasks.length);
  const daysToComplete = velocity > 0.01 ? (remainingTasks / velocity) * 7 : 0;
  const projectedEndDate = addDays(today, Math.round(daysToComplete));

  // Weekly Demand (last 4 weeks and next 4 weeks)
  const weeklyDemand: PMOMetrics['weeklyDemand'] = [];
  for (let i = -2; i <= 4; i++) {
    const weekStart = addDays(today, i * 7);
    const weekEnd = addDays(weekStart, 7);
    const demand = tasksWithDates.filter(t => {
      const ts = t.start;
      const te = t.end;
      return (ts < weekEnd && te > weekStart);
    }).length;
    weeklyDemand.push({
      week: `W${i >= 0 ? '+' : ''}${i}`,
      demand,
      capacity: Math.max(1, Object.keys(resources).length) * 3 // Assume 3 tasks per dev/week cap
    });
  }

  // History for charts
  const history: PMOMetrics['history'] = [];
  for (let i = 8; i >= 0; i--) {
    const pointDate = addDays(today, -i * 7);
    let histPV = 0;
    let histEV = 0;
    
    tasksWithDates.forEach(t => {
      const budget = t.estimatedCost || (totalBAC / Math.max(1, tasks.length));
      const s = t.start;
      const e = t.end;
      const dur = t.duration;
      
      // PV at that point in time
      const elapsed = Math.max(0, Math.min(dur, workingDaysBetween(s, pointDate)));
      histPV += budget * (elapsed / dur);
      
      // EV (Estimation based on today's progress vs completion date)
      if (t.status === 'done' && !isAfter(pointDate, e)) {
        histEV += budget;
      } else if (t.status === 'in_progress' && !isAfter(pointDate, s)) {
        const pElapsed = Math.max(0, Math.min(dur, workingDaysBetween(s, pointDate)));
        histEV += budget * (pElapsed / dur) * (t.progress / 100);
      }
    });

    history.push({
      date: format(pointDate, 'MMM dd'),
      pv: histPV,
      ev: histEV
    });
  }

  // Risk
  let totalEMV = 0;
  let totalRiskScore = 0;
  tasks.forEach(t => {
    const score = (t.riskProbability || 0) * (t.riskImpact || 0);
    const emv = (t.riskProbability || 0) / 100 * (t.riskCost || t.estimatedCost || 0);
    totalEMV += emv;
    totalRiskScore += score;
  });

  return {
    criticalPathIds,
    hasCycles,
    projectedEndDate: projectedEndDate instanceof Date && !isNaN(projectedEndDate.getTime()) ? projectedEndDate : today,
    sv: isFinite(totalEV - totalPV) ? totalEV - totalPV : 0,
    spi: isFinite(spi) ? spi : 1,
    pv: isFinite(totalPV) ? totalPV : 0,
    ev: isFinite(totalEV) ? totalEV : 0,
    ac: isFinite(totalAC) ? totalAC : 0,
    cv: isFinite(totalEV - totalAC) ? totalEV - totalAC : 0,
    cpi: isFinite(cpi) ? cpi : 1,
    bac: isFinite(totalBAC) ? totalBAC : 0,
    eac: isFinite(eac) ? eac : totalBAC,
    etc: isFinite(etc) ? etc : 0,
    vac: isFinite(vac) ? vac : 0,
    burnRate: isFinite(totalAC / (elapsedDays || 1)) ? totalAC / (elapsedDays || 1) : 0,
    totalRiskExposure: isFinite(totalEMV) ? totalEMV : 0,
    avgRiskScore: isFinite(totalRiskScore / Math.max(1, tasks.length)) ? totalRiskScore / Math.max(1, tasks.length) : 0,
    onTimeRate: isFinite(onTimeRate) ? onTimeRate : 100,
    velocity: isFinite(velocity) ? velocity : 0,
    avgTaskDuration: isFinite(avgTaskDuration) ? avgTaskDuration : 0,
    tcpi: isFinite(tcpi) ? tcpi : 1,
    workloadBalanceScore: isFinite(workloadBalanceScore) ? workloadBalanceScore : 100,
    weeklyDemand,
    history,
    throughput: completedTasks.length / Math.max(1, elapsedDays),
    taskCalcs
  };
}

