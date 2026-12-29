import type { AppLanguage } from '@/src/types';

export interface Translations {
  // Greetings & hero
  greetingLate: string;
  greetingMorning: string;
  greetingAfternoon: string;
  greetingEvening: string;
  subtitle: string;
  // Search
  searchPlaceholder: (engineName: string) => string;
  searchAria: string;
  clearSearch: string;
  searchEngineLabel: string;
  customEnginesLabel: string;
  manageCustomEngines: string;
  // Navigation / Dock
  navStart: string;
  navHub: string;
  navTools: string;
  navApi: string;
  navLibrary: string;
  navStudio: string;
  navSettings: string;
  backToStart: string;
  commandPalette: string;
  customize: string;
  shuffleWallpaper: string;
  switchThemeDark: string;
  switchThemeLight: string;
  switchLanguage: string;
  workspaceLabel: string;
  workspacesTitle: string;
  // Quick Access
  quickAccessTitle: string;
  addShortcut: string;
  editShortcut: string;
  restoreDefaults: string;
  showMore: (count: number) => string;
  showLess: string;
  noShortcutsYet: string;
  // Quick Tools
  jsonFormatter: string;
  regexTester: string;
  base64Tool: string;
  uuidGenerator: string;
  jwtDecoder: string;
  // Widgets toolbar
  widgetsTitle: string;
  newWorkspace: string;
  refresh: string;
  addWidget: string;
  editLayout: string;
  saveChanges: string;
  cancel: string;
  resetDefault: string;
  dismiss: string;
  tipPrefix: string;
  tipText: string;
  // Customize drawer
  customizeTitle: string;
  customizeDesc: string;
  closeDrawer: string;
  sectionGreetingClock: string;
  displayNameLabel: string;
  displayNamePlaceholder: string;
  use24hClock: string;
  showSeconds: string;
  sectionLanguage: string;
  sectionBackground: string;
  bgTabPresets: string;
  bgTabFreeGallery: string;
  bgTabLocal: string;
  uploadLocalWallpaper: string;
  uploadLocalHint: string;
  pasteImageUrl: string;
  applyUrl: string;
  blurLabel: string;
  dimLabel: string;
  dailyWallpaperToggle: string;
  savedLocalWallpapers: string;
  noLocalWallpapers: string;
  freeSourcesHint: string;
  sectionThemeAccent: string;
  sectionSearch: string;
  defaultEngineLabel: string;
  openSearchNewTab: string;
  sectionQuickAccess: string;
  visibleShortcutsLabel: (count: number) => string;
  openShortcutNewTab: string;
  sectionHomepage: string;
  resetOrder: string;
  spacingLabel: string;
  cornersLabel: string;
  sectionChromeReady: string;
  // Homepage section names
  secHeroTitle: string;
  secHeroDesc: string;
  secSearchTitle: string;
  secSearchDesc: string;
  secQuickAccessTitle: string;
  secQuickAccessDesc: string;
  secQuickToolsTitle: string;
  secQuickToolsDesc: string;
  secWidgetsTitle: string;
  secWidgetsDesc: string;
  // Chrome guide
  chromeTabLabel: string;
  chromeTitle: string;
  chromeDesc: string;
  chromeStep1Title: string;
  chromeStep1Desc: string;
  chromeStep2Title: string;
  chromeStep2Desc: string;
  chromeCopyUrl: string;
  chromeCopied: string;
  chromeDownloadManifest: string;
  chromeSettingsStartup: string;
}

