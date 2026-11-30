import React, { useState } from 'react';
import {
  Bell,
  BellOff,
  Clock,
  LocateFixed,
  Loader2,
  MapPin,
  Pause,
  Play,
  RefreshCw,
  Search,
  Sunrise,
  Volume2,
} from 'lucide-react';
import {
  ADHAN_PRAYER_KEYS,
  AdhanPrayerKey,
  CITY_PRESETS,
  formatTime12Arabic,
  MUEZZIN_OPTIONS,
  NextPrayerInfo,
  PRAYER_LABELS,
  PrayerKey,
  PrayerTimesData,
} from '../data/prayerTimes';

import { NotificationPermissionState } from '../utils/adhanNotifications';

export interface AdhanPlayerControl {
  muezzinId: string;
  onChangeMuezzin: (id: string) => void;
  isPlaying: boolean;
  isLoading: boolean;
  error: string | null;
  autoAdhanEnabled: boolean;
  onToggleAutoAdhan: () => void;
  enabledPrayers: Record<AdhanPrayerKey, boolean>;
  onTogglePrayerAlert: (key: AdhanPrayerKey) => void;
  activeAdhanBanner: string | null;
  onDismissBanner: () => void;
  onTogglePlayAdhan: () => void;
  notificationPermission: NotificationPermissionState;
  onRequestNotificationPermission: () => Promise<void>;
  onTestAdhanNotification: () => Promise<void>;
}

interface PrayerAdhanPanelProps {
  prayerData: PrayerTimesData | null;
  loading: boolean;
  error: string | null;
  selectedPresetId: string;
  onSelectPreset: (presetId: string) => void;
  onSearchCustomCity: (city: string, country: string) => void;
  onUseGps: () => void;
  gpsBusy: boolean;
  onRetry: () => void;
  nextPrayer: NextPrayerInfo | null;
  adhanControl: AdhanPlayerControl;
  compact?: boolean;
}

const ALL_DISPLAY_KEYS: PrayerKey[] = [
  'Fajr',
  'Sunrise',
  'Dhuhr',
  'Asr',
  'Maghrib',
  'Isha',
];

