import { gregorianToHijri, hijriToGregorian } from '@tabby_ai/hijri-converter';

export interface SimpleDateParts {
  year: number;
  month: number;
  day: number;
}

export interface DualDateSummary {
  weekdayAr: string;
  hijri: SimpleDateParts;
  gregorian: SimpleDateParts;
  hijriMonthName: string;
  gregorianMonthName: string;
  hijriFormatted: string;
  gregorianFormatted: string;
}

export const HIJRI_MONTHS_AR = [
  'محرم',
  'صفر',
  'ربيع الأول',
  'ربيع الآخر',
  'جمادى الأولى',
  'جمادى الآخرة',
  'رجب',
  'شعبان',
  'رمضان',
  'شوال',
  'ذو القعدة',
  'ذو الحجة',
] as const;

export const GREGORIAN_MONTHS_AR = [
  'يناير',
  'فبراير',
  'مارس',
  'أبريل',
  'مايو',
  'يونيو',
  'يوليو',
  'أغسطس',
  'سبتمبر',
  'أكتوبر',
  'نوفمبر',
  'ديسمبر',
] as const;

const WEEKDAYS_AR = [
  'الأحد',
  'الاثنين',
  'الثلاثاء',
  'الأربعاء',
  'الخميس',
  'الجمعة',
  'السبت',
] as const;

export const SUPPORTED_HIJRI_MIN_YEAR = 1343;
export const SUPPORTED_HIJRI_MAX_YEAR = 1500;
export const SUPPORTED_GREGORIAN_MIN_YEAR = 1924;
export const SUPPORTED_GREGORIAN_MAX_YEAR = 2077;

function getWeekdayArabic(year: number, month: number, day: number): string {
  const utcDate = new Date(Date.UTC(year, month - 1, day));
  return WEEKDAYS_AR[utcDate.getUTCDay()] ?? '';
}

export function getDaysInGregorianMonth(year: number, month: number): number {
  if (!Number.isInteger(year) || !Number.isInteger(month) || month < 1 || month > 12) {
    return 31;
  }
  return new Date(Date.UTC(year, month, 0)).getUTCDate();
}

export function getDaysInHijriMonth(year: number, month: number): number {
  if (
    !Number.isInteger(year) ||
    !Number.isInteger(month) ||
    year < SUPPORTED_HIJRI_MIN_YEAR ||
    year > SUPPORTED_HIJRI_MAX_YEAR ||
    month < 1 ||
    month > 12
  ) {
    return 30;
  }
  try {
    hijriToGregorian({ year, month, day: 30 });
    return 30;
  } catch {
    return 29;
  }
}

export function formatHijriDateArabic(parts: SimpleDateParts): string {
  const monthName = HIJRI_MONTHS_AR[parts.month - 1] ?? '';
  return `${parts.day} ${monthName} ${parts.year} هـ`;
}

export function formatGregorianDateArabic(parts: SimpleDateParts): string {
  const monthName = GREGORIAN_MONTHS_AR[parts.month - 1] ?? '';
  return `${parts.day} ${monthName} ${parts.year} م`;
}

export function getTodayGregorianParts(timezone?: string, now: Date = new Date()): SimpleDateParts {
  if (timezone) {
    try {
      const formatter = new Intl.DateTimeFormat('en-CA', {
        timeZone: timezone,
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
      });
      const parts = formatter.formatToParts(now);
      const year = Number(parts.find((p) => p.type === 'year')?.value);
      const month = Number(parts.find((p) => p.type === 'month')?.value);
      const day = Number(parts.find((p) => p.type === 'day')?.value);
      if (year && month && day) {
        return { year, month, day };
      }
    } catch {
      // fall back to local Date
    }
  }
  return {
    year: now.getFullYear(),
    month: now.getMonth() + 1,
    day: now.getDate(),
  };
}

