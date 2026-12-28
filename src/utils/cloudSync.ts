import { createEmptyWorkspace } from '../data/demoData';
import { isSupabaseConfigured, supabase } from '../lib/supabase';
import {
  AdmissionRequest,
  ClassSubjectAssignment,
  ExamConfig,
  FeeAccount,
  FeePayment,
  GradeRule,
  MarksheetEntry,
  SalaryPayment,
  SchoolAccount,
  SchoolClass,
  SchoolNotice,
  SchoolNotification,
  SchoolProfile,
  SchoolSection,
  SchoolWorkspaceData,
  Student,
  StudentComplaint,
  Teacher,
} from '../types';
import { loadSchools, loadWorkspaces, saveSchools, saveWorkspaces } from './storage';

interface SchoolRow {
  id: string;
  owner_name: string;
  school_name: string;
  email: string;
  username: string;
  password: string;
  mobile: string;
  address: string;
  status: SchoolAccount['status'];
  active: boolean;
  monthly_subscription: number;
  registered_at: string;
  approved_at: string | null;
  theme_accent: SchoolAccount['themeAccent'];
  profile: SchoolProfile | null;
  website: SchoolAccount['website'] | null;
}

interface SchoolSettingsRow {
  school_id: string;
  school_name: string;
  address: string;
  mobile: string;
  email: string;
  logo_url: string;
  principal_name: string;
  principal_id: string;
  principal_password: string;
  principal_signature_url: string;
  session_label: string;
}

const WORKSPACE_REALTIME_TABLES = [
  'school_classes',
  'school_sections',
  'students',
  'teachers',
  'salary_payments',
  'exams',
  'subject_assignments',
  'grade_rules',
  'marksheets',
  'fee_accounts',
  'fee_payments',
  'admission_requests',
  'complaints',
  'notifications',
  'notices',
] as const;

function schoolToRow(s: SchoolAccount): SchoolRow {
  return {
    id: s.id,
    owner_name: s.ownerName,
    school_name: s.schoolName,
    email: s.email,
    username: s.username,
    password: s.password,
    mobile: s.mobile,
    address: s.address,
    status: s.status,
    active: Boolean(s.active),
    monthly_subscription: Number(s.monthlySubscription || 1500),
    registered_at: s.registeredAt,
    approved_at: s.approvedAt || null,
    theme_accent: s.themeAccent || 'blue',
    profile: s.profile,
    website: s.website || null,
  };
}

function schoolToSettingsRow(s: SchoolAccount): SchoolSettingsRow {
  const p = s.profile;
  return {
    school_id: s.id,
    school_name: p?.schoolName || s.schoolName || '',
    address: p?.address || s.address || '',
    mobile: p?.mobile || s.mobile || '',
    email: p?.email || s.email || '',
    logo_url: p?.logoUrl || '',
    principal_name: p?.principalName || s.ownerName || '',
    principal_id: p?.principalId || `PRN-${s.id.slice(-4).toUpperCase()}`,
    principal_password: p?.principalPassword || 'principal123',
    principal_signature_url: p?.principalSignatureUrl || '',
    session_label: p?.sessionLabel || 'Academic Session 2026–27',
  };
}

