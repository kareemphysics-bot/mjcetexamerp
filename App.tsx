
import React, { useState, useEffect, useCallback } from 'react';
import { HashRouter as Router, Routes, Route, Link, Navigate } from 'react-router-dom';
import { 
  LayoutDashboard, 
  Users, 
  FileSpreadsheet, 
  BarChart3, 
  Menu, 
  X,
  GraduationCap,
  FileText,
  LogOut,
  ShieldCheck
} from 'lucide-react';

import Dashboard from './views/Dashboard';
import StudentManagement from './views/StudentManagement';
import MarksEntry from './views/MarksEntry';
import ResultAnalysis from './views/ResultAnalysis';
import ResultMemo from './views/ResultMemo';
import Login from './views/Login';
import { Student, MarkEntry, Subject } from './types';
import { INITIAL_STUDENTS, INITIAL_SUBJECTS, ACADEMIC_YEARS } from './constants';

const SidebarItem = ({ to, icon: Icon, label, active }: { to: string, icon: any, label: string, active: boolean }) => (
  <Link 
    to={to} 
    className={`flex items-center space-x-3 px-4 py-3 rounded-lg transition-colors ${
      active 
        ? 'bg-blue-600 text-white shadow-lg' 
        : 'text-slate-600 hover:bg-slate-100'
    }`}
  >
    <Icon size={20} />
    <span className="font-medium">{label}</span>
  </Link>
);

