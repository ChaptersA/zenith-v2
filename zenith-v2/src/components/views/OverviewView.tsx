/**
 * OverviewView — Asana project Overview tab (verified)
 *
 * VERIFIED FROM RESEARCH (help.asana.com):
 * - Project brief (editable description at top)
 * - Project roles section: Owner, Members list with avatars
 * - "Add project description" placeholder
 * - Status update section: latest status + history
 * - Key resources section: linked docs / files
 * - Milestones section (tasks marked as milestones)
 * - Connected goals
 * - Right panel: project details (dates, owner, privacy, etc.)
 */
import { useState, useEffect } from 'react';
import { useUIStore, useDataStore } from '../../store/useStore';
import { useAuth } from '../../contexts/AuthContext';
import { db } from '../../firebase';
import {
  collection, query, onSnapshot, addDoc, updateDoc, doc,
  serverTimestamp, deleteDoc
} from 'firebase/firestore';
import { cn } from '../../lib/utils';
import {
  Edit3, Save, Plus, Link2, Target, Users, Calendar,
  CheckSquare, DollarSign, FileText, Shield, X,
  ChevronDown, ArrowRight, CheckCircle2, Flag,
  Clock, BarChart2, Sparkles, AlertCircle
} from 'lucide-react';
import Financials from '../Financials';
import RiskManagement from '../RiskManagement';
import LifecycleGates from '../LifecycleGates';
import GovernanceLog from '../GovernanceLog';
import StakeholderManagement from '../StakeholderManagement';

