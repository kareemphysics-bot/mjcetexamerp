
import React, { useState, useMemo } from 'react';
import { 
  Upload, 
  Trash2, 
  Search, 
  X, 
  UserPlus, 
  Eraser, 
  Save, 
  CheckSquare,
  Square
} from 'lucide-react';
import { Student, Department, MarkEntry } from '../types';
import { DEPARTMENTS, SEMESTERS } from '../constants';

interface StudentManagementProps {
  students: Student[];
  marks: MarkEntry[];
  setStudents: React.Dispatch<React.SetStateAction<Student[]>>;
  setMarks: React.Dispatch<React.SetStateAction<MarkEntry[]>>;
}

const StudentManagement: React.FC<StudentManagementProps> = ({ students, marks, setStudents, setMarks }) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [activeBranchFilter, setActiveBranchFilter] = useState<string | null>(null);
  const [showAddModal, setShowAddModal] = useState(false);
  const [selectedRolls, setSelectedRolls] = useState<string[]>([]);
  
  const [newStudent, setNewStudent] = useState<Partial<Student>>({
    department: Department.CIVIL,
    semester: 1,
    gender: 'Male',
    name: '',
    rollNo: '',
    parentName: ''
  });

  // Filter logic
  const filteredStudents = useMemo(() => {
    return students.filter(s => {
      const matchesSearch = 
        s.name.toLowerCase().includes(searchTerm.toLowerCase()) || 
        s.rollNo.toLowerCase().includes(searchTerm.toLowerCase());
      const matchesBranch = activeBranchFilter ? s.department === activeBranchFilter : true;
      return matchesSearch && matchesBranch;
    });
  }, [students, searchTerm, activeBranchFilter]);

  // Selection Logic
  const isAllSelected = filteredStudents.length > 0 && filteredStudents.every(s => selectedRolls.includes(s.rollNo));

  const toggleSelectAll = () => {
    if (isAllSelected) {
      const filteredRolls = filteredStudents.map(s => s.rollNo);
      setSelectedRolls(prev => prev.filter(r => !filteredRolls.includes(r)));
    } else {
      const filteredRolls = filteredStudents.map(s => s.rollNo);
      setSelectedRolls(prev => Array.from(new Set([...prev, ...filteredRolls])));
    }
  };

  const toggleSelectOne = (rollNo: string) => {
    setSelectedRolls(prev => 
      prev.includes(rollNo) ? prev.filter(r => r !== rollNo) : [...prev, rollNo]
    );
  };

  // Deletion Logic
  const deleteIndividual = (rollNo: string, name: string) => {
    if (window.confirm(`Are you sure you want to delete student: ${name} (${rollNo})? This will also remove all their marks.`)) {
      setStudents(prev => prev.filter(s => s.rollNo !== rollNo));
      setMarks(prev => prev.filter(m => m.rollNo !== rollNo));
      setSelectedRolls(prev => prev.filter(r => r !== rollNo));
    }
  };

  const deleteSelected = () => {
    if (selectedRolls.length === 0) return;
    if (window.confirm(`CRITICAL ACTION: You are about to delete ${selectedRolls.length} selected students and all their marks. This cannot be undone. Continue?`)) {
      setStudents(prev => prev.filter(s => !selectedRolls.includes(s.rollNo)));
      setMarks(prev => prev.filter(m => !selectedRolls.includes(m.rollNo)));
      setSelectedRolls([]);
      alert(`Successfully deleted ${selectedRolls.length} records.`);
    }
  };

  const clearAllRecords = () => {
    if (window.confirm("DANGER: Wipe entire database? All students and marks will be lost forever.")) {
      setStudents([]);
      setMarks([]);
      setSelectedRolls([]);
      localStorage.removeItem('edu_students');
      localStorage.removeItem('edu_marks');
      alert("Database Reset Successful.");
    }
  };

  const saveToDatabase = () => {
    localStorage.setItem('edu_students', JSON.stringify(students));
    localStorage.setItem('edu_marks', JSON.stringify(marks));
    alert("Database Synchronized: " + students.length + " records persisted.");
  };

  const handleCsvUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const text = e.target?.result as string;
        const lines = text.split(/\r?\n/);
        const newStudents: Student[] = [];
        const existingRolls = new Set(students.map(s => s.rollNo.toLowerCase()));
        for (let i = 1; i < lines.length; i++) {
          const line = lines[i].trim();
          if (!line) continue;
          const [roll, name, parent, gender, dept, sem] = line.split(',').map(s => s?.trim());
          if (roll && name && !existingRolls.has(roll.toLowerCase())) {
            newStudents.push({
              rollNo: roll, name, parentName: parent || 'N/A',
              gender: gender || 'Other', department: (dept as Department) || Department.CIVIL,
              semester: parseInt(sem) || 1
            });
            existingRolls.add(roll.toLowerCase());
          }
        }
        setStudents(prev => [...prev, ...newStudents]);
        alert(`${newStudents.length} students imported.`);
      } catch (err) { alert("CSV Parse Error"); }
    };
    reader.readAsText(file);
    event.target.value = '';
  };

  const addManualStudent = () => {
    if (!newStudent.rollNo || !newStudent.name) return alert("Required fields missing.");
    if (students.some(s => s.rollNo === newStudent.rollNo)) return alert("Roll No already exists.");
    setStudents(prev => [...prev, newStudent as Student]);
    setShowAddModal(false);
    setNewStudent({ department: Department.CIVIL, semester: 1, gender: 'Male', name: '', rollNo: '', parentName: '' });
  };

  const branchStats = DEPARTMENTS.map(dept => ({
    name: dept,
    count: students.filter(s => s.department === dept).length
  }));

  return (
    <div className="space-y-8 pb-24 animate-in fade-in duration-500">
      <header className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
        <div>
          <h1 className="text-4xl font-black text-slate-900 tracking-tight">Student Repository</h1>
          <p className="text-slate-500 font-medium">Manage campus enrollments and perform bulk record actions.</p>
        </div>
        <div className="flex flex-wrap gap-3">
          {selectedRolls.length > 0 && (
            <button 
              onClick={deleteSelected}
              className="flex items-center gap-2 px-6 py-3 bg-rose-600 text-white rounded-2xl font-black text-xs uppercase tracking-widest shadow-xl shadow-rose-200 hover:bg-rose-700 transition-all active:scale-95 animate-in slide-in-from-right-4"
            >
              <Trash2 size={16} />
              Delete Selected ({selectedRolls.length})
            </button>
          )}
          
          <button onClick={clearAllRecords} className="flex items-center gap-2 px-5 py-3 bg-white text-rose-500 border border-rose-100 rounded-2xl font-bold text-xs hover:bg-rose-50 transition-all">
            <Eraser size={16} />
            Reset All
          </button>

          <button onClick={saveToDatabase} className="flex items-center gap-2 px-5 py-3 bg-emerald-600 text-white rounded-2xl font-black text-xs uppercase tracking-widest shadow-lg hover:bg-emerald-700 transition-all">
            <Save size={16} />
            Commit DB
          </button>

          <label className="flex items-center gap-2 px-5 py-3 bg-white border border-slate-200 text-slate-600 rounded-2xl font-bold text-xs cursor-pointer hover:bg-slate-50 transition-all">
            <Upload size={16} />
            Bulk CSV
            <input type="file" accept=".csv" onChange={handleCsvUpload} className="hidden" />
          </label>

          <button onClick={() => setShowAddModal(true)} className="flex items-center gap-2 px-5 py-3 bg-blue-600 text-white rounded-2xl font-black text-xs uppercase tracking-widest shadow-lg hover:bg-blue-700 transition-all">
            <UserPlus size={16} />
            New Entry
          </button>
        </div>
      </header>

      <div className="bg-white rounded-[2.5rem] border border-slate-200 shadow-sm overflow-hidden">
        <div className="p-8 border-b border-slate-100 flex flex-col md:flex-row items-center justify-between gap-6 bg-slate-50/30">
          <div className="relative w-full max-w-lg">
            <Search className="absolute left-5 top-1/2 -translate-y-1/2 text-slate-400" size={20} />
            <input 
              type="text" 
              placeholder="Search by ID or Name..."
              className="w-full pl-14 pr-6 py-4 bg-white border border-slate-200 rounded-2xl outline-none focus:ring-4 focus:ring-blue-500/10 transition-all font-medium"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
          <div className="flex gap-4">
             <div className="px-4 py-2 bg-slate-100 rounded-xl text-[10px] font-black uppercase tracking-widest text-slate-500">
               Total: <span className="text-slate-900">{students.length}</span>
             </div>
             {selectedRolls.length > 0 && (
               <div className="px-4 py-2 bg-blue-50 text-blue-600 rounded-xl text-[10px] font-black uppercase tracking-widest border border-blue-100">
                 Selected: {selectedRolls.length}
               </div>
             )}
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead className="bg-slate-50 border-b border-slate-200">
              <tr className="text-[10px] font-black text-slate-400 uppercase tracking-widest">
                <th className="px-8 py-5 w-[60px]">
                  <button onClick={toggleSelectAll} className="p-1 hover:bg-slate-200 rounded-lg transition-colors">
                    {isAllSelected ? <CheckSquare className="text-blue-600" size={20} /> : <Square size={20} />}
                  </button>
                </th>
                <th className="px-4 py-5">Roll Number</th>
                <th className="px-4 py-5">Student Identity</th>
                <th className="px-4 py-5">Branch / Sem</th>
                <th className="px-4 py-5 text-center">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredStudents.length > 0 ? filteredStudents.map((s) => (
                <tr key={s.rollNo} className={`group transition-all ${selectedRolls.includes(s.rollNo) ? 'bg-rose-50/40' : 'hover:bg-slate-50/50'}`}>
                  <td className="px-8 py-4">
                    <button onClick={() => toggleSelectOne(s.rollNo)} className="p-1 hover:bg-slate-200 rounded-lg transition-colors">
                      {selectedRolls.includes(s.rollNo) ? <CheckSquare className="text-blue-600" size={20} /> : <Square size={20} />}
                    </button>
                  </td>
                  <td className="px-4 py-4 font-black text-slate-900">{s.rollNo}</td>
                  <td className="px-4 py-4">
                    <div className="flex flex-col">
                      <span className="font-bold text-slate-800 uppercase text-xs">{s.name}</span>
                      <span className="text-[9px] text-slate-400 font-black uppercase tracking-widest">{s.gender} • {s.parentName}</span>
                    </div>
                  </td>
                  <td className="px-4 py-4">
                    <div className="flex gap-2">
                       <span className="px-2 py-1 bg-indigo-50 text-indigo-600 text-[9px] font-black rounded-lg border border-indigo-100 uppercase">{s.department}</span>
                       <span className="px-2 py-1 bg-blue-50 text-blue-600 text-[9px] font-black rounded-lg border border-blue-100 uppercase">S{s.semester}</span>
                    </div>
                  </td>
                  <td className="px-4 py-4 text-center">
                    <button 
                      onClick={() => deleteIndividual(s.rollNo, s.name)}
                      className="inline-flex items-center justify-center p-2.5 text-slate-300 hover:text-rose-600 hover:bg-rose-50 rounded-xl transition-all"
                      title="Delete Student"
                    >
                      <Trash2 size={18} />
                    </button>
                  </td>
                </tr>
              )) : (
                <tr><td colSpan={5} className="py-24 text-center text-slate-300 italic font-medium">No records found matching your search.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-7 gap-4">
        {branchStats.map((branch) => (
          <button 
            key={branch.name}
            onClick={() => setActiveBranchFilter(activeBranchFilter === branch.name ? null : branch.name)}
            className={`p-5 rounded-[2rem] border transition-all text-left ${activeBranchFilter === branch.name ? 'bg-blue-600 border-blue-600 text-white shadow-xl' : 'bg-white border-slate-200 text-slate-400 hover:border-blue-200'}`}
          >
            <p className={`text-[9px] font-black uppercase tracking-[0.2em] mb-1 ${activeBranchFilter === branch.name ? 'text-blue-100' : 'text-slate-400'}`}>{branch.name}</p>
            <p className={`text-3xl font-black tracking-tighter ${activeBranchFilter === branch.name ? 'text-white' : 'text-slate-900'}`}>{branch.count}</p>
          </button>
        ))}
      </div>

      {showAddModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4">
          <div className="bg-white rounded-[3rem] shadow-2xl w-full max-w-xl overflow-hidden animate-in zoom-in duration-300">
            <div className="p-8 border-b border-slate-100 flex justify-between items-center bg-slate-50/50">
              <h3 className="text-xl font-black text-slate-900 uppercase tracking-tight">Manual Enrollment</h3>
              <button onClick={() => setShowAddModal(false)} className="p-2 hover:bg-slate-200 rounded-full transition-all text-slate-400"><X size={24} /></button>
            </div>
            <div className="p-8 space-y-6">
               <div className="grid grid-cols-2 gap-4">
                 <input type="text" placeholder="Roll Number" className="px-5 py-4 bg-slate-50 border border-slate-200 rounded-2xl outline-none font-bold text-sm" value={newStudent.rollNo} onChange={e => setNewStudent({...newStudent, rollNo: e.target.value})} />
                 <input type="text" placeholder="Full Name" className="px-5 py-4 bg-slate-50 border border-slate-200 rounded-2xl outline-none font-bold text-sm" value={newStudent.name} onChange={e => setNewStudent({...newStudent, name: e.target.value})} />
               </div>
               <div className="grid grid-cols-2 gap-4">
                 <select className="px-5 py-4 bg-slate-50 border border-slate-200 rounded-2xl outline-none font-bold text-sm" value={newStudent.department} onChange={e => setNewStudent({...newStudent, department: e.target.value as Department})}>
                   {DEPARTMENTS.map(d => <option key={d} value={d}>{d}</option>)}
                 </select>
                 <select className="px-5 py-4 bg-slate-50 border border-slate-200 rounded-2xl outline-none font-bold text-sm" value={newStudent.semester} onChange={e => setNewStudent({...newStudent, semester: parseInt(e.target.value)})}>
                   {SEMESTERS.map(s => <option key={s} value={s}>Semester {s}</option>)}
                 </select>
               </div>
               <input type="text" placeholder="Father's Name" className="w-full px-5 py-4 bg-slate-50 border border-slate-200 rounded-2xl outline-none font-bold text-sm" value={newStudent.parentName} onChange={e => setNewStudent({...newStudent, parentName: e.target.value})} />
            </div>
            <div className="p-8 bg-slate-50 flex justify-end gap-4">
               <button onClick={() => setShowAddModal(false)} className="px-6 py-3 text-slate-400 font-black text-xs uppercase tracking-widest">Cancel</button>
               <button onClick={addManualStudent} className="px-10 py-3 bg-blue-600 text-white rounded-2xl font-black text-xs uppercase tracking-widest shadow-lg hover:bg-blue-700 transition-all">Add Student</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default StudentManagement;
