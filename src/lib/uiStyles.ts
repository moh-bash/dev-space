import type { UiSurfaceStyle } from '@/src/types';

export interface UiStyleMeta {
  id: UiSurfaceStyle;
  nameEn: string;
  nameAr: string;
  descEn: string;
  descAr: string;
  previewClass: string;
  previewLightClass: string;
}

export const UI_STYLE_OPTIONS: UiStyleMeta[] = [
  {
    id: 'glass',
    nameEn: 'Glass',
    nameAr: 'زجاجي',
    descEn: 'Balanced frosted glass with subtle edge sheen',
    descAr: 'زجاج مصنفر متوازن مع إضاءة حواف ناعمة',
    previewClass: 'bg-slate-800/55 border border-white/20 backdrop-blur-md shadow-md',
    previewLightClass: 'bg-white/70 border border-slate-300/70 backdrop-blur-md shadow-sm',
  },
  {
    id: 'blur',
    nameEn: 'Blur / Acrylic',
    nameAr: 'بلور كثيف',
    descEn: 'Deep translucent acrylic blur with vibrant saturation',
    descAr: 'تغبيش عميق شفاف مع تشبع ألوان عالٍ',
    previewClass: 'bg-slate-900/35 border border-white/25 backdrop-blur-xl shadow-lg',
    previewLightClass: 'bg-white/45 border border-white/80 backdrop-blur-xl shadow-md',
  },
  {
    id: 'paper',
    nameEn: 'Paper',
    nameAr: 'ورقي',
    descEn: 'Warm matte editorial card surface',
    descAr: 'سطح ورقي دافئ ومريح للقراءة دون شفافية',
    previewClass: 'bg-[#1A1917] border border-[#35322D] shadow-[0_3px_0_#0F0E0D]',
    previewLightClass: 'bg-[#FAF6EE] border border-[#DFD6C7] shadow-[0_3px_0_#E5DCCD]',
  },
  {
    id: 'neumorphic',
    nameEn: 'Neumorphic',
    nameAr: 'نيومورفيك',
    descEn: 'Soft dual-shadow extruded tactile controls',
    descAr: 'تصميم بارز ناعم بظلال مزدوجة هادئة',
    previewClass:
      'bg-[#131A27] border border-white/5 shadow-[4px_4px_10px_rgba(2,6,14,0.75),-3px_-3px_8px_rgba(36,50,74,0.45)]',
    previewLightClass:
      'bg-[#EDF1F7] border border-white/70 shadow-[4px_4px_10px_rgba(163,177,198,0.55),-3px_-3px_8px_rgba(255,255,255,0.95)]',
  },
  {
    id: 'candy',
    nameEn: 'Candy',
    nameAr: 'كاندي',
    descEn: 'Vibrant gradient-tinted cards with glossy glow',
    descAr: 'بطاقات ملونة متدرجة بلمعة ناعمة وحيوية',
    previewClass:
      'bg-gradient-to-br from-blue-500/35 to-violet-500/30 border border-blue-400/50 shadow-md',
    previewLightClass:
      'bg-gradient-to-br from-blue-100 to-violet-100 border border-blue-300 shadow-sm',
  },
  {
    id: 'flat',
    nameEn: 'Flat',
    nameAr: 'مسطح',
    descEn: 'Crisp solid cards with clean flat borders',
    descAr: 'تصميم مسطح ونظيف بحدود واضحة بدون ظلال',
    previewClass: 'bg-[#151F30] border border-[#253247]',
    previewLightClass: 'bg-white border border-slate-300',
  },
  {
    id: 'brutal',
    nameEn: 'Neo-Brutal',
    nameAr: 'نيو بروتال',
    descEn: 'Bold outlines with sharp offset shadows',
    descAr: 'إطارات جريئة وظل هندسي حاد ومميز',
    previewClass: 'bg-[#151F30] border-2 border-slate-100 shadow-[3px_3px_0_#3B82F6]',
    previewLightClass: 'bg-white border-2 border-slate-900 shadow-[3px_3px_0_#0F172A]',
  },
  {
    id: 'minimal',
    nameEn: 'Minimal',
    nameAr: 'مينيمال',
    descEn: 'Quiet hairline cards maximizing background focus',
    descAr: 'تصميم هادئ جداً يبرز الخلفية والمحتوى',
    previewClass: 'bg-slate-950/40 border border-white/10',
    previewLightClass: 'bg-white/50 border border-slate-200',
  },
];
