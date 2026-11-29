export const MUSHAF_PDF_URL = '/assets/aistudio/quran-karim_073981fc.pdf';
export const TOTAL_MUSHAF_PAGES = 569;

export interface SurahEntry {
  number: number;
  name: string;
  startPage: number;
}

export const SURAH_INDEX: SurahEntry[] = [
  { number: 1, name: 'الفاتحة', startPage: 1 },
  { number: 2, name: 'البقرة', startPage: 2 },
  { number: 3, name: 'آل عمران', startPage: 45 },
  { number: 4, name: 'النساء', startPage: 69 },
  { number: 5, name: 'المائدة', startPage: 95 },
  { number: 6, name: 'الأنعام', startPage: 115 },
  { number: 7, name: 'الأعراف', startPage: 136 },
  { number: 8, name: 'الأنفال', startPage: 160 },
  { number: 9, name: 'التوبة', startPage: 169 },
  { number: 10, name: 'يونس', startPage: 187 },
  { number: 11, name: 'هود', startPage: 199 },
  { number: 12, name: 'يوسف', startPage: 212 },
  { number: 13, name: 'الرعد', startPage: 225 },
  { number: 14, name: 'إبراهيم', startPage: 231 },
  { number: 15, name: 'الحجر', startPage: 237 },
  { number: 16, name: 'النحل', startPage: 242 },
  { number: 17, name: 'الإسراء', startPage: 255 },
  { number: 18, name: 'الكهف', startPage: 266 },
  { number: 19, name: 'مريم', startPage: 277 },
  { number: 20, name: 'طه', startPage: 284 },
  { number: 21, name: 'الأنبياء', startPage: 294 },
  { number: 22, name: 'الحج', startPage: 302 },
  { number: 23, name: 'المؤمنون', startPage: 311 },
  { number: 24, name: 'النور', startPage: 319 },
  { number: 25, name: 'الفرقان', startPage: 329 },
  { number: 26, name: 'الشعراء', startPage: 335 },
  { number: 27, name: 'النمل', startPage: 345 },
  { number: 28, name: 'القصص', startPage: 354 },
  { number: 29, name: 'العنكبوت', startPage: 364 },
  { number: 30, name: 'الروم', startPage: 371 },
  { number: 31, name: 'لقمان', startPage: 377 },
  { number: 32, name: 'السجدة', startPage: 381 },
  { number: 33, name: 'الأحزاب', startPage: 383 },
  { number: 34, name: 'سبأ', startPage: 393 },
  { number: 35, name: 'فاطر', startPage: 399 },
  { number: 36, name: 'يس', startPage: 404 },
  { number: 37, name: 'الصافات', startPage: 410 },
  { number: 38, name: 'ص', startPage: 417 },
  { number: 39, name: 'الزمر', startPage: 422 },
  { number: 40, name: 'غافر', startPage: 431 },
  { number: 41, name: 'فصلت', startPage: 439 },
  { number: 42, name: 'الشورى', startPage: 445 },
  { number: 43, name: 'الزخرف', startPage: 451 },
  { number: 44, name: 'الدخان', startPage: 457 },
  { number: 45, name: 'الجاثية', startPage: 460 },
  { number: 46, name: 'الأحقاف', startPage: 464 },
  { number: 47, name: 'محمد', startPage: 468 },
  { number: 48, name: 'الفتح', startPage: 472 },
  { number: 49, name: 'الحجرات', startPage: 477 },
  { number: 50, name: 'ق', startPage: 479 },
  { number: 51, name: 'الذاريات', startPage: 482 },
  { number: 52, name: 'الطور', startPage: 485 },
  { number: 53, name: 'النجم', startPage: 487 },
  { number: 54, name: 'القمر', startPage: 490 },
  { number: 55, name: 'الرحمن', startPage: 493 },
  { number: 56, name: 'الواقعة', startPage: 496 },
  { number: 57, name: 'الحديد', startPage: 499 },
  { number: 58, name: 'المجادلة', startPage: 504 },
  { number: 59, name: 'الحشر', startPage: 507 },
  { number: 60, name: 'الممتحنة', startPage: 510 },
  { number: 61, name: 'الصف', startPage: 513 },
  { number: 62, name: 'الجمعة', startPage: 515 },
  { number: 63, name: 'المنافقون', startPage: 516 },
  { number: 64, name: 'التغابن', startPage: 518 },
  { number: 65, name: 'الطلاق', startPage: 520 },
  { number: 66, name: 'التحريم', startPage: 522 },
  { number: 67, name: 'الملك', startPage: 524 },
  { number: 68, name: 'القلم', startPage: 526 },
  { number: 69, name: 'الحاقة', startPage: 529 },
  { number: 70, name: 'المعارج', startPage: 531 },
  { number: 71, name: 'نوح', startPage: 533 },
  { number: 72, name: 'الجن', startPage: 535 },
  { number: 73, name: 'المزمل', startPage: 537 },
  { number: 74, name: 'المدثر', startPage: 538 },
  { number: 75, name: 'القيامة', startPage: 540 },
  { number: 76, name: 'الإنسان', startPage: 542 },
  { number: 77, name: 'المرسلات', startPage: 544 },
  { number: 78, name: 'النبأ', startPage: 545 },
  { number: 79, name: 'النازعات', startPage: 547 },
  { number: 80, name: 'عبس', startPage: 548 },
  { number: 81, name: 'التكوير', startPage: 550 },
  { number: 82, name: 'الانفطار', startPage: 551 },
  { number: 83, name: 'المطففين', startPage: 552 },
  { number: 84, name: 'الانشقاق', startPage: 553 },
  { number: 85, name: 'البروج', startPage: 554 },
  { number: 86, name: 'الطارق', startPage: 555 },
  { number: 87, name: 'الأعلى', startPage: 556 },
  { number: 88, name: 'الغاشية', startPage: 557 },
  { number: 89, name: 'الفجر', startPage: 557 },
  { number: 90, name: 'البلد', startPage: 559 },
  { number: 91, name: 'الشمس', startPage: 559 },
  { number: 92, name: 'الليل', startPage: 560 },
  { number: 93, name: 'الضحى', startPage: 561 },
  { number: 94, name: 'الشرح', startPage: 561 },
  { number: 95, name: 'التين', startPage: 562 },
  { number: 96, name: 'العلق', startPage: 562 },
  { number: 97, name: 'القدر', startPage: 563 },
  { number: 98, name: 'البينة', startPage: 563 },
  { number: 99, name: 'الزلزلة', startPage: 564 },
  { number: 100, name: 'العاديات', startPage: 564 },
  { number: 101, name: 'القارعة', startPage: 565 },
  { number: 102, name: 'التكاثر', startPage: 565 },
  { number: 103, name: 'العصر', startPage: 566 },
  { number: 104, name: 'الهمزة', startPage: 566 },
  { number: 105, name: 'الفيل', startPage: 566 },
  { number: 106, name: 'قريش', startPage: 567 },
  { number: 107, name: 'الماعون', startPage: 567 },
  { number: 108, name: 'الكوثر', startPage: 567 },
  { number: 109, name: 'الكافرون', startPage: 568 },
  { number: 110, name: 'النصر', startPage: 568 },
  { number: 111, name: 'المسد', startPage: 568 },
  { number: 112, name: 'الإخلاص', startPage: 569 },
  { number: 113, name: 'الفلق', startPage: 569 },
  { number: 114, name: 'الناس', startPage: 569 },
];

export function getSurahForPage(page: number): SurahEntry {
  const clamped = Math.max(1, Math.min(TOTAL_MUSHAF_PAGES, page));
  let current = SURAH_INDEX[0];
  for (const surah of SURAH_INDEX) {
    if (surah.startPage <= clamped) {
      current = surah;
    } else {
      break;
    }
  }
  return current;
}

export function getSurahsStartingOnPage(page: number): SurahEntry[] {
  return SURAH_INDEX.filter((s) => s.startPage === page);
}
