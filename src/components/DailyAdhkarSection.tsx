import React, { useEffect, useMemo, useState } from 'react';
import { Check, RotateCcw, Sparkles } from 'lucide-react';
import {
  DAILY_ADHKAR,
  DHIKR_CATEGORIES,
  DhikrCategoryId,
  DhikrItem,
} from '../data/dailyAdhkar';
import { toArabicDigits } from '../data/quranAudio';

function getTodayStorageKey(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `khatma_adhkar_counts_${y}-${m}-${d}`;
}

function getDefaultCategoryForHour(): DhikrCategoryId {
  const h = new Date().getHours();
  if (h >= 4 && h < 15) return 'morning';
  if (h >= 15 && h < 21) return 'evening';
  return 'sleep';
}

export const DailyAdhkarSection: React.FC = () => {
  const storageKey = useMemo(() => getTodayStorageKey(), []);
  const [activeCategory, setActiveCategory] = useState<DhikrCategoryId>(() =>
    getDefaultCategoryForHour()
  );
  const [counts, setCounts] = useState<Record<string, number>>(() => {
    try {
      const raw = localStorage.getItem(storageKey);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed === 'object') {
          return parsed as Record<string, number>;
        }
      }
    } catch {
      // ignore storage errors
    }
    return {};
  });

  useEffect(() => {
    try {
      localStorage.setItem(storageKey, JSON.stringify(counts));
    } catch {
      // ignore storage errors
    }
  }, [storageKey, counts]);

  const categoryItems = useMemo(
    () => DAILY_ADHKAR.filter((item) => item.category === activeCategory),
    [activeCategory]
  );

  const completedInCategory = useMemo(
    () =>
      categoryItems.filter(
        (item) => (counts[item.id] ?? 0) >= item.targetCount
      ).length,
    [categoryItems, counts]
  );

  const totalCompletedAll = useMemo(
    () =>
      DAILY_ADHKAR.filter((item) => (counts[item.id] ?? 0) >= item.targetCount)
        .length,
    [counts]
  );

  const hasAnyProgressInCategory = categoryItems.some(
    (item) => (counts[item.id] ?? 0) > 0
  );

  const handleIncrement = (item: DhikrItem) => {
    setCounts((prev) => {
      const current = prev[item.id] ?? 0;
      if (current >= item.targetCount) return prev;
      const next = current + 1;
      try {
        if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
          navigator.vibrate(next >= item.targetCount ? 25 : 10);
        }
      } catch {
        // ignore vibration errors
      }
      return { ...prev, [item.id]: next };
    });
  };

  const handleResetItem = (id: string) => {
    setCounts((prev) => {
      if (!prev[id]) return prev;
      const copy = { ...prev };
      delete copy[id];
      return copy;
    });
  };

  const handleResetCategory = () => {
    setCounts((prev) => {
      const copy = { ...prev };
      for (const item of categoryItems) {
        delete copy[item.id];
      }
      return copy;
    });
  };

  return (
    <section aria-label="الأذكار اليومية" className="space-y-3">
      {/* Section Header */}
      <div className="flex items-center justify-between gap-2">
        <div className="min-w-0">
          <div className="flex items-center gap-1.5">
            <Sparkles className="w-4 h-4 text-[#123D30] dark:text-[#D9B96E] shrink-0" />
            <h4 className="font-bold text-sm text-[#17201C] dark:text-[#F1EDE2]">
              الأذكار اليومية
            </h4>
          </div>
          <p className="text-[11px] text-[#5A6660] dark:text-[#9CB0A6] tabular-nums mt-0.5">
            مكتمل في القسم {toArabicDigits(completedInCategory)} /{' '}
            {toArabicDigits(categoryItems.length)} · إجمالي اليوم{' '}
            {toArabicDigits(totalCompletedAll)} / {toArabicDigits(DAILY_ADHKAR.length)}
          </p>
        </div>

        {hasAnyProgressInCategory && (
          <button
            type="button"
            onClick={handleResetCategory}
            className="inline-flex items-center gap-1 px-2.5 min-h-[38px] rounded-xl border border-[#EAE7DE] dark:border-[#24352D] bg-white dark:bg-[#15201B] hover:bg-[#F3EFE2] dark:hover:bg-[#1E2C25] text-[11px] font-semibold text-[#4B5852] dark:text-[#9CB0A6] whitespace-nowrap cursor-pointer shrink-0"
          >
            <RotateCcw className="w-3.5 h-3.5 shrink-0" />
            <span>تصفير القسم</span>
          </button>
        )}
      </div>

      {/* Category Filter Buttons */}
      <div className="flex items-center gap-1.5 overflow-x-auto thin-scroll pb-0.5">
        {DHIKR_CATEGORIES.map((cat) => {
          const active = cat.id === activeCategory;
          return (
            <button
              key={cat.id}
              type="button"
              onClick={() => setActiveCategory(cat.id)}
              className={`min-h-[40px] px-3 rounded-xl text-xs font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                active
                  ? 'bg-[#123D30] dark:bg-[#D9B96E] text-white dark:text-[#0E1512]'
                  : 'bg-white dark:bg-[#15201B] border border-[#EAE7DE] dark:border-[#24352D] text-[#4B5852] dark:text-[#9CB0A6] hover:border-[#123D30]/40 dark:hover:border-[#D9B96E]/50'
              }`}
            >
              {cat.label}
            </button>
          );
        })}
      </div>

      {/* Interactive Dhikr Cards */}
      <div className="space-y-2.5">
        {categoryItems.map((item) => {
          const currentCount = counts[item.id] ?? 0;
          const isDone = currentCount >= item.targetCount;
          const remaining = Math.max(0, item.targetCount - currentCount);
          const percent = Math.min(
            100,
            Math.round((currentCount / item.targetCount) * 100)
          );

          return (
            <div
              key={item.id}
              className={`rounded-[18px] border transition-colors overflow-hidden ${
                isDone
                  ? 'bg-[#F1F6F3] dark:bg-[#11221B] border-[#B8D4C5] dark:border-[#284D3D]'
                  : 'bg-white dark:bg-[#15201B] border-[#EAE7DE] dark:border-[#24352D]'
              }`}
            >
              <button
                type="button"
                onClick={() => handleIncrement(item)}
                disabled={isDone}
                className="w-full text-right p-4 pb-3 space-y-2.5 cursor-pointer active:scale-[0.99] transition-transform disabled:cursor-default"
              >
                {item.title && (
                  <p className="text-xs font-bold text-[#123D30] dark:text-[#E5C97B]">
                    {item.title}
                  </p>
                )}

                <p
                  className={`font-quran text-lg leading-[1.95] ${
                    isDone
                      ? 'text-[#3F574B] dark:text-[#A5BEB2]'
                      : 'text-[#17201C] dark:text-[#F1EDE2]'
                  }`}
                >
                  {item.text}
                </p>

                <p className="text-[11px] text-[#5A6660] dark:text-[#9CB0A6]">
                  {item.source}
                </p>
              </button>

              {/* Progress Line */}
              <div className="mx-4 rounded-full overflow-hidden bg-[#EFECE3] dark:bg-[#1E2C25] h-1.5">
                <svg
                  className={`w-full h-full block ${
                    isDone
                      ? 'text-[#1F6B4E] dark:text-[#D9B96E]'
                      : 'text-[#123D30] dark:text-[#D9B96E]'
                  }`}
                  viewBox="0 0 100 4"
                  preserveAspectRatio="none"
                  aria-hidden="true"
                >
                  <rect
                    x="0"
                    y="0"
                    width={percent}
                    height="4"
                    fill="currentColor"
                  />
                </svg>
              </div>

              {/* Interactive Counter Action Bar */}
              <div className="px-4 py-2.5 flex items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => handleIncrement(item)}
                  disabled={isDone}
                  className={`flex-1 min-h-[44px] px-3.5 rounded-xl text-xs font-bold flex items-center justify-between gap-2 transition-colors cursor-pointer disabled:cursor-default ${
                    isDone
                      ? 'bg-[#1F6B4E]/12 dark:bg-[#D9B96E]/15 text-[#123D30] dark:text-[#E5C97B]'
                      : 'bg-[#123D30] dark:bg-[#D9B96E] hover:bg-[#0D3025] dark:hover:bg-[#cca958] text-white dark:text-[#0E1512]'
                  }`}
                >
                  <span className="inline-flex items-center gap-1.5">
                    {isDone ? (
                      <>
                        <Check className="w-4 h-4 shrink-0" />
                        <span>تم إتمام الذكر</span>
                      </>
                    ) : (
                      <span>اضغط للتسبيح · متبقي {toArabicDigits(remaining)}</span>
                    )}
                  </span>
                  <span className="font-mono tabular-nums text-xs font-extrabold">
                    {toArabicDigits(currentCount)} / {toArabicDigits(item.targetCount)}
                  </span>
                </button>

                {currentCount > 0 && (
                  <button
                    type="button"
                    onClick={() => handleResetItem(item.id)}
                    aria-label="إعادة عداد هذا الذكر"
                    title="إعادة العداد للصفر"
                    className="min-w-[44px] min-h-[44px] rounded-xl border border-[#EAE7DE] dark:border-[#24352D] bg-[#F8F7F1] dark:bg-[#0E1512] hover:bg-[#ECE9DF] dark:hover:bg-[#1E2C25] text-[#5A6660] dark:text-[#9CB0A6] flex items-center justify-center cursor-pointer shrink-0"
                  >
                    <RotateCcw className="w-4 h-4" />
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
};