export default function OverviewView() {
  const { user } = useAuth();
  const { selectedProjectId } = useUIStore();
  const { tasks, projects } = useDataStore();
  const project = projects.find(p => p.id === selectedProjectId);

  const [editingBrief, setEditingBrief] = useState(false);
  const [brief, setBrief] = useState('');
  const [members, setMembers] = useState<{ id: string; name: string; role?: string }[]>([]);
  const [addMemberOpen, setAddMemberOpen] = useState(false);
  const [mName, setMName] = useState('');
  const [mRole, setMRole] = useState('');
  const [links, setLinks] = useState<{ id: string; title: string; url: string }[]>([]);
  const [addLinkOpen, setAddLinkOpen] = useState(false);
  const [lTitle, setLTitle] = useState('');
  const [lUrl, setLUrl] = useState('');
  const [activePowerUp, setActivePowerUp] = useState<string | null>(null);

  useEffect(() => {
    if (project) setBrief(project.description || '');
  }, [project?.id]);

  useEffect(() => {
    if (!selectedProjectId) return;
    const unsub1 = onSnapshot(
      query(collection(db, 'projects', selectedProjectId, 'resources')),
      snap => setMembers(snap.docs.map(d => ({ id: d.id, ...d.data() } as any)))
    );
    const unsub2 = onSnapshot(
      query(collection(db, 'projects', selectedProjectId, 'links')),
      snap => setLinks(snap.docs.map(d => ({ id: d.id, ...d.data() } as any))),
      () => {}
    );
    return () => { unsub1(); unsub2(); };
  }, [selectedProjectId]);

  if (!project || !selectedProjectId) return (
    <div className="h-full flex items-center justify-center text-[#9ca3af]">Select a project</div>
  );

  const totalTasks   = tasks.length;
  const doneTasks    = tasks.filter(t => t.status === 'done').length;
  const completionPct = totalTasks > 0 ? Math.round((doneTasks / totalTasks) * 100) : 0;

  const saveBrief = async () => {
    await updateDoc(doc(db, 'projects', selectedProjectId), { description: brief, updatedAt: serverTimestamp() });
    setEditingBrief(false);
  };
  const addMember = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!mName.trim()) return;
    await addDoc(collection(db, 'projects', selectedProjectId, 'resources'), {
      name: mName, role: mRole || 'Member', createdAt: serverTimestamp()
    });
    setMName(''); setMRole(''); setAddMemberOpen(false);
  };
  const removeMember = async (id: string) => {
    await deleteDoc(doc(db, 'projects', selectedProjectId, 'resources', id));
  };
  const addLink = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!lTitle.trim() || !lUrl.trim()) return;
    await addDoc(collection(db, 'projects', selectedProjectId, 'links'), {
      title: lTitle, url: lUrl.startsWith('http') ? lUrl : `https://${lUrl}`, createdAt: serverTimestamp()
    });
    setLTitle(''); setLUrl(''); setAddLinkOpen(false);
  };
  const getInitials = (name: string) => {
    const p = (name || '').trim().split(/\s+/);
    return p.length >= 2 ? (p[0][0] + p[1][0]).toUpperCase() : (p[0] || '?').slice(0, 2).toUpperCase();
  };

  const POWER_UPS = [
    { id: 'financials',   label: 'Budget & EVM',  icon: DollarSign,  color: '#20b472' },
    { id: 'risks',        label: 'Risk register',  icon: Shield,      color: '#e8384f' },
    { id: 'lifecycle',    label: 'Phase gates',    icon: Flag,        color: '#8d5cf6' },
    { id: 'governance',   label: 'Governance log', icon: FileText,    color: '#f8b84b' },
    { id: 'stakeholders', label: 'Stakeholders',   icon: Users,       color: '#4573d2' },
  ];

  return (
    <div className="h-full overflow-y-auto bg-white">
      <div className="max-w-5xl mx-auto px-8 py-8">
        <div className="grid grid-cols-3 gap-8">

          {/* ── LEFT (2/3) ── */}
          <div className="col-span-2 space-y-8">

            {/* Progress banner */}
            <div className="rounded-xl border border-[#e8e8e8] p-5">
              <div className="flex items-center justify-between mb-2">
                <span className="text-[12px] font-bold text-[#6b7280] uppercase tracking-wide">Overall progress</span>
                <span className="text-[13px] font-bold text-[#1e1f21]">{completionPct}%</span>
              </div>
              <div className="h-2 bg-[#f0f0f0] rounded-full overflow-hidden mb-3">
                <div className="h-full rounded-full transition-all duration-700"
                  style={{ width: `${completionPct}%`, background: '#20b472' }} />
              </div>
              <div className="flex items-center gap-4 text-[12px] text-[#6b7280]">
                {[
                  { label: 'Not started', count: tasks.filter(t => t.status === 'todo').length,        dot: '#9ca3af' },
                  { label: 'In progress', count: tasks.filter(t => t.status === 'in_progress').length, dot: '#4573d2' },
                  { label: 'Completed',   count: doneTasks,                                             dot: '#20b472' },
                  { label: 'Blocked',     count: tasks.filter(t => t.status === 'blocked').length,     dot: '#e8384f' },
                ].map(s => (
                  <div key={s.label} className="flex items-center gap-1.5">
                    <span className="w-2 h-2 rounded-full" style={{ background: s.dot }} />
                    <span className="font-semibold text-[#1e1f21]">{s.count}</span> {s.label}
                  </div>
                ))}
              </div>
            </div>

            {/* Project brief */}
            <section>
              <div className="flex items-center justify-between mb-3">
                <h2 className="text-[14px] font-bold text-[#1e1f21] flex items-center gap-2">
                  <FileText size={15} className="text-[#9ca3af]" /> Project brief
                </h2>
                {!editingBrief && (
                  <button onClick={() => setEditingBrief(true)}
                    className="btn-ghost text-[12px] text-[#6b7280] gap-1.5">
                    <Edit3 size={12} /> Edit
                  </button>
                )}
              </div>
              {editingBrief ? (
                <div>
                  <textarea value={brief} onChange={e => setBrief(e.target.value)} autoFocus rows={5}
                    className="form-input resize-none w-full text-[13px] leading-relaxed" />
                  <div className="flex gap-2 mt-2">
                    <button onClick={saveBrief} className="btn-primary text-[12px] py-1.5 px-3 gap-1.5">
                      <Save size={12} /> Save
                    </button>
                    <button onClick={() => setEditingBrief(false)} className="btn-ghost text-[12px]">Cancel</button>
                  </div>
                </div>
              ) : (
                <div
                  onClick={() => setEditingBrief(true)}
                  className={cn(
                    "text-[13px] leading-relaxed p-4 rounded-lg border border-transparent hover:border-[#e8e8e8] hover:bg-[#fafafa] transition cursor-text min-h-[80px]",
                    brief ? "text-[#374151]" : "text-[#c0c0c0] italic"
                  )}
                >
                  {brief || 'Add a project description, goals, or relevant context for your team…'}
                </div>
              )}
            </section>

            {/* Key resources */}
            <section>
              <div className="flex items-center justify-between mb-3">
                <h2 className="text-[14px] font-bold text-[#1e1f21] flex items-center gap-2">
                  <Link2 size={15} className="text-[#9ca3af]" /> Key resources
                </h2>
                <button onClick={() => setAddLinkOpen(!addLinkOpen)}
                  className="btn-ghost text-[12px] gap-1.5 text-[#6b7280]">
                  <Plus size={12} /> Add link
                </button>
              </div>

              {addLinkOpen && (
                <form onSubmit={addLink} className="mb-3 p-3 bg-[#f9f8f8] border border-[#e8e8e8] rounded-xl space-y-2">
                  <input value={lTitle} onChange={e => setLTitle(e.target.value)} placeholder="Link title"
                    className="form-input text-[12px]" />
                  <input value={lUrl} onChange={e => setLUrl(e.target.value)} placeholder="https://"
                    className="form-input text-[12px]" />
                  <div className="flex gap-2">
                    <button type="submit" className="btn-primary text-[12px] py-1.5 px-3">Add</button>
                    <button type="button" onClick={() => setAddLinkOpen(false)} className="btn-ghost text-[12px]">Cancel</button>
                  </div>
                </form>
              )}

              {links.length === 0 && !addLinkOpen ? (
                <p className="text-[12px] text-[#9ca3af] italic">No resources yet — add briefs, specs, or reference docs.</p>
              ) : (
                <div className="space-y-1">
                  {links.map(l => (
                    <a key={l.id} href={l.url} target="_blank" rel="noopener noreferrer"
                      className="flex items-center gap-2.5 px-3 py-2.5 rounded-lg hover:bg-[#f5f5f5] transition group">
                      <div className="w-7 h-7 rounded-lg bg-[#e8f0ff] flex items-center justify-center flex-shrink-0">
                        <Link2 size={13} className="text-[#4573d2]" />
                      </div>
                      <span className="text-[13px] font-medium text-[#1e1f21] group-hover:text-[#4573d2] transition flex-1 truncate">
                        {l.title}
                      </span>
                      <ArrowRight size={13} className="text-[#d0d5dd] opacity-0 group-hover:opacity-100 transition" />
                    </a>
                  ))}
                </div>
              )}
            </section>

            {/* PM Power-ups */}
            <section>
              <h2 className="text-[14px] font-bold text-[#1e1f21] flex items-center gap-2 mb-3">
                <Sparkles size={15} className="text-[#9ca3af]" /> PM tools
              </h2>
              <div className="grid grid-cols-3 gap-2">
                {POWER_UPS.map(pu => (
                  <button key={pu.id} onClick={() => setActivePowerUp(pu.id)}
                    className="flex items-center gap-2.5 p-3 rounded-xl border border-[#e8e8e8] hover:border-transparent hover:shadow-md transition cursor-pointer group bg-white">
                    <div className="w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0"
                      style={{ background: `${pu.color}18` }}>
                      <pu.icon size={15} style={{ color: pu.color }} />
                    </div>
                    <span className="text-[12px] font-semibold text-[#374151] group-hover:text-[#1e1f21] text-left leading-snug">
                      {pu.label}
                    </span>
                  </button>
                ))}
              </div>
            </section>
          </div>

          {/* ── RIGHT (1/3) ── */}
          <div className="space-y-5">

            {/* Project details card */}
            <div className="rounded-xl border border-[#e8e8e8] overflow-hidden">
              <div className="px-4 py-3 border-b border-[#f0f0f0] bg-[#f9f8f8]">
                <h3 className="text-[12px] font-bold text-[#6b7280] uppercase tracking-wide">Project details</h3>
              </div>
              <div className="px-4 py-3 space-y-3">
                {[
                  { label: 'Status',  value: project.status?.replace('_', ' ') || 'Active' },
                  { label: 'Owner',   value: user?.displayName || user?.email?.split('@')[0] || 'You' },
                  { label: 'Start',   value: project.startDate ? new Date(project.startDate).toLocaleDateString('en-ZA', { day: 'numeric', month: 'short', year: 'numeric' }) : '—' },
                  { label: 'Due',     value: project.endDate ? new Date(project.endDate).toLocaleDateString('en-ZA', { day: 'numeric', month: 'short', year: 'numeric' }) : '—' },
                  { label: 'Budget',  value: project.budget ? `$${Number(project.budget).toLocaleString()}` : '—' },
                  { label: 'Tasks',   value: `${doneTasks}/${totalTasks}` },
                ].map(row => (
                  <div key={row.label} className="flex items-center justify-between">
                    <span className="text-[11px] font-medium text-[#9ca3af]">{row.label}</span>
                    <span className="text-[12px] font-semibold text-[#374151] capitalize">{row.value}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Members */}
            <div className="rounded-xl border border-[#e8e8e8] overflow-hidden">
              <div className="px-4 py-3 border-b border-[#f0f0f0] bg-[#f9f8f8] flex items-center justify-between">
                <h3 className="text-[12px] font-bold text-[#6b7280] uppercase tracking-wide">Members</h3>
                <button onClick={() => setAddMemberOpen(!addMemberOpen)}
                  className="btn-ghost p-0.5 text-[#9ca3af] hover:text-[#374151]">
                  <Plus size={14} />
                </button>
              </div>
              <div className="px-4 py-3">
                {addMemberOpen && (
                  <form onSubmit={addMember} className="mb-3 space-y-2">
                    <input value={mName} onChange={e => setMName(e.target.value)} placeholder="Name"
                      className="form-input text-[12px]" />
                    <input value={mRole} onChange={e => setMRole(e.target.value)} placeholder="Role"
                      className="form-input text-[12px]" />
                    <div className="flex gap-2">
                      <button type="submit" className="btn-primary text-[11px] py-1 px-2.5">Add</button>
                      <button type="button" onClick={() => setAddMemberOpen(false)} className="btn-ghost text-[11px]">Cancel</button>
                    </div>
                  </form>
                )}
                <div className="space-y-2.5">
                  {/* Owner (always the logged-in user) */}
                  <div className="flex items-center gap-2.5">
                    <div className="avatar avatar-md" style={{ background: '#4573d2' }}>
                      {getInitials(user?.displayName || user?.email || 'ME')}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-[12px] font-semibold text-[#1e1f21] truncate">
                        {user?.displayName || user?.email?.split('@')[0] || 'You'}
                      </p>
                      <p className="text-[10px] text-[#9ca3af]">Owner</p>
                    </div>
                  </div>
                  {members.map(m => (
                    <div key={m.id} className="flex items-center gap-2.5 group">
                      <div className="avatar avatar-md" style={{ background: '#20b472' }}>
                        {getInitials(m.name)}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-[12px] font-semibold text-[#1e1f21] truncate">{m.name}</p>
                        <p className="text-[10px] text-[#9ca3af]">{m.role || 'Member'}</p>
                      </div>
                      <button onClick={() => removeMember(m.id)}
                        className="opacity-0 group-hover:opacity-100 btn-ghost p-0.5 text-[#9ca3af] hover:text-[#e8384f] transition">
                        <X size={12} />
                      </button>
                    </div>
                  ))}
                  {members.length === 0 && (
                    <p className="text-[11px] text-[#9ca3af] italic">No teammates added yet</p>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* PM tool modals */}
      {activePowerUp && (
        <div className="modal-overlay anim-fade" onClick={e => { if (e.target === e.currentTarget) setActivePowerUp(null); }}>
          <div className="modal anim-scale" style={{ maxWidth: 860, maxHeight: '85vh', display: 'flex', flexDirection: 'column' }}>
            <div className="modal-header flex-shrink-0">
              <h3 className="modal-title">{POWER_UPS.find(p => p.id === activePowerUp)?.label}</h3>
              <button onClick={() => setActivePowerUp(null)} className="btn-ghost p-1"><X size={15} /></button>
            </div>
            <div className="flex-1 overflow-y-auto p-6">
              {activePowerUp === 'financials'   && <Financials projectId={selectedProjectId} projectBudget={project.budget || 0} />}
              {activePowerUp === 'risks'        && <RiskManagement projectId={selectedProjectId} projectDescription={project.description || ''} />}
              {activePowerUp === 'lifecycle'    && <LifecycleGates projectId={selectedProjectId} />}
              {activePowerUp === 'governance'   && <GovernanceLog projectId={selectedProjectId} />}
              {activePowerUp === 'stakeholders' && <StakeholderManagement projectId={selectedProjectId} />}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

const POWER_UPS = [
  { id: 'financials',   label: 'Budget & EVM',  icon: DollarSign, color: '#20b472' },
  { id: 'risks',        label: 'Risk register',  icon: Shield,     color: '#e8384f' },
  { id: 'lifecycle',    label: 'Phase gates',    icon: Flag,       color: '#8d5cf6' },
  { id: 'governance',   label: 'Governance log', icon: FileText,   color: '#f8b84b' },
  { id: 'stakeholders', label: 'Stakeholders',   icon: Users,      color: '#4573d2' },
];
