export type FindingSeverity = 'critical' | 'security' | 'ui' | 'strength';

export interface AuditFinding {
  id: string;
  severity: FindingSeverity;
  file: string;
  title: string;
  summary: string;
  impact: string;
  beforeCode: string;
  afterCode: string;
  targetTab?: 'home' | 'quran' | 'groups' | 'progress' | 'profile';
}

export interface AttachedFileItem {
  id: string;
  path: string;
  category: 'تطبيق Flutter' | 'الشاشات' | 'البيانات والخدمات' | 'Firebase والأمان' | 'التوثيق';
  status: 'needs-fix' | 'incomplete' | 'solid';
  statusLabel: string;
  notes: string[];
  snippet: string;
}

export interface SchemaCollection {
  name: string;
  fields: string[];
  rulesStatus: 'محمي' | 'يحتاج تعديل' | 'غير مضاف في القواعد';
  note: string;
}

export interface ChecklistItem {
  id: string;
  group: 'إصلاحات فورية' | 'الأمان و Firebase' | 'تجربة المستخدم والمحتوى';
  label: string;
  done: boolean;
}

export const AUDIT_FINDINGS: AuditFinding[] = [
  {
    id: 'tx-collection-get',
    severity: 'critical',
    file: 'group_repository.dart',
    title: 'خطأ ترجمة في توزيع الأجزاء داخل المعاملة (Transaction)',
    summary:
      'الدالة distributeParts تستدعي tx.get(assignmentCol) على CollectionReference، بينما واجهة Transaction في حزمة cloud_firestore تقبل DocumentReference فقط.',
    impact:
      'يفشل بناء تطبيق Flutter برمجياً عند الترجمة، ولن يتمكن أي مدير مجموعة من توزيع الأجزاء الثلاثين.',
    targetTab: 'groups',
    beforeCode: `final assignmentCol = runRef.collection('assignments');
await _db.runTransaction((tx) async {
  final existing = await tx.get(assignmentCol); // خطأ ترجمة
  if (existing.docs.isNotEmpty) { ... }
});`,
    afterCode: `// الحل الموصى به: تنفيذ التوزيع عبر Cloud Function موثوقة
// مع التحقق المسبق عبر معرف مستند ثابت أو حقل distributedAt على runRef
final runSnap = await tx.get(runRef);
if (runSnap.data()?['isDistributed'] == true) {
  throw StateError('تم توزيع أجزاء هذه الختمة بالفعل');
}`,
  },
  {
    id: 'rules-vs-client-assign',
    severity: 'critical',
    file: 'firestore.rules + group_repository.dart',
    title: 'تعارض صلاحيات إنشاء الأجزاء مع غياب Cloud Functions',
    summary:
      'قواعد Firestore تمنع إنشاء مستندات assignments من العميل (allow create: if false)، بينما GroupRepository يحاول كتابتها من العميل، ومجلد functions لا يحتوي على ملف src/index.ts.',
    impact:
      'حتى بعد إصلاح خطأ الترجمة، ستفشل عملية توزيع الأجزاء برمز PERMISSION_DENIED في وقت التشغيل، كما أن عداد completedParts في khatmaRuns لن يتحدث تلقائياً عند إتمام أي جزء.',
    targetTab: 'groups',
    beforeCode: `// firestore.rules
match /assignments/{assignmentId} {
  allow create, delete: if false;
}`,
    afterCode: `// functions/src/index.ts (Cloud Function موثوقة)
export const distributeKhatmaParts = onCall(async (req) => {
  // التحقق من دور owner/moderator ثم كتابة juz_01..juz_30
});
// مع مشغل onDocumentUpdated لتحديث completedParts تلقائياً`,
  },
  {
    id: 'private-group-bypass',
    severity: 'security',
    file: 'firestore.rules',
    title: 'ثغرة انضمام مباشر للمجموعات الخاصة دون دعوة',
    summary:
      'قاعدة إنشاء groupMembers تسمح لأي مستخدم مسجل بإنشاء وثيقة عضوية بدور member لأي groupId يعرفه، دون التحقق من خصوصية المجموعة أو وجود رمز دعوة صالح.',
    impact:
      'يمكن لأي مستخدم خارجي الانضمام إلى ختمة عائلية خاصة وقراءة بيانات أعضائها إذا حصل على معرف المجموعة.',
    targetTab: 'groups',
    beforeCode: `allow create: if signedIn() &&
  request.resource.data.userId == request.auth.uid &&
  (request.resource.data.role == 'member' || ...);`,
    afterCode: `allow create: if signedIn() &&
  request.resource.data.userId == request.auth.uid &&
  request.resource.data.role == 'member' &&
  get(/databases/$(database)/documents/groups/$(request.resource.data.groupId)).data.privacy == 'public';
// المجموعات الخاصة يتم الانضمام لها عبر دالة سحابية تتحقق من groupInvites`,
  },
  {
    id: 'auth-gate-missing',
    severity: 'critical',
    file: 'app.dart + profile_screen.dart',
    title: 'غياب بوابة المصادقة وتعارض CardTheme في Material 3',
    summary:
      'التطبيق يفتح مباشرة على HomeShell بصفتك زائراً دون تسجيل دخول Firebase Auth، بينما GroupRepository يرمي StateError عند غياب _auth.currentUser. كما أن CardTheme في ThemeData قد يسبب خطأ نوع في Flutter 3.27+.',
    impact:
      'عند ضغط المستخدم على إنشاء مجموعة جديدة في النسخة الحالية يظهر خطأ «يجب تسجيل الدخول أولاً» دون وجود شاشة لتسجيل الدخول.',
    targetTab: 'profile',
    beforeCode: `cardTheme: CardTheme( ... ),
home: const HomeShell(),`,
    afterCode: `cardTheme: CardThemeData( ... ),
home: StreamBuilder<User?>(
  stream: FirebaseAuth.instance.authStateChanges(),
  builder: (context, snap) => snap.hasData ? const HomeShell() : const AuthScreen(),
),`,
  },
  {
    id: 'dead-batch-and-juz-id',
    severity: 'critical',
    file: 'group_repository.dart',
    title: 'كود WriteBatch مهمل وعدم توحيد معرف الأجزاء juz_01',
    summary:
      'الدالة createGroup تبني batch وتضيف عمليتي set دون تنفيذ commit() ثم تعيد كتابة نفس العمليات داخل runTransaction. كما أن distributeParts تستخدم juz_$juz (مثل juz_1) بدلاً من juz_01 الموصى به في المخطط.',
    impact:
      'تضخم الكود الميت، وإنتاج معرفات غير متسقة في الترتيب الأبجدي (juz_1 ثم juz_10 قبل juz_2) داخل Firestore.',
    targetTab: 'groups',
    beforeCode: `final ref = assignmentCol.doc('juz_$juz');`,
    afterCode: `final padded = juz.toString().padLeft(2, '0');
final ref = assignmentCol.doc('juz_$padded'); // juz_01 .. juz_30`,
  },
  {
    id: 'static-screens-unwired',
    severity: 'ui',
    file: 'groups_screen.dart + home_screen.dart + progress_screen.dart + quran_screen.dart',
    title: 'شاشات ثابتة غير مربوطة بقاعدة البيانات وغياب شاشة تفاصيل الختمة',
    summary:
      'شاشة الختمات تعرض بيانات وهمية ثابتة ولا تستخدم GroupRepository.watchMyGroups()، وشاشة تفاصيل المجموعة وتوزيع الـ 30 جزءاً مفقودة، وأزرار الرئيسية والمصحف (متابعة القراءة، العلامات، الإشعارات) فارغة.',
    impact:
      'المستخدم يرى شاشات ترحيبية لا تستجيب للضغط أو لا تعكس المجموعات الحقيقية التي أنشأها.',
    targetTab: 'home',
    beforeCode: `FilledButton.icon(
  onPressed: () {}, // غير مربوط
  icon: const Icon(Icons.menu_book),
  label: const Text('متابعة القراءة'),
)`,
    afterCode: `FilledButton.icon(
  onPressed: () => onNavigateTab(1), // انتقال مباشر لتبويب المصحف
  icon: const Icon(Icons.menu_book),
  label: const Text('متابعة القراءة'),
)`,
  },
  {
    id: 'strengths-rtl-quran-safety',
    severity: 'strength',
    file: 'home_shell.dart + quran_screen.dart + firestore.indexes.json',
    title: 'نقاط قوة واضحة في الهوية العربية وسلامة النص القرآني',
    summary:
      'التطبيق يلتزم بالاتجاه RTL، وأسهم تصفح المصحف مضبوطة للعربية (يمين للسابق ويسار للتالي)، وامتنع عن تضمين نص قرآني غير موثق أو عشوائي، مع إعداد فهارس Firestore المركبة بوضوح.',
    impact:
      'قاعدة تصميمية ومعمارية سليمة تجعل استكمال الربط الفعلي وإطلاق النسخة الأولى سريعاً وآمناً.',
    targetTab: 'quran',
    beforeCode: `// التزام صريح في README و QuranScreen:
// لا يوجد نص قرآني غير مراجع أو تجريبي`,
    afterCode: `// الخطوة التالية: ربط حزمة نص عثماني موثقة (مثل مجمع الملك فهد)
// مع التحقق من checksum عبر quranContentVersions`,
  },
];

