import React, { useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  Copy,
  Download,
  Edit3,
  ExternalLink,
  Eye,
  Globe,
  KeyRound,
  LogOut,
  Menu,
  Monitor,
  Moon,
  Plus,
  Power,
  Search,
  Settings,
  Share2,
  Sun,
  Trash2,
  UserCog,
  X,
  XCircle,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { ApprovalStatus, ConfirmState, SchoolAccount, SchoolWebsiteConfig } from '../../types';
import { DEMO_CREST_LOGO } from '../../data/demoData';
import {
  MONTHLY_SUBSCRIPTION_PRICE,
  WEBSITE_ADDON_PRICE,
  createCursiveSignatureSvg,
  formatDateDisplay,
  formatINR,
  generateUid,
  getSchoolWebsiteUrl,
  isValidEmail,
  slugifySchoolName,
  todayISO,
} from '../../utils/helpers';
import { fetchAppSettingRemote, upsertAppSettingRemote } from '../../utils/cloudSync';
import {
  DEFAULT_SUPERADMIN_USERNAME,
  getSuperAdminUsername,
  updateSuperAdminCredentials,
  verifySuperAdminPassword,
} from '../../utils/superAdminAuth';
import { ApnaSchoolLogo, CARD_CLASS, INPUT_CLASS, LABEL_CLASS, Modal } from '../common/UI';

const DEMO_REVENUE_SERIES = [
  { month: 'Jul', revenue: 1500, schools: 1 },
  { month: 'Aug', revenue: 3000, schools: 2 },
  { month: 'Sep', revenue: 4500, schools: 3 },
  { month: 'Oct', revenue: 6000, schools: 4 },
  { month: 'Nov', revenue: 7500, schools: 5 },
];

export function SuperAdminDashboard({
  schools,
  darkMode,
  onToggleDark,
  onUpdateSchool,
  onCreateSchool,
  onDeleteSchool,
  onOpenSchoolDashboard,
  onOpenSchoolWebsite,
  onLogout,
  onToast,
  onConfirm,
}: {
  schools: SchoolAccount[];
  darkMode: boolean;
  onToggleDark: () => void;
  onUpdateSchool: (schoolId: string, updater: (prev: SchoolAccount) => SchoolAccount) => void;
  onCreateSchool?: (school: SchoolAccount) => void;
  onDeleteSchool?: (schoolId: string) => void;
  onOpenSchoolDashboard: (schoolId: string) => void;
  onOpenSchoolWebsite: (schoolId: string) => void;
  onLogout: () => void;
  onToast: (msg: string, type?: 'success' | 'error' | 'info' | 'warning') => void;
  onConfirm: (cfg: ConfirmState) => void;
}) {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<'overview' | 'requests' | 'schools' | 'websites' | 'desktop' | 'settings'>('overview');
  const [createOpen, setCreateOpen] = useState(false);
  const [createError, setCreateError] = useState('');
  const [createForm, setCreateForm] = useState({
    schoolName: '',
    ownerName: '',
    email: '',
    mobile: '',
    address: '',
    username: '',
    password: '',
    monthlySubscription: MONTHLY_SUBSCRIPTION_PRICE,
    status: 'Approved' as ApprovalStatus,
    active: true,
    principalId: '',
    principalPassword: '',
  });
  const [saCurrentUsername, setSaCurrentUsername] = useState(DEFAULT_SUPERADMIN_USERNAME);
  const [saNewUsername, setSaNewUsername] = useState('');
  const [saCurrentPassword, setSaCurrentPassword] = useState('');
  const [saNewPassword, setSaNewPassword] = useState('');
  const [saConfirmPassword, setSaConfirmPassword] = useState('');
  const [saSaving, setSaSaving] = useState(false);
  const [saError, setSaError] = useState('');
  const [windowsExeUrl, setWindowsExeUrl] = useState<string>(() => {
    try {
      return localStorage.getItem('apna_windows_exe_url_v1') || '';
    } catch {
      return '';
    }
  });
  useEffect(() => {
    let active = true;
    void fetchAppSettingRemote<string>('windows_exe_url').then((remoteUrl) => {
      if (active && typeof remoteUrl === 'string') {
        setWindowsExeUrl(remoteUrl);
        try {
          localStorage.setItem('apna_windows_exe_url_v1', remoteUrl);
        } catch {
          // ignore
        }
      }
    });
    void getSuperAdminUsername().then((u) => {
      if (active) {
        setSaCurrentUsername(u);
        setSaNewUsername(u);
      }
    });
    return () => {
      active = false;
    };
  }, []);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'All' | ApprovalStatus | 'Active' | 'Inactive'>('All');

  const [detailSchool, setDetailSchool] = useState<SchoolAccount | null>(null);
  const [editSchool, setEditSchool] = useState<SchoolAccount | null>(null);
  const [credSchool, setCredSchool] = useState<SchoolAccount | null>(null);
  const [credUsername, setCredUsername] = useState('');
  const [credPassword, setCredPassword] = useState('');

  const [editForm, setEditForm] = useState({
    schoolName: '',
    ownerName: '',
    email: '',
    mobile: '',
    address: '',
    monthlySubscription: MONTHLY_SUBSCRIPTION_PRICE,
  });

  // School Website builder state
  const defaultSiteSchool = schools.find((s) => s.status === 'Approved') || schools[0];
  const buildWebsiteDraft = (s?: SchoolAccount) => ({
    seoTitle: s?.website?.seoTitle || s?.schoolName || '',
    slug: s?.website?.slug || (s ? slugifySchoolName(s.schoolName) : ''),
    seoDescription:
      s?.website?.seoDescription ||
      (s
        ? `Official website of ${s.schoolName}. Admissions open, student complaint portal, notices, and mobile apps.`
        : ''),
    tagline:
      s?.website?.tagline ||
      'Quality Education, Strong Values & Modern Campus',
    aboutText:
      s?.website?.aboutText ||
      (s
        ? `${s.schoolName} is committed to nurturing confident, disciplined, and knowledgeable students with dedicated faculty, structured academics, and transparent parent communication.`
        : ''),
    highlightsText: (
      s?.website?.publicityHighlights || [
        'Experienced & Dedicated Teaching Faculty',
        'Smart Classrooms & Practical Learning Focus',
        'Safe Campus & Disciplined Environment',
        'Transparent Online Fee & Marksheet System',
      ]
    ).join('\n'),
    websiteFee: s?.website?.websiteFee ?? WEBSITE_ADDON_PRICE,
    published: s?.website?.published ?? true,
    studentAppUrl: s?.website?.studentAppUrl || '',
    teacherAppUrl: s?.website?.teacherAppUrl || '',
  });
  const [selectedSiteSchoolId, setSelectedSiteSchoolId] = useState<string>(defaultSiteSchool?.id || '');
  const [siteForm, setSiteForm] = useState(() => buildWebsiteDraft(defaultSiteSchool));

  const selectSchoolForWebsite = (schoolId: string) => {
    setSelectedSiteSchoolId(schoolId);
    const sch = schools.find((s) => s.id === schoolId);
    setSiteForm(buildWebsiteDraft(sch));
  };

  const handleSaveWebsite = (e: React.FormEvent) => {
    e.preventDefault();
    const targetSchool = schools.find((s) => s.id === selectedSiteSchoolId);
    if (!targetSchool) {
      onToast('Please select a school first.', 'error');
      return;
    }
    const cleanSeoTitle = siteForm.seoTitle.trim() || targetSchool.schoolName;
    const cleanSlug = slugifySchoolName(siteForm.slug.trim() || cleanSeoTitle);
    const duplicate = schools.some(
      (s) => s.id !== targetSchool.id && s.website?.created && s.website.slug === cleanSlug
    );
    if (duplicate) {
      onToast('This website URL slug is already used by another school. Please edit it.', 'error');
      return;
    }
    const highlights = siteForm.highlightsText
      .split('\n')
      .map((line) => line.trim())
      .filter(Boolean);

    const nextWebsite: SchoolWebsiteConfig = {
      created: true,
      slug: cleanSlug,
      seoTitle: cleanSeoTitle,
      seoDescription:
        siteForm.seoDescription.trim() ||
        `Official website of ${cleanSeoTitle}. Online admission request, complaint portal, and school mobile apps.`,
      tagline: siteForm.tagline.trim() || 'Excellence in Education',
      aboutText:
        siteForm.aboutText.trim() ||
        `${cleanSeoTitle} offers quality education and student-first learning.`,
      publicityHighlights:
        highlights.length > 0 ? highlights : ['Quality Education & Dedicated Faculty'],
      published: siteForm.published,
      websiteFee: Number(siteForm.websiteFee) || WEBSITE_ADDON_PRICE,
      createdAt: targetSchool.website?.createdAt || todayISO(),
      studentAppUrl: siteForm.studentAppUrl.trim() || undefined,
      teacherAppUrl: siteForm.teacherAppUrl.trim() || undefined,
    };

    onUpdateSchool(targetSchool.id, (prev) => ({
      ...prev,
      website: nextWebsite,
    }));
    onToast(
      targetSchool.website?.created
        ? `Updated website for ${cleanSeoTitle}.`
        : `Website created for ${cleanSeoTitle}! URL is now visible in School Settings.`,
      'success'
    );
  };

  const handleCopyWebsiteUrl = async (slug: string) => {
    const url = getSchoolWebsiteUrl(slug);
    try {
      await navigator.clipboard.writeText(url);
      onToast('School website URL copied to clipboard.', 'success');
    } catch {
      onToast(`Website URL: ${url}`, 'info');
    }
  };

  const handleToggleWebsitePublished = (s: SchoolAccount) => {
    if (!s.website?.created) return;
    const next = !s.website.published;
    onUpdateSchool(s.id, (prev) => ({
      ...prev,
      website: prev.website ? { ...prev.website, published: next } : undefined,
    }));
    onToast(`${s.schoolName} website marked ${next ? 'Published' : 'Draft'}.`, 'info');
  };

  const stats = useMemo(() => {
    const total = schools.length;
    const pending = schools.filter((s) => s.status === 'Pending Approval').length;
    const approved = schools.filter((s) => s.status === 'Approved').length;
    const rejected = schools.filter((s) => s.status === 'Rejected').length;
    const active = schools.filter((s) => s.status === 'Approved' && s.active).length;
    const monthlyRevenue = schools
      .filter((s) => s.status === 'Approved' && s.active)
      .reduce((sum, s) => sum + s.monthlySubscription, 0);
    return { total, pending, approved, rejected, active, monthlyRevenue };
  }, [schools]);

  const revenueChartData = useMemo(
    () => [
      ...DEMO_REVENUE_SERIES,
      {
        month: 'Dec',
        revenue: Math.max(stats.monthlyRevenue, 3000),
        schools: stats.active,
      },
    ],
    [stats.monthlyRevenue, stats.active]
  );

  const filteredSchools = useMemo(() => {
    const q = search.trim().toLowerCase();
    return schools.filter((s) => {
      if (activeTab === 'requests' && s.status !== 'Pending Approval') return false;
      if (statusFilter === 'Active' && !(s.status === 'Approved' && s.active)) return false;
      else if (statusFilter === 'Inactive' && s.active) return false;
      else if (
        statusFilter !== 'All' &&
        statusFilter !== 'Active' &&
        statusFilter !== 'Inactive' &&
        s.status !== statusFilter
      ) {
        return false;
      }
      if (!q) return true;
      return (
        s.schoolName.toLowerCase().includes(q) ||
        s.ownerName.toLowerCase().includes(q) ||
        s.username.toLowerCase().includes(q) ||
        s.email.toLowerCase().includes(q)
      );
    });
  }, [schools, search, statusFilter, activeTab]);

  const approveSchool = (s: SchoolAccount) => {
    onConfirm({
      title: `Approve ${s.schoolName}?`,
      description: 'The school will be marked Approved and Activated so its admin can log into the school dashboard.',
      confirmLabel: 'Approve School',
      onConfirm: () => {
        onUpdateSchool(s.id, (prev) => ({
          ...prev,
          status: 'Approved',
          active: true,
          approvedAt: todayISO(),
        }));
        onToast(`${s.schoolName} approved and activated.`, 'success');
      },
    });
  };

  const rejectSchool = (s: SchoolAccount) => {
    onConfirm({
      title: `Reject ${s.schoolName}?`,
      description: 'This school request will be marked Rejected and its account login will be blocked.',
      confirmLabel: 'Reject School',
      danger: true,
      onConfirm: () => {
        onUpdateSchool(s.id, (prev) => ({
          ...prev,
          status: 'Rejected',
          active: false,
        }));
        onToast(`${s.schoolName} marked as rejected.`, 'warning');
      },
    });
  };

  const toggleActive = (s: SchoolAccount) => {
    const next = !s.active;
    onUpdateSchool(s.id, (prev) => ({ ...prev, active: next }));
    onToast(`${s.schoolName} ${next ? 'activated' : 'deactivated'}.`, 'info');
  };

  const openEditModal = (s: SchoolAccount) => {
    setEditSchool(s);
    setEditForm({
      schoolName: s.schoolName,
      ownerName: s.ownerName,
      email: s.email,
      mobile: s.mobile,
      address: s.address,
      monthlySubscription: s.monthlySubscription,
    });
  };

  const saveEditSchool = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editSchool) return;
    onUpdateSchool(editSchool.id, (prev) => ({
      ...prev,
      schoolName: editForm.schoolName.trim(),
      ownerName: editForm.ownerName.trim(),
      email: editForm.email.trim(),
      mobile: editForm.mobile.trim(),
      address: editForm.address.trim(),
      monthlySubscription: Number(editForm.monthlySubscription) || MONTHLY_SUBSCRIPTION_PRICE,
      profile: {
        ...prev.profile,
        schoolName: editForm.schoolName.trim(),
        email: editForm.email.trim(),
        mobile: editForm.mobile.trim(),
        address: editForm.address.trim() || prev.profile.address,
      },
    }));
    onToast(`Updated details for ${editForm.schoolName}.`, 'success');
    setEditSchool(null);
  };

  const openCredModal = (s: SchoolAccount) => {
    setCredSchool(s);
    setCredUsername(s.username);
    setCredPassword(s.password);
  };

  const saveCredentials = (e: React.FormEvent) => {
    e.preventDefault();
    if (!credSchool) return;
    const nextUser = credUsername.trim();
    if (!nextUser || credPassword.length < 4) {
      onToast('Username is required and password must be at least 4 characters.', 'error');
      return;
    }
    if (
      schools.some(
        (s) => s.id !== credSchool.id && s.username.toLowerCase() === nextUser.toLowerCase()
      )
    ) {
      onToast('That username is already assigned to another school.', 'error');
      return;
    }
    onUpdateSchool(credSchool.id, (prev) => ({
      ...prev,
      username: nextUser,
      password: credPassword,
    }));
    onToast(`Updated credentials for ${credSchool.schoolName}.`, 'success');
    setCredSchool(null);
  };

  const openCreateModal = () => {
    setCreateError('');
    setCreateForm({
      schoolName: '',
      ownerName: '',
      email: '',
      mobile: '',
      address: '',
      username: '',
      password: '',
      monthlySubscription: MONTHLY_SUBSCRIPTION_PRICE,
      status: 'Approved',
      active: true,
      principalId: '',
      principalPassword: '',
    });
    setCreateOpen(true);
  };

  const handleCreateSchoolSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setCreateError('');
    if (!onCreateSchool) return;

    const schoolName = createForm.schoolName.trim();
    const ownerName = createForm.ownerName.trim();
    const email = createForm.email.trim();
    const mobile = createForm.mobile.trim();
    const username = createForm.username.trim();
    const password = createForm.password;

    if (!schoolName || !ownerName || !email || !mobile || !username || !password) {
      setCreateError('Please fill in all required fields.');
      return;
    }
    if (!isValidEmail(email)) {
      setCreateError('Please enter a valid email address.');
      return;
    }
    if (mobile.replace(/\D/g, '').length < 10) {
      setCreateError('Please enter a valid 10-digit mobile number.');
      return;
    }
    if (username.length < 3) {
      setCreateError('Username must be at least 3 characters.');
      return;
    }
    if (password.length < 6) {
      setCreateError('Password must be at least 6 characters.');
      return;
    }
    if (schools.some((s) => s.username.toLowerCase() === username.toLowerCase())) {
      setCreateError('This username is already taken. Choose another username.');
      return;
    }

    const schoolId = generateUid('sch');
    const isApproved = createForm.status === 'Approved';
    const newSchool: SchoolAccount = {
      id: schoolId,
      ownerName,
      schoolName,
      email,
      username,
      password,
      mobile,
      address: createForm.address.trim(),
      status: createForm.status,
      active: isApproved ? createForm.active : false,
      monthlySubscription: Number(createForm.monthlySubscription) || MONTHLY_SUBSCRIPTION_PRICE,
      registeredAt: todayISO(),
      approvedAt: isApproved ? todayISO() : undefined,
      themeAccent: 'indigo',
      profile: {
        schoolName,
        address: createForm.address.trim() || 'Address to be updated',
        mobile,
        email,
        logoUrl: DEMO_CREST_LOGO,
        principalName: ownerName,
        principalId: createForm.principalId.trim() || `PRN-${schoolId.slice(-4).toUpperCase()}`,
        principalPassword: createForm.principalPassword.trim() || 'principal123',
        principalSignatureUrl: createCursiveSignatureSvg(ownerName),
        sessionLabel: 'Academic Session 2026–27',
      },
    };

    onCreateSchool(newSchool);
    setCreateOpen(false);
    setActiveTab('schools');
    onToast(`Created School Admin for ${schoolName} (${username}).`, 'success');
  };

  const handleDeleteSchool = (s: SchoolAccount) => {
    if (!onDeleteSchool) return;
    onConfirm({
      title: `Delete ${s.schoolName}?`,
      description: `This will permanently delete "${s.schoolName}" (${s.username}) and all its students, teachers, fees, marksheets, notices, and website data from Supabase. This cannot be undone.`,
      confirmLabel: 'Delete School',
      danger: true,
      onConfirm: () => {
        onDeleteSchool(s.id);
        if (detailSchool?.id === s.id) setDetailSchool(null);
        if (editSchool?.id === s.id) setEditSchool(null);
        if (credSchool?.id === s.id) setCredSchool(null);
        onToast(`${s.schoolName} permanently deleted.`, 'warning');
      },
    });
  };

  const handleSaveSuperAdminCredentials = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaError('');
    const nextUser = saNewUsername.trim();
    if (nextUser.length < 3) {
      setSaError('Username must be at least 3 characters.');
      return;
    }
    if (!saCurrentPassword) {
      setSaError('Please enter your current Super Admin password.');
      return;
    }
    if (saNewPassword.length < 6) {
      setSaError('New password must be at least 6 characters.');
      return;
    }
    if (saNewPassword !== saConfirmPassword) {
      setSaError('New password and Confirm password do not match.');
      return;
    }
    setSaSaving(true);
    try {
      const ok = await verifySuperAdminPassword(saCurrentPassword);
      if (!ok) {
        setSaError('Current password is incorrect.');
        return;
      }
      const { savedToCloud, username } = await updateSuperAdminCredentials(nextUser, saNewPassword);
      setSaCurrentUsername(username);
      setSaCurrentPassword('');
      setSaNewPassword('');
      setSaConfirmPassword('');
      onToast(
        savedToCloud
          ? `Super Admin login updated (${username}) and saved to Supabase.`
          : `Super Admin login updated (${username}) locally. Run app_settings SQL in Supabase to sync across devices.`,
        savedToCloud ? 'success' : 'warning'
      );
    } catch {
      setSaError('Could not update credentials. Please try again.');
    } finally {
      setSaSaving(false);
    }
  };

  const navItems: { id: 'overview' | 'requests' | 'schools' | 'websites' | 'desktop' | 'settings'; label: string }[] = [
    { id: 'overview', label: 'SaaS Overview' },
    { id: 'requests', label: `Approval Queue (${stats.pending})` },
    { id: 'schools', label: 'All Schools' },
    { id: 'websites', label: 'School Website' },
    { id: 'desktop', label: 'Windows Software' },
    { id: 'settings', label: 'Super Admin Settings' },
  ];

  return (
    <div className="min-h-screen flex bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100">
      {/* Mobile Sidebar Backdrop */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-40 bg-slate-950/60 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed lg:sticky top-0 left-0 z-50 h-screen w-64 shrink-0 border-r border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 flex flex-col transition-transform lg:translate-x-0 ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="h-16 px-5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-2.5 min-w-0">
            <ApnaSchoolLogo size="sm" />
            <div className="min-w-0">
              <p className="font-display font-bold text-sm truncate">Apna School</p>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">Super Admin</p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setSidebarOpen(false)}
            className="lg:hidden p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <nav className="flex-1 p-3 space-y-1">
          {navItems.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                setActiveTab(item.id);
                setStatusFilter('All');
                setSidebarOpen(false);
              }}
              className={`w-full text-left px-3.5 py-2.5 rounded-lg text-sm font-medium transition-colors cursor-pointer whitespace-nowrap ${
                activeTab === item.id
                  ? 'bg-violet-50 dark:bg-violet-950/50 text-violet-700 dark:text-violet-300'
                  : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              {item.label}
            </button>
          ))}
        </nav>

        <div className="p-3 border-t border-slate-200 dark:border-slate-800 space-y-2">
          <button
            type="button"
            onClick={onLogout}
            className="w-full inline-flex items-center justify-center gap-2 px-3.5 py-2.5 rounded-lg border border-slate-200 dark:border-slate-700 text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
            Logout
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="sticky top-0 z-30 h-16 border-b border-slate-200 dark:border-slate-800 bg-white/90 dark:bg-slate-900/90 backdrop-blur-md px-4 sm:px-6 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden p-2 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
              aria-label="Open menu"
            >
              <Menu className="w-5 h-5" />
            </button>
            <h1 className="font-display font-semibold text-base sm:text-lg truncate">
              {activeTab === 'overview'
                ? 'Super Admin Dashboard'
                : activeTab === 'requests'
                ? 'Registration Approval Queue'
                : activeTab === 'websites'
                ? 'School Website Builder'
                : activeTab === 'desktop'
                ? 'Windows Software (Direct School Login)'
                : activeTab === 'settings'
                ? 'Super Admin Login Settings'
                : 'Registered Schools Directory'}
            </h1>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            {onCreateSchool && (
              <button
                type="button"
                onClick={openCreateModal}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-violet-700 hover:bg-violet-800 text-white text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap"
              >
                <Plus className="w-3.5 h-3.5" />
                Add School
              </button>
            )}
            <button
              type="button"
              onClick={onToggleDark}
              className="p-2 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
              aria-label="Toggle color theme"
            >
              {darkMode ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>
            <button
              type="button"
              onClick={onLogout}
              className="hidden sm:inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer whitespace-nowrap"
            >
              <LogOut className="w-3.5 h-3.5" />
              Sign out
            </button>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto space-y-6">
          {/* KPI Strip */}
          <div className="grid grid-cols-2 md:grid-cols-4 xl:grid-cols-7 gap-3 sm:gap-4">
            {[
              { label: 'Total Schools', value: stats.total, color: 'text-slate-900 dark:text-white' },
              { label: 'Pending Approval', value: stats.pending, color: 'text-amber-700 dark:text-amber-400' },
              { label: 'Approved Schools', value: stats.approved, color: 'text-blue-700 dark:text-blue-400' },
              { label: 'Rejected Schools', value: stats.rejected, color: 'text-rose-700 dark:text-rose-400' },
              { label: 'Active Schools', value: stats.active, color: 'text-emerald-700 dark:text-emerald-400' },
              { label: 'Subscription / Mo', value: formatINR(MONTHLY_SUBSCRIPTION_PRICE), color: 'text-violet-700 dark:text-violet-400' },
              { label: 'Monthly Revenue', value: formatINR(stats.monthlyRevenue), color: 'text-blue-700 dark:text-blue-400' },
            ].map((kpi) => (
              <div key={kpi.label} className={`${CARD_CLASS} p-4`}>
                <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400 truncate">
                  {kpi.label}
                </p>
                <p className={`mt-1.5 font-mono text-xl font-bold tabular-nums ${kpi.color}`}>
                  {kpi.value}
                </p>
              </div>
            ))}
          </div>

          {/* Overview Chart */}
          {activeTab === 'overview' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              <div className={`${CARD_CLASS} p-5 sm:p-6 lg:col-span-8`}>
                <div className="flex items-center justify-between gap-2 mb-4">
                  <div>
                    <h2 className="font-display font-semibold text-base text-slate-900 dark:text-white">
                      Monthly Subscription Revenue (Demo Data)
                    </h2>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                      Calculated from active schools at ₹1500 / month baseline
                    </p>
                  </div>
                </div>
                <div className="h-60 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={revenueChartData}>
                      <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.2)" vertical={false} />
                      <XAxis dataKey="month" tick={{ fontSize: 12, fill: '#64748b' }} axisLine={false} tickLine={false} />
                      <YAxis tick={{ fontSize: 12, fill: '#64748b' }} axisLine={false} tickLine={false} tickFormatter={(v) => `₹${v}`} />
                      <Tooltip
                        formatter={(val) => [formatINR(Number(val ?? 0)), 'Revenue']}
                        contentStyle={{
                          borderRadius: 10,
                          border: '1px solid #cbd5e1',
                          fontSize: 12,
                          background: darkMode ? '#0f172a' : '#ffffff',
                          color: darkMode ? '#f8fafc' : '#0f172a',
                        }}
                      />
                      <Bar dataKey="revenue" fill="#5b21b6" radius={[6, 6, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>

              <div className={`${CARD_CLASS} p-5 sm:p-6 lg:col-span-4 flex flex-col justify-between`}>
                <div>
                  <h2 className="font-display font-semibold text-base text-slate-900 dark:text-white">
                    Approval Workflow
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                    Frontend simulation of multi-school onboarding
                  </p>
                  <ol className="mt-5 space-y-3 text-sm text-slate-700 dark:text-slate-300">
                    <li>01. School submits registration form.</li>
                    <li>02. Super Admin reviews details in queue.</li>
                    <li>03. Approve to activate or Reject request.</li>
                    <li>04. Approved school accesses its own dashboard.</li>
                  </ol>
                </div>
                <div className="mt-6 pt-4 border-t border-slate-200 dark:border-slate-800">
                  <button
                    type="button"
                    onClick={() => setActiveTab('requests')}
                    className="w-full py-2.5 px-4 rounded-lg bg-violet-700 hover:bg-violet-800 text-white text-sm font-semibold transition-colors cursor-pointer"
                  >
                    Review {stats.pending} Pending Request{stats.pending === 1 ? '' : 's'}
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* School Website Builder & Manager */}
          {activeTab === 'websites' && (() => {
            const selectedSchool = schools.find((s) => s.id === selectedSiteSchoolId);
            const previewSlug = slugifySchoolName(
              siteForm.slug.trim() || siteForm.seoTitle.trim() || selectedSchool?.schoolName || 'school'
            );
            const previewUrl = getSchoolWebsiteUrl(previewSlug);
            const createdSites = schools.filter((s) => s.website?.created);

            return (
              <div className="space-y-6">
                <div className={`${CARD_CLASS} p-5 sm:p-6`}>
                  <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3 pb-4 border-b border-slate-200 dark:border-slate-800">
                    <div>
                      <h2 className="font-display font-bold text-lg text-slate-900 dark:text-white flex items-center gap-2">
                        <Globe className="w-5 h-5 text-blue-700 dark:text-blue-400" />
                        Create / Manage School Website (₹{WEBSITE_ADDON_PRICE} / Month Add-On)
                      </h2>
                      <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                        Select a school, enter its Google Search / SEO name, and generate a public website automatically. The URL will appear inside that school&apos;s Admin Settings.
                      </p>
                    </div>
                    {selectedSchool?.website?.created && (
                      <button
                        type="button"
                        onClick={() => onOpenSchoolWebsite(selectedSchool.id)}
                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold cursor-pointer shrink-0"
                      >
                        <ExternalLink className="w-3.5 h-3.5" />
                        Open Live Website
                      </button>
                    )}
                  </div>

                  <form onSubmit={handleSaveWebsite} className="mt-5 grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className={LABEL_CLASS}>Select School *</label>
                      <select
                        className={INPUT_CLASS}
                        value={selectedSiteSchoolId}
                        onChange={(e) => selectSchoolForWebsite(e.target.value)}
                        required
                      >
                        {schools.map((s) => (
                          <option key={s.id} value={s.id}>
                            {s.schoolName} ({s.status}) {s.website?.created ? '— Website Active' : ''}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className={LABEL_CLASS}>Website Monthly Fee (₹)</label>
                      <input
                        type="number"
                        className={`${INPUT_CLASS} font-mono`}
                        value={siteForm.websiteFee}
                        onChange={(e) =>
                          setSiteForm((f) => ({ ...f, websiteFee: Number(e.target.value) }))
                        }
                        min={0}
                      />
                    </div>

                    <div className="md:col-span-2">
                      <label className={LABEL_CLASS}>
                        Google Search / SEO School Name * (e.g. SB PUBLIC SCHOOL CHHITAUNA)
                      </label>
                      <input
                        className={INPUT_CLASS}
                        value={siteForm.seoTitle}
                        onChange={(e) => {
                          const val = e.target.value;
                          setSiteForm((f) => ({
                            ...f,
                            seoTitle: val,
                            slug: slugifySchoolName(val),
                          }));
                        }}
                        placeholder="SB PUBLIC SCHOOL CHHITAUNA"
                        required
                      />
                    </div>

                    <div className="md:col-span-2">
                      <label className={LABEL_CLASS}>Website URL Slug (Auto-generated, editable)</label>
                      <div className="flex flex-col sm:flex-row gap-2">
                        <input
                          className={`${INPUT_CLASS} font-mono`}
                          value={siteForm.slug}
                          onChange={(e) =>
                            setSiteForm((f) => ({ ...f, slug: slugifySchoolName(e.target.value) }))
                          }
                          placeholder="sb-public-school-chhitauna"
                          required
                        />
                        <button
                          type="button"
                          onClick={() => handleCopyWebsiteUrl(previewSlug)}
                          className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-semibold hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer whitespace-nowrap"
                        >
                          <Copy className="w-3.5 h-3.5" />
                          Copy URL
                        </button>
                      </div>
                      <p className="mt-1.5 text-[11px] font-mono text-blue-700 dark:text-blue-400 break-all">
                        Generated URL: {previewUrl}
                      </p>
                      <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
                        This exact name is automatically used for the website <code>&lt;title&gt;</code>, Schema.org School &amp; WebSite Google Search tags, and the downloaded Student/Teacher/Website app name (paired with the school&apos;s uploaded logo). Submit your live URL in Google Search Console for Google indexing.
                      </p>
                    </div>

                    <div className="md:col-span-2">
                      <label className={LABEL_CLASS}>SEO Meta Description</label>
                      <input
                        className={INPUT_CLASS}
                        value={siteForm.seoDescription}
                        onChange={(e) => setSiteForm((f) => ({ ...f, seoDescription: e.target.value }))}
                        placeholder="Short description shown in Google search results..."
                      />
                    </div>

                    <div className="md:col-span-2">
                      <label className={LABEL_CLASS}>Hero Tagline</label>
                      <input
                        className={INPUT_CLASS}
                        value={siteForm.tagline}
                        onChange={(e) => setSiteForm((f) => ({ ...f, tagline: e.target.value }))}
                      />
                    </div>

                    <div className="md:col-span-2">
                      <label className={LABEL_CLASS}>About / Publicity Description</label>
                      <textarea
                        rows={3}
                        className={INPUT_CLASS}
                        value={siteForm.aboutText}
                        onChange={(e) => setSiteForm((f) => ({ ...f, aboutText: e.target.value }))}
                      />
                    </div>

                    <div className="md:col-span-2">
                      <label className={LABEL_CLASS}>Publicity Highlights (one per line)</label>
                      <textarea
                        rows={3}
                        className={INPUT_CLASS}
                        value={siteForm.highlightsText}
                        onChange={(e) => setSiteForm((f) => ({ ...f, highlightsText: e.target.value }))}
                      />
                    </div>

                    <div>
                      <label className={LABEL_CLASS}>Student App APK URL (Optional)</label>
                      <input
                        type="url"
                        className={INPUT_CLASS}
                        value={siteForm.studentAppUrl}
                        onChange={(e) => setSiteForm((f) => ({ ...f, studentAppUrl: e.target.value }))}
                        placeholder="https://example.com/student-app.apk"
                      />
                    </div>

                    <div>
                      <label className={LABEL_CLASS}>Teacher App APK URL (Optional)</label>
                      <input
                        type="url"
                        className={INPUT_CLASS}
                        value={siteForm.teacherAppUrl}
                        onChange={(e) => setSiteForm((f) => ({ ...f, teacherAppUrl: e.target.value }))}
                        placeholder="https://example.com/teacher-app.apk"
                      />
                    </div>

                    <div className="md:col-span-2 flex flex-wrap items-center justify-between gap-4 pt-2 border-t border-slate-200 dark:border-slate-800">
                      <label className="inline-flex items-center gap-2 text-sm font-medium cursor-pointer">
                        <input
                          type="checkbox"
                          checked={siteForm.published}
                          onChange={(e) => setSiteForm((f) => ({ ...f, published: e.target.checked }))}
                          className="w-4 h-4 rounded accent-blue-700"
                        />
                        Publish Website Live
                      </label>

                      <button
                        type="submit"
                        className="inline-flex items-center gap-2 px-6 py-2.5 rounded-lg bg-gradient-to-r from-blue-700 to-violet-700 hover:from-blue-800 hover:to-violet-800 text-white text-sm font-semibold cursor-pointer"
                      >
                        <Globe className="w-4 h-4" />
                        {selectedSchool?.website?.created ? 'Update School Website' : 'Create Website'}
                      </button>
                    </div>
                  </form>
                </div>

                {/* Created Websites Table */}
                <div className={`${CARD_CLASS} overflow-hidden`}>
                  <div className="p-4 sm:p-5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
                    <div>
                      <h3 className="font-display font-semibold text-base text-slate-900 dark:text-white">
                        Generated School Websites ({createdSites.length})
                      </h3>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        Manage published websites, copy links, or edit SEO and APK URLs
                      </p>
                    </div>
                  </div>
                  <div className="overflow-x-auto">
                    <table className="w-full text-sm text-left">
                      <thead className="bg-slate-50 dark:bg-slate-950/60 border-b border-slate-200 dark:border-slate-800 text-xs text-slate-500 dark:text-slate-400">
                        <tr>
                          <th className="py-3 px-4 font-semibold">School / SEO Name</th>
                          <th className="py-3 px-4 font-semibold">Website URL</th>
                          <th className="py-3 px-4 font-semibold">Status</th>
                          <th className="py-3 px-4 font-semibold text-right">Fee / Mo</th>
                          <th className="py-3 px-4 font-semibold text-right">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                        {createdSites.length === 0 ? (
                          <tr>
                            <td colSpan={5} className="py-8 px-4 text-center text-slate-500 dark:text-slate-400">
                              No school websites created yet. Use the form above to generate one.
                            </td>
                          </tr>
                        ) : (
                          createdSites.map((s) => (
                            <tr key={s.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                              <td className="py-3.5 px-4">
                                <p className="font-semibold text-slate-900 dark:text-white">
                                  {s.website!.seoTitle}
                                </p>
                                <p className="text-xs text-slate-500 dark:text-slate-400">
                                  {s.schoolName}
                                </p>
                              </td>
                              <td className="py-3.5 px-4 font-mono text-xs text-blue-700 dark:text-blue-400 break-all">
                                #/school/{s.website!.slug}
                              </td>
                              <td className="py-3.5 px-4">
                                <button
                                  type="button"
                                  onClick={() => handleToggleWebsitePublished(s)}
                                  className={`text-xs font-semibold cursor-pointer hover:underline ${
                                    s.website!.published
                                      ? 'text-emerald-700 dark:text-emerald-400'
                                      : 'text-amber-700 dark:text-amber-400'
                                  }`}
                                >
                                  {s.website!.published ? 'Published' : 'Draft'}
                                </button>
                              </td>
                              <td className="py-3.5 px-4 text-right font-mono tabular-nums">
                                {formatINR(s.website!.websiteFee)}
                              </td>
                              <td className="py-3.5 px-4">
                                <div className="flex items-center justify-end gap-1.5">
                                  <button
                                    type="button"
                                    onClick={() => handleCopyWebsiteUrl(s.website!.slug)}
                                    title="Copy URL"
                                    className="p-1.5 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700 cursor-pointer"
                                  >
                                    <Copy className="w-4 h-4" />
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => selectSchoolForWebsite(s.id)}
                                    title="Edit Website"
                                    className="p-1.5 rounded-lg text-blue-700 dark:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-950/60 cursor-pointer"
                                  >
                                    <Edit3 className="w-4 h-4" />
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => onOpenSchoolWebsite(s.id)}
                                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold cursor-pointer whitespace-nowrap"
                                  >
                                    <ExternalLink className="w-3.5 h-3.5" />
                                    Visit
                                  </button>
                                </div>
                              </td>
                            </tr>
                          ))
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            );
          })()}

          {/* Windows Desktop Software Download & Share */}
          {activeTab === 'desktop' && (() => {
            const directLoginUrl =
              typeof window !== 'undefined'
                ? new URL('./school-login.html', window.location.href).href
                : './school-login.html';

            const downloadFile = (filename: string, content: string, mime: string) => {
              const blob = new Blob([content], { type: mime });
              const url = URL.createObjectURL(blob);
              const a = document.createElement('a');
              a.href = url;
              a.download = filename;
              document.body.appendChild(a);
              a.click();
              a.remove();
              setTimeout(() => URL.revokeObjectURL(url), 1000);
            };

            const handleDownloadUrlShortcut = () => {
              const content = `[InternetShortcut]\r\nURL=${directLoginUrl}\r\nIconIndex=0\r\n`;
              downloadFile('Apna-School-Admin.url', content, 'application/internet-shortcut');
              onToast('Downloaded Windows Desktop Shortcut (.url)! Share it or double-click to open School Login directly.', 'success');
            };

            const handleDownloadBatLauncher = () => {
              const content = `@echo off\r\ntitle Apna School Admin Launcher\r\necho Opening School Admin Login...\r\nwhere msedge >nul 2>&1\r\nif %ERRORLEVEL%==0 (\r\n  start "" msedge --app="${directLoginUrl}"\r\n  exit /b 0\r\n)\r\nwhere chrome >nul 2>&1\r\nif %ERRORLEVEL%==0 (\r\n  start "" chrome --app="${directLoginUrl}"\r\n  exit /b 0\r\n)\r\nstart "" "${directLoginUrl}"\r\n`;
              downloadFile('Apna-School-Admin-App.bat', content, 'application/bat');
              onToast('Downloaded Windows App Launcher (.bat)! Opens School Login as a standalone app window.', 'success');
            };

            const handleSaveExeUrl = (e: React.FormEvent) => {
              e.preventDefault();
              const trimmed = windowsExeUrl.trim();
              try {
                localStorage.setItem('apna_windows_exe_url_v1', trimmed);
              } catch {
                // ignore
              }
              void upsertAppSettingRemote('windows_exe_url', trimmed);
              onToast('Windows .exe installer link saved to Supabase.', 'success');
            };

            const shareText = `Apna School Admin Software (Direct School Login — no Google search needed):\n${directLoginUrl}\n\nOpen this link on Windows Chrome/Edge and click Install to add it to your Desktop.`;

            return (
              <div className="space-y-6">
                <div className={`${CARD_CLASS} p-6 space-y-5`}>
                  <div className="flex flex-wrap items-start justify-between gap-4 pb-4 border-b border-slate-200 dark:border-slate-800">
                    <div>
                      <h2 className="font-display font-bold text-lg text-slate-900 dark:text-white flex items-center gap-2">
                        <Monitor className="w-5 h-5 text-blue-700 dark:text-blue-400" />
                        Windows School Admin Software (Login Only)
                      </h2>
                      <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 max-w-2xl">
                        This software opens <strong>directly to School Admin Login</strong> (NO public landing page, NO Super Admin option). Share the shortcut or link with any school admin so they never need to search Google again. Login is required every time for security.
                      </p>
                    </div>
                    <a
                      href="./school-login.html"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-blue-700 hover:bg-blue-800 text-white text-xs font-semibold shrink-0"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                      Open School Login App
                    </a>
                  </div>

                  {/* Direct Link Copy & Share */}
                  <div className="space-y-2">
                    <label className={LABEL_CLASS}>Direct School Admin Software URL</label>
                    <div className="flex flex-col sm:flex-row gap-2">
                      <input
                        readOnly
                        value={directLoginUrl}
                        className={`${INPUT_CLASS} font-mono text-xs text-blue-700 dark:text-blue-400`}
                      />
                      <button
                        type="button"
                        onClick={async () => {
                          try {
                            await navigator.clipboard.writeText(directLoginUrl);
                            onToast('Direct School Login Software link copied!', 'success');
                          } catch {
                            onToast(directLoginUrl, 'info');
                          }
                        }}
                        className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-semibold hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer whitespace-nowrap"
                      >
                        <Copy className="w-3.5 h-3.5" />
                        Copy Link
                      </button>
                      <a
                        href={`https://wa.me/?text=${encodeURIComponent(shareText)}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold whitespace-nowrap"
                      >
                        <Share2 className="w-3.5 h-3.5" />
                        Share on WhatsApp
                      </a>
                    </div>
                  </div>

                  {/* Download Cards */}
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-2">
                    <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/40 p-5 flex flex-col justify-between gap-4">
                      <div>
                        <p className="font-display font-bold text-sm text-slate-900 dark:text-white">
                          1. Windows App Launcher (.bat)
                        </p>
                        <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                          Double-click on Windows to launch School Admin Login as a standalone app window (uses Microsoft Edge or Chrome in app mode).
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={handleDownloadBatLauncher}
                        className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-lg bg-blue-700 hover:bg-blue-800 text-white text-xs font-semibold cursor-pointer"
                      >
                        <Download className="w-4 h-4" />
                        Download Launcher (.bat)
                      </button>
                    </div>

                    <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/40 p-5 flex flex-col justify-between gap-4">
                      <div>
                        <p className="font-display font-bold text-sm text-slate-900 dark:text-white">
                          2. Desktop Shortcut (.url)
                        </p>
                        <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                          Lightweight Windows shortcut file you can send on WhatsApp or save on any computer Desktop for 1-click School Login access.
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={handleDownloadUrlShortcut}
                        className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-lg bg-violet-700 hover:bg-violet-800 text-white text-xs font-semibold cursor-pointer"
                      >
                        <Download className="w-4 h-4" />
                        Download Shortcut (.url)
                      </button>
                    </div>

                    <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/40 p-5 flex flex-col justify-between gap-4">
                      <div>
                        <p className="font-display font-bold text-sm text-slate-900 dark:text-white">
                          3. Install in Chrome / Edge
                        </p>
                        <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                          Open School Login App, then click <strong>Install</strong> in the top bar (or browser address bar icon) to pin it to Windows Start Menu &amp; Taskbar.
                        </p>
                      </div>
                      <a
                        href="./school-login.html"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-lg border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-xs font-semibold"
                      >
                        <Monitor className="w-4 h-4" />
                        Open &amp; Install App
                      </a>
                    </div>
                  </div>
                </div>

                {/* Optional Native .exe URL */}
                <form onSubmit={handleSaveExeUrl} className={`${CARD_CLASS} p-6 space-y-3`}>
                  <h3 className="font-display font-semibold text-base text-slate-900 dark:text-white">
                    Custom Windows Installer (.exe) Link (Optional)
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    The browser cannot compile a signed native <code>.exe</code> installer directly. If you later package <code>/school-login.html</code> with Electron or Tauri into a signed <code>.exe</code>, paste its download link below to enable direct <code>.exe</code> downloads here.
                  </p>
                  <div className="flex flex-col sm:flex-row gap-2">
                    <input
                      type="url"
                      className={INPUT_CLASS}
                      value={windowsExeUrl}
                      onChange={(e) => setWindowsExeUrl(e.target.value)}
                      placeholder="https://example.com/Apna-School-Admin-Setup.exe"
                    />
                    <button
                      type="submit"
                      className="px-5 py-2 rounded-lg bg-slate-900 dark:bg-white text-white dark:text-slate-900 text-xs font-semibold cursor-pointer whitespace-nowrap"
                    >
                      Save Link
                    </button>
                    {windowsExeUrl.trim() && (
                      <a
                        href={windowsExeUrl.trim()}
                        download
                        className="inline-flex items-center justify-center gap-1.5 px-5 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold whitespace-nowrap"
                      >
                        <Download className="w-3.5 h-3.5" />
                        Download .exe
                      </a>
                    )}
                  </div>
                </form>
              </div>
            );
          })()}

          {/* Super Admin Settings: Change Username & Password */}
          {activeTab === 'settings' && (
            <div className={`${CARD_CLASS} p-5 sm:p-6 max-w-xl`}>
              <div className="pb-4 border-b border-slate-200 dark:border-slate-800">
                <h2 className="font-display font-bold text-lg text-slate-900 dark:text-white flex items-center gap-2">
                  <Settings className="w-5 h-5 text-violet-700 dark:text-violet-400" />
                  Change Super Admin Username &amp; Password
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                  Current username: <span className="font-mono font-semibold text-slate-800 dark:text-slate-200">{saCurrentUsername}</span>. Password is stored securely hashed in Supabase so it works across all laptops and mobiles.
                </p>
              </div>

              {saError && (
                <div className="mt-4 rounded-lg border border-rose-200 dark:border-rose-900/60 bg-rose-50 dark:bg-rose-950/50 px-4 py-3 text-xs text-rose-700 dark:text-rose-300">
                  {saError}
                </div>
              )}

              <form onSubmit={handleSaveSuperAdminCredentials} className="mt-5 space-y-4">
                <div>
                  <label className={LABEL_CLASS}>New Super Admin Username *</label>
                  <input
                    className={`${INPUT_CLASS} font-mono`}
                    value={saNewUsername}
                    onChange={(e) => setSaNewUsername(e.target.value)}
                    placeholder="Enter new username"
                    required
                  />
                </div>
                <div>
                  <label className={LABEL_CLASS}>Current Password *</label>
                  <input
                    type="password"
                    className={INPUT_CLASS}
                    value={saCurrentPassword}
                    onChange={(e) => setSaCurrentPassword(e.target.value)}
                    placeholder="Verify current password"
                    autoComplete="current-password"
                    required
                  />
                </div>
                <div>
                  <label className={LABEL_CLASS}>New Password *</label>
                  <input
                    type="password"
                    className={INPUT_CLASS}
                    value={saNewPassword}
                    onChange={(e) => setSaNewPassword(e.target.value)}
                    placeholder="Minimum 6 characters"
                    autoComplete="new-password"
                    required
                  />
                </div>
                <div>
                  <label className={LABEL_CLASS}>Confirm New Password *</label>
                  <input
                    type="password"
                    className={INPUT_CLASS}
                    value={saConfirmPassword}
                    onChange={(e) => setSaConfirmPassword(e.target.value)}
                    placeholder="Re-enter new password"
                    autoComplete="new-password"
                    required
                  />
                </div>
                <button
                  type="submit"
                  disabled={saSaving}
                  className="px-5 py-2.5 rounded-lg bg-violet-700 hover:bg-violet-800 text-white text-sm font-semibold cursor-pointer disabled:opacity-60"
                >
                  {saSaving ? 'Saving...' : 'Save New Username & Password'}
                </button>
              </form>
            </div>
          )}

          {/* School Management Table */}
          {activeTab !== 'websites' && activeTab !== 'desktop' && activeTab !== 'settings' && (
          <div className={`${CARD_CLASS} overflow-hidden`}>
            <div className="p-4 sm:p-5 border-b border-slate-200 dark:border-slate-800 flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div className="relative flex-1 max-w-md">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search school, owner, username, or email..."
                  className={`${INPUT_CLASS} pl-9`}
                />
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                {activeTab !== 'requests' && (
                  <div className="flex flex-wrap items-center gap-1 p-1 rounded-lg bg-slate-100 dark:bg-slate-800">
                    {(['All', 'Pending Approval', 'Approved', 'Rejected', 'Active', 'Inactive'] as const).map(
                      (f) => (
                        <button
                          key={f}
                          type="button"
                          onClick={() => setStatusFilter(f)}
                          className={`px-2.5 py-1.5 rounded-md text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                            statusFilter === f
                              ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                              : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                          }`}
                        >
                          {f}
                        </button>
                      )
                    )}
                  </div>
                )}
                {onCreateSchool && (
                  <button
                    type="button"
                    onClick={openCreateModal}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-blue-700 hover:bg-blue-800 text-white text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    Add School Admin
                  </button>
                )}
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="bg-slate-50 dark:bg-slate-950/60 border-b border-slate-200 dark:border-slate-800 text-xs text-slate-500 dark:text-slate-400">
                  <tr>
                    <th className="py-3 px-4 font-semibold">School</th>
                    <th className="py-3 px-4 font-semibold">Owner & Contact</th>
                    <th className="py-3 px-4 font-semibold">Username</th>
                    <th className="py-3 px-4 font-semibold">Approval</th>
                    <th className="py-3 px-4 font-semibold">Account</th>
                    <th className="py-3 px-4 font-semibold text-right">Plan / Mo</th>
                    <th className="py-3 px-4 font-semibold text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                  {filteredSchools.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="py-10 px-4 text-center text-slate-500 dark:text-slate-400">
                        No schools match the current filter.
                      </td>
                    </tr>
                  ) : (
                    filteredSchools.map((s) => (
                      <tr key={s.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors">
                        <td className="py-3.5 px-4">
                          <p className="font-semibold text-slate-900 dark:text-white">{s.schoolName}</p>
                          <p className="text-xs text-slate-500 dark:text-slate-400">
                            Registered {formatDateDisplay(s.registeredAt)}
                          </p>
                        </td>
                        <td className="py-3.5 px-4">
                          <p className="text-slate-800 dark:text-slate-200">{s.ownerName}</p>
                          <p className="text-xs font-mono text-slate-500 dark:text-slate-400">{s.mobile}</p>
                        </td>
                        <td className="py-3.5 px-4 font-mono text-xs text-slate-700 dark:text-slate-300">
                          {s.username}
                        </td>
                        <td className="py-3.5 px-4">
                          <span
                            className={`text-xs font-semibold ${
                              s.status === 'Approved'
                                ? 'text-emerald-700 dark:text-emerald-400'
                                : s.status === 'Rejected'
                                ? 'text-rose-700 dark:text-rose-400'
                                : 'text-amber-700 dark:text-amber-400'
                            }`}
                          >
                            {s.status}
                          </span>
                        </td>
                        <td className="py-3.5 px-4">
                          <button
                            type="button"
                            onClick={() => toggleActive(s)}
                            title="Click to toggle Active / Inactive"
                            className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-semibold cursor-pointer transition-colors ${
                              s.active
                                ? 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-400 hover:bg-emerald-100'
                                : 'bg-slate-200/80 dark:bg-slate-800 text-slate-600 dark:text-slate-400 hover:bg-slate-300 dark:hover:bg-slate-700'
                            }`}
                          >
                            <Power className="w-3 h-3" />
                            {s.active ? 'Active' : 'Inactive'}
                          </button>
                        </td>
                        <td className="py-3.5 px-4 text-right font-mono tabular-nums">
                          {formatINR(s.monthlySubscription)}
                        </td>
                        <td className="py-3.5 px-4">
                          <div className="flex items-center justify-end gap-1 flex-wrap">
                            <button
                              type="button"
                              onClick={() => setDetailSchool(s)}
                              title="View School Details"
                              className="p-1.5 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700 cursor-pointer"
                            >
                              <Eye className="w-4 h-4" />
                            </button>
                            {s.status !== 'Approved' && (
                              <button
                                type="button"
                                onClick={() => approveSchool(s)}
                                title="Approve School"
                                className="p-1.5 rounded-lg text-emerald-700 dark:text-emerald-400 hover:bg-emerald-50 dark:hover:bg-emerald-950/60 cursor-pointer"
                              >
                                <CheckCircle2 className="w-4 h-4" />
                              </button>
                            )}
                            {s.status !== 'Rejected' && (
                              <button
                                type="button"
                                onClick={() => rejectSchool(s)}
                                title="Reject School"
                                className="p-1.5 rounded-lg text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/60 cursor-pointer"
                              >
                                <XCircle className="w-4 h-4" />
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => openEditModal(s)}
                              title="Edit School Details"
                              className="p-1.5 rounded-lg text-blue-700 dark:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-950/60 cursor-pointer"
                            >
                              <Edit3 className="w-4 h-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => openCredModal(s)}
                              title="Change Username / Reset Password"
                              className="p-1.5 rounded-lg text-violet-700 dark:text-violet-400 hover:bg-violet-50 dark:hover:bg-violet-950/60 cursor-pointer"
                            >
                              <KeyRound className="w-4 h-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => toggleActive(s)}
                              title={s.active ? 'Deactivate School Admin' : 'Activate School Admin'}
                              className={`p-1.5 rounded-lg cursor-pointer ${
                                s.active
                                  ? 'text-amber-700 dark:text-amber-400 hover:bg-amber-50 dark:hover:bg-amber-950/60'
                                  : 'text-emerald-700 dark:text-emerald-400 hover:bg-emerald-50 dark:hover:bg-emerald-950/60'
                              }`}
                            >
                              <Power className="w-4 h-4" />
                            </button>
                            {onDeleteSchool && (
                              <button
                                type="button"
                                onClick={() => handleDeleteSchool(s)}
                                title="Delete School Admin Permanently"
                                className="p-1.5 rounded-lg text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/60 cursor-pointer"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            )}
                            {s.status === 'Approved' && (
                              <button
                                type="button"
                                onClick={() => onOpenSchoolDashboard(s.id)}
                                title="View School Account Dashboard"
                                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-blue-700 hover:bg-blue-800 text-white text-xs font-medium cursor-pointer whitespace-nowrap ml-1"
                              >
                                <UserCog className="w-3.5 h-3.5" />
                                Open
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
          )}
        </main>
      </div>

      {/* View Details Modal */}
      <Modal
        open={Boolean(detailSchool)}
        title={detailSchool?.schoolName || 'School Details'}
        subtitle={detailSchool ? `Registered ${formatDateDisplay(detailSchool.registeredAt)}` : ''}
        onClose={() => setDetailSchool(null)}
        size="md"
      >
        {detailSchool && (
          <div className="space-y-4 text-sm">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <p className="text-xs text-slate-500">Owner Name</p>
                <p className="font-medium">{detailSchool.ownerName}</p>
              </div>
              <div>
                <p className="text-xs text-slate-500">Approval Status</p>
                <p className="font-semibold">{detailSchool.status}</p>
              </div>
              <div>
                <p className="text-xs text-slate-500">Email</p>
                <p className="font-medium break-all">{detailSchool.email}</p>
              </div>
              <div>
                <p className="text-xs text-slate-500">Mobile Number</p>
                <p className="font-mono">{detailSchool.mobile}</p>
              </div>
              <div>
                <p className="text-xs text-slate-500">Login Username</p>
                <p className="font-mono">{detailSchool.username}</p>
              </div>
              <div>
                <p className="text-xs text-slate-500">Monthly Plan</p>
                <p className="font-mono font-semibold">{formatINR(detailSchool.monthlySubscription)}</p>
              </div>
              <div className="sm:col-span-2">
                <p className="text-xs text-slate-500">School Address</p>
                <p>{detailSchool.address || 'Not provided'}</p>
              </div>
            </div>
            <div className="pt-4 border-t border-slate-200 dark:border-slate-800 flex flex-wrap justify-end gap-2">
              {detailSchool.status === 'Approved' && (
                <button
                  type="button"
                  onClick={() => {
                    onOpenSchoolDashboard(detailSchool.id);
                    setDetailSchool(null);
                  }}
                  className="px-4 py-2 rounded-lg bg-blue-700 hover:bg-blue-800 text-white text-sm font-medium"
                >
                  View School Account
                </button>
              )}
              <button
                type="button"
                onClick={() => setDetailSchool(null)}
                className="px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-sm"
              >
                Close
              </button>
            </div>
          </div>
        )}
      </Modal>

      {/* Edit School Modal */}
      <Modal
        open={Boolean(editSchool)}
        title="Edit School Details"
        onClose={() => setEditSchool(null)}
        size="md"
      >
        <form onSubmit={saveEditSchool} className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="sm:col-span-2">
            <label className={LABEL_CLASS}>School Name</label>
            <input
              className={INPUT_CLASS}
              value={editForm.schoolName}
              onChange={(e) => setEditForm((f) => ({ ...f, schoolName: e.target.value }))}
              required
            />
          </div>
          <div>
            <label className={LABEL_CLASS}>Owner Name</label>
            <input
              className={INPUT_CLASS}
              value={editForm.ownerName}
              onChange={(e) => setEditForm((f) => ({ ...f, ownerName: e.target.value }))}
              required
            />
          </div>
          <div>
            <label className={LABEL_CLASS}>Mobile Number</label>
            <input
              className={`${INPUT_CLASS} font-mono`}
              value={editForm.mobile}
              onChange={(e) => setEditForm((f) => ({ ...f, mobile: e.target.value }))}
              required
            />
          </div>
          <div>
            <label className={LABEL_CLASS}>Email</label>
            <input
              type="email"
              className={INPUT_CLASS}
              value={editForm.email}
              onChange={(e) => setEditForm((f) => ({ ...f, email: e.target.value }))}
              required
            />
          </div>
          <div>
            <label className={LABEL_CLASS}>Monthly Subscription (₹)</label>
            <input
              type="number"
              className={`${INPUT_CLASS} font-mono`}
              value={editForm.monthlySubscription}
              onChange={(e) =>
                setEditForm((f) => ({ ...f, monthlySubscription: Number(e.target.value) }))
              }
              required
            />
          </div>
          <div className="sm:col-span-2">
            <label className={LABEL_CLASS}>School Address</label>
            <input
              className={INPUT_CLASS}
              value={editForm.address}
              onChange={(e) => setEditForm((f) => ({ ...f, address: e.target.value }))}
            />
          </div>
          <div className="sm:col-span-2 flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setEditSchool(null)}
              className="px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-sm"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 rounded-lg bg-blue-700 hover:bg-blue-800 text-white text-sm font-semibold"
            >
              Save Changes
            </button>
          </div>
        </form>
      </Modal>

      {/* Change Username / Reset Password Modal */}
      <Modal
        open={Boolean(credSchool)}
        title="Manage School Credentials"
        subtitle={credSchool?.schoolName}
        onClose={() => setCredSchool(null)}
        size="sm"
      >
        <form onSubmit={saveCredentials} className="space-y-4">
          <div>
            <label className={LABEL_CLASS}>School Login Username</label>
            <input
              className={`${INPUT_CLASS} font-mono`}
              value={credUsername}
              onChange={(e) => setCredUsername(e.target.value)}
              required
            />
          </div>
          <div>
            <label className={LABEL_CLASS}>Reset Password</label>
            <input
              type="text"
              className={`${INPUT_CLASS} font-mono`}
              value={credPassword}
              onChange={(e) => setCredPassword(e.target.value)}
              required
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setCredSchool(null)}
              className="px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-sm"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 rounded-lg bg-violet-700 hover:bg-violet-800 text-white text-sm font-semibold"
            >
              Update Credentials
            </button>
          </div>
        </form>
      </Modal>

      {/* Add School / Create School Admin Modal */}
      <Modal
        open={createOpen}
        title="Add New School & Create School Admin"
        subtitle="Account saves directly to Supabase and is ready immediately if Approved & Active."
        onClose={() => setCreateOpen(false)}
        size="lg"
      >
        <form onSubmit={handleCreateSchoolSubmit} className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {createError && (
            <div className="sm:col-span-2 rounded-lg border border-rose-200 dark:border-rose-900/60 bg-rose-50 dark:bg-rose-950/50 px-4 py-3 text-xs text-rose-700 dark:text-rose-300">
              {createError}
            </div>
          )}
          <div>
            <label className={LABEL_CLASS}>School Name *</label>
            <input
              className={INPUT_CLASS}
              value={createForm.schoolName}
              onChange={(e) => setCreateForm((f) => ({ ...f, schoolName: e.target.value }))}
              placeholder="e.g., SB Public School Chhitauna"
              required
            />
          </div>
          <div>
            <label className={LABEL_CLASS}>Owner / Principal Name *</label>
            <input
              className={INPUT_CLASS}
              value={createForm.ownerName}
              onChange={(e) => setCreateForm((f) => ({ ...f, ownerName: e.target.value }))}
              placeholder="e.g., Rajesh Kumar"
              required
            />
          </div>
          <div>
            <label className={LABEL_CLASS}>Email Address *</label>
            <input
              type="email"
              className={INPUT_CLASS}
              value={createForm.email}
              onChange={(e) => setCreateForm((f) => ({ ...f, email: e.target.value }))}
              placeholder="admin@school.edu.in"
              required
            />
          </div>
          <div>
            <label className={LABEL_CLASS}>Mobile Number *</label>
            <input
              type="tel"
              className={`${INPUT_CLASS} font-mono`}
              value={createForm.mobile}
              onChange={(e) => setCreateForm((f) => ({ ...f, mobile: e.target.value }))}
              placeholder="10-digit mobile number"
              required
            />
          </div>
          <div>
            <label className={LABEL_CLASS}>School Admin Username *</label>
            <input
              className={`${INPUT_CLASS} font-mono`}
              value={createForm.username}
              onChange={(e) => setCreateForm((f) => ({ ...f, username: e.target.value }))}
              placeholder="e.g., sbpublic_admin"
              required
            />
          </div>
          <div>
            <label className={LABEL_CLASS}>School Admin Password *</label>
            <input
              type="text"
              className={`${INPUT_CLASS} font-mono`}
              value={createForm.password}
              onChange={(e) => setCreateForm((f) => ({ ...f, password: e.target.value }))}
              placeholder="Minimum 6 characters"
              required
            />
          </div>
          <div>
            <label className={LABEL_CLASS}>Principal Login ID (Optional)</label>
            <input
              className={`${INPUT_CLASS} font-mono`}
              value={createForm.principalId}
              onChange={(e) => setCreateForm((f) => ({ ...f, principalId: e.target.value }))}
              placeholder="Auto-generated if blank"
            />
          </div>
          <div>
            <label className={LABEL_CLASS}>Principal Password (Optional)</label>
            <input
              type="text"
              className={`${INPUT_CLASS} font-mono`}
              value={createForm.principalPassword}
              onChange={(e) => setCreateForm((f) => ({ ...f, principalPassword: e.target.value }))}
              placeholder="Defaults to principal123"
            />
          </div>
          <div>
            <label className={LABEL_CLASS}>Monthly Subscription (₹)</label>
            <input
              type="number"
              className={`${INPUT_CLASS} font-mono`}
              value={createForm.monthlySubscription}
              onChange={(e) =>
                setCreateForm((f) => ({ ...f, monthlySubscription: Number(e.target.value) }))
              }
              required
            />
          </div>
          <div>
            <label className={LABEL_CLASS}>Approval Status</label>
            <select
              className={INPUT_CLASS}
              value={createForm.status}
              onChange={(e) => {
                const status = e.target.value as ApprovalStatus;
                setCreateForm((f) => ({
                  ...f,
                  status,
                  active: status === 'Approved',
                }));
              }}
            >
              <option value="Approved">Approved (Active Immediately)</option>
              <option value="Pending Approval">Pending Approval</option>
            </select>
          </div>
          <div className="sm:col-span-2">
            <label className={LABEL_CLASS}>School Address</label>
            <input
              className={INPUT_CLASS}
              value={createForm.address}
              onChange={(e) => setCreateForm((f) => ({ ...f, address: e.target.value }))}
              placeholder="Village/City, District, State, PIN"
            />
          </div>
          <div className="sm:col-span-2 flex justify-end gap-2 pt-2 border-t border-slate-200 dark:border-slate-800">
            <button
              type="button"
              onClick={() => setCreateOpen(false)}
              className="px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-sm cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 rounded-lg bg-violet-700 hover:bg-violet-800 text-white text-sm font-semibold cursor-pointer"
            >
              Create School Admin
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
