export interface TafsirBook {
  id: string;
  name: string;
  author: string;
  source: 'spa5k' | 'qurancom';
  slug: string;
  quranComId?: number;
}

export const TAFSIR_BOOKS: TafsirBook[] = [
  {
    id: 'muyassar',
    name: 'التفسير الميسر',
    author: 'مجمع الملك فهد لطباعة المصحف الشريف',
    source: 'spa5k',
    slug: 'ar-tafsir-muyassar',
  },
  {
    id: 'saadi',
    name: 'تفسير السعدي',
    author: 'الشيخ عبد الرحمن بن ناصر السعدي',
    source: 'spa5k',
    slug: 'ar-tafseer-al-saddi',
  },
  {
    id: 'ibn-kathir',
    name: 'تفسير ابن كثير',
    author: 'الإمام إسماعيل بن عمر بن كثير',
    source: 'qurancom',
    slug: 'ar-tafsir-ibn-kathir',
    quranComId: 14,
  },
  {
    id: 'jalalayn',
    name: 'تفسير الجلالين',
    author: 'جلال الدين المحلي وجلال الدين السيوطي',
    source: 'spa5k',
    slug: 'ar-tafsir-al-jalalayn',
  },
  {
    id: 'wasit',
    name: 'التفسير الوسيط',
    author: 'الدكتور محمد سيد طنطاوي',
    source: 'spa5k',
    slug: 'ar-tafsir-al-wasit',
  },
  {
    id: 'tahrir',
    name: 'التحرير والتنوير',
    author: 'الإمام محمد الطاهر بن عاشور',
    source: 'spa5k',
    slug: 'ar-tafseer-tahrir-al-tanwir',
  },
  {
    id: 'qurtubi',
    name: 'تفسير القرطبي',
    author: 'الإمام شمس الدين القرطبي',
    source: 'spa5k',
    slug: 'ar-tafseer-al-qurtubi',
  },
  {
    id: 'tabari',
    name: 'تفسير الطبري',
    author: 'الإمام محمد بن جرير الطبري',
    source: 'spa5k',
    slug: 'ar-tafsir-al-tabari',
  },
  {
    id: 'baghawi',
    name: 'تفسير البغوي',
    author: 'الإمام الحسين بن مسعود البغوي',
    source: 'spa5k',
    slug: 'ar-tafsir-al-baghawi',
  },
];

interface Spa5kAyahEntry {
  ayah: number;
  surah: number;
  text: string;
}

const surahTafsirCache = new Map<string, Map<number, string>>();
const singleAyahCache = new Map<string, string>();

function stripHtmlTags(raw: string): string {
  return raw
    .replace(/<\/p>/gi, '\n\n')
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<[^>]+>/g, '')
    .replace(/&nbsp;/g, ' ')
    .replace(/&quot;/g, '"')
    .replace(/&amp;/g, '&')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

export async function fetchAyahTafsir(
  bookId: string,
  surahNumber: number,
  ayahNumber: number
): Promise<string> {
  const book = TAFSIR_BOOKS.find((b) => b.id === bookId) || TAFSIR_BOOKS[0];

  if (book.source === 'qurancom' && book.quranComId) {
    const key = `${book.id}:${surahNumber}:${ayahNumber}`;
    const cached = singleAyahCache.get(key);
    if (cached) return cached;

    const res = await fetch(
      `https://api.quran.com/api/v4/tafsirs/${book.quranComId}/by_ayah/${surahNumber}:${ayahNumber}`
    );
    if (!res.ok) {
      throw new Error('تعذر تحميل التفسير من المصدر.');
    }
    const json = await res.json();
    const cleaned = stripHtmlTags(String(json?.tafsir?.text || ''));
    const text = cleaned || 'لا يتوفر نص لهذا التفسير على هذه الآية.';
    singleAyahCache.set(key, text);
    return text;
  }

  const surahCacheKey = `${book.slug}:${surahNumber}`;
  let map = surahTafsirCache.get(surahCacheKey);
  if (!map) {
    const res = await fetch(
      `https://cdn.jsdelivr.net/gh/spa5k/tafsir_api@main/tafsir/${book.slug}/${surahNumber}.json`
    );
    if (!res.ok) {
      // Fallback to alquran.cloud for Muyassar / Jalalayn if CDN fails
      if (book.id === 'muyassar' || book.id === 'jalalayn') {
        const edition = book.id === 'muyassar' ? 'ar.muyassar' : 'ar.jalalayn';
        const fb = await fetch(
          `https://api.alquran.cloud/v1/surah/${surahNumber}/${edition}`
        );
        if (fb.ok) {
          const fbJson = await fb.json();
          const fbMap = new Map<number, string>();
          for (const a of fbJson?.data?.ayahs || []) {
            fbMap.set(Number(a.numberInSurah), stripHtmlTags(String(a.text || '')));
          }
          surahTafsirCache.set(surahCacheKey, fbMap);
          return (
            fbMap.get(ayahNumber) || 'لا يتوفر نص تفسير لهذه الآية في هذا الكتاب.'
          );
        }
      }
      throw new Error('تعذر تحميل ملف التفسير لهذه السورة.');
    }

    const entries = (await res.json()) as Spa5kAyahEntry[];
    map = new Map<number, string>();
    if (Array.isArray(entries)) {
      for (const item of entries) {
        const ayahNum = Number(item.ayah);
        const text = stripHtmlTags(String(item.text || ''));
        if (ayahNum > 0 && text) {
          const existing = map.get(ayahNum);
          map.set(ayahNum, existing ? `${existing}\n\n${text}` : text);
        }
      }
    }
    surahTafsirCache.set(surahCacheKey, map);
  }

  return map.get(ayahNumber) || 'تم دمج تفسير هذه الآية مع الآية السابقة في هذا الكتاب.';
}
