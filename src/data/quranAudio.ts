export interface QuranReciter {
  id: string;
  name: string;
  style: string;
  folder: string;
  mode?: 'ayah' | 'surah';
  surahBaseUrl?: string;
  missingSurahs?: number[];
}

export const QURAN_RECITERS: QuranReciter[] = [
  {
    id: 'alafasy',
    name: 'الشيخ مشاري راشد العفاسي',
    style: 'مرتل',
    folder: 'Alafasy_128kbps',
  },
  {
    id: 'fares_abbad',
    name: 'الشيخ فارس عباد',
    style: 'مرتل',
    folder: 'Fares_Abbad_64kbps',
  },
  {
    id: 'islam_sobhi',
    name: 'الشيخ إسلام صبحي',
    style: 'سورة كاملة · مرتل',
    folder: 'islam-sobhi',
    mode: 'surah',
    surahBaseUrl: 'https://cdn.mp3quran.net/audio/islam-sobhi/r1/',
    missingSurahs: [37, 39, 40, 45, 65],
  },
  {
    id: 'husary',
    name: 'الشيخ محمود خليل الحصري',
    style: 'مرتل · تعليمي',
    folder: 'Husary_128kbps',
  },
  {
    id: 'minshawi',
    name: 'الشيخ محمد صديق المنشاوي',
    style: 'مرتل',
    folder: 'Minshawy_Murattal_128kbps',
  },
  {
    id: 'abdulbasit',
    name: 'الشيخ عبد الباسط عبد الصمد',
    style: 'مرتل',
    folder: 'Abdul_Basit_Murattal_192kbps',
  },
  {
    id: 'maher',
    name: 'الشيخ ماهر المعيقلي',
    style: 'مرتل',
    folder: 'MaherAlMuaiqly128kbps',
  },
  {
    id: 'dosari',
    name: 'الشيخ ياسر الدوسري',
    style: 'مرتل',
    folder: 'Yasser_Ad-Dussary_128kbps',
  },
  {
    id: 'shuraim',
    name: 'الشيخ سعود الشريم',
    style: 'مرتل',
    folder: 'Saood_ash-Shuraym_128kbps',
  },
];

export interface UthmaniAyah {
  number: number;
  numberInSurah: number;
  text: string;
  juz: number;
  page: number;
}

export interface SurahUthmaniData {
  number: number;
  name: string;
  revelationType: string;
  numberOfAyahs: number;
  ayahs: UthmaniAyah[];
}

const surahCache = new Map<number, SurahUthmaniData>();

export function getAyahAudioUrl(
  reciterFolder: string,
  surahNumber: number,
  ayahInSurah: number
): string {
  const s = String(surahNumber).padStart(3, '0');
  const a = String(ayahInSurah).padStart(3, '0');
  return `https://everyayah.com/data/${reciterFolder}/${s}${a}.mp3`;
}

export function getQuranAudioUrl(
  reciter: QuranReciter,
  surahNumber: number,
  ayahInSurah: number
): string {
  if (reciter.mode === 'surah' && reciter.surahBaseUrl) {
    const s = String(surahNumber).padStart(3, '0');
    return `${reciter.surahBaseUrl}${s}.mp3`;
  }
  return getAyahAudioUrl(reciter.folder, surahNumber, ayahInSurah);
}

export function toArabicDigits(num: number): string {
  const digits = ['٠', '١', '٢', '٣', '٤', '٥', '٦', '٧', '٨', '٩'];
  return String(num)
    .split('')
    .map((ch) => {
      const idx = Number(ch);
      return Number.isNaN(idx) ? ch : digits[idx];
    })
    .join('');
}

export async function fetchSurahUthmani(surahNumber: number): Promise<SurahUthmaniData> {
  const cached = surahCache.get(surahNumber);
  if (cached) return cached;

  const res = await fetch(
    `https://api.alquran.cloud/v1/surah/${surahNumber}/quran-uthmani`
  );
  if (!res.ok) {
    throw new Error('تعذر جلب نص السورة حالياً.');
  }

  const json = await res.json();
  const data = json?.data;
  if (!data || !Array.isArray(data.ayahs)) {
    throw new Error('صيغة بيانات السورة غير صالحة.');
  }

  const normalizedAyahs: UthmaniAyah[] = data.ayahs.map((a: UthmaniAyah) => {
    let text = String(a.text || '').replace(/^\uFEFF/, '').trim();
    if (surahNumber !== 1 && surahNumber !== 9 && a.numberInSurah === 1) {
      text = text.replace(/^بِسْمِ\s+ٱللَّهِ\s+ٱلرَّحْمَٰنِ\s+ٱلرَّحِيمِ\s*/, '').trim();
    }
    return {
      number: Number(a.number),
      numberInSurah: Number(a.numberInSurah),
      text,
      juz: Number(a.juz),
      page: Number(a.page),
    };
  });

  const parsed: SurahUthmaniData = {
    number: Number(data.number),
    name: String(data.name || ''),
    revelationType: data.revelationType === 'Meccan' ? 'مكية' : 'مدنية',
    numberOfAyahs: Number(data.numberOfAyahs || normalizedAyahs.length),
    ayahs: normalizedAyahs,
  };

  surahCache.set(surahNumber, parsed);
  return parsed;
}
