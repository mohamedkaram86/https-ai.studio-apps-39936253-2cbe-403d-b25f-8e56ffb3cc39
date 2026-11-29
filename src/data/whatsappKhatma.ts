export interface JuzPageInfo {
  juz: number;
  name: string;
  startPage: number;
}

export const JUZ_START_PAGES: JuzPageInfo[] = [
  { juz: 1, name: 'الجزء الأول', startPage: 1 },
  { juz: 2, name: 'الجزء الثاني', startPage: 21 },
  { juz: 3, name: 'الجزء الثالث', startPage: 39 },
  { juz: 4, name: 'الجزء الرابع', startPage: 58 },
  { juz: 5, name: 'الجزء الخامس', startPage: 77 },
  { juz: 6, name: 'الجزء السادس', startPage: 96 },
  { juz: 7, name: 'الجزء السابع', startPage: 114 },
  { juz: 8, name: 'الجزء الثامن', startPage: 133 },
  { juz: 9, name: 'الجزء التاسع', startPage: 152 },
  { juz: 10, name: 'الجزء العاشر', startPage: 171 },
  { juz: 11, name: 'الجزء الحادي عشر', startPage: 189 },
  { juz: 12, name: 'الجزء الثاني عشر', startPage: 208 },
  { juz: 13, name: 'الجزء الثالث عشر', startPage: 227 },
  { juz: 14, name: 'الجزء الرابع عشر', startPage: 245 },
  { juz: 15, name: 'الجزء الخامس عشر', startPage: 255 },
  { juz: 16, name: 'الجزء السادس عشر', startPage: 272 },
  { juz: 17, name: 'الجزء السابع عشر', startPage: 294 },
  { juz: 18, name: 'الجزء الثامن عشر', startPage: 311 },
  { juz: 19, name: 'الجزء التاسع عشر', startPage: 330 },
  { juz: 20, name: 'الجزء العشرون', startPage: 350 },
  { juz: 21, name: 'الجزء الحادي والعشرون', startPage: 368 },
  { juz: 22, name: 'الجزء الثاني والعشرون', startPage: 386 },
  { juz: 23, name: 'الجزء الثالث والعشرون', startPage: 405 },
  { juz: 24, name: 'الجزء الرابع والعشرون', startPage: 425 },
  { juz: 25, name: 'الجزء الخامس والعشرون', startPage: 443 },
  { juz: 26, name: 'الجزء السادس والعشرون', startPage: 464 },
  { juz: 27, name: 'الجزء السابع والعشرون', startPage: 483 },
  { juz: 28, name: 'الجزء الثامن والعشرون', startPage: 504 },
  { juz: 29, name: 'الجزء التاسع والعشرون', startPage: 524 },
  { juz: 30, name: 'الجزء الثلاثون', startPage: 545 },
];

export function getStartPageForJuz(juz: number): number {
  const found = JUZ_START_PAGES.find((j) => j.juz === juz);
  return found ? found.startPage : 1;
}

export interface ParsedJuzAssignment {
  juz: number;
  assignee: string;
  completed: boolean;
}

