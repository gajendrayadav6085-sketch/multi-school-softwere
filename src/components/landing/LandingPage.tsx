import React from 'react';
import {
  ArrowRight,
  Check,
  MessageCircle,
  Play,
} from 'lucide-react';
import {
  Area,
  AreaChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
} from 'recharts';
import { HERO_BG_IMAGE } from '../../data/demoData';
import {
  MONTHLY_SUBSCRIPTION_PRICE,
  WHATSAPP_CONTACT_NUMBER,
  buildWhatsAppUrl,
  formatINR,
} from '../../utils/helpers';
import { ApnaSchoolLogo } from '../common/UI';

const HERO_CHART_DATA = [
  { month: 'Jul', collected: 185 },
  { month: 'Aug', collected: 214 },
  { month: 'Sep', collected: 268 },
  { month: 'Oct', collected: 312 },
  { month: 'Nov', collected: 295 },
  { month: 'Dec', collected: 358 },
];

const LANDING_FEATURES = [
  {
    num: '01',
    title: 'Student Management',
    desc: 'Complete lifecycle profiles with unique 10-digit roll numbers, quick admission, and compressed photo storage.',
  },
  {
    num: '02',
    title: 'Teacher Management',
    desc: 'Maintain faculty records, subjects, class assignments, and automatically generated unique teacher IDs.',
  },
  {
    num: '03',
    title: 'Attendance Management',
    desc: 'Structured class and section rosters prepared for daily attendance tracking and parent follow-up.',
  },
  {
    num: '04',
    title: 'Online Fee Management',
    desc: 'Track session fees, partial installments, previous balances, and live due amounts without spreadsheet errors.',
  },
  {
    num: '05',
    title: 'Fee Receipt Printing',
    desc: 'Generate crisp printable payment receipts with school crest, receipt numbers, dates, and payment modes.',
  },
  {
    num: '06',
    title: 'Examination Management',
    desc: 'Create unlimited term examinations and map subjects class-wise with custom maximum and passing marks.',
  },
  {
    num: '07',
    title: 'Marksheet Generation',
    desc: 'Auto-calculate subject totals, percentages, grades, and pass/fail results with instant live previews.',
  },
  {
    num: '08',
    title: 'Class and Section Management',
    desc: 'Create unlimited classes and sections, assign class teachers, and prevent accidental duplicate entries.',
  },
  {
    num: '09',
    title: 'Student Promotion',
    desc: 'Move individual students or entire batches to new classes and sections at the end of every academic session.',
  },
  {
    num: '10',
    title: 'Teacher Salary Management',
    desc: 'Record date-wise salary installments with automatic carry-forward of any remaining monthly balance.',
  },
  {
    num: '11',
    title: 'Student Document Upload',
    desc: 'Capture documents directly from phone, tablet, or laptop cameras with preview, retake, and organized storage.',
  },
  {
    num: '12',
    title: 'School Profile Management',
    desc: 'Independent branding per school including logo, address, principal name, signature, and login credentials.',
  },
  {
    num: '13',
    title: 'Reports and Analytics',
    desc: 'Visual graphs covering fee collection trends, class-wise student distribution, and monthly financial summaries.',
  },
  {
    num: '14',
    title: 'WhatsApp Marksheet Sharing',
    desc: 'Share prepared student marksheet summaries directly with parents via WhatsApp click-to-chat.',
  },
  {
    num: '15',
    title: 'Admission Management',
    desc: 'Fast admission entry requiring only student name and class upfront, with printable admission letters.',
  },
  {
    num: '16',
    title: 'Professional Dashboard',
    desc: 'Dedicated Super Admin SaaS console and independent School Admin workspaces with light and dark modes.',
  },
];

const PLAN_ITEMS = [
  'Complete School Management System',
  'Student Management',
  'Teacher Management',
  'Fee Management',
  'Examination and Marksheet',
  'All Management Modules',
  'Dedicated School Account',
];

