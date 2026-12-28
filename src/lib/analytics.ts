import { addDoc, collection } from 'firebase/firestore';
import { db } from './firebase';

const VISIT_DAY_KEY = 'klorix_visit_day_v2';

const TZ_COUNTRY_MAP: Record<string, string> = {
  'Asia/Dhaka': 'Bangladesh',
  'Asia/Kolkata': 'India',
  'Asia/Calcutta': 'India',
  'Asia/Karachi': 'Pakistan',
  'Asia/Kathmandu': 'Nepal',
  'Asia/Colombo': 'Sri Lanka',
  'Asia/Bangkok': 'Thailand',
  'Asia/Kuala_Lumpur': 'Malaysia',
  'Asia/Singapore': 'Singapore',
  'Asia/Jakarta': 'Indonesia',
  'Asia/Manila': 'Philippines',
  'Asia/Dubai': 'UAE',
  'Asia/Riyadh': 'Saudi Arabia',
  'Asia/Qatar': 'Qatar',
  'Asia/Kuwait': 'Kuwait',
  'Asia/Muscat': 'Oman',
  'Asia/Tokyo': 'Japan',
  'Asia/Seoul': 'South Korea',
  'Asia/Shanghai': 'China',
  'Europe/London': 'United Kingdom',
  'Europe/Berlin': 'Germany',
  'Europe/Paris': 'France',
  'Europe/Rome': 'Italy',
  'Europe/Madrid': 'Spain',
  'Europe/Amsterdam': 'Netherlands',
  'Europe/Istanbul': 'Turkey',
  'America/New_York': 'United States',
  'America/Chicago': 'United States',
  'America/Denver': 'United States',
  'America/Los_Angeles': 'United States',
  'America/Toronto': 'Canada',
  'America/Vancouver': 'Canada',
  'America/Sao_Paulo': 'Brazil',
  'Australia/Sydney': 'Australia',
  'Australia/Melbourne': 'Australia',
};

function detectDeviceType(ua: string): 'Mobile' | 'Tablet' | 'Desktop' {
  if (/iPad|Tablet|PlayBook|Silk|(Android(?!.*Mobile))/i.test(ua)) return 'Tablet';
  if (/Mobi|iPhone|iPod|Android.*Mobile|Windows Phone|BlackBerry|Opera Mini/i.test(ua)) {
    return 'Mobile';
  }
  return 'Desktop';
}

function detectOS(ua: string): string {
  if (/Windows NT/i.test(ua)) return 'Windows';
  if (/Android/i.test(ua)) return 'Android';
  if (/iPhone|iPad|iPod/i.test(ua)) return 'iOS';
  if (/CrOS/i.test(ua)) return 'ChromeOS';
  if (/Mac OS X|Macintosh/i.test(ua)) return 'macOS';
  if (/Linux/i.test(ua)) return 'Linux';
  return 'Other';
}