export const WHATSAPP_WEEKLY_GROUP_ASSIGNMENTS: ParsedJuzAssignment[] = [
  { juz: 1, assignee: 'أ/ هدير عربي', completed: false },
  { juz: 2, assignee: 'أ/ يوسف أبو بكر', completed: false },
  { juz: 3, assignee: 'أ/ محمد كرم', completed: true },
  { juz: 4, assignee: 'أ/ عمرو إبراهيم', completed: true },
  { juz: 5, assignee: 'أ/ محمد الفولي', completed: true },
  { juz: 6, assignee: 'أ/ سامح', completed: true },
  { juz: 7, assignee: 'أ/ معتز محمد', completed: true },
  { juz: 8, assignee: 'أ/ رفعت محمد', completed: true },
  { juz: 9, assignee: 'أ/ محمد رفيق', completed: true },
  { juz: 10, assignee: 'أ/ أحمد إيهاب', completed: false },
  { juz: 11, assignee: 'أ/ شيماء عبد المنعم', completed: true },
  { juz: 12, assignee: 'أ/ مي عفيفي', completed: true },
  { juz: 13, assignee: 'أ/ شريف وحيد + أ/ زينب عبد الكريم', completed: true },
  { juz: 14, assignee: 'أ/ حازم محمد', completed: true },
  { juz: 15, assignee: 'أ/ أم معتز', completed: true },
  { juz: 16, assignee: 'أ/ يوسف إبراهيم', completed: true },
  { juz: 17, assignee: 'أ/ أبو الحسن عمر', completed: true },
  { juz: 18, assignee: 'أ/ أم يوسف', completed: true },
  { juz: 19, assignee: 'أ/ إسلام أبو بكرم', completed: true },
  { juz: 20, assignee: 'أ/ محمود حامد', completed: true },
  { juz: 21, assignee: 'أ/ أم نور', completed: true },
  { juz: 22, assignee: 'أ/ مصطفى علي خاطر', completed: true },
  { juz: 23, assignee: 'أ/ أم عمر', completed: true },
  { juz: 24, assignee: 'أ/ يوسف أيمن', completed: true },
  { juz: 25, assignee: 'أ/ عريب', completed: true },
  { juz: 26, assignee: 'أ/ أم أحمد', completed: true },
  { juz: 27, assignee: 'أ/ إسراء سالم', completed: true },
  { juz: 28, assignee: 'أ/ محمد خالد', completed: true },
  { juz: 29, assignee: 'أ/ أم عبد الرحمن', completed: true },
  { juz: 30, assignee: 'أ/ مصطفى علي', completed: true },
];

export const SAMPLE_WHATSAPP_KHATMA_TEXT = `بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ
﴿ إِنَّ هَٰذَا الْقُرْآنَ يَهْدِي لِلَّتِي هِيَ أَقْوَمُ وَيُبَشِّرُ الْمُؤْمِنِينَ الَّذِينَ يَعْمَلُونَ الصَّالِحَاتِ أَنَّ لَهُمْ أَجْرًا كَبِيرًا ﴾
صدق الله العظيم
الختمة الأسبوعية..
الجزء - الاسم
1- أ/ هدير عربي
2- أ/ يوسف أبو بكر
3- أ/ محمد كرم ✅
4- أ/ عمرو إبراهيم ✅
5- أ/ محمد الفولي ✅
6- أ/ سامح ✅
7- أ/ معتز محمد ✅
8- أ/ رفعت محمد ✅
9- أ/ محمد رفيق ✅
10- أ/ أحمد إيهاب
11- أ/ شيماء عبد المنعم ✅
12- أ/ مي عفيفي ✅
13- أ/ شريف وحيد + أ/ زينب عبد الكريم ✅
14- أ/ حازم محمد ✅
15- أ/ أم معتز ✅
16- أ/ يوسف إبراهيم ✅
17- أ/ أبو الحسن عمر ✅
18- أ/ أم يوسف ✅
19- أ/ إسلام أبو بكرم ✅
20- أ/ محمود حامد ✅
21- أ/ أم نور ✅
22- أ/ مصطفى علي خاطر ✅
23- أ/ أم عمر ✅
24- أ/ يوسف أيمن ✅
25- أ/ عريب ✅
26- أ/ أم أحمد ✅
27- أ/ إسراء سالم ✅
28- أ/ محمد خالد ✅
29- أ/ أم عبد الرحمن ✅
30- أ/ مصطفى علي ✅`;

function normalizeDigits(text: string): string {
  const arabicIndic = '٠١٢٣٤٥٦٧٨٩';
  return text.replace(/[٠-٩]/g, (d) => String(arabicIndic.indexOf(d)));
}

