import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  BookOpen,
  CheckCircle2,
  Copy,
  Download,
  ExternalLink,
  GraduationCap,
  Mail,
  MapPin,
  MessageSquareWarning,
  Phone,
  Search,
  Smartphone,
  Sparkles,
  UserCheck,
} from 'lucide-react';
import {
  AdmissionRequest,
  SchoolAccount,
  SchoolWorkspaceData,
  StudentComplaint,
} from '../../types';
import { generateUid, todayISO } from '../../utils/helpers';
import { getSchoolAppUrl } from '../../utils/storage';
import { Avatar, INPUT_CLASS, LABEL_CLASS, Modal } from '../common/UI';

const STUDENT_APP_PLANNED = [
  'View Daily Attendance & Class Timetable',
  'Download Marksheets & Exam Results',
  'Check Fee Dues & Payment Receipts',
  'Homework, Notices & School Announcements',
  'Raise Student/Parent Complaints directly to Class Teacher',
];

const TEACHER_APP_PLANNED = [
  'Mark Class & Section Attendance from Phone',
  'Instant Notification when a Student Complaint is assigned',
  'Enter Subject-wise Exam Marks',
  'View Salary Payment History & Carry-Forward Balance',
  'Message Parents & Share Class Notices',
];

export function SchoolWebsiteView({
  school,
  data,
  onSubmitAdmissionRequest,
  onSubmitComplaint,
  onBack,
  onToast,
}: {
  school: SchoolAccount;
  data: SchoolWorkspaceData;
  onSubmitAdmissionRequest: (req: AdmissionRequest) => void;
  onSubmitComplaint: (complaint: StudentComplaint) => void;
  onBack: () => void;
  onToast: (msg: string, type?: 'success' | 'error' | 'info' | 'warning') => void;
}) {
  const site = school.website;
  const seoTitle = site?.seoTitle?.trim() || school.profile.schoolName;
  const seoDescription =
    site?.seoDescription?.trim() ||
    `Official website of ${seoTitle}. ${school.profile.address}. Online admission request, student complaint portal, and mobile apps.`;

  // Inject dynamic SEO title, meta description, OpenGraph, and Schema.org School JSON-LD
  useEffect(() => {
    const prevTitle = document.title;
    const prevDescEl = document.querySelector('meta[name="description"]');
    const prevDesc = prevDescEl?.getAttribute('content') || '';
    const prevOgTitleEl = document.querySelector('meta[property="og:title"]');
    const prevOgTitle = prevOgTitleEl?.getAttribute('content') || '';
    const prevOgDescEl = document.querySelector('meta[property="og:description"]');
    const prevOgDesc = prevOgDescEl?.getAttribute('content') || '';

    document.title = `${seoTitle} — Official School Website`;
    prevDescEl?.setAttribute('content', seoDescription);
    prevOgTitleEl?.setAttribute('content', seoTitle);
    prevOgDescEl?.setAttribute('content', seoDescription);

    const scriptId = 'school-website-jsonld';
    let script = document.getElementById(scriptId) as HTMLScriptElement | null;
    if (!script) {
      script = document.createElement('script');
      script.id = scriptId;
      script.type = 'application/ld+json';
      document.head.appendChild(script);
    }
    script.textContent = JSON.stringify({
      '@context': 'https://schema.org',
      '@type': 'School',
      name: seoTitle,
      description: seoDescription,
      address: school.profile.address,
      telephone: school.profile.mobile,
      email: school.profile.email,
      url: window.location.href,
    });

    return () => {
      document.title = prevTitle;
      prevDescEl?.setAttribute('content', prevDesc);
      prevOgTitleEl?.setAttribute('content', prevOgTitle);
      prevOgDescEl?.setAttribute('content', prevOgDesc);
      document.getElementById(scriptId)?.remove();
    };
  }, [seoTitle, seoDescription, school.profile.address, school.profile.mobile, school.profile.email]);

  // Admission request state
  const [admName, setAdmName] = useState('');
  const [admClassId, setAdmClassId] = useState(data.classes[0]?.id || '');
  const [admFather, setAdmFather] = useState('');
  const [admMother, setAdmMother] = useState('');
  const [admMobile, setAdmMobile] = useState('');
  const [admEmail, setAdmEmail] = useState('');
  const [admAddress, setAdmAddress] = useState('');
  const [admPrevSchool, setAdmPrevSchool] = useState('');
  const [admSubmittedRef, setAdmSubmittedRef] = useState('');

  // Complaint state (MUST search & select student first!)
  const [stuQuery, setStuQuery] = useState('');
  const [selectedStudentId, setSelectedStudentId] = useState('');
  const [cmpCategory, setCmpCategory] = useState<StudentComplaint['category']>('Academic');
  const [cmpSubject, setCmpSubject] = useState('');
  const [cmpMessage, setCmpMessage] = useState('');
  const [cmpSubmittedBy, setCmpSubmittedBy] = useState('');
  const [cmpDoneText, setCmpDoneText] = useState('');

  // App preview modal
  const [appModal, setAppModal] = useState<'student' | 'teacher' | null>(null);

  const matchedStudents = useMemo(() => {
    const q = stuQuery.trim().toLowerCase();
    if (!q) return data.students.slice(0, 6);
    return data.students.filter(
      (s) =>
        s.name.toLowerCase().includes(q) ||
        s.rollNumber.toLowerCase().includes(q) ||
        s.fatherName.toLowerCase().includes(q)
    );
  }, [data.students, stuQuery]);

  const selectedStudent = data.students.find((s) => s.id === selectedStudentId);
  const selectedClass = selectedStudent
    ? data.classes.find((c) => c.id === selectedStudent.classId)
    : undefined;
  const selectedSection = selectedClass?.sections.find(
    (s) => s.id === selectedStudent?.sectionId
  );
  const assignedTeacher = selectedSection?.classTeacherId
    ? data.teachers.find((t) => t.id === selectedSection.classTeacherId)
    : undefined;

  const handleAdmissionSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!admName.trim() || !admClassId || !admMobile.trim()) {
      onToast('Please enter student name, class, and mobile number.', 'error');
      return;
    }
    const cls = data.classes.find((c) => c.id === admClassId);
    const req: AdmissionRequest = {
      id: generateUid('adm'),
      studentName: admName.trim(),
      classId: admClassId,
      sectionId: cls?.sections[0]?.id || '',
      fatherName: admFather.trim(),
      motherName: admMother.trim(),
      mobile: admMobile.trim(),
      email: admEmail.trim(),
      address: admAddress.trim(),
      previousSchool: admPrevSchool.trim(),
      submittedAt: todayISO(),
      status: 'Pending',
    };
    onSubmitAdmissionRequest(req);
    setAdmSubmittedRef(req.id.toUpperCase());
    setAdmName('');
    setAdmFather('');
    setAdmMother('');
    setAdmMobile('');
    setAdmEmail('');
    setAdmAddress('');
    setAdmPrevSchool('');
    onToast('Admission request sent to School Admin Approval queue!', 'success');
  };

  const handleComplaintSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedStudent) {
      onToast('Please search and select a student before submitting a complaint.', 'warning');
      return;
    }
    if (!cmpSubject.trim() || !cmpMessage.trim()) {
      onToast('Please enter complaint subject and details.', 'error');
      return;
    }

    const complaint: StudentComplaint = {
      id: generateUid('cmp'),
      studentId: selectedStudent.id,
      rollNumber: selectedStudent.rollNumber,
      studentName: selectedStudent.name,
      classId: selectedStudent.classId,
      className: selectedClass?.name || 'Unassigned',
      sectionId: selectedStudent.sectionId,
      sectionName: selectedSection?.name || '—',
      classTeacherId: assignedTeacher?.id,
      classTeacherName: assignedTeacher?.name || 'Not Assigned',
      category: cmpCategory,
      subject: cmpSubject.trim(),
      message: cmpMessage.trim(),
      submittedBy: cmpSubmittedBy.trim() || `${selectedStudent.name} / Parent`,
      submittedAt: todayISO(),
      status: 'Open',
    };

    onSubmitComplaint(complaint);
    setCmpDoneText(
      assignedTeacher
        ? `Complaint registered for ${selectedStudent.name} (${selectedClass?.name || ''}-${selectedSection?.name || ''}). Notification delivered to School Admin AND Class Teacher ${assignedTeacher.name}.`
        : `Complaint registered for ${selectedStudent.name}. Notification delivered to School Admin (assign a class teacher in Classes to notify teacher directly).`
    );
    setCmpSubject('');
    setCmpMessage('');
    setCmpSubmittedBy('');
    onToast('Complaint submitted and notifications sent!', 'success');
  };

  const highlights =
    site?.publicityHighlights && site.publicityHighlights.length > 0
      ? site.publicityHighlights
      : [
          'Experienced & Dedicated Teachers',
          'Smart Digital Classrooms',
          'Computer & Science Labs',
          'Discipline & Safe Campus',
          'Sports & Co-Curricular Activities',
          'Transparent Fee & Result Portal',
        ];

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100">
      {/* Top School Heading Bar — Strictly branded to the School itself */}
      <header className="sticky top-0 z-40 border-b border-slate-200 dark:border-slate-800 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <Avatar
              src={school.profile.logoUrl}
              name={seoTitle}
              size="md"
              className="bg-white"
            />
            <div className="min-w-0">
              <h1 className="font-display font-bold text-base sm:text-lg text-slate-900 dark:text-white truncate">
                {seoTitle}
              </h1>
              <p className="text-[11px] sm:text-xs text-slate-500 dark:text-slate-400 truncate">
                {school.profile.address}
              </p>
            </div>
          </div>

          <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600 dark:text-slate-300">
            <a href="#school-about" className="hover:text-blue-700 dark:hover:text-blue-400 whitespace-nowrap">About</a>
            <a href="#school-admission" className="hover:text-blue-700 dark:hover:text-blue-400 whitespace-nowrap">Admission</a>
            <a href="#school-complaint" className="hover:text-blue-700 dark:hover:text-blue-400 whitespace-nowrap">Complaint</a>
            <a href="#school-apps" className="hover:text-blue-700 dark:hover:text-blue-400 whitespace-nowrap">Apps</a>
          </nav>

          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-semibold hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer whitespace-nowrap"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Back
          </button>
        </div>
      </header>

      {/* Hero Banner with Complete School Details */}
      <section className="relative bg-gradient-to-br from-blue-950 via-indigo-950 to-slate-900 text-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-20">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
            <div className="lg:col-span-8">
              <p className="text-xs sm:text-sm font-semibold tracking-wider text-blue-300 uppercase">
                {school.profile.sessionLabel}
              </p>
              <h2
                className="mt-2 font-display font-bold tracking-tight leading-tight text-white"
                style={{ fontSize: 'clamp(2rem, 4vw, 3.25rem)', textWrap: 'balance' }}
              >
                {seoTitle}
              </h2>
              <p className="mt-3 text-base sm:text-lg text-blue-100 max-w-2xl">
                {site?.tagline || 'Quality Education, Strong Values & Modern Campus'}
              </p>

              <div className="mt-6 flex flex-wrap gap-x-6 gap-y-2 text-xs sm:text-sm text-slate-200">
                <span className="inline-flex items-center gap-1.5">
                  <MapPin className="w-4 h-4 text-blue-300 shrink-0" />
                  {school.profile.address}
                </span>
                <span className="inline-flex items-center gap-1.5 font-mono">
                  <Phone className="w-4 h-4 text-blue-300 shrink-0" />
                  {school.profile.mobile}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Mail className="w-4 h-4 text-blue-300 shrink-0" />
                  {school.profile.email}
                </span>
              </div>

              <div className="mt-8 flex flex-wrap gap-3">
                <a
                  href="#school-admission"
                  className="px-6 py-3 rounded-lg bg-blue-600 hover:bg-blue-500 text-white font-semibold text-sm transition-colors whitespace-nowrap"
                >
                  Apply for Admission
                </a>
                <a
                  href="#school-complaint"
                  className="px-6 py-3 rounded-lg border border-white/25 bg-white/10 hover:bg-white/20 text-white font-semibold text-sm transition-colors whitespace-nowrap"
                >
                  Submit Student Complaint
                </a>
                <a
                  href="#school-apps"
                  className="px-6 py-3 rounded-lg border border-emerald-400/40 bg-emerald-600/20 hover:bg-emerald-600/35 text-emerald-100 font-semibold text-sm transition-colors whitespace-nowrap"
                >
                  Download Mobile Apps
                </a>
              </div>
            </div>

            <div className="lg:col-span-4">
              <div className="rounded-2xl border border-white/15 bg-white/10 backdrop-blur-md p-6 text-center space-y-3">
                <Avatar
                  src={school.profile.logoUrl}
                  name={seoTitle}
                  size="xl"
                  className="w-24 h-24 mx-auto bg-white"
                />
                <div>
                  <p className="font-display font-bold text-lg">{school.profile.principalName}</p>
                  <p className="text-xs text-blue-200">Principal · {seoTitle}</p>
                </div>
                <div className="pt-3 border-t border-white/15 grid grid-cols-2 gap-3 text-xs">
                  <div>
                    <p className="font-mono text-xl font-bold tabular-nums">{data.classes.length}</p>
                    <p className="text-blue-200">Classes</p>
                  </div>
                  <div>
                    <p className="font-mono text-xl font-bold tabular-nums">{data.teachers.length}</p>
                    <p className="text-blue-200">Teachers</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Publicity & About School */}
      <section id="school-about" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
          <div className="lg:col-span-5">
            <p className="text-sm font-semibold text-blue-700 dark:text-blue-400">About Our School</p>
            <h3 className="mt-2 font-display text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white">
              Building confident learners for the future
            </h3>
            <p className="mt-4 text-sm sm:text-base text-slate-600 dark:text-slate-300 leading-relaxed">
              {site?.aboutText ||
                `${seoTitle} offers a disciplined, nurturing, and technology-enabled campus focused on academic excellence, moral values, and active parent engagement.`}
            </p>
          </div>

          <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-4">
            {highlights.map((item, idx) => (
              <div
                key={`${item}_${idx}`}
                className="p-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 flex items-start gap-3"
              >
                <Sparkles className="w-4 h-4 text-blue-700 dark:text-blue-400 mt-1 shrink-0" />
                <div>
                  <p className="font-display font-semibold text-sm text-slate-900 dark:text-white">
                    {item}
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    Available for enrolled students in {school.profile.sessionLabel}.
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Admission Form Request */}
      <section
        id="school-admission"
        className="bg-white dark:bg-slate-900/60 border-y border-slate-200 dark:border-slate-800 py-16"
      >
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto mb-8">
            <p className="text-sm font-semibold text-blue-700 dark:text-blue-400">Online Admission</p>
            <h3 className="mt-1.5 font-display text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white">
              Admission Form Request
            </h3>
            <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
              Submit student details below. Your request goes straight into the School Admin&apos;s Student Admission Approval queue.
            </p>
          </div>

          {admSubmittedRef && (
            <div className="mb-6 rounded-xl border border-emerald-200 dark:border-emerald-900/60 bg-emerald-50 dark:bg-emerald-950/40 p-4 flex items-start gap-3 text-sm text-emerald-900 dark:text-emerald-200">
              <CheckCircle2 className="w-5 h-5 shrink-0 mt-0.5" />
              <div>
                <p className="font-semibold">Admission request submitted!</p>
                <p className="text-xs mt-0.5">
                  Reference ID: <span className="font-mono">{admSubmittedRef}</span>. School Admin has been notified for approval.
                </p>
              </div>
            </div>
          )}

          <form
            onSubmit={handleAdmissionSubmit}
            className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 sm:p-8 grid grid-cols-1 sm:grid-cols-2 gap-4"
          >
            <div>
              <label className={LABEL_CLASS}>Student Name *</label>
              <input className={INPUT_CLASS} value={admName} onChange={(e) => setAdmName(e.target.value)} placeholder="Full name" required />
            </div>
            <div>
              <label className={LABEL_CLASS}>Class Applying For *</label>
              <select className={INPUT_CLASS} value={admClassId} onChange={(e) => setAdmClassId(e.target.value)} required>
                {data.classes.map((c) => (
                  <option key={c.id} value={c.id}>{c.name}</option>
                ))}
              </select>
            </div>
            <div>
              <label className={LABEL_CLASS}>Father&apos;s Name</label>
              <input className={INPUT_CLASS} value={admFather} onChange={(e) => setAdmFather(e.target.value)} placeholder="Father's name" />
            </div>
            <div>
              <label className={LABEL_CLASS}>Mother&apos;s Name</label>
              <input className={INPUT_CLASS} value={admMother} onChange={(e) => setAdmMother(e.target.value)} placeholder="Mother's name" />
            </div>
            <div>
              <label className={LABEL_CLASS}>Parent Mobile Number *</label>
              <input type="tel" className={`${INPUT_CLASS} font-mono`} value={admMobile} onChange={(e) => setAdmMobile(e.target.value)} placeholder="10-digit mobile" required />
            </div>
            <div>
              <label className={LABEL_CLASS}>Email (optional)</label>
              <input type="email" className={INPUT_CLASS} value={admEmail} onChange={(e) => setAdmEmail(e.target.value)} placeholder="parent@example.com" />
            </div>
            <div>
              <label className={LABEL_CLASS}>Previous School (optional)</label>
              <input className={INPUT_CLASS} value={admPrevSchool} onChange={(e) => setAdmPrevSchool(e.target.value)} placeholder="Last attended school" />
            </div>
            <div>
              <label className={LABEL_CLASS}>Address</label>
              <input className={INPUT_CLASS} value={admAddress} onChange={(e) => setAdmAddress(e.target.value)} placeholder="Village / City / Area" />
            </div>
            <div className="sm:col-span-2 pt-2 flex justify-end">
              <button
                type="submit"
                className="px-6 py-3 rounded-lg bg-blue-700 hover:bg-blue-800 text-white text-sm font-semibold cursor-pointer"
              >
                Submit Admission Request
              </button>
            </div>
          </form>
        </div>
      </section>

      {/* Student Complaint Portal — Search & Select Student FIRST */}
      <section id="school-complaint" className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="text-center max-w-2xl mx-auto mb-8">
          <p className="text-sm font-semibold text-violet-700 dark:text-violet-400">Student Care & Support</p>
          <h3 className="mt-1.5 font-display text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white">
            Student Complaint Portal
          </h3>
          <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
            First search and select the student. Complaints automatically notify both the <strong>School Admin</strong> and that student&apos;s assigned <strong>Class Teacher</strong>.
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 sm:p-8 space-y-6">
          {/* Step 1: Search & Select Student */}
          <div className="space-y-3">
            <label className="text-xs font-semibold text-slate-800 dark:text-slate-200">
              Step 1: Search and Select Student *
            </label>
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                className={`${INPUT_CLASS} pl-9`}
                value={stuQuery}
                onChange={(e) => setStuQuery(e.target.value)}
                placeholder="Type Roll Number or Student Name to search..."
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 max-h-52 overflow-y-auto">
              {matchedStudents.map((stu) => {
                const c = data.classes.find((x) => x.id === stu.classId);
                const sec = c?.sections.find((x) => x.id === stu.sectionId);
                const active = stu.id === selectedStudentId;
                return (
                  <button
                    key={stu.id}
                    type="button"
                    onClick={() => {
                      setSelectedStudentId(stu.id);
                      setCmpDoneText('');
                    }}
                    className={`text-left p-3 rounded-xl border transition-colors cursor-pointer ${
                      active
                        ? 'border-blue-600 bg-blue-50 dark:bg-blue-950/50'
                        : 'border-slate-200 dark:border-slate-800 hover:border-slate-400'
                    }`}
                  >
                    <p className="text-sm font-semibold truncate">{stu.name}</p>
                    <p className="text-xs font-mono text-slate-500 mt-0.5">
                      {stu.rollNumber} · {c?.name || '—'}{sec ? `-${sec.name}` : ''}
                    </p>
                  </button>
                );
              })}
              {matchedStudents.length === 0 && (
                <p className="text-xs text-slate-500 col-span-full py-3">
                  No enrolled student found matching &ldquo;{stuQuery}&rdquo;.
                </p>
              )}
            </div>
          </div>

          {selectedStudent ? (
            <div className="rounded-xl border border-blue-200 dark:border-blue-900/60 bg-blue-50/70 dark:bg-blue-950/40 p-4 flex flex-wrap items-center justify-between gap-3 text-sm">
              <div className="flex items-center gap-3">
                <UserCheck className="w-5 h-5 text-blue-700 dark:text-blue-400 shrink-0" />
                <div>
                  <p className="font-semibold text-blue-950 dark:text-blue-100">
                    Selected: {selectedStudent.name} ({selectedClass?.name || '—'}{selectedSection ? ` · Sec ${selectedSection.name}` : ''})
                  </p>
                  <p className="text-xs text-blue-800 dark:text-blue-300">
                    Class Teacher to be notified:{' '}
                    <strong>{assignedTeacher ? assignedTeacher.name : 'Not Assigned (Admin will be notified)'}</strong>
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSelectedStudentId('')}
                className="text-xs font-medium text-blue-700 dark:text-blue-400 hover:underline cursor-pointer"
              >
                Change Student
              </button>
            </div>
          ) : (
            <div className="rounded-xl border border-amber-200 dark:border-amber-900/60 bg-amber-50/70 dark:bg-amber-950/30 p-3.5 flex items-center gap-2.5 text-xs text-amber-900 dark:text-amber-200">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>Please select a student above first. Complaint form unlocks after selecting a student.</span>
            </div>
          )}

          {cmpDoneText && (
            <div className="rounded-xl border border-emerald-200 dark:border-emerald-900/60 bg-emerald-50 dark:bg-emerald-950/40 p-4 flex items-start gap-2.5 text-xs sm:text-sm text-emerald-900 dark:text-emerald-200">
              <CheckCircle2 className="w-5 h-5 shrink-0 mt-0.5" />
              <span>{cmpDoneText}</span>
            </div>
          )}

          {/* Step 2: Complaint Form (disabled until student selected) */}
          <form onSubmit={handleComplaintSubmit} className={`grid grid-cols-1 sm:grid-cols-2 gap-4 ${!selectedStudent ? 'opacity-50 pointer-events-none' : ''}`}>
            <div>
              <label className={LABEL_CLASS}>Complaint Category</label>
              <select
                className={INPUT_CLASS}
                value={cmpCategory}
                onChange={(e) => setCmpCategory(e.target.value as StudentComplaint['category'])}
              >
                <option value="Academic">Academic</option>
                <option value="Discipline">Discipline</option>
                <option value="Transport">Transport</option>
                <option value="Fee / Office">Fee / Office</option>
                <option value="Bullying / Safety">Bullying / Safety</option>
                <option value="Other">Other</option>
              </select>
            </div>
            <div>
              <label className={LABEL_CLASS}>Submitted By (Student / Parent Name)</label>
              <input
                className={INPUT_CLASS}
                value={cmpSubmittedBy}
                onChange={(e) => setCmpSubmittedBy(e.target.value)}
                placeholder="Parent or student name"
              />
            </div>
            <div className="sm:col-span-2">
              <label className={LABEL_CLASS}>Complaint Subject *</label>
              <input
                className={INPUT_CLASS}
                value={cmpSubject}
                onChange={(e) => setCmpSubject(e.target.value)}
                placeholder="Short title of the issue"
                required
              />
            </div>
            <div className="sm:col-span-2">
              <label className={LABEL_CLASS}>Complaint Details *</label>
              <textarea
                rows={4}
                className={INPUT_CLASS}
                value={cmpMessage}
                onChange={(e) => setCmpMessage(e.target.value)}
                placeholder="Write complete details so the Class Teacher and Admin can help quickly..."
                required
              />
            </div>
            <div className="sm:col-span-2 flex justify-end">
              <button
                type="submit"
                disabled={!selectedStudent}
                className="inline-flex items-center gap-2 px-6 py-3 rounded-lg bg-violet-700 hover:bg-violet-800 disabled:opacity-50 text-white text-sm font-semibold cursor-pointer"
              >
                <MessageSquareWarning className="w-4 h-4" />
                Submit Complaint & Notify Class Teacher
              </button>
            </div>
          </form>
        </div>
      </section>

      {/* Student App & Teacher App Download Section */}
      <section
        id="school-apps"
        className="bg-slate-900 text-white py-16 border-t border-slate-800"
      >
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto mb-10">
            <p className="text-sm font-semibold text-blue-300">Mobile Apps &amp; APK Download</p>
            <h3 className="mt-1.5 font-display text-2xl sm:text-3xl font-bold">
              Open or Install Student &amp; Teacher Apps
            </h3>
            <p className="mt-2 text-sm text-slate-300">
              Both dedicated apps are pre-branded for <strong>{seoTitle}</strong> and ready to open or install directly on Android &amp; iPhone home screens. If a signed <code>.apk</code> URL is attached in Super Admin, clicking Download fetches it directly.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Student App Card */}
            {(() => {
              const slug = site?.slug || school.id;
              const studentHref = getSchoolAppUrl('student', slug);
              return (
                <div className="rounded-2xl border border-white/15 bg-white/5 p-6 sm:p-8 flex flex-col justify-between gap-6">
                  <div>
                    <div className="inline-flex items-center justify-center w-12 h-12 rounded-xl bg-blue-600/30 text-blue-200 mb-4">
                      <GraduationCap className="w-6 h-6" />
                    </div>
                    <h4 className="font-display text-xl font-bold">Student App</h4>
                    <p className="text-xs text-slate-300 mt-1">
                      Login with Roll No + Registered Mobile Number
                    </p>
                    <ul className="mt-4 space-y-2 text-xs text-slate-200">
                      <li>• School notices from Admin &amp; Principal</li>
                      <li>• View fee details, remaining dues &amp; receipts</li>
                      <li>• View &amp; print exam marksheets</li>
                      <li>• Read-only student profile</li>
                    </ul>
                  </div>
                  <div className="flex flex-wrap gap-2.5">
                    <a
                      href={`./student-app.html?school=${encodeURIComponent(slug)}`}
                      className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-sm font-semibold"
                    >
                      <ExternalLink className="w-4 h-4" />
                      Open Student App
                    </a>
                    {site?.studentAppUrl?.trim() ? (
                      <a
                        href={site.studentAppUrl}
                        download
                        className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg border border-white/25 hover:bg-white/10 text-white text-sm font-semibold"
                      >
                        <Download className="w-4 h-4" />
                        Download APK
                      </a>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setAppModal('student')}
                        className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg border border-white/25 hover:bg-white/10 text-white text-sm font-semibold cursor-pointer"
                      >
                        <Smartphone className="w-4 h-4" />
                        Install / APK Info
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={async () => {
                        try {
                          await navigator.clipboard.writeText(studentHref);
                          onToast('Student App link copied!', 'success');
                        } catch {
                          onToast(studentHref, 'info');
                        }
                      }}
                      className="inline-flex items-center gap-1.5 px-3 py-2.5 rounded-lg border border-white/15 hover:bg-white/10 text-slate-200 text-xs font-medium cursor-pointer"
                      title="Copy Student App Link"
                    >
                      <Copy className="w-3.5 h-3.5" />
                      Copy Link
                    </button>
                  </div>
                </div>
              );
            })()}

            {/* Teacher & Principal App Card */}
            {(() => {
              const slug = site?.slug || school.id;
              const teacherHref = getSchoolAppUrl('teacher', slug);
              return (
                <div className="rounded-2xl border border-white/15 bg-white/5 p-6 sm:p-8 flex flex-col justify-between gap-6">
                  <div>
                    <div className="inline-flex items-center justify-center w-12 h-12 rounded-xl bg-violet-600/30 text-violet-200 mb-4">
                      <BookOpen className="w-6 h-6" />
                    </div>
                    <h4 className="font-display text-xl font-bold">Teacher &amp; Principal App</h4>
                    <p className="text-xs text-slate-300 mt-1">
                      Teacher ID + Phone · Principal ID + Password
                    </p>
                    <ul className="mt-4 space-y-2 text-xs text-slate-200">
                      <li>• Principal manages full school &amp; publishes notices</li>
                      <li>• Teachers manage only their assigned class &amp; section</li>
                      <li>• Quick + popup student add, full fee &amp; marksheet tools</li>
                      <li>• Direct complaint alerts for class teachers</li>
                    </ul>
                  </div>
                  <div className="flex flex-wrap gap-2.5">
                    <a
                      href={`./teacher-app.html?school=${encodeURIComponent(slug)}`}
                      className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-violet-600 hover:bg-violet-500 text-white text-sm font-semibold"
                    >
                      <ExternalLink className="w-4 h-4" />
                      Open Teacher App
                    </a>
                    {site?.teacherAppUrl?.trim() ? (
                      <a
                        href={site.teacherAppUrl}
                        download
                        className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg border border-white/25 hover:bg-white/10 text-white text-sm font-semibold"
                      >
                        <Download className="w-4 h-4" />
                        Download APK
                      </a>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setAppModal('teacher')}
                        className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg border border-white/25 hover:bg-white/10 text-white text-sm font-semibold cursor-pointer"
                      >
                        <Smartphone className="w-4 h-4" />
                        Install / APK Info
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={async () => {
                        try {
                          await navigator.clipboard.writeText(teacherHref);
                          onToast('Teacher App link copied!', 'success');
                        } catch {
                          onToast(teacherHref, 'info');
                        }
                      }}
                      className="inline-flex items-center gap-1.5 px-3 py-2.5 rounded-lg border border-white/15 hover:bg-white/10 text-slate-200 text-xs font-medium cursor-pointer"
                      title="Copy Teacher App Link"
                    >
                      <Copy className="w-3.5 h-3.5" />
                      Copy Link
                    </button>
                  </div>
                </div>
              );
            })()}
          </div>
        </div>
      </section>

      {/* School Footer */}
      <footer className="bg-slate-950 text-slate-400 py-8 border-t border-slate-800 text-xs">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-3">
          <p className="font-semibold text-slate-200">{seoTitle}</p>
          <p>{school.profile.address} · {school.profile.mobile}</p>
        </div>
      </footer>

      <Modal
        open={Boolean(appModal)}
        title={appModal === 'student' ? 'Install Student App' : 'Install Teacher & Principal App'}
        subtitle={`Pre-branded for ${seoTitle}`}
        onClose={() => setAppModal(null)}
        size="md"
      >
        {(() => {
          const slug = site?.slug || school.id;
          const isStu = appModal === 'student';
          const appUrl = getSchoolAppUrl(isStu ? 'student' : 'teacher', slug);
          return (
            <div className="space-y-4 text-sm text-slate-700 dark:text-slate-300">
              <div className="rounded-xl bg-blue-50 dark:bg-blue-950/40 border border-blue-200 dark:border-blue-800 p-4 space-y-2">
                <p className="text-xs font-bold text-blue-900 dark:text-blue-200">
                  Works Immediately — Install on Android / iPhone Home Screen:
                </p>
                <ol className="text-xs space-y-1.5 list-decimal list-inside">
                  <li>Click <strong>Open App Now</strong> below.</li>
                  <li>On Android Chrome, tap <strong>⋮ Menu &gt; Install app</strong> (or tap the Install button inside the app header).</li>
                  <li>On iPhone Safari, tap <strong>Share &gt; Add to Home Screen</strong>.</li>
                </ol>
              </div>
              <div>
                <p className="text-xs text-slate-500 mb-1">Direct App Link:</p>
                <div className="flex gap-2">
                  <input readOnly value={appUrl} className={`${INPUT_CLASS} font-mono text-xs`} />
                  <button
                    type="button"
                    onClick={async () => {
                      try {
                        await navigator.clipboard.writeText(appUrl);
                        onToast('App URL copied!', 'success');
                      } catch {
                        onToast(appUrl, 'info');
                      }
                    }}
                    className="px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-semibold cursor-pointer"
                  >
                    Copy
                  </button>
                </div>
              </div>
              <p className="text-[11px] text-slate-500">
                Note: This web app cannot compile a signed native Android <code>.apk</code> file inside the browser. When you host a compiled <code>.apk</code>, add its direct URL in <strong>Super Admin &gt; School Website</strong> and the Download APK button will activate automatically.
              </p>
              <div className="flex justify-end gap-2">
                <a
                  href={`/${isStu ? 'student-app.html' : 'teacher-app.html'}?school=${encodeURIComponent(slug)}`}
                  className="px-4 py-2 rounded-lg bg-blue-700 hover:bg-blue-800 text-white text-xs font-semibold"
                >
                  Open App Now
                </a>
                <button
                  type="button"
                  onClick={() => setAppModal(null)}
                  className="px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-semibold cursor-pointer"
                >
                  Close
                </button>
              </div>
            </div>
          );
        })()}
      </Modal>
    </div>
  );
}