export const ATTACHED_FILES: AttachedFileItem[] = [
  {
    id: 'main-dart',
    path: 'lib/main.dart',
    category: 'تطبيق Flutter',
    status: 'solid',
    statusLabel: 'سليم مع ملاحظة',
    notes: [
      'تهيئة Firebase صحيحة قبل runApp.',
      'يستورد flutter_localizations دون استخدام فعلي داخل الملف.',
      'يفضّل تفعيل Firestore persistence صراحةً لضمان التخزين المحلي.',
    ],
    snippet: `Future<void> main() async {
  WidgetsFlutterBinding.ensureInitialized();
  await Firebase.initializeApp(options: DefaultFirebaseOptions.currentPlatform);
  runApp(const KhatmaApp());
}`,
  },
  {
    id: 'app-dart',
    path: 'lib/app.dart',
    category: 'تطبيق Flutter',
    status: 'needs-fix',
    statusLabel: 'يحتاج تعديل',
    notes: [
      'استخدام لوحة ألوان متناسقة (#123D30 أخضر داكن و #D9B96E ذهبي).',
      'CardTheme يجب تحديثه إلى CardThemeData في إصدارات Flutter الحديثة.',
      'خط Arial افتراضي ولا يبرز جمالية الخط العربي؛ يفضل Cairo أو Tajawal.',
      'يمرر HomeShell مباشرة دون التحقق من حالة تسجيل الدخول.',
    ],
    snippet: `static const forest = Color(0xFF123D30);
static const gold = Color(0xFFD9B96E);
// ...
home: const HomeShell(),`,
  },
  {
    id: 'group-repo',
    path: 'lib/services/group_repository.dart',
    category: 'البيانات والخدمات',
    status: 'needs-fix',
    statusLabel: 'أخطاء حرجة',
    notes: [
      'متغير _uuid معرّف وغير مستخدم.',
      'كود batch في createGroup مكرر وغير منفذ قبل runTransaction.',
      'استدعاء tx.get(assignmentCol) غير قانوني في Dart Firestore Transaction.',
      'تعارض مع قواعد الأمان التي تمنع العميل من كتابة assignments.',
      'نقص دالة تحديث عداد completedParts وإعادة إسناد الأجزاء.',
    ],
    snippet: `final existing = await tx.get(assignmentCol); // Compile Error
// يجب استبدالها باستدعاء Cloud Function أو فحص وثيقة الختمة`,
  },
  {
    id: 'groups-screen',
    path: 'lib/features/groups/groups_screen.dart',
    category: 'الشاشات',
    status: 'incomplete',
    statusLabel: 'بيانات ثابتة',
    notes: [
      'يعرض بطاقتين ثابتتين (ختمة العائلة، ختمة الأصدقاء) بدل StreamBuilder على watchMyGroups().',
      'البطاقة تحتوي على سهم تنقل لكنها غير قابلة للضغط.',
      'شاشة GroupDetailScreen غير موجودة ضمن الملفات المرفقة.',
    ],
    snippet: `_groupCard('ختمة العائلة', 'أسبوعية • 8 أعضاء', 0.60),
_groupCard('ختمة الأصدقاء', 'يومية • 12 عضواً', 0.35),`,
  },
  {
    id: 'create-group',
    path: 'lib/features/groups/create_group_screen.dart',
    category: 'الشاشات',
    status: 'solid',
    statusLabel: 'جيد مع تحسينات',
    notes: [
      'يتصل بـ GroupRepository().createGroup ويعرض مؤشر انشغال ورسالة خطأ.',
      'يتجاهل الإدخال الفارغ بصمت دون إظهار رسالة تنبيه للمستخدم.',
      'استخدام خاصية value في DropdownButtonFormField أصبح deprecated لصالح initialValue.',
    ],
    snippet: `if (name.text.trim().isEmpty) return; // الأفضل استخدام Form + validator`,
  },
  {
    id: 'quran-screen',
    path: 'lib/features/quran/quran_screen.dart',
    category: 'الشاشات',
    status: 'incomplete',
    statusLabel: 'واجهة مبدئية',
    notes: [
      'تبديل ممتاز بين النص العثماني وصفحات المصحف عبر SegmentedButton.',
      'اتجاه الأسهم في التصفح (1..604) مضبوط للغة العربية RTL.',
      'زر إضافة العلامة المرجعية غير مربوط بـ Firestore bookmarks.',
      'زر تبديل العرض في AppBar مكرر مع SegmentedButton.',
    ],
    snippet: `IconButton(onPressed: () {}, icon: const Icon(Icons.bookmark_add_outlined)),`,
  },
  {
    id: 'home-screen',
    path: 'lib/features/home/home_screen.dart',
    category: 'الشاشات',
    status: 'incomplete',
    statusLabel: 'أزرار غير مربوطة',
    notes: [
      'تصميم هادئ ومتوازن لبطاقة «آية اليوم» مع ألوان الهوية.',
      'زر التنبيهات، زر متابعة القراءة، وبطاقات الوصول السريع لا تنفذ أي إجراء.',
    ],
    snippet: `FilledButton.icon(onPressed: () {}, icon: const Icon(Icons.menu_book), label: const Text('متابعة القراءة'))`,
  },
  {
    id: 'progress-profile',
    path: 'lib/features/progress & profile',
    category: 'الشاشات',
    status: 'incomplete',
    statusLabel: 'ثابت بدون ربط',
    notes: [
      'ProgressScreen يعرض أصفاراً ثابتة دون قراءة readingSessions أو assignments.',
      'ProfileScreen يعرض 5 عناصر ListTile غير تفاعلية ولا يحتوي على تسجيل دخول/خروج.',
    ],
    snippet: `Row(children: [_stat('0', 'ختمات مكتملة'), _stat('0', 'أجزاء مقروءة'), _stat('0', 'صفحات مقروءة')])`,
  },
  {
    id: 'firestore-rules',
    path: 'firestore.rules',
    category: 'Firebase والأمان',
    status: 'needs-fix',
    statusLabel: 'ثغرات صلاحيات',
    notes: [
      'دوال مساعدة نظيفة للتحقق من العضوية والإدارة (member / manager).',
      'يسمح بالانضمام التلقائي لأي مجموعة (حتى الخاصة) بدور member.',
      'تعارض مع العميل بمنع إنشاء assignments دون توفير Cloud Functions.',
      'لا يغطي مجموعات groupInvites و messages و deviceTokens المذكورة في المخطط.',
    ],
    snippet: `allow create: if signedIn() &&
  request.resource.data.userId == request.auth.uid &&
  (request.resource.data.role == 'member' || ...)`,
  },
  {
    id: 'functions-pkg',
    path: 'functions/package.json & tsconfig.json',
    category: 'Firebase والأمان',
    status: 'incomplete',
    statusLabel: 'حزمة فارغة',
    notes: [
      'ملفا الإعداد جاهزان لـ Node 20 و firebase-functions v6.',
      'المجلد الفعلي functions/src/index.ts غير موجود ضمن الملفات.',
    ],
    snippet: `"main": "lib/index.js",
"scripts": { "build": "tsc", "deploy": "npm run build && firebase deploy --only functions" }`,
  },
];

