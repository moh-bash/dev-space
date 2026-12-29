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
  navActivityWatch: string;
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
  chromeSettingsExtensions: string;
  chromeDownloadRedirectManifest: string;
  chromeDownloadRedirectHtml: string;
  chromeOpenSetupGuide: string;
  // First-visit prompt
  welcomeTitle: string;
  welcomeDesc: string;
  welcomeAddToBrowser: string;
  welcomeAddToBrowserHint: string;
  welcomeTryHere: string;
  welcomeTryHereHint: string;
  welcomeNoStoreNote: string;
  welcomeGuideTitle: string;
  welcomeGuideBack: string;
  welcomeStartUsing: string;
  welcomeTabStartPage: string;
  welcomeTabNewTab: string;
  welcomeRedirectDesc: string;
  welcomeRedirectSteps: string[];
  welcomeStartSteps: string[];
  // Quick Access collapse
  collapseShortcuts: string;
  expandShortcuts: (count: number) => string;
  // Prayer Times & Adhan
  prayerTabLabel: string;
  prayerNextLabel: string;
  prayerRemainingLabel: string;
  prayerMethodLabel: string;
  prayerSchoolLabel: string;
  prayerSchoolStandard: string;
  prayerSchoolHanafi: string;
  prayerCountryLabel: string;
  prayerCityLabel: string;
  prayerDetectLocation: string;
  prayerDetecting: string;
  prayerShowOnStart: string;
  prayerSourceNote: string;
  prayerOfflineFallback: string;
  prayerChangeLocation: string;
  adhanTitle: string;
  adhanEnableToggle: string;
  adhanVoiceLabel: string;
  adhanVolumeLabel: string;
  adhanTestPlay: string;
  adhanStop: string;
  adhanUploadCustom: string;
  adhanUploadHint: string;
  adhanNoCustomYet: string;
  adhanTimeNow: (prayerName: string) => string;
  // Dhikr / Quran Verse
  secDhikrTitle: string;
  secDhikrDesc: string;
  secPrayerTitle: string;
  secPrayerDesc: string;
  dhikrSettingsTitle: string;
  dhikrShowToggle: string;
  dhikrModeLabel: string;
  dhikrModeBoth: string;
  dhikrModeQuran: string;
  dhikrModeDhikr: string;
  dhikrModeCustom: string;
  dhikrCustomTextLabel: string;
  dhikrCustomTextPlaceholder: string;
  dhikrCustomSourceLabel: string;
  dhikrCustomSourcePlaceholder: string;
  dhikrNext: string;
  dhikrCopy: string;
  dhikrCopied: string;
  // Welcome prompt prayer location
  welcomeLocationTitle: string;
  welcomeLocationDesc: string;
  // Settings Theme / Language quick header
  lightMode: string;
  darkMode: string;
  // Granular prayer display toggles
  prayerShowCountdown: string;
  prayerShowNextTime: string;
  prayerShowAllTimes: string;
  // UI surface customization
  uiSurfaceTitle: string;
  uiSurfaceDesc: string;
  uiBlurLabel: string;
  uiFontScaleLabel: string;
  uiFontSmall: string;
  uiFontMedium: string;
  uiFontLarge: string;
  uiLivePreview: string;
  // GitHub profile setting
  githubProfileLabel: string;
  githubProfileHint: string;
  // Workspace controls & modals (full AR translation)
  layoutGrid: string;
  layoutColumns: string;
  layoutSections: string;
  editModeBanner: string;
  hiddenLabel: (count: number) => string;
  showLabel: string;
  noWidgetsTitle: string;
  noWidgetsDesc: string;
  openWidgetStudio: string;
  addWidgetModalTitle: string;
  addWidgetModalDesc: (wsName: string) => string;
  searchWidgetsPlaceholder: string;
  addLabel: string;
  createWorkspaceTitle: string;
  createWorkspaceDesc: string;
  workspaceNameLabel: string;
  workspaceNamePlaceholder: string;
  descriptionLabel: string;
  descriptionPlaceholder: string;
  renameWorkspaceTitle: string;
  saveWorkspace: string;
  configureLabel: (name: string) => string;
  customTitleLabel: string;
  resetDefaultsLabel: string;
  doneLabel: string;
  restoreLayoutTitle: string;
  restoreLayoutDesc: string;
  deleteWorkspaceTitle: (name: string) => string;
  deleteWorkspaceDesc: string;
  deleteWorkspaceBtn: string;
  apiExplorerLauncher: string;
  // Wallpaper auto-cache note
  wallpaperAutoCacheNote: string;
  wallpaperCachedLocally: string;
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
  navActivityWatch: 'Activity',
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
  displayNamePlaceholder: 'e.g. Mohammad',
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
  chromeSettingsExtensions: 'Copy chrome://extensions',
  chromeDownloadRedirectManifest: '1. Download manifest.json',
  chromeDownloadRedirectHtml: '2. Download newtab.html',
  chromeOpenSetupGuide: 'Open browser setup prompt',
  welcomeTitle: 'How would you like to use DevSpace?',
  welcomeDesc:
    'Add DevSpace directly to your browser as your start page or New Tab — no Chrome Web Store needed — or explore it right here on the website.',
  welcomeAddToBrowser: 'Add to My Browser',
  welcomeAddToBrowserHint: 'Start page or New Tab (no Web Store required)',
  welcomeTryHere: 'Try It on the Website',
  welcomeTryHereHint: 'Explore DevSpace right now in this tab',
  welcomeNoStoreNote: 'Works without publishing to the Chrome Web Store',
  welcomeGuideTitle: 'Set Up DevSpace in Your Browser',
  welcomeGuideBack: 'Back',
  welcomeStartUsing: 'Start Using DevSpace',
  welcomeTabStartPage: 'Start Page (Easiest)',
  welcomeTabNewTab: 'New Tab (+ Button)',
  welcomeRedirectDesc:
    'Download these 2 tiny files into one folder (e.g. devspace-tab), open chrome://extensions, enable Developer mode, and click Load unpacked — no Chrome Web Store required.',
  welcomeStartSteps: [
    'Open chrome://settings/onStartup (works in Chrome, Edge & Brave).',
    'Select "Open a specific page or set of pages" and add the DevSpace URL above.',
  ],
  welcomeRedirectSteps: [
    'Download both manifest.json and newtab.html into a single empty folder.',
    'Open chrome://extensions and turn on Developer mode (top corner).',
    'Click "Load unpacked" and choose that folder — every new tab now opens DevSpace!',
  ],
  collapseShortcuts: 'Collapse',
  expandShortcuts: (n) => `Show all (${n})`,
  prayerTabLabel: 'Prayer & Adhan',
  prayerNextLabel: 'Next prayer',
  prayerRemainingLabel: 'in',
  prayerMethodLabel: 'Calculation method',
  prayerSchoolLabel: 'Asr juristic school',
  prayerSchoolStandard: 'Standard (Shafi, Maliki, Hanbali)',
  prayerSchoolHanafi: 'Hanafi',
  prayerCountryLabel: 'Country',
  prayerCityLabel: 'City',
  prayerDetectLocation: 'Auto-detect location',
  prayerDetecting: 'Detecting...',
  prayerShowOnStart: 'Show Prayer Times bar on Start Page',
  prayerSourceNote: 'Calculated via trusted AlAdhan API with daily offline cache.',
  prayerOfflineFallback: 'Unable to fetch prayer times right now. Check connection or location.',
  prayerChangeLocation: 'Change location',
  adhanTitle: 'Adhan Notification & Sound',
  adhanEnableToggle: 'Play Adhan when prayer time arrives',
  adhanVoiceLabel: 'Adhan voice',
  adhanVolumeLabel: 'Adhan volume',
  adhanTestPlay: 'Preview sound',
  adhanStop: 'Stop',
  adhanUploadCustom: 'Upload custom audio file',
  adhanUploadHint: 'MP3, WAV, OGG, M4A up to 8 MB · Saved locally in IndexedDB',
  adhanNoCustomYet: 'No custom audio uploaded yet.',
  adhanTimeNow: (name) => `It is time for ${name} prayer`,
  secDhikrTitle: 'Quran Verse / Dhikr',
  secDhikrDesc: 'Daily verse or remembrance with custom text option',
  secPrayerTitle: 'Prayer Times & Countdown',
  secPrayerDesc: 'Live AlAdhan timings, countdown & Adhan alerts',
  dhikrSettingsTitle: 'Quran Verse / Dhikr',
  dhikrShowToggle: 'Show verse / dhikr on Start Page',
  dhikrModeLabel: 'Content source',
  dhikrModeBoth: 'Quran & Adhkar',
  dhikrModeQuran: 'Quran verses only',
  dhikrModeDhikr: 'Adhkar only',
  dhikrModeCustom: 'Custom text',
  dhikrCustomTextLabel: 'Custom verse or remembrance',
  dhikrCustomTextPlaceholder: 'Write your own verse, dhikr, or daily reminder...',
  dhikrCustomSourceLabel: 'Source / reference (optional)',
  dhikrCustomSourcePlaceholder: 'e.g. Surah Ash-Sharh 94:5',
  dhikrNext: 'Next',
  dhikrCopy: 'Copy',
  dhikrCopied: 'Copied',
  welcomeLocationTitle: 'Prayer times location (optional)',
  welcomeLocationDesc: 'Set your country & city manually or detect automatically.',
  lightMode: 'Light',
  darkMode: 'Dark',
  prayerShowCountdown: 'Show countdown',
  prayerShowNextTime: 'Show prayer time',
  prayerShowAllTimes: 'Show all times row',
  uiSurfaceTitle: 'UI Design Style',
  uiSurfaceDesc: 'Apply across cards, dock, prayer bar, and widgets',
  uiBlurLabel: 'Surface blur intensity',
  uiFontScaleLabel: 'Text scale',
  uiFontSmall: 'Compact',
  uiFontMedium: 'Default',
  uiFontLarge: 'Large',
  uiLivePreview: 'Live Preview',
  githubProfileLabel: 'GitHub Username',
  githubProfileHint: 'Used by the GitHub Profile plugin to display your stats and repos.',
  layoutGrid: 'Grid',
  layoutColumns: 'Columns',
  layoutSections: 'Sections',
  editModeBanner: 'Edit Mode active — drag widgets by their grip handle to reorder, resize from the header, or lock positions.',
  hiddenLabel: (n) => `Hidden (${n}):`,
  showLabel: 'Show',
  noWidgetsTitle: 'This workspace has no visible widgets',
  noWidgetsDesc: 'Add productivity, news, or developer widgets from the catalog to build your workflow.',
  openWidgetStudio: 'Open Widget Studio',
  addWidgetModalTitle: 'Add Widget to Workspace',
  addWidgetModalDesc: (ws) => `Adding to ${ws}`,
  searchWidgetsPlaceholder: 'Search widgets by name or category...',
  addLabel: 'Add',
  createWorkspaceTitle: 'Create Workspace',
  createWorkspaceDesc: 'Workspaces keep independent widget layouts and settings.',
  workspaceNameLabel: 'Workspace Name',
  workspaceNamePlaceholder: 'e.g. Freelance, Research, DevOps',
  descriptionLabel: 'Description',
  descriptionPlaceholder: 'Optional short description',
  renameWorkspaceTitle: 'Rename Workspace',
  saveWorkspace: 'Save Workspace',
  configureLabel: (name) => `Configure ${name}`,
  customTitleLabel: 'Custom Title',
  resetDefaultsLabel: 'Reset Defaults',
  doneLabel: 'Done',
  restoreLayoutTitle: 'Restore Default Workspace Layout?',
  restoreLayoutDesc: 'This replaces the current workspace widget layout with the default starter arrangement.',
  deleteWorkspaceTitle: (name) => `Delete "${name}"?`,
  deleteWorkspaceDesc: 'All widget layouts inside this workspace will be permanently removed.',
  deleteWorkspaceBtn: 'Delete Workspace',
  apiExplorerLauncher: 'API Explorer',
  wallpaperAutoCacheNote: 'Selected wallpapers are automatically saved on your device (when allowed by the host) for instant offline loading.',
  wallpaperCachedLocally: 'Saved locally for fast loading',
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
  navActivityWatch: 'النشاط',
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
  displayNamePlaceholder: 'مثال: محمد',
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
  chromeSettingsExtensions: 'نسخ chrome://extensions',
  chromeDownloadRedirectManifest: '1. تحميل manifest.json',
  chromeDownloadRedirectHtml: '2. تحميل newtab.html',
  chromeOpenSetupGuide: 'إظهار دليل الإضافة للمتصفح',
  welcomeTitle: 'كيف تود استخدام DevSpace؟',
  welcomeDesc:
    'هل تريد إضافة الصفحة مباشرة إلى متصفحك كصفحة بدء أو تبويب جديد (بدون متجر كروم)، أم تجربتها الآن من خلال الموقع؟',
  welcomeAddToBrowser: 'إضافتها إلى متصفحي',
  welcomeAddToBrowserHint: 'كصفحة بدء أو تبويب جديد دون متجر كروم',
  welcomeTryHere: 'تجربتها من خلال الموقع',
  welcomeTryHereHint: 'ابدأ استكشاف DevSpace مباشرة في هذا التبويب',
  welcomeNoStoreNote: 'تعمل بدون نشرها في متجر كروم',
  welcomeGuideTitle: 'إعداد DevSpace في متصفحك',
  welcomeGuideBack: 'رجوع',
  welcomeStartUsing: 'ابدأ استخدام DevSpace',
  welcomeTabStartPage: 'صفحة البدء (الأسهل)',
  welcomeTabNewTab: 'تبويب جديد (زر +)',
  welcomeRedirectDesc:
    'حمّل هذين الملفين الصغيرين في مجلد واحد (مثل devspace-tab)، ثم افتح chrome://extensions وفعّل وضع المطور واضغط «تحميل إضافة غير محزومة» — بدون الحاجة لمتجر كروم.',
  welcomeStartSteps: [
    'افتح chrome://settings/onStartup (يعمل في Chrome وEdge وBrave).',
    'اختر «فتح صفحة معينة أو مجموعة من الصفحات» والصق رابط DevSpace أعلاه.',
  ],
  welcomeRedirectSteps: [
    'حمّل ملفي manifest.json وnewtab.html وضعهما معاً داخل مجلد واحد فارغ.',
    'افتح chrome://extensions وفعّل خيار «وضع المطور» (Developer mode).',
    'اضغط «تحميل إضافة غير محزومة» (Load unpacked) واختر المجلد — سيفتح كل تبويب جديد على DevSpace!',
  ],
  collapseShortcuts: 'طي الصف',
  expandShortcuts: (n) => `عرض الكل (${n})`,
  prayerTabLabel: 'أوقات الصلاة والأذان',
  prayerNextLabel: 'الصلاة القادمة',
  prayerRemainingLabel: 'المتبقي',
  prayerMethodLabel: 'طريقة الحساب',
  prayerSchoolLabel: 'مذهب صلاة العصر',
  prayerSchoolStandard: 'الجمهور (الشافعي، المالكي، الحنبلي)',
  prayerSchoolHanafi: 'الحنفي',
  prayerCountryLabel: 'الدولة',
  prayerCityLabel: 'المدينة',
  prayerDetectLocation: 'تحديد الموقع تلقائياً',
  prayerDetecting: 'جارٍ التحديد...',
  prayerShowOnStart: 'إظهار شريط أوقات الصلاة في صفحة البداية',
  prayerSourceNote: 'يعتمد على مصدر AlAdhan الموثوق مع حفظ يومي للعمل دون إنترنت.',
  prayerOfflineFallback: 'تعذر تحديث أوقات الصلاة حالياً. تحقق من الاتصال أو اسم المدينة.',
  prayerChangeLocation: 'تغيير الموقع',
  adhanTitle: 'تنبيه وصوت الأذان',
  adhanEnableToggle: 'تشغيل الأذان تلقائياً عند دخول وقت الصلاة',
  adhanVoiceLabel: 'صوت الأذان',
  adhanVolumeLabel: 'مستوى الصوت',
  adhanTestPlay: 'تجربة الصوت',
  adhanStop: 'إيقاف',
  adhanUploadCustom: 'رفع ملف صوتي مخصص',
  adhanUploadHint: 'MP3 أو WAV أو OGG أو M4A حتى 8 ميجابايت · يُحفظ محلياً',
  adhanNoCustomYet: 'لم يتم رفع صوت مخصص بعد.',
  adhanTimeNow: (name) => `حان الآن موعد صلاة ${name}`,
  secDhikrTitle: 'آية قرآنية أو ذكر',
  secDhikrDesc: 'آية أو ذكر متجدد مع إمكانية التخصيص الكامل',
  secPrayerTitle: 'أوقات الصلاة والعداد',
  secPrayerDesc: 'مواقيت AlAdhan الموثوقة مع العد التنازلي والأذان',
  dhikrSettingsTitle: 'الآية / الذكر اليومي',
  dhikrShowToggle: 'إظهار الآية أو الذكر في صفحة البداية',
  dhikrModeLabel: 'المصدر',
  dhikrModeBoth: 'آيات وأذكار',
  dhikrModeQuran: 'آيات قرآنية فقط',
  dhikrModeDhikr: 'أذكار فقط',
  dhikrModeCustom: 'نص مخصص',
  dhikrCustomTextLabel: 'النص المخصص (آية أو ذكر)',
  dhikrCustomTextPlaceholder: 'اكتب آية أو ذكراً أو تذكيراً تود ظهوره يومياً...',
  dhikrCustomSourceLabel: 'المصدر أو السورة (اختياري)',
  dhikrCustomSourcePlaceholder: 'مثال: سورة الشرح: 5',
  dhikrNext: 'تغيير',
  dhikrCopy: 'نسخ',
  dhikrCopied: 'تم النسخ',
  welcomeLocationTitle: 'موقع أوقات الصلاة (اختياري)',
  welcomeLocationDesc: 'اختر الدولة والمدينة يدوياً أو حدد موقعك تلقائياً.',
  lightMode: 'فاتح',
  darkMode: 'داكن',
  prayerShowCountdown: 'إظهار الوقت المتبقي',
  prayerShowNextTime: 'إظهار وقت الصلاة القادمة',
  prayerShowAllTimes: 'إظهار باقي الأوقات',
  uiSurfaceTitle: 'نمط تصميم العناصر',
  uiSurfaceDesc: 'يُطبق فوراً على البطاقات، الشريط السفلي، أوقات الصلاة والويدجت',
  uiBlurLabel: 'شدة البلور / التغبيش',
  uiFontScaleLabel: 'حجم الخط العام',
  uiFontSmall: 'صغير',
  uiFontMedium: 'قياسي',
  uiFontLarge: 'كبير',
  uiLivePreview: 'معاينة مباشرة',
  githubProfileLabel: 'اسم مستخدم GitHub',
  githubProfileHint: 'يُستخدم في إضافة الملف الشخصي لـ GitHub لعرض إحصائياتك ومستودعاتك.',
  layoutGrid: 'شبكة',
  layoutColumns: 'أعمدة',
  layoutSections: 'أقسام',
  editModeBanner: 'وضع التعديل مفعل — اسحب الويدجت لإعادة الترتيب، غيّر الحجم من الشريط العلوي، أو اقفل المواقع.',
  hiddenLabel: (n) => `مخفية (${n}):`,
  showLabel: 'إظهار',
  noWidgetsTitle: 'لا توجد ويدجت ظاهرة في مساحة العمل هذه',
  noWidgetsDesc: 'أضف ويدجت الإنتاجية أو الأخبار أو المطورين من الكتالوج لبناء مساحتك.',
  openWidgetStudio: 'فتح استوديو الويدجت',
  addWidgetModalTitle: 'إضافة ويدجت إلى مساحة العمل',
  addWidgetModalDesc: (ws) => `الإضافة إلى ${ws}`,
  searchWidgetsPlaceholder: 'ابحث عن ويدجت بالاسم أو التصنيف...',
  addLabel: 'إضافة',
  createWorkspaceTitle: 'إنشاء مساحة عمل جديدة',
  createWorkspaceDesc: 'تحتفظ كل مساحة عمل بتخطيطها وإعداداتها المستقلة.',
  workspaceNameLabel: 'اسم مساحة العمل',
  workspaceNamePlaceholder: 'مثال: العمل الحر، البحث، DevOps',
  descriptionLabel: 'الوصف',
  descriptionPlaceholder: 'وصف قصير اختياري',
  renameWorkspaceTitle: 'إعادة تسمية مساحة العمل',
  saveWorkspace: 'حفظ مساحة العمل',
  configureLabel: (name) => `إعداد ${name}`,
  customTitleLabel: 'عنوان مخصص',
  resetDefaultsLabel: 'استعادة الافتراضي',
  doneLabel: 'تم',
  restoreLayoutTitle: 'استعادة التخطيط الافتراضي؟',
  restoreLayoutDesc: 'سيستبدل هذا تخطيط الويدجت الحالي بالترتيب الافتراضي الأولي.',
  deleteWorkspaceTitle: (name) => `حذف «${name}»؟`,
  deleteWorkspaceDesc: 'سيتم حذف جميع تخطيطات الويدجت داخل مساحة العمل هذه نهائياً.',
  deleteWorkspaceBtn: 'حذف مساحة العمل',
  apiExplorerLauncher: 'مستكشف API',
  wallpaperAutoCacheNote: 'يتم تنزيل الخلفية المختارة وحفظها تلقائياً على جهازك (عندما يسمح المصدر) لتظهر بسرعة فائقة وحتى دون إنترنت.',
  wallpaperCachedLocally: 'محفوظة محلياً للتحميل السريع',
};

export function t(lang: AppLanguage | undefined): Translations {
  return lang === 'ar' ? AR : EN;
}
