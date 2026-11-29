import { useEffect, useMemo, useRef, useState } from 'react';
import {
  KhatmaPhonePreview,
  KhatmaTab,
  PreviewMode,
} from './components/KhatmaPhonePreview';
import {
  ShaarawyPlayerControl,
  TafsirAndShaarawyView,
} from './components/TafsirAndShaarawyView';
import {
  AdhanPlayerControl,
  PrayerAdhanPanel,
} from './components/PrayerAdhanPanel';
import { FindingsSection } from './components/FindingsSection';
import { FixedCodePanel } from './components/FixedCodePanel';
import { FileInspector } from './components/FileInspector';
import { ArchitectureChecklist } from './components/ArchitectureChecklist';
import { FIXED_FILES } from './data/fixedFiles';
import {
  getShaarawyEpisodeUrl,
  SHAARAWY_EPISODES,
  ShaarawyEpisode,
} from './data/shaarawyEpisodes';
import {
  ADHAN_PRAYER_KEYS,
  AdhanPrayerKey,
  CITY_PRESETS,
  fetchPrayerTimesByCity,
  fetchPrayerTimesByCoords,
  getNextPrayerInfo,
  MUEZZIN_OPTIONS,
  PRAYER_LABELS,
  PrayerTimesData,
} from './data/prayerTimes';

const FINDING_TO_FIXED_FILE: Record<string, string> = {
  'tx-collection-get': 'fix-group-repo',
  'rules-vs-client-assign': 'fix-functions',
  'private-group-bypass': 'fix-rules',
  'auth-gate-missing': 'fix-app',
  'dead-batch-and-juz-id': 'fix-group-repo',
  'static-screens-unwired': 'fix-groups-screen',
  'strengths-rtl-quran-safety': 'fix-quran-screen',
};

