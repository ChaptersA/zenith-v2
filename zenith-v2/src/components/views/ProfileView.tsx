import { useState, useEffect } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import { useUIStore, useDataStore } from '../../store/useStore';
import { db } from '../../firebase';
import { collection, query, onSnapshot, doc, getDoc, updateDoc, setDoc, serverTimestamp } from 'firebase/firestore';
import { 
  User, 
  MapPin, 
  Briefcase, 
  Building, 
  FileText, 
  Plus, 
  CheckCircle2, 
  Users, 
  Target, 
  Camera, 
  Edit2, 
  Settings, 
  X,
  Lock,
  Calendar,
  Save,
  Clock
} from 'lucide-react';
import { cn } from '../../lib/utils';

interface UserProfile {
  jobTitle: string;
  department: string;
  aboutMe: string;
  outOfOffice: boolean;
  avatarColor: string;
}

export default function ProfileView() {
  const { user } = useAuth();
  const { theme, selectedProjectId } = useUIStore();
  const { tasks } = useDataStore();

  const [profile, setProfile] = useState<UserProfile>({
    jobTitle: 'Principal Project Architect',
    department: 'Strategic Expansion',
    aboutMe: 'Managing Zenith workspace deliveries with a key focus on high-fidelity, real-time sync systems and responsive UI models.',
    outOfOffice: false,
    avatarColor: 'bg-rose-500 shadow-rose-500/20'
  });

  const [isEditing, setIsEditing] = useState(false);
  const [jobTitleInput, setJobTitleInput] = useState(profile.jobTitle);
  const [deptInput, setDeptInput] = useState(profile.department);
  const [aboutInput, setAboutInput] = useState(profile.aboutMe);
  
  // Collaborators loaded standardly
  const [collaborators, setCollaborators] = useState<{ id: string; name: string; role?: string }[]>([]);

  const userName = user?.displayName || 'Apiwe Sahluko';
  const userInitials = () => {
    const parts = userName.trim().split(/\s+/);
    if (parts.length >= 2) return (parts[0][0] + parts[1][0]).toUpperCase();
    return parts[0].slice(0, 2).toUpperCase();
  };

  // Sync user profile settings with Firestore or keep elegant fallback
  useEffect(() => {
    if (!user) return;
    const profileRef = doc(db, 'users', user.uid);
    
    getDoc(profileRef).then((snap) => {
      if (snap.exists()) {
        const data = snap.data() as UserProfile;
        setProfile(data);
        setJobTitleInput(data.jobTitle);
        setDeptInput(data.department);
        setAboutInput(data.aboutMe);
      } else {
        // Initialize with default template matches
        setDoc(profileRef, profile);
      }
    }).catch(err => {
      console.warn("Could not sync profile with Firestore. Using persistent memory cascade:", err);
    });
  }, [user]);

  // Load project collaborators dynamically
  useEffect(() => {
    if (!selectedProjectId) return;
    const q = query(collection(db, 'projects', selectedProjectId, 'resources'));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      setCollaborators(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as any)));
    }, (error) => {
      console.error("Collaborators profiling error:", error);
    });
    return unsubscribe;
  }, [selectedProjectId]);

  // Save changes to Firestore
  const handleSaveChanges = async () => {
    if (!user) return;
    const nextProfile = {
      ...profile,
      jobTitle: jobTitleInput,
      department: deptInput,
      aboutMe: aboutInput
    };
    
    setProfile(nextProfile);
    setIsEditing(false);

    try {
      await setDoc(doc(db, 'users', user.uid), nextProfile, { merge: true });
    } catch (err) {
      console.error("Failed to persist profile configuration:", err);
    }
  };

  const toggleOutOfOffice = async () => {
    if (!user) return;
    const nextOOO = !profile.outOfOffice;
    const nextProfile = { ...profile, outOfOffice: nextOOO };
    setProfile(nextProfile);
    
    try {
      await setDoc(doc(db, 'users', user.uid), { outOfOffice: nextOOO }, { merge: true });
    } catch (err) {
      console.error("OOO persist error:", err);
    }
  };

  const handleToggleTaskStatus = async (task: any) => {
    if (!selectedProjectId) return;
    const nextStatus = task.status === 'done' ? 'todo' : 'done';
    const nextProgress = task.status === 'done' ? 0 : 100;
    try {
      const taskRef = doc(db, 'projects', selectedProjectId, 'tasks', task.id);
      await updateDoc(taskRef, {
        status: nextStatus,
        progress: nextProgress,
        updatedAt: serverTimestamp()
      });
    } catch (err) {
      console.error("Error toggling task completion in ProfileView:", err);
    }
  };

  // Filter tasks belonging to current user
  const userTasks = tasks.slice(0, 5); // display subset simulating "my tasks" in profile

  return (
    <div className="flex flex-col h-full bg-[#f9f9fa] dark:bg-zinc-950 overflow-y-auto no-scrollbar pb-16">
      
      {/* Profile Top Hero Banner */}
      <div className="h-32 bg-gradient-to-r from-rose-100 via-orange-50 to-indigo-100 dark:from-[#2e1d21] dark:via-zinc-900 dark:to-[#1a1f33] shrink-0 border-b border-zinc-200/50 dark:border-zinc-900/40" />

      {/* Profile Content Container */}
      <div className="px-6 md:px-10 max-w-7xl mx-auto w-full -mt-16 text-left relative z-10">
        
        {/* Profile Card Summary row */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 pb-6 border-b border-zinc-200/80 dark:border-zinc-850">
          
          <div className="flex flex-col sm:flex-row items-center sm:items-end gap-5">
            {/* Pink Avatar "AS" with Edit Camera badge overlapping like screenshot 4 */}
            <div className="relative group shrink-0 select-none">
              <div className="w-28 h-28 rounded-full bg-pink-100 text-pink-750 font-black text-3xl flex items-center justify-center border-4 border-white dark:border-zinc-950 shadow-xl transition transform hover:scale-102">
                {userInitials()}
              </div>
              <button 
                title="Edit visual avatar photo"
                className="absolute bottom-1 right-1 p-2 rounded-full bg-blue-600 text-white border-2 border-white dark:border-zinc-900 hover:bg-blue-700 pointer transition shadow-md"
              >
                <Camera size={14} className="stroke-[2.5]" />
              </button>
            </div>

            {/* Profile details text layout */}
            <div className="text-center sm:text-left">
              <div className="flex items-center justify-center sm:justify-start gap-2.5">
                <h1 className="text-2xl font-black text-zinc-900 dark:text-white tracking-tight">{userName}</h1>
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 shadow-md ring-2 ring-white dark:ring-zinc-950 animate-pulse" title="Active in workspace" />
              </div>

              {!isEditing ? (
                <div className="mt-2 space-y-1 font-semibold">
                  <div className="flex items-center justify-center sm:justify-start gap-1.5 text-xs text-zinc-550 dark:text-zinc-300">
                    <Briefcase size={12} className="text-zinc-400" />
                    <span>{profile.jobTitle || 'No job title set'}</span>
                  </div>
                  <div className="flex items-center justify-center sm:justify-start gap-1.5 text-xs text-zinc-455 dark:text-zinc-400">
                    <Building size={12} className="text-zinc-400" />
                    <span>{profile.department || 'No department configured'}</span>
                  </div>
                </div>
              ) : (
                <div className="mt-3 space-y-2 max-w-sm">
                  <input 
                    type="text" 
                    value={jobTitleInput}
                    onChange={e => setJobTitleInput(e.target.value)}
                    placeholder="Enter Job title..."
                    className="w-full bg-white dark:bg-zinc-900 text-xs px-3 py-1.5 rounded-lg border border-zinc-200 outline-none focus:border-indigo-500"
                  />
                  <input 
                    type="text" 
                    value={deptInput}
                    onChange={e => setDeptInput(e.target.value)}
                    placeholder="Enter Team or Dept..."
                    className="w-full bg-white dark:bg-zinc-900 text-xs px-3 py-1.5 rounded-lg border border-zinc-200 outline-none focus:border-indigo-500"
                  />
                </div>
              )}
            </div>
          </div>

          {/* Action Row buttons (Out of Office / Edit Profile options) */}
          <div className="flex items-center justify-center gap-2.5 shrink-0">
            <button 
              onClick={toggleOutOfOffice}
              className={cn(
                "px-4 py-2 border rounded-xl text-xs font-bold transition-all cursor-pointer shadow-3xs flex items-center gap-1.5",
                profile.outOfOffice 
                  ? "bg-rose-50 border-rose-200 text-rose-700 dark:bg-rose-950/20 dark:text-rose-400"
                  : "bg-white hover:bg-zinc-50 dark:bg-zinc-900 border-zinc-200 dark:border-zinc-805 text-zinc-650 dark:text-zinc-250"
              )}
            >
              <Clock size={12} />
              <span>{profile.outOfOffice ? 'Out of Office (OOO)' : 'Set out of office'}</span>
            </button>

            {!isEditing ? (
              <button 
                onClick={() => setIsEditing(true)}
                className="px-4 py-2 bg-zinc-900 hover:bg-zinc-800 dark:bg-white dark:hover:bg-zinc-100 text-white dark:text-zinc-950 rounded-xl text-xs font-black transition cursor-pointer shadow-md flex items-center gap-1.5"
              >
                <Edit2 size={12} className="stroke-[2.5]" />
                <span>Edit Profile</span>
              </button>
            ) : (
              <div className="flex items-center gap-1.5">
                <button 
                  onClick={() => setIsEditing(false)}
                  className="p-2 bg-zinc-100 hover:bg-zinc-250 dark:bg-zinc-800 text-zinc-500 rounded-xl cursor-pointer"
                >
                  <X size={13} />
                </button>
                <button 
                  onClick={handleSaveChanges}
                  className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-black flex items-center gap-1 cursor-pointer"
                >
                  <Save size={12} />
                  <span>Save changes</span>
                </button>
              </div>
            )}
          </div>

        </div>

        {/* Profile Main Body Layout (Grid alignment corresponding to screenshot 4) */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 mt-8">
          
          {/* LEFT SIDE: About me / My tasks locked widget */}
          <div className="lg:col-span-7 space-y-8">
            
            {/* About me widget */}
            <div className="bg-white dark:bg-zinc-900 border border-zinc-250/50 dark:border-zinc-850 p-6 rounded-[1.8rem] shadow-xs">
              <h3 className="text-xs font-black text-zinc-400 uppercase tracking-wider mb-3">About me</h3>
              {!isEditing ? (
                <p className="text-zinc-655 dark:text-zinc-300 text-xs font-semibold leading-relaxed">
                  {profile.aboutMe || "Click 'Edit Profile' to write a bio detailing your delivery specialties and skills."}
                </p>
              ) : (
                <textarea 
                  value={aboutInput}
                  onChange={e => setAboutInput(e.target.value)}
                  rows={3}
                  className="w-full bg-zinc-50 dark:bg-zinc-950 p-3 text-xs font-semibold rounded-xl border border-zinc-200 dark:border-zinc-850 resize-none outline-none focus:border-indigo-505"
                  placeholder="Insert bio summaries..."
                />
              )}
            </div>

            {/* My workspace tasks list table (Screenshot 4: My tasks block) */}
            <div className="bg-white dark:bg-zinc-900 border border-zinc-250/50 dark:border-zinc-850 rounded-[1.8rem] shadow-xs overflow-hidden">
              <div className="p-5 pb-3 border-b border-zinc-100 dark:border-zinc-800 flex items-center justify-between">
                <div className="flex items-center gap-1.5">
                  <h3 className="text-xs font-black text-[#111] dark:text-white uppercase tracking-wider">My tasks</h3>
                  <Lock size={11} className="text-zinc-400" />
                </div>
                <span className="text-[10px] font-black text-zinc-400 uppercase tracking-widest bg-zinc-50 dark:bg-zinc-800 px-2 py-0.5 rounded-full">Private checklist</span>
              </div>

              <div className="p-4">
                {userTasks.length === 0 ? (
                  <div className="py-8 text-center opacity-65 flex flex-col justify-center items-center">
                    <CheckCircle2 size={24} className="text-zinc-300 mb-1" />
                    <p className="text-xs font-bold text-zinc-400">All caught up!</p>
                  </div>
                ) : (
                  <div className="divide-y divide-zinc-100 dark:divide-zinc-850">
                    {userTasks.map(tk => (
                      <div key={tk.id} className="py-2.5 flex items-center justify-between gap-4">
                        <div className="flex items-center gap-3 truncate">
                          <button 
                            onClick={() => handleToggleTaskStatus(tk)}
                            className="focus:outline-none transition-transform active:scale-95 cursor-pointer"
                          >
                            <CheckCircle2 size={16} className={cn(
                              "transition-colors",
                              tk.status === 'done' ? "text-emerald-500 fill-emerald-500/20" : "text-zinc-300 hover:text-emerald-500 dark:text-zinc-700 dark:hover:text-emerald-400"
                            )} />
                          </button>
                          <span className={cn(
                            "text-xs font-semibold text-zinc-900 dark:text-white truncate max-w-[320px] transition-all",
                            tk.status === 'done' && "line-through text-zinc-400 dark:text-zinc-500 font-medium"
                          )}>{tk.title}</span>
                        </div>
                        <span className={cn(
                          "px-2 py-0.5 text-[9px] uppercase font-black tracking-wider rounded-lg shrink-0",
                          tk.priority === 'critical' || tk.priority === 'high' 
                            ? "bg-red-50 text-red-650 dark:bg-red-950/20 dark:text-red-400"
                            : "bg-zinc-100 text-zinc-500 dark:bg-zinc-800 dark:text-zinc-400"
                        )}>
                          {tk.priority}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

          </div>

          {/* RIGHT SIDE: Frequent collaborators / My goals checklist */}
          <div className="lg:col-span-5 space-y-8">
            
            {/* Frequent collaborators block: Green dot invite row */}
            <div className="bg-white dark:bg-zinc-900 border border-zinc-250/50 dark:border-zinc-850 p-6 rounded-[1.8rem] shadow-xs">
              <h3 className="text-xs font-black text-zinc-400 uppercase tracking-wider mb-4">Frequent collaborators</h3>
              
              <div className="flex flex-wrap gap-2.5">
                {/* Dashed "+ Invite Teammates" block matching Screenshot 4 */}
                <div className="w-10 h-10 rounded-full border-2 border-dashed border-zinc-300 dark:border-zinc-700 flex items-center justify-center text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-300 hover:border-zinc-400 dark:hover:border-zinc-600 cursor-pointer transition" title="Add Teammate">
                  <Plus size={14} className="stroke-[3]" />
                </div>

                {collaborators.map(member => (
                  <div 
                    key={member.id} 
                    className="w-10 h-10 rounded-full bg-emerald-600 text-white flex items-center justify-center font-black uppercase text-xs ring-2 ring-white hover:scale-105 transition duration-150 cursor-pointer border border-[#10b981]"
                    title={`${member.name} (${member.role || 'Teammate'})`}
                  >
                    {member.name.slice(0, 2).toUpperCase()}
                  </div>
                ))}

                {collaborators.length === 0 && (
                  <div className="w-10 h-10 rounded-full bg-indigo-600 text-white flex items-center justify-center font-black uppercase text-xs ring-2 ring-white border border-indigo-500 hover:scale-105 cursor-pointer transition shadow-3xs" title="99kevinsa@gmail.com">
                    KS
                  </div>
                )}
              </div>
            </div>

            {/* My goals progress checklist (Screenshot 4: My goals block) */}
            <div className="bg-white dark:bg-zinc-900 border border-zinc-250/50 dark:border-zinc-850 p-6 rounded-[1.8rem] shadow-xs">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-xs font-black text-zinc-400 uppercase tracking-wider">My goals</h3>
                <Target size={13} className="text-zinc-400" />
              </div>

              {/* Progress gauge bar */}
              <div className="mb-4">
                <div className="flex items-center justify-between text-[11px] font-black text-zinc-705 dark:text-zinc-200 mb-1">
                  <span>Workspace Goal Targets</span>
                  <span>75%</span>
                </div>
                <div className="h-2 w-full bg-zinc-100 dark:bg-zinc-800 rounded-full overflow-hidden">
                  <div className="h-full bg-gradient-to-r from-orange-555 to-rose-500 rounded-full" style={{ width: '75%' }} />
                </div>
              </div>

              {/* Static objectives checklist matching profile model */}
              <div className="space-y-3 font-semibold mt-6 text-zinc-755 dark:text-zinc-305 text-xs">
                <div className="flex items-center gap-2">
                  <CheckCircle2 size={13} className="text-emerald-555" />
                  <span>Analyze Zenith project models</span>
                </div>
                <div className="flex items-center gap-2">
                  <CheckCircle2 size={13} className="text-emerald-555" />
                  <span>Configure client-side persistence</span>
                </div>
                <div className="flex items-center gap-2 text-zinc-405">
                  <CheckCircle2 size={13} className="text-zinc-300 dark:text-zinc-800" />
                  <span className="line-through">Integrate Cloud status reporting rules</span>
                </div>
              </div>

              <button className="mt-6 w-full py-2.5 bg-zinc-50 hover:bg-zinc-100 dark:bg-zinc-805 dark:hover:bg-zinc-800 text-zinc-850 dark:text-zinc-200 text-xs font-black rounded-xl transition border border-zinc-205/40 flex items-center justify-center gap-1">
                <Plus size={12} className="stroke-[3]" />
                <span>Create goal</span>
              </button>
            </div>

          </div>

        </div>

      </div>

    </div>
  );
}
