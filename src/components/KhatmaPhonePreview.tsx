import React, { useEffect, useRef, useState } from 'react';
import {
  Bell,
  BellRing,
  BookOpen,
  BookOpenText,
  Bookmark,
  Check,
  ChevronLeft,
  ChevronRight,
  Clock,
  Copy,
  Download,
  FileText,
  Headphones,
  Home,
  Info,
  LayoutGrid,
  Link2,
  List,
  LogIn,
  LogOut,
  Maximize2,
  MessageSquareText,
  Minimize2,
  Monitor,
  Moon,
  Plus,
  Send,
  Shield,
  Sun,
  TrendingUp,
  User,
  Users,
  Volume2,
  X,
} from 'lucide-react';
import { ThemeMode, useTheme } from '../hooks/useTheme';
import { PWAInstallButton } from './PWAInstallButton';
import { InteractiveMushafReader } from './InteractiveMushafReader';
import { HijriConverterSheet, HijriDateBannerCard } from './HijriCalendarWidget';
import {
  AdSenseBanner,
  ensureAdSenseScriptLoaded,
  getAdSenseConfig,
} from './AdSenseBanner';
import {
  ShaarawyPlayerControl,
  TafsirAndShaarawyView,
} from './TafsirAndShaarawyView';
import {
  AdhanPlayerControl,
  PrayerAdhanPanel,
} from './PrayerAdhanPanel';
import { NextPrayerInfo, PrayerTimesData } from '../data/prayerTimes';
import {
  getSurahForPage,
  SURAH_INDEX,
  TOTAL_MUSHAF_PAGES,
} from '../data/surahPages';
import {
  fetchSurahUthmani,
  getAyahAudioUrl,
  QURAN_RECITERS,
  SurahUthmaniData,
} from '../data/quranAudio';
import {
  formatWhatsAppKhatmaMessage,
  getStartPageForJuz,
  parseWhatsAppKhatmaText,
  SAMPLE_WHATSAPP_KHATMA_TEXT,
} from '../data/whatsappKhatma';
import type { User as FirebaseUser } from 'firebase/auth';
import {
  CloudGroupItem,
  createGroupInFirestore,
  joinPublicGroupInFirestore,
  markNotificationReadInFirestore,
  saveUserPrivateSettings,
  sendGroupNotificationInFirestore,
  subscribeGroupAssignments,
  subscribeGroupNotifications,
  subscribePublicGroups,
  subscribeSingleGroup,
  subscribeUserGroups,
  subscribeUserPrivateSettings,
  toggleJuzInFirestore,
} from '../services/khatmaFirebase';

export type KhatmaTab = 'home' | 'quran' | 'groups' | 'progress' | 'profile';
export type PreviewMode = 'enhanced' | 'original';

interface GroupAssignmentItem {
  juz: number;
  assignee: string;
  assigneeUid?: string;
  completed: boolean;
}

interface GroupItem {
  id: string;
  name: string;
  founderName: string;
  founderId?: string;
  frequency: 'daily' | 'weekly' | 'monthly' | 'custom';
  privacy: 'private' | 'public';
  members: string[];
  memberIds?: string[];
  assignments: GroupAssignmentItem[];
  isCloud?: boolean;
}

interface GroupNotification {
  id: string;
  groupId: string;
  groupName: string;
  title: string;
  body: string;
  audienceLabel: string;
  timeLabel: string;
  read: boolean;
  targetJuz?: number;
}

const FREQUENCY_LABEL: Record<GroupItem['frequency'], string> = {
  daily: 'يومية',
  weekly: 'أسبوعية',
  monthly: 'شهرية',
  custom: 'مدة مخصصة',
};

function buildOpenAssignments(founderName: string, founderUid: string): GroupAssignmentItem[] {
  return Array.from({ length: 30 }, (_, idx) => {
    const juz = idx + 1;
    if (juz === 1) {
      return { juz, assignee: founderName, assigneeUid: founderUid, completed: false };
    }
    return { juz, assignee: 'متاح للحجز', assigneeUid: '', completed: false };
  });
}

export interface PhonePrayerProps {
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
}

interface KhatmaPhonePreviewProps {
  activeTab: KhatmaTab;
  onTabChange: (tab: KhatmaTab) => void;
  previewMode: PreviewMode;
  onPreviewModeChange: (mode: PreviewMode) => void;
  surahNumber: number;
  activeAyah: number;
  onChangeSurahAyah: (surah: number, ayah: number) => void;
  shaarawyPlayer: ShaarawyPlayerControl;
  onQuranAudioPlay: () => void;
  quranPauseSignal: number;
  prayerProps: PhonePrayerProps;
  standalone?: boolean;
  firebaseUser?: FirebaseUser | null;
  onGoogleSignIn?: () => Promise<FirebaseUser | null | void>;
  onFirebaseSignOut?: () => Promise<void>;
}