export const PrayerAdhanPanel: React.FC<PrayerAdhanPanelProps> = ({
  prayerData,
  loading,
  error,
  selectedPresetId,
  onSelectPreset,
  onSearchCustomCity,
  onUseGps,
  gpsBusy,
  onRetry,
  nextPrayer,
  adhanControl,
  compact = false,
}) => {
  const [showCustomCity, setShowCustomCity] = useState(false);
  const [customCity, setCustomCity] = useState('');
  const [customCountry, setCustomCountry] = useState('');

  const activeMuezzin =
    MUEZZIN_OPTIONS.find((m) => m.id === adhanControl.muezzinId) ||
    MUEZZIN_OPTIONS[0];

  const handleCustomSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!customCity.trim()) return;
    onSearchCustomCity(customCity.trim(), customCountry.trim());
    setShowCustomCity(false);
  };

  return (
    <div className="w-full space-y-3 text-right">
      {/* Live Triggered Adhan Alert */}
      {adhanControl.activeAdhanBanner && (
        <div className="bg-[#D9B96E] text-[#123D30] rounded-xl px-3.5 py-2.5 flex items-center justify-between gap-2 shadow-sm">
          <div className="flex items-center gap-2 min-w-0">
            <Volume2 className="w-4 h-4 shrink-0 animate-pulse" />
            <span className="text-xs font-bold truncate">
              {adhanControl.activeAdhanBanner}
            </span>
          </div>
          <button
            type="button"
            onClick={adhanControl.onDismissBanner}
            className="px-2.5 py-1 rounded-lg bg-[#123D30] text-white text-[11px] font-bold shrink-0 cursor-pointer"
          >
            إيقاف الأذان
          </button>
        </div>
      )}

      {/* Top Location & Next Prayer Hero Card */}
      <div className="bg-[#123D30] dark:bg-[#0B241C] text-white rounded-2xl p-4 space-y-3 border border-transparent dark:border-[#24352D]">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="min-w-0 space-y-0.5">
            <div className="flex items-center gap-1.5 text-xs text-[#D9B96E] font-bold">
              <MapPin className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate">
                {prayerData?.locationLabel || 'جاري تحديد المدينة...'}
              </span>
            </div>
            {prayerData && (
              <p className="text-[11px] text-white/80">
                {prayerData.hijriDateText} · الساعة الآن{' '}
                <span className="font-bold tabular-nums">
                  {nextPrayer?.zoneClockArabic}
                </span>
              </p>
            )}
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={onUseGps}
              disabled={gpsBusy}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-[11px] font-semibold cursor-pointer disabled:opacity-50 whitespace-nowrap"
              title="تحديد الموقع تلقائياً (GPS)"
            >
              {gpsBusy ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <LocateFixed className="w-3.5 h-3.5" />
              )}
              <span>موقعي</span>
            </button>
            <button
              type="button"
              onClick={() => setShowCustomCity((v) => !v)}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-[11px] font-semibold cursor-pointer whitespace-nowrap"
            >
              <Search className="w-3.5 h-3.5" />
              <span>مدينة أخرى</span>
            </button>
          </div>
        </div>

        {/* City Selector & Optional Custom City Search */}
        <div className="flex flex-wrap items-center gap-2">
          <select
            value={selectedPresetId}
            onChange={(e) => onSelectPreset(e.target.value)}
            aria-label="اختر المدينة"
            className="flex-1 min-w-[180px] bg-white/10 text-white border border-white/20 rounded-xl px-3 py-1.5 text-xs font-semibold focus:outline-none"
          >
            {CITY_PRESETS.map((c) => (
              <option key={c.id} value={c.id} className="text-[#17201C] dark:text-[#F1EDE2] bg-white dark:bg-[#15201B]">
                {c.label}
              </option>
            ))}
            {selectedPresetId === 'custom' && (
              <option value="custom" className="text-[#17201C] dark:text-[#F1EDE2] bg-white dark:bg-[#15201B]">
                {prayerData?.locationLabel || 'مدينة مخصصة'}
              </option>
            )}
          </select>

          <button
            type="button"
            onClick={adhanControl.onToggleAutoAdhan}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold transition-colors cursor-pointer whitespace-nowrap ${
              adhanControl.autoAdhanEnabled
                ? 'bg-[#D9B96E] text-[#123D30]'
                : 'bg-white/10 text-white/85 hover:bg-white/20'
            }`}
          >
            {adhanControl.autoAdhanEnabled ? (
              <Bell className="w-3.5 h-3.5" />
            ) : (
              <BellOff className="w-3.5 h-3.5" />
            )}
            <span>
              {adhanControl.autoAdhanEnabled ? 'الأذان التلقائي مُفعَّل' : 'الأذان التلقائي متوقف'}
            </span>
          </button>
        </div>

        {showCustomCity && (
          <form
            onSubmit={handleCustomSubmit}
            className="bg-white/10 rounded-xl p-2.5 flex flex-wrap items-center gap-2"
          >
            <input
              type="text"
              value={customCity}
              onChange={(e) => setCustomCity(e.target.value)}
              placeholder="اسم المدينة (مثال: Mansoura)"
              className="flex-1 min-w-[130px] bg-white dark:bg-[#15201B] text-[#17201C] dark:text-[#F1EDE2] rounded-lg px-2.5 py-1.5 text-xs focus:outline-none"
            />
            <input
              type="text"
              value={customCountry}
              onChange={(e) => setCustomCountry(e.target.value)}
              placeholder="الدولة (مثال: Egypt)"
              className="flex-1 min-w-[110px] bg-white dark:bg-[#15201B] text-[#17201C] dark:text-[#F1EDE2] rounded-lg px-2.5 py-1.5 text-xs focus:outline-none"
            />
            <button
              type="submit"
              className="px-3 py-1.5 rounded-lg bg-[#D9B96E] text-[#123D30] text-xs font-bold cursor-pointer"
            >
              تحديث
            </button>
          </form>
        )}

        {/* Next Prayer Countdown + Muezzin Playback Bar */}
        {nextPrayer && (
          <div className="bg-white/10 rounded-xl p-3 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <div className="w-10 h-10 rounded-full bg-[#D9B96E]/20 border border-[#D9B96E]/50 flex items-center justify-center text-[#D9B96E] shrink-0">
                <Clock className="w-5 h-5" />
              </div>
              <div>
                <p className="text-[11px] text-white/80">
                  الصلاة القادمة: <strong className="text-white">{nextPrayer.nextLabel}</strong> ({nextPrayer.nextTimeFormatted})
                </p>
                <p className="text-lg sm:text-xl font-bold text-[#D9B96E] tabular-nums tracking-wide">
                  متبقي {nextPrayer.countdownArabic}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <select
                value={adhanControl.muezzinId}
                onChange={(e) => adhanControl.onChangeMuezzin(e.target.value)}
                aria-label="اختر صوت المؤذن"
                className="bg-white/15 text-white border border-white/20 rounded-lg px-2.5 py-1.5 text-xs font-semibold focus:outline-none max-w-[200px]"
              >
                {MUEZZIN_OPTIONS.map((m) => (
                  <option key={m.id} value={m.id} className="text-[#17201C] dark:text-[#F1EDE2] bg-white dark:bg-[#15201B]">
                    {m.name}
                  </option>
                ))}
              </select>

              <button
                type="button"
                onClick={adhanControl.onTogglePlayAdhan}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-[#D9B96E] hover:bg-[#cca958] text-[#123D30] text-xs font-bold cursor-pointer whitespace-nowrap"
              >
                {adhanControl.isLoading ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : adhanControl.isPlaying ? (
                  <Pause className="w-3.5 h-3.5" />
                ) : (
                  <Play className="w-3.5 h-3.5" />
                )}
                <span>{adhanControl.isPlaying ? 'إيقاف الأذان' : 'سماع الأذان'}</span>
              </button>
            </div>
          </div>
        )}

        {adhanControl.error && (
          <p className="text-[11px] text-[#FECACA]">{adhanControl.error}</p>
        )}

        {/* Mobile System Notification Controls */}
        <div className="bg-white/10 rounded-xl p-2.5 flex flex-wrap items-center justify-between gap-2">
          <div className="min-w-0 flex-1 space-y-0.5">
            <p className="text-xs font-bold text-white">
              {adhanControl.notificationPermission === 'granted'
                ? 'إشعارات الموبايل مُفعَّلة'
                : adhanControl.notificationPermission === 'denied'
                ? 'الإشعارات محظورة من المتصفح'
                : adhanControl.notificationPermission === 'unsupported'
                ? 'لإشعارات الآيفون ثبّت التطبيق أولاً'
                : 'تفعيل إشعارات الأذان على الموبايل'}
            </p>
            <p className="text-[11px] text-white/75 leading-relaxed">
              {adhanControl.notificationPermission === 'granted'
                ? 'سيظهر تنبيه الأذان على شاشة الهاتف أثناء عمل التطبيق أو بقائه نشطاً.'
                : adhanControl.notificationPermission === 'denied'
                ? 'اسمح بالإشعارات من إعدادات الموقع في المتصفح (أيقونة القفل بجانب العنوان).'
                : adhanControl.notificationPermission === 'unsupported'
                ? 'على آيفون، اختر «إضافة إلى الشاشة الرئيسية» لتفعيل تنبيهات الويب.'
                : 'اضغط لتفعيل ظهور إشعار الأذان وصوته تلقائياً عند دخول الوقت.'}
            </p>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            {adhanControl.notificationPermission === 'default' && (
              <button
                type="button"
                onClick={() => adhanControl.onRequestNotificationPermission()}
                className="min-h-[38px] px-3 rounded-lg bg-[#D9B96E] hover:bg-[#cca958] text-[#123D30] text-xs font-bold whitespace-nowrap cursor-pointer"
              >
                السماح بالإشعارات
              </button>
            )}
            {adhanControl.notificationPermission !== 'denied' &&
              adhanControl.notificationPermission !== 'unsupported' && (
                <button
                  type="button"
                  onClick={() => adhanControl.onTestAdhanNotification()}
                  className="min-h-[38px] px-3 rounded-lg bg-white/15 hover:bg-white/25 text-white text-xs font-semibold whitespace-nowrap cursor-pointer"
                >
                  تجربة الإشعار
                </button>
              )}
          </div>
        </div>
      </div>

      {/* Prayer Times Grid / List */}
      {loading ? (
        <div className="bg-[#FFFCF4] dark:bg-[#15201B] border border-[#EAE2CB] dark:border-[#24352D] rounded-2xl p-8 flex flex-col items-center justify-center gap-2 text-[#123D30] dark:text-[#D9B96E]">
          <Loader2 className="w-5 h-5 animate-spin" />
          <span className="text-xs font-semibold">جاري تحميل مواقيت الصلاة...</span>
        </div>
      ) : error ? (
        <div className="bg-[#FFFCF4] dark:bg-[#15201B] border border-[#EAE2CB] dark:border-[#24352D] rounded-2xl p-6 text-center space-y-2">
          <p className="text-xs font-semibold text-[#B91C1C] dark:text-[#FCA5A5]">{error}</p>
          <button
            type="button"
            onClick={onRetry}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#123D30] dark:bg-[#D9B96E] text-white dark:text-[#0E1512] text-xs font-semibold cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>إعادة المحاولة</span>
          </button>
        </div>
      ) : (
        prayerData && (
          <div className="space-y-2">
            <div
              className={`grid gap-2 ${
                compact ? 'grid-cols-2' : 'grid-cols-2 sm:grid-cols-3 lg:grid-cols-6'
              }`}
            >
              {ALL_DISPLAY_KEYS.map((key) => {
                const isNext = nextPrayer?.nextKey === key;
                const isAdhanPrayer = (ADHAN_PRAYER_KEYS as string[]).includes(key);
                const alertOn = isAdhanPrayer
                  ? adhanControl.enabledPrayers[key as AdhanPrayerKey]
                  : false;

                return (
                  <div
                    key={key}
                    className={`rounded-xl p-3 border transition-colors flex flex-col justify-between gap-2 ${
                      isNext
                        ? 'bg-[#F4E7C1] dark:bg-[#2A2414] border-[#D9B96E] dark:border-[#C9A44C] text-[#123D30] dark:text-[#F4DC96]'
                        : 'bg-[#FFFCF4] dark:bg-[#15201B] border-[#E5E2D8] dark:border-[#24352D] text-[#17201C] dark:text-[#F1EDE2]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-1">
                      <span className="text-xs font-bold flex items-center gap-1">
                        {key === 'Sunrise' && (
                          <Sunrise className="w-3.5 h-3.5 text-[#9A6B16] dark:text-[#D9B96E]" />
                        )}
                        {PRAYER_LABELS[key]}
                      </span>
                      {isAdhanPrayer ? (
                        <button
                          type="button"
                          onClick={() =>
                            adhanControl.onTogglePrayerAlert(key as AdhanPrayerKey)
                          }
                          title={
                            alertOn
                              ? `إيقاف أذان ${PRAYER_LABELS[key]}`
                              : `تفعيل أذان ${PRAYER_LABELS[key]}`
                          }
                          aria-label={`تنبيه أذان ${PRAYER_LABELS[key]}`}
                          className={`w-6 h-6 rounded-full flex items-center justify-center cursor-pointer ${
                            alertOn
                              ? 'bg-[#123D30] dark:bg-[#D9B96E] text-white dark:text-[#0E1512]'
                              : 'bg-black/5 dark:bg-white/10 text-[#5A6660] dark:text-[#9CB0A6]'
                          }`}
                        >
                          {alertOn ? (
                            <Bell className="w-3 h-3" />
                          ) : (
                            <BellOff className="w-3 h-3" />
                          )}
                        </button>
                      ) : (
                        <span className="text-[10px] text-[#5A6660] dark:text-[#9CB0A6]">إشراق</span>
                      )}
                    </div>

                    <div className="flex items-baseline justify-between gap-1">
                      <span className="text-base font-bold tabular-nums">
                        {formatTime12Arabic(prayerData.timings[key])}
                      </span>
                      {isNext && (
                        <span className="text-[10px] font-bold text-[#123D30] dark:text-[#D9B96E]">
                          القادمة
                        </span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 px-1 text-[11px] text-[#5A6660] dark:text-[#9CB0A6]">
              <span>المؤذن المختار: {activeMuezzin.name}</span>
              <span>طريقة الحساب: {prayerData.methodName}</span>
            </div>
          </div>
        )
      )}
    </div>
  );
};
