
import React, { useState, useMemo } from 'react';
import { 
  BrainCircuit, 
  RefreshCw, 
  FileSpreadsheet, 
  Table as TableIcon,
  BarChart2,
  LayoutDashboard,
  GraduationCap,
  FileDown,
  Loader2,
  Info,
  Zap,
  Printer,
  ChevronRight,
  History,
  LayoutPanelLeft,
  FileBadge,
  PieChart,
  BarChart3
} from 'lucide-react';
import { Student, MarkEntry, Subject, SubjectCategory } from '../types';
import { DEPARTMENTS, SEMESTERS } from '../constants';
import { generateAnalysisSummary } from '../services/geminiService';

interface ResultAnalysisProps {
  students: Student[];
  marks: MarkEntry[];
  subjects: Subject[];
  ouTemplate: string[];
  academicYear: string;
}

type ViewMode = 'ledger' | 'subject-stats' | 'branch-wise' | 'subject-analysis';

const ResultAnalysis: React.FC<ResultAnalysisProps> = ({ students, marks, subjects, ouTemplate, academicYear }) => {
  const [loadingAI, setLoadingAI] = useState(false);
  const [isPreparingPDF, setIsPreparingPDF] = useState(false);
  const [aiSummary, setAiSummary] = useState<string | null>(null);
  const [activeView, setActiveView] = useState<ViewMode>('ledger');
  
  const [ledgerDept, setLedgerDept] = useState<string>(DEPARTMENTS[1]);
  const [ledgerSem, setLedgerSem] = useState<number>(1);

  // Core grade calculation engine following MJCET/OU regulations
  const getSubjectGradeDetails = (m: MarkEntry | undefined, sub: Subject) => {
    if (!m || (m.internal === '' && m.external === '')) {
       return { letter: '-', points: 0, failed: true, internal: '-', external: '-', isAbsent: false };
    }
    
    const isAbsent = m.internal === 'AB' || m.external === 'AB';
    const intVal = m.internal === 'AB' ? 'AB' : (m.internal === '' ? '-' : m.internal);
    const extVal = m.external === 'AB' ? 'AB' : (m.external === '' ? '-' : m.external);
    const intScore = m.internal === 'AB' ? 0 : (Number(m.internal) || 0);
    const extScore = m.external === 'AB' ? 0 : (Number(m.external) || 0);
    const isLab = sub.category === SubjectCategory.LAB || sub.category === SubjectCategory.PROJECT;
    
    // Mandatory subjects are internal-only
    if (sub.category === SubjectCategory.MANDATORY) {
      if (isAbsent) return { letter: 'AB', points: 0, failed: true, internal: intVal, external: extVal, isAbsent: true };
      const percentage = (intScore / 40) * 100;
      let grade = 'E'; let pts = 5;
      if (percentage >= 90) { grade = 'S'; pts = 10; }
      else if (percentage >= 80) { grade = 'A'; pts = 9; }
      else if (percentage >= 70) { grade = 'B'; pts = 8; }
      else if (percentage >= 60) { grade = 'C'; pts = 7; }
      else if (percentage >= 50) { grade = 'D'; pts = 6; }
      return { letter: grade, points: pts, failed: false, internal: intVal, external: 'N/A', isAbsent: false };
    }

    const internalMax = isLab ? 25 : 40;
    const externalMax = isLab ? 50 : 60;
    const totalMax = internalMax + externalMax;
    const totalScore = intScore + extScore;
    const percentage = (totalScore / totalMax) * 100;
    const passThreshold = isLab ? 0.50 : 0.40;
    
    const hasPassedHurdles = !isAbsent && 
                             (m.internal !== 'AB' && intScore >= (internalMax * passThreshold)) && 
                             (m.external !== 'AB' && extScore >= (externalMax * passThreshold));

    if (isAbsent || !hasPassedHurdles || percentage < 40) {
      return { letter: isAbsent ? 'AB' : 'F', points: 0, failed: true, internal: intVal, external: extVal, isAbsent };
    }

    let grade = 'E'; let pts = 5;
    if (percentage >= 90) { grade = 'S'; pts = 10; }
    else if (percentage >= 80) { grade = 'A'; pts = 9; }
    else if (percentage >= 70) { grade = 'B'; pts = 8; }
    else if (percentage >= 60) { grade = 'C'; pts = 7; }
    else if (percentage >= 50) { grade = 'D'; pts = 6; }
    else if (percentage >= 40) { grade = 'E'; pts = 5; }
    return { letter: grade, points: pts, failed: false, internal: intVal, external: extVal, isAbsent: false };
  };

  const ledgerContext = useMemo(() => {
    const contextStudents = students.filter(s => s.department === ledgerDept && s.semester === ledgerSem);
    const contextSubjects = subjects.filter(s => s.department === ledgerDept && s.semester === ledgerSem);
    
    const rows = contextStudents.map(student => {
      let totalWeightedPoints = 0; let totalCredits = 0; let hasFailed = false;
      const subjectResults = contextSubjects.map(sub => {
        const m = marks.find(mk => mk.rollNo === student.rollNo && mk.subjectId === sub.id);
        const details = getSubjectGradeDetails(m, sub);
        if (sub.credits > 0) { totalWeightedPoints += (details.points * sub.credits); totalCredits += sub.credits; }
        if (details.failed) hasFailed = true;
        return { subjectId: sub.id, grade: details.letter, internal: details.internal, external: details.external, details };
      });
      const sgpa = totalCredits > 0 ? (totalWeightedPoints / totalCredits).toFixed(2) : "0.00";
      return { rollNo: student.rollNo, name: student.name, studentObj: student, subjectResults, sgpa, status: hasFailed ? 'FAIL / PROMOTED' : 'PASSED' };
    });

    const subjectStats = contextSubjects.map(sub => {
      const subMarks = marks.filter(m => m.subjectId === sub.id && contextStudents.some(s => s.rollNo === m.rollNo));
      const totalEnrolled = contextStudents.length;
      const attempts = subMarks.filter(m => m.internal !== '' || m.external !== '').length;
      const absent = subMarks.filter(m => m.internal === 'AB' || m.external === 'AB').length;
      const pass = subMarks.filter(m => {
        const details = getSubjectGradeDetails(m, sub);
        return !details.failed && !details.isAbsent;
      }).length;
      const fail = attempts - pass - absent;
      const passRate = (attempts - absent) > 0 ? ((pass / (attempts - absent)) * 100).toFixed(1) : "0.0";
      
      return { id: sub.id, code: sub.code, name: sub.name, totalEnrolled, attempts, pass, fail, absent, passRate };
    });

    return { subjects: contextSubjects, rows, subjectStats };
  }, [students, marks, subjects, ledgerDept, ledgerSem]);

  const branchWiseStats = useMemo(() => {
    return DEPARTMENTS.map(dept => {
      const branchStudents = students.filter(s => s.department === dept && s.semester === ledgerSem);
      const branchSubjects = subjects.filter(s => s.department === dept && s.semester === ledgerSem);
      
      const admitted = branchStudents.length;
      let appeared = 0;
      let pass = 0;
      let absentCount = 0;

      branchStudents.forEach(student => {
        const studentMarks = marks.filter(m => m.rollNo === student.rollNo && branchSubjects.some(sub => sub.id === m.subjectId));
        if (studentMarks.length > 0) {
          const isAbsentGlobal = studentMarks.every(m => m.internal === 'AB' || m.external === 'AB');
          if (isAbsentGlobal) {
            absentCount++;
          } else {
            appeared++;
            // Check if passed all subjects
            let failedAny = false;
            branchSubjects.forEach(sub => {
               const m = studentMarks.find(mk => mk.subjectId === sub.id);
               const details = getSubjectGradeDetails(m, sub);
               if (details.failed) failedAny = true;
            });
            if (!failedAny) pass++;
          }
        } else {
          absentCount++;
        }
      });

      const fail = appeared - pass;
      const passRate = appeared > 0 ? ((pass / appeared) * 100).toFixed(1) : "0.0";

      return { branch: dept, admitted, appeared, absent: absentCount, pass, fail, passRate };
    });
  }, [students, marks, subjects, ledgerSem]);

  const subjectAnalysisStats = useMemo(() => {
    // Unique subjects across all branches for this semester
    const semSubjects = subjects.filter(s => s.semester === ledgerSem);
    const uniqueCodes = Array.from(new Set(semSubjects.map(s => s.code)));

    return uniqueCodes.map(code => {
      const subInfo = semSubjects.find(s => s.code === code)!;
      const relevantSubjectIds = semSubjects.filter(s => s.code === code).map(s => s.id);
      
      const subMarks = marks.filter(m => relevantSubjectIds.includes(m.subjectId));
      const appeared = subMarks.filter(m => m.internal !== 'AB' && m.external !== 'AB' && (m.internal !== '' || m.external !== '')).length;
      const absent = subMarks.filter(m => m.internal === 'AB' || m.external === 'AB').length;
      
      let pass = 0;
      subMarks.forEach(m => {
        const sub = semSubjects.find(s => s.id === m.subjectId);
        if (sub) {
          const details = getSubjectGradeDetails(m, sub);
          if (!details.failed && !details.isAbsent) pass++;
        }
      });

      const fail = appeared - pass;
      const passRate = appeared > 0 ? ((pass / appeared) * 100).toFixed(1) : "0.0";

      return { code, name: subInfo.name, appeared, absent, pass, fail, passRate };
    });
  }, [subjects, marks, ledgerSem]);

  const exportOuFormat = () => {
    if (ledgerContext.rows.length === 0) {
      alert("No synchronization data available for this context.");
      return;
    }

    const csvRows = [ouTemplate.join(",")];
    const collegeCode = "1604"; // Default MJCET code
    const yop = `06-${academicYear.split('-')[0]}`; // Formatted as MM-YYYY

    ledgerContext.rows.forEach(row => {
      row.subjectResults.forEach((res) => {
        const sub = subjects.find(s => s.id === res.subjectId);
        if (!sub) return;

        const subDetails = res.details;
        
        let subjectType = "T";
        if (sub.category === SubjectCategory.LAB || sub.category === SubjectCategory.PROJECT) subjectType = "P";
        else if (sub.category === SubjectCategory.MANDATORY) subjectType = "S";
        
        let resultStatus = subDetails.failed ? "F" : "P";
        if (subDetails.isAbsent) resultStatus = "Ab";

        const ouRow = ouTemplate.map(header => {
          switch(header) {
            case "COURSE": return "BE";
            case "BRANCH": return ledgerDept;
            case "SEMESTER": return ledgerSem;
            case "HT_NO": return row.rollNo;
            case "EXAM_TYPE": return "Regular";
            case "SUBJECT_APPEARED_STATUS": return subDetails.isAbsent ? "Absent" : "Present";
            case "SUBJECT_CODE": return sub.code;
            case "SUBJECT_TYPE": return subjectType;
            case "SUBJECT_MAX_MARKS": return (sub.category === SubjectCategory.LAB || sub.category === SubjectCategory.PROJECT) ? 50 : 60;
            case "SUBJECT_PASS_MARKS": return (sub.category === SubjectCategory.LAB || sub.category === SubjectCategory.PROJECT) ? 25 : 24;
            case "SUBJECT_INTERNAL_MAX_MARKS": return (sub.category === SubjectCategory.LAB || sub.category === SubjectCategory.PROJECT) ? 25 : 40;
            case "SUBJECT_AGGREGATE_MAX_MARKS": return 100;
            case "SUBJECT_AGGREGATE_PASS_MARKS": return 40;
            case "SUBJECT_CREDITS": return sub.credits;
            case "SUBJECT_NAME": return `"${sub.name}"`;
            case "SUBJECT_OBTAINED_MARKS": return subDetails.external === "AB" ? "AB" : subDetails.external;
            case "SUBJECT_MODERATION_MARKS": return 0;
            case "SUBJECT_GRACE_MARKS": return 0;
            case "SUBJECT_OBTAINED_INTERNAL_MARKS": return subDetails.internal === "AB" ? "AB" : subDetails.internal;
            case "AGGREGATE_OBTAINED_MARKS": {
              const ext = subDetails.external === "AB" ? 0 : Number(subDetails.external) || 0;
              const int = subDetails.internal === "AB" ? 0 : Number(subDetails.internal) || 0;
              return ext + int;
            }
            case "SUBJECT_RESULT": return resultStatus;
            case "GRADE_LETTER": return subDetails.letter;
            case "YOP": return yop;
            case "COLLEGE_CODE": return collegeCode;
            default: return "";
          }
        });
        csvRows.push(ouRow.join(","));
      });
    });

    const csvContent = "data:text/csv;charset=utf-8," + csvRows.join("\n");
    const link = document.createElement("a");
    link.setAttribute("href", encodeURI(csvContent));
    link.setAttribute("download", `OU_OFFICIAL_EXPORT_${ledgerDept}_S${ledgerSem}_${academicYear}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    alert("OFFICIAL OU EXPORT COMPLETED: Final master CSV generated following OU structure details (24 Columns).");
  };

  const exportLedgerXLS = () => {
    if (ledgerContext.rows.length === 0) {
      alert("No ledger data available to export for this context.");
      return;
    }

    const { subjects, rows } = ledgerContext;

    const headers = [
      "HT No", "Candidate Name",
      ...subjects.flatMap(sub => [
        `${sub.code} (Internal)`, `${sub.code} (External)`, `${sub.code} (Grade)`,
      ]),
      "SGPA", "Status"
    ];

    const csvRows = [headers.join(",")];

    rows.forEach(row => {
      const studentData = [`"${row.rollNo}"`, `"${row.name.replace(",", " ")}"`];
      const resultsData = subjects.map(sub => {
        const result = row.subjectResults.find(r => r.subjectId === sub.id);
        return result ? [`"${result.internal}"`, `"${result.external}"`, `"${result.grade}"`].join(",") : ",,";
      });
      const finalData = [`"${row.sgpa}"`, `"${row.status}"`];
      csvRows.push([...studentData, ...resultsData, ...finalData].join(","));
    });

    const csvContent = "data:text/csv;charset=utf-8," + csvRows.join("\n");
    const link = document.createElement("a");
    link.setAttribute("href", encodeURI(csvContent));
    link.setAttribute("download", `INSTITUTIONAL_LEDGER_${ledgerDept}_S${ledgerSem}_${academicYear}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    alert("Ledger successfully exported as an Excel-compatible CSV file.");
  };

  const handlePrintAudit = () => {
    setIsPreparingPDF(true);
    const originalTitle = document.title;
    let titleStr = "";
    switch(activeView) {
      case 'ledger': titleStr = `MJCET_LEDGER_${ledgerDept}_S${ledgerSem}`; break;
      case 'branch-wise': titleStr = `MJCET_BRANCH_ANALYSIS_S${ledgerSem}`; break;
      case 'subject-analysis': titleStr = `MJCET_SUBJECT_ANALYSIS_S${ledgerSem}`; break;
      case 'subject-stats': titleStr = `MJCET_STATS_${ledgerDept}_S${ledgerSem}`; break;
    }
    document.title = titleStr;
    setTimeout(() => {
      window.print();
      setIsPreparingPDF(false);
      document.title = originalTitle;
    }, 1500);
  };

  const runAISummary = async () => {
    setLoadingAI(true);
    try {
      const summary = await generateAnalysisSummary({ dept: ledgerDept, sem: ledgerSem, stats: ledgerContext.subjectStats });
      setAiSummary(summary);
    } catch (err) { setAiSummary("Error generating AI analysis."); }
    finally { setLoadingAI(false); }
  };

  return (
    <div className="space-y-10 animate-in fade-in slide-in-from-bottom-6 duration-700 pb-20">
      {isPreparingPDF && (
        <div className="fixed inset-0 z-[100] bg-slate-950/98 backdrop-blur-2xl flex flex-col items-center justify-center text-white p-12 text-center print:hidden">
          <Loader2 size={64} className="text-blue-500 animate-spin mb-8" />
          <h2 className="text-4xl font-black mb-4 tracking-tighter uppercase">Compiling Institutional Audit</h2>
          <p className="text-slate-400 font-bold max-w-md mx-auto leading-relaxed italic">Generating Formal Institutional Record Ledger...</p>
        </div>
      )}

      <header className="flex flex-col md:flex-row md:items-center justify-between gap-6 print:hidden">
        <div>
          <h1 className="text-4xl font-black text-slate-900 tracking-tight">Institutional Audit Suite</h1>
          <p className="text-slate-500 font-medium italic">Integrated Academic Performance Analysis & Governance.</p>
        </div>
        <div className="flex flex-wrap gap-4">
           <button 
             onClick={exportOuFormat}
             className="flex items-center gap-3 px-8 py-4 bg-slate-900 text-white rounded-2xl font-black text-xs uppercase tracking-widest shadow-xl hover:bg-slate-800 transition-all active:scale-95"
           >
             <FileBadge size={18} />
             Export OU Master
           </button>
           <button 
             onClick={exportLedgerXLS}
             className="flex items-center gap-3 px-8 py-4 bg-emerald-600 text-white rounded-2xl font-black text-xs uppercase tracking-widest shadow-xl shadow-emerald-100 hover:bg-emerald-700 transition-all active:scale-95"
           >
             <FileDown size={18} />
             Download Ledger (XLS)
           </button>
           <button 
             onClick={handlePrintAudit}
             className="flex items-center gap-3 px-8 py-4 bg-blue-600 text-white rounded-2xl font-black text-xs uppercase tracking-widest shadow-xl shadow-blue-100 hover:bg-blue-700 transition-all active:scale-95"
           >
             <Printer size={18} />
             Print to PDF
           </button>
        </div>
      </header>

      {aiSummary && (
        <div className="bg-gradient-to-br from-blue-700 to-indigo-800 p-12 rounded-[3.5rem] text-white shadow-2xl relative overflow-hidden animate-in zoom-in duration-500 print:hidden">
           <div className="absolute top-0 right-0 p-10 opacity-10 rotate-12"><Zap size={160} /></div>
           <div className="relative z-10">
              <h3 className="text-xs font-black uppercase tracking-[0.4em] text-blue-200 mb-8 flex items-center gap-3">
                 <History size={16} /> Controller of Examinations: Audit Note
              </h3>
              <p className="text-xl font-medium leading-relaxed italic border-l-4 border-blue-400 pl-8 py-2">{aiSummary}</p>
              <button onClick={() => setAiSummary(null)} className="mt-8 text-[10px] font-black uppercase tracking-widest text-blue-200 hover:text-white">Dismiss Note</button>
           </div>
        </div>
      )}

      <div className="bg-white p-10 rounded-[4rem] border border-slate-200 shadow-sm print:p-0 print:border-none print:shadow-none">
        <div className="flex flex-col md:flex-row items-center justify-between gap-8 mb-12 print:hidden">
           <div className="flex items-center gap-6">
              <div className="p-4 bg-slate-100 rounded-3xl text-slate-900">
                 <LayoutPanelLeft size={32} />
              </div>
              <div className="flex p-1.5 bg-slate-100 rounded-2xl border border-slate-200 overflow-x-auto whitespace-nowrap">
                <button onClick={() => setActiveView('ledger')} className={`px-6 py-3 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all ${activeView === 'ledger' ? 'bg-white text-blue-600 shadow-sm' : 'text-slate-400'}`}>Candidate Ledger</button>
                <button onClick={() => setActiveView('subject-stats')} className={`px-6 py-3 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all ${activeView === 'subject-stats' ? 'bg-white text-blue-600 shadow-sm' : 'text-slate-400'}`}>Subject Progress</button>
                <button onClick={() => setActiveView('branch-wise')} className={`px-6 py-3 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all ${activeView === 'branch-wise' ? 'bg-white text-blue-600 shadow-sm' : 'text-slate-400'}`}>Branch Analysis</button>
                <button onClick={() => setActiveView('subject-analysis')} className={`px-6 py-3 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all ${activeView === 'subject-analysis' ? 'bg-white text-blue-600 shadow-sm' : 'text-slate-400'}`}>Subject Wise</button>
              </div>
           </div>

           <div className="flex items-center gap-4 bg-slate-50 p-3 rounded-[2rem] border border-slate-200">
              {(activeView === 'ledger' || activeView === 'subject-stats') && (
                <select className="px-6 py-3 bg-white border border-slate-200 rounded-2xl font-black text-[10px] uppercase tracking-widest outline-none" value={ledgerDept} onChange={e => setLedgerDept(e.target.value)}>
                  {DEPARTMENTS.map(d => <option key={d} value={d}>{d}</option>)}
                </select>
              )}
              <select className="px-6 py-3 bg-white border border-slate-200 rounded-2xl font-black text-[10px] uppercase tracking-widest outline-none" value={ledgerSem} onChange={e => setLedgerSem(parseInt(e.target.value))}>
                {SEMESTERS.map(s => <option key={s} value={s}>Sem {s}</option>)}
              </select>
              <button onClick={runAISummary} className="p-3 bg-slate-900 text-white rounded-2xl hover:bg-slate-800 transition-all"><BrainCircuit size={18} /></button>
           </div>
        </div>

        {/* MJCET FORMAL PRINT HEADER */}
        <div className="hidden print:block text-center mb-8">
           <div className="flex flex-col items-center mb-4">
              <h2 className="text-2xl font-black text-slate-900">Muffakham Jah College of Engineering and Technology</h2>
              <p className="text-[10px] font-bold text-slate-500 uppercase">8-2-249-266, Road No. 3, Banjara Hills, Hyderabad 34</p>
              <p className="text-[10px] font-bold text-slate-500 uppercase">(UGC Autonomous Institution under Osmania University)</p>
              <h3 className="text-xl font-black uppercase mt-4 underline decoration-slate-900 underline-offset-8">Examination Branch</h3>
           </div>
           
           <div className="flex justify-center items-center gap-8 mt-6">
              <div className="text-[18px] font-black uppercase flex items-center gap-4">
                 <span>{activeView === 'branch-wise' ? '14' : activeView === 'subject-analysis' ? '18' : ''}</span>
                 <span className="tracking-[0.1em]">
                   {activeView === 'branch-wise' && 'Results Analysis - Branch wise'}
                   {activeView === 'subject-analysis' && 'Results Analysis - Subject wise'}
                   {activeView === 'ledger' && 'Institutional Result Ledger'}
                   {activeView === 'subject-stats' && 'Internal Subject Audit'}
                 </span>
              </div>
           </div>
        </div>

        {activeView === 'ledger' ? (
          <div className="overflow-x-auto print:overflow-visible">
            <table className="w-full border-collapse border-2 border-slate-900 text-[10px] print:text-[6.5pt] print:table-fixed">
              <thead className="bg-slate-100 text-center font-black">
                <tr>
                  <th rowSpan={2} className="border-2 border-slate-900 p-2 uppercase w-[80px] print:w-[8%] bg-slate-50">HT No.</th>
                  <th rowSpan={2} className="border-2 border-slate-900 p-2 uppercase text-left bg-slate-50 print:w-[20%]">Candidate Name</th>
                  {ledgerContext.subjects.map(sub => (
                    <th key={sub.id} colSpan={3} className="border-2 border-slate-900 p-1 uppercase bg-slate-100 leading-none align-top">
                      <div className="truncate text-[8px] print:text-[5.5pt] font-black">{sub.code}</div>
                      <div className="truncate text-[7px] print:text-[4.5pt] font-bold text-slate-500 mt-0.5">{sub.name}</div>
                    </th>
                  ))}
                  <th rowSpan={2} className="border-2 border-slate-900 p-2 uppercase bg-blue-50 text-blue-700 font-black print:w-[5%]">SGPA</th>
                  <th rowSpan={2} className="border-2 border-slate-900 p-2 uppercase bg-emerald-50 text-emerald-700 font-black print:w-[7%]">Status</th>
                </tr>
                <tr className="bg-slate-50">
                  {ledgerContext.subjects.map(sub => (
                    <React.Fragment key={`${sub.id}-heads`}>
                      <th className="border-2 border-slate-900 p-1 uppercase text-[7px] print:text-[4pt] font-black">I</th>
                      <th className="border-2 border-slate-900 p-1 uppercase text-[7px] print:text-[4pt] font-black">E</th>
                      <th className="border-2 border-slate-900 p-1 uppercase text-[7px] print:text-[4pt] font-black">G</th>
                    </React.Fragment>
                  ))}
                </tr>
              </thead>
              <tbody>
                {ledgerContext.rows.length > 0 ? ledgerContext.rows.map((row, i) => (
                  <tr key={row.rollNo} className="hover:bg-slate-50/50 print:break-inside-avoid">
                    <td className="border-2 border-slate-900 p-1.5 text-center font-black text-slate-900">{row.rollNo}</td>
                    <td className="border-2 border-slate-900 p-1.5 font-bold uppercase truncate text-slate-700">{row.name}</td>
                    {row.subjectResults.map((res, j) => (
                      <React.Fragment key={`${row.rollNo}-${j}`}>
                        <td className="border-2 border-slate-900 p-1 text-center font-medium text-slate-400 print:text-[5pt]">{res.internal}</td>
                        <td className="border-2 border-slate-900 p-1 text-center font-medium text-slate-400 print:text-[5pt]">{res.external}</td>
                        <td className={`border-2 border-slate-900 p-1 text-center font-black text-[11px] print:text-[7pt] ${res.grade === 'F' || res.grade === 'AB' ? 'text-rose-600 bg-rose-50/20' : 'text-emerald-700 bg-emerald-50/10'}`}>{res.grade}</td>
                      </React.Fragment>
                    ))}
                    <td className="border-2 border-slate-900 p-1.5 text-center font-black text-blue-800 bg-blue-50/10">{row.sgpa}</td>
                    <td className={`border-2 border-slate-900 p-1.5 text-center font-black ${row.status === 'PASSED' ? 'text-emerald-600' : 'text-rose-600'}`}>{row.status}</td>
                  </tr>
                )) : (
                  <tr><td colSpan={ledgerContext.subjects.length * 3 + 4} className="border-2 border-slate-900 p-40 text-center text-slate-300 italic font-black uppercase tracking-[0.5em]">No synchronization detected in dataset.</td></tr>
                )}
              </tbody>
            </table>
          </div>
        ) : activeView === 'branch-wise' ? (
          <div className="overflow-x-auto print:overflow-visible">
            <table className="w-full border-collapse border-2 border-slate-900 text-[14px] print:text-[10pt] print:table-fixed">
              <thead className="bg-slate-50 text-center font-black">
                <tr>
                  <th className="border-2 border-slate-900 p-4 w-[60px] print:w-[6%]">Sl. No</th>
                  <th className="border-2 border-slate-900 p-4 text-left print:w-[25%]">Branch</th>
                  <th className="border-2 border-slate-900 p-4 print:w-[15%]">Admitted</th>
                  <th className="border-2 border-slate-900 p-4 print:w-[15%]">Appeared</th>
                  <th className="border-2 border-slate-900 p-4 print:w-[12%]">Pass</th>
                  <th className="border-2 border-slate-900 p-4 print:w-[12%]">Fail</th>
                  <th className="border-2 border-slate-900 p-4 print:w-[15%]">% pass</th>
                </tr>
              </thead>
              <tbody>
                {branchWiseStats.map((b, i) => (
                  <tr key={i} className="text-center hover:bg-slate-50 transition-colors">
                    <td className="border-2 border-slate-900 p-4">{i + 1}</td>
                    <td className="border-2 border-slate-900 p-4 text-left font-black">{b.branch}</td>
                    <td className="border-2 border-slate-900 p-4 font-bold">{b.admitted}</td>
                    <td className="border-2 border-slate-900 p-4">{b.appeared}</td>
                    <td className="border-2 border-slate-900 p-4 font-black text-emerald-700">{b.pass}</td>
                    <td className="border-2 border-slate-900 p-4 font-black text-rose-700">{b.fail}</td>
                    <td className="border-2 border-slate-900 p-4 font-black bg-slate-50">{b.passRate}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : activeView === 'subject-analysis' ? (
          <div className="overflow-x-auto print:overflow-visible">
            <table className="w-full border-collapse border-2 border-slate-900 text-[14px] print:text-[10pt] print:table-fixed">
              <thead className="bg-slate-50 text-center font-black">
                <tr>
                  <th className="border-2 border-slate-900 p-4 w-[60px] print:w-[6%]">Sl. No</th>
                  <th className="border-2 border-slate-900 p-4 text-left print:w-[40%]">Subject</th>
                  <th className="border-2 border-slate-900 p-4 print:w-[10%]">Appeared</th>
                  <th className="border-2 border-slate-900 p-4 print:w-[10%]">Absent</th>
                  <th className="border-2 border-slate-900 p-4 print:w-[10%]">Pass</th>
                  <th className="border-2 border-slate-900 p-4 print:w-[10%]">Fail</th>
                  <th className="border-2 border-slate-900 p-4 print:w-[14%]">% pass</th>
                </tr>
              </thead>
              <tbody>
                {subjectAnalysisStats.map((s, i) => (
                  <tr key={i} className="text-center hover:bg-slate-50 transition-colors">
                    <td className="border-2 border-slate-900 p-4">{i + 1}</td>
                    <td className="border-2 border-slate-900 p-4 text-left font-black uppercase whitespace-normal leading-tight">
                      <div>{s.name}</div>
                      <div className="text-[10px] text-slate-400 mt-1 font-bold">{s.code}</div>
                    </td>
                    <td className="border-2 border-slate-900 p-4">{s.appeared}</td>
                    <td className="border-2 border-slate-900 p-4">{s.absent}</td>
                    <td className="border-2 border-slate-900 p-4 font-black text-emerald-700">{s.pass}</td>
                    <td className="border-2 border-slate-900 p-4 font-black text-rose-700">{s.fail}</td>
                    <td className="border-2 border-slate-900 p-4 font-black bg-slate-50">{s.passRate}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="overflow-x-auto animate-in fade-in slide-in-from-right-4 duration-500">
             <table className="w-full border-collapse border-2 border-slate-900 text-[14px] print:text-[9pt] print:table-fixed">
                <thead className="bg-slate-100 text-center font-black">
                   <tr className="bg-slate-900 text-white print:bg-slate-100 print:text-black">
                      <th colSpan={8} className="p-4 uppercase tracking-[0.2em] print:text-[11pt]">MJCET Institutional Subject Audit Matrix</th>
                   </tr>
                   <tr>
                      <th className="border-2 border-slate-900 p-4 uppercase text-left w-[140px] print:w-[15%]">Code</th>
                      <th className="border-2 border-slate-900 p-4 uppercase text-left print:w-[35%]">Course Description</th>
                      <th className="border-2 border-slate-900 p-4 uppercase bg-slate-50 print:w-[8%]">Enrolled</th>
                      <th className="border-2 border-slate-900 p-4 uppercase bg-blue-50 text-blue-700 print:w-[8%]">Attempts</th>
                      <th className="border-2 border-slate-900 p-4 uppercase bg-emerald-50 text-emerald-700 print:w-[8%]">Passed</th>
                      <th className="border-2 border-slate-900 p-4 uppercase bg-rose-50 text-rose-700 print:w-[8%]">Failed</th>
                      <th className="border-2 border-slate-900 p-4 uppercase bg-amber-50 text-amber-700 print:w-[8%]">Absent</th>
                      <th className="border-2 border-slate-900 p-4 uppercase bg-slate-900 text-white print:bg-slate-200 print:text-black print:w-[10%]">Pass Rate</th>
                   </tr>
                </thead>
                <tbody>
                   {ledgerContext.subjectStats.map((s, i) => (
                      <tr key={i} className="hover:bg-slate-50 transition-colors print:break-inside-avoid">
                         <td className="border-2 border-slate-900 p-4 font-black text-slate-900">{s.code}</td>
                         <td className="border-2 border-slate-900 p-4 font-bold text-slate-700 uppercase truncate">{s.name}</td>
                         <td className="border-2 border-slate-900 p-4 text-center font-bold text-slate-400">{s.totalEnrolled}</td>
                         <td className="border-2 border-slate-900 p-4 text-center font-black text-blue-600 bg-blue-50/10">{s.attempts}</td>
                         <td className="border-2 border-slate-900 p-4 text-center font-black text-emerald-600 bg-emerald-50/10">{s.pass}</td>
                         <td className="border-2 border-slate-900 p-4 text-center font-black text-rose-600 bg-rose-50/10">{s.fail}</td>
                         <td className="border-2 border-slate-900 p-4 text-center font-black text-amber-600 bg-amber-50/10">{s.absent}</td>
                         <td className="border-2 border-slate-900 p-4 text-center font-black text-slate-950 text-lg print:text-[10pt]">{s.passRate}%</td>
                      </tr>
                   ))}
                </tbody>
             </table>
          </div>
        )}

        <div className="hidden print:flex flex-col items-start mt-32 px-4 pb-20">
           <div className="text-center">
              <span className="text-[14px] font-black uppercase text-slate-900">Controller of Examination</span>
           </div>
        </div>
      </div>

      <style>{`
        @media print {
          .print\\:hidden { display: none !important; }
          body { 
            background: white !important; 
            margin: 0 !important; 
            padding: 0 !important;
            -webkit-print-color-adjust: exact !important; 
            print-color-adjust: exact !important;
            color: black !important;
          }
          main { padding: 0 !important; margin: 0 !important; }
          @page { size: A4 portrait; margin: 15mm !important; }
          table { border-collapse: collapse !important; border: 2pt solid black !important; table-layout: fixed !important; }
          th, td { border: 1.5pt solid black !important; padding: 6pt !important; overflow: hidden !important; text-overflow: ellipsis !important; white-space: normal !important; }
          .animate-in { animation: none !important; }
          tr { page-break-inside: avoid !important; }
          thead { display: table-header-group !important; }
          h2, h3, p { margin: 0 !important; }
        }
      `}</style>
    </div>
  );
};

export default ResultAnalysis;
