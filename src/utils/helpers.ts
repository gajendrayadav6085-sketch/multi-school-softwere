import { FeeAccount, GradeRule, SalaryPayment, Teacher } from '../types';

export const WHATSAPP_CONTACT_NUMBER = '918881095520';
export const DISPLAY_CONTACT_NUMBER = '+91 8881095520';
export const MONTHLY_SUBSCRIPTION_PRICE = 1500;
export const WEBSITE_ADDON_PRICE = 500;

export function slugifySchoolName(name: string): string {
  return name
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '') || 'school-site';
}

export function getSchoolWebsiteUrl(slug: string): string {
  const cleanSlug = slugifySchoolName(slug);
  if (typeof window === 'undefined') {
    return `./#/school/${cleanSlug}`;
  }
  try {
    const base = new URL('./', window.location.href);
    base.hash = `#/school/${cleanSlug}`;
    return base.href;
  } catch {
    return `./#/school/${cleanSlug}`;
  }
}

export function todayISO(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function currentMonthISO(): string {
  return todayISO().slice(0, 7);
}

export function formatINR(amount: number): string {
  const safe = Number.isFinite(amount) ? amount : 0;
  return '₹' + Math.round(safe).toLocaleString('en-IN');
}

export function formatDateDisplay(iso: string): string {
  if (!iso) return '—';
  const parts = iso.split('-');
  if (parts.length !== 3) return iso;
  const d = new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]));
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

export function formatMonthDisplay(ym: string): string {
  const parts = ym.split('-');
  if (parts.length !== 2) return ym;
  const d = new Date(Number(parts[0]), Number(parts[1]) - 1, 1);
  if (Number.isNaN(d.getTime())) return ym;
  return d.toLocaleDateString('en-IN', { month: 'long', year: 'numeric' });
}

export function nextMonthISO(ym: string): string {
  const [y, m] = ym.split('-').map(Number);
  const d = new Date(y, m, 1); // m is 0-indexed next month
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
}

export function monthsBetween(startYm: string, endYm: string): string[] {
  const result: string[] = [];
  if (!startYm || !endYm || startYm > endYm) return [endYm || currentMonthISO()];
  let cursor = startYm;
  let guard = 0;
  while (cursor <= endYm && guard < 120) {
    result.push(cursor);
    cursor = nextMonthISO(cursor);
    guard += 1;
  }
  return result;
}

/**
 * Generates a unique 10-digit roll number using timestamp digits + unique random digits.
 */
export function generateUniqueRollNumber(existingRollNumbers: string[]): string {
  const set = new Set(existingRollNumbers.map((r) => r.trim()));
  for (let attempt = 0; attempt < 50; attempt++) {
    const tsPart = String(Date.now()).slice(-6);
    const randPart = String(Math.floor(1000 + Math.random() * 9000));
    const candidate = `${tsPart}${randPart}`.slice(0, 10);
    if (candidate.length === 10 && !set.has(candidate)) {
      return candidate;
    }
  }
  return String(Date.now()).slice(-10).padStart(10, '2');
}

/**
 * Generates a unique Teacher ID (e.g., TCH-482910).
 */
export function generateUniqueTeacherId(existingIds: string[]): string {
  const set = new Set(existingIds.map((r) => r.trim().toUpperCase()));
  for (let attempt = 0; attempt < 50; attempt++) {
    const ts = String(Date.now()).slice(-3);
    const rnd = String(Math.floor(100 + Math.random() * 900));
    const candidate = `TCH-${ts}${rnd}`;
    if (!set.has(candidate)) return candidate;
  }
  return `TCH-${String(Date.now()).slice(-6)}`;
}

export function generateUid(prefix: string): string {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
}

export function buildWhatsAppUrl(phoneDigits: string, message: string): string {
  const clean = phoneDigits.replace(/\D/g, '');
  const normalized = clean.length === 10 ? `91${clean}` : clean || WHATSAPP_CONTACT_NUMBER;
  return `https://wa.me/${normalized}?text=${encodeURIComponent(message)}`;
}

export function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
}

export function initials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'AS';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

/**
 * Compresses an uploaded image file to a Data URL <= maxBytes (default ~1 MB) using HTML5 canvas.
 */
export async function compressImageToDataUrl(
  file: File,
  maxBytes = 950 * 1024,
  maxDimension = 1024
): Promise<{ dataUrl: string; sizeBytes: number }> {
  const rawUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error('Failed to read image file'));
    reader.readAsDataURL(file);
  });

  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error('Invalid image format'));
    image.src = rawUrl;
  });

  const scale = Math.min(1, maxDimension / Math.max(img.width, img.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(img.width * scale));
  canvas.height = Math.max(1, Math.round(img.height * scale));
  const ctx = canvas.getContext('2d');
  if (!ctx) return { dataUrl: rawUrl, sizeBytes: file.size };
  ctx.drawImage(img, 0, 0, canvas.width, canvas.height);

  let quality = 0.86;
  let dataUrl = canvas.toDataURL('image/jpeg', quality);
  let approxBytes = Math.round((dataUrl.length * 3) / 4);

  while (approxBytes > maxBytes && quality > 0.35) {
    quality -= 0.1;
    dataUrl = canvas.toDataURL('image/jpeg', quality);
    approxBytes = Math.round((dataUrl.length * 3) / 4);
  }

  return { dataUrl, sizeBytes: approxBytes };
}

