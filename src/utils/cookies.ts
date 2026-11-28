import { UserProfile } from '../types';

const CONSENT_COOKIE = 'dlm_consent';
const LEGACY_CONSENT_COOKIE = 'aredl_nexus_consent';
const PROFILE_PREFIX = 'dlm_prof_';
const LEGACY_PROFILE_PREFIX = 'aredl_nexus_prof_';
const MAX_CHUNK_SIZE = 3400;
const MAX_CHUNKS = 12;

export type CookieConsentState = 'pending' | 'accepted' | 'declined';

export const DEFAULT_PROFILE: UserProfile = {
  username: 'User',
  hardestName: '',
  hardestAttempts: null,
  entries: {},
};

function getRawCookie(name: string): string | null {
  const prefix = `${encodeURIComponent(name)}=`;
  const parts = document.cookie.split(';');
  for (const part of parts) {
    const trimmed = part.trim();
    if (trimmed.startsWith(prefix)) {
      return decodeURIComponent(trimmed.slice(prefix.length));
    }
  }
  return null;
}

function setRawCookie(name: string, value: string, days = 365): void {
  const maxAge = days * 24 * 60 * 60;
  document.cookie = `${encodeURIComponent(name)}=${encodeURIComponent(value)}; max-age=${maxAge}; path=/; SameSite=Lax`;
}

function deleteRawCookie(name: string): void {
  document.cookie = `${encodeURIComponent(name)}=; max-age=0; path=/; SameSite=Lax`;
}

export function getCookieConsent(): CookieConsentState {
  const val = getRawCookie(CONSENT_COOKIE) ?? getRawCookie(LEGACY_CONSENT_COOKIE);
  if (val === 'accepted' || val === 'declined') return val;
  return 'pending';
}

export function setCookieConsent(state: 'accepted' | 'declined'): void {
  setRawCookie(CONSENT_COOKIE, state, 365);
  if (state === 'declined') {
    clearProfileCookies();
  }
}

export function clearProfileCookies(): void {
  for (let i = 0; i < MAX_CHUNKS; i++) {
    deleteRawCookie(`${PROFILE_PREFIX}${i}`);
    deleteRawCookie(`${LEGACY_PROFILE_PREFIX}${i}`);
  }
}

function readChunked(prefix: string): string {
  let combined = '';
  for (let i = 0; i < MAX_CHUNKS; i++) {
    const chunk = getRawCookie(`${prefix}${i}`);
    if (!chunk) break;
    combined += chunk;
  }
  return combined;
}

export function loadProfileFromCookies(): UserProfile {
  if (getCookieConsent() !== 'accepted') {
    return { ...DEFAULT_PROFILE, entries: {} };
  }
  try {
    const combined = readChunked(PROFILE_PREFIX) || readChunked(LEGACY_PROFILE_PREFIX);
    if (!combined) return { ...DEFAULT_PROFILE, entries: {} };
    const parsed = JSON.parse(combined) as Partial<UserProfile>;
    const rawName = parsed.username;
    const normalizedName =
      !rawName || rawName === 'DemonSlayer' ? DEFAULT_PROFILE.username : rawName;

    const loaded: UserProfile = {
      username: normalizedName,
      hardestName: parsed.hardestName || '',
      hardestAttempts: parsed.hardestAttempts ?? null,
      entries: parsed.entries || {},
    };

    if (rawName === 'DemonSlayer') {
      saveProfileToCookies(loaded);
    }
    return loaded;
  } catch {
    return { ...DEFAULT_PROFILE, entries: {} };
  }
}

export function saveProfileToCookies(profile: UserProfile): boolean {
  if (getCookieConsent() !== 'accepted') {
    return false;
  }
  try {
    const json = JSON.stringify(profile);
    clearProfileCookies();
    for (let i = 0; i < MAX_CHUNKS; i++) {
      const start = i * MAX_CHUNK_SIZE;
      if (start >= json.length) break;
      const chunk = json.slice(start, start + MAX_CHUNK_SIZE);
      setRawCookie(`${PROFILE_PREFIX}${i}`, chunk, 365);
    }
    return true;
  } catch {
    return false;
  }
}