export function parseWhatsAppKhatmaText(rawText: string): {
  title: string;
  frequency: 'daily' | 'weekly' | 'monthly' | 'custom';
  assignments: ParsedJuzAssignment[];
  matchedCount: number;
} {
  const lines = rawText
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  let detectedTitle = 'ختمة مستوردة من واتساب';
  let frequency: 'daily' | 'weekly' | 'monthly' | 'custom' = 'weekly';

  for (const line of lines.slice(0, 8)) {
    if (line.includes('يومي')) {
      frequency = 'daily';
    } else if (line.includes('أسبوعي') || line.includes('اسبوعي')) {
      frequency = 'weekly';
    } else if (line.includes('شهري')) {
      frequency = 'monthly';
    }

    if (
      (line.includes('ختمة') || line.includes('خاتمة')) &&
      !line.startsWith('﴿') &&
      line.length < 60
    ) {
      detectedTitle = line.replace(/\.+$/, '').trim();
    }
  }

  const map = new Map<number, ParsedJuzAssignment>();
  let lastJuz: number | null = null;

  for (const rawLine of lines) {
    const normalized = normalizeDigits(rawLine);
    const match = normalized.match(/^(\d{1,2})\s*[-–—.):]\s*(.+)$/);

    if (match) {
      const juz = Number(match[1]);
      if (juz >= 1 && juz <= 30) {
        const body = match[2].trim();
        const completed = /[✅✔☑👍]|(\bتم\b)/.test(body);
        const cleanName = body
          .replace(/[✅✔☑👍💙❤️]/g, '')
          .replace(/\s+/g, ' ')
          .trim();
        map.set(juz, {
          juz,
          assignee: cleanName || 'غير مسند',
          completed,
        });
        lastJuz = juz;
        continue;
      }
    }

    // Handle continuation co-assignee line like "أ/ زينب عبد الكريم" right under "13- أ/ شريف وحيد ✅"
    if (
      lastJuz !== null &&
      (rawLine.startsWith('أ/') || rawLine.startsWith('أ /') || rawLine.startsWith('+'))
    ) {
      const prev = map.get(lastJuz);
      if (prev) {
        const completed = prev.completed || /[✅✔☑👍]/.test(rawLine);
        const extra = rawLine
          .replace(/[✅✔☑👍💙❤️+]/g, '')
          .replace(/\s+/g, ' ')
          .trim();
        if (extra) {
          map.set(lastJuz, {
            ...prev,
            assignee: `${prev.assignee} + ${extra}`,
            completed,
          });
        }
      }
    } else {
      lastJuz = null;
    }
  }

  const assignments: ParsedJuzAssignment[] = [];
  for (let juz = 1; juz <= 30; juz++) {
    assignments.push(
      map.get(juz) || {
        juz,
        assignee: 'بانتظار الإسناد',
        completed: false,
      }
    );
  }

  return {
    title: detectedTitle,
    frequency,
    assignments,
    matchedCount: map.size,
  };
}

export function formatWhatsAppKhatmaMessage(
  groupName: string,
  frequencyLabel: string,
  assignments: ParsedJuzAssignment[]
): string {
  const doneCount = assignments.filter((a) => a.completed).length;
  const header = [
    'بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ',
    '﴿ إِنَّ هَٰذَا الْقُرْآنَ يَهْدِي لِلَّتِي هِيَ أَقْوَمُ وَيُبَشِّرُ الْمُؤْمِنِينَ الَّذِينَ يَعْمَلُونَ الصَّالِحَاتِ أَنَّ لَهُمْ أَجْرًا كَبِيرًا ﴾',
    `${groupName} (${frequencyLabel}) — ${doneCount} / 30 جزءاً`,
    'الجزء - الاسم',
  ];

  const rows = assignments.map(
    (a) => `${a.juz}- ${a.assignee}${a.completed ? ' ✅' : ''}`
  );

  return [...header, ...rows].join('\n');
}