function rowToSchool(r: SchoolRow, settings?: SchoolSettingsRow): SchoolAccount {
  const fallbackProfile: SchoolProfile = r.profile || {
    schoolName: r.school_name,
    address: r.address,
    mobile: r.mobile,
    email: r.email,
    logoUrl: '',
    principalName: r.owner_name,
    principalSignatureUrl: '',
    sessionLabel: 'Academic Session 2026–27',
  };
  const profile: SchoolProfile = settings
    ? {
        schoolName: settings.school_name || fallbackProfile.schoolName || r.school_name,
        address: settings.address || fallbackProfile.address || r.address,
        mobile: settings.mobile || fallbackProfile.mobile || r.mobile,
        email: settings.email || fallbackProfile.email || r.email,
        logoUrl: settings.logo_url || fallbackProfile.logoUrl || '',
        principalName: settings.principal_name || fallbackProfile.principalName || r.owner_name,
        principalId:
          settings.principal_id ||
          fallbackProfile.principalId ||
          `PRN-${r.id.slice(-4).toUpperCase()}`,
        principalPassword:
          settings.principal_password || fallbackProfile.principalPassword || 'principal123',
        principalSignatureUrl:
          settings.principal_signature_url || fallbackProfile.principalSignatureUrl || '',
        sessionLabel:
          settings.session_label || fallbackProfile.sessionLabel || 'Academic Session 2026–27',
      }
    : {
        ...fallbackProfile,
        principalId:
          fallbackProfile.principalId || `PRN-${r.id.slice(-4).toUpperCase()}`,
        principalPassword: fallbackProfile.principalPassword || 'principal123',
      };

  return {
    id: r.id,
    ownerName: r.owner_name,
    schoolName: r.school_name,
    email: r.email,
    username: r.username,
    password: r.password,
    mobile: r.mobile,
    address: r.address,
    status: r.status,
    active: Boolean(r.active),
    monthlySubscription: Number(r.monthly_subscription || 1500),
    registeredAt: r.registered_at,
    approvedAt: r.approved_at || undefined,
    themeAccent: r.theme_accent || 'blue',
    profile,
    website: r.website || undefined,
  };
}

// Generic helper to upsert current rows & delete removed rows strictly within one school_id
async function syncSchoolTable(
  table: string,
  schoolId: string,
  rows: Record<string, unknown>[],
  keyColumn: string
): Promise<boolean> {
  const client = supabase;
  if (!client) return false;
  try {
    if (rows.length > 0) {
      const { error: upsertErr } = await client
        .from(table)
        .upsert(rows, { onConflict: `school_id,${keyColumn}` });
      if (upsertErr) return false;
    }
    const { data: existing, error: selectErr } = await client
      .from(table)
      .select(keyColumn)
      .eq('school_id', schoolId);
    if (selectErr) return false;

    const keepSet = new Set(rows.map((r) => String(r[keyColumn])));
    const toDelete = ((existing || []) as unknown as Record<string, unknown>[])
      .map((r) => String(r[keyColumn]))
      .filter((k) => !keepSet.has(k));

    if (toDelete.length > 0) {
      const { error: delErr } = await client
        .from(table)
        .delete()
        .eq('school_id', schoolId)
        .in(keyColumn, toDelete);
      if (delErr) return false;
    }
    return true;
  } catch {
    return false;
  }
}

export async function fetchSchoolsRemote(): Promise<SchoolAccount[] | null> {
  const client = supabase;
  if (!client) return null;
  try {
    const [{ data, error }, settingsRes] = await Promise.all([
      client.from('schools').select('*').order('registered_at', { ascending: false }),
      client.from('school_settings').select('*'),
    ]);
    if (error || !data) return null;
    const settingsMap = new Map<string, SchoolSettingsRow>();
    if (!settingsRes.error && Array.isArray(settingsRes.data)) {
      for (const sr of settingsRes.data as SchoolSettingsRow[]) {
        settingsMap.set(sr.school_id, sr);
      }
    }
    return (data as SchoolRow[]).map((r) => rowToSchool(r, settingsMap.get(r.id)));
  } catch {
    return null;
  }
}

export async function upsertSchoolRemote(school: SchoolAccount): Promise<boolean> {
  const client = supabase;
  if (!client) return false;
  try {
    const { error } = await client
      .from('schools')
      .upsert(schoolToRow(school), { onConflict: 'id' });
    if (error) return false;
    // Also mirror settings into dedicated school_settings table (safe if table not yet created)
    await client
      .from('school_settings')
      .upsert(schoolToSettingsRow(school), { onConflict: 'school_id' });
    return true;
  } catch {
    return false;
  }
}

export async function deleteSchoolRemote(schoolId: string): Promise<boolean> {
  const client = supabase;
  if (!client || !schoolId) return false;
  try {
    const { error } = await client.from('schools').delete().eq('id', schoolId);
    return !error;
  } catch {
    return false;
  }
}

