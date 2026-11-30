import { useEffect, useMemo, useRef, useState } from 'react';
import { onAuthStateChanged, User } from 'firebase/auth';
import {
  KhatmaPhonePreview,
  KhatmaTab,
  PreviewMode,
} from './components/KhatmaPhonePreview';
import { ShaarawyPlayerControl } from './components/TafsirAndShaarawyView';
import { AdhanPlayerControl } from './components/PrayerAdhanPanel';
import { OfflineIndicator } from './components/PWAInstallButton';
import {
  auth,
  completeGoogleRedirectSignIn,
  signInWithGoogle,
  signOutUser,
} from './firebase';
import { ensureUserDocs } from './services/khatmaFirebase';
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
import {
  getNotificationPermissionState,
  NotificationPermissionState,
  requestAdhanNotificationPermission,
  showAdhanSystemNotification,
  unlockAdhanAudio,
} from './utils/adhanNotifications';

const DEFAULT_ENABLED_PRAYERS: Record<AdhanPrayerKey, boolean> = {
  Fajr: true,
  Dhuhr: true,
  Asr: true,
  Maghrib: true,
  Isha: true,
};

export default function App() {
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [activeTab, setActiveTab] = useState<KhatmaTab>('quran');
  const [previewMode, setPreviewMode] = useState<PreviewMode>('enhanced');
  const [surahNumber, setSurahNumber] = useState(1);
  const [activeAyah, setActiveAyah] = useState(1);

  useEffect(() => {
    completeGoogleRedirectSignIn().catch((err) => {
      console.error('Google redirect sign-in error:', err);
    });
    const unsub = onAuthStateChanged(auth, async (user) => {
      setFirebaseUser(user);
      if (user) {
        try {
          await ensureUserDocs(user);
        } catch (err) {
          console.error('Firebase profile sync failed:', err);
        }
      }
    });
    return () => unsub();
  }, []);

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
  const [selectedPresetId, setSelectedPresetId] = useState<string>(() => {
    try {
      return localStorage.getItem('khatma_prayer_city') || 'cairo';
    } catch {
      return 'cairo';
    }
  });
  const [prayerData, setPrayerData] = useState<PrayerTimesData | null>(null);
  const [prayerLoading, setPrayerLoading] = useState<boolean>(true);
  const [prayerError, setPrayerError] = useState<string | null>(null);
  const [prayerReloadSeed, setPrayerReloadSeed] = useState(0);
  const [gpsBusy, setGpsBusy] = useState(false);
  const [nowDate, setNowDate] = useState<Date>(() => new Date());

  const [muezzinId, setMuezzinId] = useState<string>(() => {
    try {
      return localStorage.getItem('khatma_adhan_muezzin') || MUEZZIN_OPTIONS[0].id;
    } catch {
      return MUEZZIN_OPTIONS[0].id;
    }
  });
  const [adhanPlaying, setAdhanPlaying] = useState(false);
  const [adhanLoading, setAdhanLoading] = useState(false);
  const [adhanError, setAdhanError] = useState<string | null>(null);
  const [autoAdhanEnabled, setAutoAdhanEnabled] = useState<boolean>(() => {
    try {
      const saved = localStorage.getItem('khatma_adhan_auto');
      return saved === null ? true : saved === 'true';
    } catch {
      return true;
    }
  });
  const [enabledPrayers, setEnabledPrayers] = useState<
    Record<AdhanPrayerKey, boolean>
  >(() => {
    try {
      const raw = localStorage.getItem('khatma_adhan_prayers');
      if (raw) {
        return { ...DEFAULT_ENABLED_PRAYERS, ...JSON.parse(raw) };
      }
    } catch {
      // ignore storage errors
    }
    return DEFAULT_ENABLED_PRAYERS;
  });
  const [activeAdhanBanner, setActiveAdhanBanner] = useState<string | null>(null);
  const [notificationPermission, setNotificationPermission] =
    useState<NotificationPermissionState>(() => getNotificationPermissionState());

  const shaarawyAudioRef = useRef<HTMLAudioElement | null>(null);
  const lastShaarawyUrlRef = useRef<string>('');
  const adhanAudioRef = useRef<HTMLAudioElement | null>(null);
  const lastAdhanUrlRef = useRef<string>('');
  const audioUnlockedRef = useRef<boolean>(false);
  const lastAutoTriggeredRef = useRef<string>(
    (() => {
      try {
        return localStorage.getItem('khatma_last_adhan_stamp') || '';
      } catch {
        return '';
      }
    })()
  );

  // Persist prayer & Adhan preferences
  useEffect(() => {
    try {
      localStorage.setItem('khatma_prayer_city', selectedPresetId);
      localStorage.setItem('khatma_adhan_muezzin', muezzinId);
      localStorage.setItem('khatma_adhan_auto', String(autoAdhanEnabled));
      localStorage.setItem('khatma_adhan_prayers', JSON.stringify(enabledPrayers));
    } catch {
      // ignore storage errors
    }
  }, [selectedPresetId, muezzinId, autoAdhanEnabled, enabledPrayers]);

  // 1-second clock tick + immediate wake-up check on tab visibility/focus
  useEffect(() => {
    const refreshClock = () => {
      setNowDate(new Date());
      setNotificationPermission(getNotificationPermissionState());
    };
    const id = window.setInterval(refreshClock, 1000);
    const onVisible = () => {
      if (document.visibilityState === 'visible') {
        refreshClock();
      }
    };
    document.addEventListener('visibilitychange', onVisible);
    window.addEventListener('focus', refreshClock);
    return () => {
      window.clearInterval(id);
      document.removeEventListener('visibilitychange', onVisible);
      window.removeEventListener('focus', refreshClock);
    };
  }, []);

  // Unlock mobile audio element on first user interaction in the session
  useEffect(() => {
    if (!autoAdhanEnabled || audioUnlockedRef.current) return;
    const handleFirstGesture = () => {
      if (audioUnlockedRef.current) return;
      audioUnlockedRef.current = true;
      unlockAdhanAudio(adhanAudioRef.current);
    };
    window.addEventListener('pointerdown', handleFirstGesture, { once: true, passive: true });
    return () => {
      window.removeEventListener('pointerdown', handleFirstGesture);
    };
  }, [autoAdhanEnabled]);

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

  // Automatic Adhan trigger at prayer minute (tolerant of mobile background timer throttling)
  useEffect(() => {
    if (!autoAdhanEnabled || !prayerData || !nextPrayer) return;

    for (const key of ADHAN_PRAYER_KEYS) {
      if (enabledPrayers[key] && prayerData.timings[key] === nextPrayer.currentHHMM) {
        const triggerStamp = `${prayerData.gregorianDate}:${key}:${nextPrayer.currentHHMM}`;
        if (lastAutoTriggeredRef.current !== triggerStamp) {
          lastAutoTriggeredRef.current = triggerStamp;
          try {
            localStorage.setItem('khatma_last_adhan_stamp', triggerStamp);
          } catch {
            // ignore storage errors
          }
          const title = `حان الآن موعد أذان ${PRAYER_LABELS[key]}`;
          const body = `${prayerData.locationLabel} · تقبل الله طاعتكم`;
          setActiveAdhanBanner(`${title} (${prayerData.locationLabel})`);
          showAdhanSystemNotification(title, body, `adhan-${triggerStamp}`);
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
          setAdhanError(null);
        })
        .catch(() => {
          setAdhanLoading(false);
          setAdhanPlaying(false);
          setAdhanError('المتصفح منع التشغيل التلقائي لصوت الأذان؛ اضغط «سماع الأذان» للتشغيل.');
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
    onTogglePlayAdhan: () => {
      setAdhanError(null);
      setAdhanPlaying((p) => !p);
    },
    notificationPermission,
    onRequestNotificationPermission: async () => {
      audioUnlockedRef.current = true;
      await unlockAdhanAudio(adhanAudioRef.current);
      const nextPerm = await requestAdhanNotificationPermission();
      setNotificationPermission(nextPerm);
      if (nextPerm === 'granted') {
        await showAdhanSystemNotification(
          'تم تفعيل إشعارات الأذان',
          'سيصلك تنبيه مواقيت الصلاة على جهازك بإذن الله.',
          'khatma-adhan-enabled'
        );
      }
    },
    onTestAdhanNotification: async () => {
      audioUnlockedRef.current = true;
      await unlockAdhanAudio(adhanAudioRef.current);
      let perm = getNotificationPermissionState();
      if (perm === 'default') {
        perm = await requestAdhanNotificationPermission();
        setNotificationPermission(perm);
      }
      const label = nextPrayer?.nextLabel || 'الصلاة';
      const loc = prayerData?.locationLabel || 'موقعك';
      setActiveAdhanBanner(`تجربة تنبيه أذان ${label} (${loc})`);
      if (perm === 'granted') {
        await showAdhanSystemNotification(
          `تجربة تنبيه أذان ${label}`,
          `${loc} · الإشعارات تعمل بنجاح على جهازك`,
          'khatma-adhan-test'
        );
      } else {
        setAdhanError('يرجى السماح بالإشعارات في المتصفح ليظهر التنبيه على شاشة الموبايل.');
      }
    },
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

  return (
    <>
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
        preload="auto"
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

      <KhatmaPhonePreview
        standalone
        firebaseUser={firebaseUser}
        onGoogleSignIn={async () => {
          const cred = await signInWithGoogle();
          return cred?.user ?? auth.currentUser;
        }}
        onFirebaseSignOut={async () => {
          await signOutUser();
        }}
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

      <OfflineIndicator />
    </>
  );
}
