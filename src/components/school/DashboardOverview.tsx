import React, { useMemo } from 'react';
import {
  ArrowRight,
  BookOpen,
  FileText,
  IndianRupee,
  Printer,
  UserPlus,
  Users,
  Wallet,
} from 'lucide-react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { SchoolAccount, SchoolModule, SchoolWorkspaceData } from '../../types';
import { formatINR, getFeeSummary } from '../../utils/helpers';
import { Avatar, CARD_CLASS } from '../common/UI';

const PIE_COLORS = ['#1d4ed8', '#6d28d9', '#059669', '#d97706', '#0284c7'];

export function DashboardOverview({
  school,
  data,
  darkMode,
  onNavigate,
}: {
  school: SchoolAccount;
  data: SchoolWorkspaceData;
  darkMode: boolean;
  onNavigate: (mod: SchoolModule) => void;
}) {
  const feeStats = useMemo(() => {
    let totalFee = 0;
    let totalCollected = 0;
    data.students.forEach((stu) => {
      const cls = data.classes.find((c) => c.id === stu.classId);
      const acct = data.feeAccounts.find((f) => f.studentId === stu.id);
      const sum = getFeeSummary(acct, cls?.defaultSessionFee || 0);
      totalFee += sum.totalSessionFee;
      totalCollected += sum.paidFee;
    });
    const totalUncollected = Math.max(0, totalFee - totalCollected);
    return { totalFee, totalCollected, totalUncollected };
  }, [data]);

  const classStudentData = useMemo(() => {
    return data.classes.map((cls) => ({
      name: cls.name,
      students: data.students.filter((s) => s.classId === cls.id).length,
    }));
  }, [data]);

  const monthlyFeeData = useMemo(() => {
    const map = new Map<string, number>();
    data.feeAccounts.forEach((acct) => {
      acct.payments.forEach((p) => {
        const ym = p.date.slice(0, 7);
        map.set(ym, (map.get(ym) || 0) + p.amount);
      });
    });
    const sorted = Array.from(map.entries()).sort((a, b) => a[0].localeCompare(b[0]));
    if (sorted.length === 0) {
      return [
        { month: 'Apr', collected: 0 },
        { month: 'May', collected: 0 },
        { month: 'Jun', collected: 0 },
      ];
    }
    return sorted.map(([ym, collected]) => ({
      month: ym.slice(5) + '/' + ym.slice(2, 4),
      collected,
    }));
  }, [data.feeAccounts]);

  const feeRatioData = [
    { name: 'Collected', value: feeStats.totalCollected || 0 },
    { name: 'Uncollected', value: feeStats.totalUncollected || 0 },
  ];

  const studentStatsPie = useMemo(() => {
    return classStudentData.map((c) => ({ name: c.name, value: c.students }));
  }, [classStudentData]);

  const shortcuts: { label: string; desc: string; mod: SchoolModule; icon: React.ReactNode }[] = [
    { label: 'New Admission', desc: '10-digit auto roll no', mod: 'student-admission', icon: <UserPlus className="w-4 h-4" /> },
    { label: 'Add Fee Payment', desc: 'Auto date & receipts', mod: 'fee-add', icon: <IndianRupee className="w-4 h-4" /> },
    { label: 'Add Teacher', desc: 'Auto unique faculty ID', mod: 'teacher-add', icon: <Users className="w-4 h-4" /> },
    { label: 'Salary Distribute', desc: 'Carry-forward ledger', mod: 'teacher-salary', icon: <Wallet className="w-4 h-4" /> },
    { label: 'Add Marks', desc: 'Auto grade & result', mod: 'marksheet-add', icon: <FileText className="w-4 h-4" /> },
    { label: 'Print Marksheets', desc: 'A4 batch printing', mod: 'marksheet-print', icon: <Printer className="w-4 h-4" /> },
  ];

  const tooltipStyle = {
    borderRadius: 10,
    border: `1px solid ${darkMode ? '#334155' : '#cbd5e1'}`,
    backgroundColor: darkMode ? '#0f172a' : '#ffffff',
    color: darkMode ? '#f8fafc' : '#0f172a',
    fontSize: 12,
  };

  return (
    <div className="space-y-6">
      {/* Independent School Profile Banner */}
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-gradient-to-r from-blue-900 via-indigo-900 to-violet-900 text-white p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-4 min-w-0">
          <Avatar src={school.profile.logoUrl} name={school.profile.schoolName} size="lg" className="bg-white border-white/25" />
          <div className="min-w-0">
            <h2 className="font-display text-xl sm:text-2xl font-bold truncate">
              {school.profile.schoolName}
            </h2>
            <p className="text-xs sm:text-sm text-blue-100 truncate mt-0.5">
              {school.profile.address}
            </p>
            <p className="text-xs text-violet-200 mt-1">
              Principal: {school.profile.principalName} · {school.profile.sessionLabel}
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => onNavigate('settings')}
          className="px-4 py-2 rounded-lg bg-white/15 hover:bg-white/25 border border-white/20 text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          Customize School
        </button>
      </div>

      {/* 5 Required KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
        <div className={`${CARD_CLASS} p-5`}>
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Total Students</p>
          <p className="mt-2 font-mono text-2xl font-bold tabular-nums text-slate-900 dark:text-white">
            {data.students.length}
          </p>
        </div>
        <div className={`${CARD_CLASS} p-5`}>
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Total Teachers</p>
          <p className="mt-2 font-mono text-2xl font-bold tabular-nums text-slate-900 dark:text-white">
            {data.teachers.length}
          </p>
        </div>
        <div className={`${CARD_CLASS} p-5`}>
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Total Collected Fee</p>
          <p className="mt-2 font-mono text-2xl font-bold tabular-nums text-emerald-700 dark:text-emerald-400">
            {formatINR(feeStats.totalCollected)}
          </p>
        </div>
        <div className={`${CARD_CLASS} p-5`}>
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Total Uncollected Fee</p>
          <p className="mt-2 font-mono text-2xl font-bold tabular-nums text-amber-700 dark:text-amber-400">
            {formatINR(feeStats.totalUncollected)}
          </p>
        </div>
        <div className={`${CARD_CLASS} p-5 col-span-2 lg:col-span-1`}>
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Total Fee</p>
          <p className="mt-2 font-mono text-2xl font-bold tabular-nums text-blue-700 dark:text-blue-400">
            {formatINR(feeStats.totalFee)}
          </p>
        </div>
      </div>

      {/* 4 Charts Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* 1. Fee Collection Graph */}
        <div className={`${CARD_CLASS} p-5`}>
          <h3 className="font-display font-semibold text-base text-slate-900 dark:text-white">
            Fee Collection Graph
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 mb-4">
            Collected vs Uncollected session fee balance
          </p>
          <div className="h-56 w-full flex items-center">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={feeRatioData}
                  cx="50%"
                  cy="50%"
                  innerRadius={52}
                  outerRadius={80}
                  paddingAngle={3}
                  dataKey="value"
                >
                  <Cell fill="#10b981" />
                  <Cell fill="#f59e0b" />
                </Pie>
                <Tooltip formatter={(val) => formatINR(Number(val ?? 0))} contentStyle={tooltipStyle} />
              </PieChart>
            </ResponsiveContainer>
            <div className="space-y-3 text-xs shrink-0 pr-2">
              <div>
                <p className="text-slate-500 dark:text-slate-400">Collected</p>
                <p className="font-mono font-semibold text-emerald-700 dark:text-emerald-400 tabular-nums">
                  {formatINR(feeStats.totalCollected)}
                </p>
              </div>
              <div>
                <p className="text-slate-500 dark:text-slate-400">Uncollected</p>
                <p className="font-mono font-semibold text-amber-700 dark:text-amber-400 tabular-nums">
                  {formatINR(feeStats.totalUncollected)}
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* 2. Monthly Fee Report */}
        <div className={`${CARD_CLASS} p-5`}>
          <h3 className="font-display font-semibold text-base text-slate-900 dark:text-white">
            Monthly Fee Report
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 mb-4">
            Installments recorded across payment dates
          </p>
          <div className="h-56 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={monthlyFeeData}>
                <defs>
                  <linearGradient id="schoolFeeGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#1d4ed8" stopOpacity={0.35} />
                    <stop offset="95%" stopColor="#6d28d9" stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.2)" vertical={false} />
                <XAxis dataKey="month" tick={{ fontSize: 12, fill: '#64748b' }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 12, fill: '#64748b' }} axisLine={false} tickLine={false} />
                <Tooltip formatter={(val) => [formatINR(Number(val ?? 0)), 'Collected']} contentStyle={tooltipStyle} />
                <Area type="monotone" dataKey="collected" stroke="#1d4ed8" strokeWidth={2.5} fill="url(#schoolFeeGrad)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* 3. Class-wise Student Graph */}
        <div className={`${CARD_CLASS} p-5`}>
          <h3 className="font-display font-semibold text-base text-slate-900 dark:text-white">
            Class-wise Student Graph
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 mb-4">
            Current enrollment count across classes
          </p>
          <div className="h-56 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={classStudentData}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.2)" vertical={false} />
                <XAxis dataKey="name" tick={{ fontSize: 12, fill: '#64748b' }} axisLine={false} tickLine={false} />
                <YAxis allowDecimals={false} tick={{ fontSize: 12, fill: '#64748b' }} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={tooltipStyle} />
                <Bar dataKey="students" fill="#5b21b6" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* 4. Student Statistics */}
        <div className={`${CARD_CLASS} p-5`}>
          <h3 className="font-display font-semibold text-base text-slate-900 dark:text-white">
            Student Statistics
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 mb-4">
            Proportion of students by class
          </p>
          <div className="h-56 w-full flex items-center">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={studentStatsPie} cx="50%" cy="50%" outerRadius={78} dataKey="value" label>
                  {studentStatsPie.map((entry, idx) => (
                    <Cell key={entry.name} fill={PIE_COLORS[idx % PIE_COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip contentStyle={tooltipStyle} />
              </PieChart>
            </ResponsiveContainer>
            <div className="space-y-2 text-xs shrink-0 pr-2">
              {studentStatsPie.map((s) => (
                <div key={s.name} className="flex items-center justify-between gap-4">
                  <span className="text-slate-600 dark:text-slate-300">{s.name}</span>
                  <span className="font-mono font-semibold tabular-nums">{s.value}</span>
                </div>
              ))}
              {studentStatsPie.length === 0 && (
                <p className="text-slate-400">No class data yet</p>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Quick Shortcuts */}
      <div className={`${CARD_CLASS} p-5 sm:p-6`}>
        <div className="flex items-center justify-between mb-4">
          <h3 className="font-display font-semibold text-base text-slate-900 dark:text-white">
            Quick Shortcuts
          </h3>
          <span className="text-xs text-slate-500 dark:text-slate-400 inline-flex items-center gap-1">
            <BookOpen className="w-3.5 h-3.5" />
            {data.classes.length} Classes · {data.exams.length} Exams
          </span>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {shortcuts.map((sc) => (
            <button
              key={sc.mod}
              type="button"
              onClick={() => onNavigate(sc.mod)}
              className="group text-left p-4 rounded-xl border border-slate-200 dark:border-slate-800 hover:border-blue-500 dark:hover:border-blue-500 hover:bg-blue-50/40 dark:hover:bg-blue-950/30 transition-all flex items-center justify-between gap-3 cursor-pointer"
            >
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-9 h-9 rounded-lg bg-slate-100 dark:bg-slate-800 text-blue-700 dark:text-blue-400 flex items-center justify-center shrink-0">
                  {sc.icon}
                </div>
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-slate-900 dark:text-white truncate">{sc.label}</p>
                  <p className="text-xs text-slate-500 dark:text-slate-400 truncate">{sc.desc}</p>
                </div>
              </div>
              <ArrowRight className="w-4 h-4 text-slate-400 group-hover:text-blue-700 dark:group-hover:text-blue-400 shrink-0 transition-transform group-hover:translate-x-0.5" />
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