export async function fetchWorkspaceRemote(schoolId: string): Promise<SchoolWorkspaceData | null> {
  const client = supabase;
  if (!client || !schoolId) return null;
  try {
    const [
      clsRes,
      secRes,
      stuRes,
      tchRes,
      salRes,
      exRes,
      subRes,
      grdRes,
      mkRes,
      feeAccRes,
      feePayRes,
      admRes,
      cmpRes,
      ntfRes,
      ntcRes,
    ] = await Promise.all([
      client.from('school_classes').select('*').eq('school_id', schoolId),
      client.from('school_sections').select('*').eq('school_id', schoolId),
      client.from('students').select('*').eq('school_id', schoolId),
      client.from('teachers').select('*').eq('school_id', schoolId),
      client.from('salary_payments').select('*').eq('school_id', schoolId),
      client.from('exams').select('*').eq('school_id', schoolId),
      client.from('subject_assignments').select('*').eq('school_id', schoolId),
      client.from('grade_rules').select('*').eq('school_id', schoolId),
      client.from('marksheets').select('*').eq('school_id', schoolId),
      client.from('fee_accounts').select('*').eq('school_id', schoolId),
      client.from('fee_payments').select('*').eq('school_id', schoolId),
      client.from('admission_requests').select('*').eq('school_id', schoolId),
      client.from('complaints').select('*').eq('school_id', schoolId),
      client.from('notifications').select('*').eq('school_id', schoolId),
      client.from('notices').select('*').eq('school_id', schoolId),
    ]);

    // Check if dedicated relational tables exist
    const relationalReady = !clsRes.error && !stuRes.error && !tchRes.error;
    if (!relationalReady) {
      return null;
    }

    const empty = createEmptyWorkspace();

    const sectionsByClass = new Map<string, SchoolSection[]>();
    for (const s of (secRes.data || []) as Record<string, unknown>[]) {
      const cid = String(s.class_id || '');
      const list = sectionsByClass.get(cid) || [];
      list.push({
        id: String(s.id),
        name: String(s.name || ''),
        classTeacherId: s.class_teacher_id ? String(s.class_teacher_id) : undefined,
      });
      sectionsByClass.set(cid, list);
    }

    const classes: SchoolClass[] = ((clsRes.data || []) as Record<string, unknown>[]).map((c) => ({
      id: String(c.id),
      name: String(c.name || ''),
      defaultSessionFee: Number(c.default_session_fee || 0),
      sections: sectionsByClass.get(String(c.id)) || [],
    }));

    const students: Student[] = ((stuRes.data || []) as Record<string, unknown>[]).map((s) => ({
      id: String(s.id),
      rollNumber: String(s.roll_number || ''),
      name: String(s.name || ''),
      email: String(s.email || ''),
      classId: String(s.class_id || ''),
      sectionId: String(s.section_id || ''),
      fatherName: String(s.father_name || ''),
      motherName: String(s.mother_name || ''),
      mobile: String(s.mobile || ''),
      address: String(s.address || ''),
      photoUrl: String(s.photo_url || ''),
      admissionDate: String(s.admission_date || ''),
      documents: Array.isArray(s.documents) ? (s.documents as Student['documents']) : [],
    }));

    const teachers: Teacher[] = ((tchRes.data || []) as Record<string, unknown>[]).map((t) => ({
      id: String(t.id),
      teacherId: String(t.teacher_id || ''),
      name: String(t.name || ''),
      subject: String(t.subject || ''),
      assignedClassId: String(t.assigned_class_id || ''),
      assignedSectionId: String(t.assigned_section_id || ''),
      email: String(t.email || ''),
      mobile: String(t.mobile || ''),
      monthlySalary: Number(t.monthly_salary || 0),
      photoUrl: String(t.photo_url || ''),
      joinedDate: String(t.joined_date || ''),
    }));

    const salaryPayments: SalaryPayment[] = (
      (salRes.data || []) as Record<string, unknown>[]
    ).map((p) => ({
      id: String(p.id),
      teacherId: String(p.teacher_id || ''),
      month: String(p.month || ''),
      date: String(p.date || ''),
      amount: Number(p.amount || 0),
      note: String(p.note || ''),
    }));

    const exams: ExamConfig[] = ((exRes.data || []) as Record<string, unknown>[]).map((e) => ({
      id: String(e.id),
      name: String(e.name || ''),
      academicYear: String(e.academic_year || ''),
      dateLabel: String(e.date_label || ''),
    }));

    const subjectAssignments: ClassSubjectAssignment[] = (
      (subRes.data || []) as Record<string, unknown>[]
    ).map((sa) => ({
      classId: String(sa.class_id || ''),
      subjects: Array.isArray(sa.subjects)
        ? (sa.subjects as ClassSubjectAssignment['subjects'])
        : [],
    }));

    const gradeRules: GradeRule[] = ((grdRes.data || []) as Record<string, unknown>[]).map((g) => ({
      id: String(g.id),
      grade: String(g.grade || ''),
      minPercent: Number(g.min_percent || 0),
      maxPercent: Number(g.max_percent || 100),
      remark: String(g.remark || ''),
    }));

    const marksheets: MarksheetEntry[] = ((mkRes.data || []) as Record<string, unknown>[]).map(
      (m) => {
        const rawMarks = (m.marks && typeof m.marks === 'object' ? m.marks : {}) as Record<
          string,
          unknown
        >;
        const marks: Record<string, number> = {};
        let maxMarksMap: Record<string, number> | undefined;
        let passingMarksMap: Record<string, number> | undefined;
        for (const [k, v] of Object.entries(rawMarks)) {
          if (k === '__max' && v && typeof v === 'object') {
            maxMarksMap = v as Record<string, number>;
          } else if (k === '__pass' && v && typeof v === 'object') {
            passingMarksMap = v as Record<string, number>;
          } else {
            marks[k] = Number(v) || 0;
          }
        }
        return {
          id: String(m.id),
          studentId: String(m.student_id || ''),
          examId: String(m.exam_id || ''),
          classId: String(m.class_id || ''),
          sectionId: String(m.section_id || ''),
          marks,
          maxMarksMap,
          passingMarksMap,
          updatedAt: String(m.updated_at || ''),
        };
      }
    );

    const paymentsByStudent = new Map<string, FeePayment[]>();
    for (const p of (feePayRes.data || []) as Record<string, unknown>[]) {
      const sid = String(p.student_id || '');
      const list = paymentsByStudent.get(sid) || [];
      list.push({
        id: String(p.id),
        date: String(p.date || ''),
        amount: Number(p.amount || 0),
        mode: String(p.mode || 'Cash') as FeePayment['mode'],
        receiptNo: String(p.receipt_no || ''),
        note: String(p.note || ''),
      });
      paymentsByStudent.set(sid, list);
    }

    const feeAccounts: FeeAccount[] = ((feeAccRes.data || []) as Record<string, unknown>[]).map(
      (fa) => ({
        studentId: String(fa.student_id || ''),
        totalSessionFee: Number(fa.total_session_fee || 0),
        payments: paymentsByStudent.get(String(fa.student_id || '')) || [],
      })
    );

    const admissionRequests: AdmissionRequest[] = (
      (admRes.data || []) as Record<string, unknown>[]
    ).map((a) => ({
      id: String(a.id),
      studentName: String(a.student_name || ''),
      classId: String(a.class_id || ''),
      sectionId: String(a.section_id || ''),
      fatherName: String(a.father_name || ''),
      motherName: String(a.mother_name || ''),
      mobile: String(a.mobile || ''),
      email: String(a.email || ''),
      address: String(a.address || ''),
      previousSchool: String(a.previous_school || ''),
      submittedAt: String(a.submitted_at || ''),
      status: String(a.status || 'Pending') as AdmissionRequest['status'],
      assignedRollNumber: a.assigned_roll_number ? String(a.assigned_roll_number) : undefined,
    }));

    const complaints: StudentComplaint[] = ((cmpRes.data || []) as Record<string, unknown>[]).map(
      (c) => ({
        id: String(c.id),
        studentId: String(c.student_id || ''),
        rollNumber: String(c.roll_number || ''),
        studentName: String(c.student_name || ''),
        classId: String(c.class_id || ''),
        className: String(c.class_name || ''),
        sectionId: String(c.section_id || ''),
        sectionName: String(c.section_name || ''),
        classTeacherId: c.class_teacher_id ? String(c.class_teacher_id) : undefined,
        classTeacherName: String(c.class_teacher_name || 'Unassigned'),
        category: String(c.category || 'Other') as StudentComplaint['category'],
        subject: String(c.subject || ''),
        message: String(c.message || ''),
        submittedBy: String(c.submitted_by || ''),
        submittedAt: String(c.submitted_at || ''),
        status: String(c.status || 'Open') as StudentComplaint['status'],
      })
    );

    const notifications: SchoolNotification[] = (
      (ntfRes.data || []) as Record<string, unknown>[]
    ).map((n) => ({
      id: String(n.id),
      type: String(n.type || 'system') as SchoolNotification['type'],
      title: String(n.title || ''),
      message: String(n.message || ''),
      targetRole: String(n.target_role || 'admin') as SchoolNotification['targetRole'],
      targetTeacherId: n.target_teacher_id ? String(n.target_teacher_id) : undefined,
      targetTeacherName: n.target_teacher_name ? String(n.target_teacher_name) : undefined,
      relatedId: n.related_id ? String(n.related_id) : undefined,
      createdAt: String(n.created_at || ''),
      read: Boolean(n.read),
    }));

    const notices: SchoolNotice[] = ((ntcRes.data || []) as Record<string, unknown>[]).map((n) => ({
      id: String(n.id),
      title: String(n.title || ''),
      message: String(n.message || ''),
      audience: String(n.audience || 'all') as SchoolNotice['audience'],
      createdByRole: String(n.created_by_role || 'admin') as SchoolNotice['createdByRole'],
      createdByName: String(n.created_by_name || ''),
      createdAt: String(n.created_at || ''),
    }));

    const isAllEmpty =
      classes.length === 0 &&
      students.length === 0 &&
      teachers.length === 0 &&
      exams.length === 0 &&
      gradeRules.length === 0 &&
      marksheets.length === 0 &&
      feeAccounts.length === 0 &&
      admissionRequests.length === 0 &&
      complaints.length === 0 &&
      notifications.length === 0 &&
      notices.length === 0;

    if (isAllEmpty) return empty;

    return {
      classes: classes.length > 0 ? classes : empty.classes,
      students,
      teachers,
      salaryPayments,
      exams,
      subjectAssignments,
      gradeRules: gradeRules.length > 0 ? gradeRules : empty.gradeRules,
      marksheets,
      feeAccounts,
      admissionRequests,
      complaints,
      notifications,
      notices,
    };
  } catch {
    return null;
  }
}