export default function App() {
  const [activeTab, setActiveTab] = useState<KhatmaTab>('quran');
  const [previewMode, setPreviewMode] = useState<PreviewMode>('enhanced');
  const [selectedFixedId, setSelectedFixedId] = useState<string>(FIXED_FILES[3].id);
  const [surahNumber, setSurahNumber] = useState(1);
  const [activeAyah, setActiveAyah] = useState(1);

  // Coordinated Sheikh Al-Shaarawy Audio State (1,117 Episodes)
  const [shaarawyEpisode, setShaarawyEpisode] = useState<ShaarawyEpisode>(
    SHAARAWY_EPISODES[4] || SHAARAWY_EPISODES[0]
  );
  const [shaarawyPlaying, setShaarawyPlaying] = useState(false);
  const [shaarawyLoading, setShaarawyLoading] = useState(false);
  const [shaarawyError, setShaarawyError] = useState<string | null>(null);
  const [shaarawyTime, setShaarawyTime] = useState(0);
  const [shaarawyDuration, setShaarawyDuration] = useState(0);
  const [shaarawyRate, setShaarawyRate] = useState(1);
  const [quranPauseSignal, setQuranPauseSignal] = useState(0);

  // Prayer Times & Adhan State
  const [selectedPresetId, setSelectedPresetId] = useState<string>('cairo');
  const [prayerData, setPrayerData] = useState<PrayerTimesData | null>(null);
  const [prayerLoading, setPrayerLoading] = useState<boolean>(true);
  const [prayerError, setPrayerError] = useState<string | null>(null);
  const [prayerReloadSeed, setPrayerReloadSeed] = useState(0);
  const [gpsBusy, setGpsBusy] = useState(false);
  const [nowDate, setNowDate] = useState<Date>(() => new Date());

  const [muezzinId, setMuezzinId] = useState<string>(MUEZZIN_OPTIONS[0].id);
  const [adhanPlaying, setAdhanPlaying] = useState(false);
  const [adhanLoading, setAdhanLoading] = useState(false);
  const [adhanError, setAdhanError] = useState<string | null>(null);
  const [autoAdhanEnabled, setAutoAdhanEnabled] = useState(true);
  const [enabledPrayers, setEnabledPrayers] = useState<
    Record<AdhanPrayerKey, boolean>
  >({
    Fajr: true,
    Dhuhr: true,
    Asr: true,
    Maghrib: true,
    Isha: true,
  });
  const [activeAdhanBanner, setActiveAdhanBanner] = useState<string | null>(null);

  const shaarawyAudioRef = useRef<HTMLAudioElement | null>(null);
  const lastShaarawyUrlRef = useRef<string>('');
  const adhanAudioRef = useRef<HTMLAudioElement | null>(null);
  const lastAdhanUrlRef = useRef<string>('');
  const lastAutoTriggeredRef = useRef<string>('');
  const phoneSectionRef = useRef<HTMLDivElement>(null);
  const fixedCodeRef = useRef<HTMLDivElement>(null);
  const tafsirSectionRef = useRef<HTMLElement>(null);
  const prayerSectionRef = useRef<HTMLElement>(null);

  // 1-second clock tick for live prayer countdown & auto-Adhan
  useEffect(() => {
    const id = window.setInterval(() => setNowDate(new Date()), 1000);
    return () => window.clearInterval(id);
  }, []);

  // Load prayer times when preset changes
  useEffect(() => {
    if (selectedPresetId === 'custom') return;
    const preset =
      CITY_PRESETS.find((c) => c.id === selectedPresetId) || CITY_PRESETS[0];
    let cancelled = false;
    setPrayerLoading(true);
    setPrayerError(null);

    fetchPrayerTimesByCity(
      preset.city,
      preset.country,
      preset.method,
      preset.label
    )
      .then((data) => {
        if (cancelled) return;
        setPrayerData(data);
        setPrayerLoading(false);
      })
      .catch((err) => {
        if (cancelled) return;
        setPrayerError(
          err instanceof Error ? err.message : 'تعذر تحميل مواقيت الصلاة.'
        );
        setPrayerLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [selectedPresetId, prayerReloadSeed]);

  const nextPrayer = useMemo(() => {
    if (!prayerData) return null;
    return getNextPrayerInfo(prayerData, nowDate);
  }, [prayerData, nowDate]);

  // Automatic Adhan trigger at exact prayer minute
  useEffect(() => {
    if (!autoAdhanEnabled || !prayerData || !nextPrayer) return;
    if (nextPrayer.currentSecond !== 0) return;

    for (const key of ADHAN_PRAYER_KEYS) {
      if (enabledPrayers[key] && prayerData.timings[key] === nextPrayer.currentHHMM) {
        const triggerStamp = `${prayerData.gregorianDate}:${key}:${nextPrayer.currentHHMM}`;
        if (lastAutoTriggeredRef.current !== triggerStamp) {
          lastAutoTriggeredRef.current = triggerStamp;
          setActiveAdhanBanner(
            `حان الآن موعد أذان ${PRAYER_LABELS[key]} (${prayerData.locationLabel})`
          );
          setAdhanPlaying(true);
        }
        break;
      }
    }
  }, [autoAdhanEnabled, prayerData, nextPrayer, enabledPrayers]);

  // Coordinated Sheikh Al-Shaarawy Audio Effect
  useEffect(() => {
    const audio = shaarawyAudioRef.current;
    if (!audio) return;
    const nextUrl = getShaarawyEpisodeUrl(shaarawyEpisode.ep);
    audio.playbackRate = shaarawyRate;

    if (lastShaarawyUrlRef.current !== nextUrl) {
      lastShaarawyUrlRef.current = nextUrl;
      audio.src = nextUrl;
      setShaarawyTime(0);
      setShaarawyDuration(shaarawyEpisode.durationSec);
      setShaarawyError(null);
    }

    if (shaarawyPlaying) {
      setQuranPauseSignal((n) => n + 1);
      setAdhanPlaying(false);
      setShaarawyLoading(true);
      audio
        .play()
        .then(() => {
          setShaarawyLoading(false);
        })
        .catch(() => {
          setShaarawyLoading(false);
          setShaarawyPlaying(false);
        });
    } else {
      audio.pause();
      setShaarawyLoading(false);
    }
  }, [shaarawyEpisode, shaarawyPlaying, shaarawyRate]);

  // Coordinated Adhan Audio Effect
  useEffect(() => {
    const audio = adhanAudioRef.current;
    if (!audio) return;
    const muezzin =
      MUEZZIN_OPTIONS.find((m) => m.id === muezzinId) || MUEZZIN_OPTIONS[0];
    if (lastAdhanUrlRef.current !== muezzin.url) {
      lastAdhanUrlRef.current = muezzin.url;
      audio.src = muezzin.url;
      setAdhanError(null);
    }

    if (adhanPlaying) {
      setQuranPauseSignal((n) => n + 1);
      setShaarawyPlaying(false);
      setAdhanLoading(true);
      audio
        .play()
        .then(() => {
          setAdhanLoading(false);
        })
        .catch(() => {
          setAdhanLoading(false);
          setAdhanPlaying(false);
        });
    } else {
      audio.pause();
      setAdhanLoading(false);
    }
  }, [adhanPlaying, muezzinId]);

  const handleChangeSurahAyah = (surah: number, ayah: number) => {
    setSurahNumber(surah);
    setActiveAyah(Math.max(1, ayah));
  };

  const handleSearchCustomCity = (city: string, country: string) => {
    setSelectedPresetId('custom');
    setPrayerLoading(true);
    setPrayerError(null);
    fetchPrayerTimesByCity(city, country, 5)
      .then((data) => {
        setPrayerData(data);
        setPrayerLoading(false);
      })
      .catch((err) => {
        setPrayerError(
          err instanceof Error ? err.message : 'تعذر العثور على هذه المدينة.'
        );
        setPrayerLoading(false);
      });
  };

  const handleUseGps = () => {
    if (!navigator.geolocation) {
      setPrayerError('المتصفح لا يدعم تحديد الموقع الجغرافي.');
      return;
    }
    setGpsBusy(true);
    setPrayerError(null);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setSelectedPresetId('custom');
        fetchPrayerTimesByCoords(pos.coords.latitude, pos.coords.longitude, 5)
          .then((data) => {
            setPrayerData(data);
            setGpsBusy(false);
            setPrayerLoading(false);
          })
          .catch(() => {
            setGpsBusy(false);
            setPrayerError('تعذر جلب مواقيت الصلاة لإحداثيات موقعك.');
          });
      },
      () => {
        setGpsBusy(false);
        setPrayerError('يرجى السماح بالوصول للموقع أو اختيار المدينة من القائمة.');
      },
      { timeout: 10000 }
    );
  };

  const shaarawyPlayer: ShaarawyPlayerControl = {
    currentEpisode: shaarawyEpisode,
    isPlaying: shaarawyPlaying,
    isLoading: shaarawyLoading,
    error: shaarawyError,
    currentTime: shaarawyTime,
    duration: shaarawyDuration,
    playbackRate: shaarawyRate,
    onPlayEpisode: (ep) => {
      setShaarawyEpisode(ep);
      setShaarawyPlaying(true);
    },
    onTogglePlay: () => setShaarawyPlaying((p) => !p),
    onSeek: (sec) => {
      const audio = shaarawyAudioRef.current;
      if (audio && Number.isFinite(sec)) {
        audio.currentTime = sec;
        setShaarawyTime(sec);
      }
    },
    onCycleRate: () => {
      const rates = [1, 1.25, 1.5];
      const idx = rates.indexOf(shaarawyRate);
      setShaarawyRate(rates[(idx + 1) % rates.length]);
    },
  };

  const adhanControl: AdhanPlayerControl = {
    muezzinId,
    onChangeMuezzin: setMuezzinId,
    isPlaying: adhanPlaying,
    isLoading: adhanLoading,
    error: adhanError,
    autoAdhanEnabled,
    onToggleAutoAdhan: () => setAutoAdhanEnabled((v) => !v),
    enabledPrayers,
    onTogglePrayerAlert: (key) =>
      setEnabledPrayers((prev) => ({ ...prev, [key]: !prev[key] })),
    activeAdhanBanner,
    onDismissBanner: () => {
      setActiveAdhanBanner(null);
      setAdhanPlaying(false);
    },
    onTogglePlayAdhan: () => setAdhanPlaying((p) => !p),
  };

  const prayerProps = {
    prayerData,
    loading: prayerLoading,
    error: prayerError,
    selectedPresetId,
    onSelectPreset: setSelectedPresetId,
    onSearchCustomCity: handleSearchCustomCity,
    onUseGps: handleUseGps,
    gpsBusy,
    onRetry: () => setPrayerReloadSeed((s) => s + 1),
    nextPrayer,
    adhanControl,
  };

  const handleFocusAppTab = (tab: KhatmaTab) => {
    setActiveTab(tab);
    phoneSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  };

  const handleViewFixedFile = (findingId: string) => {
    const targetFileId = FINDING_TO_FIXED_FILE[findingId] || FIXED_FILES[0].id;
    setSelectedFixedId(targetFileId);
    fixedCodeRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F6F5F0] text-[#17201C]">
      {/* Shared Sheikh Al-Shaarawy Audio Element */}
      <audio
        ref={shaarawyAudioRef}
        preload="none"
        onTimeUpdate={(e) => setShaarawyTime(e.currentTarget.currentTime)}
        onLoadedMetadata={(e) => {
          if (Number.isFinite(e.currentTarget.duration)) {
            setShaarawyDuration(e.currentTarget.duration);
          }
        }}
        onCanPlay={() => setShaarawyLoading(false)}
        onEnded={() => {
          const next = SHAARAWY_EPISODES[shaarawyEpisode.ep];
          if (next) {
            setShaarawyEpisode(next);
          } else {
            setShaarawyPlaying(false);
          }
        }}
        onError={() => {
          setShaarawyLoading(false);
          setShaarawyPlaying(false);
          setShaarawyError('تعذر تشغيل هذه الحلقة حالياً، حاول مرة أخرى.');
        }}
      />

      {/* Shared Adhan Audio Element */}
      <audio
        ref={adhanAudioRef}
        preload="none"
        onCanPlay={() => setAdhanLoading(false)}
        onEnded={() => {
          setAdhanPlaying(false);
          setActiveAdhanBanner(null);
        }}
        onError={() => {
          setAdhanLoading(false);
          setAdhanPlaying(false);
          setAdhanError('تعذر تشغيل صوت الأذان حالياً، حاول اختيار مؤذن آخر.');
        }}
      />

      {/* Top Bar: 3-zone contract */}
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-sm border-b border-[#E5E2D8]">
        <div className="max-w-[1360px] mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-6">
          <a
            href="#top"
            className="text-lg font-bold text-[#123D30] whitespace-nowrap shrink-0"
          >
            ختمة | KHATMA
          </a>

          <nav className="hidden md:flex items-center gap-5 text-sm font-medium text-[#4B5852]">
            <a
              href="#prayer-adhan"
              className="hover:text-[#123D30] hover:underline underline-offset-4 whitespace-nowrap shrink-0"
            >
              مواقيت الصلاة والأذان
            </a>
            <a
              href="#tafsir-shaarawy"
              className="hover:text-[#123D30] hover:underline underline-offset-4 whitespace-nowrap shrink-0"
            >
              الشعراوي والتفسير
            </a>
            <a
              href="#fixed-code"
              className="hover:text-[#123D30] hover:underline underline-offset-4 whitespace-nowrap shrink-0"
            >
              الملفات المُصحَّحة
            </a>
            <a
              href="#findings"
              className="hover:text-[#123D30] hover:underline underline-offset-4 whitespace-nowrap shrink-0"
            >
              نتائج المراجعة
            </a>
            <a
              href="#checklist"
              className="hover:text-[#123D30] hover:underline underline-offset-4 whitespace-nowrap shrink-0"
            >
              خطة الإطلاق
            </a>
          </nav>

          <button
            type="button"
            onClick={() =>
              prayerSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
            }
            className="px-4 py-2 rounded-lg bg-[#123D30] hover:bg-[#0D3025] text-white text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            مواقيت الصلاة والأذان
          </button>
        </div>
      </header>

      <main id="top" className="flex-1 max-w-[1360px] w-full mx-auto px-4 sm:px-6 py-8 space-y-8">
        {/* Executive Review Intro + Factual Summary Strip */}
        <section className="space-y-6">
          <div className="max-w-3xl space-y-2.5">
            <p className="text-xs font-semibold text-[#15803D]">
              تطبيق إسلامي متكامل <span aria-hidden="true">·</span> Flutter &amp; Cloud Firestore
            </p>
            <h1 className="text-2xl sm:text-3xl font-bold text-[#17201C] leading-snug text-balance">
              ختمة: المصحف الإلكتروني، التفسير والشعراوي، ومواقيت الصلاة والأذان
            </h1>
            <p className="text-sm sm:text-base text-[#3F4A45] leading-relaxed">
              يضم مواقيت الصلاة الحية حسب المدينة أو الموقع الجغرافي مع تنبيه الأذان بـ ٨ أصوات
              للمؤذنين، والمصحف الإلكتروني بالإشارة على الآية وتلاوة عدة شيوخ، وحلقات الشعراوي (١١١٧ حلقة).
            </p>
          </div>

          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white border border-[#E5E2D8] rounded-2xl p-4">
              <p className="text-xs text-[#5A6660]">الصلاة القادمة</p>
              <p className="text-xl sm:text-2xl font-bold text-[#123D30] tabular-nums mt-1">
                {nextPrayer ? `${nextPrayer.nextLabel} · ${nextPrayer.nextTimeFormatted}` : '...'}
              </p>
              <p className="text-xs text-[#4B5852] mt-1 tabular-nums">
                {nextPrayer ? `متبقي ${nextPrayer.countdownArabic}` : 'جاري التحميل'}
              </p>
            </div>
            <div className="bg-white border border-[#E5E2D8] rounded-2xl p-4">
              <p className="text-xs text-[#5A6660]">حلقات الشيخ الشعراوي</p>
              <p className="text-2xl font-bold text-[#123D30] tabular-nums mt-1">1,117</p>
              <p className="text-xs text-[#4B5852] mt-1">مفهرسة بالسورة والآية</p>
            </div>
            <div className="bg-white border border-[#E5E2D8] rounded-2xl p-4">
              <p className="text-xs text-[#5A6660]">كتب التفسير المعتمدة</p>
              <p className="text-2xl font-bold text-[#15803D] tabular-nums mt-1">9</p>
              <p className="text-xs text-[#4B5852] mt-1">ابن كثير · السعدي · القرطبي · الميسر...</p>
            </div>
            <div className="bg-white border border-[#E5E2D8] rounded-2xl p-4">
              <p className="text-xs text-[#5A6660]">ملفات الكود المُصحَّحة</p>
              <p className="text-2xl font-bold text-[#123D30] tabular-nums mt-1">
                {FIXED_FILES.length}
              </p>
              <p className="text-xs text-[#4B5852] mt-1">Dart · Rules · Cloud Functions</p>
            </div>
          </div>
        </section>

        {/* Prayer Times & Adhan Section */}
        <section
          id="prayer-adhan"
          ref={prayerSectionRef}
          className="bg-white border border-[#D9B96E] rounded-2xl p-5 sm:p-6 space-y-4 shadow-xs"
        >
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#EFECE3] pb-3.5">
            <div>
              <h2 className="text-lg sm:text-xl font-bold text-[#123D30]">
                مواقيت الصلاة والأذان
              </h2>
              <p className="text-xs sm:text-sm text-[#4B5852] mt-0.5">
                عد تنازلي حي للصلاة القادمة مع إمكانية اختيار المدينة أو GPS وتشغيل الأذان تلقائياً بصوت الحرم المكي أو المدني أو كبار المؤذنين.
              </p>
            </div>
          </div>

          <PrayerAdhanPanel {...prayerProps} />
        </section>

        {/* Dedicated Sheikh Al-Shaarawy (1,117 Episodes) & Quran Tafsir Studio */}
        <section
          id="tafsir-shaarawy"
          ref={tafsirSectionRef}
          className="bg-white border border-[#D9B96E] rounded-2xl p-5 sm:p-6 space-y-4 shadow-xs"
        >
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#EFECE3] pb-4">
            <div>
              <h2 className="text-lg sm:text-xl font-bold text-[#123D30]">
                حلقات الشيخ الشعراوي (١١١٧ حلقة) وتفسير القرآن الكريم
              </h2>
              <p className="text-xs sm:text-sm text-[#4B5852] mt-1">
                استمع إلى جميع خواطر الشيخ محمد متولي الشعراوي حسب السورة والآية، واقرأ التفسير
                من ٩ كتب معتمدة متزامنة مع المصحف الإلكتروني.
              </p>
            </div>
            <button
              type="button"
              onClick={() => handleFocusAppTab('quran')}
              className="px-3.5 py-2 rounded-xl bg-[#E4EFE8] hover:bg-[#D5E7DC] text-[#123D30] text-xs font-bold cursor-pointer whitespace-nowrap"
            >
              عرض في محاكي الهاتف
            </button>
          </div>

          <TafsirAndShaarawyView
            surahNumber={surahNumber}
            activeAyah={activeAyah}
            onChangeSurahAyah={handleChangeSurahAyah}
            shaarawyPlayer={shaarawyPlayer}
          />
        </section>

        {/* Main 2-Column Workspace: Fixed Code + Audit Details + Live Interactive Phone */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Interactive Mobile Display */}
          <aside
            ref={phoneSectionRef}
            className="lg:col-span-5 xl:col-span-4 lg:sticky lg:top-24 order-1 lg:order-2"
          >
            <div className="space-y-3">
              <div className="text-center lg:text-right">
                <h2 className="text-base font-bold text-[#17201C]">العرض التفاعلي للتطبيق</h2>
                <p className="text-xs text-[#4B5852] mt-0.5">
                  المصحف الإلكتروني، مواقيت الصلاة والأذان، التفسير، ١١١٧ حلقة للشعراوي، ومجموعات الختمة.
                </p>
              </div>
              <KhatmaPhonePreview
                activeTab={activeTab}
                onTabChange={setActiveTab}
                previewMode={previewMode}
                onPreviewModeChange={setPreviewMode}
                surahNumber={surahNumber}
                activeAyah={activeAyah}
                onChangeSurahAyah={handleChangeSurahAyah}
                shaarawyPlayer={shaarawyPlayer}
                onQuranAudioPlay={() => {
                  setShaarawyPlaying(false);
                  setAdhanPlaying(false);
                }}
                quranPauseSignal={quranPauseSignal}
                prayerProps={prayerProps}
              />
            </div>
          </aside>

          {/* Corrected Code & Review Column */}
          <div className="lg:col-span-7 xl:col-span-8 space-y-10 order-2 lg:order-1">
            <div ref={fixedCodeRef}>
              <FixedCodePanel
                selectedFileId={selectedFixedId}
                onSelectFileId={setSelectedFixedId}
              />
            </div>
            <FindingsSection
              onFocusAppTab={handleFocusAppTab}
              onViewFixedFile={handleViewFixedFile}
            />
            <FileInspector />
            <ArchitectureChecklist />
          </div>
        </div>
      </main>

      <footer className="border-t border-[#E5E2D8] bg-white mt-12">
        <div className="max-w-[1360px] mx-auto px-4 sm:px-6 py-5 flex flex-wrap items-center justify-between gap-4 text-xs text-[#5A6660]">
          <span className="font-semibold text-[#123D30]">
            © ٢٠٢٦ تطبيق ختمة (KHATMA) · جميع الحقوق محفوظة — محمد كرم
          </span>
          <span>تطبيق إسلامي متكامل · المصحف · التفسير والشعراوي · مواقيت الصلاة والأذان</span>
        </div>
      </footer>
    </div>
  );
}
