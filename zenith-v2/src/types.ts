/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export interface Project {
  id: string;
  name: string;
  description: string;
  ownerId: string;
  status: 'active' | 'on_hold' | 'completed' | 'cancelled';
  healthStatus?: 'on_track' | 'at_risk' | 'off_track' | 'on_hold';
  lifecyclePhase?: 'initiation' | 'planning' | 'execution' | 'closure';
  budget?: number;
  currency?: string;
  managerName?: string;
  department?: string;
  startDate?: any;
  endDate?: any;
  clientSponsor?: string;
  createdAt: any; // Firestore Timestamp
  updatedAt: any;
}

export interface Lesson {
  id: string;
  projectId: string;
  title: string;
  description: string;
  category: string;
  impact: 'positive' | 'negative';
  createdAt: any;
}

export interface Benefit {
  id: string;
  projectId: string;
  description: string;
  targetValue: number;
  actualValue: number;
  kpi: string;
  status: 'pending' | 'achieved' | 'missed';
}

export interface GovernanceRecord {
  id: string;
  projectId: string;
  type: 'meeting' | 'decision';
  title: string;
  content: string;
  attendees?: string[];
  approver?: string;
  date: any;
}

export interface PhaseGate {
  id: string;
  projectId: string;
  phaseName: string;
  status: 'pending' | 'approved' | 'rejected';
  approvedBy?: string;
  approvedAt?: any;
}

export interface FinancialSnapshot {
  id: string;
  projectId: string;
  plannedValue: number;
  actualCost: number;
  earnedValue: number;
  date: any;
}

export interface Task {
  id: string;
  projectId: string;
  title: string;
  description: string;
  status: 'todo' | 'in_progress' | 'review' | 'done' | 'blocked';
  priority: 'low' | 'medium' | 'high' | 'critical';
  assigneeId?: string;
  sequenceNo?: string;
  startDate?: any;
  endDate?: any;
  parentId?: string;
  dependencies?: string[];
  estimatedCost?: number;
  actualCost?: number;
  progress: number;
  isMilestone?: boolean;
  isPinned?: boolean;
  predecessorIds?: string[];
  baselineStartDate?: any;
  baselineEndDate?: any;
  riskProbability?: number; // 0-100
  riskImpact?: number; // 1-5 scale
  riskCost?: number; // EMV calculation helper base
}

export interface Risk {
  id: string;
  projectId: string;
  title: string;
  impact: 1 | 2 | 3 | 4 | 5;
  probability: 1 | 2 | 3 | 4 | 5;
  mitigationPlan: string;
  status: 'identified' | 'mitigated' | 'occurred' | 'closed';
  category?: string;
  ownerId?: string;
}

export interface Stakeholder {
  id: string;
  projectId: string;
  name: string;
  role: string;
  influence: 'low' | 'medium' | 'high';
  interest: 'low' | 'medium' | 'high';
  contact: string;
}

export interface Resource {
  id: string;
  projectId: string;
  name: string;
  type: 'human' | 'material' | 'equipment';
  costRate?: number;
  unit?: string;
  availability?: number;
  role?: string;
  allocation?: number;
}

export interface ChangeRequest {
  id: string;
  projectId: string;
  title: string;
  description: string;
  reason: string;
  impactAssessment: string;
  status: 'draft' | 'submitted' | 'approved' | 'rejected';
  requestedBy: string;
  requestedAt: any;
}

export interface ProjectIssue {
  id: string;
  projectId: string;
  title: string;
  description: string;
  severity: 'low' | 'medium' | 'high' | 'critical';
  status: 'open' | 'investigating' | 'resolved' | 'closed';
  ownerId?: string;
  resolution?: string;
  category?: string;
  createdAt: any;
}

export interface QualityMetric {
  id: string;
  projectId: string;
  name: string;
  target: number;
  actual: number;
  unit: string;
  status: 'on_track' | 'at_risk' | 'warning' | 'failing';
  lastChecked: any;
}

export interface CommunicationChannel {
  id: string;
  projectId: string;
  stakeholderGroup: string;
  information: string;
  frequency: string;
  method: string;
  owner: string;
}

export interface ProcurementItem {
  id: string;
  projectId: string;
  item: string;
  vendor: string;
  status: 'identified' | 'rfp_sent' | 'negotiating' | 'contracted' | 'ordered' | 'shipped' | 'delivered' | 'pending';
  estimatedCost: number;
  actualCost?: number;
  expectedDate?: any;
}