export async function fetchAllWorkspacesRemote(
  schoolIds: string[]
): Promise<Record<string, SchoolWorkspaceData> | null> {
  if (!supabase) return null;
  const out: Record<string, SchoolWorkspaceData> = {};
  const results = await Promise.all(
    schoolIds.map(async (id) => ({ id, ws: await fetchWorkspaceRemote(id) }))
  );
  let anyRelational = false;
  for (const r of results) {
    if (r.ws) {
      anyRelational = true;
      out[r.id] = r.ws;
    }
  }
  return anyRelational || schoolIds.length === 0 ? out : null;
}

export async function upsertWorkspaceRemote(
  schoolId: string,
  ws: SchoolWorkspaceData
): Promise<boolean> {
  const client = supabase;
  if (!client || !schoolId) return false;

  const classRows = (ws.classes || []).map((c) => ({
    school_id: schoolId,
    id: c.id,
    name: c.name,
    default_session_fee: Number(c.defaultSessionFee || 0),
  }));

  const sectionRows = (ws.classes || []).flatMap((c) =>
    (c.sections || []).map((s) => ({
      school_id: schoolId,
      id: s.id,
      class_id: c.id,
      name: s.name,
      class_teacher_id: s.classTeacherId || null,
    }))
  );

  const studentRows = (ws.students || []).map((s) => ({
    school_id: schoolId,
    id: s.id,
    roll_number: s.rollNumber,
    name: s.name,
    email: s.email || '',
    class_id: s.classId || '',
    section_id: s.sectionId || '',
    father_name: s.fatherName || '',
    mother_name: s.motherName || '',
    mobile: s.mobile || '',
    address: s.address || '',
    photo_url: s.photoUrl || '',
    admission_date: s.admissionDate || '',
    documents: s.documents || [],
  }));

  const teacherRows = (ws.teachers || []).map((t) => ({
    school_id: schoolId,
    id: t.id,
    teacher_id: t.teacherId,
    name: t.name,
    subject: t.subject || '',
    assigned_class_id: t.assignedClassId || '',
    assigned_section_id: t.assignedSectionId || '',
    email: t.email || '',
    mobile: t.mobile || '',
    monthly_salary: Number(t.monthlySalary || 0),
    photo_url: t.photoUrl || '',
    joined_date: t.joinedDate || '',
  }));

  const salaryRows = (ws.salaryPayments || []).map((p) => ({
    school_id: schoolId,
    id: p.id,
    teacher_id: p.teacherId,
    month: p.month,
    date: p.date,
    amount: Number(p.amount || 0),
    note: p.note || '',
  }));

  const examRows = (ws.exams || []).map((e) => ({
    school_id: schoolId,
    id: e.id,
    name: e.name,
    academic_year: e.academicYear || '',
    date_label: e.dateLabel || '',
  }));

  const subjectRows = (ws.subjectAssignments || []).map((sa) => ({
    school_id: schoolId,
    class_id: sa.classId,
    subjects: sa.subjects || [],
  }));

  const gradeRows = (ws.gradeRules || []).map((g) => ({
    school_id: schoolId,
    id: g.id,
    grade: g.grade,
    min_percent: Number(g.minPercent || 0),
    max_percent: Number(g.maxPercent || 100),
    remark: g.remark || '',
  }));

  const marksheetRows = (ws.marksheets || []).map((m) => ({
    school_id: schoolId,
    id: m.id,
    student_id: m.studentId,
    exam_id: m.examId,
    class_id: m.classId || '',
    section_id: m.sectionId || '',
    marks: {
      ...(m.marks || {}),
      ...(m.maxMarksMap ? { __max: m.maxMarksMap } : {}),
      ...(m.passingMarksMap ? { __pass: m.passingMarksMap } : {}),
    },
    updated_at: m.updatedAt || '',
  }));

  const feeAccountRows = (ws.feeAccounts || []).map((fa) => ({
    school_id: schoolId,
    student_id: fa.studentId,
    total_session_fee: Number(fa.totalSessionFee || 0),
  }));

  const feePaymentRows = (ws.feeAccounts || []).flatMap((fa) =>
    (fa.payments || []).map((p) => ({
      school_id: schoolId,
      id: p.id,
      student_id: fa.studentId,
      date: p.date,
      amount: Number(p.amount || 0),
      mode: p.mode || 'Cash',
      receipt_no: p.receiptNo || '',
      note: p.note || '',
    }))
  );

  const admissionRows = (ws.admissionRequests || []).map((a) => ({
    school_id: schoolId,
    id: a.id,
    student_name: a.studentName,
    class_id: a.classId || '',
    section_id: a.sectionId || '',
    father_name: a.fatherName || '',
    mother_name: a.motherName || '',
    mobile: a.mobile || '',
    email: a.email || '',
    address: a.address || '',
    previous_school: a.previousSchool || '',
    submitted_at: a.submittedAt || '',
    status: a.status || 'Pending',
    assigned_roll_number: a.assignedRollNumber || null,
  }));

  const complaintRows = (ws.complaints || []).map((c) => ({
    school_id: schoolId,
    id: c.id,
    student_id: c.studentId,
    roll_number: c.rollNumber || '',
    student_name: c.studentName || '',
    class_id: c.classId || '',
    class_name: c.className || '',
    section_id: c.sectionId || '',
    section_name: c.sectionName || '',
    class_teacher_id: c.classTeacherId || null,
    class_teacher_name: c.classTeacherName || 'Unassigned',
    category: c.category || 'Other',
    subject: c.subject || '',
    message: c.message || '',
    submitted_by: c.submittedBy || '',
    submitted_at: c.submittedAt || '',
    status: c.status || 'Open',
  }));

  const notificationRows = (ws.notifications || []).map((n) => ({
    school_id: schoolId,
    id: n.id,
    type: n.type || 'system',
    title: n.title || '',
    message: n.message || '',
    target_role: n.targetRole || 'admin',
    target_teacher_id: n.targetTeacherId || null,
    target_teacher_name: n.targetTeacherName || null,
    related_id: n.relatedId || null,
    created_at: n.createdAt || '',
    read: Boolean(n.read),
  }));

  const noticeRows = (ws.notices || []).map((n) => ({
    school_id: schoolId,
    id: n.id,
    title: n.title || '',
    message: n.message || '',
    audience: n.audience || 'all',
    created_by_role: n.createdByRole || 'admin',
    created_by_name: n.createdByName || '',
    created_at: n.createdAt || '',
  }));

  const results = await Promise.all([
    syncSchoolTable('school_classes', schoolId, classRows, 'id'),
    syncSchoolTable('school_sections', schoolId, sectionRows, 'id'),
    syncSchoolTable('students', schoolId, studentRows, 'id'),
    syncSchoolTable('teachers', schoolId, teacherRows, 'id'),
    syncSchoolTable('salary_payments', schoolId, salaryRows, 'id'),
    syncSchoolTable('exams', schoolId, examRows, 'id'),
    syncSchoolTable('subject_assignments', schoolId, subjectRows, 'class_id'),
    syncSchoolTable('grade_rules', schoolId, gradeRows, 'id'),
    syncSchoolTable('marksheets', schoolId, marksheetRows, 'id'),
    syncSchoolTable('fee_accounts', schoolId, feeAccountRows, 'student_id'),
    syncSchoolTable('fee_payments', schoolId, feePaymentRows, 'id'),
    syncSchoolTable('admission_requests', schoolId, admissionRows, 'id'),
    syncSchoolTable('complaints', schoolId, complaintRows, 'id'),
    syncSchoolTable('notifications', schoolId, notificationRows, 'id'),
    syncSchoolTable('notices', schoolId, noticeRows, 'id'),
  ]);

  return results.every(Boolean);
}

