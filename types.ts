
export enum Department {
  CIVIL = 'CIVIL',
  CSE = 'CSE',
  MECH = 'MECH',
  ECE = 'ECE',
  CSE_AI = 'CSE(AI)',
  CSE_DS = 'CSE(DS)',
  CSE_AIML = 'CSE(AIML)'
}

export enum SubjectCategory {
  THEORY = 'Theory',
  LAB = 'Lab',
  MANDATORY = 'Mandatory',
  INTERNSHIP = 'Internship',
  PROJECT = 'Project'
}

export enum MarkType {
  INTERNAL = 'Internal',
  EXTERNAL = 'External'
}

export interface Student {
  rollNo: string;
  name: string;
  parentName: string;
  gender: string;
  department: string;
  semester: number;
  course?: string;
  medium?: string;
}

export interface Subject {
  id: string;
  name: string;
  code: string;
  department: string;
  semester: number;
  category: SubjectCategory;
  credits: number; 
}

export interface MarkEntry {
  rollNo: string;
  subjectId: string;
  internal: number | string; 
  external: number | string; 
  semester: number;
}

export interface AnalysisData {
  department: string;
  passPercentage: number;
  averageScore: number;
  totalStudents: number;
}