const EN: Translations = {
  greetingLate: 'Working late',
  greetingMorning: 'Good morning',
  greetingAfternoon: 'Good afternoon',
  greetingEvening: 'Good evening',
  subtitle: 'Your space. Your workflow.',
  searchPlaceholder: (name) => `Search ${name}...`,
  searchAria: 'Web search',
  clearSearch: 'Clear search query',
  searchEngineLabel: 'Search Engine',
  customEnginesLabel: 'Custom Engines',
  manageCustomEngines: 'Manage custom engines',
  navStart: 'Start',
  navHub: 'Hub',
  navTools: 'Tools',
  navApi: 'API',
  navLibrary: 'Library',
  navStudio: 'Studio',
  navSettings: 'Settings',
  backToStart: 'Back to Start',
  commandPalette: 'Jump (Ctrl+K)',
  customize: 'Customize',
  shuffleWallpaper: 'Random wallpaper',
  switchThemeDark: 'Switch to dark theme',
  switchThemeLight: 'Switch to light theme',
  switchLanguage: 'Switch to Arabic',
  workspaceLabel: 'Workspace',
  workspacesTitle: 'Workspaces',
  quickAccessTitle: 'Quick Access',
  addShortcut: 'Add Shortcut',
  editShortcut: 'Edit Shortcut',
  restoreDefaults: 'Restore Defaults',
  showMore: (n) => `Show ${n} more`,
  showLess: 'Show less',
  noShortcutsYet: 'No shortcuts here yet.',
  jsonFormatter: 'JSON Formatter',
  regexTester: 'Regex Tester',
  base64Tool: 'Base64',
  uuidGenerator: 'UUID',
  jwtDecoder: 'JWT',
  widgetsTitle: 'Workspace Widgets',
  newWorkspace: 'New',
  refresh: 'Refresh',
  addWidget: 'Add Widget',
  editLayout: 'Edit Layout',
  saveChanges: 'Save Changes',
  cancel: 'Cancel',
  resetDefault: 'Reset Default',
  dismiss: 'Dismiss',
  tipPrefix: 'Tip:',
  tipText: 'Press / to search, Ctrl+K to jump anywhere, or Customize to upload a local wallpaper and switch language.',
  customizeTitle: 'Customize Start Page',
  customizeDesc: 'Changes apply immediately and save locally',
  closeDrawer: 'Close customize drawer',
  sectionGreetingClock: 'Greeting & Clock',
  displayNameLabel: 'Display name (optional)',
  displayNamePlaceholder: 'e.g. Bashir',
  use24hClock: 'Use 24-hour clock',
  showSeconds: 'Show seconds',
  sectionLanguage: 'Language',
  sectionBackground: 'Wallpaper & Background',
  bgTabPresets: 'Presets',
  bgTabFreeGallery: 'Free Gallery',
  bgTabLocal: 'Local Upload',
  uploadLocalWallpaper: 'Upload image from device',
  uploadLocalHint: 'JPG, PNG, WebP, AVIF up to 8 MB · Stored locally in IndexedDB',
  pasteImageUrl: 'Or paste a direct HTTPS image URL',
  applyUrl: 'Apply',
  blurLabel: 'Background blur',
  dimLabel: 'Dark overlay',
  dailyWallpaperToggle: 'Daily free wallpaper rotation',
  savedLocalWallpapers: 'Your Local Wallpapers',
  noLocalWallpapers: 'No local wallpapers uploaded yet.',
  freeSourcesHint: 'Free wallpaper sites:',
  sectionThemeAccent: 'Theme & Accent',
  sectionSearch: 'Search',
  defaultEngineLabel: 'Default search engine',
  openSearchNewTab: 'Open search results in new tab',
  sectionQuickAccess: 'Quick Access Shortcuts',
  visibleShortcutsLabel: (n) => `Visible shortcuts (${n})`,
  openShortcutNewTab: 'Open new shortcuts in new tab',
  sectionHomepage: 'Homepage Sections',
  resetOrder: 'Reset order',
  spacingLabel: 'Spacing',
  cornersLabel: 'Corners',
  sectionChromeReady: 'Use in Chrome',
  secHeroTitle: 'Greeting & Clock',
  secHeroDesc: 'Time-based greeting, live clock, and date',
  secSearchTitle: 'Central Search Bar',
  secSearchDesc: 'Multi-engine web search bar',
  secQuickAccessTitle: 'Quick Access',
  secQuickAccessDesc: 'Editable developer shortcuts grid',
  secQuickToolsTitle: 'Quick Tools',
  secQuickToolsDesc: 'Offline utility & hub launchers',
  secWidgetsTitle: 'Workspace Widgets',
  secWidgetsDesc: 'Customizable drag-and-drop widget grid',
  chromeTabLabel: 'Chrome Start Page',
  chromeTitle: 'Use DevSpace as Chrome Start Page',
  chromeDesc: 'Run DevSpace every time you open Chrome or open a new tab — 100% private and local-first.',
  chromeStep1Title: 'Option 1 — Startup Page & Home Button',
  chromeStep1Desc: 'Open Chrome Settings → On startup → Open a specific page, then paste your DevSpace URL below. You can also set it as your Home button under Appearance.',
  chromeStep2Title: 'Option 2 — Chrome New Tab Extension (Manifest V3)',
  chromeStep2Desc: 'Download the ready manifest.json below, place it inside your built dist/ folder, then open chrome://extensions, enable Developer mode, and click Load unpacked.',
  chromeCopyUrl: 'Copy URL',
  chromeCopied: 'Copied!',
  chromeDownloadManifest: 'Download manifest.json',
  chromeSettingsStartup: 'Copy chrome://settings/onStartup',
};

