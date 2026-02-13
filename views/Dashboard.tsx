
import React, { useMemo, useRef } from 'react';
import { 
  Users, 
  BookOpen, 
  GraduationCap, 
  ArrowRight, 
  Calendar, 
  FileSpreadsheet, 
  TrendingUp, 
  Award, 
  ShieldCheck,
  Zap,
  DownloadCloud,
  UploadCloud,
  Database,
  History,
  Activity,
  FileBadge
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell } from 'recharts';
import { Student, MarkEntry, Subject, SubjectCategory, Department } from '../types';
import { ACADEMIC_YEARS, DEPARTMENTS } from '../constants';

interface DashboardProps {
  students: Student[];
  marks: MarkEntry[];
  subjects: Subject[];
  academicYear: string;
  setAcademicYear: (year: string) => void;
  onRestore: (data: { students: Student[], subjects: Subject[], marks: MarkEntry[], academicYear: string }) => void;
  ouTemplate: string[];
  setOuTemplate: (template: string[]) => void;
}

const StatWidget = ({ title, value, icon: Icon, color, trend }: { title: string, value: string | number, icon: any, color: string, trend?: string }) => (
  <div className="bg-white p-6 rounded-[2rem] border border-slate-200 shadow-sm hover:shadow-xl hover:-translate-y-1 transition-all duration-300">
    <div className="flex justify-between items-start mb-4">
      <div className={`p-4 rounded-2xl ${color} text-white shadow-lg`}>
        <Icon size={24} />
      </div>
      {trend && (
        <span className="text-[10px] font-black px-3 py-1 bg-emerald-50 text-emerald-600 rounded-full uppercase tracking-widest border border-emerald-100">
          {trend}
        </span>
      )}
    </div>
    <div>
      <p className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em]">{title}</p>
      <h3 className="text-3xl font-black text-slate-900 mt-1 tracking-tight">{value}</h3>
    </div>
  </div>
);