export function convertGregorianToHijri(
  year: number,
  month: number,
  day: number
): { ok: true; data: DualDateSummary } | { ok: false; error: string } {
  if (
    !Number.isInteger(year) ||
    !Number.isInteger(month) ||
    !Number.isInteger(day) ||
    month < 1 ||
    month > 12
  ) {
    return { ok: false, error: 'يرجى إدخال تاريخ ميلادي صحيح.' };
  }

  const maxDay = getDaysInGregorianMonth(year, month);
  if (day < 1 || day > maxDay) {
    return {
      ok: false,
      error: `عدد أيام شهر ${GREGORIAN_MONTHS_AR[month - 1]} في سنة ${year} هو ${maxDay} يوماً فقط.`,
    };
  }

  try {
    const hijri = gregorianToHijri({ year, month, day });
    const gregorian = { year, month, day };
    const weekdayAr = getWeekdayArabic(year, month, day);
    return {
      ok: true,
      data: {
        weekdayAr,
        hijri,
        gregorian,
        hijriMonthName: HIJRI_MONTHS_AR[hijri.month - 1] ?? '',
        gregorianMonthName: GREGORIAN_MONTHS_AR[month - 1] ?? '',
        hijriFormatted: formatHijriDateArabic(hijri),
        gregorianFormatted: formatGregorianDateArabic(gregorian),
      },
    };
  } catch {
    return {
      ok: false,
      error: 'النطاق المدعوم للتحويل الدقيق وفق تقويم أم القرى من أغسطس 1924 م إلى نوفمبر 2077 م.',
    };
  }
}

export function convertHijriToGregorian(
  year: number,
  month: number,
  day: number
): { ok: true; data: DualDateSummary } | { ok: false; error: string } {
  if (
    !Number.isInteger(year) ||
    !Number.isInteger(month) ||
    !Number.isInteger(day) ||
    month < 1 ||
    month > 12
  ) {
    return { ok: false, error: 'يرجى إدخال تاريخ هجري صحيح.' };
  }

  if (year < SUPPORTED_HIJRI_MIN_YEAR || year > SUPPORTED_HIJRI_MAX_YEAR) {
    return {
      ok: false,
      error: `السنوات الهجرية المدعومة في تقويم أم القرى من ${SUPPORTED_HIJRI_MIN_YEAR} هـ إلى ${SUPPORTED_HIJRI_MAX_YEAR} هـ.`,
    };
  }

  const maxDay = getDaysInHijriMonth(year, month);
  if (day < 1 || day > maxDay) {
    return {
      ok: false,
      error: `شهر ${HIJRI_MONTHS_AR[month - 1]} لعام ${year} هـ يتكون من ${maxDay} يوماً فقط.`,
    };
  }

  try {
    const gregorian = hijriToGregorian({ year, month, day });
    const hijri = { year, month, day };
    const weekdayAr = getWeekdayArabic(gregorian.year, gregorian.month, gregorian.day);
    return {
      ok: true,
      data: {
        weekdayAr,
        hijri,
        gregorian,
        hijriMonthName: HIJRI_MONTHS_AR[month - 1] ?? '',
        gregorianMonthName: GREGORIAN_MONTHS_AR[gregorian.month - 1] ?? '',
        hijriFormatted: formatHijriDateArabic(hijri),
        gregorianFormatted: formatGregorianDateArabic(gregorian),
      },
    };
  } catch {
    return {
      ok: false,
      error: 'تعذر تحويل التاريخ الهجري المدخل، تأكد من صحة اليوم والشهر والسنة.',
    };
  }
}

export function getTodayDualDate(timezone?: string, now: Date = new Date()): DualDateSummary {
  const todayG = getTodayGregorianParts(timezone, now);
  const converted = convertGregorianToHijri(todayG.year, todayG.month, todayG.day);
  if (converted.ok) {
    return converted.data;
  }
  return {
    weekdayAr: getWeekdayArabic(todayG.year, todayG.month, todayG.day),
    hijri: { year: 1448, month: 6, day: 19 },
    gregorian: todayG,
    hijriMonthName: HIJRI_MONTHS_AR[5],
    gregorianMonthName: GREGORIAN_MONTHS_AR[todayG.month - 1] ?? '',
    hijriFormatted: '19 جمادى الآخرة 1448 هـ',
    gregorianFormatted: formatGregorianDateArabic(todayG),
  };
}
