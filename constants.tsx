
import { Department, SubjectCategory, Student, Subject } from './types';

export const DEPARTMENTS = [
  Department.CIVIL,
  Department.CSE,
  Department.MECH,
  Department.ECE,
  Department.CSE_AI,
  Department.CSE_DS,
  Department.CSE_AIML
];

export const SEMESTERS = [1, 2, 3, 4, 5, 6, 7, 8];

export const ACADEMIC_YEARS = [
  '2025-26',
  '2026-27',
  '2027-28',
  '2028-29',
  '2029-30'
];

// Helper to generate unique IDs
const gid = (dept: string, sem: number, code: string) => `sub-${dept}-${sem}-${code}`;

/**
 * GROUP B - Physics Cycle First (CIVIL, MECH, ECE)
 * S1: Physics Cycle (Constitution, Matrices, Physics, PPS, BEE)
 * S2: Chemistry Cycle (Env Sci, Essence, English, Diff Eq, Chemistry, Electronic Devices)
 */
const getGroupBSubjects = (dept: string): Subject[] => [
  // SEMESTER 1 - Physics Cycle
  { id: gid(dept, 1, '25MC101PO'), name: 'Indian Constitution', code: '*25MC101PO', department: dept, semester: 1, category: SubjectCategory.MANDATORY, credits: 0 },
  { id: gid(dept, 1, '25BS101MT'), name: 'Matrices & Differential Calculus', code: '25BS101MT', department: dept, semester: 1, category: SubjectCategory.THEORY, credits: 4 },
  { id: gid(dept, 1, '25BS102PH'), name: 'Engineering Physics', code: '25BS102PH', department: dept, semester: 1, category: SubjectCategory.THEORY, credits: 4 },
  { id: gid(dept, 1, '25ES101CS'), name: 'Programming for Problem Solving', code: '25ES101CS', department: dept, semester: 1, category: SubjectCategory.THEORY, credits: 3 },
  { id: gid(dept, 1, '25ES102EE'), name: 'Basic Electrical Engineering', code: '25ES102EE', department: dept, semester: 1, category: SubjectCategory.THEORY, credits: 4 },
  { id: gid(dept, 1, '25BS151PH'), name: 'Engineering Physics Lab', code: '25BS151PH', department: dept, semester: 1, category: SubjectCategory.LAB, credits: 1 },
  { id: gid(dept, 1, '25ES151CS'), name: 'Programming for Problem Solving Lab', code: '25ES151CS', department: dept, semester: 1, category: SubjectCategory.LAB, credits: 1 },
  { id: gid(dept, 1, '25ES152CE'), name: 'Engineering Graphics', code: '25ES152CE', department: dept, semester: 1, category: SubjectCategory.LAB, credits: 2 },
  { id: gid(dept, 1, '25ES153EE'), name: 'Basic Electrical Engineering Lab', code: '25ES153EE', department: dept, semester: 1, category: SubjectCategory.LAB, credits: 1 },

  // SEMESTER 2 - Chemistry Cycle
  { id: gid(dept, 2, '25MC102CE'), name: 'Environmental Sciences', code: '*25MC102CE', department: dept, semester: 2, category: SubjectCategory.MANDATORY, credits: 0 },
  { id: gid(dept, 2, '25MC103PY'), name: 'Essence of Indian Traditional Knowledge', code: '*25MC103PY', department: dept, semester: 2, category: SubjectCategory.MANDATORY, credits: 0 },
  { id: gid(dept, 2, '25HS101EG'), name: 'English', code: '25HS101EG', department: dept, semester: 2, category: SubjectCategory.THEORY, credits: 2 },
  { id: gid(dept, 2, '25BS103MT'), name: 'Differential Equations & Numerical Methods', code: '25BS103MT', department: dept, semester: 2, category: SubjectCategory.THEORY, credits: 4 },
  { id: gid(dept, 2, '25BS104CH'), name: 'Engineering Chemistry', code: '25BS104CH', department: dept, semester: 2, category: SubjectCategory.THEORY, credits: 4 },
  { id: gid(dept, 2, '25ES105EC'), name: 'Electronic Devices', code: '25ES105EC', department: dept, semester: 2, category: SubjectCategory.THEORY, credits: 3 },
  { id: gid(dept, 2, '25HS151EG'), name: 'English Lab', code: '25HS151EG', department: dept, semester: 2, category: SubjectCategory.LAB, credits: 1 },
  { id: gid(dept, 2, '25BS152CH'), name: 'Engineering Chemistry Lab', code: '25BS152CH', department: dept, semester: 2, category: SubjectCategory.LAB, credits: 1 },
  { id: gid(dept, 2, '25ES154ME'), name: 'Engineering Workshop Practice', code: '25ES154ME', department: dept, semester: 2, category: SubjectCategory.LAB, credits: 2 },
  { id: gid(dept, 2, '25ES155EC'), name: 'Electronic Devices Lab', code: '25ES155EC', department: dept, semester: 2, category: SubjectCategory.LAB, credits: 1 },
];

