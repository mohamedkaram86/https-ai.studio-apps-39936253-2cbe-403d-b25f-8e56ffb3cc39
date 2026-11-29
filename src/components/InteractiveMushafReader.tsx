import React, { useEffect, useRef } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Loader2,
  Pause,
  Play,
  RefreshCw,
  Repeat,
  Volume2,
} from 'lucide-react';
import {
  QURAN_RECITERS,
  SurahUthmaniData,
  toArabicDigits,
} from '../data/quranAudio';

interface InteractiveMushafReaderProps {
  surahData: SurahUthmaniData | null;
  surahLoading: boolean;
  surahError: string | null;
  onRetrySurah: () => void;
  surahNumber: number;
  activeAyah: number;
  onSelectAyah: (ayahNumber: number, autoPlay?: boolean) => void;
  reciterId: string;
  onChangeReciter: (id: string) => void;
  isPlaying: boolean;
  audioLoading: boolean;
  audioError: string | null;
  onTogglePlay: () => void;
  repeatAyah: boolean;
  onToggleRepeat: () => void;
  playbackRate: number;
  onCycleRate: () => void;
  onOpenTafsir?: () => void;
  compact?: boolean;
}

export const InteractiveMushafReader: React.FC<InteractiveMushafReaderProps> = ({
  surahData,
  surahLoading,
  surahError,
  onRetrySurah,
  surahNumber,
  activeAyah,
  onSelectAyah,
  reciterId,
  onChangeReciter,
  isPlaying,
  audioLoading,
  audioError,
  onTogglePlay,
  repeatAyah,
  onToggleRepeat,
  playbackRate,
  onCycleRate,
  onOpenTafsir,
  compact = false,
}) => {
  const activeAyahRef = useRef<HTMLSpanElement | null>(null);
  const currentReciter =
    QURAN_RECITERS.find((r) => r.id === reciterId) || QURAN_RECITERS[0];
  const totalAyahs = surahData?.ayahs.length ?? 0;

  useEffect(() => {
    if (activeAyahRef.current) {
      activeAyahRef.current.scrollIntoView({
        behavior: 'smooth',
        block: 'nearest',
      });
    }
  }, [activeAyah, surahNumber, surahData]);

  return (
    <div className="w-full h-full flex flex-col gap-2 text-right">
      {/* Reciter & Playback Controls */}
      <div className="bg-white border border-[#E5E2D8] rounded-xl p-2 space-y-2 shrink-0">
        <div className="flex items-center gap-1.5">
          <Volume2 className="w-3.5 h-3.5 text-[#123D30] shrink-0" />
          <select
            value={reciterId}
            onChange={(e) => onChangeReciter(e.target.value)}
            aria-label="اختر القارئ"
            className="flex-1 min-w-0 bg-[#F8F7F1] border border-[#DCD7C9] rounded-lg px-2 py-1 text-[11px] font-bold text-[#17201C] focus:outline-none focus:border-[#123D30]"
          >
            {QURAN_RECITERS.map((r) => (
              <option key={r.id} value={r.id}>
                {r.name} ({r.style})
              </option>
            ))}
          </select>
        </div>

        <div className="flex items-center justify-between gap-1.5">
          <div className="flex items-center gap-1">
            <button
              type="button"
              disabled={activeAyah <= 1}
              onClick={() => onSelectAyah(Math.max(1, activeAyah - 1), isPlaying)}
              className="w-7 h-7 rounded-lg bg-[#F6F5F0] hover:bg-[#ECE9DF] disabled:opacity-35 flex items-center justify-center text-[#17201C] cursor-pointer"
              title="الآية السابقة"
              aria-label="الآية السابقة"
            >
              <ChevronRight className="w-4 h-4" />
            </button>

            <button
              type="button"
              disabled={!surahData}
              onClick={onTogglePlay}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#123D30] hover:bg-[#0D3025] disabled:opacity-40 text-white text-[11px] font-bold whitespace-nowrap cursor-pointer"
            >
              {audioLoading ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : isPlaying ? (
                <Pause className="w-3.5 h-3.5" />
              ) : (
                <Play className="w-3.5 h-3.5" />
              )}
              <span>{isPlaying ? 'إيقاف' : 'استماع'}</span>
            </button>

            <button
              type="button"
              disabled={!surahData || activeAyah >= totalAyahs}
              onClick={() =>
                onSelectAyah(Math.min(totalAyahs, activeAyah + 1), isPlaying)
              }
              className="w-7 h-7 rounded-lg bg-[#F6F5F0] hover:bg-[#ECE9DF] disabled:opacity-35 flex items-center justify-center text-[#17201C] cursor-pointer"
              title="الآية التالية"
              aria-label="الآية التالية"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
          </div>

          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={onToggleRepeat}
              className={`inline-flex items-center gap-1 px-2 py-1 rounded-lg border text-[10px] font-bold cursor-pointer whitespace-nowrap ${
                repeatAyah
                  ? 'bg-[#E4EFE8] border-[#123D30] text-[#123D30]'
                  : 'bg-white border-[#E5E2D8] text-[#5A6660]'
              }`}
              title="تكرار الآية الحالية"
            >
              <Repeat className="w-3 h-3" />
              <span>تكرار</span>
            </button>

            <button
              type="button"
              onClick={onCycleRate}
              className="px-2 py-1 rounded-lg border border-[#E5E2D8] bg-white hover:bg-[#F6F5F0] text-[10px] font-mono font-bold text-[#123D30] tabular-nums cursor-pointer"
              title="سرعة التلاوة"
            >
              {playbackRate}x
            </button>
          </div>
        </div>

        {audioError && (
          <p className="text-[10px] text-[#B91C1C] font-medium">{audioError}</p>
        )}
      </div>

      {/* Uthmani Quran Text Area with Ayah Highlighting */}
      <div
        className={`flex-1 overflow-y-auto thin-scroll px-2.5 py-3 bg-[#FFFCF4] rounded-xl border border-[#EAE2CB] ${
          compact ? 'max-h-[295px]' : 'max-h-[460px]'
        }`}
      >
        {surahLoading && (
          <div className="h-full min-h-[200px] flex flex-col items-center justify-center gap-2 text-[#123D30]">
            <Loader2 className="w-5 h-5 animate-spin" />
            <span className="text-xs font-semibold">جاري تحميل آيات السورة...</span>
          </div>
        )}

        {!surahLoading && surahError && (
          <div className="h-full min-h-[200px] flex flex-col items-center justify-center text-center gap-2.5 p-3">
            <p className="text-xs font-semibold text-[#B91C1C]">{surahError}</p>
            <button
              type="button"
              onClick={onRetrySurah}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#123D30] text-white text-xs font-semibold cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>إعادة المحاولة</span>
            </button>
          </div>
        )}

        {!surahLoading && !surahError && surahData && (
          <div className="space-y-3">
            {/* Surah Header Ornament */}
            <div className="bg-[#F4EFE0] border border-[#D9B96E] rounded-xl px-3 py-2 text-center">
              <p className="font-quran text-base font-bold text-[#123D30]">
                {surahData.name}
              </p>
              <p className="text-[10px] text-[#5A6660] tabular-nums">
                {surahData.revelationType} · {toArabicDigits(surahData.numberOfAyahs)} آية
              </p>
            </div>

            {/* Basmala for Surahs 2..114 except 9 */}
            {surahNumber !== 1 && surahNumber !== 9 && (
              <p className="font-quran text-lg text-center text-[#123D30] py-0.5">
                بِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ
              </p>
            )}

            {/* Continuous Ayah-by-Ayah Flow with Interactive Highlighting */}
            <div
              className={`font-quran text-right text-[#17201C] ${
                compact ? 'text-[19px] leading-[2.2]' : 'text-[24px] leading-[2.3]'
              }`}
              dir="rtl"
            >
              {surahData.ayahs.map((ayah) => {
                const isActive = ayah.numberInSurah === activeAyah;
                return (
                  <span
                    key={ayah.number}
                    ref={isActive ? activeAyahRef : null}
                    role="button"
                    tabIndex={0}
                    onClick={() => onSelectAyah(ayah.numberInSurah, true)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        onSelectAyah(ayah.numberInSurah, true);
                      }
                    }}
                    className={`inline cursor-pointer transition-colors px-1 py-0.5 rounded-lg ${
                      isActive
                        ? 'bg-[#F4E7C1] text-[#123D30] ring-1 ring-[#D9B96E]'
                        : 'hover:bg-[#F5EFE0]'
                    }`}
                    title={`استماع للآية ${ayah.numberInSurah} بصوت ${currentReciter.name}`}
                  >
                    <span>{ayah.text}</span>
                    <span
                      className={`inline-block mx-1.5 text-[0.78em] font-bold select-none ${
                        isActive ? 'text-[#123D30]' : 'text-[#9A6B16]'
                      }`}
                    >
                      ﴿{toArabicDigits(ayah.numberInSurah)}﴾
                    </span>
                  </span>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* Active Ayah Status Footer */}
      {surahData && (
        <div className="flex items-center justify-between gap-2 px-2 py-1 bg-white border border-[#E5E2D8] rounded-lg text-[10px] text-[#4B5852] shrink-0">
          <span className="font-bold text-[#123D30] tabular-nums whitespace-nowrap">
            الآية {activeAyah} من {surahData.numberOfAyahs}
          </span>
          <span className="truncate">{currentReciter.name}</span>
          {onOpenTafsir && (
            <button
              type="button"
              onClick={onOpenTafsir}
              className="px-2 py-0.5 rounded bg-[#E4EFE8] hover:bg-[#D5E7DC] text-[#123D30] font-bold whitespace-nowrap shrink-0 cursor-pointer"
            >
              التفسير والشعراوي
            </button>
          )}
        </div>
      )}
    </div>
  );
};