const wsTimers = new Map<string, ReturnType<typeof setTimeout>>();
const pendingWorkspaces = new Map<string, SchoolWorkspaceData>();
let flushListenersAttached = false;

export function flushPendingWorkspaces(): void {
  if (!supabase || pendingWorkspaces.size === 0) return;
  const entries = Array.from(pendingWorkspaces.entries());
  pendingWorkspaces.clear();
  for (const [schoolId, ws] of entries) {
    const prevTimer = wsTimers.get(schoolId);
    if (prevTimer) {
      clearTimeout(prevTimer);
      wsTimers.delete(schoolId);
    }
    void upsertWorkspaceRemote(schoolId, ws).then((ok) => {
      if (!ok) pendingWorkspaces.set(schoolId, ws);
    });
  }
}

function ensureFlushListeners(): void {
  if (flushListenersAttached || typeof window === 'undefined') return;
  flushListenersAttached = true;
  window.addEventListener('pagehide', flushPendingWorkspaces);
  window.addEventListener('online', flushPendingWorkspaces);
}

export function upsertWorkspaceDebounced(
  schoolId: string,
  ws: SchoolWorkspaceData,
  delayMs = 80
): void {
  if (!supabase || !schoolId) return;
  ensureFlushListeners();
  pendingWorkspaces.set(schoolId, ws);
  const prevTimer = wsTimers.get(schoolId);
  if (prevTimer) clearTimeout(prevTimer);
  const timer = setTimeout(() => {
    wsTimers.delete(schoolId);
    const latest = pendingWorkspaces.get(schoolId);
    if (!latest) return;
    pendingWorkspaces.delete(schoolId);
    void upsertWorkspaceRemote(schoolId, latest).then((ok) => {
      if (!ok) pendingWorkspaces.set(schoolId, latest);
    });
  }, delayMs);
  wsTimers.set(schoolId, timer);
}