export function LandingPage({
  onCreateAccount,
  onLogin,
  onTryDemo,
}: {
  onCreateAccount: () => void;
  onLogin: () => void;
  onTryDemo: () => void;
}) {
  const contactWaUrl = buildWhatsAppUrl(
    WHATSAPP_CONTACT_NUMBER,
    'Hello Apna School Team, I checked the demo and would like to apply for a School Admin ID (₹1500/month).'
  );

  return (
    <div className="min-h-screen bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100">
      {/* Strict 3-zone Top Bar Contract — Login pinned at very top-right corner */}
      <header className="sticky top-0 z-40 border-b border-slate-200/80 dark:border-slate-800/80 bg-white/90 dark:bg-slate-950/90 backdrop-blur-md">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
          <a
            href="#top"
            className="inline-flex items-center gap-2.5 font-display font-bold text-lg tracking-tight text-slate-900 dark:text-white whitespace-nowrap shrink-0"
          >
            <ApnaSchoolLogo size="sm" />
            <span>Apna School</span>
          </a>

          <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-600 dark:text-slate-300">
            <a href="#features" className="hover:text-blue-700 dark:hover:text-blue-400 transition-colors whitespace-nowrap shrink-0">
              Features
            </a>
            <a href="#pricing" className="hover:text-blue-700 dark:hover:text-blue-400 transition-colors whitespace-nowrap shrink-0">
              Pricing
            </a>
            <a href="#contact" className="hover:text-blue-700 dark:hover:text-blue-400 transition-colors whitespace-nowrap shrink-0">
              Contact
            </a>
            <button
              type="button"
              onClick={onTryDemo}
              className="hover:text-blue-700 dark:hover:text-blue-400 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Demo
            </button>
          </nav>

          <button
            type="button"
            onClick={onLogin}
            className="px-5 py-2 text-sm font-semibold rounded-lg bg-gradient-to-r from-blue-700 to-violet-700 hover:from-blue-800 hover:to-violet-800 text-white transition-all whitespace-nowrap shrink-0 cursor-pointer"
          >
            Login
          </button>
        </div>
      </header>

      {/* Hero Section */}
      <section
        id="top"
        className="relative overflow-hidden bg-slate-950 text-white"
      >
        {/* Blurred background image with dark contrast scrim */}
        <img
          src={HERO_BG_IMAGE}
          alt="Modern school management dashboard office"
          referrerPolicy="no-referrer"
          className="absolute inset-0 w-full h-full object-cover blur-[4px] scale-105 opacity-70"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-br from-slate-950/92 via-indigo-950/82 to-violet-950/80"
        />

        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 sm:py-20 lg:py-24">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
            {/* Left Copy */}
            <div className="lg:col-span-6">
              <div className="inline-flex items-center gap-2.5">
                <ApnaSchoolLogo size="md" />
                <p className="font-display text-sm font-semibold tracking-wider text-blue-300 uppercase">
                  Apna School
                </p>
              </div>
              <h1
                className="mt-3 font-display font-bold tracking-tight text-white leading-[1.08]"
                style={{ fontSize: 'clamp(2.25rem, 4.2vw, 3.65rem)', textWrap: 'balance' }}
              >
                Welcome to Apna School Management System
              </h1>
              <p className="mt-5 text-base sm:text-lg text-slate-200 leading-relaxed max-w-xl">
                One multi-school SaaS platform for admissions, classes, teacher salaries, examinations, A4 marksheet printing, and fee collection — built with dedicated accounts for every school.
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-3.5">
                <button
                  type="button"
                  onClick={onTryDemo}
                  className="inline-flex items-center gap-2 px-6 py-3 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-semibold text-sm transition-colors whitespace-nowrap cursor-pointer"
                >
                  <Play className="w-4 h-4 fill-current" />
                  View Live Demo
                </button>
                <button
                  type="button"
                  onClick={onCreateAccount}
                  className="inline-flex items-center gap-2 px-6 py-3 rounded-lg bg-blue-600 hover:bg-blue-500 text-white font-semibold text-sm transition-colors whitespace-nowrap cursor-pointer"
                >
                  Apply for School ID
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>

              <div className="mt-8 pt-6 border-t border-white/15 flex flex-wrap items-center gap-x-6 gap-y-2 text-xs sm:text-sm text-slate-300">
                <span>{formatINR(MONTHLY_SUBSCRIPTION_PRICE)} / month per school</span>
                <span aria-hidden="true">·</span>
                <span>16 integrated modules</span>
                <span aria-hidden="true">·</span>
                <span>Mobile, tablet, and desktop ready</span>
              </div>
            </div>

            {/* Right Floating Dashboard Preview */}
            <div className="lg:col-span-6">
              <div className="animate-float-gentle rounded-2xl border border-white/15 bg-slate-900/75 backdrop-blur-xl p-5 sm:p-6 shadow-2xl">
                <div className="flex items-center justify-between pb-4 border-b border-white/10">
                  <div>
                    <p className="text-sm font-display font-semibold text-white">
                      Sunrise Public Academy
                    </p>
                    <p className="text-xs text-slate-300">
                      Session 2026–27 · Independent School Workspace
                    </p>
                  </div>
                  <span className="text-xs font-mono text-blue-300">Live Preview</span>
                </div>

                {/* Top mini metrics */}
                <div className="mt-4 grid grid-cols-3 gap-3">
                  <div className="rounded-xl bg-white/5 border border-white/10 p-3">
                    <p className="text-[11px] text-slate-300">Students</p>
                    <p className="mt-1 text-lg sm:text-xl font-mono font-semibold tabular-nums text-white">
                      1,248
                    </p>
                  </div>
                  <div className="rounded-xl bg-white/5 border border-white/10 p-3">
                    <p className="text-[11px] text-slate-300">Teachers</p>
                    <p className="mt-1 text-lg sm:text-xl font-mono font-semibold tabular-nums text-white">
                      64
                    </p>
                  </div>
                  <div className="rounded-xl bg-gradient-to-br from-blue-600/30 to-violet-600/30 border border-blue-400/30 p-3">
                    <p className="text-[11px] text-blue-100">Fee Collected</p>
                    <p className="mt-1 text-lg sm:text-xl font-mono font-semibold tabular-nums text-white">
                      ₹18.4L
                    </p>
                  </div>
                </div>

                {/* Chart inside preview */}
                <div className="mt-4 rounded-xl bg-white/5 border border-white/10 p-3.5">
                  <div className="flex items-center justify-between mb-2">
                    <p className="text-xs font-medium text-slate-200">
                      Monthly Fee Collection (in ₹ Thousands)
                    </p>
                    <span className="text-[11px] font-mono text-emerald-300">+18.2% vs H1</span>
                  </div>
                  <div className="h-36 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <AreaChart data={HERO_CHART_DATA}>
                        <defs>
                          <linearGradient id="heroFeeGrad" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="5%" stopColor="#60a5fa" stopOpacity={0.55} />
                            <stop offset="95%" stopColor="#7c3aed" stopOpacity={0.05} />
                          </linearGradient>
                        </defs>
                        <XAxis
                          dataKey="month"
                          tick={{ fill: '#cbd5e1', fontSize: 11 }}
                          axisLine={false}
                          tickLine={false}
                        />
                        <Tooltip
                          contentStyle={{
                            backgroundColor: '#0f172a',
                            border: '1px solid rgba(255,255,255,0.15)',
                            borderRadius: 8,
                            color: '#f8fafc',
                            fontSize: 12,
                          }}
                          formatter={(val) => [`₹${Number(val ?? 0)}K`, 'Collected']}
                        />
                        <Area
                          type="monotone"
                          dataKey="collected"
                          stroke="#60a5fa"
                          strokeWidth={2.5}
                          fill="url(#heroFeeGrad)"
                        />
                      </AreaChart>
                    </ResponsiveContainer>
                  </div>
                </div>

                {/* Bottom preview rows: Student & Teacher snapshot */}
                <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                  <div className="rounded-xl bg-white/5 border border-white/10 p-3">
                    <p className="font-medium text-slate-200 mb-2">Recent Student Records</p>
                    <div className="space-y-1.5 text-slate-300">
                      <div className="flex justify-between">
                        <span>Aarav Gupta · 10-A</span>
                        <span className="font-mono text-emerald-300 tabular-nums">90.4%</span>
                      </div>
                      <div className="flex justify-between">
                        <span>Ananya Verma · 10-A</span>
                        <span className="font-mono text-blue-300 tabular-nums">82.2%</span>
                      </div>
                    </div>
                  </div>
                  <div className="rounded-xl bg-white/5 border border-white/10 p-3">
                    <p className="font-medium text-slate-200 mb-2">Faculty Payroll Summary</p>
                    <div className="space-y-1.5 text-slate-300">
                      <div className="flex justify-between">
                        <span>Anita Sharma · Maths</span>
                        <span className="font-mono text-amber-300 tabular-nums">₹1,000 due</span>
                      </div>
                      <div className="flex justify-between">
                        <span>Priya S. · English</span>
                        <span className="font-mono text-emerald-300 tabular-nums">Settled</span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 16 Features Showcase — Editorial Numbered Grid */}
      <section id="features" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20 lg:py-24">
        <div className="max-w-2xl">
          <p className="text-sm font-semibold text-blue-700 dark:text-blue-400">
            Platform Modules
          </p>
          <h2
            className="mt-2 font-display font-bold tracking-tight text-slate-900 dark:text-white"
            style={{ fontSize: 'clamp(1.75rem, 3vw, 2.5rem)', textWrap: 'balance' }}
          >
            Sixteen core modules built for daily school administration
          </h2>
          <p className="mt-3 text-slate-600 dark:text-slate-400 leading-relaxed">
            Every workflow connects cleanly — from initial admission and camera document capture to fee receipts, salary carry-forward, and A4 marksheet printing.
          </p>
        </div>

        <div className="mt-12 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 border-t border-l border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
          {LANDING_FEATURES.map((feat) => (
            <div
              key={feat.num}
              className="p-6 border-r border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 hover:bg-slate-50 dark:hover:bg-slate-900/70 transition-colors"
            >
              <span className="font-mono text-xs font-medium text-blue-700 dark:text-blue-400 tabular-nums">
                {feat.num}.
              </span>
              <h3 className="mt-2.5 font-display text-base font-semibold text-slate-900 dark:text-white">
                {feat.title}
              </h3>
              <p className="mt-2 text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                {feat.desc}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* Pricing Section */}
      <section
        id="pricing"
        className="bg-slate-50 dark:bg-slate-900/50 border-y border-slate-200 dark:border-slate-800 py-20 lg:py-24"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
            <div className="lg:col-span-6">
              <p className="text-sm font-semibold text-violet-700 dark:text-violet-400">
                Simple Transparent Pricing
              </p>
              <h2
                className="mt-2 font-display font-bold tracking-tight text-slate-900 dark:text-white"
                style={{ fontSize: 'clamp(1.75rem, 3vw, 2.5rem)', textWrap: 'balance' }}
              >
                One flat monthly plan with every school module included
              </h2>
              <p className="mt-4 text-slate-600 dark:text-slate-400 leading-relaxed max-w-lg">
                No per-student surcharges or locked examination modules. Register your school account, send the approval request via WhatsApp, and receive your independent admin workspace.
              </p>
              <div className="mt-8 space-y-3 text-sm text-slate-700 dark:text-slate-300">
                <p>01. Explore the full live demo dashboard first.</p>
                <p>02. Apply for your dedicated School Admin ID.</p>
                <p>03. Super Admin reviews and approves your school account.</p>
              </div>
            </div>

            <div className="lg:col-span-6 space-y-5">
              <div className="max-w-lg mx-auto lg:ml-auto lg:mr-0 rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-8 shadow-xl">
                <div className="flex items-baseline justify-between gap-4 pb-6 border-b border-slate-200 dark:border-slate-800">
                  <div>
                    <h3 className="font-display font-bold text-xl text-slate-900 dark:text-white">
                      School SaaS Plan
                    </h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                      For single or multi-branch schools
                    </p>
                  </div>
                  <div className="text-right">
                    <span className="font-mono text-3xl font-bold tabular-nums text-blue-700 dark:text-blue-400">
                      ₹1500
                    </span>
                    <span className="block text-xs font-medium text-slate-500 dark:text-slate-400">
                      / MONTH
                    </span>
                  </div>
                </div>

                <ul className="mt-6 space-y-3.5">
                  {PLAN_ITEMS.map((item) => (
                    <li
                      key={item}
                      className="flex items-center gap-3 text-sm text-slate-700 dark:text-slate-200"
                    >
                      <Check className="w-4 h-4 text-blue-700 dark:text-blue-400 shrink-0" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>

                <div className="mt-8 grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={onCreateAccount}
                    className="w-full py-3 px-4 rounded-lg bg-gradient-to-r from-blue-700 to-violet-700 hover:from-blue-800 hover:to-violet-800 text-white text-sm font-semibold transition-all whitespace-nowrap cursor-pointer"
                  >
                    Create Account
                  </button>
                  <button
                    type="button"
                    onClick={onLogin}
                    className="w-full py-3 px-4 rounded-lg border border-slate-300 dark:border-slate-700 text-slate-800 dark:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 text-sm font-semibold transition-colors whitespace-nowrap cursor-pointer"
                  >
                    Login
                  </button>
                </div>
              </div>

              {/* School Website Add-On Card (₹500) */}
              <div className="max-w-lg mx-auto lg:ml-auto lg:mr-0 rounded-2xl border border-violet-200 dark:border-violet-900/60 bg-gradient-to-br from-violet-50 to-blue-50 dark:from-violet-950/40 dark:to-blue-950/40 p-6">
                <div className="flex items-baseline justify-between gap-4 pb-4 border-b border-violet-200/80 dark:border-violet-800/60">
                  <div>
                    <h4 className="font-display font-bold text-lg text-slate-900 dark:text-white">
                      School Website Add-On
                    </h4>
                    <p className="text-xs text-slate-600 dark:text-slate-300 mt-0.5">
                      Optional dedicated public website for your school
                    </p>
                  </div>
                  <div className="text-right">
                    <span className="font-mono text-2xl font-bold tabular-nums text-violet-700 dark:text-violet-400">
                      ₹500
                    </span>
                    <span className="block text-[11px] font-medium text-slate-500 dark:text-slate-400">
                      / MONTH
                    </span>
                  </div>
                </div>
                <ul className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs text-slate-700 dark:text-slate-200">
                  <li className="flex items-center gap-2"><Check className="w-3.5 h-3.5 text-violet-700 dark:text-violet-400 shrink-0" />Custom SEO School Name</li>
                  <li className="flex items-center gap-2"><Check className="w-3.5 h-3.5 text-violet-700 dark:text-violet-400 shrink-0" />Online Admission Form</li>
                  <li className="flex items-center gap-2"><Check className="w-3.5 h-3.5 text-violet-700 dark:text-violet-400 shrink-0" />Student Complaint Portal</li>
                  <li className="flex items-center gap-2"><Check className="w-3.5 h-3.5 text-violet-700 dark:text-violet-400 shrink-0" />Student &amp; Teacher App Links</li>
                </ul>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Contact & Demo CTA Section */}
      <section id="contact" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20">
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-gradient-to-r from-blue-950 via-indigo-950 to-violet-950 text-white p-8 sm:p-12 flex flex-col lg:flex-row lg:items-center justify-between gap-8">
          <div className="max-w-xl">
            <p className="text-sm font-medium text-blue-300">Try Before You Apply</p>
            <h2 className="mt-2 font-display text-2xl sm:text-3xl font-bold tracking-tight">
              Explore the demo, then request your School Admin ID
            </h2>
            <p className="mt-3 text-sm sm:text-base text-slate-200 leading-relaxed">
              Test student admissions, fee receipts, teacher salary carry-forward, and A4 marksheet printing inside the live demo workspace before submitting your approval request.
            </p>
          </div>

          <div className="flex flex-col sm:flex-row gap-3 shrink-0">
            <button
              type="button"
              onClick={onTryDemo}
              className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-semibold text-sm transition-colors whitespace-nowrap cursor-pointer"
            >
              <Play className="w-4 h-4 fill-current" />
              Try Live Demo
            </button>
            <button
              type="button"
              onClick={onCreateAccount}
              className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-lg bg-white text-slate-900 hover:bg-slate-100 font-semibold text-sm transition-colors whitespace-nowrap cursor-pointer"
            >
              Apply for School ID
            </button>
            <a
              href={contactWaUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-lg border border-white/25 hover:bg-white/10 text-white font-medium text-sm transition-colors whitespace-nowrap"
            >
              <MessageCircle className="w-4 h-4" />
              WhatsApp Support
            </a>
          </div>
        </div>
      </section>

      {/* Quiet Footer */}
      <footer className="border-t border-slate-200 dark:border-slate-800 py-8">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs sm:text-sm text-slate-500 dark:text-slate-400">
          <div className="inline-flex items-center gap-2.5 font-display font-semibold text-slate-800 dark:text-slate-200">
            <ApnaSchoolLogo size="xs" />
            <span>Apna School — Multi School Management System</span>
          </div>
          <div className="flex items-center gap-6">
            <a href="#features" className="hover:text-slate-900 dark:hover:text-white transition-colors">Features</a>
            <a href="#pricing" className="hover:text-slate-900 dark:hover:text-white transition-colors">Pricing</a>
            <button type="button" onClick={onLogin} className="hover:text-slate-900 dark:hover:text-white transition-colors cursor-pointer">
              Login
            </button>
            <button type="button" onClick={onCreateAccount} className="hover:text-slate-900 dark:hover:text-white transition-colors cursor-pointer">
              Register
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
}
