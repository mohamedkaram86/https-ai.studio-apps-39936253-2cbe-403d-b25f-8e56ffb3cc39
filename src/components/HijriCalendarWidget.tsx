import React, { useEffect, useMemo, useState } from 'react';
import { ArrowLeftRight, Calendar, Check, Copy, RotateCcw, X } from 'lucide-react';
import {
  convertGregorianToHijri,
  convertHijriToGregorian,
  DualDateSummary,
  getDaysInGregorianMonth,
  getDaysInHijriMonth,
  getTodayDualDate,
  GREGORIAN_MONTHS_AR,
  HIJRI_MONTHS_AR,
  SUPPORTED_GREGORIAN_MAX_YEAR,
  SUPPORTED_GREGORIAN_MIN_YEAR,
  SUPPORTED_HIJRI_MAX_YEAR,
  SUPPORTED_HIJRI_MIN_YEAR,
} from '../data/hijriDate';

interface HijriDateBannerCardProps {
  timezone?: string;
  onOpenConverter: () => void;
}

export const HijriDateBannerCard: React.FC<HijriDateBannerCardProps> = ({
  timezone,
  onOpenConverter,
}) => {
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    const timer = window.setInterval(() => {
      setNow(new Date());
    }, 60_000);
    return () => window.clearInterval(timer);
  }, []);

  const today = useMemo(() => getTodayDualDate(timezone, now), [timezone, now]);

  return (
    <button
      type="button"
      onClick={onOpenConverter}
      className="w-full text-right bg-white dark:bg-[#15201B] rounded-[18px] border border-[#EAE7DE] dark:border-[#24352D] hover:border-[#123D30]/40 dark:hover:border-[#D9B96E]/50 p-3.5 transition-colors cursor-pointer group"
      aria-label="عرض التاريخ الهجري والميلادي وفتح محوّل التواريخ"
    >
      <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-[#EFECE3] dark:border-[#22322A]">
        <div className="flex items-center gap-2 min-w-0 text-xs font-bold text-[#17201C] dark:text-[#F1EDE2]">
          <Calendar className="w-4 h-4 text-[#123D30] dark:text-[#D9B96E] shrink-0" />
          <span className="truncate">اليوم {today.weekdayAr}</span>
        </div>
        <span className="inline-flex items-center gap-1 text-[11px] font-bold text-[#123D30] dark:text-[#D9B96E] group-hover:underline whitespace-nowrap shrink-0">
          <ArrowLeftRight className="w-3.5 h-3.5 shrink-0" />
          <span>تحويل التواريخ</span>
        </span>
      </div>

      <div className="grid grid-cols-2 divide-x divide-x-reverse divide-[#EFECE3] dark:divide-[#22322A] pt-2.5">
        <div className="pl-2.5 space-y-0.5 min-w-0">
          <p className="text-[11px] text-[#5A6660] dark:text-[#9CB0A6]">التاريخ الهجري</p>
          <p className="text-sm font-bold text-[#123D30] dark:text-[#E5C97B] tabular-nums truncate">
            {today.hijri.day} {today.hijriMonthName}
          </p>
          <p className="text-[11px] font-semibold text-[#5A6660] dark:text-[#9CB0A6] tabular-nums">
            {today.hijri.year} هـ
          </p>
        </div>

        <div className="pr-2.5 space-y-0.5 min-w-0">
          <p className="text-[11px] text-[#5A6660] dark:text-[#9CB0A6]">التاريخ الميلادي</p>
          <p className="text-sm font-bold text-[#17201C] dark:text-[#F1EDE2] tabular-nums truncate">
            {today.gregorian.day} {today.gregorianMonthName}
          </p>
          <p className="text-[11px] font-semibold text-[#5A6660] dark:text-[#9CB0A6] tabular-nums">
            {today.gregorian.year} م
          </p>
        </div>
      </div>
    </button>
  );
};

interface HijriConverterSheetProps {
  open: boolean;
  onClose: () => void;
  timezone?: string;
}