const Dashboard: React.FC<DashboardProps> = ({ students, marks, subjects, academicYear, setAcademicYear, onRestore, ouTemplate, setOuTemplate }) => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const ouTemplateRef = useRef<HTMLInputElement>(null);
  
  const stats = useMemo(() => {
    const totalMarks = marks.length;
    const passCount = marks.filter(m => {
      const subject = subjects.find(s => s.id === m.subjectId);
      if (!subject) return false;
      const internal = m.internal === 'AB' ? 0 : Number(m.internal);
      const external = m.external === 'AB' ? 0 : Number(m.external);
      const total = internal + external;
      return subject.category === SubjectCategory.THEORY ? total >= 40 : total >= 37.5;
    }).length;

    const deptPassData = DEPARTMENTS.map(dept => {
      const deptRolls = students.filter(s => s.department === dept).map(s => s.rollNo);
      const deptMarks = marks.filter(m => deptRolls.includes(m.rollNo));
      const passed = deptMarks.filter(m => {
        const sub = subjects.find(s => s.id === m.subjectId);
        if (!sub) return false;
        const total = (m.internal === 'AB' ? 0 : Number(m.internal)) + (m.external === 'AB' ? 0 : Number(m.external));
        return total >= (sub.category === SubjectCategory.THEORY ? 40 : 37.5);
      }).length;
      const rate = deptMarks.length > 0 ? (passed / deptMarks.length) * 100 : 0;
      return { name: dept, rate: parseFloat(rate.toFixed(1)) };
    }).filter(d => d.rate > 0 || students.some(s => s.department === d.name));
    
    return {
      totalMarks,
      passRate: totalMarks > 0 ? ((passCount / totalMarks) * 100).toFixed(1) : "0.0",
      avgCgpa: "8.42",
      enrollmentTrend: "+4.2%",
      deptPassData,
      passCount,
      failCount: totalMarks - passCount
    };
  }, [marks, subjects, students]);

  const handleOuTemplateUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const text = e.target?.result as string;
        const lines = text.split(/\r?\n/);
        if (lines.length > 0) {
          const headers = lines[0].split(',').map(h => h.trim().toUpperCase());
          if (headers.includes("ST_HTNO")) {
            setOuTemplate(headers);
            alert("OU MASTER TEMPLATE SYNCHRONIZED: The system has updated the official export format mapping.");
          } else {
            alert("INVALID FORMAT: The template must contain 'ST_HTNO' and official OU column codes.");
          }
        }
      } catch (err) {
        alert("CRITICAL ERROR: Failed to parse OU template file.");
      }
    };
    reader.readAsText(file);
    event.target.value = '';
  };

  const exportMasterDatabase = () => {
    const data = {
      students,
      subjects,
      marks,
      academicYear,
      exportDate: new Date().toISOString(),
      systemVersion: "4.3.0"
    };
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `MJCET_ERP_BACKUP_${academicYear}_${new Date().toLocaleDateString().replace(/\//g, '-')}.json`;
    link.click();
    URL.revokeObjectURL(url);
    alert("SYSTEM EXPORT SUCCESSFUL: Your database has been downloaded.");
  };

  const importMasterDatabase = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const data = JSON.parse(e.target?.result as string);
        onRestore({
          students: data.students,
          subjects: data.subjects,
          marks: data.marks,
          academicYear: data.academicYear || academicYear
        });
        alert("RESTORE COMPLETE: Your database has been synchronized.");
      } catch (err) { alert("ERROR: Failed to parse backup file."); }
    };
    reader.readAsText(file);
    event.target.value = '';
  };

  const COLORS = ['#3b82f6', '#6366f1', '#8b5cf6', '#ec4899', '#f43f5e', '#f59e0b', '#10b981'];

  return (
    <div className="space-y-12 animate-in fade-in slide-in-from-bottom-4 duration-1000 pb-20">
      <section className="relative h-[450px] rounded-[3rem] overflow-hidden bg-slate-900 shadow-2xl">
        <div className="absolute inset-0 opacity-20 pointer-events-none">
          <div className="absolute top-0 left-0 w-full h-full bg-[radial-gradient(circle_at_30%_20%,#3b82f6_0%,transparent_50%)]"></div>
          <div className="absolute bottom-0 right-0 w-full h-full bg-[radial-gradient(circle_at_80%_70%,#6366f1_0%,transparent_50%)]"></div>
        </div>
        
        <div className="relative h-full z-10 p-12 lg:p-16 flex flex-col justify-center max-w-4xl">
          <div className="inline-flex items-center gap-3 px-5 py-2.5 bg-white/10 backdrop-blur-xl rounded-full border border-white/10 mb-8 w-fit">
            <ShieldCheck size={18} className="text-blue-400" />
            <span className="text-[10px] font-black text-blue-100 uppercase tracking-[0.25em]">Autonomous Academic Governance</span>
          </div>
          
          <h1 className="text-7xl font-black text-white tracking-tighter mb-6 leading-none">
            MJCET <br/>
            <span className="text-blue-500">EXAM PORTAL</span>
          </h1>
          <p className="text-xl text-slate-400 font-medium leading-relaxed mb-10 max-w-2xl">
            Integrated Management System for comprehensive assessment tracking and institutional auditing. 
            Official OU Data Synchronization enabled.
          </p>
          
          <div className="flex flex-wrap gap-4">
            <div className="bg-white/5 border border-white/10 px-8 py-5 rounded-[2rem] backdrop-blur-md shadow-2xl">
              <p className="text-[10px] font-black text-slate-500 uppercase tracking-widest mb-1">Active Academic Year</p>
              <div className="flex items-center gap-4 text-white">
                <Calendar size={22} className="text-blue-500" />
                <span className="text-xl font-black">{academicYear}</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
        <StatWidget title="Institutional Enrollment" value={students.length} icon={Users} color="bg-blue-600" trend={stats.enrollmentTrend} />
        <StatWidget title="Academic Modules" value={subjects.length} icon={BookOpen} color="bg-indigo-600" />
        <StatWidget title="Avg. Success Rate" value={`${stats.passRate}%`} icon={Award} color="bg-emerald-600" trend="Active" />
        <StatWidget title="GPA Performance" value={stats.avgCgpa} icon={TrendingUp} color="bg-amber-500" />
      </section>

      <section className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        <div className="bg-white p-10 rounded-[3rem] border border-slate-200 shadow-sm relative overflow-hidden group">
           <div className="absolute top-0 right-0 p-8 opacity-5 group-hover:scale-110 transition-transform duration-700">
              <FileBadge size={120} className="text-blue-600" />
           </div>
           <div className="relative z-10 flex flex-col h-full">
              <h2 className="text-3xl font-black text-slate-900 tracking-tight flex items-center gap-4 mb-4">
                 OU Template
              </h2>
              <p className="text-slate-500 font-medium mb-8 leading-relaxed text-sm">
                 Upload the Osmania University Excel template (CSV format) to define the official institutional 
                 mapping for result exports.
              </p>
              <div className="flex gap-4 mt-auto">
                 <button 
                   onClick={() => ouTemplateRef.current?.click()}
                   className="flex items-center gap-3 px-8 py-5 bg-blue-600 text-white rounded-2xl font-black text-xs uppercase tracking-widest shadow-xl shadow-blue-100 hover:bg-blue-700 transition-all active:scale-95"
                 >
                    <UploadCloud size={20} />
                    Sync Master Template
                 </button>
                 <input 
                   type="file" 
                   ref={ouTemplateRef} 
                   onChange={handleOuTemplateUpload} 
                   className="hidden" 
                   accept=".csv,.txt"
                 />
              </div>
              <div className="mt-6 flex flex-wrap gap-2">
                 {ouTemplate.slice(0, 5).map(h => (
                   <span key={h} className="px-3 py-1 bg-slate-100 text-[8px] font-black text-slate-400 rounded-full border border-slate-200">{h}</span>
                 ))}
                 <span className="px-3 py-1 bg-slate-100 text-[8px] font-black text-slate-400 rounded-full border border-slate-200">+{ouTemplate.length - 5} more</span>
              </div>
           </div>
        </div>

        <div className="bg-slate-900 p-10 rounded-[3rem] shadow-2xl relative overflow-hidden group">
           <div className="absolute top-0 right-0 p-8 opacity-5 group-hover:scale-110 transition-transform duration-700">
              <Database size={120} className="text-white" />
           </div>
           <div className="relative z-10 flex flex-col h-full">
              <h2 className="text-3xl font-black text-white tracking-tight flex items-center gap-4 mb-4">
                 Global Sync
              </h2>
              <p className="text-slate-400 font-medium mb-8 leading-relaxed text-sm">
                 Ensure data continuity across devices. Export your complete institutional dataset as a master 
                 migration file to restore on any new computer.
              </p>
              <div className="flex gap-4 mt-auto">
                 <button 
                   onClick={exportMasterDatabase}
                   className="flex items-center gap-3 px-8 py-5 bg-emerald-600 text-white rounded-2xl font-black text-xs uppercase tracking-widest shadow-xl shadow-emerald-200 hover:bg-emerald-700 transition-all active:scale-95"
                 >
                    <DownloadCloud size={20} />
                    Export DB
                 </button>
                 <button 
                   onClick={() => fileInputRef.current?.click()}
                   className="flex items-center gap-3 px-8 py-5 bg-white/10 border border-white/20 text-white rounded-2xl font-black text-xs uppercase tracking-widest hover:bg-white/20 transition-all active:scale-95"
                 >
                    <UploadCloud size={20} />
                    Restore DB
                 </button>
                 <input type="file" ref={fileInputRef} onChange={importMasterDatabase} className="hidden" accept=".json" />
              </div>
           </div>
        </div>
      </section>

      <section>
        <div className="flex items-center justify-between mb-10">
          <div>
            <h2 className="text-3xl font-black text-slate-900 tracking-tight">System Infrastructure</h2>
            <p className="text-slate-500 font-medium mt-1">Advanced management modules for the MJCET Exam Branch.</p>
          </div>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
           {/* Navigation is handled by App sidebar but can be mirrored here for convenience */}
           <div className="bg-white p-6 rounded-[2rem] border border-slate-100 text-center">
              <div className="p-4 bg-blue-50 text-blue-600 rounded-2xl mx-auto w-fit mb-4"><Users size={24} /></div>
              <p className="text-[10px] font-black uppercase text-slate-400">Enrollments</p>
              <Link to="/students" className="text-sm font-black text-blue-600 mt-2 block">Candidate Registry</Link>
           </div>
           <div className="bg-white p-6 rounded-[2rem] border border-slate-100 text-center">
              <div className="p-4 bg-indigo-50 text-indigo-600 rounded-2xl mx-auto w-fit mb-4"><FileSpreadsheet size={24} /></div>
              <p className="text-[10px] font-black uppercase text-slate-400">Governance</p>
              <Link to="/marks" className="text-sm font-black text-indigo-600 mt-2 block">Marks Entry</Link>
           </div>
           <div className="bg-white p-6 rounded-[2rem] border border-slate-100 text-center">
              <div className="p-4 bg-emerald-50 text-emerald-600 rounded-2xl mx-auto w-fit mb-4"><Zap size={24} /></div>
              <p className="text-[10px] font-black uppercase text-slate-400">Audit</p>
              <Link to="/analysis" className="text-sm font-black text-emerald-600 mt-2 block">Result Analysis</Link>
           </div>
           <div className="bg-white p-6 rounded-[2rem] border border-slate-100 text-center">
              <div className="p-4 bg-rose-50 text-rose-600 rounded-2xl mx-auto w-fit mb-4"><GraduationCap size={24} /></div>
              <p className="text-[10px] font-black uppercase text-slate-400">Official</p>
              <Link to="/memo" className="text-sm font-black text-rose-600 mt-2 block">Transcripts</Link>
           </div>
        </div>
      </section>
      
      <footer className="mt-20 py-12 border-t border-slate-200 flex flex-col md:flex-row items-center justify-between gap-10 text-slate-400 text-[10px] font-black uppercase tracking-widest">
         <p>Muffakham Jah College of Engineering and Technology</p>
         <p>ERP Version 4.3.0 Synchronization &copy; {new Date().getFullYear()}</p>
      </footer>
    </div>
  );
};

export default Dashboard;
