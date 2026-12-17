export interface TradeCityCoord {
  id: string;
  cityAr: string;
  countryAr: string;
  lat: number;
  lng: number;
  marketTag: string;
  hubKind: 'origin' | 'destination';
}

export const TRADE_CITY_COORDS: TradeCityCoord[] = [
  {
    id: 'shenzhen',
    cityAr: 'شينزين',
    countryAr: 'الصين',
    lat: 22.5431,
    lng: 114.0579,
    marketTag: 'سوق هواكيانغبي للإلكترونيات (SEG)',
    hubKind: 'origin',
  },
  {
    id: 'guangzhou',
    cityAr: 'غوانجو',
    countryAr: 'الصين',
    lat: 23.1291,
    lng: 113.2644,
    marketTag: 'سوق تشونغدا للأقمشة ومعرض كانتون',
    hubKind: 'origin',
  },
  {
    id: 'yiwu',
    cityAr: 'إيوو',
    countryAr: 'الصين',
    lat: 29.3069,
    lng: 120.075,
    marketTag: 'سوق الفوتيان التجاري للتغليف والعينات',
    hubKind: 'origin',
  },
  {
    id: 'istanbul',
    cityAr: 'إسطنبول',
    countryAr: 'تركيا',
    lat: 41.0082,
    lng: 28.9784,
    marketTag: 'أسواق مرتر وعثمان بيه للملابس',
    hubKind: 'origin',
  },
  {
    id: 'dubai',
    cityAr: 'دبي',
    countryAr: 'الإمارات',
    lat: 25.1972,
    lng: 55.2744,
    marketTag: 'سوق التنين ومنطقة جبل علي',
    hubKind: 'origin',
  },
  {
    id: 'milan',
    cityAr: 'ميلانو',
    countryAr: 'إيطاليا',
    lat: 45.4642,
    lng: 9.19,
    marketTag: 'موزعو معدات المقاهي والأزياء الصناعية',
    hubKind: 'origin',
  },
  {
    id: 'munich',
    cityAr: 'ميونخ',
    countryAr: 'ألمانيا',
    lat: 48.1351,
    lng: 11.582,
    marketTag: 'موزعو الحساسات الصناعية وقطع CNC',
    hubKind: 'origin',
  },
  {
    id: 'riyadh',
    cityAr: 'الرياض',
    countryAr: 'السعودية',
    lat: 24.7136,
    lng: 46.6753,
    marketTag: 'مطار الملك خالد الدولي ومستودعات الرياض',
    hubKind: 'destination',
  },
  {
    id: 'jeddah',
    cityAr: 'جدة',
    countryAr: 'السعودية',
    lat: 21.4858,
    lng: 39.1925,
    marketTag: 'مطار الملك عبدالعزيز الدولي وبوابة جدة',
    hubKind: 'destination',
  },
  {
    id: 'dammam',
    cityAr: 'الدمام',
    countryAr: 'السعودية',
    lat: 26.4207,
    lng: 50.0888,
    marketTag: 'مطار الملك فهد الدولي بالمنطقة الشرقية',
    hubKind: 'destination',
  },
  {
    id: 'kuwait',
    cityAr: 'الكويت',
    countryAr: 'الكويت',
    lat: 29.3759,
    lng: 47.9774,
    marketTag: 'مركز الاستلام التجاري بالكويت',
    hubKind: 'destination',
  },
];

const CITY_KEYWORD_MAP: Array<{ keywords: string[]; coordId: string }> = [
  { keywords: ['شينزين', 'هواكيانغبي', 'shenzhen'], coordId: 'shenzhen' },
  { keywords: ['غوانجو', 'قوانغتشو', 'تشونغدا', 'guangzhou', 'can'], coordId: 'guangzhou' },
  { keywords: ['إيوو', 'الفوتيان', 'شنغهاي', 'yiwu', 'pvg'], coordId: 'yiwu' },
  { keywords: ['إسطنبول', 'مرتر', 'istanbul', 'ist'], coordId: 'istanbul' },
  { keywords: ['دبي', 'جبل علي', 'التنين', 'dubai', 'dxb'], coordId: 'dubai' },
  { keywords: ['ميلانو', 'milan', 'mxp'], coordId: 'milan' },
  { keywords: ['ميونخ', 'munich', 'muc'], coordId: 'munich' },
  { keywords: ['الرياض', 'رياض', 'ruh', 'riyadh'], coordId: 'riyadh' },
  { keywords: ['جدة', 'jed', 'jeddah'], coordId: 'jeddah' },
  { keywords: ['الدمام', 'dmm', 'dammam'], coordId: 'dammam' },
  { keywords: ['الكويت', 'kuwait', 'kwi'], coordId: 'kuwait' },
];

const COUNTRY_FALLBACK_MAP: Record<string, string> = {
  الصين: 'guangzhou',
  تركيا: 'istanbul',
  الإمارات: 'dubai',
  إيطاليا: 'milan',
  ألمانيا: 'munich',
  السعودية: 'riyadh',
};

export function resolveTradeCityCoord(
  cityOrHub: string,
  fallbackCountry?: string,
): TradeCityCoord {
  const normalized = (cityOrHub || '').toLowerCase();
  for (const entry of CITY_KEYWORD_MAP) {
    if (entry.keywords.some((kw) => normalized.includes(kw))) {
      const found = TRADE_CITY_COORDS.find((c) => c.id === entry.coordId);
      if (found) return found;
    }
  }

  if (fallbackCountry && COUNTRY_FALLBACK_MAP[fallbackCountry]) {
    const fallback = TRADE_CITY_COORDS.find(
      (c) => c.id === COUNTRY_FALLBACK_MAP[fallbackCountry],
    );
    if (fallback) return fallback;
  }

  return TRADE_CITY_COORDS[7]; // Riyadh default
}

export function interpolateCargoPosition(
  origin: { lat: number; lng: number },
  destination: { lat: number; lng: number },
  progressPercent: number,
): { lat: number; lng: number } {
  const clamped = Math.max(0, Math.min(100, progressPercent)) / 100;
  return {
    lat: origin.lat + (destination.lat - origin.lat) * clamped,
    lng: origin.lng + (destination.lng - origin.lng) * clamped,
  };
}
