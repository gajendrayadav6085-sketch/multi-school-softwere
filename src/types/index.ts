export type ApprovalStatus = 'Pending Approval' | 'Approved' | 'Rejected';

export type AppView =
  | 'landing'
  | 'register'
  | 'login'
  | 'superadmin'
  | 'schooladmin'
  | 'schoolwebsite';

export type SchoolModule =
  | 'dashboard'
  | 'student-admission'
  | 'student-admission-approval'
  | 'student-record'
  | 'student-promotion'
  | 'student-documents'
  | 'complaints'
  | 'notifications'
  | 'classes'
  | 'teacher-add'
  | 'teacher-record'
  | 'teacher-salary'
  | 'marksheet-add'
  | 'marksheet-record'
  | 'marksheet-customize'
  | 'marksheet-print'
  | 'fee-add'
  | 'fee-record'
  | 'notices'
  | 'settings';

export interface SchoolProfile {
  schoolName: string;
  address: string;
  mobile: string;
  email: string;
  logoUrl: string;
  principalName: string;
  principalId?: string;
  principalPassword?: string;
  principalSignatureUrl: string;
  sessionLabel: string;
}

export interface SchoolWebsiteConfig {
  created: boolean;
  slug: string;
  seoTitle: string;
  seoDescription: string;
  tagline: string;
  aboutText: string;
  publicityHighlights: string[];
  published: boolean;
  websiteFee: number;
  createdAt: string;
  studentAppUrl?: string;
  teacherAppUrl?: string;
}

export interface SchoolAccount {
  id: string;
  ownerName: string;
  schoolName: string;
  email: string;
  username: string;
  password: string;
  mobile: string;
  address: string;
  status: ApprovalStatus;
  active: boolean;
  monthlySubscription: number;
  registeredAt: string;
  approvedAt?: string;
  themeAccent: 'blue' | 'indigo' | 'violet';
  profile: SchoolProfile;
  website?: SchoolWebsiteConfig;
}

export interface SchoolSection {
  id: string;
  name: string;
  classTeacherId?: string;
}

export interface SchoolClass {
  id: string;
  name: string;
  defaultSessionFee: number;
  sections: SchoolSection[];
}

export interface StudentDocument {
  id: string;
  name: string;
  imageDataUrl: string;
  uploadedAt: string;
  source: 'camera' | 'upload';
}

export interface Student {
  id: string;
  rollNumber: string; // Unique 10-digit editable ID
  name: string;
  email: string;
  classId: string;
  sectionId: string;
  fatherName: string;
  motherName: string;
  mobile: string;
  address: string;
  photoUrl: string;
  admissionDate: string;
  documents: StudentDocument[];
}

export interface AdmissionRequest {
  id: string;
  studentName: string;
  classId: string;
  sectionId: string;
  fatherName: string;
  motherName: string;
  mobile: string;
  email: string;
  address: string;
  previousSchool: string;
  submittedAt: string;
  status: 'Pending' | 'Approved' | 'Rejected';
  assignedRollNumber?: string;
}

export interface StudentComplaint {
  id: string;
  studentId: string;
  rollNumber: string;
  studentName: string;
  classId: string;
  className: string;
  sectionId: string;
  sectionName: string;
  classTeacherId?: string;
  classTeacherName: string;
  category: 'Academic' | 'Discipline' | 'Transport' | 'Fee / Office' | 'Bullying / Safety' | 'Other';
  subject: string;
  message: string;
  submittedBy: string;
  submittedAt: string;
  status: 'Open' | 'In Review' | 'Resolved';
}

export interface SchoolNotification {
  id: string;
  type: 'admission' | 'complaint' | 'system';
  title: string;
  message: string;
  targetRole: 'admin' | 'teacher' | 'both';
  targetTeacherId?: string;
  targetTeacherName?: string;
  relatedId?: string;
  createdAt: string;
  read: boolean;
}

export interface SchoolNotice {
  id: string;
  title: string;
  message: string;
  audience: 'all' | 'students' | 'teachers';
  createdByRole: 'admin' | 'principal';
  createdByName: string;
  createdAt: string;
}

export interface Teacher {
  id: string;
  teacherId: string; // Unique generated ID
  name: string;
  subject: string;
  assignedClassId: string;
  assignedSectionId: string;
  email: string;
  mobile: string;
  monthlySalary: number;
  photoUrl: string;
  joinedDate: string;
}

export interface SalaryPayment {
  id: string;
  teacherId: string; // matches Teacher.id
  month: string; // YYYY-MM
  date: string; // YYYY-MM-DD
  amount: number;
  note: string;
}

export interface SubjectConfig {
  id: string;
  name: string;
  maxMarks: number;
  passingMarks: number;
}

export interface ClassSubjectAssignment {
  classId: string;
  subjects: SubjectConfig[];
}

export interface GradeRule {
  id: string;
  grade: string;
  minPercent: number;
  maxPercent: number;
  remark: string;
}

export interface ExamConfig {
  id: string;
  name: string;
  academicYear: string;
  dateLabel: string;
}

export interface MarksheetEntry {
  id: string;
  studentId: string;
  examId: string;
  classId: string;
  sectionId: string;
  marks: Record<string, number>; // subjectId -> obtained marks
  maxMarksMap?: Record<string, number>; // subjectId -> exam max marks
  passingMarksMap?: Record<string, number>; // subjectId -> exam passing marks
  updatedAt: string;
}

export interface FeePayment {
  id: string;
  date: string; // YYYY-MM-DD
  amount: number;
  mode: 'Cash' | 'UPI' | 'Bank Transfer' | 'Cheque';
  receiptNo: string;
  note: string;
}

export interface FeeAccount {
  studentId: string;
  totalSessionFee: number;
  payments: FeePayment[];
}

export interface SchoolWorkspaceData {
  classes: SchoolClass[];
  students: Student[];
  teachers: Teacher[];
  salaryPayments: SalaryPayment[];
  exams: ExamConfig[];
  subjectAssignments: ClassSubjectAssignment[];
  gradeRules: GradeRule[];
  marksheets: MarksheetEntry[];
  feeAccounts: FeeAccount[];
  admissionRequests: AdmissionRequest[];
  complaints: StudentComplaint[];
  notifications: SchoolNotification[];
  notices: SchoolNotice[];
}

export interface ToastItem {
  id: string;
  type: 'success' | 'error' | 'info' | 'warning';
  message: string;
}

export interface ConfirmState {
  title: string;
  description: string;
  confirmLabel?: string;
  danger?: boolean;
  onConfirm: () => void;
}