export const SCHEMA_COLLECTIONS: SchemaCollection[] = [
  {
    name: 'users/{uid}',
    fields: ['displayName', 'email', 'phone', 'preferredLocale', 'timezone', 'notificationEnabled'],
    rulesStatus: 'محمي',
    note: 'قراءة وتعديل محصور بصاحب الحساب مع تقييد الحقول القابلة للتعديل.',
  },
  {
    name: 'groups/{groupId}',
    fields: ['name', 'ownerId', 'privacy', 'frequency', 'memberCount', 'status'],
    rulesStatus: 'يحتاج تعديل',
    note: 'يجب التحقق من القيم الافتراضية للحقول عند الإنشاء من العميل أو نقله لدالة سحابية.',
  },
  {
    name: 'groupMembers/{groupId_uid}',
    fields: ['groupId', 'userId', 'role', 'status', 'joinedAt'],
    rulesStatus: 'يحتاج تعديل',
    note: 'حالياً يسمح لأي مستخدم بإضافة نفسه عضواً في مجموعة خاصة.',
  },
  {
    name: 'khatmaRuns/{runId}',
    fields: ['groupId', 'title', 'frequency', 'startAt', 'endAt', 'totalParts', 'completedParts'],
    rulesStatus: 'يحتاج تعديل',
    note: 'مجموعته الفرعية assignments تمنع الإنشاء من العميل بينما الكود يحاول إنشائها.',
  },
  {
    name: 'groupInvites & messages & deviceTokens',
    fields: ['tokenHash', 'expiresAt', 'senderId', 'token', 'platform'],
    rulesStatus: 'غير مضاف في القواعد',
    note: 'موثقة في firestore_schema.md لكنها محجوبة افتراضياً في firestore.rules.',
  },
  {
    name: 'bookmarks & readingSessions & quranContentVersions',
    fields: ['userId', 'surahNumber', 'ayahNumber', 'pageNumber', 'checksum'],
    rulesStatus: 'محمي',
    note: 'قواعد واضحة تمنع تعديل بيانات الآخرين وتجعل نسخ القرآن للقراءة فقط.',
  },
];