export const HijriConverterSheet: React.FC<HijriConverterSheetProps> = ({
  open,
  onClose,
  timezone,
}) => {
  const initialToday = useMemo(() => getTodayDualDate(timezone), [timezone]);
  const [mode, setMode] = useState<'g2h' | 'h2g'>('g2h');

  const [gYear, setGYear] = useState<number>(initialToday.gregorian.year);
  const [gMonth, setGMonth] = useState<number>(initialToday.gregorian.month);
  const [gDay, setGDay] = useState<number>(initialToday.gregorian.day);

  const [hYear, setHYear] = useState<number>(initialToday.hijri.year);
  const [hMonth, setHMonth] = useState<number>(initialToday.hijri.month);
  const [hDay, setHDay] = useState<number>(initialToday.hijri.day);

  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!open) return;
    setCopied(false);
  }, [open]);

  const maxGDay = useMemo(() => getDaysInGregorianMonth(gYear, gMonth), [gYear, gMonth]);
  const maxHDay = useMemo(() => getDaysInHijriMonth(hYear, hMonth), [hYear, hMonth]);

  const clampedGDay = Math.min(Math.max(1, gDay), maxGDay);
  const clampedHDay = Math.min(Math.max(1, hDay), maxHDay);

  const conversion = useMemo(() => {
    if (mode === 'g2h') {
      return convertGregorianToHijri(gYear, gMonth, clampedGDay);
    }
    return convertHijriToGregorian(hYear, hMonth, clampedHDay);
  }, [mode, gYear, gMonth, clampedGDay, hYear, hMonth, clampedHDay]);

  const activeResult: DualDateSummary | null = conversion.ok ? conversion.data : null;

  const handleResetToday = () => {
    const today = getTodayDualDate(timezone);
    setGYear(today.gregorian.year);
    setGMonth(today.gregorian.month);
    setGDay(today.gregorian.day);
    setHYear(today.hijri.year);
    setHMonth(today.hijri.month);
    setHDay(today.hijri.day);
  };

  const handleSwitchMode = (nextMode: 'g2h' | 'h2g') => {
    if (nextMode === mode) return;
    if (activeResult) {
      if (nextMode === 'h2g') {
        setHYear(activeResult.hijri.year);
        setHMonth(activeResult.hijri.month);
        setHDay(activeResult.hijri.day);
      } else {
        setGYear(activeResult.gregorian.year);
        setGMonth(activeResult.gregorian.month);
        setGDay(activeResult.gregorian.day);
      }
    }
    setMode(nextMode);
  };

  const handleNativeDateChange = (isoValue: string) => {
    const match = isoValue.match(/^(\d{4})-(\d{2})-(\d{2})$/);
    if (!match) return;
    setGYear(Number(match[1]));
    setGMonth(Number(match[2]));
    setGDay(Number(match[3]));
  };

  const nativeIsoValue =
    Number.isInteger(gYear) &&
    gYear >= SUPPORTED_GREGORIAN_MIN_YEAR &&
    gYear <= SUPPORTED_GREGORIAN_MAX_YEAR
      ? `${String(gYear).padStart(4, '0')}-${String(gMonth).padStart(2, '0')}-${String(clampedGDay).padStart(2, '0')}`
      : '';

  const handleCopyResult = async () => {
    if (!activeResult) return;
    const text = `${activeResult.weekdayAr} · ${activeResult.hijriFormatted} الموافق ${activeResult.gregorianFormatted}`;
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // ignore clipboard errors
    }
  };

  if (!open) return null;

  return (
    <div
      className="absolute inset-0 bg-black/55 z-30 flex items-end"
      onClick={onClose}
    >
      <div
        className="w-full max-h-[92%] bg-[#F8F7F1] dark:bg-[#0E1512] border-t border-transparent dark:border-[#24352D] rounded-t-3xl p-4 space-y-3.5 overflow-y-auto thin-scroll"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="w-10 h-1 bg-black/15 dark:bg-white/20 rounded-full mx-auto" />

        <div className="flex items-center justify-between gap-2">
          <div className="min-w-0">
            <h4 className="font-bold text-sm text-[#123D30] dark:text-[#E5C97B]">
              التقويم ومحوّل التواريخ
            </h4>
            <p className="text-[11px] text-[#5A6660] dark:text-[#9CB0A6]">
              تحويل دقيق وفق تقويم أم القرى المعتمد
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="min-w-[44px] min-h-[44px] rounded-full hover:bg-black/5 dark:hover:bg-white/10 text-[#17201C] dark:text-[#F1EDE2] flex items-center justify-center cursor-pointer shrink-0"
            aria-label="إغلاق"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Direction Switcher */}
        <div className="grid grid-cols-2 bg-[#ECE9DF] dark:bg-[#15201B] p-1 rounded-xl gap-1 border border-transparent dark:border-[#24352D]">
          <button
            type="button"
            onClick={() => handleSwitchMode('g2h')}
            className={`min-h-[40px] px-2 rounded-lg text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer ${
              mode === 'g2h'
                ? 'bg-white dark:bg-[#1F3129] text-[#123D30] dark:text-[#E5C97B] shadow-xs'
                : 'text-[#4B5852] dark:text-[#9CB0A6]'
            }`}
          >
            ميلادي إلى هجري
          </button>
          <button
            type="button"
            onClick={() => handleSwitchMode('h2g')}
            className={`min-h-[40px] px-2 rounded-lg text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer ${
              mode === 'h2g'
                ? 'bg-white dark:bg-[#1F3129] text-[#123D30] dark:text-[#E5C97B] shadow-xs'
                : 'text-[#4B5852] dark:text-[#9CB0A6]'
            }`}
          >
            هجري إلى ميلادي
          </button>
        </div>

        {/* Date Input Controls */}
        {mode === 'g2h' ? (
          <div className="bg-white dark:bg-[#15201B] rounded-2xl border border-[#EAE7DE] dark:border-[#24352D] p-3.5 space-y-3">
            <div className="grid grid-cols-3 gap-2">
              <div className="space-y-1">
                <label
                  htmlFor="conv-g-day"
                  className="block text-[11px] font-semibold text-[#5A6660] dark:text-[#9CB0A6]"
                >
                  اليوم
                </label>
                <select
                  id="conv-g-day"
                  value={clampedGDay}
                  onChange={(e) => setGDay(Number(e.target.value))}
                  className="w-full min-h-[44px] bg-[#F8F7F1] dark:bg-[#0E1512] border border-[#DCD7C9] dark:border-[#24352D] rounded-xl px-2 text-xs font-bold tabular-nums text-[#17201C] dark:text-[#F1EDE2] focus:outline-none focus:border-[#123D30] dark:focus:border-[#D9B96E]"
                >
                  {Array.from({ length: maxGDay }, (_, i) => i + 1).map((d) => (
                    <option key={d} value={d}>
                      {d}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1">
                <label
                  htmlFor="conv-g-month"
                  className="block text-[11px] font-semibold text-[#5A6660] dark:text-[#9CB0A6]"
                >
                  الشهر الميلادي
                </label>
                <select
                  id="conv-g-month"
                  value={gMonth}
                  onChange={(e) => setGMonth(Number(e.target.value))}
                  className="w-full min-h-[44px] bg-[#F8F7F1] dark:bg-[#0E1512] border border-[#DCD7C9] dark:border-[#24352D] rounded-xl px-2 text-xs font-semibold text-[#17201C] dark:text-[#F1EDE2] focus:outline-none focus:border-[#123D30] dark:focus:border-[#D9B96E]"
                >
                  {GREGORIAN_MONTHS_AR.map((name, idx) => (
                    <option key={name} value={idx + 1}>
                      {idx + 1} - {name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1">
                <label
                  htmlFor="conv-g-year"
                  className="block text-[11px] font-semibold text-[#5A6660] dark:text-[#9CB0A6]"
                >
                  السنة
                </label>
                <input
                  id="conv-g-year"
                  type="number"
                  min={SUPPORTED_GREGORIAN_MIN_YEAR}
                  max={SUPPORTED_GREGORIAN_MAX_YEAR}
                  value={Number.isNaN(gYear) ? '' : gYear}
                  onChange={(e) => {
                    const val = parseInt(e.target.value, 10);
                    setGYear(Number.isNaN(val) ? 0 : val);
                  }}
                  className="w-full min-h-[44px] bg-[#F8F7F1] dark:bg-[#0E1512] border border-[#DCD7C9] dark:border-[#24352D] rounded-xl px-2 text-center text-xs font-bold tabular-nums text-[#17201C] dark:text-[#F1EDE2] focus:outline-none focus:border-[#123D30] dark:focus:border-[#D9B96E]"
                />
              </div>
            </div>

            <div className="flex items-center gap-2">
              <input
                type="date"
                min={`${SUPPORTED_GREGORIAN_MIN_YEAR}-08-01`}
                max={`${SUPPORTED_GREGORIAN_MAX_YEAR}-11-16`}
                value={nativeIsoValue}
                onChange={(e) => handleNativeDateChange(e.target.value)}
                aria-label="اختيار تاريخ من التقويم"
                className="flex-1 min-w-0 min-h-[44px] bg-[#F8F7F1] dark:bg-[#0E1512] border border-[#DCD7C9] dark:border-[#24352D] rounded-xl px-3 text-xs font-semibold tabular-nums text-[#17201C] dark:text-[#F1EDE2] focus:outline-none focus:border-[#123D30] dark:focus:border-[#D9B96E]"
              />
              <button
                type="button"
                onClick={handleResetToday}
                className="inline-flex items-center justify-center gap-1.5 min-h-[44px] px-3 rounded-xl bg-[#F4EFE0] dark:bg-[#1E2C25] text-[#123D30] dark:text-[#E5C97B] text-xs font-bold whitespace-nowrap cursor-pointer shrink-0"
              >
                <RotateCcw className="w-3.5 h-3.5 shrink-0" />
                <span>تاريخ اليوم</span>
              </button>
            </div>
          </div>
        ) : (
          <div className="bg-white dark:bg-[#15201B] rounded-2xl border border-[#EAE7DE] dark:border-[#24352D] p-3.5 space-y-3">
            <div className="grid grid-cols-3 gap-2">
              <div className="space-y-1">
                <label
                  htmlFor="conv-h-day"
                  className="block text-[11px] font-semibold text-[#5A6660] dark:text-[#9CB0A6]"
                >
                  اليوم
                </label>
                <select
                  id="conv-h-day"
                  value={clampedHDay}
                  onChange={(e) => setHDay(Number(e.target.value))}
                  className="w-full min-h-[44px] bg-[#F8F7F1] dark:bg-[#0E1512] border border-[#DCD7C9] dark:border-[#24352D] rounded-xl px-2 text-xs font-bold tabular-nums text-[#17201C] dark:text-[#F1EDE2] focus:outline-none focus:border-[#123D30] dark:focus:border-[#D9B96E]"
                >
                  {Array.from({ length: maxHDay }, (_, i) => i + 1).map((d) => (
                    <option key={d} value={d}>
                      {d}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1">
                <label
                  htmlFor="conv-h-month"
                  className="block text-[11px] font-semibold text-[#5A6660] dark:text-[#9CB0A6]"
                >
                  الشهر الهجري
                </label>
                <select
                  id="conv-h-month"
                  value={hMonth}
                  onChange={(e) => setHMonth(Number(e.target.value))}
                  className="w-full min-h-[44px] bg-[#F8F7F1] dark:bg-[#0E1512] border border-[#DCD7C9] dark:border-[#24352D] rounded-xl px-2 text-xs font-semibold text-[#17201C] dark:text-[#F1EDE2] focus:outline-none focus:border-[#123D30] dark:focus:border-[#D9B96E]"
                >
                  {HIJRI_MONTHS_AR.map((name, idx) => (
                    <option key={name} value={idx + 1}>
                      {idx + 1} - {name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1">
                <label
                  htmlFor="conv-h-year"
                  className="block text-[11px] font-semibold text-[#5A6660] dark:text-[#9CB0A6]"
                >
                  السنة الهجرية
                </label>
                <input
                  id="conv-h-year"
                  type="number"
                  min={SUPPORTED_HIJRI_MIN_YEAR}
                  max={SUPPORTED_HIJRI_MAX_YEAR}
                  value={Number.isNaN(hYear) ? '' : hYear}
                  onChange={(e) => {
                    const val = parseInt(e.target.value, 10);
                    setHYear(Number.isNaN(val) ? 0 : val);
                  }}
                  className="w-full min-h-[44px] bg-[#F8F7F1] dark:bg-[#0E1512] border border-[#DCD7C9] dark:border-[#24352D] rounded-xl px-2 text-center text-xs font-bold tabular-nums text-[#17201C] dark:text-[#F1EDE2] focus:outline-none focus:border-[#123D30] dark:focus:border-[#D9B96E]"
                />
              </div>
            </div>

            <div className="flex items-center justify-between gap-2">
              <p className="text-[11px] text-[#5A6660] dark:text-[#9CB0A6] tabular-nums">
                طول الشهر: {maxHDay} يوماً
              </p>
              <button
                type="button"
                onClick={handleResetToday}
                className="inline-flex items-center justify-center gap-1.5 min-h-[44px] px-3 rounded-xl bg-[#F4EFE0] dark:bg-[#1E2C25] text-[#123D30] dark:text-[#E5C97B] text-xs font-bold whitespace-nowrap cursor-pointer shrink-0"
              >
                <RotateCcw className="w-3.5 h-3.5 shrink-0" />
                <span>تاريخ اليوم</span>
              </button>
            </div>
          </div>
        )}

        {/* Conversion Result */}
        {conversion.ok ? (
          <div className="bg-[#123D30] dark:bg-[#0B241C] border border-transparent dark:border-[#24352D] rounded-2xl p-4 text-white space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-bold text-[#D9B96E]">
                يوم {conversion.data.weekdayAr}
              </span>
              <span className="text-[11px] text-white/75">النتيجة الدقيقة</span>
            </div>

            <div className="space-y-1">
              <p className="text-lg font-bold text-[#FFFCF4] tabular-nums">
                {mode === 'g2h'
                  ? conversion.data.hijriFormatted
                  : conversion.data.gregorianFormatted}
              </p>
              <p className="text-xs text-white/80 tabular-nums">
                يوافق{' '}
                {mode === 'g2h'
                  ? conversion.data.gregorianFormatted
                  : conversion.data.hijriFormatted}
              </p>
            </div>

            <button
              type="button"
              onClick={handleCopyResult}
              className="w-full min-h-[44px] rounded-xl bg-white/15 hover:bg-white/20 text-white text-xs font-bold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
            >
              {copied ? (
                <>
                  <Check className="w-4 h-4 text-[#D9B96E]" />
                  <span>تم نسخ النتيجة</span>
                </>
              ) : (
                <>
                  <Copy className="w-4 h-4 text-[#D9B96E]" />
                  <span>نسخ التاريخ الهجري والميلادي</span>
                </>
              )}
            </button>
          </div>
        ) : (
          <div className="bg-[#FEF2F2] dark:bg-[#3A1616] border border-[#FECACA] dark:border-[#7F1D1D] rounded-2xl p-3.5 text-xs font-semibold text-[#B91C1C] dark:text-[#FCA5A5] leading-relaxed">
            {conversion.error}
          </div>
        )}
      </div>
    </div>
  );
};
