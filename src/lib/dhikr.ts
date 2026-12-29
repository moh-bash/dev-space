import type { AppLanguage, DhikrMode } from '@/src/types';

export interface DhikrItem {
  id: string;
  type: 'quran' | 'dhikr';
  textAr: string;
  textEn: string;
  sourceAr: string;
  sourceEn: string;
}

export const DHIKR_COLLECTION: DhikrItem[] = [
  {
    id: 'q1',
    type: 'quran',
    textAr: 'فَإِنَّ مَعَ الْعُسْرِ يُسْرًا ۝ إِنَّ مَعَ الْعُسْرِ يُسْرًا',
    textEn: 'Indeed, with hardship comes ease. Indeed, with hardship comes ease.',
    sourceAr: 'سورة الشرح: 5-6',
    sourceEn: 'Ash-Sharh 94:5-6',
  },
  {
    id: 'q2',
    type: 'quran',
    textAr: 'أَلَا بِذِكْرِ اللَّهِ تَطْمَئِنُّ الْقُلُوبُ',
    textEn: 'Unquestionably, by the remembrance of Allah hearts are assured.',
    sourceAr: 'سورة الرعد: 28',
    sourceEn: 'Ar-Ra’d 13:28',
  },
  {
    id: 'q3',
    type: 'quran',
    textAr: 'وَمَن يَتَوَكَّلْ عَلَى اللَّهِ فَهُوَ حَسْبُهُ',
    textEn: 'And whoever relies upon Allah — then He is sufficient for him.',
    sourceAr: 'سورة الطلاق: 3',
    sourceEn: 'At-Talaq 65:3',
  },
  {
    id: 'q4',
    type: 'quran',
    textAr: 'رَّبِّ زِدْنِي عِلْمًا',
    textEn: 'My Lord, increase me in knowledge.',
    sourceAr: 'سورة طه: 114',
    sourceEn: 'Taha 20:114',
  },
  {
    id: 'q5',
    type: 'quran',
    textAr: 'وَقُل رَّبِّ أَدْخِلْنِي مُدْخَلَ صِدْقٍ وَأَخْرِجْنِي مُخْرَجَ صِدْقٍ',
    textEn: 'My Lord, cause me to enter a sound entrance and exit a sound exit.',
    sourceAr: 'سورة الإسراء: 80',
    sourceEn: 'Al-Isra 17:80',
  },
  {
    id: 'q6',
    type: 'quran',
    textAr: 'لَا يُكَلِّفُ اللَّهُ نَفْسًا إِلَّا وُسْعَهَا',
    textEn: 'Allah does not charge a soul except with that within its capacity.',
    sourceAr: 'سورة البقرة: 286',
    sourceEn: 'Al-Baqarah 2:286',
  },
  {
    id: 'q7',
    type: 'quran',
    textAr: 'فَاذْكُرُونِي أَذْكُرْكُمْ وَاشْكُرُوا لِي وَلَا تَكْفُرُونِ',
    textEn: 'So remember Me; I will remember you. And be grateful to Me.',
    sourceAr: 'سورة البقرة: 152',
    sourceEn: 'Al-Baqarah 2:152',
  },
  {
    id: 'q8',
    type: 'quran',
    textAr: 'وَإِذَا سَأَلَكَ عِبَادِي عَنِّي فَإِنِّي قَرِيبٌ ۖ أُجِيبُ دَعْوَةَ الدَّاعِ إِذَا دَعَانِ',
    textEn: 'When My servants ask you concerning Me — indeed I am near.',
    sourceAr: 'سورة البقرة: 186',
    sourceEn: 'Al-Baqarah 2:186',
  },
  {
    id: 'q9',
    type: 'quran',
    textAr: 'رَبَّنَا آتِنَا فِي الدُّنْيَا حَسَنَةً وَفِي الْآخِرَةِ حَسَنَةً وَقِنَا عَذَابَ النَّارِ',
    textEn: 'Our Lord, grant us good in this world and good in the Hereafter.',
    sourceAr: 'سورة البقرة: 201',
    sourceEn: 'Al-Baqarah 2:201',
  },
  {
    id: 'd1',
    type: 'dhikr',
    textAr: 'سُبْحَانَ اللَّهِ وَبِحَمْدِهِ ، سُبْحَانَ اللَّهِ الْعَظِيمِ',
    textEn: 'Glory be to Allah and praise Him; Glory be to Allah the Almighty.',
    sourceAr: 'ذكر مأثور — متفق عليه',
    sourceEn: 'Sahih Bukhari & Muslim',
  },
  {
    id: 'd2',
    type: 'dhikr',
    textAr: 'لَا حَوْلَ وَلَا قُوَّةَ إِلَّا بِاللَّهِ',
    textEn: 'There is no power nor strength except through Allah.',
    sourceAr: 'كنز من كنوز الجنة',
    sourceEn: 'A treasure of Paradise',
  },
  {
    id: 'd3',
    type: 'dhikr',
    textAr: 'اللَّهُمَّ إِنِّي أَسْأَلُكَ عِلْمًا نَافِعًا، وَرِزْقًا طَيِّبًا، وَعَمَلًا مُتَقَبَّلًا',
    textEn: 'O Allah, I ask You for beneficial knowledge, good provision, and accepted deeds.',
    sourceAr: 'أذكار الصباح',
    sourceEn: 'Morning Remembrance',
  },
  {
    id: 'd4',
    type: 'dhikr',
    textAr: 'أَسْتَغْفِرُ اللَّهَ الْعَظِيمَ وَأَتُوبُ إِلَيْهِ',
    textEn: 'I seek forgiveness from Allah the Almighty and repent to Him.',
    sourceAr: 'استغفار',
    sourceEn: 'Istighfar',
  },
  {
    id: 'd5',
    type: 'dhikr',
    textAr: 'اللَّهُمَّ صَلِّ وَسَلِّمْ عَلَى نَبِيِّنَا مُحَمَّدٍ',
    textEn: 'O Allah, send peace and blessings upon our Prophet Muhammad.',
    sourceAr: 'الصلاة على النبي ﷺ',
    sourceEn: 'Salawat',
  },
  {
    id: 'd6',
    type: 'dhikr',
    textAr: 'الْحَمْدُ لِلَّهِ حَمْدًا كَثِيرًا طَيِّبًا مُبَارَكًا فِيهِ',
    textEn: 'All praise is due to Allah — abundant, pure, and blessed praise.',
    sourceAr: 'ذكر مأثور',
    sourceEn: 'Sahih Muslim',
  },
  {
    id: 'd7',
    type: 'dhikr',
    textAr: 'يَا حَيُّ يَا قَيُّومُ بِرَحْمَتِكَ أَسْتَغِيثُ، أَصْلِحْ لِي شَأْنِي كُلَّهُ',
    textEn: 'O Ever-Living, O Sustainer, in Your mercy I seek relief; rectify all of my affairs.',
    sourceAr: 'أذكار الصباح والمساء',
    sourceEn: 'Morning & Evening Adhkar',
  },
  {
    id: 'd8',
    type: 'dhikr',
    textAr: 'لَا إِلَهَ إِلَّا أَنْتَ سُبْحَانَكَ إِنِّي كُنْتُ مِنَ الظَّالِمِينَ',
    textEn: 'There is no deity except You; exalted are You. Indeed, I have been of the wrongdoers.',
    sourceAr: 'دعاء ذي النون — الأنبياء: 87',
    sourceEn: 'Supplication of Yunus — 21:87',
  },
  {
    id: 'd9',
    type: 'dhikr',
    textAr: 'رَبِّ اشْرَحْ لِي صَدْرِي وَيَسِّرْ لِي أَمْرِي',
    textEn: 'My Lord, expand for me my chest and ease for me my task.',
    sourceAr: 'سورة طه: 25-26',
    sourceEn: 'Taha 20:25-26',
  },
];