export const KhatmaPhonePreview: React.FC<KhatmaPhonePreviewProps> = ({
  activeTab,
  onTabChange,
  previewMode,
  onPreviewModeChange,
  surahNumber,
  activeAyah,
  onChangeSurahAyah,
  shaarawyPlayer,
  onQuranAudioPlay,
  quranPauseSignal,
  prayerProps,
  standalone = false,
  firebaseUser,
  onGoogleSignIn,
  onFirebaseSignOut,
}) => {
  const { themeMode, setThemeMode, isDark, cycleTheme } = useTheme();
  const [localSignedIn, setLocalSignedIn] = useState(false);
  const signedIn = standalone && firebaseUser !== undefined ? Boolean(firebaseUser) : localSignedIn;
  const currentUserDisplayName =
    firebaseUser?.displayName || firebaseUser?.email?.split('@')[0] || 'مستخدم ختمة';
  const [publicCloudGroups, setPublicCloudGroups] = useState<GroupItem[]>([]);
  const [userCloudGroups, setUserCloudGroups] = useState<GroupItem[]>([]);
  const [inviteCloudGroup, setInviteCloudGroup] = useState<GroupItem | null>(null);
  const cloudGroups = React.useMemo(() => {
    const map = new Map<string, GroupItem>();
    for (const g of userCloudGroups) map.set(g.id, g);
    for (const g of publicCloudGroups) {
      if (!map.has(g.id)) map.set(g.id, g);
    }
    if (inviteCloudGroup && !map.has(inviteCloudGroup.id)) {
      map.set(inviteCloudGroup.id, inviteCloudGroup);
    }
    return Array.from(map.values());
  }, [userCloudGroups, publicCloudGroups, inviteCloudGroup]);
  const [cloudAssignments, setCloudAssignments] = useState<Record<string, GroupAssignmentItem[]>>({});
  const [cloudNotifications, setCloudNotifications] = useState<GroupNotification[]>([]);
  const [showPrayerSheet, setShowPrayerSheet] = useState(false);
  const [showHijriConverter, setShowHijriConverter] = useState(false);
  const [quranViewMode, setQuranViewMode] = useState<'electronic' | 'tafsir'>('electronic');
  const [quranPage, setQuranPage] = useState(1);
  const [reciterId, setReciterId] = useState(QURAN_RECITERS[0].id);
  const [isPlaying, setIsPlaying] = useState(false);
  const [repeatAyah, setRepeatAyah] = useState(false);
  const [playbackRate, setPlaybackRate] = useState(1);
  const [surahData, setSurahData] = useState<SurahUthmaniData | null>(null);
  const [surahLoading, setSurahLoading] = useState(false);
  const [surahError, setSurahError] = useState<string | null>(null);
  const [surahReloadSeed, setSurahReloadSeed] = useState(0);
  const [audioLoading, setAudioLoading] = useState(false);
  const [audioError, setAudioError] = useState<string | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const lastAudioUrlRef = useRef<string>('');
  const [bookmarks, setBookmarks] = useState<number[]>([]);
  const [pagesReadSession, setPagesReadSession] = useState(0);
  const [isExpandedReader, setIsExpandedReader] = useState(false);
  const [localGroups, setLocalGroups] = useState<GroupItem[]>([]);
  const groups = React.useMemo(() => {
    const mergedCloud = cloudGroups.map((cg) => ({
      ...cg,
      assignments: cloudAssignments[cg.id] || cg.assignments,
    }));
    return [...mergedCloud, ...localGroups];
  }, [cloudGroups, cloudAssignments, localGroups]);
  const [groupSubView, setGroupSubView] = useState<
    { type: 'list' } | { type: 'create' } | { type: 'detail'; groupId: string }
  >({ type: 'list' });
  const [detailLayout, setDetailLayout] = useState<'list' | 'grid'>('list');

  // Create group form state
  const [createMode, setCreateMode] = useState<'manual' | 'whatsapp'>('manual');
  const [whatsappInput, setWhatsappInput] = useState('');
  const [newGroupName, setNewGroupName] = useState('');
  const [newGroupFreq, setNewGroupFreq] = useState<GroupItem['frequency']>('weekly');
  const [newGroupPrivacy, setNewGroupPrivacy] = useState<GroupItem['privacy']>('public');
  const [formError, setFormError] = useState<string | null>(null);
  const [creatingGroup, setCreatingGroup] = useState(false);
  const [guestAuthPromptJuz, setGuestAuthPromptJuz] = useState<number | null>(null);

  // Profile & Notification state
  const [notifEnabled, setNotifEnabled] = useState(true);
  const [offlineReady, setOfflineReady] = useState(false);
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const [authBusy, setAuthBusy] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [showBookmarksSheet, setShowBookmarksSheet] = useState(false);
  const [showNotifInbox, setShowNotifInbox] = useState(false);
  const [showPrivacySheet, setShowPrivacySheet] = useState(false);
  const [detailSection, setDetailSection] = useState<'parts' | 'alerts'>('parts');
  const [showSendNotifSheet, setShowSendNotifSheet] = useState(false);
  const [notifTargetMode, setNotifTargetMode] = useState<'pending' | 'all'>('pending');
  const [notifDraftText, setNotifDraftText] = useState(
    'تذكير لطيف: نسأل الله لكم التيسير في إتمام ورد الختمة.'
  );
  const [notifications, setNotifications] = useState<GroupNotification[]>([]);

  const notify = (msg: string) => {
    setToastMsg(msg);
    window.setTimeout(() => {
      setToastMsg((prev) => (prev === msg ? null : prev));
    }, 2800);
  };

  const handleGoogleLogin = async (): Promise<FirebaseUser | null> => {
    if (!standalone || !onGoogleSignIn) {
      setLocalSignedIn(true);
      setGuestAuthPromptJuz(null);
      notify('تم تسجيل الدخول بنجاح');
      return null;
    }
    setAuthBusy(true);
    setAuthError(null);
    try {
      const signedInUser = await onGoogleSignIn();
      setGuestAuthPromptJuz(null);
      notify('تم تسجيل الدخول بحساب Google بنجاح');
      return signedInUser ?? firebaseUser ?? null;
    } catch (err) {
      const code = (err as { code?: string })?.code || '';
      const host = typeof window !== 'undefined' ? window.location.hostname : '';
      let msg = 'تعذر إتمام تسجيل الدخول بحساب Google، حاول مرة أخرى.';
      if (code === 'auth/unauthorized-domain') {
        msg = `النطاق (${host}) غير مضاف في Authorized domains داخل Firebase Authentication.`;
      } else if (code === 'auth/popup-blocked') {
        msg = 'المتصفح منع نافذة تسجيل الدخول المنبثقة. اسمح بالنوافذ المنبثقة ثم أعد المحاولة.';
      } else if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
        msg = 'تم إغلاق نافذة تسجيل الدخول قبل إتمام العملية.';
      } else if (code === 'auth/network-request-failed') {
        msg = 'تعذر الاتصال بالشبكة، تحقق من الإنترنت وحاول مجدداً.';
      }
      setAuthError(msg);
      notify(msg);
      return null;
    } finally {
      setAuthBusy(false);
    }
  };

  // Handle deep-link ?group=<id> parameter for shared group invitations
  useEffect(() => {
    const groupParam = new URLSearchParams(window.location.search).get('group')?.trim();
    if (groupParam) {
      setGroupSubView({ type: 'detail', groupId: groupParam });
      onTabChange('groups');
    }
    // Run once on initial mount
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Ensure AdSense Auto Ads script loads when VITE_ADSENSE_CLIENT_ID is configured
  useEffect(() => {
    const { clientId, isClientConfigured } = getAdSenseConfig();
    if (isClientConfigured) {
      ensureAdSenseScriptLoaded(clientId);
    }
  }, []);

  const mapCloudGroup = (g: CloudGroupItem): GroupItem => ({
    id: g.id,
    name: g.name,
    founderName: g.founderName,
    founderId: g.founderId,
    frequency: g.frequency,
    privacy: g.privacy,
    members: g.memberNames,
    memberIds: g.memberIds,
    assignments: Array.from({ length: 30 }, (_, idx) => ({
      juz: idx + 1,
      assignee: 'جاري التحميل...',
      assigneeUid: '',
      completed: idx < g.completedParts,
    })),
    isCloud: true,
  });

  // Always subscribe to public available Khatma groups so visitors without sign-in can browse & enter them
  useEffect(() => {
    if (!standalone) return;
    const unsubPublic = subscribePublicGroups((list) => {
      setPublicCloudGroups(list.map(mapCloudGroup));
    });
    return () => {
      unsubPublic();
    };
  }, [standalone]);

  // Subscribe to Firebase user settings & private/joined groups when authenticated
  useEffect(() => {
    if (!firebaseUser) {
      setUserCloudGroups([]);
      setCloudNotifications([]);
      setBookmarks([]);
      setPagesReadSession(0);
      return;
    }

    const inviteGroupId = new URLSearchParams(window.location.search).get('group')?.trim();
    if (inviteGroupId) {
      joinPublicGroupInFirestore(inviteGroupId, firebaseUser).catch(() => {});
    }

    const unsubSettings = subscribeUserPrivateSettings(firebaseUser.uid, (s) => {
      setBookmarks(s.bookmarks);
      setPagesReadSession(s.pagesRead);
      setNotifEnabled(s.notificationsEnabled);
      if (s.lastPage > 0) setQuranPage(s.lastPage);
    });

    const unsubGroups = subscribeUserGroups(firebaseUser.uid, (list) => {
      setUserCloudGroups(list.map(mapCloudGroup));
    });

    return () => {
      unsubSettings();
      unsubGroups();
    };
  }, [firebaseUser]);

  // Subscribe directly to a deep-linked or newly opened cloud group (even if not signed in yet)
  const detailGroupId = groupSubView.type === 'detail' ? groupSubView.groupId : null;
  useEffect(() => {
    if (!standalone || !detailGroupId || !detailGroupId.startsWith('grp_')) {
      setInviteCloudGroup(null);
      return;
    }
    const unsubSingle = subscribeSingleGroup(detailGroupId, (g) => {
      setInviteCloudGroup(g ? mapCloudGroup(g) : null);
    });
    return () => {
      unsubSingle();
    };
  }, [standalone, detailGroupId]);

  // Subscribe to active cloud group assignments (even without login for public groups) & notifications (when signed in)
  const activeCloudGroup =
    groupSubView.type === 'detail'
      ? cloudGroups.find((g) => g.id === groupSubView.groupId) || null
      : null;

  useEffect(() => {
    if (!activeCloudGroup) return;
    const isPublic = activeCloudGroup.privacy === 'public';
    if (!isPublic && !firebaseUser) return;

    const unsubAssign = subscribeGroupAssignments(
      activeCloudGroup.id,
      {
        isPublic,
        founderId: activeCloudGroup.founderId,
        currentUid: firebaseUser?.uid,
      },
      (items) => {
        setCloudAssignments((prev) => ({
          ...prev,
          [activeCloudGroup.id]: items.map((i) => ({
            juz: i.juz,
            assignee: i.assignee,
            assigneeUid: i.assigneeUid,
            completed: i.completed,
          })),
        }));
      }
    );

    const unsubNotif = firebaseUser
      ? subscribeGroupNotifications(activeCloudGroup.id, firebaseUser.uid, (items) => {
          setCloudNotifications(items);
        })
      : () => {};

    return () => {
      unsubAssign();
      unsubNotif();
    };
  }, [firebaseUser, activeCloudGroup?.id, activeCloudGroup?.privacy, activeCloudGroup?.founderId]);

  const allNotifications = React.useMemo(
    () => [...cloudNotifications, ...notifications],
    [cloudNotifications, notifications]
  );

  useEffect(() => {
    let cancelled = false;
    setSurahLoading(true);
    setSurahError(null);
    fetchSurahUthmani(surahNumber)
      .then((data) => {
        if (cancelled) return;
        setSurahData(data);
        setSurahLoading(false);
        if (activeAyah > data.ayahs.length) {
          onChangeSurahAyah(surahNumber, 1);
        }
      })
      .catch(() => {
        if (cancelled) return;
        setSurahError('تعذر تحميل نص السورة، تحقق من الاتصال.');
        setSurahLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [surahNumber, surahReloadSeed]);

  const isOriginal = previewMode === 'original';

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;
    const reciter =
      QURAN_RECITERS.find((r) => r.id === reciterId) || QURAN_RECITERS[0];
    const nextUrl = getAyahAudioUrl(reciter.folder, surahNumber, activeAyah);
    audio.playbackRate = playbackRate;

    if (lastAudioUrlRef.current !== nextUrl) {
      lastAudioUrlRef.current = nextUrl;
      audio.src = nextUrl;
      setAudioError(null);
    }

    if (isPlaying && !isOriginal) {
      onQuranAudioPlay();
      setAudioLoading(true);
      audio
        .play()
        .then(() => {
          setAudioLoading(false);
        })
        .catch(() => {
          setAudioLoading(false);
          setIsPlaying(false);
        });
    } else {
      audio.pause();
      setAudioLoading(false);
    }
  }, [isPlaying, surahNumber, activeAyah, reciterId, playbackRate, isOriginal]);

  useEffect(() => {
    if (quranPauseSignal > 0) {
      setIsPlaying(false);
    }
  }, [quranPauseSignal]);

  const handleSelectSurah = (nextSurah: number, autoPlay = false) => {
    const found = SURAH_INDEX.find((s) => s.number === nextSurah);
    onChangeSurahAyah(nextSurah, 1);
    if (found) {
      setQuranPage(found.startPage);
    }
    setIsPlaying(autoPlay);
  };

  const handleSelectAyah = (ayahNum: number, autoPlay = true) => {
    onChangeSurahAyah(surahNumber, ayahNum);
    if (autoPlay) {
      setIsPlaying(true);
    }
  };

  const handleCyclePlaybackRate = () => {
    const rates = [1, 1.25, 0.75];
    const idx = rates.indexOf(playbackRate);
    setPlaybackRate(rates[(idx + 1) % rates.length]);
  };

  const handleAudioEnded = () => {
    const audio = audioRef.current;
    if (repeatAyah && audio) {
      audio.currentTime = 0;
      audio.play().catch(() => setIsPlaying(false));
      return;
    }
    const total = surahData?.ayahs.length ?? 0;
    if (activeAyah < total) {
      onChangeSurahAyah(surahNumber, activeAyah + 1);
      setPagesReadSession((s) => s + 1);
      return;
    }
    if (surahNumber < 114) {
      const nextSurah = surahNumber + 1;
      onChangeSurahAyah(nextSurah, 1);
      const nextMeta = SURAH_INDEX.find((s) => s.number === nextSurah);
      if (nextMeta) setQuranPage(nextMeta.startPage);
      return;
    }
    setIsPlaying(false);
  };

  // Computed stats for ProgressScreen
  const isCurrentUserAssignee = (item: { assignee: string; assigneeUid?: string }) =>
    Boolean(
      (item.assigneeUid && firebaseUser?.uid && item.assigneeUid === firebaseUser.uid) ||
        (signedIn &&
          ((firebaseUser?.displayName && item.assignee === firebaseUser.displayName) ||
            item.assignee === currentUserDisplayName))
    );

  const completedJuzByUser = groups.reduce(
    (sum, g) =>
      sum + g.assignments.filter((a) => isCurrentUserAssignee(a) && a.completed).length,
    0
  );
  const completedKhatmas = groups.filter(
    (g) => g.assignments.length > 0 && g.assignments.every((a) => a.completed)
  ).length;

  const handleToggleBookmark = () => {
    if (isOriginal) {
      notify('في الكود الأصلي: زر العلامة المرجعية غير مربوط بـ Firestore بعد.');
      return;
    }
    setBookmarks((prev) => {
      const exists = prev.includes(quranPage);
      const next = exists
        ? prev.filter((p) => p !== quranPage)
        : [...prev, quranPage].sort((a, b) => a - b);
      if (firebaseUser) {
        saveUserPrivateSettings(firebaseUser.uid, { bookmarks: next }).catch(() => {});
      }
      notify(exists ? `تمت إزالة علامة صفحة ${quranPage}` : `تم حفظ صفحة ${quranPage} في علاماتك`);
      return next;
    });
  };

  const handleCreateGroupSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (isOriginal) {
      if (!newGroupName.trim()) {
        notify('في الكود الأصلي: يعود بصمت عند فراغ الاسم دون رسالة تنبيه.');
        return;
      }
      notify('StateError: يجب تسجيل الدخول أولاً (لا توجد شاشة مصادقة في الكود الأصلي).');
      return;
    }

    if (createMode === 'whatsapp') {
      if (!whatsappInput.trim()) {
        setFormError('يرجى لصق رسالة الختمة من واتساب أولاً.');
        return;
      }
      const parsedCheck = parseWhatsAppKhatmaText(whatsappInput);
      if (parsedCheck.matchedCount === 0) {
        setFormError('لم يتم العثور على أسطر مرقّمة من 1 إلى 30 في الرسالة.');
        return;
      }
    } else if (!newGroupName.trim()) {
      setFormError('يرجى إدخال اسم للمجموعة.');
      return;
    }

    let activeUser = firebaseUser ?? null;
    if (standalone && !activeUser) {
      activeUser = await handleGoogleLogin();
      if (!activeUser) {
        setFormError(
          'يرجى إتمام تسجيل الدخول بحساب Google لحفظ الختمة على Firebase وإتاحتها للمشاركين.'
        );
        return;
      }
    }

    setCreatingGroup(true);
    try {
      if (createMode === 'whatsapp') {
        const parsed = parseWhatsAppKhatmaText(whatsappInput);
        const groupName = newGroupName.trim() || parsed.title;
        if (activeUser) {
          const cloudId = await createGroupInFirestore({
            user: activeUser,
            name: groupName,
            frequency: parsed.frequency,
            privacy: newGroupPrivacy,
            assignments: parsed.assignments,
          });
          setWhatsappInput('');
          setNewGroupName('');
          setDetailLayout('list');
          setGroupSubView({ type: 'detail', groupId: cloudId });
          notify(`تم حفظ المجموعة في Firebase واستيراد ${parsed.matchedCount} جزءاً`);
          return;
        }
        const newId = `grp_${Date.now()}`;
        const uniqueMembers = Array.from(
          new Set(parsed.assignments.map((a) => a.assignee))
        );
        const created: GroupItem = {
          id: newId,
          name: groupName,
          founderName: currentUserDisplayName,
          frequency: parsed.frequency,
          privacy: newGroupPrivacy,
          members: uniqueMembers,
          assignments: parsed.assignments,
        };
        setLocalGroups((prev) => [created, ...prev]);
        setWhatsappInput('');
        setNewGroupName('');
        setDetailLayout('list');
        setGroupSubView({ type: 'detail', groupId: newId });
        notify(`تم استيراد ${parsed.matchedCount} جزءاً من رسالة واتساب`);
        return;
      }

      const founderDisplay =
        activeUser?.displayName || activeUser?.email?.split('@')[0] || currentUserDisplayName;
      const initialAssign = buildOpenAssignments(founderDisplay, activeUser?.uid || 'local_user');

      if (activeUser) {
        const cloudId = await createGroupInFirestore({
          user: activeUser,
          name: newGroupName.trim(),
          frequency: newGroupFreq,
          privacy: newGroupPrivacy,
          assignments: initialAssign,
        });
        setNewGroupName('');
        setGroupSubView({ type: 'detail', groupId: cloudId });
        notify(`تم إنشاء الختمة وحفظها على Firebase`);
        return;
      }

      const newId = `grp_${Date.now()}`;
      const created: GroupItem = {
        id: newId,
        name: newGroupName.trim(),
        founderName: founderDisplay,
        frequency: newGroupFreq,
        privacy: newGroupPrivacy,
        members: [founderDisplay],
        assignments: initialAssign,
      };
      setLocalGroups((prev) => [created, ...prev]);
      setNewGroupName('');
      setGroupSubView({ type: 'detail', groupId: newId });
      notify(`تم إنشاء «${created.name}» وتجهيز الأجزاء الثلاثين للحجز`);
    } catch (err) {
      const rawMsg = err instanceof Error ? err.message : String(err);
      let friendly = 'تعذر إنشاء الختمة في قاعدة البيانات، حاول مرة أخرى.';
      if (rawMsg.includes('permission') || rawMsg.includes('PERMISSION_DENIED')) {
        friendly = 'تم رفض حفظ المجموعة بسبب صلاحيات Firebase. تأكد من تسجيل الدخول بحساب Google موثّق.';
      } else if (rawMsg.includes('offline') || rawMsg.includes('network')) {
        friendly = 'تعذر الاتصال بـ Firebase، تحقق من اتصال الإنترنت وأعد المحاولة.';
      }
      setFormError(friendly);
      notify(friendly);
    } finally {
      setCreatingGroup(false);
    }
  };

  const handleToggleJuz = async (groupId: string, juzNumber: number) => {
    const targetGroup = groups.find((g) => g.id === groupId);
    const targetItem = targetGroup?.assignments.find((a) => a.juz === juzNumber);
    if (!targetGroup || !targetItem) return;

    if (targetGroup.isCloud && !firebaseUser) {
      setGuestAuthPromptJuz(juzNumber);
      return;
    }

    const isFounder = Boolean(firebaseUser && targetGroup.founderId === firebaseUser.uid);
    const isUnclaimed =
      !targetItem.assigneeUid &&
      (targetItem.assignee === 'متاح للحجز' || targetItem.assignee === 'بانتظار الإسناد');
    const canModify = isFounder || isCurrentUserAssignee(targetItem) || isUnclaimed;

    if (!canModify) {
      notify(`الجزء ${juzNumber} مسند إلى ${targetItem.assignee}`);
      return;
    }

    const becomingCompleted = !targetItem.completed;
    const nextAssignments = targetGroup.assignments.map((a) =>
      a.juz === juzNumber
        ? {
            ...a,
            assignee:
              isUnclaimed || (isFounder && a.assignee === 'متاح للحجز')
                ? currentUserDisplayName
                : a.assignee,
            assigneeUid: firebaseUser?.uid || a.assigneeUid,
            completed: becomingCompleted,
          }
        : a
    );
    const nextDoneCount = nextAssignments.filter((a) => a.completed).length;

    if (targetGroup.isCloud && firebaseUser) {
      try {
        await toggleJuzInFirestore({
          user: firebaseUser,
          group: {
            id: targetGroup.id,
            name: targetGroup.name,
            founderId: targetGroup.founderId || firebaseUser.uid,
            founderName: targetGroup.founderName,
            frequency: targetGroup.frequency,
            privacy: targetGroup.privacy,
            memberIds: targetGroup.memberIds || [firebaseUser.uid],
            memberNames: targetGroup.members,
            completedParts: nextDoneCount,
            totalParts: 30,
          },
          juzNumber,
          assigneeName: isUnclaimed ? currentUserDisplayName : targetItem.assignee,
          assigneeUid: targetItem.assigneeUid || '',
          nextCompleted: becomingCompleted,
          nextDoneCount,
        });
        notify(
          becomingCompleted
            ? `تم تسجيل الجزء ${juzNumber} في Firebase وإشعار المؤسس (${targetGroup.founderName})`
            : `تم تحديث حالة الجزء ${juzNumber}`
        );
      } catch {
        notify('تعذر تحديث حالة الجزء، تأكد من الاتصال وحاول مجدداً.');
      }
      return;
    }

    setLocalGroups((prev) =>
      prev.map((g) => (g.id === groupId ? { ...g, assignments: nextAssignments } : g))
    );

    if (becomingCompleted && !isOriginal) {
      const readerName = currentUserDisplayName;
      const founderAlert: GroupNotification = {
        id: `n_done_${Date.now()}`,
        groupId: targetGroup.id,
        groupName: targetGroup.name,
        title: `أتم ${readerName} الجزء ${juzNumber} ✅`,
        body: `تم تسجيل «تم القراءة» للجزء ${juzNumber} (${nextDoneCount} / 30 مكتملاً).`,
        audienceLabel: `إشعار تلقائي لمؤسس المجموعة: ${targetGroup.founderName}`,
        timeLabel: 'الآن',
        read: false,
        targetJuz: juzNumber,
      };

      const extraNotifs: GroupNotification[] = [founderAlert];
      if (nextDoneCount >= 30) {
        extraNotifs.unshift({
          id: `n_full_${Date.now() + 1}`,
          groupId: targetGroup.id,
          groupName: targetGroup.name,
          title: 'اكتملت الختمة 30 / 30 بحمد الله',
          body: `تقبل الله منكم! اكتملت جميع أجزاء «${targetGroup.name}».`,
          audienceLabel: `المؤسس (${targetGroup.founderName}) وكل الأعضاء`,
          timeLabel: 'الآن',
          read: false,
        });
      }

      setNotifications((prev) => [...extraNotifs, ...prev]);
      notify(
        nextDoneCount >= 30
          ? `اكتملت الختمة 30/30 وأُرسل إشعار الإتمام للمؤسس (${targetGroup.founderName})`
          : `تم تسجيل القراءة للجزء ${juzNumber} وإرسال إشعار تلقائي لمؤسس المجموعة (${targetGroup.founderName})`
      );
    }
  };

  const handleCopyWhatsAppReport = async (grp: GroupItem) => {
    const text = formatWhatsAppKhatmaMessage(
      grp.name,
      FREQUENCY_LABEL[grp.frequency],
      grp.assignments
    );
    try {
      await navigator.clipboard.writeText(text);
      notify('تم نسخ قائمة الختمة جاهزة للصق في واتساب');
    } catch {
      notify('تعذر الوصول للحافظة؛ يمكنك التحديث داخل القائمة.');
    }
  };

  const handleOpenJuzInMushaf = (juzNumber: number) => {
    const startPage = getStartPageForJuz(juzNumber);
    const targetSurah = getSurahForPage(startPage);
    setQuranViewMode('electronic');
    setQuranPage(startPage);
    onChangeSurahAyah(targetSurah.number, 1);
    onTabChange('quran');
    notify(`تم فتح الجزء ${juzNumber} · سورة ${targetSurah.name} في المصحف`);
  };

  const activeGroup =
    groupSubView.type === 'detail'
      ? groups.find((g) => g.id === groupSubView.groupId) || null
      : null;

  const isBookmarked = bookmarks.includes(quranPage);
  const maxPages = isOriginal ? 604 : TOTAL_MUSHAF_PAGES;
  const activeSurah = getSurahForPage(quranPage);

  const jumpToPage = (nextPage: number, countSession = true) => {
    const clamped = Math.max(1, Math.min(maxPages, nextPage));
    setQuranPage(clamped);
    let nextRead = pagesReadSession;
    if (countSession) {
      nextRead = pagesReadSession + 1;
      setPagesReadSession(nextRead);
    }
    if (firebaseUser) {
      saveUserPrivateSettings(firebaseUser.uid, {
        lastPage: clamped,
        ...(countSession ? { pagesRead: nextRead } : {}),
      }).catch(() => {});
    }
  };

  return (
    <div
      className={
        standalone
          ? 'min-h-[100dvh] h-[100dvh] w-full bg-[#EFECE3] dark:bg-[#080D0B] flex justify-center transition-colors'
          : 'flex flex-col items-center'
      }
    >
      {/* Mode switcher (review preview only) */}
      {!standalone && (
        <div className="w-full max-w-[380px] mb-3 flex items-center justify-between gap-2 bg-white dark:bg-[#15201B] border border-[#E5E2D8] dark:border-[#24352D] rounded-xl p-1">
          <button
            type="button"
            onClick={() => onPreviewModeChange('enhanced')}
            className={`flex-1 py-2 px-3 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
              previewMode === 'enhanced'
                ? 'bg-[#123D30] dark:bg-[#D9B96E] text-white dark:text-[#0E1512]'
                : 'text-[#4B5852] dark:text-[#9CB0A6] hover:text-[#17201C] dark:hover:text-[#F1EDE2]'
            }`}
          >
            المعاينة التفاعلية (المُحسّنة)
          </button>
          <button
            type="button"
            onClick={() => {
              onPreviewModeChange('original');
              setGroupSubView({ type: 'list' });
            }}
            className={`flex-1 py-2 px-3 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
              previewMode === 'original'
                ? 'bg-[#123D30] dark:bg-[#D9B96E] text-white dark:text-[#0E1512]'
                : 'text-[#4B5852] dark:text-[#9CB0A6] hover:text-[#17201C] dark:hover:text-[#F1EDE2]'
            }`}
          >
            الوضع الأصلي (الكود المرفق)
          </button>
        </div>
      )}

      {/* App Shell Container */}
      <div
        className={
          standalone
            ? 'relative w-full sm:max-w-[560px] h-[100dvh] bg-[#F8F7F1] dark:bg-[#0E1512] sm:border-x sm:border-[#DCD7C9] dark:sm:border-[#1E2B25] sm:shadow-sm overflow-hidden flex flex-col transition-colors'
            : 'relative w-full max-w-[380px] h-[720px] bg-[#F8F7F1] dark:bg-[#0E1512] rounded-[36px] border-[8px] border-[#1B2622] shadow-xl overflow-hidden flex flex-col transition-colors'
        }
      >
        {/* Top App Bar */}
        {standalone ? (
          <header className="bg-[#123D30] dark:bg-[#0B241C] text-white px-4 py-2.5 flex items-center justify-between gap-2 shrink-0 border-b border-white/10">
            <div className="flex items-center gap-2 min-w-0">
              <img
                src="/pwa-192x192.png"
                alt="شعار تطبيق ختمة"
                className="w-8 h-8 rounded-xl object-cover shadow-xs shrink-0"
                referrerPolicy="no-referrer"
              />
              <span className="font-bold text-sm tracking-wide truncate">ختمة | KHATMA</span>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={cycleTheme}
                title={
                  themeMode === 'system'
                    ? 'المظهر: تلقائي حسب النظام (اضغط للتبديل)'
                    : themeMode === 'dark'
                    ? 'المظهر: الوضع الليلي (اضغط للتبديل)'
                    : 'المظهر: الوضع الفاتح (اضغط للتبديل)'
                }
                aria-label="تبديل المظهر"
                className="w-8 h-8 rounded-lg bg-white/10 hover:bg-white/20 flex items-center justify-center text-[#D9B96E] transition-colors cursor-pointer shrink-0"
              >
                {themeMode === 'system' ? (
                  <Monitor className="w-4 h-4" />
                ) : isDark ? (
                  <Moon className="w-4 h-4" />
                ) : (
                  <Sun className="w-4 h-4" />
                )}
              </button>
              <button
                type="button"
                onClick={() => setShowPrayerSheet(true)}
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-[11px] font-semibold text-white transition-colors cursor-pointer whitespace-nowrap"
              >
                <Clock className="w-3.5 h-3.5 text-[#D9B96E]" />
                <span className="tabular-nums">
                  {prayerProps.nextPrayer
                    ? `${prayerProps.nextPrayer.nextLabel} ${prayerProps.nextPrayer.nextTimeFormatted}`
                    : 'الصلاة'}
                </span>
              </button>
              <PWAInstallButton />
            </div>
          </header>
        ) : (
          <div className="bg-[#123D30] dark:bg-[#0B241C] text-white px-5 pt-2.5 pb-1 flex items-center justify-between text-[11px] opacity-90 shrink-0">
            <span className="tabular-nums font-mono">02:10</span>
            <span className="font-semibold tracking-wide">ختمة | KHATMA</span>
            <span className="tabular-nums text-[10px]">RTL · AR</span>
          </div>
        )}

        {/* Active Adhan Alert Banner across all tabs */}
        {prayerProps.adhanControl.activeAdhanBanner && (
          <div className="bg-[#D9B96E] text-[#123D30] px-3.5 py-2 flex items-center justify-between gap-2 text-xs font-bold shrink-0">
            <div className="flex items-center gap-2 min-w-0">
              <Volume2 className="w-4 h-4 shrink-0 animate-pulse" />
              <span className="truncate">{prayerProps.adhanControl.activeAdhanBanner}</span>
            </div>
            <button
              type="button"
              onClick={prayerProps.adhanControl.onDismissBanner}
              className="px-2.5 py-1 rounded-lg bg-[#123D30] text-white text-[11px] font-bold shrink-0 cursor-pointer"
            >
              إيقاف
            </button>
          </div>
        )}

        {/* Screen Content */}
        <div className="flex-1 overflow-y-auto thin-scroll relative">
          {/* TAB 1: HOME */}
          {activeTab === 'home' && (
            <div className="p-4 space-y-4">
              {/* Header row */}
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-[#123D30] dark:bg-[#193B2F] flex items-center justify-center text-white dark:text-[#D9B96E] shrink-0">
                  <BookOpen className="w-5 h-5" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-xs text-black/55 dark:text-[#9CB0A6]">السلام عليكم</p>
                  <h3 className="text-base font-bold text-[#17201C] dark:text-[#F1EDE2] truncate">
                    {!isOriginal && signedIn
                      ? `مرحباً بك، ${currentUserDisplayName}`
                      : 'مرحباً بك في ختمة'}
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    if (isOriginal) {
                      notify('في الكود الأصلي: أيقونة التنبيهات فارغة onPressed: () {}');
                      return;
                    }
                    setShowNotifInbox(true);
                  }}
                  className="relative w-10 h-10 rounded-full hover:bg-black/5 dark:hover:bg-white/10 flex items-center justify-center text-[#17201C] dark:text-[#F1EDE2] cursor-pointer"
                  aria-label="التنبيهات"
                >
                  <Bell className="w-5 h-5" />
                  {!isOriginal && allNotifications.some((n) => !n.read) && (
                    <span className="absolute top-1.5 right-1.5 min-w-[16px] h-4 px-1 rounded-full bg-[#B91C1C] text-white text-[10px] font-bold flex items-center justify-center tabular-nums">
                      {allNotifications.filter((n) => !n.read).length}
                    </span>
                  )}
                </button>
              </div>

              {/* Dual Hijri & Gregorian Date Widget + Converter Trigger */}
              {!isOriginal && (
                <HijriDateBannerCard
                  timezone={prayerProps.prayerData?.timezone}
                  onOpenConverter={() => setShowHijriConverter(true)}
                />
              )}

              {/* Ayah of the Day Card */}
              <div className="bg-[#123D30] dark:bg-[#0B241C] border border-transparent dark:border-[#24352D] rounded-[22px] p-5 text-white">
                <p className="text-xs font-bold text-[#D9B96E]">آية اليوم</p>
                <p className="font-quran text-2xl leading-[1.9] text-center my-4 text-[#FFFCF4]">
                  ﴿ وَهُوَ مَعَكُمْ أَيْنَ مَا كُنْتُمْ ﴾
                </p>
                <p className="text-xs text-white/75">سورة الحديد – 4</p>
              </div>

              {/* Continue Reading Card */}
              <div className="bg-white dark:bg-[#15201B] rounded-[18px] border border-[#EAE7DE] dark:border-[#24352D] p-4 space-y-2.5">
                <h4 className="font-bold text-sm text-[#17201C] dark:text-[#F1EDE2]">تابع قراءتك</h4>
                <p className="text-xs text-black/60 dark:text-[#9CB0A6] leading-relaxed">
                  {isOriginal
                    ? 'ابدأ من آخر موضع حفظته في المصحف.'
                    : `آخر موضع محفوظ: صفحة ${quranPage} · سورة ${activeSurah.name}.`}
                </p>
                <button
                  type="button"
                  onClick={() => {
                    if (isOriginal) {
                      notify('في الكود الأصلي: زر «متابعة القراءة» غير مربوط.');
                      return;
                    }
                    onTabChange('quran');
                  }}
                  className="inline-flex items-center gap-2 bg-[#123D30] dark:bg-[#D9B96E] text-white dark:text-[#0E1512] text-xs font-semibold px-4 py-2.5 rounded-full hover:bg-[#0E3127] dark:hover:bg-[#cca958] transition-colors cursor-pointer"
                >
                  <BookOpen className="w-4 h-4" />
                  <span>متابعة القراءة</span>
                </button>
              </div>

              {/* Quick Space */}
              <div className="space-y-2.5">
                <h4 className="font-bold text-sm text-[#17201C] dark:text-[#F1EDE2]">مساحتك القرآنية</h4>
                <div className="grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={() => {
                      if (isOriginal) {
                        notify('في الكود الأصلي: بطاقة «ختمة جماعية» غير قابلة للنقر.');
                        return;
                      }
                      onTabChange('groups');
                    }}
                    className="bg-white dark:bg-[#15201B] rounded-[18px] border border-[#EAE7DE] dark:border-[#24352D] p-3.5 text-right hover:border-[#123D30]/40 dark:hover:border-[#D9B96E]/50 transition-colors cursor-pointer"
                  >
                    <Users className="w-6 h-6 text-[#123D30] dark:text-[#D9B96E] mb-2" />
                    <p className="font-bold text-xs text-[#17201C] dark:text-[#F1EDE2]">ختمة جماعية</p>
                    <p className="text-[11px] text-black/55 dark:text-[#9CB0A6] mt-0.5">شارك أصدقاءك</p>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      if (isOriginal) {
                        notify('في الكود الأصلي: بطاقة «علاماتي» غير قابلة للنقر.');
                        return;
                      }
                      setShowBookmarksSheet(true);
                    }}
                    className="bg-white dark:bg-[#15201B] rounded-[18px] border border-[#EAE7DE] dark:border-[#24352D] p-3.5 text-right hover:border-[#123D30]/40 dark:hover:border-[#D9B96E]/50 transition-colors cursor-pointer"
                  >
                    <Bookmark className="w-6 h-6 text-[#123D30] dark:text-[#D9B96E] mb-2" />
                    <p className="font-bold text-xs text-[#17201C] dark:text-[#F1EDE2]">علاماتي</p>
                    <p className="text-[11px] text-black/55 dark:text-[#9CB0A6] mt-0.5">
                      {isOriginal ? 'مواضع محفوظة' : `${bookmarks.length} مواضع محفوظة`}
                    </p>
                  </button>
                </div>

                {!isOriginal && (
                  <div className="space-y-2.5">
                    <button
                      type="button"
                      onClick={() => setShowPrayerSheet(true)}
                      className="w-full bg-white dark:bg-[#15201B] rounded-[18px] border border-[#EAE7DE] dark:border-[#24352D] p-3.5 text-right hover:border-[#123D30] dark:hover:border-[#D9B96E]/60 transition-colors flex items-center justify-between gap-3 cursor-pointer"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="w-10 h-10 rounded-full bg-[#E4EFE8] dark:bg-[#1E3B2F] text-[#123D30] dark:text-[#D9B96E] flex items-center justify-center shrink-0">
                          <Clock className="w-5 h-5" />
                        </div>
                        <div className="min-w-0">
                          <p className="font-bold text-xs text-[#123D30] dark:text-[#E5C97B]">
                            مواقيت الصلاة والأذان
                          </p>
                          <p className="text-[11px] text-[#4B5852] dark:text-[#9CB0A6] mt-0.5 truncate tabular-nums">
                            {prayerProps.nextPrayer
                              ? `${prayerProps.nextPrayer.nextLabel} ${prayerProps.nextPrayer.nextTimeFormatted} · متبقي ${prayerProps.nextPrayer.countdownArabic}`
                              : 'عرض المواقيت وتشغيل الأذان'}
                          </p>
                        </div>
                      </div>
                      <ChevronLeft className="w-4 h-4 text-[#123D30] dark:text-[#D9B96E] shrink-0" />
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setQuranViewMode('tafsir');
                        onTabChange('quran');
                      }}
                      className="w-full bg-[#F4EFE0] dark:bg-[#1A2620] rounded-[18px] border border-[#D9B96E] dark:border-[#3B3422] p-3.5 text-right hover:border-[#123D30] dark:hover:border-[#D9B96E] transition-colors flex items-center justify-between gap-3 cursor-pointer"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="w-10 h-10 rounded-full bg-[#123D30] dark:bg-[#D9B96E] text-[#D9B96E] dark:text-[#0E1512] flex items-center justify-center shrink-0">
                          <Headphones className="w-5 h-5" />
                        </div>
                        <div className="min-w-0">
                          <p className="font-bold text-xs text-[#123D30] dark:text-[#E5C97B]">
                            حلقات الشيخ الشعراوي والتفسير
                          </p>
                          <p className="text-[11px] text-[#4B5852] dark:text-[#9CB0A6] mt-0.5 truncate">
                            ١١١٧ حلقة صوتية كاملة + ٩ كتب تفسير
                          </p>
                        </div>
                      </div>
                      <ChevronLeft className="w-4 h-4 text-[#123D30] dark:text-[#D9B96E] shrink-0" />
                    </button>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* TAB 2: QURAN */}
          {activeTab === 'quran' && (
            <div className="flex flex-col h-full min-h-0">
              {/* AppBar */}
              <div className="bg-[#123D30] dark:bg-[#0B241C] text-white px-4 py-2.5 flex items-center justify-between gap-2 shrink-0 border-b border-transparent dark:border-[#1E2B25]">
                <div className="min-w-0">
                  <h3 className="font-bold text-base leading-tight">المصحف الشريف</h3>
                  {!isOriginal && (
                    <p className="text-[11px] text-[#D9B96E] truncate">
                      {quranViewMode === 'tafsir'
                        ? `تفسير وخواطر سورة ${(SURAH_INDEX.find((s) => s.number === surahNumber) || activeSurah).name}`
                        : `سورة ${(SURAH_INDEX.find((s) => s.number === surahNumber) || activeSurah).name} · آية ${activeAyah}`}
                    </p>
                  )}
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  {!isOriginal && (
                    <button
                      type="button"
                      onClick={() => setIsExpandedReader(true)}
                      className="inline-flex items-center gap-1.5 px-2.5 h-9 rounded-full bg-white/15 hover:bg-white/25 text-xs font-bold text-white cursor-pointer"
                      title="تكبير المصحف بملء الشاشة"
                      aria-label="تكبير المصحف بملء الشاشة"
                    >
                      <Maximize2 className="w-3.5 h-3.5 text-[#D9B96E]" />
                      <span>تكبير</span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={handleToggleBookmark}
                    className="w-9 h-9 rounded-full hover:bg-white/10 flex items-center justify-center cursor-pointer"
                    title="إضافة علامة"
                    aria-label="إضافة علامة"
                  >
                    <Bookmark
                      className={`w-4 h-4 ${
                        !isOriginal && isBookmarked ? 'fill-[#D9B96E] text-[#D9B96E]' : ''
                      }`}
                    />
                  </button>
                </div>
              </div>

              <div className="p-2.5 flex-1 min-h-0 flex flex-col gap-2">
                {/* Segmented control */}
                <div className="grid grid-cols-2 bg-[#ECE9DF] dark:bg-[#15201B] p-1 rounded-full shrink-0 gap-1 border border-transparent dark:border-[#24352D]">
                  <button
                    type="button"
                    onClick={() => setQuranViewMode('electronic')}
                    className={`py-1.5 px-2 rounded-full text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap ${
                      quranViewMode === 'electronic'
                        ? 'bg-white dark:bg-[#1F3129] text-[#123D30] dark:text-[#E5C97B] shadow-xs'
                        : 'text-[#4B5852] dark:text-[#9CB0A6]'
                    }`}
                  >
                    <FileText className="w-3.5 h-3.5 shrink-0" />
                    <span>المصحف الإلكتروني</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setQuranViewMode('tafsir')}
                    className={`py-1.5 px-2 rounded-full text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap ${
                      quranViewMode === 'tafsir'
                        ? 'bg-white dark:bg-[#1F3129] text-[#123D30] dark:text-[#E5C97B] shadow-xs'
                        : 'text-[#4B5852] dark:text-[#9CB0A6]'
                    }`}
                  >
                    <BookOpenText className="w-3.5 h-3.5 shrink-0" />
                    <span>التفسير والشعراوي</span>
                  </button>
                </div>

                {/* Surah Jump Bar */}
                {!isOriginal && quranViewMode !== 'tafsir' && (
                  <div className="flex items-center gap-2 shrink-0">
                    <select
                      value={surahNumber}
                      onChange={(e) => {
                        const surahNum = Number(e.target.value);
                        handleSelectSurah(surahNum, false);
                      }}
                      aria-label="اختر السورة"
                      className="flex-1 min-w-0 bg-white dark:bg-[#15201B] border border-[#DCD7C9] dark:border-[#24352D] rounded-xl px-2.5 py-1.5 text-xs font-semibold text-[#17201C] dark:text-[#F1EDE2] focus:outline-none focus:border-[#123D30] dark:focus:border-[#D9B96E]"
                    >
                      {SURAH_INDEX.map((s) => (
                        <option key={s.number} value={s.number} className="dark:bg-[#15201B] dark:text-[#F1EDE2]">
                          {s.number}. سورة {s.name} (ص {s.startPage})
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                {/* Reading Surface */}
                <div
                  className={`flex-1 min-h-0 bg-[#FFFCF4] dark:bg-[#111A16] border border-[#D9B96E] dark:border-[#3B3422] rounded-2xl p-2 flex flex-col ${
                    isOriginal || quranViewMode === 'tafsir'
                      ? 'overflow-y-auto thin-scroll items-center justify-start text-center'
                      : 'overflow-hidden'
                  }`}
                >
                  {isOriginal ? (
                    <div className="space-y-3 p-4 my-auto">
                      <p className="text-base font-bold text-[#123D30] dark:text-[#D9B96E]">المصحف النصي</p>
                      <p className="text-sm leading-loose text-[#17201C] dark:text-[#F1EDE2]">
                        سيظهر هنا النص العثماني المعتمد بعد إضافة حزمة القرآن المراجعة.
                      </p>
                      <p className="text-[11px] text-black/55 dark:text-[#9CB0A6] leading-relaxed">
                        هذا موضع مخصص للمحتوى القرآني الموثق، وليس نصاً قرآنياً تجريبياً.
                      </p>
                    </div>
                  ) : quranViewMode === 'tafsir' ? (
                    <TafsirAndShaarawyView
                      surahNumber={surahNumber}
                      activeAyah={activeAyah}
                      onChangeSurahAyah={onChangeSurahAyah}
                      shaarawyPlayer={shaarawyPlayer}
                      compact
                    />
                  ) : (
                    <InteractiveMushafReader
                      surahData={surahData}
                      surahLoading={surahLoading}
                      surahError={surahError}
                      onRetrySurah={() => setSurahReloadSeed((s) => s + 1)}
                      surahNumber={surahNumber}
                      activeAyah={activeAyah}
                      onSelectAyah={handleSelectAyah}
                      reciterId={reciterId}
                      onChangeReciter={setReciterId}
                      isPlaying={isPlaying}
                      audioLoading={audioLoading}
                      audioError={audioError}
                      onTogglePlay={() => setIsPlaying((p) => !p)}
                      repeatAyah={repeatAyah}
                      onToggleRepeat={() => setRepeatAyah((r) => !r)}
                      playbackRate={playbackRate}
                      onCycleRate={handleCyclePlaybackRate}
                      onOpenTafsir={() => setQuranViewMode('tafsir')}
                      onExpandScreen={() => setIsExpandedReader(true)}
                      compact
                    />
                  )}
                </div>

                {/* Pagination */}
                {quranViewMode === 'electronic' && !isOriginal && (
                  <div className="flex items-center justify-between px-2 py-0.5 shrink-0">
                    <button
                      type="button"
                      disabled={surahNumber <= 1}
                      onClick={() => handleSelectSurah(Math.max(1, surahNumber - 1), false)}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg hover:bg-black/5 dark:hover:bg-white/10 disabled:opacity-30 text-xs font-semibold text-[#123D30] dark:text-[#E5C97B] cursor-pointer"
                    >
                      <ChevronRight className="w-4 h-4" />
                      <span>السورة السابقة</span>
                    </button>
                    <span className="text-[11px] font-semibold tabular-nums text-[#5A6660] dark:text-[#9CB0A6]">
                      سورة {surahNumber} / 114
                    </span>
                    <button
                      type="button"
                      disabled={surahNumber >= 114}
                      onClick={() => handleSelectSurah(Math.min(114, surahNumber + 1), false)}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg hover:bg-black/5 dark:hover:bg-white/10 disabled:opacity-30 text-xs font-semibold text-[#123D30] dark:text-[#E5C97B] cursor-pointer"
                    >
                      <span>السورة التالية</span>
                      <ChevronLeft className="w-4 h-4" />
                    </button>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* TAB 3: GROUPS */}
          {activeTab === 'groups' && (
            <div className="flex flex-col h-full">
              {/* AppBar */}
              <div className="bg-[#123D30] dark:bg-[#0B241C] text-white px-4 py-3 flex items-center gap-2 shrink-0 border-b border-transparent dark:border-[#1E2B25]">
                {groupSubView.type !== 'list' && (
                  <button
                    type="button"
                    onClick={() => {
                      setFormError(null);
                      setGroupSubView({ type: 'list' });
                    }}
                    className="w-8 h-8 rounded-full hover:bg-white/10 flex items-center justify-center cursor-pointer"
                    aria-label="رجوع"
                  >
                    <ChevronRight className="w-5 h-5" />
                  </button>
                )}
                <h3 className="font-bold text-base">
                  {groupSubView.type === 'create'
                    ? 'إنشاء مجموعة جديدة'
                    : groupSubView.type === 'detail' && activeGroup
                    ? activeGroup.name
                    : 'الختمات الجماعية'}
                </h3>
              </div>

              {/* Group List */}
              {groupSubView.type === 'list' && (
                <div className="p-4 space-y-3 pb-20 relative">
                  <div>
                    <h4 className="font-bold text-base text-[#17201C] dark:text-[#F1EDE2]">
                      اجتمعوا على قراءة القرآن الكريم
                    </h4>
                    <p className="text-xs text-black/60 dark:text-[#9CB0A6] mt-1">
                      تصفّح الختمات المتاحة وادخل فيها، أو أنشئ ختمة للعائلة والأصدقاء.
                    </p>
                  </div>

                  {!signedIn && (
                    <div className="bg-[#FAF6EC] dark:bg-[#1A2620] rounded-[18px] border border-[#D9B96E] dark:border-[#3B3422] p-3.5 space-y-2.5">
                      <div className="flex items-center justify-between gap-2.5">
                        <div className="min-w-0">
                          <p className="font-bold text-xs text-[#123D30] dark:text-[#E5C97B]">
                            متاح للجميع · يمكنك الدخول لأي ختمة عامة
                          </p>
                          <p className="text-[11px] text-[#4B5852] dark:text-[#9CB0A6] mt-0.5 leading-relaxed">
                            سجّل بحساب Google لحجز الأجزاء باسمك وإنشاء ختمات جديدة.
                          </p>
                        </div>
                        <button
                          type="button"
                          disabled={authBusy}
                          onClick={handleGoogleLogin}
                          className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#123D30] dark:bg-[#D9B96E] text-white dark:text-[#0E1512] text-[11px] font-bold shrink-0 hover:opacity-90 disabled:opacity-60 transition-opacity cursor-pointer"
                        >
                          <LogIn className="w-3.5 h-3.5" />
                          <span>{authBusy ? 'جاري الدخول...' : 'دخول Google'}</span>
                        </button>
                      </div>
                      {authError && (
                        <p className="text-[11px] text-[#DC2626] dark:text-[#FCA5A5] bg-[#FEE2E2] dark:bg-[#3F1616] rounded-xl px-3 py-2 leading-relaxed">
                          {authError}
                        </p>
                      )}
                    </div>
                  )}

                  {groups.length === 0 ? (
                    <div className="bg-white dark:bg-[#15201B] rounded-[20px] border border-[#EAE7DE] dark:border-[#24352D] p-5 text-center space-y-3">
                      <div className="w-12 h-12 mx-auto rounded-full bg-[#E4EFE8] dark:bg-[#1E3B2F] text-[#123D30] dark:text-[#D9B96E] flex items-center justify-center">
                        <Users className="w-6 h-6" />
                      </div>
                      <div className="space-y-1">
                        <p className="font-bold text-sm text-[#17201C] dark:text-[#F1EDE2]">
                          لا توجد ختمات متاحة حالياً
                        </p>
                        <p className="text-xs text-black/60 dark:text-[#9CB0A6] leading-relaxed">
                          ابدأ بإنشاء أول ختمة عامة الآن ليتمكن الجميع من رؤيتها والمشاركة فيها.
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          setFormError(null);
                          setGroupSubView({ type: 'create' });
                        }}
                        className="inline-flex items-center justify-center gap-1.5 px-5 py-2.5 rounded-full bg-[#123D30] dark:bg-[#D9B96E] text-white dark:text-[#0E1512] text-xs font-bold hover:opacity-90 transition-opacity cursor-pointer"
                      >
                        <Plus className="w-4 h-4" />
                        <span>إنشاء ختمة جديدة</span>
                      </button>
                    </div>
                  ) : (
                    groups.map((grp) => {
                      const done = grp.assignments.filter((a) => a.completed).length;
                      const pct = Math.round((done / 30) * 100);
                      return (
                        <button
                          key={grp.id}
                          type="button"
                          onClick={() => {
                            if (isOriginal) {
                              notify(
                                'في الكود الأصلي: بطاقات المجموعات ثابتة ولا تفتح شاشة التفاصيل.'
                              );
                              return;
                            }
                            setGroupSubView({ type: 'detail', groupId: grp.id });
                          }}
                          className="w-full text-right bg-white dark:bg-[#15201B] rounded-[18px] border border-[#EAE7DE] dark:border-[#24352D] p-4 space-y-3 hover:border-[#123D30]/40 dark:hover:border-[#D9B96E]/50 transition-colors cursor-pointer"
                        >
                          <div className="flex items-center gap-3">
                            <div className="w-10 h-10 rounded-full bg-[#E4EFE8] dark:bg-[#1E3B2F] text-[#123D30] dark:text-[#D9B96E] flex items-center justify-center shrink-0">
                              <Users className="w-5 h-5" />
                            </div>
                            <div className="flex-1 min-w-0">
                              <p className="font-bold text-sm text-[#17201C] dark:text-[#F1EDE2] truncate">
                                {grp.name}
                              </p>
                              <p className="text-xs text-black/55 dark:text-[#9CB0A6]">
                                {grp.privacy === 'public' ? 'عامة · متاحة للجميع' : 'خاصة'} ·{' '}
                                {FREQUENCY_LABEL[grp.frequency]} ·{' '}
                                <span className="tabular-nums">{grp.members.length} أعضاء</span>
                              </p>
                            </div>
                            <ChevronLeft className="w-4 h-4 text-black/45 dark:text-[#9CB0A6] shrink-0" />
                          </div>
                          <div>
                            <div className="h-1.5 w-full bg-[#E8E5DC] dark:bg-[#24352D] rounded-full overflow-hidden">
                              <div
                                className="h-full bg-[#123D30] dark:bg-[#D9B96E] transition-all"
                                style={{ width: `${pct}%` }}
                              />
                            </div>
                            <p className="text-[11px] text-black/55 dark:text-[#9CB0A6] mt-1.5 tabular-nums">
                              {pct}% مكتمل ({done} / 30 جزء)
                            </p>
                          </div>
                        </button>
                      );
                    })
                  )}

                  {/* Floating Action Button */}
                  <div className="sticky bottom-3 flex justify-end pt-2 pointer-events-none">
                    <button
                      type="button"
                      onClick={() => {
                        setFormError(null);
                        setGroupSubView({ type: 'create' });
                      }}
                      className="pointer-events-auto inline-flex items-center gap-2 bg-[#123D30] dark:bg-[#D9B96E] text-white dark:text-[#0E1512] text-xs font-semibold px-4 py-3 rounded-2xl shadow-lg hover:bg-[#0D3025] dark:hover:bg-[#cca958] transition-colors cursor-pointer"
                    >
                      <Plus className="w-4 h-4" />
                      <span>إنشاء ختمة</span>
                    </button>
                  </div>
                </div>
              )}

              {/* Create Group Form (Manual + WhatsApp Import) */}
              {groupSubView.type === 'create' && (
                <form onSubmit={handleCreateGroupSubmit} className="p-4 space-y-3.5">
                  {!isOriginal && (
                    <div className="grid grid-cols-2 bg-[#ECE9DF] dark:bg-[#15201B] p-1 rounded-full border border-transparent dark:border-[#24352D]">
                      <button
                        type="button"
                        onClick={() => {
                          setCreateMode('whatsapp');
                          setFormError(null);
                        }}
                        className={`py-1.5 px-2.5 rounded-full text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
                          createMode === 'whatsapp'
                            ? 'bg-white dark:bg-[#1F3129] text-[#123D30] dark:text-[#E5C97B] shadow-xs'
                            : 'text-[#4B5852] dark:text-[#9CB0A6]'
                        }`}
                      >
                        <MessageSquareText className="w-3.5 h-3.5" />
                        <span>استيراد من واتساب</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setCreateMode('manual');
                          setFormError(null);
                        }}
                        className={`py-1.5 px-2.5 rounded-full text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
                          createMode === 'manual'
                            ? 'bg-white dark:bg-[#1F3129] text-[#123D30] dark:text-[#E5C97B] shadow-xs'
                            : 'text-[#4B5852] dark:text-[#9CB0A6]'
                        }`}
                      >
                        <Users className="w-3.5 h-3.5" />
                        <span>إنشاء يدوي</span>
                      </button>
                    </div>
                  )}

                  {createMode === 'whatsapp' && !isOriginal ? (
                    <div className="space-y-3">
                      <div className="flex items-center justify-between gap-2">
                        <label className="text-xs font-bold text-[#17201C] dark:text-[#F1EDE2]">
                          الصق رسالة قائمة الختمة من واتساب
                        </label>
                        <button
                          type="button"
                          onClick={() => setWhatsappInput(SAMPLE_WHATSAPP_KHATMA_TEXT)}
                          className="text-[11px] font-semibold text-[#123D30] dark:text-[#D9B96E] underline underline-offset-4 cursor-pointer whitespace-nowrap"
                        >
                          إدراج تنسيق جاهز
                        </button>
                      </div>
                      <textarea
                        rows={7}
                        value={whatsappInput}
                        onChange={(e) => setWhatsappInput(e.target.value)}
                        placeholder={`مثال:\n1- مشارك ١\n2- مشارك ٢ ✅\n3- مشارك ٣`}
                        className="w-full rounded-xl border border-[#D4CFC2] dark:border-[#24352D] bg-white dark:bg-[#15201B] p-3 text-xs leading-relaxed text-[#17201C] dark:text-[#F1EDE2] focus:outline-none focus:border-[#123D30] dark:focus:border-[#D9B96E] thin-scroll"
                      />
                      <div className="space-y-1.5">
                        <label className="block text-xs font-bold text-[#17201C] dark:text-[#F1EDE2]">
                          اسم مخصص (اختياري)
                        </label>
                        <input
                          type="text"
                          value={newGroupName}
                          onChange={(e) => setNewGroupName(e.target.value)}
                          placeholder="يُستخرج تلقائياً من الرسالة إن تُرك فارغاً"
                          className="w-full rounded-xl border border-[#D4CFC2] dark:border-[#24352D] bg-white dark:bg-[#15201B] px-3.5 py-2 text-xs text-[#17201C] dark:text-[#F1EDE2] focus:outline-none focus:border-[#123D30] dark:focus:border-[#D9B96E]"
                        />
                      </div>
                    </div>
                  ) : (
                    <>
                      <div className="space-y-1.5">
                        <label className="block text-xs font-bold text-[#17201C] dark:text-[#F1EDE2]">
                          اسم المجموعة
                        </label>
                        <input
                          type="text"
                          value={newGroupName}
                          onChange={(e) => setNewGroupName(e.target.value)}
                          placeholder="مثال: ختمة رمضان المبارك"
                          className="w-full rounded-xl border border-[#D4CFC2] dark:border-[#24352D] bg-white dark:bg-[#15201B] px-3.5 py-2.5 text-sm text-[#17201C] dark:text-[#F1EDE2] focus:outline-none focus:border-[#123D30] dark:focus:border-[#D9B96E]"
                        />
                      </div>

                      <div className="space-y-1.5">
                        <label className="block text-xs font-bold text-[#17201C] dark:text-[#F1EDE2]">
                          نوع الختمة
                        </label>
                        <select
                          value={newGroupFreq}
                          onChange={(e) =>
                            setNewGroupFreq(e.target.value as GroupItem['frequency'])
                          }
                          className="w-full rounded-xl border border-[#D4CFC2] dark:border-[#24352D] bg-white dark:bg-[#15201B] px-3.5 py-2.5 text-sm text-[#17201C] dark:text-[#F1EDE2] focus:outline-none focus:border-[#123D30] dark:focus:border-[#D9B96E]"
                        >
                          <option value="daily">يومية</option>
                          <option value="weekly">أسبوعية</option>
                          <option value="monthly">شهرية</option>
                          <option value="custom">مدة مخصصة</option>
                        </select>
                      </div>

                      <div className="space-y-1.5">
                        <label className="block text-xs font-bold text-[#17201C] dark:text-[#F1EDE2]">
                          خصوصية المجموعة
                        </label>
                        <select
                          value={newGroupPrivacy}
                          onChange={(e) =>
                            setNewGroupPrivacy(e.target.value as GroupItem['privacy'])
                          }
                          className="w-full rounded-xl border border-[#D4CFC2] dark:border-[#24352D] bg-white dark:bg-[#15201B] px-3.5 py-2.5 text-sm text-[#17201C] dark:text-[#F1EDE2] focus:outline-none focus:border-[#123D30] dark:focus:border-[#D9B96E]"
                        >
                          <option value="private">خاصة برابط دعوة</option>
                          <option value="public">عامة</option>
                        </select>
                      </div>
                    </>
                  )}

                  {!signedIn && standalone && onGoogleSignIn && (
                    <div className="bg-[#FAF6EC] dark:bg-[#1A2620] border border-[#D9B96E] dark:border-[#3B3422] rounded-xl p-3 space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-semibold text-[#123D30] dark:text-[#E5C97B]">
                          سجّل بحساب Google لحفظ مجموعاتك على Firebase
                        </span>
                        <button
                          type="button"
                          disabled={authBusy}
                          onClick={handleGoogleLogin}
                          className="px-3 py-1.5 rounded-lg bg-[#123D30] dark:bg-[#D9B96E] text-white dark:text-[#0E1512] text-xs font-bold shrink-0 cursor-pointer disabled:opacity-60"
                        >
                          {authBusy ? 'جاري الدخول...' : 'تسجيل الدخول'}
                        </button>
                      </div>
                      {authError && (
                        <p className="text-[11px] text-[#DC2626] dark:text-[#FCA5A5] leading-relaxed">
                          {authError}
                        </p>
                      )}
                    </div>
                  )}

                  {formError && (
                    <p className="text-xs text-[#DC2626] dark:text-[#FCA5A5] font-medium bg-[#FEE2E2] dark:bg-[#3F1616] rounded-xl px-3 py-2">
                      {formError}
                    </p>
                  )}

                  <button
                    type="submit"
                    disabled={creatingGroup || authBusy}
                    className="w-full bg-[#123D30] dark:bg-[#D9B96E] text-white dark:text-[#0E1512] text-sm font-semibold py-3 rounded-full hover:bg-[#0E3127] dark:hover:bg-[#cca958] disabled:opacity-60 transition-colors cursor-pointer"
                  >
                    {creatingGroup
                      ? 'جاري إنشاء الختمة...'
                      : !signedIn && standalone && onGoogleSignIn
                      ? 'تسجيل الدخول وإنشاء الختمة'
                      : createMode === 'whatsapp' && !isOriginal
                      ? 'تحويل الرسالة إلى ختمة تفاعلية'
                      : 'إنشاء المجموعة'}
                  </button>
                </form>
              )}

              {/* Group Detail Loading / Not Found Fallback */}
              {groupSubView.type === 'detail' && !activeGroup && (
                <div className="p-6 text-center space-y-3">
                  <div className="w-12 h-12 mx-auto rounded-full bg-[#E4EFE8] dark:bg-[#1E3B2F] text-[#123D30] dark:text-[#D9B96E] flex items-center justify-center">
                    <Users className="w-6 h-6" />
                  </div>
                  <p className="font-bold text-sm text-[#17201C] dark:text-[#F1EDE2]">
                    جاري تحميل بيانات الختمة...
                  </p>
                  <p className="text-xs text-black/60 dark:text-[#9CB0A6] leading-relaxed">
                    إذا كانت هذه الختمة خاصة، يرجى تسجيل الدخول بحساب Google المصرّح له أو العودة لقائمة الختمات المتاحة.
                  </p>
                  <button
                    type="button"
                    onClick={() => setGroupSubView({ type: 'list' })}
                    className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-full bg-[#123D30] dark:bg-[#D9B96E] text-white dark:text-[#0E1512] text-xs font-bold cursor-pointer"
                  >
                    <span>العودة للختمات المتاحة</span>
                  </button>
                </div>
              )}

              {/* Group Detail (30 Juz In-App Tracker + Push Notifications) */}
              {groupSubView.type === 'detail' && activeGroup && (() => {
                const doneCount = activeGroup.assignments.filter((a) => a.completed).length;
                const pendingAssignments = activeGroup.assignments.filter((a) => !a.completed);
                const groupAlerts = allNotifications.filter((n) => n.groupId === activeGroup.id);

                const handleDispatchNotification = async (
                  mode: 'pending' | 'all' | 'single',
                  message: string,
                  singleItem?: { juz: number; assignee: string }
                ) => {
                  const trimmed = message.trim();
                  if (!trimmed) return;
                  const audienceLabel =
                    mode === 'single' && singleItem
                      ? `تذكير فردي · ${singleItem.assignee}`
                      : mode === 'pending'
                      ? `المتبقون (${pendingAssignments.length} قراء)`
                      : `كل الأعضاء (${activeGroup.assignments.length})`;

                  const title =
                    mode === 'single' && singleItem
                      ? `تذكير بقراءة الجزء ${singleItem.juz}`
                      : mode === 'pending'
                      ? 'تذكير للمتبقين في الختمة'
                      : 'تنبيه لجميع أعضاء المجموعة';

                  if (activeGroup.isCloud && !firebaseUser) {
                    setGuestAuthPromptJuz(singleItem?.juz || 1);
                    return;
                  }

                  if (activeGroup.isCloud && firebaseUser) {
                    try {
                      await sendGroupNotificationInFirestore({
                        user: firebaseUser,
                        group: {
                          id: activeGroup.id,
                          name: activeGroup.name,
                          founderId: activeGroup.founderId || firebaseUser.uid,
                          founderName: activeGroup.founderName,
                          frequency: activeGroup.frequency,
                          privacy: activeGroup.privacy,
                          memberIds: activeGroup.memberIds || [firebaseUser.uid],
                          memberNames: activeGroup.members,
                          completedParts: doneCount,
                          totalParts: 30,
                        },
                        title,
                        body: trimmed,
                        audienceLabel,
                        targetJuz: singleItem?.juz || 0,
                      });
                      setShowSendNotifSheet(false);
                      notify(`تم حفظ وإرسال الإشعار عبر Firebase إلى ${audienceLabel}`);
                    } catch {
                      notify('تعذر إرسال الإشعار، تأكد من صلاحية العضوية والاتصال.');
                    }
                    return;
                  }

                  const newNotif: GroupNotification = {
                    id: `n_${Date.now()}`,
                    groupId: activeGroup.id,
                    groupName: activeGroup.name,
                    title,
                    body: trimmed,
                    audienceLabel,
                    timeLabel: 'الآن',
                    read: false,
                    targetJuz: singleItem?.juz,
                  };
                  setNotifications((prev) => [newNotif, ...prev]);
                  setShowSendNotifSheet(false);
                  notify(
                    mode === 'single' && singleItem
                      ? `تم إرسال إشعار تذكير إلى ${singleItem.assignee} (الجزء ${singleItem.juz})`
                      : `تم إرسال الإشعار داخل التطبيق إلى ${audienceLabel}`
                  );
                };

                const handleCopyInviteLink = async () => {
                  const link = `${window.location.origin}/?group=${encodeURIComponent(activeGroup.id)}`;
                  try {
                    await navigator.clipboard.writeText(link);
                  } catch {
                    // ignore clipboard fallback
                  }
                  notify(`تم نسخ رابط دعوة المجموعة: ${link}`);
                };

                return (
                  <div className="p-3.5 space-y-3">
                    {/* Progress & Notification Actions Card */}
                    <div className="bg-white dark:bg-[#15201B] rounded-[18px] border border-[#EAE7DE] dark:border-[#24352D] p-3.5 space-y-3">
                      <div className="flex items-center justify-between gap-2">
                        <div className="min-w-0">
                          <p className="text-[11px] text-black/55 dark:text-[#9CB0A6] truncate">
                            {FREQUENCY_LABEL[activeGroup.frequency]} · المؤسس:{' '}
                            <span className="font-semibold text-[#123D30] dark:text-[#E5C97B]">
                              {activeGroup.founderName}
                            </span>
                          </p>
                          <p className="text-sm font-bold text-[#17201C] dark:text-[#F1EDE2] mt-0.5 tabular-nums">
                            {doneCount} من 30 جزءاً مكتملاً
                          </p>
                        </div>

                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            onClick={handleCopyInviteLink}
                            className="p-1.5 rounded-lg border border-[#E5E2D8] dark:border-[#24352D] bg-[#F6F5F0] dark:bg-[#0E1512] hover:bg-[#E4EFE8] dark:hover:bg-[#1E3B2F] text-[#123D30] dark:text-[#D9B96E] cursor-pointer"
                            title="نسخ رابط دعوة للمجموعة"
                            aria-label="نسخ رابط الدعوة"
                          >
                            <Link2 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleCopyWhatsAppReport(activeGroup)}
                            className="p-1.5 rounded-lg border border-[#E5E2D8] dark:border-[#24352D] bg-[#F6F5F0] dark:bg-[#0E1512] hover:bg-[#E4EFE8] dark:hover:bg-[#1E3B2F] text-[#123D30] dark:text-[#D9B96E] cursor-pointer"
                            title="نسخ التقرير كرسالة واتساب"
                            aria-label="نسخ التقرير"
                          >
                            <Copy className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>

                      <div className="h-1.5 w-full bg-[#E8E5DC] dark:bg-[#24352D] rounded-full overflow-hidden">
                        <div
                          className="h-full bg-[#123D30] dark:bg-[#D9B96E] transition-all"
                          style={{ width: `${Math.round((doneCount / 30) * 100)}%` }}
                        />
                      </div>

                      {/* Primary In-App Notification Trigger or Guest Sign-In Callout */}
                      {signedIn ? (
                        <button
                          type="button"
                          onClick={() => {
                            setNotifTargetMode(pendingAssignments.length > 0 ? 'pending' : 'all');
                            setShowSendNotifSheet(true);
                          }}
                          className="w-full inline-flex items-center justify-center gap-2 px-3 py-2.5 rounded-xl bg-[#123D30] dark:bg-[#1F4A3B] hover:bg-[#0D3025] dark:hover:bg-[#265B49] text-white text-xs font-bold transition-colors cursor-pointer"
                        >
                          <BellRing className="w-4 h-4 text-[#D9B96E] shrink-0" />
                          <span>
                            {pendingAssignments.length > 0
                              ? `إرسال إشعار للمتبقين (${pendingAssignments.length})`
                              : 'إرسال إشعار لجميع الأعضاء'}
                          </span>
                        </button>
                      ) : (
                        <button
                          type="button"
                          disabled={authBusy}
                          onClick={handleGoogleLogin}
                          className="w-full inline-flex items-center justify-center gap-2 px-3 py-2.5 rounded-xl bg-[#123D30] dark:bg-[#D9B96E] text-white dark:text-[#0E1512] text-xs font-bold transition-colors cursor-pointer disabled:opacity-60"
                        >
                          <LogIn className="w-4 h-4 shrink-0" />
                          <span>
                            {authBusy
                              ? 'جاري تسجيل الدخول...'
                              : 'سجّل بحساب Google لحجز جزء وإتمام القراءة باسمك'}
                          </span>
                        </button>
                      )}

                      {/* Sub-navigation: Parts vs Notification Log + List/Grid switch */}
                      <div className="flex items-center justify-between gap-2 pt-0.5">
                        <div className="grid grid-cols-2 bg-[#ECE9DF] dark:bg-[#0E1512] p-0.5 rounded-lg flex-1">
                          <button
                            type="button"
                            onClick={() => setDetailSection('parts')}
                            className={`py-1 px-2 rounded-md text-[11px] font-bold transition-colors cursor-pointer ${
                              detailSection === 'parts'
                                ? 'bg-white dark:bg-[#1F3129] text-[#123D30] dark:text-[#E5C97B] shadow-xs'
                                : 'text-[#4B5852] dark:text-[#9CB0A6]'
                            }`}
                          >
                            الأجزاء (30)
                          </button>
                          <button
                            type="button"
                            onClick={() => setDetailSection('alerts')}
                            className={`py-1 px-2 rounded-md text-[11px] font-bold transition-colors cursor-pointer tabular-nums ${
                              detailSection === 'alerts'
                                ? 'bg-white dark:bg-[#1F3129] text-[#123D30] dark:text-[#E5C97B] shadow-xs'
                                : 'text-[#4B5852] dark:text-[#9CB0A6]'
                            }`}
                          >
                            سجل الإشعارات ({groupAlerts.length})
                          </button>
                        </div>

                        {detailSection === 'parts' && (
                          <div className="flex items-center gap-0.5 bg-[#F6F5F0] dark:bg-[#0E1512] p-0.5 rounded-lg border border-[#E5E2D8] dark:border-[#24352D] shrink-0">
                            <button
                              type="button"
                              onClick={() => setDetailLayout('list')}
                              className={`p-1 rounded-md cursor-pointer ${
                                detailLayout === 'list'
                                  ? 'bg-white dark:bg-[#1F3129] text-[#123D30] dark:text-[#E5C97B] shadow-xs'
                                  : 'text-[#5A6660] dark:text-[#9CB0A6]'
                              }`}
                              title="عرض قائمة"
                              aria-label="عرض قائمة"
                            >
                              <List className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setDetailLayout('grid')}
                              className={`p-1 rounded-md cursor-pointer ${
                                detailLayout === 'grid'
                                  ? 'bg-white dark:bg-[#1F3129] text-[#123D30] dark:text-[#E5C97B] shadow-xs'
                                  : 'text-[#5A6660] dark:text-[#9CB0A6]'
                              }`}
                              title="عرض شبكة"
                              aria-label="عرض شبكة"
                            >
                              <LayoutGrid className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Section 1: 30 Juz Parts */}
                    {detailSection === 'parts' ? (
                      detailLayout === 'list' ? (
                        <div className="bg-white dark:bg-[#15201B] rounded-[18px] border border-[#EAE7DE] dark:border-[#24352D] divide-y divide-[#F0EDE4] dark:divide-[#1F2E27] overflow-hidden">
                          {activeGroup.assignments.map((item) => {
                            const isMine = isCurrentUserAssignee(item);
                            const startPg = getStartPageForJuz(item.juz);
                            return (
                              <div
                                key={item.juz}
                                className={`px-3 py-2.5 flex items-center justify-between gap-1.5 ${
                                  isMine ? 'bg-[#FFFCF4] dark:bg-[#1A251F]' : ''
                                }`}
                              >
                                <button
                                  type="button"
                                  onClick={() => handleToggleJuz(activeGroup.id, item.juz)}
                                  className="flex-1 min-w-0 flex items-center gap-2 text-right cursor-pointer"
                                >
                                  <span
                                    className={`w-5 h-5 rounded-md border flex items-center justify-center shrink-0 transition-colors ${
                                      item.completed
                                        ? 'bg-[#15803D] border-[#15803D] text-white'
                                        : 'border-[#C9C3B4] dark:border-[#394D43] bg-white dark:bg-[#0E1512]'
                                    }`}
                                  >
                                    {item.completed && <Check className="w-3.5 h-3.5" />}
                                  </span>
                                  <span className="text-xs font-bold text-[#123D30] dark:text-[#D9B96E] tabular-nums w-5 shrink-0">
                                    {item.juz}-
                                  </span>
                                  <span
                                    className={`text-xs truncate ${
                                      item.completed
                                        ? 'text-[#17201C] dark:text-[#F1EDE2] font-semibold'
                                        : 'text-[#4B5852] dark:text-[#9CB0A6] font-medium'
                                    }`}
                                  >
                                    {isMine ? currentUserDisplayName : item.assignee}
                                  </span>
                                  {isMine && (
                                    <span className="text-[10px] font-bold text-[#9A6B16] dark:text-[#E5C97B] shrink-0">
                                      (أنت)
                                    </span>
                                  )}
                                </button>

                                <div className="flex items-center gap-1 shrink-0">
                                  {!item.completed && (
                                    <>
                                      <button
                                        type="button"
                                        onClick={() => handleToggleJuz(activeGroup.id, item.juz)}
                                        className="px-2 py-1 rounded-lg bg-[#E4EFE8] dark:bg-[#1E3B2F] hover:bg-[#123D30] dark:hover:bg-[#D9B96E] hover:text-white dark:hover:text-[#0E1512] text-[#123D30] dark:text-[#E5C97B] text-[10px] font-bold transition-colors whitespace-nowrap cursor-pointer"
                                        title={`تسجيل تم القراءة للجزء ${item.juz} وإبلاغ المؤسس`}
                                      >
                                        {item.assignee === 'متاح للحجز' && !item.assigneeUid
                                          ? 'حجز وإتمام'
                                          : 'تم القراءة'}
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() =>
                                          handleDispatchNotification(
                                            'single',
                                            `تذكير لطيف: لم يُسجَّل إتمام الجزء ${item.juz} بعد في ${activeGroup.name}.`,
                                            { juz: item.juz, assignee: item.assignee }
                                          )
                                        }
                                        className="p-1.5 rounded-lg bg-[#FEF3C7] dark:bg-[#3A2E14] hover:bg-[#FDE68A] dark:hover:bg-[#4B3B1A] text-[#92400E] dark:text-[#F4DC96] cursor-pointer"
                                        title={`إرسال إشعار تذكير إلى ${item.assignee}`}
                                        aria-label={`تذكير ${item.assignee}`}
                                      >
                                        <Bell className="w-3 h-3" />
                                      </button>
                                    </>
                                  )}
                                  <button
                                    type="button"
                                    onClick={() => handleOpenJuzInMushaf(item.juz)}
                                    className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-[#F6F5F0] dark:bg-[#0E1512] hover:bg-[#E4EFE8] dark:hover:bg-[#1E3B2F] text-[#123D30] dark:text-[#E5C97B] text-[10px] font-semibold whitespace-nowrap cursor-pointer"
                                    title={`قراءة الجزء ${item.juz} من صفحة ${startPg}`}
                                  >
                                    <BookOpen className="w-3 h-3" />
                                    <span className="tabular-nums">ص {startPg}</span>
                                  </button>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      ) : (
                        <div className="grid grid-cols-3 gap-2">
                          {activeGroup.assignments.map((item) => {
                            const isMine = isCurrentUserAssignee(item);
                            return (
                              <div
                                key={item.juz}
                                className={`p-2 rounded-xl border text-right transition-colors flex flex-col justify-between gap-1.5 ${
                                  item.completed
                                    ? 'bg-[#E4EFE8] dark:bg-[#1B3328] border-[#123D30]/40 dark:border-[#2E5745] text-[#123D30] dark:text-[#A7E3C5]'
                                    : isMine
                                    ? 'bg-[#FFFCF4] dark:bg-[#231F14] border-[#D9B96E] dark:border-[#C9A44C] text-[#17201C] dark:text-[#F4DC96]'
                                    : 'bg-white dark:bg-[#15201B] border-[#EAE7DE] dark:border-[#24352D] text-[#4B5852] dark:text-[#9CB0A6]'
                                }`}
                              >
                                <button
                                  type="button"
                                  onClick={() => handleToggleJuz(activeGroup.id, item.juz)}
                                  className="w-full text-right cursor-pointer"
                                >
                                  <div className="flex items-center justify-between">
                                    <span className="text-xs font-bold tabular-nums">
                                      جزء {item.juz}
                                    </span>
                                    {item.completed && <Check className="w-3.5 h-3.5 text-[#123D30] dark:text-[#6EE7B7]" />}
                                  </div>
                                  <p className="text-[10px] mt-1 truncate">{item.assignee}</p>
                                </button>
                                <div className="flex items-center justify-between gap-1">
                                  <button
                                    type="button"
                                    onClick={() => handleOpenJuzInMushaf(item.juz)}
                                    className="text-[10px] font-semibold text-[#123D30] dark:text-[#D9B96E] underline underline-offset-2 cursor-pointer"
                                  >
                                    ص {getStartPageForJuz(item.juz)}
                                  </button>
                                  {!item.completed && (
                                    <button
                                      type="button"
                                      onClick={() =>
                                        handleDispatchNotification(
                                          'single',
                                          `تذكير لطيف بقراءة الجزء ${item.juz}.`,
                                          { juz: item.juz, assignee: item.assignee }
                                        )
                                      }
                                      className="p-1 rounded bg-[#FEF3C7] dark:bg-[#3A2E14] text-[#92400E] dark:text-[#F4DC96] cursor-pointer"
                                      title="تذكير"
                                    >
                                      <Bell className="w-3 h-3" />
                                    </button>
                                  )}
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      )
                    ) : (
                      /* Section 2: Group Notification History */
                      <div className="space-y-2">
                        {groupAlerts.length === 0 ? (
                          <div className="bg-white dark:bg-[#15201B] rounded-[18px] border border-[#EAE7DE] dark:border-[#24352D] p-5 text-center text-xs text-black/55 dark:text-[#9CB0A6]">
                            لم تُرسل إشعارات لهذه المجموعة بعد.
                          </div>
                        ) : (
                          groupAlerts.map((n) => (
                            <div
                              key={n.id}
                              className="bg-white dark:bg-[#15201B] rounded-[16px] border border-[#EAE7DE] dark:border-[#24352D] p-3 space-y-1.5"
                            >
                              <div className="flex items-center justify-between gap-2">
                                <span className="text-xs font-bold text-[#123D30] dark:text-[#E5C97B]">{n.title}</span>
                                <span className="text-[10px] text-black/45 dark:text-[#9CB0A6]">{n.timeLabel}</span>
                              </div>
                              <p className="text-xs text-[#17201C] dark:text-[#F1EDE2] leading-relaxed">{n.body}</p>
                              <p className="text-[10px] font-semibold text-[#5A6660] dark:text-[#9CB0A6]">
                                المستهدفون: {n.audienceLabel}
                              </p>
                            </div>
                          ))
                        )}
                      </div>
                    )}

                    {/* Bottom Sheet for Sending Group Notification */}
                    {showSendNotifSheet && (
                      <div
                        className="absolute inset-0 bg-black/55 z-20 flex items-end"
                        onClick={() => setShowSendNotifSheet(false)}
                      >
                        <div
                          className="w-full bg-white dark:bg-[#15201B] border-t border-transparent dark:border-[#24352D] rounded-t-3xl p-4 space-y-3"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <div className="flex items-center justify-between">
                            <h4 className="font-bold text-sm text-[#17201C] dark:text-[#F1EDE2]">
                              إرسال إشعار لأعضاء المجموعة
                            </h4>
                            <button
                              type="button"
                              onClick={() => setShowSendNotifSheet(false)}
                              className="w-8 h-8 rounded-full hover:bg-black/5 dark:hover:bg-white/10 text-[#17201C] dark:text-[#F1EDE2] flex items-center justify-center cursor-pointer"
                            >
                              <X className="w-4 h-4" />
                            </button>
                          </div>

                          <div className="grid grid-cols-2 gap-2">
                            <button
                              type="button"
                              onClick={() => setNotifTargetMode('pending')}
                              className={`py-2 px-2.5 rounded-xl border text-xs font-bold cursor-pointer ${
                                notifTargetMode === 'pending'
                                  ? 'bg-[#E4EFE8] dark:bg-[#1E3B2F] border-[#123D30] dark:border-[#D9B96E] text-[#123D30] dark:text-[#E5C97B]'
                                  : 'bg-white dark:bg-[#0E1512] border-[#E5E2D8] dark:border-[#24352D] text-[#4B5852] dark:text-[#9CB0A6]'
                              }`}
                            >
                              المتبقون فقط ({pendingAssignments.length})
                            </button>
                            <button
                              type="button"
                              onClick={() => setNotifTargetMode('all')}
                              className={`py-2 px-2.5 rounded-xl border text-xs font-bold cursor-pointer ${
                                notifTargetMode === 'all'
                                  ? 'bg-[#E4EFE8] dark:bg-[#1E3B2F] border-[#123D30] dark:border-[#D9B96E] text-[#123D30] dark:text-[#E5C97B]'
                                  : 'bg-white dark:bg-[#0E1512] border-[#E5E2D8] dark:border-[#24352D] text-[#4B5852] dark:text-[#9CB0A6]'
                              }`}
                            >
                              كل الأعضاء (30)
                            </button>
                          </div>

                          {notifTargetMode === 'pending' && pendingAssignments.length > 0 && (
                            <p className="text-[11px] text-[#5A6660] dark:text-[#9CB0A6] bg-[#F8F7F1] dark:bg-[#0E1512] rounded-xl px-3 py-2 leading-relaxed">
                              سيصل الإشعار إلى:{' '}
                              {pendingAssignments
                                .map((a) => `${a.assignee} (ج ${a.juz})`)
                                .join('، ')}
                            </p>
                          )}

                          <textarea
                            rows={3}
                            value={notifDraftText}
                            onChange={(e) => setNotifDraftText(e.target.value)}
                            className="w-full rounded-xl border border-[#D4CFC2] dark:border-[#24352D] bg-white dark:bg-[#0E1512] p-2.5 text-xs leading-relaxed text-[#17201C] dark:text-[#F1EDE2] focus:outline-none focus:border-[#123D30] dark:focus:border-[#D9B96E]"
                          />

                          <button
                            type="button"
                            onClick={() =>
                              handleDispatchNotification(notifTargetMode, notifDraftText)
                            }
                            className="w-full inline-flex items-center justify-center gap-2 bg-[#123D30] dark:bg-[#D9B96E] hover:bg-[#0D3025] dark:hover:bg-[#cca958] text-white dark:text-[#0E1512] text-xs font-bold py-3 rounded-full cursor-pointer"
                          >
                            <Send className="w-3.5 h-3.5" />
                            <span>إرسال الإشعار الآن عبر التطبيق</span>
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })()}
            </div>
          )}

          {/* TAB 4: PROGRESS */}
          {activeTab === 'progress' && (
            <div className="flex flex-col h-full">
              <div className="bg-[#123D30] dark:bg-[#0B241C] text-white px-4 py-3 shrink-0 border-b border-transparent dark:border-[#1E2B25]">
                <h3 className="font-bold text-base">إنجازاتي</h3>
              </div>
              <div className="p-4 space-y-4">
                <h4 className="font-bold text-lg text-[#17201C] dark:text-[#F1EDE2]">رحلتك مع القرآن</h4>
                <div className="grid grid-cols-3 gap-2">
                  <div className="bg-white dark:bg-[#15201B] rounded-[16px] border border-[#EAE7DE] dark:border-[#24352D] py-4 px-2 text-center">
                    <p className="text-2xl font-bold text-[#123D30] dark:text-[#D9B96E] tabular-nums">
                      {isOriginal ? 0 : completedKhatmas}
                    </p>
                    <p className="text-[11px] text-black/65 dark:text-[#9CB0A6] mt-1">ختمات مكتملة</p>
                  </div>
                  <div className="bg-white dark:bg-[#15201B] rounded-[16px] border border-[#EAE7DE] dark:border-[#24352D] py-4 px-2 text-center">
                    <p className="text-2xl font-bold text-[#123D30] dark:text-[#D9B96E] tabular-nums">
                      {isOriginal ? 0 : completedJuzByUser}
                    </p>
                    <p className="text-[11px] text-black/65 dark:text-[#9CB0A6] mt-1">أجزاء مقروءة</p>
                  </div>
                  <div className="bg-white dark:bg-[#15201B] rounded-[16px] border border-[#EAE7DE] dark:border-[#24352D] py-4 px-2 text-center">
                    <p className="text-2xl font-bold text-[#123D30] dark:text-[#D9B96E] tabular-nums">
                      {isOriginal ? 0 : pagesReadSession}
                    </p>
                    <p className="text-[11px] text-black/65 dark:text-[#9CB0A6] mt-1">صفحات مقروءة</p>
                  </div>
                </div>

                <div className="bg-white dark:bg-[#15201B] rounded-[18px] border border-[#EAE7DE] dark:border-[#24352D] p-4 text-xs text-black/70 dark:text-[#CBD7D1] leading-relaxed">
                  {isOriginal
                    ? 'ستظهر إحصائياتك هنا بعد تسجيل القراءة وإتمام الأجزاء. (في الكود المرفق حالياً: الأرقام ثابتة 0).'
                    : `أتممت ${completedJuzByUser} جزءاً ضمن ختماتك الجماعية وتصفحت ${pagesReadSession} صفحات. جرّب إتمام جزء من تبويب الختمات لمشاهدة التحديث الفوري.`}
                </div>

                <AdSenseBanner />
              </div>
            </div>
          )}

          {/* TAB 5: PROFILE */}
          {activeTab === 'profile' && (
            <div className="flex flex-col h-full">
              <div className="bg-[#123D30] dark:bg-[#0B241C] text-white px-4 py-3 shrink-0 border-b border-transparent dark:border-[#1E2B25]">
                <h3 className="font-bold text-base">حسابي</h3>
              </div>
              <div className="p-4 space-y-4">
                <div className="flex flex-col items-center py-2">
                  <div className="w-16 h-16 rounded-full bg-[#E4EFE8] dark:bg-[#1E3B2F] text-[#123D30] dark:text-[#D9B96E] flex items-center justify-center overflow-hidden">
                    {firebaseUser?.photoURL ? (
                      <img
                        src={firebaseUser.photoURL}
                        alt={firebaseUser.displayName || 'User'}
                        className="w-full h-full object-cover"
                        referrerPolicy="no-referrer"
                      />
                    ) : (
                      <User className="w-8 h-8" />
                    )}
                  </div>
                  <p className="font-bold text-base mt-2.5 text-[#17201C] dark:text-[#F1EDE2]">
                    {!isOriginal && signedIn ? currentUserDisplayName : 'زائر ختمة'}
                  </p>
                  {!isOriginal && (
                    <p className="text-xs text-black/55 dark:text-[#9CB0A6] mt-0.5">
                      {signedIn
                        ? firebaseUser?.email || 'حساب موثق · Firebase Auth'
                        : 'وضع الزائر (سجّل بحساب Google للمزامنة على Firebase)'}
                    </p>
                  )}
                </div>

                {/* Appearance / Dark Mode Selector */}
                <div className="bg-white dark:bg-[#15201B] rounded-[18px] border border-[#EAE7DE] dark:border-[#24352D] p-3.5 space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      {isDark ? (
                        <Moon className="w-4 h-4 text-[#D9B96E]" />
                      ) : (
                        <Sun className="w-4 h-4 text-[#123D30]" />
                      )}
                      <span className="text-xs font-bold text-[#17201C] dark:text-[#F1EDE2]">
                        المظهر (الوضع الليلي)
                      </span>
                    </div>
                    <span className="text-[11px] font-semibold text-[#123D30] dark:text-[#E5C97B]">
                      {themeMode === 'system'
                        ? 'تلقائي حسب النظام'
                        : themeMode === 'dark'
                        ? 'الوضع الداكن'
                        : 'الوضع الفاتح'}
                    </span>
                  </div>
                  <div className="grid grid-cols-3 bg-[#ECE9DF] dark:bg-[#0E1512] p-1 rounded-xl gap-1">
                    {(
                      [
                        { id: 'system', label: 'تلقائي', Icon: Monitor },
                        { id: 'dark', label: 'داكن', Icon: Moon },
                        { id: 'light', label: 'فاتح', Icon: Sun },
                      ] as { id: ThemeMode; label: string; Icon: React.ElementType }[]
                    ).map(({ id, label, Icon }) => (
                      <button
                        key={id}
                        type="button"
                        onClick={() => setThemeMode(id)}
                        className={`py-1.5 px-2 rounded-lg text-[11px] font-bold flex items-center justify-center gap-1 transition-colors cursor-pointer ${
                          themeMode === id
                            ? 'bg-white dark:bg-[#1F3129] text-[#123D30] dark:text-[#E5C97B] shadow-xs'
                            : 'text-[#4B5852] dark:text-[#9CB0A6]'
                        }`}
                      >
                        <Icon className="w-3.5 h-3.5" />
                        <span>{label}</span>
                      </button>
                    ))}
                  </div>
                </div>

                <div className="bg-white dark:bg-[#15201B] rounded-[18px] border border-[#EAE7DE] dark:border-[#24352D] divide-y divide-[#EAE7DE] dark:divide-[#24352D]">
                  <button
                    type="button"
                    onClick={async () => {
                      if (isOriginal) {
                        notify('في الكود الأصلي: عناصر الحساب غير مربوطة.');
                        return;
                      }
                      if (standalone && onGoogleSignIn && onFirebaseSignOut) {
                        if (signedIn) {
                          try {
                            await onFirebaseSignOut();
                            setAuthError(null);
                            notify('تم تسجيل الخروج من Firebase');
                          } catch {
                            notify('تعذر تسجيل الخروج، حاول مرة أخرى.');
                          }
                        } else {
                          await handleGoogleLogin();
                        }
                        return;
                      }
                      setLocalSignedIn((s) => !s);
                      notify(signedIn ? 'تم تسجيل الخروج' : 'تم تسجيل الدخول بنجاح');
                    }}
                    className="w-full px-4 py-3 flex items-center gap-3 text-right hover:bg-black/[0.02] dark:hover:bg-white/[0.03] cursor-pointer"
                  >
                    {signedIn && !isOriginal ? (
                      <LogOut className="w-4 h-4 text-[#123D30] dark:text-[#D9B96E]" />
                    ) : (
                      <LogIn className="w-4 h-4 text-[#123D30] dark:text-[#D9B96E]" />
                    )}
                    <span className="flex-1 text-xs font-semibold text-[#17201C] dark:text-[#F1EDE2]">
                      {isOriginal
                        ? 'البيانات الشخصية'
                        : signedIn
                        ? 'تسجيل الخروج من Firebase'
                        : 'تسجيل الدخول بحساب Google (Firebase)'}
                    </span>
                    <ChevronLeft className="w-4 h-4 text-black/40 dark:text-[#9CB0A6]" />
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      if (isOriginal) {
                        notify('في الكود الأصلي: عنصر التنبيهات غير مربوط.');
                        return;
                      }
                      const next = !notifEnabled;
                      setNotifEnabled(next);
                      if (firebaseUser) {
                        saveUserPrivateSettings(firebaseUser.uid, {
                          notificationsEnabled: next,
                        }).catch(() => {});
                      }
                    }}
                    className="w-full px-4 py-3 flex items-center gap-3 text-right hover:bg-black/[0.02] dark:hover:bg-white/[0.03] cursor-pointer"
                  >
                    <Bell className="w-4 h-4 text-[#123D30] dark:text-[#D9B96E]" />
                    <span className="flex-1 text-xs font-semibold text-[#17201C] dark:text-[#F1EDE2]">
                      التنبيهات
                    </span>
                    {!isOriginal && (
                      <span className="text-[11px] font-semibold text-[#123D30] dark:text-[#E5C97B]">
                        {notifEnabled ? 'مفعّلة' : 'متوقفة'}
                      </span>
                    )}
                    <ChevronLeft className="w-4 h-4 text-black/40 dark:text-[#9CB0A6]" />
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      if (isOriginal) {
                        notify('في الكود الأصلي: المحتوى دون إنترنت غير مربوط.');
                        return;
                      }
                      setOfflineReady((o) => !o);
                    }}
                    className="w-full px-4 py-3 flex items-center gap-3 text-right hover:bg-black/[0.02] dark:hover:bg-white/[0.03] cursor-pointer"
                  >
                    <Download className="w-4 h-4 text-[#123D30] dark:text-[#D9B96E]" />
                    <span className="flex-1 text-xs font-semibold text-[#17201C] dark:text-[#F1EDE2]">
                      المحتوى دون إنترنت
                    </span>
                    {!isOriginal && (
                      <span className="text-[11px] font-semibold text-[#123D30] dark:text-[#E5C97B]">
                        {offlineReady ? 'محمّل' : 'بانتظار الحزمة'}
                      </span>
                    )}
                    <ChevronLeft className="w-4 h-4 text-black/40 dark:text-[#9CB0A6]" />
                  </button>

                  <button
                    type="button"
                    onClick={() => setShowPrivacySheet(true)}
                    className="w-full px-4 py-3 flex items-center gap-3 text-right hover:bg-black/[0.02] dark:hover:bg-white/[0.03] cursor-pointer"
                  >
                    <Shield className="w-4 h-4 text-[#123D30] dark:text-[#D9B96E]" />
                    <span className="flex-1 text-xs font-semibold text-[#17201C] dark:text-[#F1EDE2]">
                      سياسة الخصوصية والأمان
                    </span>
                    <ChevronLeft className="w-4 h-4 text-black/40 dark:text-[#9CB0A6]" />
                  </button>

                  <button
                    type="button"
                    onClick={() =>
                      notify('تطبيق ختمة — جميع الحقوق محفوظة © محمد كرم')
                    }
                    className="w-full px-4 py-3 flex items-center gap-3 text-right hover:bg-black/[0.02] dark:hover:bg-white/[0.03] cursor-pointer"
                  >
                    <Info className="w-4 h-4 text-[#123D30] dark:text-[#D9B96E]" />
                    <span className="flex-1 text-xs font-semibold text-[#17201C] dark:text-[#F1EDE2]">
                      عن تطبيق ختمة
                    </span>
                    <ChevronLeft className="w-4 h-4 text-black/40 dark:text-[#9CB0A6]" />
                  </button>
                </div>

                <div className="bg-white dark:bg-[#15201B] border border-[#EAE7DE] dark:border-[#24352D] rounded-2xl p-3.5 flex items-center gap-3.5">
                  <img
                    src="/pwa-512x512.png"
                    alt="أيقونة تطبيق ختمة على الموبايل"
                    className="w-14 h-14 rounded-2xl object-cover shadow-md shrink-0"
                    referrerPolicy="no-referrer"
                  />
                  <div className="min-w-0 flex-1 space-y-0.5">
                    <p className="text-xs font-bold text-[#123D30] dark:text-[#E5C97B]">
                      أيقونة التطبيق على شاشة الموبايل
                    </p>
                    <p className="text-[11px] text-[#5A6660] dark:text-[#9CB0A6] leading-relaxed">
                      مصممة بدقة عالية ومتوافقة مع أجهزة أندرويد وآيفون عند تثبيت التطبيق.
                    </p>
                  </div>
                </div>

                <AdSenseBanner />

                <div className="bg-[#F4EFE0] dark:bg-[#1A2620] border border-[#D9B96E]/70 dark:border-[#3B3422] rounded-2xl px-4 py-3 text-center space-y-0.5">
                  <p className="text-xs font-bold text-[#123D30] dark:text-[#E5C97B]">
                    جميع الحقوق محفوظة © محمد كرم
                  </p>
                  <p className="text-[11px] text-[#4B5852] dark:text-[#9CB0A6]">
                    تطبيق ختمة | KHATMA · ٢٠٢٦
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* Notifications Inbox Sheet */}
          {showNotifInbox && (
            <div
              className="absolute inset-0 bg-black/55 z-20 flex items-end"
              onClick={() => setShowNotifInbox(false)}
            >
              <div
                className="w-full bg-white dark:bg-[#15201B] border-t border-transparent dark:border-[#24352D] rounded-t-3xl p-4 space-y-3"
                onClick={(e) => e.stopPropagation()}
              >
                <div className="flex items-center justify-between">
                  <h4 className="font-bold text-sm text-[#17201C] dark:text-[#F1EDE2]">إشعارات المجموعات</h4>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        setNotifications((prev) => prev.map((n) => ({ ...n, read: true })))
                      }
                      className="text-[11px] font-semibold text-[#123D30] dark:text-[#D9B96E] cursor-pointer"
                    >
                      قراءة الكل
                    </button>
                    <button
                      type="button"
                      onClick={() => setShowNotifInbox(false)}
                      className="w-8 h-8 rounded-full hover:bg-black/5 dark:hover:bg-white/10 text-[#17201C] dark:text-[#F1EDE2] flex items-center justify-center cursor-pointer"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                </div>
                <div className="space-y-2 max-h-60 overflow-y-auto thin-scroll">
                  {allNotifications.length === 0 ? (
                    <p className="text-xs text-center text-black/55 dark:text-[#9CB0A6] py-5">
                      {signedIn
                        ? 'لا توجد إشعارات حالياً.'
                        : 'سجّل الدخول بحساب Google لاستلام إشعارات مجموعاتك.'}
                    </p>
                  ) : (
                    allNotifications.map((n) => (
                      <button
                        key={n.id}
                        type="button"
                        onClick={() => {
                          setNotifications((prev) =>
                            prev.map((x) => (x.id === n.id ? { ...x, read: true } : x))
                          );
                          if (firebaseUser && cloudGroups.some((g) => g.id === n.groupId)) {
                            markNotificationReadInFirestore(n.groupId, n.id).catch(() => {});
                          }
                          setShowNotifInbox(false);
                          setGroupSubView({ type: 'detail', groupId: n.groupId });
                          onTabChange('groups');
                        }}
                        className={`w-full text-right p-3 rounded-xl border transition-colors cursor-pointer ${
                          n.read
                            ? 'bg-[#F8F7F1] dark:bg-[#0E1512] border-[#EAE7DE] dark:border-[#24352D]'
                            : 'bg-[#FFFCF4] dark:bg-[#231F14] border-[#D9B96E] dark:border-[#C9A44C]'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-bold text-[#123D30] dark:text-[#E5C97B]">{n.title}</span>
                          <span className="text-[10px] text-black/45 dark:text-[#9CB0A6]">{n.timeLabel}</span>
                        </div>
                        <p className="text-xs text-[#17201C] dark:text-[#F1EDE2] mt-1 leading-relaxed">{n.body}</p>
                        <p className="text-[10px] text-[#5A6660] dark:text-[#9CB0A6] mt-1">
                          {n.groupName} · {n.audienceLabel}
                        </p>
                      </button>
                    ))
                  )}
                </div>
              </div>
            </div>
          )}

          {/* Bookmarks Overlay Sheet */}
          {showBookmarksSheet && (
            <div className="absolute inset-0 bg-black/50 z-20 flex items-end">
              <div className="w-full bg-white dark:bg-[#15201B] border-t border-transparent dark:border-[#24352D] rounded-t-3xl p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <h4 className="font-bold text-sm text-[#17201C] dark:text-[#F1EDE2]">علاماتي المحفوظة</h4>
                  <button
                    type="button"
                    onClick={() => setShowBookmarksSheet(false)}
                    className="w-8 h-8 rounded-full hover:bg-black/5 dark:hover:bg-white/10 text-[#17201C] dark:text-[#F1EDE2] flex items-center justify-center cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
                {bookmarks.length === 0 ? (
                  <p className="text-xs text-black/55 dark:text-[#9CB0A6] py-3 text-center">
                    لا توجد علامات محفوظة حالياً.
                  </p>
                ) : (
                  <div className="space-y-1.5 max-h-48 overflow-y-auto">
                    {bookmarks.map((pg) => (
                      <button
                        key={pg}
                        type="button"
                        onClick={() => {
                          const targetSurah = getSurahForPage(pg);
                          setQuranPage(pg);
                          onChangeSurahAyah(targetSurah.number, 1);
                          setQuranViewMode('electronic');
                          setShowBookmarksSheet(false);
                          onTabChange('quran');
                        }}
                        className="w-full flex items-center justify-between px-3 py-2.5 rounded-xl bg-[#F8F7F1] dark:bg-[#0E1512] hover:bg-[#ECE9DF] dark:hover:bg-[#1E3B2F] text-xs font-semibold text-[#17201C] dark:text-[#F1EDE2] cursor-pointer"
                      >
                        <span className="tabular-nums">صفحة {pg}</span>
                        <span className="text-[#123D30] dark:text-[#D9B96E]">فتح في المصحف</span>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Privacy Policy & AdSense Disclosure Sheet */}
          {showPrivacySheet && (
            <div
              className="absolute inset-0 bg-black/55 z-20 flex items-end"
              onClick={() => setShowPrivacySheet(false)}
            >
              <div
                className="w-full max-h-[88%] bg-white dark:bg-[#15201B] border-t border-transparent dark:border-[#24352D] rounded-t-3xl p-4 space-y-3 overflow-y-auto thin-scroll"
                onClick={(e) => e.stopPropagation()}
              >
                <div className="flex items-center justify-between">
                  <h4 className="font-bold text-sm text-[#123D30] dark:text-[#E5C97B]">
                    سياسة الخصوصية والإعلانات
                  </h4>
                  <button
                    type="button"
                    onClick={() => setShowPrivacySheet(false)}
                    className="w-8 h-8 rounded-full hover:bg-black/5 dark:hover:bg-white/10 text-[#17201C] dark:text-[#F1EDE2] flex items-center justify-center cursor-pointer"
                    aria-label="إغلاق"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                <div className="space-y-2.5 text-xs text-[#3F4B45] dark:text-[#CBD7D1] leading-relaxed">
                  <div className="bg-[#F8F7F1] dark:bg-[#0E1512] rounded-xl p-3 border border-[#EAE7DE] dark:border-[#24352D]">
                    <p className="font-bold text-[#123D30] dark:text-[#E5C97B] mb-1">
                      ١. بيانات الحساب والمزامنة (Firebase)
                    </p>
                    <p>
                      عند تسجيل الدخول بحساب Google، يتم حفظ علامات التلاوة، التفضيلات، ومجموعات الختمة في قاعدة بيانات Firebase Firestore بشكل خاص لصاحب الحساب وأعضاء المجموعة فقط.
                    </p>
                  </div>

                  <div className="bg-[#F8F7F1] dark:bg-[#0E1512] rounded-xl p-3 border border-[#EAE7DE] dark:border-[#24352D]">
                    <p className="font-bold text-[#123D30] dark:text-[#E5C97B] mb-1">
                      ٢. ملفات تعريف الارتباط وإعلانات Google AdSense
                    </p>
                    <p>
                      يستخدم التطبيق خدمة Google AdSense لعرض إعلانات غير مزعجة خارج شاشة المصحف الشريف. قد تستخدم Google وشركاؤها ملفات تعريف الارتباط لعرض إعلانات ملائمة لاهتماماتك، ويمكنك تعطيل الإعلانات المخصصة في أي وقت عبر إعدادات إعلانات Google (adssettings.google.com).
                    </p>
                  </div>

                  <div className="bg-[#F8F7F1] dark:bg-[#0E1512] rounded-xl p-3 border border-[#EAE7DE] dark:border-[#24352D]">
                    <p className="font-bold text-[#123D30] dark:text-[#E5C97B] mb-1">
                      ٣. التخزين المحلي والعمل دون إنترنت
                    </p>
                    <p>
                      يحتفظ المتصفح بإعداد المظهر (الداكن/الفاتح) وذاكرة المصحف والتفسير المؤقتة لتوفير قراءة سريعة دون إنترنت، ولا يتم بيع أي بيانات شخصية لأي طرف ثالث.
                    </p>
                  </div>

                  <p className="text-[11px] text-center text-[#5A6660] dark:text-[#9CB0A6] pt-1">
                    للتواصل والدعم: mohamed.karam.se@gmail.com · جميع الحقوق محفوظة © محمد كرم
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* Prayer Times & Adhan Sheet inside Phone */}
          {showPrayerSheet && (
            <div className="absolute inset-0 bg-black/55 z-20 flex items-end">
              <div className="w-full max-h-[90%] bg-[#F8F7F1] dark:bg-[#0E1512] border-t border-transparent dark:border-[#24352D] rounded-t-3xl p-4 space-y-3 overflow-y-auto thin-scroll">
                <div className="flex items-center justify-between">
                  <h4 className="font-bold text-sm text-[#123D30] dark:text-[#E5C97B]">
                    مواقيت الصلاة والأذان
                  </h4>
                  <button
                    type="button"
                    onClick={() => setShowPrayerSheet(false)}
                    className="w-8 h-8 rounded-full hover:bg-black/5 dark:hover:bg-white/10 text-[#17201C] dark:text-[#F1EDE2] flex items-center justify-center cursor-pointer"
                    aria-label="إغلاق"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
                <PrayerAdhanPanel {...prayerProps} compact />
              </div>
            </div>
          )}

          {/* Guest Sign-In Prompt Sheet when clicking to claim a Juz without logging in */}
          {guestAuthPromptJuz !== null && (
            <div
              className="absolute inset-0 bg-black/55 z-20 flex items-end"
              onClick={() => setGuestAuthPromptJuz(null)}
            >
              <div
                className="w-full bg-white dark:bg-[#15201B] border-t border-transparent dark:border-[#24352D] rounded-t-3xl p-4 space-y-3"
                onClick={(e) => e.stopPropagation()}
              >
                <div className="flex items-center justify-between">
                  <h4 className="font-bold text-sm text-[#123D30] dark:text-[#E5C97B]">
                    المشاركة في الجزء {guestAuthPromptJuz}
                  </h4>
                  <button
                    type="button"
                    onClick={() => setGuestAuthPromptJuz(null)}
                    className="w-8 h-8 rounded-full hover:bg-black/5 dark:hover:bg-white/10 text-[#17201C] dark:text-[#F1EDE2] flex items-center justify-center cursor-pointer"
                    aria-label="إغلاق"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
                <p className="text-xs text-[#4B5852] dark:text-[#9CB0A6] leading-relaxed">
                  يمكنك قراءة الجزء {guestAuthPromptJuz} مباشرة في المصحف الآن، أو تسجيل الدخول بحساب Google لحجزه وإتمامه باسمك في هذه الختمة.
                </p>
                {authError && (
                  <p className="text-[11px] text-[#DC2626] dark:text-[#FCA5A5] bg-[#FEE2E2] dark:bg-[#3F1616] rounded-xl px-3 py-2 leading-relaxed">
                    {authError}
                  </p>
                )}
                <div className="space-y-2">
                  <button
                    type="button"
                    disabled={authBusy}
                    onClick={handleGoogleLogin}
                    className="w-full inline-flex items-center justify-center gap-2 bg-[#123D30] dark:bg-[#D9B96E] text-white dark:text-[#0E1512] text-xs font-bold py-3 rounded-full disabled:opacity-60 cursor-pointer"
                  >
                    <LogIn className="w-4 h-4" />
                    <span>{authBusy ? 'جاري تسجيل الدخول...' : 'تسجيل الدخول بحساب Google'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const juzNum = guestAuthPromptJuz;
                      setGuestAuthPromptJuz(null);
                      if (juzNum) handleOpenJuzInMushaf(juzNum);
                    }}
                    className="w-full inline-flex items-center justify-center gap-2 bg-[#F4EFE0] dark:bg-[#1E2C25] text-[#123D30] dark:text-[#E5C97B] text-xs font-bold py-2.5 rounded-full cursor-pointer"
                  >
                    <BookOpen className="w-4 h-4" />
                    <span>قراءة الجزء {guestAuthPromptJuz} في المصحف الآن</span>
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Toast Notification inside Phone */}
          {toastMsg && (
            <div className="absolute bottom-3 inset-x-3 z-30 bg-[#1B2622] dark:bg-[#23352D] border border-transparent dark:border-[#3B3422] text-white text-xs rounded-xl px-3.5 py-2.5 shadow-lg leading-relaxed">
              {toastMsg}
            </div>
          )}
        </div>

        {/* Bottom Navigation Bar (5 Tabs matching HomeShell) */}
        <nav className="bg-white dark:bg-[#121B17] border-t border-[#E5E2D8] dark:border-[#24352D] grid grid-cols-5 px-1 py-1.5 shrink-0">
          {(
            [
              { id: 'home', label: 'الرئيسية', Icon: Home },
              { id: 'quran', label: 'المصحف', Icon: BookOpen },
              { id: 'groups', label: 'الختمات', Icon: Users },
              { id: 'progress', label: 'إنجازاتي', Icon: TrendingUp },
              { id: 'profile', label: 'حسابي', Icon: User },
            ] as const
          ).map(({ id, label, Icon }) => {
            const active = activeTab === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => {
                  onTabChange(id);
                  if (id !== 'groups') {
                    setShowBookmarksSheet(false);
                  }
                }}
                className="flex flex-col items-center justify-center py-1 rounded-xl transition-colors cursor-pointer"
              >
                <div
                  className={`px-3 py-1 rounded-full transition-colors ${
                    active
                      ? 'bg-[#E4EFE8] dark:bg-[#1F3A2F] text-[#123D30] dark:text-[#D9B96E]'
                      : 'text-[#5A6660] dark:text-[#8CA096]'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                </div>
                <span
                  className={`text-[10px] mt-0.5 whitespace-nowrap ${
                    active
                      ? 'font-bold text-[#123D30] dark:text-[#E5C97B]'
                      : 'text-[#5A6660] dark:text-[#8CA096]'
                  }`}
                >
                  {label}
                </span>
              </button>
            );
          })}
        </nav>

        {/* Hijri / Gregorian Date Converter Sheet */}
        <HijriConverterSheet
          open={showHijriConverter}
          onClose={() => setShowHijriConverter(false)}
          timezone={prayerProps.prayerData?.timezone}
        />
      </div>

      {/* Single Shared Audio Element for Verse-by-Verse Playback */}
      <audio
        ref={audioRef}
        preload="none"
        onEnded={handleAudioEnded}
        onCanPlay={() => setAudioLoading(false)}
        onError={() => {
          setAudioLoading(false);
          setIsPlaying(false);
          setAudioError('تعذر تشغيل التلاوة الصوتية حالياً.');
        }}
      />

      {/* Expanded Fullscreen Mushaf Reader Overlay Modal (Electronic + Tafsir/Shaarawy) */}
      {isExpandedReader && (
        <div
          className="fixed inset-0 z-50 bg-[#FFFCF4] dark:bg-[#0E1512] sm:bg-black/75 sm:backdrop-blur-xs flex items-center justify-center p-0 sm:p-4"
          onClick={() => setIsExpandedReader(false)}
        >
          <div
            className="w-full h-[100dvh] sm:h-[92dvh] sm:max-w-4xl bg-[#FFFCF4] dark:bg-[#0E1512] rounded-none sm:rounded-2xl border-0 sm:border sm:border-[#D9B96E] dark:sm:border-[#3B3422] shadow-2xl flex flex-col overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal Header */}
            <div className="bg-[#123D30] dark:bg-[#0B241C] text-white px-3 sm:px-4 py-2 flex items-center justify-between gap-2 shrink-0 border-b border-transparent dark:border-[#24352D]">
              <select
                value={surahNumber}
                onChange={(e) => {
                  const surahNum = Number(e.target.value);
                  handleSelectSurah(surahNum, false);
                }}
                aria-label="اختر السورة في العرض الموسع"
                className="flex-1 min-w-0 bg-white/10 text-white border border-white/20 rounded-lg px-2.5 min-h-[40px] text-xs font-semibold focus:outline-none"
              >
                {SURAH_INDEX.map((s) => (
                  <option key={s.number} value={s.number} className="text-[#17201C] dark:text-[#F1EDE2] bg-white dark:bg-[#15201B]">
                    {s.number}. سورة {s.name}
                  </option>
                ))}
              </select>

              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() =>
                    setQuranViewMode((prev) => (prev === 'electronic' ? 'tafsir' : 'electronic'))
                  }
                  className={`px-2.5 min-h-[40px] rounded-lg text-xs font-semibold cursor-pointer whitespace-nowrap ${
                    quranViewMode === 'tafsir'
                      ? 'bg-[#D9B96E] text-[#123D30]'
                      : 'bg-white/10 hover:bg-white/20 text-white'
                  }`}
                >
                  {quranViewMode === 'tafsir' ? 'المصحف' : 'التفسير'}
                </button>
                <button
                  type="button"
                  onClick={() => setIsExpandedReader(false)}
                  className="inline-flex items-center gap-1 px-2.5 min-h-[40px] rounded-lg bg-white/15 hover:bg-white/25 text-xs font-bold text-white cursor-pointer whitespace-nowrap"
                  aria-label="تصغير المصحف"
                >
                  <Minimize2 className="w-4 h-4 text-[#D9B96E]" />
                  <span>تصغير</span>
                </button>
              </div>
            </div>

            {/* Full-Viewport Mushaf / Tafsir Content */}
            {quranViewMode === 'tafsir' ? (
              <div className="flex-1 min-h-0 overflow-y-auto thin-scroll p-3 sm:p-4 bg-[#F3EFE2] dark:bg-[#0A100D]">
                <div className="w-full max-w-[760px] mx-auto border border-[#D9B96E] dark:border-[#3B3422] rounded-2xl bg-[#FFFCF4] dark:bg-[#111A16] p-3 sm:p-4 shadow-xs">
                  <TafsirAndShaarawyView
                    surahNumber={surahNumber}
                    activeAyah={activeAyah}
                    onChangeSurahAyah={onChangeSurahAyah}
                    shaarawyPlayer={shaarawyPlayer}
                  />
                </div>
              </div>
            ) : (
              <div className="flex-1 min-h-0 flex flex-col overflow-hidden p-0 sm:p-3 bg-[#FFFCF4] dark:bg-[#0E1512] sm:bg-[#F3EFE2] dark:sm:bg-[#0A100D]">
                <div className="flex-1 min-h-0 flex flex-col w-full sm:max-w-[760px] sm:mx-auto sm:border sm:border-[#D9B96E] dark:sm:border-[#3B3422] sm:rounded-2xl sm:bg-[#FFFCF4] dark:sm:bg-[#111A16] sm:p-3">
                  <InteractiveMushafReader
                    surahData={surahData}
                    surahLoading={surahLoading}
                    surahError={surahError}
                    onRetrySurah={() => setSurahReloadSeed((s) => s + 1)}
                    surahNumber={surahNumber}
                    activeAyah={activeAyah}
                    onSelectAyah={handleSelectAyah}
                    reciterId={reciterId}
                    onChangeReciter={setReciterId}
                    isPlaying={isPlaying}
                    audioLoading={audioLoading}
                    audioError={audioError}
                    onTogglePlay={() => setIsPlaying((p) => !p)}
                    repeatAyah={repeatAyah}
                    onToggleRepeat={() => setRepeatAyah((r) => !r)}
                    playbackRate={playbackRate}
                    onCycleRate={handleCyclePlaybackRate}
                    onOpenTafsir={() => setQuranViewMode('tafsir')}
                    isExpanded
                  />
                </div>
              </div>
            )}

            {/* Modal Pagination */}
            {quranViewMode === 'electronic' && (
              <div className="bg-white dark:bg-[#15201B] border-t border-[#E5E2D8] dark:border-[#24352D] px-3 sm:px-4 py-1.5 flex items-center justify-between shrink-0">
                <button
                  type="button"
                  disabled={surahNumber <= 1}
                  onClick={() => handleSelectSurah(Math.max(1, surahNumber - 1), false)}
                  className="inline-flex items-center gap-1 px-3 min-h-[44px] rounded-lg bg-[#F6F5F0] dark:bg-[#1E2C25] hover:bg-[#ECE9DF] dark:hover:bg-[#273930] disabled:opacity-35 text-xs font-semibold text-[#17201C] dark:text-[#F1EDE2] cursor-pointer"
                >
                  <ChevronRight className="w-4 h-4" />
                  <span>السورة السابقة</span>
                </button>
                <span className="text-xs font-semibold tabular-nums text-[#17201C] dark:text-[#F1EDE2]">
                  سورة {surahNumber} من 114
                </span>
                <button
                  type="button"
                  disabled={surahNumber >= 114}
                  onClick={() => handleSelectSurah(Math.min(114, surahNumber + 1), false)}
                  className="inline-flex items-center gap-1 px-3 min-h-[44px] rounded-lg bg-[#F6F5F0] dark:bg-[#1E2C25] hover:bg-[#ECE9DF] dark:hover:bg-[#273930] disabled:opacity-35 text-xs font-semibold text-[#17201C] dark:text-[#F1EDE2] cursor-pointer"
                >
                  <span>السورة التالية</span>
                  <ChevronLeft className="w-4 h-4" />
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
