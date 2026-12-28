import React, { useState } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  Eye,
  EyeOff,
  ExternalLink,
  MessageCircle,
  ShieldCheck,
  Building2,
} from 'lucide-react';
import { SchoolAccount } from '../../types';
import { DEMO_CREST_LOGO } from '../../data/demoData';
import {
  DISPLAY_CONTACT_NUMBER,
  MONTHLY_SUBSCRIPTION_PRICE,
  WHATSAPP_CONTACT_NUMBER,
  buildWhatsAppUrl,
  createCursiveSignatureSvg,
  generateUid,
  isValidEmail,
  todayISO,
} from '../../utils/helpers';
import { verifySuperAdminLogin } from '../../utils/superAdminAuth';
import { ApnaSchoolLogo, INPUT_CLASS, LABEL_CLASS, Modal } from '../common/UI';

export function CreateAccountView({
  existingSchools,
  onRegisterSchool,
  onBackHome,
  onGoLogin,
}: {
  existingSchools: SchoolAccount[];
  onRegisterSchool: (school: SchoolAccount) => void;
  onBackHome: () => void;
  onGoLogin: () => void;
}) {
  const [ownerName, setOwnerName] = useState('');
  const [schoolName, setSchoolName] = useState('');
  const [email, setEmail] = useState('');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [mobile, setMobile] = useState('');
  const [address, setAddress] = useState('');
  const [error, setError] = useState('');
  const [submittedSchool, setSubmittedSchool] = useState<SchoolAccount | null>(null);
  const [waUrl, setWaUrl] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!ownerName.trim() || !schoolName.trim() || !email.trim() || !username.trim() || !password || !confirmPassword || !mobile.trim()) {
      setError('Please complete all required fields.');
      return;
    }
    if (!isValidEmail(email)) {
      setError('Please enter a valid email address.');
      return;
    }
    if (password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }
    if (password !== confirmPassword) {
      setError('Password and Confirm Password do not match.');
      return;
    }
    if (mobile.replace(/\D/g, '').length < 10) {
      setError('Please enter a valid 10-digit mobile number.');
      return;
    }
    if (existingSchools.some((s) => s.username.toLowerCase() === username.trim().toLowerCase())) {
      setError('That username is already registered. Please choose another username.');
      return;
    }

    const newSchool: SchoolAccount = {
      id: generateUid('sch'),
      ownerName: ownerName.trim(),
      schoolName: schoolName.trim(),
      email: email.trim(),
      username: username.trim(),
      password,
      mobile: mobile.trim(),
      address: address.trim(),
      status: 'Pending Approval',
      active: false,
      monthlySubscription: MONTHLY_SUBSCRIPTION_PRICE,
      registeredAt: todayISO(),
      themeAccent: 'indigo',
      profile: {
        schoolName: schoolName.trim(),
        address: address.trim() || 'Address to be updated',
        mobile: mobile.trim(),
        email: email.trim(),
        logoUrl: DEMO_CREST_LOGO,
        principalName: ownerName.trim(),
        principalSignatureUrl: createCursiveSignatureSvg(ownerName.trim()),
        sessionLabel: 'Academic Session 2026–27',
      },
    };

    const waMessage = [
      'NEW SCHOOL REGISTRATION REQUEST',
      '',
      `Owner Name: ${newSchool.ownerName}`,
      `School Name: ${newSchool.schoolName}`,
      `Email: ${newSchool.email}`,
      `Username: ${newSchool.username}`,
      `Mobile Number: ${newSchool.mobile}`,
      `School Address: ${newSchool.address || 'Not provided'}`,
      '',
      'Please review and approve my school account.',
    ].join('\n');

    const url = buildWhatsAppUrl(WHATSAPP_CONTACT_NUMBER, waMessage);
    setWaUrl(url);
    onRegisterSchool(newSchool);
    setSubmittedSchool(newSchool);
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 flex flex-col">
      <header className="border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <button
            type="button"
            onClick={onBackHome}
            className="inline-flex items-center gap-2 text-sm font-medium text-slate-600 dark:text-slate-300 hover:text-blue-700 dark:hover:text-blue-400 cursor-pointer whitespace-nowrap"
          >
            <ArrowLeft className="w-4 h-4" />
            Back to Home
          </button>
          <span className="inline-flex items-center gap-2 font-display font-bold text-slate-900 dark:text-white whitespace-nowrap">
            <ApnaSchoolLogo size="sm" />
            <span>Apna School</span>
          </span>
          <button
            type="button"
            onClick={onGoLogin}
            className="text-sm font-semibold text-blue-700 dark:text-blue-400 hover:underline cursor-pointer whitespace-nowrap"
          >
            Login
          </button>
        </div>
      </header>

      <main className="flex-1 py-10 px-4 sm:px-6">
        <div className="max-w-3xl mx-auto">
          {submittedSchool ? (
            <div className="animate-fade-in-up rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-8 shadow-sm">
              <div className="flex items-start gap-4">
                <div className="p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 shrink-0">
                  <CheckCircle2 className="w-7 h-7" />
                </div>
                <div>
                  <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
                    Registration Submitted for Demo Review
                  </h1>
                  <p className="mt-2 text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                    Your school account request for <strong>{submittedSchool.schoolName}</strong> has been added to the frontend Super Admin approval queue with status <strong>Pending Approval</strong>.
                  </p>
                </div>
              </div>

              <div className="mt-6 grid grid-cols-1 sm:grid-cols-3 gap-3 py-4 border-y border-slate-200 dark:border-slate-800 text-sm">
                <div>
                  <span className="text-xs text-slate-500 dark:text-slate-400">Account Status</span>
                  <p className="font-semibold text-amber-700 dark:text-amber-400 mt-0.5">
                    Pending Approval
                  </p>
                </div>
                <div>
                  <span className="text-xs text-slate-500 dark:text-slate-400">Available Workflow States</span>
                  <p className="text-xs text-slate-700 dark:text-slate-300 mt-1">
                    Pending Approval · Approved · Rejected
                  </p>
                </div>
                <div>
                  <span className="text-xs text-slate-500 dark:text-slate-400">Username</span>
                  <p className="font-mono font-medium text-slate-900 dark:text-white mt-0.5">
                    {submittedSchool.username}
                  </p>
                </div>
              </div>

              <div className="mt-6 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 p-4">
                <p className="text-xs font-semibold text-slate-800 dark:text-slate-200 mb-1">
                  Send Request on WhatsApp ({DISPLAY_CONTACT_NUMBER})
                </p>
                <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                  No message has been sent automatically. Click the button below to open WhatsApp with your pre-filled registration request message so you can send it manually.
                </p>
                <a
                  href={waUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-4 inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold transition-colors"
                >
                  <MessageCircle className="w-4 h-4" />
                  Open WhatsApp Request Message
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              </div>

              <div className="mt-6 flex flex-wrap gap-3">
                <button
                  type="button"
                  onClick={onGoLogin}
                  className="px-5 py-2.5 rounded-lg bg-blue-700 hover:bg-blue-800 text-white text-sm font-semibold transition-colors cursor-pointer"
                >
                  Go to Login (Approve via Super Admin Demo)
                </button>
                <button
                  type="button"
                  onClick={onBackHome}
                  className="px-5 py-2.5 rounded-lg border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 text-sm font-medium transition-colors cursor-pointer"
                >
                  Back to Home
                </button>
              </div>
            </div>
          ) : (
            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 sm:p-8 shadow-sm">
              <div className="pb-6 border-b border-slate-200 dark:border-slate-800">
                <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
                  Create School Account
                </h1>
                <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-400">
                  Register your school for Apna School SaaS (₹1500 / month). Status begins as Pending Approval until reviewed.
                </p>
                <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-500 dark:text-slate-400">
                  <span>Account Lifecycle:</span>
                  <span className="text-amber-700 dark:text-amber-400 font-medium">Pending Approval</span>
                  <span aria-hidden="true">·</span>
                  <span className="text-emerald-700 dark:text-emerald-400 font-medium">Approved</span>
                  <span aria-hidden="true">·</span>
                  <span className="text-rose-700 dark:text-rose-400 font-medium">Rejected</span>
                </div>
              </div>

              {error && (
                <div className="mt-5 rounded-lg border border-rose-200 dark:border-rose-900/60 bg-rose-50 dark:bg-rose-950/50 px-4 py-3 text-sm text-rose-700 dark:text-rose-300">
                  {error}
                </div>
              )}

              <form onSubmit={handleSubmit} className="mt-6 grid grid-cols-1 sm:grid-cols-2 gap-5">
                <div>
                  <label className={LABEL_CLASS}>Owner Name *</label>
                  <input
                    className={INPUT_CLASS}
                    value={ownerName}
                    onChange={(e) => setOwnerName(e.target.value)}
                    placeholder="e.g., Dr. Rajesh Verma"
                    required
                  />
                </div>
                <div>
                  <label className={LABEL_CLASS}>School Name *</label>
                  <input
                    className={INPUT_CLASS}
                    value={schoolName}
                    onChange={(e) => setSchoolName(e.target.value)}
                    placeholder="e.g., Modern Public Academy"
                    required
                  />
                </div>
                <div>
                  <label className={LABEL_CLASS}>Email Address *</label>
                  <input
                    type="email"
                    className={INPUT_CLASS}
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="admin@yourschool.edu.in"
                    required
                  />
                </div>
                <div>
                  <label className={LABEL_CLASS}>Username *</label>
                  <input
                    className={`${INPUT_CLASS} font-mono`}
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    placeholder="e.g., modern_admin"
                    required
                  />
                </div>
                <div>
                  <label className={LABEL_CLASS}>Password *</label>
                  <input
                    type="password"
                    className={INPUT_CLASS}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Minimum 6 characters"
                    required
                  />
                </div>
                <div>
                  <label className={LABEL_CLASS}>Confirm Password *</label>
                  <input
                    type="password"
                    className={INPUT_CLASS}
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Re-enter password"
                    required
                  />
                </div>
                <div>
                  <label className={LABEL_CLASS}>Mobile Number *</label>
                  <input
                    type="tel"
                    className={`${INPUT_CLASS} font-mono`}
                    value={mobile}
                    onChange={(e) => setMobile(e.target.value)}
                    placeholder="10-digit mobile number"
                    required
                  />
                </div>
                <div>
                  <label className={LABEL_CLASS}>School Address (Optional)</label>
                  <input
                    className={INPUT_CLASS}
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                    placeholder="City, State, PIN"
                  />
                </div>

                <div className="sm:col-span-2 pt-2 flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-t border-slate-200 dark:border-slate-800">
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Frontend demo mode: no external database connected. A WhatsApp link opens after submit.
                  </p>
                  <button
                    type="submit"
                    className="px-6 py-3 rounded-lg bg-gradient-to-r from-blue-700 to-violet-700 hover:from-blue-800 hover:to-violet-800 text-white text-sm font-semibold transition-all whitespace-nowrap cursor-pointer"
                  >
                    Submit for Approval
                  </button>
                </div>
              </form>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}

export function LoginView({
  schools,
  onSuperAdminLogin,
  onSchoolAdminLogin,
  onBackHome,
  onCreateAccount,
}: {
  schools: SchoolAccount[];
  onSuperAdminLogin: () => void;
  onSchoolAdminLogin: (schoolId: string) => void;
  onBackHome: () => void;
  onCreateAccount: () => void;
}) {
  const [role, setRole] = useState<'schooladmin' | 'superadmin'>('schooladmin');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [error, setError] = useState('');
  const [checking, setChecking] = useState(false);
  const [forgotOpen, setForgotOpen] = useState(false);
  const [resetEmail, setResetEmail] = useState('');
  const [resetSent, setResetSent] = useState(false);

  const handleRoleSwitch = (nextRole: 'schooladmin' | 'superadmin') => {
    setRole(nextRole);
    setError('');
    setUsername('');
    setPassword('');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (role === 'superadmin') {
      setChecking(true);
      try {
        const ok = await verifySuperAdminLogin(username, password);
        if (ok) {
          onSuperAdminLogin();
        } else {
          setError('Invalid Super Admin username or password.');
        }
      } catch {
        setError('Unable to verify Super Admin credentials. Please try again.');
      } finally {
        setChecking(false);
      }
      return;
    }

    const match = schools.find(
      (s) => s.username.toLowerCase() === username.trim().toLowerCase() && s.password === password
    );
    if (!match) {
      setError('Invalid school username or password.');
      return;
    }
    if (match.status === 'Pending Approval') {
      setError('This school account is Pending Approval. Approve it from the Super Admin demo login first.');
      return;
    }
    if (match.status === 'Rejected') {
      setError('This school account request was Rejected by Super Admin.');
      return;
    }
    if (!match.active) {
      setError('This school account is currently deactivated. Activate it from Super Admin.');
      return;
    }
    onSchoolAdminLogin(match.id);
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 flex flex-col">
      <header className="border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <button
            type="button"
            onClick={onBackHome}
            className="inline-flex items-center gap-2 text-sm font-medium text-slate-600 dark:text-slate-300 hover:text-blue-700 dark:hover:text-blue-400 cursor-pointer whitespace-nowrap"
          >
            <ArrowLeft className="w-4 h-4" />
            Back to Home
          </button>
          <span className="inline-flex items-center gap-2 font-display font-bold text-slate-900 dark:text-white whitespace-nowrap">
            <ApnaSchoolLogo size="sm" />
            <span>Apna School</span>
          </span>
          <button
            type="button"
            onClick={onCreateAccount}
            className="text-sm font-semibold text-blue-700 dark:text-blue-400 hover:underline cursor-pointer whitespace-nowrap"
          >
            Create Account
          </button>
        </div>
      </header>

      <main className="flex-1 flex items-center justify-center p-4 sm:p-6">
        <div className="w-full max-w-4xl grid grid-cols-1 md:grid-cols-12 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-lg overflow-hidden">
          {/* Left Form Panel */}
          <div className="md:col-span-7 p-6 sm:p-8">
            <div className="flex items-center gap-3">
              <ApnaSchoolLogo size="md" />
              <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
                Sign in to Apna School
              </h1>
            </div>
            <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-400">
              Choose your portal below to explore the frontend demo.
            </p>

            {/* Segmented Portal Selector */}
            <div className="mt-6 grid grid-cols-2 gap-1 p-1 rounded-xl bg-slate-100 dark:bg-slate-800">
              <button
                type="button"
                onClick={() => handleRoleSwitch('schooladmin')}
                className={`inline-flex items-center justify-center gap-2 py-2.5 px-3 rounded-lg text-xs sm:text-sm font-semibold transition-all cursor-pointer whitespace-nowrap ${
                  role === 'schooladmin'
                    ? 'bg-white dark:bg-slate-900 text-blue-700 dark:text-blue-400 shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                <Building2 className="w-4 h-4 shrink-0" />
                School Admin
              </button>
              <button
                type="button"
                onClick={() => handleRoleSwitch('superadmin')}
                className={`inline-flex items-center justify-center gap-2 py-2.5 px-3 rounded-lg text-xs sm:text-sm font-semibold transition-all cursor-pointer whitespace-nowrap ${
                  role === 'superadmin'
                    ? 'bg-white dark:bg-slate-900 text-violet-700 dark:text-violet-400 shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                <ShieldCheck className="w-4 h-4 shrink-0" />
                Super Admin
              </button>
            </div>

            {error && (
              <div className="mt-5 rounded-lg border border-rose-200 dark:border-rose-900/60 bg-rose-50 dark:bg-rose-950/50 px-4 py-3 text-xs sm:text-sm text-rose-700 dark:text-rose-300">
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit} className="mt-6 space-y-4">
              <div>
                <label className={LABEL_CLASS}>Username</label>
                <input
                  className={`${INPUT_CLASS} font-mono`}
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="Enter username"
                  required
                />
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="text-xs font-medium text-slate-700 dark:text-slate-300">
                    Password
                  </label>
                  <button
                    type="button"
                    onClick={() => {
                      setForgotOpen(true);
                      setResetSent(false);
                    }}
                    className="text-xs font-medium text-blue-700 dark:text-blue-400 hover:underline cursor-pointer"
                  >
                    Forgot Password?
                  </button>
                </div>
                <div className="relative">
                  <input
                    type={showPass ? 'text' : 'password'}
                    className={`${INPUT_CLASS} pr-10`}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter password"
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowPass((v) => !v)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
                    aria-label={showPass ? 'Hide password' : 'Show password'}
                  >
                    {showPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={checking}
                className={`w-full py-3 px-4 rounded-lg text-white font-semibold text-sm transition-colors cursor-pointer disabled:opacity-60 ${
                  role === 'superadmin'
                    ? 'bg-violet-700 hover:bg-violet-800'
                    : 'bg-blue-700 hover:bg-blue-800'
                }`}
              >
                {checking
                  ? 'Verifying...'
                  : `Login as ${role === 'superadmin' ? 'Super Admin' : 'School Admin'}`}
              </button>
            </form>

            <div className="mt-5 flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
              <button
                type="button"
                onClick={onBackHome}
                className="hover:text-slate-900 dark:hover:text-white cursor-pointer"
              >
                Back to Home
              </button>
              <button
                type="button"
                onClick={onCreateAccount}
                className="hover:text-blue-700 dark:hover:text-blue-400 cursor-pointer"
              >
                Register New School
              </button>
            </div>
          </div>

          {/* Right Access Info Panel */}
          <div className="md:col-span-5 bg-gradient-to-br from-slate-900 via-indigo-950 to-violet-950 text-white p-6 sm:p-8 flex flex-col justify-between">
            <div>
              <p className="text-xs font-semibold tracking-wide text-blue-300 uppercase">
                Apna School Portal
              </p>
              <h2 className="mt-2 font-display text-lg font-bold">
                Fresh Database Mode
              </h2>
              <p className="mt-2 text-xs text-slate-300 leading-relaxed">
                All sample records have been removed. Register a new school via Create Account, then sign in as Super Admin to approve and activate it.
              </p>

              <div className="mt-6 space-y-3 text-xs">
                <div className="rounded-xl bg-white/10 border border-white/15 p-3.5">
                  <p className="font-semibold text-violet-200">Super Admin Portal</p>
                  <p className="mt-1 text-[11px] text-slate-300">
                    Manage school approvals, active/inactive status, websites, and Windows desktop software.
                  </p>
                </div>
                <div className="rounded-xl bg-white/10 border border-white/15 p-3.5">
                  <p className="font-semibold text-blue-200">School Admin Portal</p>
                  <p className="mt-1 text-[11px] text-slate-300">
                    Sign in using your registered &amp; approved school username and password.
                  </p>
                </div>
              </div>
            </div>

            <p className="mt-6 text-[11px] text-slate-400">
              Need help? WhatsApp {DISPLAY_CONTACT_NUMBER}
            </p>
          </div>
        </div>
      </main>

      <Modal
        open={forgotOpen}
        title="Forgot Password (Demo Notice)"
        onClose={() => setForgotOpen(false)}
        size="sm"
      >
        {resetSent ? (
          <div className="text-sm text-slate-600 dark:text-slate-300 space-y-3">
            <p>
              In this frontend-only demo, no email server is connected. Please use the demo credentials shown on the login screen, or ask Super Admin to reset a school password from the Super Admin dashboard.
            </p>
            <button
              type="button"
              onClick={() => setForgotOpen(false)}
              className="px-4 py-2 rounded-lg bg-blue-700 text-white text-sm font-medium"
            >
              Understood
            </button>
          </div>
        ) : (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              setResetSent(true);
            }}
            className="space-y-4"
          >
            <p className="text-sm text-slate-600 dark:text-slate-300">
              Enter your registered school email to preview the reset workflow.
            </p>
            <div>
              <label className={LABEL_CLASS}>Email Address</label>
              <input
                type="email"
                className={INPUT_CLASS}
                value={resetEmail}
                onChange={(e) => setResetEmail(e.target.value)}
                placeholder="admin@yourschool.edu.in"
                required
              />
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setForgotOpen(false)}
                className="px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-sm"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded-lg bg-blue-700 hover:bg-blue-800 text-white text-sm font-medium"
              >
                Request Reset
              </button>
            </div>
          </form>
        )}
      </Modal>
    </div>
  );
}
