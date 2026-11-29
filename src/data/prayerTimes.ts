import { toArabicDigits } from './quranAudio';

export type PrayerKey = 'Fajr' | 'Sunrise' | 'Dhuhr' | 'Asr' | 'Maghrib' | 'Isha';
export type AdhanPrayerKey = 'Fajr' | 'Dhuhr' | 'Asr' | 'Maghrib' | 'Isha';

export interface CityPreset {
  id: string;
  label: string;
  city: string;
  country: string;
  method: number;
}

export const CITY_PRESETS: CityPreset[] = [
  { id: 'cairo', label: 'القاهرة، مصر', city: 'Cairo', country: 'Egypt', method: 5 },
  { id: 'alex', label: 'الإسكندرية، مصر', city: 'Alexandria', country: 'Egypt', method: 5 },
  { id: 'makkah', label: 'مكة المكرمة، السعودية', city: 'Makkah', country: 'Saudi Arabia', method: 4 },
  { id: 'madinah', label: 'المدينة المنورة، السعودية', city: 'Madinah', country: 'Saudi Arabia', method: 4 },
  { id: 'riyadh', label: 'الرياض، السعودية', city: 'Riyadh', country: 'Saudi Arabia', method: 4 },
  { id: 'dubai', label: 'دبي، الإمارات', city: 'Dubai', country: 'UAE', method: 8 },
  { id: 'kuwait', label: 'الكويت', city: 'Kuwait City', country: 'Kuwait', method: 9 },
  { id: 'doha', label: 'الدوحة، قطر', city: 'Doha', country: 'Qatar', method: 10 },
  { id: 'amman', label: 'عمّان، الأردن', city: 'Amman', country: 'Jordan', method: 23 },
  { id: 'quds', label: 'القدس، فلسطين', city: 'Jerusalem', country: 'Palestine', method: 3 },
  { id: 'baghdad', label: 'بغداد، العراق', city: 'Baghdad', country: 'Iraq', method: 3 },
  { id: 'rabat', label: 'الرباط، المغرب', city: 'Rabat', country: 'Morocco', method: 21 },
  { id: 'tunis', label: 'تونس', city: 'Tunis', country: 'Tunisia', method: 18 },
  { id: 'algiers', label: 'الجزائر', city: 'Algiers', country: 'Algeria', method: 19 },
  { id: 'istanbul', label: 'إسطنبول، تركيا', city: 'Istanbul', country: 'Turkey', method: 13 },
  { id: 'london', label: 'لندن، بريطانيا', city: 'London', country: 'UK', method: 3 },
];

export interface MuezzinOption {
  id: string;
  name: string;
  location: string;
  url: string;
}

export const MUEZZIN_OPTIONS: MuezzinOption[] = [
  {
    id: 'makkah',
    name: 'أذان الحرم المكي',
    location: 'المسجد الحرام',
    url: 'https://archive.org/download/AdhaN_M_up-by-muslem/019--1.mp3',
  },
  {
    id: 'madinah',
    name: 'أذان الحرم المدني',
    location: 'المسجد النبوي',
    url: 'https://archive.org/download/AdhaN_M_up-by-muslem/018-.mp3',
  },
  {
    id: 'alafasy',
    name: 'الشيخ مشاري راشد العفاسي',
    location: 'الكويت',
    url: 'https://archive.org/download/AdhaN_M_up-by-muslem/074-1_-.mp3',
  },
  {
    id: 'abdulbasit',
    name: 'الشيخ عبد الباسط عبد الصمد',
    location: 'القاهرة',
    url: 'https://archive.org/download/AdhaN_M_up-by-muslem/041--.mp3',
  },
  {
    id: 'refaat',
    name: 'الشيخ محمد رفعت',
    location: 'القاهرة',
    url: 'https://archive.org/download/AdhaN_M_up-by-muslem/042--.mp3',
  },
  {
    id: 'husary',
    name: 'الشيخ محمود خليل الحصري',
    location: 'القاهرة',
    url: 'https://archive.org/download/AdhaN_M_up-by-muslem/044--.mp3',
  },
  {
    id: 'minshawi',
    name: 'الشيخ محمد صديق المنشاوي',
    location: 'مصر',
    url: 'https://archive.org/download/AdhaN_M_up-by-muslem/048-.mp3',
  },
  {
    id: 'aqsa',
    name: 'أذان المسجد الأقصى (ناجي قزاز)',
    location: 'القدس الشريف',
    url: 'https://archive.org/download/AdhaN_M_up-by-muslem/045--.mp3',
  },
];