export async function fetchAppSettingRemote<T = string>(key: string): Promise<T | null> {
  const client = supabase;
  if (!client || !key) return null;
  try {
    const { data, error } = await client
      .from('app_settings')
      .select('value')
      .eq('key', key)
      .maybeSingle();
    if (error || !data) return null;
    return data.value as T;
  } catch {
    return null;
  }
}

export async function upsertAppSettingRemote<T = string>(
  key: string,
  value: T
): Promise<boolean> {
  const client = supabase;
  if (!client || !key) return false;
  try {
    const { error } = await client
      .from('app_settings')
      .upsert({ key, value }, { onConflict: 'key' });
    return !error;
  } catch {
    return false;
  }
}

export interface BootstrapResult {
  schools: SchoolAccount[];
  workspaces: Record<string, SchoolWorkspaceData>;
  source: 'supabase' | 'local';
}

export async function bootstrapCloudData(): Promise<BootstrapResult> {
  const localSchools = loadSchools();
  const localWorkspaces = loadWorkspaces();

  if (!isSupabaseConfigured || !supabase) {
    return { schools: localSchools, workspaces: localWorkspaces, source: 'local' };
  }

  const remoteSchools = await fetchSchoolsRemote();
  if (remoteSchools === null) {
    return { schools: localSchools, workspaces: localWorkspaces, source: 'local' };
  }

  if (remoteSchools.length === 0) {
    const emptySchools: SchoolAccount[] = [];
    const emptyWorkspaces: Record<string, SchoolWorkspaceData> = {};
    saveSchools(emptySchools);
    saveWorkspaces(emptyWorkspaces);
    return { schools: emptySchools, workspaces: emptyWorkspaces, source: 'supabase' };
  }

  const remoteWorkspaces = await fetchAllWorkspacesRemote(remoteSchools.map((s) => s.id));
  const mergedWorkspaces: Record<string, SchoolWorkspaceData> = {
    ...(remoteWorkspaces || {}),
  };

  saveSchools(remoteSchools);
  saveWorkspaces(mergedWorkspaces);
  return { schools: remoteSchools, workspaces: mergedWorkspaces, source: 'supabase' };
}

