import React, { useState, useMemo } from 'react';
import { Search, School, GraduationCap, Printer, AlertTriangle } from 'lucide-react';
import { Student, MarkEntry, Subject, SubjectCategory } from '../types';

interface ResultMemoProps {
  students: Student[];
  marks: MarkEntry[];
  subjects: Subject[];
  academicYear: string;
}

const ResultMemo: React.FC<ResultMemoProps> = ({ students, marks, subjects, academicYear }) => {
  const [searchRoll, setSearchRoll] = useState('');
  const [selectedStudent, setSelectedStudent] = useState<Student | null>(null);

  const calculateGrade = (m: MarkEntry, sub: Subject) => {
    const isAbsent = m.internal === 'AB' || m.external === 'AB';
    if (isAbsent) return { letter: 'AB', points: 0, failed: true };

    const isLabOrProject = sub.category === SubjectCategory.LAB || sub.category === SubjectCategory.PROJECT;
    const isMandatory = sub.category === SubjectCategory.MANDATORY;
    const intScore = Number(m.internal) || 0;
    const extScore = Number(m.external) || 0;
    
    let percentage = 0;
    if (isMandatory) {
      percentage = (intScore / 40) * 100;
      if (percentage >= 90) return { letter: 'S', points: 10, failed: false };
      if (percentage >= 80) return { letter: 'A', points: 9, failed: false };
      if (percentage >= 70) return { letter: 'B', points: 8, failed: false };
      if (percentage >= 60) return { letter: 'C', points: 7, failed: false };
      if (percentage >= 50) return { letter: 'D', points: 6, failed: false };
      return { letter: 'E', points: 5, failed: false }; 
    }

    const internalMax = isLabOrProject ? 25 : 40;
    const externalMax = isLabOrProject ? 50 : 60;
    const totalMax = internalMax + externalMax;
    const totalScore = intScore + extScore;
    percentage = (totalScore / totalMax) * 100;
    const passThreshold = isLabOrProject ? 0.50 : 0.40;
    
    // Pass hurdles for individual components (CIE/SEE)
    const hasPassedHurdles = intScore >= (internalMax * passThreshold) && extScore >= (externalMax * passThreshold);

    if (!hasPassedHurdles || percentage < 40) return { letter: 'F', points: 0, failed: true };
    if (percentage >= 90) return { letter: 'S', points: 10, failed: false };
    if (percentage >= 80) return { letter: 'A', points: 9, failed: false };
    if (percentage >= 70) return { letter: 'B', points: 8, failed: false };
    if (percentage >= 60) return { letter: 'C', points: 7, failed: false };
    if (percentage >= 50) return { letter: 'D', points: 6, failed: false };
    if (percentage >= 40) return { letter: 'E', points: 5, failed: false };
    return { letter: 'F', points: 0, failed: true };
  };

  const studentResult = useMemo(() => {
    if (!selectedStudent) return null;
    const studentMarks = marks.filter(m => m.rollNo === selectedStudent.rollNo);
    const details = studentMarks.map(m => {
      const sub = subjects.find(s => s.id === m.subjectId);
      if (!sub) return null;
      const grade = calculateGrade(m, sub);
      return { code: sub.code, name: sub.name, credits: sub.credits, gradeSecured: grade.letter, points: grade.points, failed: grade.failed };
    }).filter(d => d !== null) as any[];

    const creditSubjects = details.filter(d => d.credits > 0);
    const totalWeightedPoints = creditSubjects.reduce((acc, d) => acc + (d.points * d.credits), 0);
    const totalCredits = creditSubjects.reduce((acc, d) => acc + d.credits, 0);
    
    const isOverallPass = details.length > 0 && details.every(d => !d.failed);
    const sgpaNum = totalCredits > 0 ? (totalWeightedPoints / totalCredits) : 0;
    
    return { 
      details, 
      sgpa: sgpaNum.toFixed(2), 
      status: isOverallPass ? 'PASSED' : 'FAIL / PROMOTED', 
      totalCredits, 
      isOverallPass 
    };
  }, [selectedStudent, marks, subjects]);

  const handleSearch = () => {
    const student = students.find(s => s.rollNo.trim().toLowerCase() === searchRoll.trim().toLowerCase());
    if (student) setSelectedStudent(student);
    else { alert('Hall Ticket Number mismatch. Please verify entry.'); setSelectedStudent(null); }
  };

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="space-y-8 pb-20 animate-in fade-in duration-500">
      <header className="flex flex-col md:flex-row md:items-center justify-between gap-6 print:hidden">
        <div>
          <h1 className="text-4xl font-black text-slate-900 tracking-tight">Academic Transcripts</h1>
          <p className="text-slate-500 font-medium">View formal statement of marks for candidate validation.</p>
        </div>
        {selectedStudent && (
          <button 
            onClick={handlePrint}
            className="flex items-center gap-3 px-8 py-4 bg-slate-900 text-white rounded-2xl font-black text-xs uppercase tracking-widest shadow-xl hover:bg-slate-800 transition-all active:scale-95"
          >
            <Printer size={18} />
            Print Transcript
          </button>
        )}
      </header>

      <div className="bg-white p-8 rounded-[2.5rem] border border-slate-200 shadow-sm print:hidden">
        <div className="flex flex-col md:flex-row gap-6 items-end">
          <div className="flex-1 space-y-3">
            <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Candidate Hall Ticket No.</label>
            <div className="relative group">
              <Search className="absolute left-6 top-1/2 -translate-y-1/2 text-slate-400" size={20} />
              <input 
                type="text" 
                className="w-full pl-16 pr-8 py-5 bg-slate-50 border border-slate-200 rounded-[1.5rem] font-bold text-lg text-slate-900 outline-none focus:ring-4 focus:ring-blue-500/10 transition-all"
                placeholder="1604-XX-XXX-XXX"
                value={searchRoll}
                onChange={e => setSearchRoll(e.target.value)}
                onKeyPress={e => e.key === 'Enter' && handleSearch()}
              />
            </div>
          </div>
          <button onClick={handleSearch} className="px-10 py-5 bg-blue-600 text-white rounded-[1.5rem] font-black text-xs uppercase tracking-widest hover:bg-blue-700 transition-all shadow-xl h-[68px] active:scale-95">View Transcript</button>
        </div>
      </div>

      {selectedStudent && studentResult && (
        <div className="bg-white p-12 mx-auto max-w-[850px] border-4 border-slate-900 rounded-[0.5rem] shadow-2xl print:shadow-none print:border-2 print:p-8">
          <div className="flex flex-col items-center text-center mb-8 border-b-4 border-slate-900 pb-6">
            <div className="flex items-center gap-6 mb-3 w-full justify-center">
              <div className="w-20 h-20 bg-blue-700 text-white rounded-full flex items-center justify-center shadow-lg"><School size={48} /></div>
              <div className="text-center">
                <p className="text-[11px] font-black text-slate-600 uppercase tracking-[0.2em] mb-0.5">Sultan-Ul-Uloom Education Society's</p>
                <h1 className="text-2xl font-black text-slate-900 uppercase tracking-tight leading-none mb-0.5">Muffakham Jah College of Engineering & Technology</h1>
                <p className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">(Autonomous Institution) Affiliated to Osmania University</p>
              </div>
            </div>
          </div>

          <div className="text-center mb-6">
            <h2 className="text-base font-black uppercase tracking-tight bg-slate-100 py-3 inline-block px-10 rounded-full border-2 border-slate-200 shadow-sm print:shadow-none print:bg-transparent">
               Official Statement of Marks / Result Memo
            </h2>
            <div className="flex justify-between items-center text-[12px] font-black uppercase text-slate-600 mt-6 px-4">
               <span>HT NO: <span className="text-slate-950 font-black">{selectedStudent.rollNo}</span></span>
               <span>Examination: B.E. Semester {selectedStudent.semester}</span>
               <span>Session: {academicYear}</span>
            </div>
          </div>

          <table className="w-full border-collapse border-2 border-slate-900 text-[12px] mb-6">
            <thead><tr className="bg-slate-50"><th colSpan={4} className="border-2 border-slate-900 p-3 text-center uppercase font-black tracking-widest bg-slate-100">Candidate Information</th></tr></thead>
            <tbody>
              <tr><td className="border-2 border-slate-900 p-3 font-bold w-[25%] uppercase bg-slate-50/50">Candidate Name</td><td className="border-2 border-slate-900 p-3 uppercase font-black text-slate-950">{selectedStudent.name}</td><td className="border-2 border-slate-900 p-3 font-bold w-[25%] uppercase bg-slate-50/50">Gender</td><td className="border-2 border-slate-900 p-3 uppercase">{selectedStudent.gender}</td></tr>
              <tr><td className="border-2 border-slate-900 p-3 font-bold uppercase bg-slate-50/50">Father's Name</td><td className="border-2 border-slate-900 p-3 uppercase font-black text-slate-950">{selectedStudent.parentName}</td><td className="border-2 border-slate-900 p-3 font-bold uppercase bg-slate-50/50">Department</td><td className="border-2 border-slate-900 p-3 uppercase font-black">{selectedStudent.department}</td></tr>
            </tbody>
          </table>

          <table className="w-full border-collapse border-2 border-slate-900 text-[12px] mb-6">
            <thead className="bg-slate-50 font-black text-center">
              <tr><th colSpan={5} className="border-2 border-slate-900 p-3 text-center uppercase bg-slate-100 tracking-widest">Assessment Detail</th></tr>
              <tr className="bg-slate-50/50">
                <td className="border-2 border-slate-900 p-2 w-[15%]">Code</td>
                <td className="border-2 border-slate-900 p-2 w-[55%] text-left">Course Description</td>
                <td className="border-2 border-slate-900 p-2 w-[10%]">Credits</td>
                <td className="border-2 border-slate-900 p-2 w-[10%]">Grade</td>
                <td className="border-2 border-slate-900 p-2 w-[10%]">Points</td>
              </tr>
            </thead>
            <tbody>
              {studentResult.details.length > 0 ? studentResult.details.map((row: any, i: number) => (
                <tr key={i} className="text-center font-medium">
                  <td className="border-2 border-slate-900 p-2 font-bold">{row.code}</td>
                  <td className="border-2 border-slate-900 p-2 text-left uppercase font-medium">{row.name}</td>
                  <td className="border-2 border-slate-900 p-2">{row.credits}</td>
                  <td className={`border-2 border-slate-900 p-2 font-black text-lg ${row.gradeSecured === 'F' || row.gradeSecured === 'AB' ? 'text-rose-600' : 'text-slate-950'}`}>{row.gradeSecured}</td>
                  <td className="border-2 border-slate-900 p-2 font-black">{row.points}</td>
                </tr>
              )) : (
                <tr><td colSpan={5} className="border-2 border-slate-900 p-12 text-center text-slate-300 italic uppercase tracking-widest font-black">No Examination Records Found</td></tr>
              )}
            </tbody>
          </table>

          <div className="grid grid-cols-2 gap-4 mb-10">
            <div className="border-2 border-slate-900 p-6 rounded-xl flex flex-col items-center justify-center gap-1 bg-slate-50 print:bg-transparent">
               <span className="text-[10px] font-black uppercase text-slate-500 tracking-[0.15em]">Semester Status</span>
               <span className={`text-2xl font-black ${studentResult.isOverallPass ? 'text-emerald-700' : 'text-rose-700'}`}>{studentResult.status}</span>
            </div>
            <div className="border-2 border-slate-900 p-6 rounded-xl flex flex-col items-center justify-center gap-1 bg-slate-50 print:bg-transparent">
               <span className="text-[10px] font-black uppercase text-slate-500 tracking-[0.15em]">Current SGPA</span>
               {studentResult.isOverallPass ? (
                 <span className="text-3xl font-black text-slate-950">{studentResult.sgpa}</span>
               ) : (
                 <div className="flex flex-col items-center">
                   <span className="text-3xl font-black text-slate-300">---</span>
                   <div className="flex items-center gap-1 mt-1 text-slate-400">
                     <AlertTriangle size={10} />
                     <span className="text-[8px] font-black uppercase">Hidden due to backlog</span>
                   </div>
                 </div>
               )}
            </div>
          </div>

          <div className="flex justify-between items-end mt-20 px-10 mb-8">
             <div className="text-center flex flex-col items-center">
                <div className="w-48 border-t-2 border-slate-900 mb-2"></div>
                <span className="text-[10px] font-black uppercase tracking-widest text-slate-600">Office Seal</span>
             </div>
             <div className="text-center flex flex-col items-center">
                <div className="w-48 border-t-2 border-slate-900 mb-2"></div>
                <span className="text-[10px] font-black uppercase tracking-widest text-slate-600">Controller of Examinations</span>
             </div>
          </div>
          
          <div className="mt-8 text-center border-t border-slate-100 pt-6">
             <p className="text-[9px] font-bold text-slate-400 uppercase italic leading-tight">
               This is a computer-generated institutional memo issued by the MJCET Examination Branch.<br/>
               Verification through the central ERP gateway is recommended for official validation.
             </p>
          </div>
        </div>
      )}

      {!selectedStudent && (
        <div className="flex flex-col items-center justify-center p-32 bg-white rounded-[4rem] border-4 border-slate-100 border-dashed">
          <GraduationCap size={80} className="text-slate-200 mb-8" />
          <h3 className="text-2xl font-black text-slate-400 uppercase tracking-[0.3em]">Transcript Engine</h3>
          <p className="text-slate-300 font-bold italic mt-2 text-center">Enter candidate hall ticket number to visualize formal statement of marks.</p>
        </div>
      )}

      <style>{`
        @media print {
          .print\\:hidden { display: none !important; }
          body { 
            background: white !important; 
            margin: 0 !important; 
            padding: 0 !important;
            -webkit-print-color-adjust: exact !important; 
            print-color-adjust: exact !important;
          }
          main { padding: 0 !important; margin: 0 !important; }
          @page { size: auto; margin: 15mm; }
          .shadow-2xl { box-shadow: none !important; }
        }
      `}</style>
    </div>
  );
};

export default ResultMemo;