/**
 * GROUP A - Chemistry Cycle First (CSE)
 * S1: Chemistry Cycle, S2: Physics Cycle
 */
const getGroupASubjects = (dept: string): Subject[] => {
  const chemSem = 1;
  const physSem = 2;

  return [
    // Chemistry Cycle Semester
    { id: gid(dept, chemSem, '25MC102CE'), name: 'Environmental Sciences', code: '*25MC102CE', department: dept, semester: chemSem, category: SubjectCategory.MANDATORY, credits: 0 },
    { id: gid(dept, chemSem, '25MC103PY'), name: 'Essence of Indian Traditional Knowledge', code: '*25MC103PY', department: dept, semester: chemSem, category: SubjectCategory.MANDATORY, credits: 0 },
    { id: gid(dept, chemSem, '25HS101EG'), name: 'English', code: '25HS101EG', department: dept, semester: chemSem, category: SubjectCategory.THEORY, credits: 2 },
    { id: gid(dept, chemSem, '25BS101MT'), name: 'Matrices & Differential Calculus', code: '25BS101MT', department: dept, semester: chemSem, category: SubjectCategory.THEORY, credits: 4 },
    { id: gid(dept, chemSem, '25BS104CH'), name: 'Engineering Chemistry', code: '25BS104CH', department: dept, semester: chemSem, category: SubjectCategory.THEORY, credits: 4 },
    { id: gid(dept, chemSem, '25ES101CS'), name: 'Programming for Problem Solving', code: '25ES101CS', department: dept, semester: chemSem, category: SubjectCategory.THEORY, credits: 3 },
    { id: gid(dept, chemSem, '25HS151EG'), name: 'English Lab', code: '25HS151EG', department: dept, semester: chemSem, category: SubjectCategory.LAB, credits: 1 },
    { id: gid(dept, chemSem, '25BS152CH'), name: 'Engineering Chemistry Lab', code: '25BS152CH', department: dept, semester: chemSem, category: SubjectCategory.LAB, credits: 1 },
    { id: gid(dept, chemSem, '25ES154ME'), name: 'Engineering Workshop Practice', code: '25ES154ME', department: dept, semester: chemSem, category: SubjectCategory.LAB, credits: 2 },
    { id: gid(dept, chemSem, '25ES151CS'), name: 'Programming for Problem Solving Lab', code: '25ES151CS', department: dept, semester: chemSem, category: SubjectCategory.LAB, credits: 1 },

    // Physics Cycle Semester
    { id: gid(dept, physSem, '25MC101PO'), name: 'Indian Constitution', code: '*25MC101PO', department: dept, semester: physSem, category: SubjectCategory.MANDATORY, credits: 0 },
    { id: gid(dept, physSem, '25ES102EE'), name: 'Basic Electrical Engineering', code: '25ES102EE', department: dept, semester: physSem, category: SubjectCategory.THEORY, credits: 4 },
    { id: gid(dept, physSem, '25BS102PH'), name: 'Engineering Physics', code: '25BS102PH', department: dept, semester: physSem, category: SubjectCategory.THEORY, credits: 4 },
    { id: gid(dept, physSem, '25BS103MT'), name: 'Differential Equations & Numerical Methods', code: '25BS103MT', department: dept, semester: physSem, category: SubjectCategory.THEORY, credits: 4 },
    { id: gid(dept, physSem, '25ES105CS'), name: 'Scientific Programming', code: '25ES105CS', department: dept, semester: physSem, category: SubjectCategory.THEORY, credits: 3 },
    { id: gid(dept, physSem, '25BS151PH'), name: 'Engineering Physics Lab', code: '25BS151PH', department: dept, semester: physSem, category: SubjectCategory.LAB, credits: 1 },
    { id: gid(dept, physSem, '25ES152CE'), name: 'Engineering Graphics', code: '25ES152CE', department: dept, semester: physSem, category: SubjectCategory.LAB, credits: 2 },
    { id: gid(dept, physSem, '25ES153EE'), name: 'Basic Electrical Engineering Lab', code: '25ES153EE', department: dept, semester: physSem, category: SubjectCategory.LAB, credits: 1 },
    { id: gid(dept, physSem, '25ES155CS'), name: 'Scientific Programming Lab', code: '25ES155CS', department: dept, semester: physSem, category: SubjectCategory.LAB, credits: 1 },
  ];
};

const generateMasterSubjectList = (): Subject[] => {
  let list: Subject[] = [];

  // Group B (Physics first - CIVIL, MECH, ECE, and specialized CSE branches)
  [
    Department.CIVIL, 
    Department.MECH, 
    Department.ECE, 
    Department.CSE_AI, 
    Department.CSE_DS, 
    Department.CSE_AIML
  ].forEach(dept => {
    list = [...list, ...getGroupBSubjects(dept)];
  });

  // Group A (Chemistry first - Standard CSE)
  [Department.CSE].forEach(dept => {
    list = [...list, ...getGroupASubjects(dept)];
  });

  return list;
};

export const INITIAL_STUDENTS: Student[] = [];

export const INITIAL_SUBJECTS: Subject[] = generateMasterSubjectList();