export function calculateGrade(
  percentage: number,
  gradeRules: GradeRule[]
): { grade: string; remark: string } {
  const sorted = [...gradeRules].sort((a, b) => b.minPercent - a.minPercent);
  for (const rule of sorted) {
    if (percentage >= rule.minPercent && percentage <= rule.maxPercent + 0.001) {
      return { grade: rule.grade, remark: rule.remark };
    }
  }
  const lowest = sorted[sorted.length - 1];
  return lowest
    ? { grade: lowest.grade, remark: lowest.remark }
    : { grade: percentage >= 33 ? 'D' : 'F', remark: percentage >= 33 ? 'Pass' : 'Needs Improvement' };
}

export function getFeeSummary(account?: FeeAccount, fallbackSessionFee = 0) {
  const totalSessionFee = account ? account.totalSessionFee : fallbackSessionFee;
  const paidFee = account
    ? account.payments.reduce((sum, p) => sum + (Number(p.amount) || 0), 0)
    : 0;
  const remainingFee = Math.max(0, totalSessionFee - paidFee);
  return { totalSessionFee, paidFee, remainingFee };
}

export interface MonthlySalaryBreakdown {
  month: string;
  baseSalary: number;
  carryIn: number;
  payableTotal: number;
  paidThisMonth: number;
  remainingCarryForward: number;
}

/**
 * Exact month-by-month teacher salary carry-forward calculator.
 * Example: Monthly salary ₹5,000, Month 1 paid ₹1,000 + ₹3,000 = ₹4,000 -> Remaining ₹1,000 carries forward to Month 2.
 * Month 2 payable = ₹5,000 + ₹1,000 = ₹6,000.
 */
export function getTeacherSalaryLedger(
  teacher: Teacher,
  allPayments: SalaryPayment[],
  upToMonth: string = currentMonthISO()
): {
  ledger: MonthlySalaryBreakdown[];
  currentMonthSummary: MonthlySalaryBreakdown;
  totalEarned: number;
  totalPaid: number;
  totalRemaining: number;
} {
  const tPayments = allPayments.filter((p) => p.teacherId === teacher.id);
  const paymentMonths = tPayments.map((p) => p.month).sort();
  const joinedYm = (teacher.joinedDate || upToMonth).slice(0, 7);

  // Start from earliest relevant month (defaulting to current month if joined later/same)
  const startMonth =
    paymentMonths.length > 0
      ? paymentMonths[0] < joinedYm
        ? paymentMonths[0]
        : joinedYm
      : joinedYm <= upToMonth
      ? joinedYm
      : upToMonth;

  const endMonth =
    paymentMonths.length > 0 && paymentMonths[paymentMonths.length - 1] > upToMonth
      ? paymentMonths[paymentMonths.length - 1]
      : upToMonth;

  const months = monthsBetween(startMonth, endMonth);
  let carry = 0;
  const ledger: MonthlySalaryBreakdown[] = [];

  for (const m of months) {
    const baseSalary = Number(teacher.monthlySalary) || 0;
    const carryIn = carry;
    const payableTotal = baseSalary + carryIn;
    const paidThisMonth = tPayments
      .filter((p) => p.month === m)
      .reduce((sum, p) => sum + (Number(p.amount) || 0), 0);
    const remainingCarryForward = Math.max(0, payableTotal - paidThisMonth);
    carry = payableTotal - paidThisMonth; // exact arithmetic (supports advance if paid > payable)
    ledger.push({
      month: m,
      baseSalary,
      carryIn,
      payableTotal,
      paidThisMonth,
      remainingCarryForward: Math.max(0, carry),
    });
  }

  const currentMonthSummary =
    ledger.find((l) => l.month === upToMonth) ||
    ledger[ledger.length - 1] || {
      month: upToMonth,
      baseSalary: Number(teacher.monthlySalary) || 0,
      carryIn: 0,
      payableTotal: Number(teacher.monthlySalary) || 0,
      paidThisMonth: 0,
      remainingCarryForward: Number(teacher.monthlySalary) || 0,
    };

  const totalEarned = months.length * (Number(teacher.monthlySalary) || 0);
  const totalPaid = tPayments.reduce((s, p) => s + (Number(p.amount) || 0), 0);
  const totalRemaining = Math.max(0, totalEarned - totalPaid);

  return {
    ledger,
    currentMonthSummary,
    totalEarned,
    totalPaid,
    totalRemaining,
  };
}

export function createCursiveSignatureSvg(name: string): string {
  const safe = (name || 'Principal').replace(/[<>&'"]/g, '');
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 90" width="320" height="90">
    <text x="160" y="54" text-anchor="middle" fill="#1e3a8a" font-family="Georgia, 'Times New Roman', serif" font-style="italic" font-size="30" letter-spacing="0.5">${safe}</text>
    <path d="M58 66 Q 160 76 262 60" stroke="#1e3a8a" stroke-width="2" fill="none" stroke-linecap="round"/>
  </svg>`;
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}