export const INITIAL_CHECKLIST: ChecklistItem[] = [
  { id: 'c1', group: 'إصلاحات فورية', label: 'إصلاح خطأ tx.get(assignmentCol) في group_repository.dart', done: true },
  { id: 'c2', group: 'إصلاحات فورية', label: 'استبدال CardTheme بـ CardThemeData وإزالة الـ batch المكرر', done: true },
  { id: 'c3', group: 'إصلاحات فورية', label: 'إنشاء شاشة تسجيل الدخول (AuthGate) قبل HomeShell', done: true },
  { id: 'c4', group: 'إصلاحات فورية', label: 'بناء شاشة GroupDetailScreen لعرض وتحديث الـ 30 جزءاً', done: true },
  { id: 'c5', group: 'الأمان و Firebase', label: 'إغلاق ثغرة الانضمام للمجموعات الخاصة في firestore.rules', done: true },
  { id: 'c6', group: 'الأمان و Firebase', label: 'كتابة Cloud Functions لتوزيع الأجزاء وتحديث completedParts', done: true },
  { id: 'c7', group: 'الأمان و Firebase', label: 'تشغيل flutterfire configure ونشر القواعد والدوال على Firebase', done: false },
  { id: 'c8', group: 'تجربة المستخدم والمحتوى', label: 'إضافة حزم cloud_functions و firebase_messaging و pdfrx و just_audio و http في pubspec.yaml', done: true },
  { id: 'c9', group: 'تجربة المستخدم والمحتوى', label: 'تضمين ملف المصحف المرفق (569 صفحة) وتفعيل فهرس السور الـ 114 في شاشة المصحف', done: true },
  { id: 'c10', group: 'تجربة المستخدم والمحتوى', label: 'ربط إشعارات المجموعة (تذكير المتبقين / تذكير فردي) بدالة sendGroupReminder السحابية', done: true },
  { id: 'c11', group: 'تجربة المستخدم والمحتوى', label: 'إرسال إشعار تلقائي لمؤسس المجموعة فور ضغط أي عضو على «تم القراءة» في onAssignmentUpdated', done: true },
  { id: 'c12', group: 'تجربة المستخدم والمحتوى', label: 'تفعيل المصحف الإلكتروني بالرسم العثماني مع الإشارة على الآية النشطة وتعدد الشيوخ (EveryAyah)', done: true },
  { id: 'c13', group: 'تجربة المستخدم والمحتوى', label: 'تضمين التفسير المعتمد (٩ كتب) وجميع حلقات الشيخ الشعراوي الصوتية (١١١٧ حلقة)', done: true },
  { id: 'c14', group: 'تجربة المستخدم والمحتوى', label: 'إضافة مواقيت الصلاة الحية (AlAdhan API + GPS) مع تنبيه الأذان بـ ٨ أصوات للمؤذنين', done: true },
  { id: 'c15', group: 'تجربة المستخدم والمحتوى', label: 'تجهيز دليل النشر النهائي (RELEASE_GUIDE.md) وبناء نسخة الإنتاج للويب والمتاجر', done: true },
];