export function filterDhikrByMode(mode: DhikrMode): DhikrItem[] {
  if (mode === 'quran') return DHIKR_COLLECTION.filter((d) => d.type === 'quran');
  if (mode === 'dhikr') return DHIKR_COLLECTION.filter((d) => d.type === 'dhikr');
  return DHIKR_COLLECTION;
}

export function getDailyDhikr(
  mode: DhikrMode,
  dateKey = new Date().toISOString().slice(0, 10),
): DhikrItem {
  const pool = filterDhikrByMode(mode);
  let hash = 0;
  for (let i = 0; i < dateKey.length; i++) {
    hash = (hash * 31 + dateKey.charCodeAt(i)) >>> 0;
  }
  return pool[hash % pool.length] ?? DHIKR_COLLECTION[0];
}

export function getNextDhikr(mode: DhikrMode, currentId?: string): DhikrItem {
  const pool = filterDhikrByMode(mode);
  if (pool.length === 0) return DHIKR_COLLECTION[0];
  const idx = pool.findIndex((item) => item.id === currentId);
  return pool[(idx + 1) % pool.length];
}

export function getDhikrDisplayText(item: DhikrItem, lang: AppLanguage): { text: string; source: string } {
  return lang === 'ar'
    ? { text: item.textAr, source: item.sourceAr }
    : { text: item.textEn, source: item.sourceEn };
}
