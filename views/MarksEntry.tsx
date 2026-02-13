
import React, { useState, useMemo, useEffect } from 'react';
import { Save, Upload, Plus, X, BookPlus, Layers, BookOpen, ClipboardCheck, GraduationCap, Download, Zap, FileSpreadsheet, FileStack, ShieldAlert, BadgeCheck, LayoutPanelLeft, FileCheck, Landmark, ClipboardList, Printer, FileText, FileDown } from 'lucide-react';
import { Student, MarkEntry, Department, SubjectCategory, Subject, MarkType } from '../types';
import { DEPARTMENTS, SEMESTERS } from '../constants';

interface MarksEntryProps {
  students: Student[];
  marks: MarkEntry[];
  setMarks: React.Dispatch<React.SetStateAction<MarkEntry[]>>;
  subjects: Subject[];
  setSubjects: React.Dispatch<React.SetStateAction<Subject[]>>;
}

const MarksEntry: React.FC<MarksEntryProps> = ({ students, marks, setMarks, subjects, setSubjects }) => {
  const [activeTab, setActiveTab] = useState<MarkType>(MarkType.INTERNAL);
  const [viewMode, setViewMode] = useState<'manual' | 'bulk' | 'status' | 'reports'>('manual');
  const [isPrinting, setIsPrinting] = useState(false);
  
  const [selectedDept, setSelectedDept] = useState<string>(DEPARTMENTS[1]); 
  const [selectedSem, setSelectedSem] = useState<number>(1);
  const [activeCategory, setActiveCategory] = useState<SubjectCategory>(SubjectCategory.THEORY);
  const [selectedSubject, setSelectedSubject] = useState<string>('');
  
  const [editValues, setEditValues] = useState<Record<string, { val: string | number }>>({});
  const [showAddSubjectModal, setShowAddSubjectModal] = useState(false);
  const [newSubject, setNewSubject] = useState<Partial<Subject>>({
    category: SubjectCategory.THEORY,
    department: selectedDept,
    semester: selectedSem,
    credits: 4
  });

  const filteredSubjects = useMemo(() => {
    return subjects.filter(s => {
      const isCorrectContext = s.department === selectedDept && s.semester === selectedSem;
      if (!isCorrectContext) return false;

      if (activeCategory === SubjectCategory.THEORY) {
        if (activeTab === MarkType.INTERNAL) {
          return s.category === SubjectCategory.THEORY || s.category === SubjectCategory.MANDATORY;
        }
        return s.category === SubjectCategory.THEORY;
      }
      return s.category === SubjectCategory.LAB || s.category === SubjectCategory.PROJECT;
    });
  }, [subjects, selectedDept, selectedSem, activeCategory, activeTab]);

  const allDeptSubjects = useMemo(() => {
    return subjects.filter(s => s.department === selectedDept && s.semester === selectedSem);
  }, [subjects, selectedDept, selectedSem]);

  useEffect(() => {
    if (filteredSubjects.length > 0) {
      if (!filteredSubjects.find(s => s.id === selectedSubject)) {
        setSelectedSubject(filteredSubjects[0].id);
      }
    } else {
      setSelectedSubject('');
    }
    setEditValues({});
  }, [filteredSubjects, activeCategory, selectedDept, selectedSem, activeTab]);

  const filteredStudents = useMemo(() => {
    return students.filter(s => s.department === selectedDept && s.semester === selectedSem);
  }, [students, selectedDept, selectedSem]);

  const marksConfig = useMemo(() => {
    const sub = subjects.find(s => s.id === selectedSubject);
    if (!sub) return { max: 40, passPercent: 0.40, label: activeTab === MarkType.INTERNAL ? 'CIE' : 'SEE' };

    const isLab = sub.category === SubjectCategory.LAB || sub.category === SubjectCategory.PROJECT;
    const isMandatory = sub.category === SubjectCategory.MANDATORY;
    const passPercent = isLab ? 0.50 : 0.40;

    if (activeTab === MarkType.INTERNAL) {
      const max = isLab ? 25 : 40;
      return { max, passPercent, label: 'CIE', isMandatory };
    } else {
      const max = isLab ? 50 : 60;
      return { max, passPercent, label: 'SEE', isMandatory };
    }
  }, [subjects, selectedSubject, activeTab]);

  const handleManualChange = (rollNo: string, value: string) => {
    const upperVal = value.toUpperCase();
    
    if (value === '') {
      setEditValues(prev => ({ ...prev, [rollNo]: { val: '' } }));
      return;
    }

    if (upperVal === 'A' || upperVal === 'AB') {
      setEditValues(prev => ({ ...prev, [rollNo]: { val: upperVal } }));
      return;
    }

    const num = parseInt(value);
    if (!isNaN(num)) {
      if (num > marksConfig.max) {
        alert(`Error: ${value} exceeds max allowed ${marksConfig.label} marks (${marksConfig.max})`);
        return;
      }
      setEditValues(prev => ({ ...prev, [rollNo]: { val: num } }));
    }
  };

  const saveManualMarks = () => {
    if (!selectedSubject) return;
    setMarks(prev => {
      const updatedMarks = [...prev];
      (Object.entries(editValues) as [string, { val: string | number }][]).forEach(([rollNo, entry]) => {
        const idx = updatedMarks.findIndex(m => m.rollNo === rollNo && m.subjectId === selectedSubject);
        if (idx > -1) {
          if (activeTab === MarkType.INTERNAL) updatedMarks[idx].internal = entry.val;
          else updatedMarks[idx].external = entry.val;
        } else {
          updatedMarks.push({
            rollNo, subjectId: selectedSubject,
            internal: activeTab === MarkType.INTERNAL ? entry.val : '',
            external: activeTab === MarkType.EXTERNAL ? entry.val : '',
            semester: selectedSem
          });
        }
      });
      return updatedMarks;
    });
    setEditValues({});
    alert(`Success: ${activeTab} marks committed.`);
  };

  const handlePrintLedger = (type: MarkType) => {
    setIsPrinting(true);
    setActiveTab(type);
    const originalTitle = document.title;
    document.title = `MJCET_${type.toUpperCase()}_LEDGER_${selectedDept}_SEM${selectedSem}`;
    
    setTimeout(() => {
      window.print();
      document.title = originalTitle;
      setIsPrinting(false);
    }, 1000);
  };

  const downloadTemplate = (type: MarkType) => {
    if (filteredStudents.length === 0) {
      alert("No students found for this context to generate a template.");
      return;
    }
    const relevantSubjects = allDeptSubjects.filter(s => {
      if (type === MarkType.INTERNAL) return true; // Internals for all subjects
      return s.category !== SubjectCategory.MANDATORY; // Externals for non-mandatory
    });
    if (relevantSubjects.length === 0) {
      alert("No applicable subjects found for this context.");
      return;
    }

    const headers = [
      `"Roll Number"`, 
      `"Name"`, 
      ...relevantSubjects.map(s => `"${s.code} (${s.name.replace(/"/g, "''")})"`)
    ];

    const studentRows = filteredStudents.map(s => 
      `"${s.rollNo}","${s.name.replace(/"/g, "''")}",${relevantSubjects.map(() => "").join(",")}`
    );

    const csvContent = "data:text/csv;charset=utf-8," 
      + [headers.join(","), ...studentRows].join("\n");

    const link = document.createElement("a");
    link.setAttribute("href", encodeURI(csvContent));
    link.setAttribute("download", `${type.toUpperCase()}_BULK_TEMPLATE_${selectedDept}_S${selectedSem}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleBulkUpload = (event: React.ChangeEvent<HTMLInputElement>, type: MarkType) => {
    const file = event.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (e) => {
      const text = e.target?.result as string;
      const lines = text.split(/\r?\n/);
      if (lines.length < 2) {
        alert("Upload Error: The file is empty or contains only a header.");
        return;
      }

      // Simple CSV parser to handle quoted fields which may contain commas
      const parseCsvLine = (line: string): string[] => {
        const result: string[] = [];
        let current = '';
        let inQuotes = false;
        for (let i = 0; i < line.length; i++) {
          const char = line[i];
          if (char === '"' && (i === 0 || line[i-1] !== '\\')) {
            inQuotes = !inQuotes;
          } else if (char === ',' && !inQuotes) {
            result.push(current.trim());
            current = '';
          } else {
            current += char;
          }
        }
        result.push(current.trim());
        return result.map(val => val.replace(/^"|"$/g, ''));
      };

      const headers = parseCsvLine(lines[0]);
      const subCols: { index: number, subjectId: string, max: number }[] = [];
      
      headers.forEach((h, idx) => {
        if (idx < 2) return; // Skip Roll No and Name
        const code = h.split(' ')[0]; // Extract code from "CODE (NAME)" format
        const sub = allDeptSubjects.find(s => s.code === code);
        
        if (sub) {
          const isLab = sub.category === SubjectCategory.LAB || sub.category === SubjectCategory.PROJECT;
          const max = type === MarkType.INTERNAL ? (isLab ? 25 : 40) : (isLab ? 50 : 60);
          subCols.push({ index: idx, subjectId: sub.id, max });
        }
      });

      setMarks(prev => {
        const updated = [...prev];
        lines.slice(1).forEach(line => {
          if (!line.trim()) return;
          const cells = parseCsvLine(line);
          const rollNo = cells[0];
          if (!rollNo) return;

          subCols.forEach(col => {
            const raw = cells[col.index];
            if (raw === undefined || raw === "") return;
            let val: string | number = "";
            if (raw.toUpperCase() === "AB") {
              val = "AB";
            } else {
              const num = parseInt(raw);
              if (!isNaN(num) && num >= 0 && num <= col.max) {
                val = num;
              }
            }

            if (val !== "") {
              const idxM = updated.findIndex(m => m.rollNo === rollNo && m.subjectId === col.subjectId);
              if (idxM > -1) {
                if (type === MarkType.INTERNAL) updated[idxM].internal = val;
                else updated[idxM].external = val;
              } else {
                updated.push({
                  rollNo, subjectId: col.subjectId,
                  internal: type === MarkType.INTERNAL ? val : "",
                  external: type === MarkType.EXTERNAL ? val : "",
                  semester: selectedSem
                });
              }
            }
          });
        });
        return updated;
      });
      alert(`Success: ${type} marks bulk synchronization complete.`);
    };
    reader.readAsText(file);
    event.target.value = '';
  };

  return (
    <div className="space-y-8 pb-20 animate-in fade-in slide-in-from-top-4 duration-500">
      <header className="flex flex-col md:flex-row md:items-center justify-between gap-6 print:hidden">
        <div>
          <h1 className="text-4xl font-black text-slate-900 tracking-tight">Examination ERP</h1>
          <p className="text-slate-500 font-medium">Standard Internal & External Mark Governance Portal</p>
        </div>
        <div className="flex gap-2 p-1.5 bg-white border border-slate-200 rounded-[2rem] shadow-sm">
          <button 
            onClick={() => { setActiveTab(MarkType.INTERNAL); setViewMode('manual'); }}
            className={`flex items-center gap-3 px-8 py-3.5 rounded-[1.6rem] text-sm font-black transition-all ${activeTab === MarkType.INTERNAL && (viewMode !== 'bulk' && viewMode !== 'reports') ? 'bg-blue-600 text-white shadow-xl shadow-blue-100' : 'text-slate-400 hover:text-slate-600'}`}
          >
            <Zap size={20} />
            INTERNAL (CIE)
          </button>
          <button 
            onClick={() => { setActiveTab(MarkType.EXTERNAL); setViewMode('manual'); }}
            className={`flex items-center gap-3 px-8 py-3.5 rounded-[1.6rem] text-sm font-black transition-all ${activeTab === MarkType.EXTERNAL && (viewMode !== 'bulk' && viewMode !== 'reports') ? 'bg-indigo-600 text-white shadow-xl shadow-indigo-100' : 'text-slate-400 hover:text-slate-600'}`}
          >
            <BadgeCheck size={20} />
            EXTERNAL (SEE)
          </button>
        </div>
      </header>

      <div className="flex flex-wrap gap-4 items-center print:hidden">
        <div className="flex p-1 bg-slate-200/50 rounded-2xl">
          <button onClick={() => setViewMode('manual')} className={`px-6 py-2.5 rounded-xl text-xs font-black uppercase tracking-widest transition-all ${viewMode === 'manual' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500'}`}>Manual Entry</button>
          <button onClick={() => setViewMode('bulk')} className={`px-6 py-2.5 rounded-xl text-xs font-black uppercase tracking-widest transition-all ${viewMode === 'bulk' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500'}`}>Bulk Upload</button>
          <button onClick={() => setViewMode('reports')} className={`px-6 py-2.5 rounded-xl text-xs font-black uppercase tracking-widest transition-all ${viewMode === 'reports' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500'}`}>Reports</button>
          <button onClick={() => setViewMode('status')} className={`px-6 py-2.5 rounded-xl text-xs font-black uppercase tracking-widest transition-all ${viewMode === 'status' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500'}`}>Monitor</button>
        </div>
        
        {viewMode === 'manual' && (
           <button onClick={saveManualMarks} disabled={Object.keys(editValues).length === 0} className={`ml-auto flex items-center space-x-2 px-8 py-3.5 rounded-2xl font-black transition-all ${Object.keys(editValues).length === 0 ? 'bg-slate-100 text-slate-400 border border-slate-200' : 'bg-emerald-600 text-white hover:bg-emerald-700 shadow-xl shadow-emerald-200 active:scale-95'}`}>
             <Save size={18} />
             <span className="text-sm uppercase tracking-widest">Commit Changes</span>
           </button>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
        <aside className="lg:col-span-1 space-y-6 print:hidden">
          <div className="bg-white p-6 rounded-[2.5rem] border border-slate-200 shadow-sm space-y-6">
            <div className="space-y-3">
              <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Department</label>
              <select className="w-full px-5 py-4 bg-slate-50 border border-slate-200 rounded-2xl outline-none font-bold" value={selectedDept} onChange={e => setSelectedDept(e.target.value)}>
                {DEPARTMENTS.map(d => <option key={d} value={d}>{d}</option>)}
              </select>
            </div>
            <div className="space-y-3">
              <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Semester</label>
              <select className="w-full px-5 py-4 bg-slate-50 border border-slate-200 rounded-2xl outline-none font-bold" value={selectedSem} onChange={e => setSelectedSem(parseInt(e.target.value))}>
                {SEMESTERS.map(s => <option key={s} value={s}>Semester {s}</option>)}
              </select>
            </div>
            {viewMode === 'manual' && (
              <div className="space-y-3 pt-4 border-t border-slate-100">
                <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Active Module</label>
                <div className="flex p-1 bg-slate-100 rounded-2xl mb-3">
                  <button onClick={() => setActiveCategory(SubjectCategory.THEORY)} className={`flex-1 py-3 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all ${activeCategory === SubjectCategory.THEORY ? 'bg-white text-blue-600 shadow-sm' : 'text-slate-400'}`}>Theory</button>
                  <button onClick={() => setActiveCategory(SubjectCategory.LAB)} className={`flex-1 py-3 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all ${activeCategory === SubjectCategory.LAB ? 'bg-white text-blue-600 shadow-sm' : 'text-slate-400'}`}>Lab / PJ</button>
                </div>
                <select className="w-full px-5 py-4 bg-slate-50 border border-slate-200 rounded-2xl outline-none font-bold" value={selectedSubject} onChange={e => setSelectedSubject(e.target.value)}>
                  {filteredSubjects.length > 0 ? filteredSubjects.map(s => <option key={s.id} value={s.id}>{s.name} ({s.code})</option>) : <option value="">No Modules</option>}
                </select>
              </div>
            )}
          </div>
        </aside>

        <div className="lg:col-span-3">
          {viewMode === 'manual' ? (
            <div className="bg-white rounded-[2.5rem] border border-slate-200 shadow-sm overflow-hidden min-h-[500px]">
              <div className="p-8 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
                 <div className="flex items-center gap-4">
                    <div className={`p-3 rounded-2xl text-white ${activeTab === MarkType.INTERNAL ? 'bg-blue-600' : 'bg-indigo-600'}`}><ClipboardCheck size={22} /></div>
                    <div>
                       <h3 className="text-xl font-black text-slate-900 tracking-tight">{activeTab} Manual Entry</h3>
                       <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">{filteredSubjects.find(s => s.id === selectedSubject)?.name || 'Please select a module'}</p>
                    </div>
                 </div>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left">
                  <thead className="bg-slate-50 text-slate-400 text-[10px] font-black uppercase tracking-widest">
                    <tr>
                      <th className="px-10 py-5 border-b">Hall Ticket</th>
                      <th className="px-10 py-5 border-b">Candidate Identity</th>
                      <th className="px-10 py-5 border-b text-center">Score</th>
                      <th className="px-10 py-5 border-b text-center">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {filteredStudents.length > 0 && selectedSubject ? filteredStudents.map((s) => {
                      const existing = marks.find(m => m.rollNo === s.rollNo && m.subjectId === selectedSubject);
                      const current = editValues[s.rollNo]?.val ?? (activeTab === MarkType.INTERNAL ? existing?.internal : existing?.external) ?? '';
                      return (
                        <tr key={s.rollNo} className="hover:bg-slate-50/50 transition-colors">
                          <td className="px-10 py-4 font-black text-slate-900">{s.rollNo}</td>
                          <td className="px-10 py-4 font-bold text-slate-700 uppercase">{s.name}</td>
                          <td className="px-10 py-4 text-center">
                            <input 
                              type="text" 
                              className={`w-20 px-4 py-3 border border-slate-200 rounded-xl text-center font-black text-lg outline-none focus:ring-4 transition-all ${current === 'AB' ? 'bg-rose-50 text-rose-600 border-rose-200' : 'bg-white text-slate-900 focus:ring-blue-500/10'}`} 
                              value={current} 
                              onChange={e => handleManualChange(s.rollNo, e.target.value)} 
                              placeholder="--" 
                            />
                          </td>
                          <td className="px-10 py-4 text-center">
                            {current === 'AB' ? (
                              <span className="px-3 py-1 bg-rose-50 text-rose-500 text-[9px] font-black rounded-full uppercase">Absent</span>
                            ) : current === 'A' ? (
                              <span className="px-3 py-1 bg-amber-50 text-amber-500 text-[9px] font-black rounded-full uppercase">Incomplete</span>
                            ) : current === '' ? (
                              <span className="px-3 py-1 bg-slate-50 text-slate-300 text-[9px] font-black rounded-full uppercase">Pending</span>
                            ) : (
                              <span className="px-3 py-1 bg-emerald-50 text-emerald-500 text-[9px] font-black rounded-full uppercase tracking-widest">Verified</span>
                            )}
                          </td>
                        </tr>
                      );
                    }) : <tr><td colSpan={4} className="px-10 py-32 text-center text-slate-300 italic">Select context to begin desk entry.</td></tr>}
                  </tbody>
                </table>
              </div>
            </div>
          ) : viewMode === 'bulk' ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8 animate-in fade-in slide-in-from-right-4 duration-500">
               <div className="bg-white rounded-[3rem] p-10 border border-slate-200 shadow-sm relative overflow-hidden group h-full">
                  <div className="relative z-10 flex flex-col h-full">
                     <div className="flex items-center gap-4 mb-6">
                        <div className="p-4 bg-blue-600 text-white rounded-2xl shadow-lg"><ClipboardList size={24} /></div>
                        <h3 className="text-2xl font-black text-slate-900 tracking-tight">CIE (Internal)</h3>
                     </div>
                     <div className="mt-auto space-y-4">
                        <button onClick={() => downloadTemplate(MarkType.INTERNAL)} className="w-full flex items-center justify-between px-6 py-4 bg-slate-900 text-white rounded-2xl font-black text-[10px] uppercase tracking-widest hover:bg-slate-800 transition-all">
                           <span>Download Template</span>
                           <Download size={18} />
                        </button>
                        <label className="w-full flex items-center justify-between px-6 py-4 bg-blue-600 text-white rounded-2xl font-black text-[10px] uppercase tracking-widest cursor-pointer hover:bg-blue-500 transition-all shadow-xl shadow-blue-100">
                           <span>Upload Marks</span>
                           <Upload size={18} />
                           <input type="file" accept=".csv" onChange={e => handleBulkUpload(e, MarkType.INTERNAL)} className="hidden" />
                        </label>
                     </div>
                  </div>
               </div>
               <div className="bg-white rounded-[3rem] p-10 border border-slate-200 shadow-sm relative overflow-hidden group h-full">
                  <div className="relative z-10 flex flex-col h-full">
                     <div className="flex items-center gap-4 mb-6">
                        <div className="p-4 bg-indigo-600 text-white rounded-2xl shadow-lg"><FileSpreadsheet size={24} /></div>
                        <h3 className="text-2xl font-black text-slate-900 tracking-tight">SEE (External)</h3>
                     </div>
                     <div className="mt-auto space-y-4">
                        <button onClick={() => downloadTemplate(MarkType.EXTERNAL)} className="w-full flex items-center justify-between px-6 py-4 bg-slate-900 text-white rounded-2xl font-black text-[10px] uppercase tracking-widest hover:bg-slate-800 transition-all">
                           <span>Download Template</span>
                           <Download size={18} />
                        </button>
                        <label className="w-full flex items-center justify-between px-6 py-4 bg-indigo-600 text-white rounded-2xl font-black text-[10px] uppercase tracking-widest cursor-pointer hover:bg-indigo-500 transition-all shadow-xl shadow-indigo-100">
                           <span>Upload Marks</span>
                           <Upload size={18} />
                           <input type="file" accept=".csv" onChange={e => handleBulkUpload(e, MarkType.EXTERNAL)} className="hidden" />
                        </label>
                     </div>
                  </div>
               </div>
            </div>
          ) : viewMode === 'reports' ? (
            <div className="space-y-8 animate-in fade-in slide-in-from-right-4 duration-500">
               <div className="bg-white p-10 rounded-[3rem] border border-slate-200 shadow-sm flex flex-col md:flex-row items-center justify-between gap-8 print:hidden">
                  <div className="flex-1">
                     <h3 className="text-2xl font-black text-slate-900 tracking-tight">Institutional Ledger Generator</h3>
                     <p className="text-slate-500 font-medium text-sm mt-1">Generate comprehensive PDF ledgers for institutional records.</p>
                  </div>
                  <div className="flex gap-4">
                     <button 
                        onClick={() => handlePrintLedger(MarkType.INTERNAL)} 
                        disabled={isPrinting}
                        className={`flex items-center gap-3 px-8 py-5 bg-blue-600 text-white rounded-2xl font-black text-xs uppercase tracking-widest shadow-xl shadow-blue-100 hover:bg-blue-700 transition-all active:scale-95 ${isPrinting ? 'opacity-50' : ''}`}
                     >
                        <FileText size={18} />
                        Internal Ledger (PDF)
                     </button>
                     <button 
                        onClick={() => handlePrintLedger(MarkType.EXTERNAL)} 
                        disabled={isPrinting}
                        className={`flex items-center gap-3 px-8 py-5 bg-indigo-600 text-white rounded-2xl font-black text-xs uppercase tracking-widest shadow-xl shadow-indigo-100 hover:bg-indigo-700 transition-all active:scale-95 ${isPrinting ? 'opacity-50' : ''}`}
                     >
                        <FileDown size={18} />
                        External Ledger (PDF)
                     </button>
                  </div>
               </div>

               <div className="bg-white p-12 rounded-[1rem] border border-slate-100 shadow-lg min-h-[600px] overflow-x-auto print:border-none print:shadow-none print:p-0 print:m-0">
                  <div className="flex flex-col items-center text-center mb-8 border-b-2 border-slate-900 pb-6 print:mb-4">
                     <h2 className="text-xl font-black uppercase text-slate-900 tracking-tight leading-none mb-2">Muffakham Jah College of Engineering & Technology</h2>
                     <p className="text-[10px] font-bold text-slate-500 uppercase tracking-widest mb-4">Department of {selectedDept} - Semester {selectedSem}</p>
                     <div className="px-6 py-2 bg-slate-900 text-white text-[10px] font-black rounded-full uppercase tracking-widest">
                        {activeTab} ASSESSMENT LEDGER
                     </div>
                  </div>
                  <table className="w-full border-collapse border border-slate-800 text-[10px] print:text-[8px]">
                     <thead>
                        <tr className="bg-slate-50">
                           <th className="border border-slate-800 p-2 text-center uppercase font-black w-[100px] print:w-[15%]">HT No.</th>
                           <th className="border border-slate-800 p-2 text-left uppercase font-black print:w-[25%]">Name of Candidate</th>
                           {allDeptSubjects.filter(s => activeTab === MarkType.INTERNAL || s.category !== SubjectCategory.MANDATORY).map(sub => (
                              <th key={sub.id} className="border border-slate-800 p-2 text-center uppercase font-black">
                                 <div className="text-[8px] leading-none mb-1">{sub.code}</div>
                              </th>
                           ))}
                        </tr>
                     </thead>
                     <tbody>
                        {filteredStudents.map(student => (
                           <tr key={student.rollNo} className="hover:bg-slate-50">
                              <td className="border border-slate-800 p-1.5 text-center font-bold text-slate-900">{student.rollNo}</td>
                              <td className="border border-slate-800 p-1.5 uppercase font-medium truncate max-w-[180px] text-slate-700">{student.name}</td>
                              {allDeptSubjects.filter(s => activeTab === MarkType.INTERNAL || s.category !== SubjectCategory.MANDATORY).map(sub => {
                                 const m = marks.find(mk => mk.rollNo === student.rollNo && mk.subjectId === sub.id);
                                 const val = activeTab === MarkType.INTERNAL ? m?.internal : m?.external;
                                 return (
                                    <td key={sub.id} className="border border-slate-800 p-1.5 text-center font-black">
                                       {val === '' || val === undefined ? '-' : val}
                                    </td>
                                 );
                              })}
                           </tr>
                        ))}
                     </tbody>
                  </table>
                  <div className="mt-12 hidden print:flex justify-between px-10">
                     <div className="text-center flex flex-col items-center">
                        <div className="w-40 border-t border-slate-800 mb-1"></div>
                        <span className="text-[9px] font-black uppercase">Verified By</span>
                     </div>
                     <div className="text-center flex flex-col items-center">
                        <div className="w-40 border-t border-slate-800 mb-1"></div>
                        <span className="text-[9px] font-black uppercase">Controller of Exams</span>
                     </div>
                  </div>
               </div>
            </div>
          ) : (
             <div className="bg-white rounded-[3rem] border border-slate-200 shadow-sm overflow-hidden">
               <div className="p-8 border-b border-slate-100 bg-slate-50/50 flex justify-between items-center">
                  <h3 className="text-2xl font-black text-slate-900 tracking-tight">Institutional Sync Matrix</h3>
               </div>
               <div className="overflow-x-auto">
                 <table className="w-full text-left">
                   <thead className="bg-slate-50 text-slate-400 text-[10px] font-black uppercase tracking-widest">
                     <tr>
                       <th className="px-10 py-5 border-b">Module</th>
                       <th className="px-10 py-5 border-b text-center">INT Progress</th>
                       <th className="px-10 py-5 border-b text-center">EXT Progress</th>
                     </tr>
                   </thead>
                   <tbody className="divide-y divide-slate-100">
                     {allDeptSubjects.map(sub => {
                        const subMarks = marks.filter(m => m.subjectId === sub.id);
                        const intE = subMarks.filter(m => m.internal !== '').length;
                        const extE = subMarks.filter(m => m.external !== '').length;
                        const total = filteredStudents.length;
                        const intP = total > 0 ? (intE / total) * 100 : 0;
                        const extP = total > 0 ? (extE / total) * 100 : 0;
                        return (
                          <tr key={sub.id} className="hover:bg-slate-50/50 transition-colors">
                             <td className="px-10 py-4">
                                <div className="flex flex-col">
                                   <span className="font-black text-slate-800">{sub.code}</span>
                                   <span className="text-[10px] font-bold text-slate-400 uppercase">{sub.name}</span>
                                </div>
                             </td>
                             <td className="px-10 py-4 text-center">
                                <div className="flex flex-col items-center gap-1">
                                   <div className="w-20 h-1 bg-slate-100 rounded-full overflow-hidden"><div className="h-full bg-blue-500" style={{ width: `${intP}%` }}></div></div>
                                   <span className="text-[10px] font-black text-slate-900">{intP.toFixed(0)}%</span>
                                </div>
                             </td>
                             <td className="px-10 py-4 text-center">
                                {sub.category !== SubjectCategory.MANDATORY ? (
                                  <div className="flex flex-col items-center gap-1">
                                     <div className="w-20 h-1 bg-slate-100 rounded-full overflow-hidden"><div className="h-full bg-indigo-500" style={{ width: `${extP}%` }}></div></div>
                                     <span className="text-[10px] font-black text-slate-900">{extP.toFixed(0)}%</span>
                                  </div>
                                ) : <span className="text-[9px] font-black text-slate-300 uppercase italic">Excluded</span>}
                             </td>
                          </tr>
                        );
                     })}
                   </tbody>
                 </table>
               </div>
            </div>
          )}
        </div>
      </div>

      <style>{`
        @media print {
          .print\\:hidden { display: none !important; }
          body { background: white !important; margin: 0; padding: 0; color: black !important; }
          main { padding: 0 !important; margin: 0 !important; }
          .lg\\:col-span-3 { width: 100% !important; grid-column: span 4 / span 4 !important; }
          table { width: 100% !important; border-collapse: collapse !important; border: 1px solid black !important; }
          td, th { border: 1px solid black !important; padding: 4px !important; }
          th { background-color: #f8fafc !important; -webkit-print-color-adjust: exact; }
          @page { size: landscape; margin: 1cm; }
        }
      `}</style>
    </div>
  );
};

export default MarksEntry;