/**
 * Live sync for schools + school_settings across all laptops & mobiles.
 * Also refetches automatically whenever the browser tab regains focus.
 */
export function subscribeToSchools(onChange: (schools: SchoolAccount[]) => void): () => void {
  const client = supabase;
  if (!client) return () => undefined;

  const refresh = () => {
    void fetchSchoolsRemote().then((next) => {
      if (next !== null) {
        saveSchools(next);
        onChange(next);
      }
    });
  };

  const onVisible = () => {
    if (document.visibilityState === 'visible') refresh();
  };

  try {
    const channel = client
      .channel('apna-schools-live')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'schools' }, refresh)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'school_settings' }, refresh)
      .subscribe();
    window.addEventListener('focus', refresh);
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      window.removeEventListener('focus', refresh);
      document.removeEventListener('visibilitychange', onVisible);
      void client.removeChannel(channel);
    };
  } catch {
    return () => undefined;
  }
}

/**
 * Live sync for EVERY table of a school across all laptops & mobiles.
 * Debounces bursts of row changes and refetches on tab focus / mobile wake.
 */
export function subscribeToWorkspace(
  schoolId: string,
  onChange: (ws: SchoolWorkspaceData) => void
): () => void {
  const client = supabase;
  if (!client || !schoolId) return () => undefined;

  let timer: ReturnType<typeof setTimeout> | null = null;
  const refresh = () => {
    if (pendingWorkspaces.has(schoolId)) return; // avoid overwriting local unsaved edits
    if (timer) clearTimeout(timer);
    timer = setTimeout(() => {
      void fetchWorkspaceRemote(schoolId).then((next) => {
        if (next) {
          const all = loadWorkspaces();
          all[schoolId] = next;
          saveWorkspaces(all);
          onChange(next);
        }
      });
    }, 120);
  };

  const onVisible = () => {
    if (document.visibilityState === 'visible') refresh();
  };

  try {
    let ch = client.channel(`apna-school-live-${schoolId}`);
    for (const tbl of WORKSPACE_REALTIME_TABLES) {
      ch = ch.on(
        'postgres_changes',
        { event: '*', schema: 'public', table: tbl, filter: `school_id=eq.${schoolId}` },
        refresh
      );
    }
    ch.subscribe();
    window.addEventListener('focus', refresh);
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      if (timer) clearTimeout(timer);
      window.removeEventListener('focus', refresh);
      document.removeEventListener('visibilitychange', onVisible);
      void client.removeChannel(ch);
    };
  } catch {
    return () => undefined;
  }
}