export const PRAYER_LABELS: Record<PrayerKey, string> = {
  Fajr: 'الفجر',
  Sunrise: 'الشروق',
  Dhuhr: 'الظهر',
  Asr: 'العصر',
  Maghrib: 'المغرب',
  Isha: 'العشاء',
};

export const ADHAN_PRAYER_KEYS: AdhanPrayerKey[] = [
  'Fajr',
  'Dhuhr',
  'Asr',
  'Maghrib',
  'Isha',
];

export interface PrayerTimesData {
  locationLabel: string;
  timezone: string;
  methodName: string;
  hijriDateText: string;
  gregorianDate: string;
  timings: Record<PrayerKey, string>;
}

const prayerCache = new Map<string, PrayerTimesData>();

function cleanTimeString(raw: string): string {
  const match = String(raw || '').match(/(\d{1,2}):(\d{2})/);
  if (!match) return '00:00';
  return `${match[1].padStart(2, '0')}:${match[2]}`;
}

function parseAlAdhanResponse(
  json: Record<string, unknown>,
  locationLabel: string
): PrayerTimesData {
  const data = json?.data as Record<string, unknown> | undefined;
  const rawTimings = data?.timings as Record<string, string> | undefined;
  const dateObj = data?.date as Record<string, unknown> | undefined;
  const hijri = dateObj?.hijri as Record<string, unknown> | undefined;
  const meta = data?.meta as Record<string, unknown> | undefined;

  if (!rawTimings || !rawTimings.Fajr) {
    throw new Error('تعذر قراءة مواقيت الصلاة من الاستجابة.');
  }

  const weekdayAr =
    ((hijri?.weekday as Record<string, string> | undefined)?.ar || '').trim();
  const hijriDay = toArabicDigits(Number(hijri?.day || 1));
  const hijriMonthAr =
    ((hijri?.month as Record<string, string> | undefined)?.ar || '').trim();
  const hijriYear = toArabicDigits(Number(hijri?.year || 1448));

  const hijriDateText = `${weekdayAr ? `${weekdayAr} ` : ''}${hijriDay} ${hijriMonthAr} ${hijriYear} هـ`;

  return {
    locationLabel,
    timezone: String(meta?.timezone || 'Africa/Cairo'),
    methodName: String(
      (meta?.method as Record<string, string> | undefined)?.name || 'الهيئة المعتمدة'
    ),
    hijriDateText: hijriDateText.trim(),
    gregorianDate: String(dateObj?.readable || ''),
    timings: {
      Fajr: cleanTimeString(rawTimings.Fajr),
      Sunrise: cleanTimeString(rawTimings.Sunrise),
      Dhuhr: cleanTimeString(rawTimings.Dhuhr),
      Asr: cleanTimeString(rawTimings.Asr),
      Maghrib: cleanTimeString(rawTimings.Maghrib),
      Isha: cleanTimeString(rawTimings.Isha),
    },
  };
}

export async function fetchPrayerTimesByCity(
  city: string,
  country: string,
  method = 5,
  displayLabel?: string
): Promise<PrayerTimesData> {
  const todayKey = new Date().toISOString().slice(0, 10);
  const cacheKey = `city:${city}:${country}:${method}:${todayKey}`;
  const cached = prayerCache.get(cacheKey);
  if (cached) return cached;

  const params = new URLSearchParams({
    city: city.trim(),
    country: country.trim(),
    method: String(method),
  });
  const res = await fetch(`https://api.aladhan.com/v1/timingsByCity?${params.toString()}`);
  if (!res.ok) {
    throw new Error('تعذر جلب مواقيت الصلاة لهذه المدينة، تأكد من الاسم.');
  }
  const json = (await res.json()) as Record<string, unknown>;
  const parsed = parseAlAdhanResponse(
    json,
    displayLabel || `${city}${country ? `، ${country}` : ''}`
  );
  prayerCache.set(cacheKey, parsed);
  return parsed;
}

