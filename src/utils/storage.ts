import {
  INITIAL_SCHOOLS,
  INITIAL_WORKSPACES,
  createEmptyWorkspace,
} from '../data/demoData';
import { SchoolAccount, SchoolWorkspaceData } from '../types';

export const STORAGE_KEY_SCHOOLS = 'apna_school_schools_v2';
export const STORAGE_KEY_WORKSPACES = 'apna_school_workspaces_v2';
export const STORAGE_KEY_THEME = 'apna_school_theme_v1';
export const STORAGE_KEY_SESSION_SCHOOL = 'apna_school_active_school_id_v1';
export const STORAGE_KEY_SESSION_ROLE = 'apna_school_active_role_v1';

const LEGACY_SCHOOLS_KEY = 'apna_school_demo_schools_v1';
const LEGACY_WORKSPACES_KEY = 'apna_school_demo_workspaces_v1';

export function getPageUrl(page: string, params?: Record<string, string>): string {
  const cleanPage = page.replace(/^\/+/, '');
  const qs = params ? new URLSearchParams(params).toString() : '';
  return `./${cleanPage}${qs ? `?${qs}` : ''}`;
}

export function getSchoolAppUrl(
  type: 'student' | 'teacher' | 'website',
  slug: string
): string {
  const file =
    type === 'student'
      ? 'student-app.html'
      : type === 'teacher'
      ? 'teacher-app.html'
      : 'school-website.html';
  const relative = `./${file}?school=${encodeURIComponent(slug)}`;
  if (typeof window === 'undefined') return relative;
  try {
    return new URL(relative, window.location.href).href;
  } catch {
    return relative;
  }
}

export function loadSchools(): SchoolAccount[] {
  try {
    localStorage.removeItem(LEGACY_SCHOOLS_KEY);
    const raw = localStorage.getItem(STORAGE_KEY_SCHOOLS);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        return parsed.map((s: SchoolAccount) => ({
          ...s,
          profile: {
            ...s.profile,
            principalId:
              s.profile?.principalId || `PRN-${s.id.slice(-4).toUpperCase()}`,
            principalPassword: s.profile?.principalPassword || 'principal123',
          },
        }));
      }
    }
  } catch {
    // ignore storage errors
  }
  return INITIAL_SCHOOLS;
}

export function saveSchools(schools: SchoolAccount[]): void {
  try {
    localStorage.setItem(STORAGE_KEY_SCHOOLS, JSON.stringify(schools));
  } catch {
    // ignore storage quota errors
  }
}

export function loadWorkspaces(): Record<string, SchoolWorkspaceData> {
  try {
    localStorage.removeItem(LEGACY_WORKSPACES_KEY);
    const raw = localStorage.getItem(STORAGE_KEY_WORKSPACES);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === 'object') {
        const migrated: Record<string, SchoolWorkspaceData> = {};
        for (const [key, ws] of Object.entries(parsed)) {
          const w = ws as Partial<SchoolWorkspaceData>;
          migrated[key] = {
            ...createEmptyWorkspace(),
            ...w,
            admissionRequests: Array.isArray(w.admissionRequests)
              ? w.admissionRequests
              : [],
            complaints: Array.isArray(w.complaints) ? w.complaints : [],
            notifications: Array.isArray(w.notifications) ? w.notifications : [],
            notices: Array.isArray(w.notices) ? w.notices : [],
          };
        }
        return migrated;
      }
    }
  } catch {
    // ignore storage errors
  }
  return INITIAL_WORKSPACES;
}

export function saveWorkspaces(workspaces: Record<string, SchoolWorkspaceData>): void {
  try {
    localStorage.setItem(STORAGE_KEY_WORKSPACES, JSON.stringify(workspaces));
  } catch {
    // ignore storage quota errors
  }
}

export function loadTheme(): boolean {
  try {
    return localStorage.getItem(STORAGE_KEY_THEME) === 'dark';
  } catch {
    return false;
  }
}

export function saveTheme(dark: boolean): void {
  document.documentElement.classList.toggle('dark', dark);
  try {
    localStorage.setItem(STORAGE_KEY_THEME, dark ? 'dark' : 'light');
  } catch {
    // ignore
  }
}

export function resolveSchoolFromLocation(schools: SchoolAccount[]): SchoolAccount | null {
  if (typeof window === 'undefined') return schools[0] || null;
  const params = new URLSearchParams(window.location.search);
  const querySlug = params.get('school')?.trim().toLowerCase();
  const queryId = params.get('schoolId')?.trim();
  const hashMatch = window.location.hash.match(/^#\/school\/([^/?#]+)/i);
  const hashSlug = hashMatch ? decodeURIComponent(hashMatch[1]).toLowerCase() : '';

  if (queryId) {
    const byId = schools.find((s) => s.id === queryId);
    if (byId) return byId;
  }
  const targetSlug = querySlug || hashSlug;
  if (targetSlug) {
    const bySlug = schools.find((s) => s.website?.slug.toLowerCase() === targetSlug);
    if (bySlug) return bySlug;
  }
  return schools.find((s) => s.website?.created && s.status === 'Approved')
    || schools.find((s) => s.status === 'Approved')
    || schools[0]
    || null;
}

export function registerServiceWorker(): void {
  if (typeof window !== 'undefined' && 'serviceWorker' in navigator) {
    navigator.serviceWorker.register('./sw.js').catch(() => {
      // ignore registration issues in restricted preview environments
    });
  }
}