function detectBrowser(ua: string): string {
  if (/Edg\//i.test(ua)) return 'Edge';
  if (/OPR\/|Opera/i.test(ua)) return 'Opera';
  if (/SamsungBrowser/i.test(ua)) return 'Samsung';
  if (/Firefox\//i.test(ua)) return 'Firefox';
  if (/Chrome\/|CriOS\//i.test(ua)) return 'Chrome';
  if (/Safari\//i.test(ua)) return 'Safari';
  return 'Other';
}

function classifyReferrer(rawRef: string): { source: string; host: string } {
  const trimmed = (rawRef || '').trim();
  if (!trimmed) return { source: 'Direct', host: '' };
  try {
    const u = new URL(trimmed);
    const host = u.hostname.replace(/^www\./i, '').toLowerCase();
    const curHost = window.location.hostname.replace(/^www\./i, '').toLowerCase();
    if (!host || host === curHost) return { source: 'Direct', host: '' };

    if (/google\./i.test(host)) return { source: 'Google Search', host };
    if (/bing\./i.test(host)) return { source: 'Bing Search', host };
    if (/yahoo\./i.test(host)) return { source: 'Yahoo Search', host };
    if (/duckduckgo\./i.test(host)) return { source: 'DuckDuckGo', host };
    if (/facebook\.|fb\.com|fb\.me|l\.facebook|m\.facebook/i.test(host)) {
      return { source: 'Facebook', host };
    }
    if (/youtube\.|youtu\.be/i.test(host)) return { source: 'YouTube', host };
    if (/instagram\./i.test(host)) return { source: 'Instagram', host };
    if (/tiktok\./i.test(host)) return { source: 'TikTok', host };
    if (/whatsapp\.|wa\.me/i.test(host)) return { source: 'WhatsApp', host };
    if (/twitter\.|x\.com|t\.co/i.test(host)) return { source: 'Twitter / X', host };
    if (/linkedin\.|lnkd\.in/i.test(host)) return { source: 'LinkedIn', host };
    if (/reddit\./i.test(host)) return { source: 'Reddit', host };
    if (/telegram\.|t\.me/i.test(host)) return { source: 'Telegram', host };
    return { source: host.slice(0, 60), host: host.slice(0, 120) };
  } catch {
    return { source: 'Direct', host: '' };
  }
}

function getDayKey(ts: number): string {
  const d = new Date(ts);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

async function resolveVisitorLocation(timezone: string): Promise<{ country: string; city: string }> {
  const fallbackCountry = TZ_COUNTRY_MAP[timezone] || (timezone.includes('/') ? timezone.split('/')[0] : 'Unknown');
  try {
    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), 3000);
    const res = await fetch('https://ipwho.is/', {
      signal: controller.signal,
      headers: { Accept: 'application/json' },
    });
    window.clearTimeout(timer);
    if (!res.ok) return { country: fallbackCountry, city: '' };
    const data = (await res.json()) as {
      success?: boolean;
      country?: string;
      city?: string;
    };
    if (data && data.success !== false && typeof data.country === 'string' && data.country.trim()) {
      return {
        country: data.country.trim().slice(0, 80),
        city: typeof data.city === 'string' ? data.city.trim().slice(0, 80) : '',
      };
    }
  } catch {
    // Blocked by ad-blocker or offline — fallback silently to timezone region
  }
  return { country: fallbackCountry, city: '' };
}

/**
 * Logs one lightweight anonymous visit document per browser session to Firestore `visits`.
 * Never blocks UI rendering and silently skips crawlers/errors.
 */
export async function logSiteVisit(): Promise<void> {
  try {
    if (typeof window === 'undefined' || typeof navigator === 'undefined') return;
    const now = Date.now();
    const todayKey = getDayKey(now);
    try {
      if (localStorage.getItem(VISIT_DAY_KEY) === todayKey) return;
    } catch {
      // ignore storage read error
    }

    const ua = navigator.userAgent || '';
    if (/bot|crawl|spider|slurp|lighthouse|headlesschrome/i.test(ua)) return;

    try {
      localStorage.setItem(VISIT_DAY_KEY, todayKey);
    } catch {
      // ignore storage write error
    }
    const timezone =
      (() => {
        try {
          return Intl.DateTimeFormat().resolvedOptions().timeZone || '';
        } catch {
          return '';
        }
      })() || '';

    const { source, host } = classifyReferrer(document.referrer || '');
    const { country, city } = await resolveVisitorLocation(timezone);

    const screenStr =
      window.screen && window.screen.width && window.screen.height
        ? `${window.screen.width}x${window.screen.height}`
        : '';

    const rawPath = `${window.location.pathname || '/'}${window.location.hash || ''}`;

    await addDoc(collection(db, 'visits'), {
      visitedAt: now,
      dayKey: getDayKey(now),
      referrerSource: source.slice(0, 60),
      referrerHost: host.slice(0, 120),
      deviceType: detectDeviceType(ua),
      os: detectOS(ua).slice(0, 40),
      browser: detectBrowser(ua).slice(0, 40),
      country: (country || 'Unknown').slice(0, 80),
      city: (city || '').slice(0, 80),
      timezone: timezone.slice(0, 80),
      language: (navigator.language || '').slice(0, 32),
      screen: screenStr.slice(0, 32),
      landingPath: rawPath.slice(0, 160),
    });
  } catch {
    // Analytics must never interrupt the user experience
  }
}