export async function fetchPrayerTimesByCoords(
  latitude: number,
  longitude: number,
  method = 5
): Promise<PrayerTimesData> {
  const ts = Math.floor(Date.now() / 1000);
  const params = new URLSearchParams({
    latitude: String(latitude),
    longitude: String(longitude),
    method: String(method),
  });
  const res = await fetch(`https://api.aladhan.com/v1/timings/${ts}?${params.toString()}`);
  if (!res.ok) {
    throw new Error('تعذر جلب مواقيت الصلاة لموقعك الحالي.');
  }
  const json = (await res.json()) as Record<string, unknown>;
  return parseAlAdhanResponse(json, 'موقعك الحالي (GPS)');
}

export function formatTime12Arabic(hhmm: string): string {
  const [hStr, mStr] = cleanTimeString(hhmm).split(':');
  const h = Number(hStr);
  const m = Number(mStr);
  const suffix = h >= 12 ? 'م' : 'ص';
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${toArabicDigits(h12).padStart(2, '٠')}:${toArabicDigits(m).padStart(2, '٠')} ${suffix}`;
}

function getZoneClockParts(timezone: string, now: Date) {
  try {
    const formatter = new Intl.DateTimeFormat('en-GB', {
      timeZone: timezone,
      hour12: false,
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    });
    const parts = formatter.formatToParts(now);
    const get = (type: string) =>
      Number(parts.find((p) => p.type === type)?.value ?? 0);
    const hour = get('hour') % 24;
    const minute = get('minute');
    const second = get('second');
    return { hour, minute, second };
  } catch {
    return {
      hour: now.getHours(),
      minute: now.getMinutes(),
      second: now.getSeconds(),
    };
  }
}

export interface NextPrayerInfo {
  nextKey: AdhanPrayerKey;
  nextLabel: string;
  nextTimeFormatted: string;
  secondsRemaining: number;
  countdownArabic: string;
  zoneClockArabic: string;
  currentHHMM: string;
  currentSecond: number;
}

export function getNextPrayerInfo(
  data: PrayerTimesData,
  now: Date = new Date()
): NextPrayerInfo {
  const { hour, minute, second } = getZoneClockParts(data.timezone, now);
  const nowSec = hour * 3600 + minute * 60 + second;

  let chosenKey: AdhanPrayerKey = 'Fajr';
  let diffSec = 0;
  let foundToday = false;

  for (const key of ADHAN_PRAYER_KEYS) {
    const [ph, pm] = data.timings[key].split(':').map(Number);
    const targetSec = ph * 3600 + pm * 60;
    if (targetSec > nowSec) {
      chosenKey = key;
      diffSec = targetSec - nowSec;
      foundToday = true;
      break;
    }
  }

  if (!foundToday) {
    const [fh, fm] = data.timings.Fajr.split(':').map(Number);
    diffSec = 86400 - nowSec + (fh * 3600 + fm * 60);
    chosenKey = 'Fajr';
  }

  const rh = Math.floor(diffSec / 3600);
  const rm = Math.floor((diffSec % 3600) / 60);
  const rs = diffSec % 60;

  const countdownArabic = `${toArabicDigits(rh).padStart(2, '٠')}:${toArabicDigits(rm).padStart(2, '٠')}:${toArabicDigits(rs).padStart(2, '٠')}`;
  const currentHHMM = `${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}`;

  return {
    nextKey: chosenKey,
    nextLabel: PRAYER_LABELS[chosenKey],
    nextTimeFormatted: formatTime12Arabic(data.timings[chosenKey]),
    secondsRemaining: diffSec,
    countdownArabic,
    zoneClockArabic: formatTime12Arabic(currentHHMM),
    currentHHMM,
    currentSecond: second,
  };
}
