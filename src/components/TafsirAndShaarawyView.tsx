import React, { useEffect, useMemo, useState } from 'react';
import {
  BookOpenText,
  ChevronLeft,
  ChevronRight,
  Headphones,
  Loader2,
  Pause,
  Play,
  RefreshCw,
  Search,
  SkipBack,
  SkipForward,
  Volume2,
} from 'lucide-react';
import { SURAH_INDEX } from '../data/surahPages';
import {
  fetchSurahUthmani,
  SurahUthmaniData,
  toArabicDigits,
} from '../data/quranAudio';
import { fetchAyahTafsir, TAFSIR_BOOKS } from '../data/quranTafsir';
import {
  findEpisodeForSurahAyah,
  formatDurationArabic,
  getEpisodesForSurah,
  SHAARAWY_EPISODES,
  ShaarawyEpisode,
} from '../data/shaarawyEpisodes';

export interface ShaarawyPlayerControl {
  currentEpisode: ShaarawyEpisode;
  isPlaying: boolean;
  isLoading: boolean;
  error: string | null;
  currentTime: number;
  duration: number;
  playbackRate: number;
  onPlayEpisode: (ep: ShaarawyEpisode) => void;
  onTogglePlay: () => void;
  onSeek: (timeSec: number) => void;
  onCycleRate: () => void;
}

interface TafsirAndShaarawyViewProps {
  surahNumber: number;
  activeAyah: number;
  onChangeSurahAyah: (surah: number, ayah: number) => void;
  shaarawyPlayer: ShaarawyPlayerControl;
  compact?: boolean;
  initialSubTab?: 'shaarawy' | 'tafsir';
}

const EPISODES_PER_PAGE = 24;

function getEpisodeTitle(ep: ShaarawyEpisode): string {
  if (ep.surah === 0) {
    return `مقدمة التفسير — الحلقة ${toArabicDigits(ep.part || ep.ep)}`;
  }
  const surahMeta = SURAH_INDEX.find((s) => s.number === ep.surah);
  const surahName = surahMeta ? `سورة ${surahMeta.name}` : `سورة ${ep.surah}`;
  if (ep.surah === 1) {
    return `${surahName} — الحلقة ${toArabicDigits(ep.part || 1)}`;
  }
  const partSuffix = ep.part > 1 ? ` (جزء ${toArabicDigits(ep.part)})` : '';
  if (ep.ayahStart === ep.ayahEnd) {
    return `${surahName} — الآية ${toArabicDigits(ep.ayahStart)}${partSuffix}`;
  }
  return `${surahName} — الآيات ${toArabicDigits(ep.ayahStart)} إلى ${toArabicDigits(ep.ayahEnd)}${partSuffix}`;
}