const App: React.FC = () => {
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(() => {
    return localStorage.getItem('mjcet_auth') === 'true';
  });

  const [students, setStudents] = useState<Student[]>(() => {
    const saved = localStorage.getItem('edu_students');
    return saved ? JSON.parse(saved) : INITIAL_STUDENTS;
  });

  const [subjects, setSubjects] = useState<Subject[]>(() => {
    const saved = localStorage.getItem('edu_subjects');
    return saved ? JSON.parse(saved) : INITIAL_SUBJECTS;
  });

  const [marks, setMarks] = useState<MarkEntry[]>(() => {
    const saved = localStorage.getItem('edu_marks');
    return saved ? JSON.parse(saved) : [];
  });

  const [academicYear, setAcademicYear] = useState<string>(() => {
    const saved = localStorage.getItem('edu_academic_year');
    return (saved && ACADEMIC_YEARS.includes(saved)) ? saved : ACADEMIC_YEARS[0];
  });

  const [ouTemplate, setOuTemplate] = useState<string[]>(() => {
    const saved = localStorage.getItem('ou_template_headers');
    return saved ? JSON.parse(saved) : [
      "COURSE", "BRANCH", "SEMESTER", "HT_NO", "EXAM_TYPE", 
      "SUBJECT_APPEARED_STATUS", "SUBJECT_CODE", "SUBJECT_TYPE", 
      "SUBJECT_MAX_MARKS", "SUBJECT_PASS_MARKS", "SUBJECT_INTERNAL_MAX_MARKS", 
      "SUBJECT_AGGREGATE_MAX_MARKS", "SUBJECT_AGGREGATE_PASS_MARKS", 
      "SUBJECT_CREDITS", "SUBJECT_NAME", "SUBJECT_OBTAINED_MARKS", 
      "SUBJECT_MODERATION_MARKS", "SUBJECT_GRACE_MARKS", 
      "SUBJECT_OBTAINED_INTERNAL_MARKS", "AGGREGATE_OBTAINED_MARKS", 
      "SUBJECT_RESULT", "GRADE_LETTER", "YOP", "COLLEGE_CODE"
    ];
  });

  const [isSidebarOpen, setSidebarOpen] = useState(true);

  useEffect(() => {
    localStorage.setItem('edu_marks', JSON.stringify(marks));
    localStorage.setItem('edu_students', JSON.stringify(students));
    localStorage.setItem('edu_subjects', JSON.stringify(subjects));
    localStorage.setItem('edu_academic_year', academicYear);
    localStorage.setItem('ou_template_headers', JSON.stringify(ouTemplate));
  }, [marks, students, subjects, academicYear, ouTemplate]);

  const handleRestoreSystem = useCallback((data: { students: Student[], subjects: Subject[], marks: MarkEntry[], academicYear: string }) => {
    setStudents(data.students);
    setSubjects(data.subjects);
    setMarks(data.marks);
    setAcademicYear(data.academicYear);
  }, []);

  const handleLogin = (status: boolean) => {
    setIsAuthenticated(status);
    localStorage.setItem('mjcet_auth', status.toString());
  };

  const handleLogout = () => {
    setIsAuthenticated(false);
    localStorage.removeItem('mjcet_auth');
  };

  if (!isAuthenticated) {
    return <Login onLogin={() => handleLogin(true)} />;
  }

  return (
    <Router>
      <div className="min-h-screen flex bg-slate-50 text-slate-900 print:bg-white">
        <button 
          className="lg:hidden fixed top-4 left-4 z-50 p-2 bg-white rounded-md shadow-md print:hidden"
          onClick={() => setSidebarOpen(!isSidebarOpen)}
        >
          {isSidebarOpen ? <X /> : <Menu />}
        </button>

        <aside className={`
          fixed lg:static inset-y-0 left-0 z-40 w-64 bg-white border-r border-slate-200 transition-transform duration-300 transform print:hidden
          ${isSidebarOpen ? 'translate-x-0' : '-translate-x-full'}
          lg:translate-x-0
        `}>
          <div className="p-6 h-full flex flex-col">
            <div className="flex items-center space-x-2 text-blue-600 mb-8">
              <GraduationCap size={32} />
              <span className="text-xl font-bold tracking-tight leading-tight">MJCET Exam Portal</span>
            </div>
            
            <nav className="space-y-2 flex-1">
              <SidebarItem to="/" icon={LayoutDashboard} label="Dashboard" active={window.location.hash === '#/'} />
              <SidebarItem to="/students" icon={Users} label="Student List" active={window.location.hash === '#/students'} />
              <SidebarItem to="/marks" icon={FileSpreadsheet} label="Marks Entry" active={window.location.hash === '#/marks'} />
              <SidebarItem to="/analysis" icon={BarChart3} label="Result Analysis" active={window.location.hash === '#/analysis'} />
              <SidebarItem to="/memo" icon={FileText} label="Result Memo" active={window.location.hash === '#/memo'} />
            </nav>

            <div className="mt-auto space-y-4">
              <div className="p-4 bg-slate-50 rounded-2xl border border-slate-100">
                <div className="flex items-center space-x-2 text-emerald-600 mb-1">
                  <ShieldCheck size={16} />
                  <span className="text-[10px] font-black uppercase tracking-widest">Administrator</span>
                </div>
                <p className="text-xs font-bold text-slate-600">exam_admin@mjcet.ac.in</p>
              </div>
              
              <button 
                onClick={handleLogout}
                className="w-full flex items-center space-x-3 px-4 py-3 rounded-lg text-rose-600 hover:bg-rose-50 transition-colors font-medium"
              >
                <LogOut size={20} />
                <span>Sign Out</span>
              </button>
            </div>
          </div>
        </aside>

        <main className="flex-1 overflow-y-auto print:overflow-visible print:static">
          <div className="p-4 lg:p-8 print:p-0">
            <Routes>
              <Route path="/" element={<Dashboard students={students} marks={marks} subjects={subjects} academicYear={academicYear} setAcademicYear={setAcademicYear} onRestore={handleRestoreSystem} ouTemplate={ouTemplate} setOuTemplate={setOuTemplate} />} />
              <Route path="/students" element={<StudentManagement students={students} marks={marks} setStudents={setStudents} setMarks={setMarks} />} />
              <Route path="/marks" element={<MarksEntry students={students} marks={marks} setMarks={setMarks} subjects={subjects} setSubjects={setSubjects} />} />
              <Route path="/analysis" element={<ResultAnalysis students={students} marks={marks} subjects={subjects} ouTemplate={ouTemplate} academicYear={academicYear} />} />
              <Route path="/memo" element={<ResultMemo students={students} marks={marks} subjects={subjects} academicYear={academicYear} />} />
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </div>
        </main>
      </div>
      <style>{`
        @media print {
          .print\\:hidden { display: none !important; }
          html, body { 
            height: auto !important; 
            overflow: visible !important; 
            margin: 0 !important;
            padding: 0 !important;
            background: white !important;
            -webkit-print-color-adjust: exact;
            print-color-adjust: exact;
          }
          main { 
            overflow: visible !important;
            position: static !important;
            padding: 0 !important;
            margin: 0 !important;
            width: 100% !important;
          }
          aside { display: none !important; }
        }
      `}</style>
    </Router>
  );
}

export default App;
