import { fetchAppSettingRemote, upsertAppSettingRemote } from './cloudSync';

const CACHE_KEY = 'apna_superadmin_creds_v1';
const SETTING_KEY = 'superadmin_credentials';

export const DEFAULT_SUPERADMIN_USERNAME = 'superadmin';
const DEFAULT_SUPERADMIN_PASSWORD = 'admin123';

export interface StoredSuperAdminCreds {
  username: string;
  salt: string;
  passwordHash: string;
  updatedAt: string;
}

function bytesToHex(bytes: Uint8Array): string {
  return Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

function hexToBytes(hex: string): Uint8Array {
  const clean = hex.length % 2 === 0 ? hex : `0${hex}`;
  const out = new Uint8Array(clean.length / 2);
  for (let i = 0; i < out.length; i++) {
    out[i] = parseInt(clean.slice(i * 2, i * 2 + 2), 16);
  }
  return out;
}

async function hashPasswordPBKDF2(password: string, saltHex: string): Promise<string> {
  if (typeof crypto !== 'undefined' && crypto.subtle) {
    const enc = new TextEncoder();
    const keyMaterial = await crypto.subtle.importKey(
      'raw',
      enc.encode(password),
      { name: 'PBKDF2' },
      false,
      ['deriveBits']
    );
    const bits = await crypto.subtle.deriveBits(
      {
        name: 'PBKDF2',
        salt: hexToBytes(saltHex) as BufferSource,
        iterations: 100000,
        hash: 'SHA-256',
      },
      keyMaterial,
      256
    );
    return bytesToHex(new Uint8Array(bits));
  }
  // Minimal fallback only if Web Crypto is unavailable
  throw new Error('Secure crypto API is unavailable in this browser.');
}

function generateSaltHex(): string {
  const bytes = new Uint8Array(16);
  crypto.getRandomValues(bytes);
  return bytesToHex(bytes);
}

function loadCachedCreds(): StoredSuperAdminCreds | null {
  try {
    const raw = localStorage.getItem(CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<StoredSuperAdminCreds>;
    if (parsed.username && parsed.salt && parsed.passwordHash) {
      return parsed as StoredSuperAdminCreds;
    }
  } catch {
    // ignore
  }
  return null;
}

function saveCachedCreds(creds: StoredSuperAdminCreds): void {
  try {
    localStorage.setItem(CACHE_KEY, JSON.stringify(creds));
  } catch {
    // ignore
  }
}

export async function getSuperAdminCreds(): Promise<StoredSuperAdminCreds | null> {
  const remote = await fetchAppSettingRemote<StoredSuperAdminCreds>(SETTING_KEY);
  if (remote && remote.username && remote.salt && remote.passwordHash) {
    saveCachedCreds(remote);
    return remote;
  }
  return loadCachedCreds();
}

export async function getSuperAdminUsername(): Promise<string> {
  const creds = await getSuperAdminCreds();
  return creds?.username || DEFAULT_SUPERADMIN_USERNAME;
}

export async function verifySuperAdminPassword(password: string): Promise<boolean> {
  const creds = await getSuperAdminCreds();
  if (!creds) {
    return password === DEFAULT_SUPERADMIN_PASSWORD;
  }
  const computed = await hashPasswordPBKDF2(password, creds.salt);
  return computed === creds.passwordHash;
}

export async function verifySuperAdminLogin(
  username: string,
  password: string
): Promise<boolean> {
  const creds = await getSuperAdminCreds();
  const cleanUser = username.trim().toLowerCase();
  if (!creds) {
    return (
      cleanUser === DEFAULT_SUPERADMIN_USERNAME.toLowerCase() &&
      password === DEFAULT_SUPERADMIN_PASSWORD
    );
  }
  if (cleanUser !== creds.username.trim().toLowerCase()) return false;
  const computed = await hashPasswordPBKDF2(password, creds.salt);
  return computed === creds.passwordHash;
}

export async function updateSuperAdminCredentials(
  newUsername: string,
  newPassword: string
): Promise<{ savedToCloud: boolean; username: string }> {
  const cleanUsername = newUsername.trim();
  const salt = generateSaltHex();
  const passwordHash = await hashPasswordPBKDF2(newPassword, salt);
  const record: StoredSuperAdminCreds = {
    username: cleanUsername,
    salt,
    passwordHash,
    updatedAt: new Date().toISOString(),
  };
  saveCachedCreds(record);
  const savedToCloud = await upsertAppSettingRemote<StoredSuperAdminCreds>(SETTING_KEY, record);
  return { savedToCloud, username: cleanUsername };
}