export const TafsirAndShaarawyView: React.FC<TafsirAndShaarawyViewProps> = ({
  surahNumber,
  activeAyah,
  onChangeSurahAyah,
  shaarawyPlayer,
  compact = false,
  initialSubTab = 'shaarawy',
}) => {
  const [subTab, setSubTab] = useState<'shaarawy' | 'tafsir'>(initialSubTab);

  // Tafsir state
  const [tafsirBookId, setTafsirBookId] = useState<string>(TAFSIR_BOOKS[0].id);
  const [surahData, setSurahData] = useState<SurahUthmaniData | null>(null);
  const [tafsirText, setTafsirText] = useState<string>('');
  const [tafsirLoading, setTafsirLoading] = useState(false);
  const [tafsirError, setTafsirError] = useState<string | null>(null);
  const [tafsirReloadSeed, setTafsirReloadSeed] = useState(0);

  // Shaarawy episodes filter state
  const [scope, setScope] = useState<'all' | 'surah' | 'intro'>('surah');
  const [searchQuery, setSearchQuery] = useState('');
  const [listPage, setListPage] = useState(1);

  const selectedBook =
    TAFSIR_BOOKS.find((b) => b.id === tafsirBookId) || TAFSIR_BOOKS[0];
  const currentSurahMeta =
    SURAH_INDEX.find((s) => s.number === surahNumber) || SURAH_INDEX[0];

  // Fetch Uthmani Ayah text + Selected Arabic Tafsir
  useEffect(() => {
    let cancelled = false;
    setTafsirLoading(true);
    setTafsirError(null);

    Promise.all([
      fetchSurahUthmani(surahNumber),
      fetchAyahTafsir(tafsirBookId, surahNumber, activeAyah),
    ])
      .then(([sData, tText]) => {
        if (cancelled) return;
        setSurahData(sData);
        setTafsirText(tText);
        setTafsirLoading(false);
      })
      .catch((err) => {
        if (cancelled) return;
        setTafsirError(
          err instanceof Error ? err.message : 'تعذر تحميل التفسير حالياً.'
        );
        setTafsirLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [surahNumber, activeAyah, tafsirBookId, tafsirReloadSeed]);

  // Reset pagination when filter changes
  useEffect(() => {
    setListPage(1);
  }, [scope, searchQuery, surahNumber]);

  const surahEpisodes = useMemo(
    () => getEpisodesForSurah(surahNumber),
    [surahNumber]
  );

  const filteredEpisodes = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    let base = SHAARAWY_EPISODES;
    if (scope === 'surah') {
      base = surahEpisodes;
    } else if (scope === 'intro') {
      base = SHAARAWY_EPISODES.filter((e) => e.surah === 0);
    }

    if (!q) return base;

    return base.filter((ep) => {
      const surahName =
        ep.surah === 0
          ? 'مقدمة التفسير'
          : SURAH_INDEX.find((s) => s.number === ep.surah)?.name || '';
      const epStr = String(ep.ep);
      const ayahMatch =
        /^\d+$/.test(q) &&
        (epStr === q ||
          String(ep.surah) === q ||
          (Number(q) >= ep.ayahStart && Number(q) <= ep.ayahEnd));
      return (
        ayahMatch ||
        surahName.includes(q) ||
        getEpisodeTitle(ep).toLowerCase().includes(q)
      );
    });
  }, [scope, searchQuery, surahEpisodes]);

  const totalPages = Math.max(
    1,
    Math.ceil(filteredEpisodes.length / EPISODES_PER_PAGE)
  );
  const safePage = Math.min(listPage, totalPages);
  const pagedEpisodes = filteredEpisodes.slice(
    (safePage - 1) * EPISODES_PER_PAGE,
    safePage * EPISODES_PER_PAGE
  );

  const matchingEpisodeForAyah = useMemo(
    () => findEpisodeForSurahAyah(surahNumber, activeAyah),
    [surahNumber, activeAyah]
  );

  const activeAyahObj = surahData?.ayahs.find(
    (a) => a.numberInSurah === activeAyah
  );
  const totalAyahs = surahData?.numberOfAyahs ?? 7;

  const {
    currentEpisode,
    isPlaying,
    isLoading,
    error,
    currentTime,
    duration,
    playbackRate,
    onPlayEpisode,
    onTogglePlay,
    onSeek,
    onCycleRate,
  } = shaarawyPlayer;

  const effectiveDuration = duration > 0 ? duration : currentEpisode.durationSec;

  const shaarawySection = (
    <div className="flex flex-col gap-2.5 h-full">
      {/* Active Sheikh Al-Shaarawy Audio Player */}
      <div className="bg-[#123D30] dark:bg-[#0B241C] text-white rounded-xl p-3 space-y-2.5 shrink-0 border border-transparent dark:border-[#24352D]">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <p className="text-[10px] text-[#D9B96E] font-bold">
              خواطر الشيخ محمد متولي الشعراوي · الحلقة{' '}
              {toArabicDigits(currentEpisode.ep)} من {toArabicDigits(SHAARAWY_EPISODES.length)}
            </p>
            <h4 className="text-xs sm:text-sm font-bold truncate mt-0.5">
              {getEpisodeTitle(currentEpisode)}
            </h4>
          </div>
          <button
            type="button"
            onClick={onCycleRate}
            className="px-2 py-1 rounded-lg bg-white/10 hover:bg-white/20 text-[11px] font-mono font-bold tabular-nums shrink-0 cursor-pointer"
            title="سرعة الصوت"
          >
            {playbackRate}x
          </button>
        </div>

        {/* Progress Scrubber */}
        <div className="space-y-1">
          <input
            type="range"
            min={0}
            max={Math.max(1, Math.floor(effectiveDuration))}
            value={Math.min(Math.floor(currentTime), Math.floor(effectiveDuration))}
            onChange={(e) => onSeek(Number(e.target.value))}
            aria-label="تقديم أو تأخير الحلقة"
            className="w-full accent-[#D9B96E] h-1.5 cursor-pointer"
          />
          <div className="flex items-center justify-between text-[10px] text-white/80 tabular-nums">
            <span>{formatDurationArabic(Math.floor(currentTime))}</span>
            <span>{formatDurationArabic(Math.floor(effectiveDuration))}</span>
          </div>
        </div>

        {/* Playback Buttons */}
        <div className="flex items-center justify-center gap-2">
          <button
            type="button"
            disabled={currentEpisode.ep <= 1}
            onClick={() => {
              const prev = SHAARAWY_EPISODES[currentEpisode.ep - 2];
              if (prev) onPlayEpisode(prev);
            }}
            className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 disabled:opacity-35 flex items-center justify-center cursor-pointer"
            title="الحلقة السابقة"
            aria-label="الحلقة السابقة"
          >
            <SkipForward className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={onTogglePlay}
            className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full bg-[#D9B96E] hover:bg-[#cca958] text-[#123D30] text-xs font-bold cursor-pointer"
          >
            {isLoading ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : isPlaying ? (
              <Pause className="w-4 h-4" />
            ) : (
              <Play className="w-4 h-4" />
            )}
            <span>{isPlaying ? 'إيقاف مؤقت' : 'استماع للحلقة'}</span>
          </button>

          <button
            type="button"
            disabled={currentEpisode.ep >= SHAARAWY_EPISODES.length}
            onClick={() => {
              const next = SHAARAWY_EPISODES[currentEpisode.ep];
              if (next) onPlayEpisode(next);
            }}
            className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 disabled:opacity-35 flex items-center justify-center cursor-pointer"
            title="الحلقة التالية"
            aria-label="الحلقة التالية"
          >
            <SkipBack className="w-4 h-4" />
          </button>
        </div>

        {error && (
          <p className="text-[11px] text-[#FECACA] text-center">{error}</p>
        )}
      </div>

      {/* Filters & Search */}
      <div className="bg-white dark:bg-[#15201B] border border-[#E5E2D8] dark:border-[#24352D] rounded-xl p-2.5 space-y-2 shrink-0">
        <div className="grid grid-cols-3 bg-[#ECE9DF] dark:bg-[#0E1512] p-0.5 rounded-lg text-[10px] font-bold">
          <button
            type="button"
            onClick={() => setScope('surah')}
            className={`py-1 px-1.5 rounded-md transition-colors cursor-pointer truncate ${
              scope === 'surah'
                ? 'bg-white dark:bg-[#1D2D26] text-[#123D30] dark:text-[#E5C97B] shadow-xs'
                : 'text-[#4B5852] dark:text-[#9CB0A6]'
            }`}
          >
            سورة {currentSurahMeta.name} ({toArabicDigits(surahEpisodes.length)})
          </button>
          <button
            type="button"
            onClick={() => setScope('all')}
            className={`py-1 px-1.5 rounded-md transition-colors cursor-pointer truncate ${
              scope === 'all'
                ? 'bg-white dark:bg-[#1D2D26] text-[#123D30] dark:text-[#E5C97B] shadow-xs'
                : 'text-[#4B5852] dark:text-[#9CB0A6]'
            }`}
          >
            كل الحلقات ({toArabicDigits(SHAARAWY_EPISODES.length)})
          </button>
          <button
            type="button"
            onClick={() => setScope('intro')}
            className={`py-1 px-1.5 rounded-md transition-colors cursor-pointer truncate ${
              scope === 'intro'
                ? 'bg-white dark:bg-[#1D2D26] text-[#123D30] dark:text-[#E5C97B] shadow-xs'
                : 'text-[#4B5852] dark:text-[#9CB0A6]'
            }`}
          >
            المقدمة ({toArabicDigits(4)})
          </button>
        </div>

        <div className="flex items-center gap-1.5">
          <div className="relative flex-1 min-w-0">
            <Search className="w-3.5 h-3.5 text-[#5A6660] dark:text-[#9CB0A6] absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="ابحث باسم السورة، رقم الحلقة، أو الآية..."
              className="w-full bg-[#F8F7F1] dark:bg-[#0E1512] border border-[#DCD7C9] dark:border-[#24352D] rounded-lg pr-8 pl-2.5 py-1.5 text-[11px] text-[#17201C] dark:text-[#F1EDE2] placeholder:text-[#7A8780] dark:placeholder:text-[#6E8278] focus:outline-none focus:border-[#123D30] dark:focus:border-[#D9B96E]"
            />
          </div>

          <select
            value={surahNumber}
            onChange={(e) => {
              onChangeSurahAyah(Number(e.target.value), 1);
              setScope('surah');
            }}
            aria-label="تصفية حسب السورة"
            className="bg-[#F8F7F1] dark:bg-[#0E1512] border border-[#DCD7C9] dark:border-[#24352D] rounded-lg px-2 py-1.5 text-[11px] font-bold text-[#123D30] dark:text-[#E5C97B] max-w-[115px] focus:outline-none"
          >
            {SURAH_INDEX.map((s) => (
              <option key={s.number} value={s.number} className="dark:bg-[#15201B] dark:text-[#F1EDE2]">
                {s.number}. {s.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Episodes List */}
      <div
        className={`flex-1 overflow-y-auto thin-scroll space-y-1.5 bg-[#FFFCF4] dark:bg-[#111A16] border border-[#EAE2CB] dark:border-[#24352D] rounded-xl p-2 ${
          compact ? 'max-h-[215px]' : 'max-h-[420px]'
        }`}
      >
        {pagedEpisodes.length === 0 ? (
          <div className="py-8 px-3 text-center space-y-2">
            <p className="text-xs font-bold text-[#17201C] dark:text-[#F1EDE2]">
              {scope === 'surah' && surahEpisodes.length === 0
                ? `لم تُسجَّل حلقات صوتية للشيخ الشعراوي لسورة ${currentSurahMeta.name} (رحمه الله).`
                : 'لا توجد حلقات مطابقة للبحث.'}
            </p>
            {scope === 'surah' && surahEpisodes.length === 0 && (
              <div className="flex flex-wrap items-center justify-center gap-2">
                {compact && (
                  <button
                    type="button"
                    onClick={() => setSubTab('tafsir')}
                    className="px-3 py-1.5 rounded-lg bg-[#123D30] dark:bg-[#D9B96E] text-white dark:text-[#0E1512] text-[11px] font-semibold cursor-pointer"
                  >
                    اقرأ التفسير المكتوب للسورة
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setScope('all')}
                  className="px-3 py-1.5 rounded-lg bg-[#E4EFE8] dark:bg-[#1E3B2F] text-[#123D30] dark:text-[#E5C97B] text-[11px] font-semibold cursor-pointer"
                >
                  عرض جميع الـ ١١١٧ حلقة
                </button>
              </div>
            )}
          </div>
        ) : (
          pagedEpisodes.map((ep) => {
            const isCurrent = ep.ep === currentEpisode.ep;
            return (
              <button
                key={ep.ep}
                type="button"
                onClick={() => {
                  onPlayEpisode(ep);
                  if (ep.surah > 0) {
                    onChangeSurahAyah(ep.surah, Math.max(1, ep.ayahStart));
                  }
                }}
                className={`w-full text-right rounded-lg px-2.5 py-2 border transition-colors flex items-center justify-between gap-2 cursor-pointer ${
                  isCurrent
                    ? 'bg-[#F4E7C1] dark:bg-[#2A2414] border-[#D9B96E] dark:border-[#C9A44C] text-[#123D30] dark:text-[#F4DC96]'
                    : 'bg-white dark:bg-[#15201B] border-[#EAE7DE] dark:border-[#24352D] hover:border-[#123D30]/40 dark:hover:border-[#D9B96E]/50 text-[#17201C] dark:text-[#F1EDE2]'
                }`}
              >
                <div className="flex items-center gap-2 min-w-0">
                  <span
                    className={`w-7 h-7 rounded-lg flex items-center justify-center text-[10px] font-bold shrink-0 tabular-nums ${
                      isCurrent
                        ? 'bg-[#123D30] dark:bg-[#D9B96E] text-white dark:text-[#0E1512]'
                        : 'bg-[#E4EFE8] dark:bg-[#1E3B2F] text-[#123D30] dark:text-[#E5C97B]'
                    }`}
                  >
                    {isCurrent && isPlaying ? (
                      <Volume2 className="w-3.5 h-3.5" />
                    ) : (
                      toArabicDigits(ep.ep)
                    )}
                  </span>
                  <div className="min-w-0">
                    <p className="text-[11px] font-bold truncate">
                      {getEpisodeTitle(ep)}
                    </p>
                    <p className="text-[10px] text-[#5A6660] dark:text-[#9CB0A6] tabular-nums">
                      حلقة {toArabicDigits(ep.ep)} · المدة{' '}
                      {formatDurationArabic(ep.durationSec)}
                    </p>
                  </div>
                </div>
                <span className="text-[10px] font-bold text-[#123D30] dark:text-[#D9B96E] shrink-0">
                  {isCurrent && isPlaying ? 'يعمل' : 'تشغيل'}
                </span>
              </button>
            );
          })
        )}
      </div>

      {/* Pagination when needed */}
      {totalPages > 1 && (
        <div className="flex items-center justify-between px-1 shrink-0 text-[11px] font-semibold text-[#17201C] dark:text-[#F1EDE2]">
          <button
            type="button"
            disabled={safePage <= 1}
            onClick={() => setListPage((p) => Math.max(1, p - 1))}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white dark:bg-[#15201B] border border-[#E5E2D8] dark:border-[#24352D] disabled:opacity-35 cursor-pointer"
          >
            <ChevronRight className="w-3.5 h-3.5" />
            <span>السابق</span>
          </button>
          <span className="tabular-nums text-[#5A6660] dark:text-[#9CB0A6]">
            صفحة {toArabicDigits(safePage)} من {toArabicDigits(totalPages)} (
            {toArabicDigits(filteredEpisodes.length)} حلقة)
          </span>
          <button
            type="button"
            disabled={safePage >= totalPages}
            onClick={() => setListPage((p) => Math.min(totalPages, p + 1))}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white dark:bg-[#15201B] border border-[#E5E2D8] dark:border-[#24352D] disabled:opacity-35 cursor-pointer"
          >
            <span>التالي</span>
            <ChevronLeft className="w-3.5 h-3.5" />
          </button>
        </div>
      )}
    </div>
  );

  const tafsirSection = (
    <div className="flex flex-col gap-2.5 h-full">
      {/* Tafsir Book & Ayah Navigation */}
      <div className="bg-white dark:bg-[#15201B] border border-[#E5E2D8] dark:border-[#24352D] rounded-xl p-2.5 space-y-2 shrink-0">
        <div className="flex items-center gap-1.5">
          <BookOpenText className="w-4 h-4 text-[#123D30] dark:text-[#D9B96E] shrink-0" />
          <select
            value={tafsirBookId}
            onChange={(e) => setTafsirBookId(e.target.value)}
            aria-label="اختر كتاب التفسير"
            className="flex-1 min-w-0 bg-[#F8F7F1] dark:bg-[#0E1512] border border-[#DCD7C9] dark:border-[#24352D] rounded-lg px-2 py-1.5 text-[11px] font-bold text-[#17201C] dark:text-[#F1EDE2] focus:outline-none focus:border-[#123D30] dark:focus:border-[#D9B96E]"
          >
            {TAFSIR_BOOKS.map((book) => (
              <option key={book.id} value={book.id} className="dark:bg-[#15201B] dark:text-[#F1EDE2]">
                {book.name} — {book.author}
              </option>
            ))}
          </select>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-1.5">
            <select
              value={surahNumber}
              onChange={(e) => onChangeSurahAyah(Number(e.target.value), 1)}
              aria-label="اختر السورة للتفسير"
              className="bg-[#F8F7F1] dark:bg-[#0E1512] border border-[#DCD7C9] dark:border-[#24352D] rounded-lg px-2 py-1 text-[11px] font-bold text-[#123D30] dark:text-[#E5C97B]"
            >
              {SURAH_INDEX.map((s) => (
                <option key={s.number} value={s.number} className="dark:bg-[#15201B] dark:text-[#F1EDE2]">
                  {s.number}. {s.name}
                </option>
              ))}
            </select>

            <select
              value={activeAyah}
              onChange={(e) => onChangeSurahAyah(surahNumber, Number(e.target.value))}
              aria-label="اختر رقم الآية"
              className="bg-[#F8F7F1] dark:bg-[#0E1512] border border-[#DCD7C9] dark:border-[#24352D] rounded-lg px-2 py-1 text-[11px] font-bold text-[#17201C] dark:text-[#F1EDE2] tabular-nums"
            >
              {Array.from({ length: totalAyahs }, (_, i) => i + 1).map((n) => (
                <option key={n} value={n} className="dark:bg-[#15201B] dark:text-[#F1EDE2]">
                  آية {toArabicDigits(n)}
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-center gap-1">
            <button
              type="button"
              disabled={activeAyah <= 1}
              onClick={() => onChangeSurahAyah(surahNumber, Math.max(1, activeAyah - 1))}
              className="w-7 h-7 rounded-lg bg-[#F6F5F0] dark:bg-[#1E2C25] hover:bg-[#ECE9DF] dark:hover:bg-[#273930] disabled:opacity-35 flex items-center justify-center text-[#17201C] dark:text-[#F1EDE2] cursor-pointer"
              title="الآية السابقة"
              aria-label="الآية السابقة"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
            <button
              type="button"
              disabled={activeAyah >= totalAyahs}
              onClick={() =>
                onChangeSurahAyah(surahNumber, Math.min(totalAyahs, activeAyah + 1))
              }
              className="w-7 h-7 rounded-lg bg-[#F6F5F0] dark:bg-[#1E2C25] hover:bg-[#ECE9DF] dark:hover:bg-[#273930] disabled:opacity-35 flex items-center justify-center text-[#17201C] dark:text-[#F1EDE2] cursor-pointer"
              title="الآية التالية"
              aria-label="الآية التالية"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Ayah + Tafsir Body */}
      <div
        className={`flex-1 overflow-y-auto thin-scroll bg-[#FFFCF4] dark:bg-[#111A16] border border-[#EAE2CB] dark:border-[#24352D] rounded-xl p-3 space-y-3 ${
          compact ? 'max-h-[295px]' : 'max-h-[505px]'
        }`}
      >
        {tafsirLoading ? (
          <div className="min-h-[180px] flex flex-col items-center justify-center gap-2 text-[#123D30] dark:text-[#D9B96E]">
            <Loader2 className="w-5 h-5 animate-spin" />
            <span className="text-xs font-semibold">جاري تحميل التفسير...</span>
          </div>
        ) : tafsirError ? (
          <div className="min-h-[180px] flex flex-col items-center justify-center gap-2 text-center p-3">
            <p className="text-xs font-semibold text-[#B91C1C] dark:text-[#FCA5A5]">{tafsirError}</p>
            <button
              type="button"
              onClick={() => setTafsirReloadSeed((s) => s + 1)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#123D30] dark:bg-[#D9B96E] text-white dark:text-[#0E1512] text-xs font-semibold cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>إعادة المحاولة</span>
            </button>
          </div>
        ) : (
          <>
            {/* Highlighted Ayah Card */}
            <div className="bg-[#F4EFE0] dark:bg-[#1A2620] border border-[#D9B96E] dark:border-[#3B3422] rounded-xl p-3 space-y-1.5">
              <div className="flex items-center justify-between gap-2 text-[10px] font-bold text-[#123D30] dark:text-[#E5C97B]">
                <span>
                  سورة {currentSurahMeta.name} · الآية {toArabicDigits(activeAyah)}
                </span>
                {matchingEpisodeForAyah && (
                  <button
                    type="button"
                    onClick={() => {
                      onPlayEpisode(matchingEpisodeForAyah);
                      if (compact) setSubTab('shaarawy');
                    }}
                    className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-[#123D30] dark:bg-[#D9B96E] text-white dark:text-[#0E1512] hover:bg-[#0D3025] dark:hover:bg-[#cca958] cursor-pointer"
                  >
                    <Headphones className="w-3 h-3" />
                    <span>استمع للشعراوي</span>
                  </button>
                )}
              </div>
              {activeAyahObj && (
                <p
                  className="font-quran text-lg sm:text-xl leading-[2.1] text-[#123D30] dark:text-[#F1EDE2]"
                  dir="rtl"
                >
                  {activeAyahObj.text}{' '}
                  <span className="text-[#9A6B16] dark:text-[#D9B96E]">
                    ﴿{toArabicDigits(activeAyah)}﴾
                  </span>
                </p>
              )}
            </div>

            {/* Tafsir Explanation */}
            <div className="space-y-1.5">
              <p className="text-[11px] font-bold text-[#123D30] dark:text-[#E5C97B]">
                {selectedBook.name} ·{' '}
                <span className="font-normal text-[#5A6660] dark:text-[#9CB0A6]">{selectedBook.author}</span>
              </p>
              <div className="text-xs sm:text-sm leading-[2] text-[#17201C] dark:text-[#E4E0D4] whitespace-pre-line">
                {tafsirText}
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );

  if (compact) {
    return (
      <div className="w-full flex flex-col gap-2 text-right">
        <div className="grid grid-cols-2 bg-[#ECE9DF] dark:bg-[#0E1512] p-0.5 rounded-lg shrink-0">
          <button
            type="button"
            onClick={() => setSubTab('shaarawy')}
            className={`py-1.5 px-2 rounded-md text-[11px] font-bold flex items-center justify-center gap-1 transition-colors cursor-pointer ${
              subTab === 'shaarawy'
                ? 'bg-white dark:bg-[#1D2D26] text-[#123D30] dark:text-[#E5C97B] shadow-xs'
                : 'text-[#4B5852] dark:text-[#9CB0A6]'
            }`}
          >
            <Headphones className="w-3.5 h-3.5" />
            <span>حلقات الشعراوي (١١١٧)</span>
          </button>
          <button
            type="button"
            onClick={() => setSubTab('tafsir')}
            className={`py-1.5 px-2 rounded-md text-[11px] font-bold flex items-center justify-center gap-1 transition-colors cursor-pointer ${
              subTab === 'tafsir'
                ? 'bg-white dark:bg-[#1D2D26] text-[#123D30] dark:text-[#E5C97B] shadow-xs'
                : 'text-[#4B5852] dark:text-[#9CB0A6]'
            }`}
          >
            <BookOpenText className="w-3.5 h-3.5" />
            <span>التفسير المكتوب (٩)</span>
          </button>
        </div>

        {subTab === 'shaarawy' ? shaarawySection : tafsirSection}
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch text-right">
      <div className="lg:col-span-6 flex flex-col">{shaarawySection}</div>
      <div className="lg:col-span-6 flex flex-col">{tafsirSection}</div>
    </div>
  );
};