const AR: Translations = {
  greetingLate: 'عمل متأخر',
  greetingMorning: 'صباح الخير',
  greetingAfternoon: 'مساء الخير',
  greetingEvening: 'مساء النور',
  subtitle: 'مساحتك الخاصة. أسلوب عملك.',
  searchPlaceholder: (name) => `ابحث في ${name}...`,
  searchAria: 'بحث الويب',
  clearSearch: 'مسح البحث',
  searchEngineLabel: 'محرك البحث',
  customEnginesLabel: 'محركات مخصصة',
  manageCustomEngines: 'إدارة المحركات المخصصة',
  navStart: 'البداية',
  navHub: 'المركز',
  navTools: 'الأدوات',
  navApi: 'API',
  navLibrary: 'المكتبة',
  navStudio: 'الاستوديو',
  navSettings: 'الإعدادات',
  backToStart: 'العودة للبداية',
  commandPalette: 'انتقال سريع (Ctrl+K)',
  customize: 'تخصيص',
  shuffleWallpaper: 'خلفية عشوائية',
  switchThemeDark: 'التبديل للوضع الداكن',
  switchThemeLight: 'التبديل للوضع الفاتح',
  switchLanguage: 'Switch to English',
  workspaceLabel: 'مساحة العمل',
  workspacesTitle: 'مساحات العمل',
  quickAccessTitle: 'الوصول السريع',
  addShortcut: 'إضافة اختصار',
  editShortcut: 'تعديل اختصار',
  restoreDefaults: 'استعادة الافتراضي',
  showMore: (n) => `عرض ${n} إضافية`,
  showLess: 'عرض أقل',
  noShortcutsYet: 'لا توجد اختصارات هنا بعد.',
  jsonFormatter: 'منسق JSON',
  regexTester: 'مختبر Regex',
  base64Tool: 'Base64',
  uuidGenerator: 'مولد UUID',
  jwtDecoder: 'فك JWT',
  widgetsTitle: 'أدوات مساحة العمل',
  newWorkspace: 'جديد',
  refresh: 'تحديث',
  addWidget: 'إضافة ويدجت',
  editLayout: 'تعديل التخطيط',
  saveChanges: 'حفظ التغييرات',
  cancel: 'إلغاء',
  resetDefault: 'إعادة الضبط',
  dismiss: 'إخفاء',
  tipPrefix: 'تلميح:',
  tipText: 'اضغط / للبحث، أو Ctrl+K للانتقال السريع، أو تخصيص لإضافة خلفية من جهازك وتغيير اللغة.',
  customizeTitle: 'تخصيص صفحة البداية',
  customizeDesc: 'تُطبق التغييرات فوراً وتُحفظ محلياً في المتصفح',
  closeDrawer: 'إغلاق لوحة التخصيص',
  sectionGreetingClock: 'التحية والساعة',
  displayNameLabel: 'الاسم الظاهر (اختياري)',
  displayNamePlaceholder: 'مثال: بشير',
  use24hClock: 'استخدام نظام 24 ساعة',
  showSeconds: 'إظهار الثواني',
  sectionLanguage: 'اللغة / Language',
  sectionBackground: 'الخلفية والصورة',
  bgTabPresets: 'أنماط جاهزة',
  bgTabFreeGallery: 'خلفيات مجانية',
  bgTabLocal: 'من جهازك',
  uploadLocalWallpaper: 'رفع صورة من الجهاز',
  uploadLocalHint: 'JPG أو PNG أو WebP أو AVIF حتى 8 ميجابايت · تُحفظ محلياً',
  pasteImageUrl: 'أو الصق رابط صورة HTTPS مباشر',
  applyUrl: 'تطبيق',
  blurLabel: 'ضبابية الخلفية',
  dimLabel: 'تعتيم الخلفية',
  dailyWallpaperToggle: 'تغيير الخلفية يومياً تلقائياً',
  savedLocalWallpapers: 'خلفياتك المحلية',
  noLocalWallpapers: 'لم تقم برفع خلفيات محلية بعد.',
  freeSourcesHint: 'مواقع خلفيات مجانية:',
  sectionThemeAccent: 'المظهر واللون الأساسي',
  sectionSearch: 'البحث',
  defaultEngineLabel: 'محرك البحث الافتراضي',
  openSearchNewTab: 'فتح نتائج البحث في تبويب جديد',
  sectionQuickAccess: 'اختصارات الوصول السريع',
  visibleShortcutsLabel: (n) => `عدد الاختصارات الظاهرة (${n})`,
  openShortcutNewTab: 'فتح الاختصارات الجديدة في تبويب جديد',
  sectionHomepage: 'أقسام صفحة البداية',
  resetOrder: 'إعادة الترتيب',
  spacingLabel: 'المسافات',
  cornersLabel: 'الزوايا',
  sectionChromeReady: 'الاستخدام في كروم',
  secHeroTitle: 'التحية والساعة',
  secHeroDesc: 'تحية حسب الوقت، ساعة مباشرة، والتاريخ',
  secSearchTitle: 'شريط البحث المركزي',
  secSearchDesc: 'بحث الويب عبر عدة محركات',
  secQuickAccessTitle: 'الوصول السريع',
  secQuickAccessDesc: 'شبكة اختصارات المطور القابلة للتعديل',
  secQuickToolsTitle: 'أدوات سريعة',
  secQuickToolsDesc: 'روابط مباشرة للأدوات المحلية',
  secWidgetsTitle: 'ويدجت مساحة العمل',
  secWidgetsDesc: 'شبكة قابلة للسحب وإعادة الترتيب',
  chromeTabLabel: 'صفحة بدء كروم',
  chromeTitle: 'اجعل DevSpace صفحة البداية في كروم',
  chromeDesc: 'شغّل DevSpace تلقائياً عند فتح كروم أو فتح تبويب جديد — خصوصية كاملة وتخزين محلي.',
  chromeStep1Title: 'الخيار 1 — صفحة البدء وزر الرئيسية',
  chromeStep1Desc: 'افتح إعدادات كروم ← عند بدء التشغيل ← فتح صفحة معينة، ثم الصق رابط DevSpace أدناه. ويمكنك تعيينه أيضاً لزر الصفحة الرئيسية من قسم المظهر.',
  chromeStep2Title: 'الخيار 2 — إضافة تبويب جديد لكروم (Manifest V3)',
  chromeStep2Desc: 'حمّل ملف manifest.json الجاهز أدناه وضعه داخل مجلد البناء dist/، ثم افتح chrome://extensions وفعّل وضع المطور واضغط تحميل إضافة غير محزومة.',
  chromeCopyUrl: 'نسخ الرابط',
  chromeCopied: 'تم النسخ!',
  chromeDownloadManifest: 'تحميل manifest.json',
  chromeSettingsStartup: 'نسخ رابط إعدادات كروم',
};

export function t(lang: AppLanguage | undefined): Translations {
  return lang === 'ar' ? AR : EN;
}
