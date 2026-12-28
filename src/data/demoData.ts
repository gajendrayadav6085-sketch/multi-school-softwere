import {
  GradeRule,
  SchoolAccount,
  SchoolWorkspaceData,
} from '../types';

export const APNA_SCHOOL_LOGO = './src/assets/images/apna_school_logo_1798421141647.jpg';
export const HERO_BG_IMAGE = './src/assets/images/hero_school_dashboard_1798419892658.jpg';
export const DEMO_CREST_LOGO = './src/assets/images/school_crest_badge_1798419890667.jpg';
export const DEMO_PRINCIPAL_AVATAR = './src/assets/images/avatar_principal_demo_1798419891567.jpg';
export const DEMO_STUDENT_AVATAR = './src/assets/images/avatar_student_sample_1798419893454.jpg';

export const DEFAULT_GRADE_RULES: GradeRule[] = [
  { id: 'g1', grade: 'A+', minPercent: 90, maxPercent: 100, remark: 'Outstanding' },
  { id: 'g2', grade: 'A', minPercent: 80, maxPercent: 89.99, remark: 'Excellent' },
  { id: 'g3', grade: 'B+', minPercent: 70, maxPercent: 79.99, remark: 'Very Good' },
  { id: 'g4', grade: 'B', minPercent: 60, maxPercent: 69.99, remark: 'Good' },
  { id: 'g5', grade: 'C', minPercent: 45, maxPercent: 59.99, remark: 'Satisfactory' },
  { id: 'g6', grade: 'D', minPercent: 33, maxPercent: 44.99, remark: 'Pass' },
  { id: 'g7', grade: 'F', minPercent: 0, maxPercent: 32.99, remark: 'Needs Improvement' },
];

export const INITIAL_SCHOOLS: SchoolAccount[] = [];

export function createEmptyWorkspace(): SchoolWorkspaceData {
  return {
    classes: [
      {
        id: 'cls_1',
        name: 'Class 1',
        defaultSessionFee: 12000,
        sections: [{ id: 'sec_1a', name: 'A' }],
      },
    ],
    students: [],
    teachers: [],
    salaryPayments: [],
    exams: [],
    subjectAssignments: [],
    gradeRules: DEFAULT_GRADE_RULES.map((g) => ({ ...g })),
    marksheets: [],
    feeAccounts: [],
    admissionRequests: [],
    complaints: [],
    notifications: [],
    notices: [],
  };
}

export const INITIAL_WORKSPACES: Record<string, SchoolWorkspaceData> = {};
