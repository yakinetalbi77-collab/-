import { CategoryOption, CountryOption } from '../types/marketplace';

export type DestinationTaxProfileId = 'sa' | 'ae' | 'eg' | 'jo' | 'ma' | 'custom';

export interface DestinationTaxProfile {
  id: DestinationTaxProfileId;
  label: string;
  vatPercent: number;
  clearanceFeeUsd: number;
  personalExemptionUsd: number;
  gccPreferential: boolean;
}

export const DESTINATION_TAX_PROFILES: DestinationTaxProfile[] = [
  {
    id: 'sa',
    label: 'السعودية (ضريبة القيمة المضافة 15%)',
    vatPercent: 15,
    clearanceFeeUsd: 35,
    personalExemptionUsd: 800,
    gccPreferential: true,
  },
  {
    id: 'ae',
    label: 'الإمارات (ضريبة القيمة المضافة 5%)',
    vatPercent: 5,
    clearanceFeeUsd: 25,
    personalExemptionUsd: 815,
    gccPreferential: true,
  },
  {
    id: 'eg',
    label: 'مصر (ضريبة القيمة المضافة 14%)',
    vatPercent: 14,
    clearanceFeeUsd: 45,
    personalExemptionUsd: 200,
    gccPreferential: false,
  },
  {
    id: 'jo',
    label: 'الأردن (ضريبة المبيعات 16%)',
    vatPercent: 16,
    clearanceFeeUsd: 40,
    personalExemptionUsd: 280,
    gccPreferential: false,
  },
  {
    id: 'ma',
    label: 'المغرب (ضريبة القيمة المضافة 20%)',
    vatPercent: 20,
    clearanceFeeUsd: 42,
    personalExemptionUsd: 200,
    gccPreferential: false,
  },
  {
    id: 'custom',
    label: 'نسبة ضريبة مخصصة يدوياً',
    vatPercent: 15,
    clearanceFeeUsd: 30,
    personalExemptionUsd: 500,
    gccPreferential: false,
  },
];

interface CategoryDutyMeta {
  hsChapter: string;
  baseDutyPercent: number;
  complianceNote: string;
}

export const CATEGORY_DUTY_RULES: Record<CategoryOption, CategoryDutyMeta> = {
  'إلكترونيات': {
    hsChapter: 'HS 85 · الأجهزة والمكونات الإلكترونية',
    baseDutyPercent: 5,
    complianceNote:
      'تتطلب بعض الإلكترونيات والبطاريات مطابقة جودة (مثل CE / RoHS / سابر) والالتزام بحدود السعة للطيران.',
  },
  'ملابس ومنسوجات': {
    hsChapter: 'HS 61–62 · الأقمشة والملابس الجاهزة',
    baseDutyPercent: 12,
    complianceNote:
      'تخضع المنسوجات والملابس الجاهزة لرسوم حماية أعلى نسبياً؛ يُنصح بإرفاق فاتورة موضح بها نسبة الخامات.',
  },
  'أجهزة ومقاهي': {
    hsChapter: 'HS 84–85 · معدات الضيافة والمقاهي',
    baseDutyPercent: 5,
    complianceNote:
      'تحقق من توافق الجهد الكهربائي (220V / 50-60Hz) وشهادة المنشأ لتسهيل الفسح في المنفذ.',
  },
  'قطع غيار ومعدات': {
    hsChapter: 'HS 84 / 87 · قطع الغيار والمعدات الصناعية',
    baseDutyPercent: 5,
    complianceNote:
      'قطع الغيار الصناعية ذات الرقم التسلسلي الواضح والفاتورة المختومة تُفسح بسرعة أكبر كقطع صيانة.',
  },
  'تغليف وعينات': {
    hsChapter: 'HS 39 / 48 · مواد التغليف والعينات التجارية',
    baseDutyPercent: 6,
    complianceNote:
      'العينات التجارية غير المخصصة للبيع المباشر قد تستفيد من إجراءات عينات مبسطة إذا خُتمت عبارة Sample.',
  },
  'عطور ومستحضرات تجميل': {
    hsChapter: 'HS 33 · العطور والزيوت ومستحضرات العناية',
    baseDutyPercent: 5,
    complianceNote:
      'يجب الالتزام بحدود السوائل في حقائب الطيران وإرفاق شهادة مكونات أو مطابقة هيئة الغذاء والدواء عند التوريد التجاري.',
  },
  'ساعات وإكسسوارات': {
    hsChapter: 'HS 90 / 91 · الساعات والنظارات والإكسسوارات',
    baseDutyPercent: 5,
    complianceNote:
      'الساعات الميكانيكية والنظارات الشمسية ذات القيمة العالية يُنصح بتوثيق أرقام الموديلات والفواتير في حقيبة المقصورة.',
  },
  'مستلزمات المنزل والديكور': {
    hsChapter: 'HS 69 / 94 · الإضاءة المنزلية والديكور',
    baseDutyPercent: 10,
    complianceNote:
      'تأكد من مطابقة الجهد الكهربائي لوحدات الإضاءة (220V) وتغليف القطع الزجاجية أو الخزفية بوسائد حماية محكمة.',
  },
  'مستلزمات طبية وتقنية': {
    hsChapter: 'HS 90 · الأدوات الطبية وأجهزة الفحص البصري',
    baseDutyPercent: 0,
    complianceNote:
      'تُعفى كثير من المستلزمات الطبية والأدوات المخبرية من الرسوم الجمركية عند إرفاق كتالوج المواصفات وترخيص المنشأة.',
  },
  'منتجات رياضية وألعاب': {
    hsChapter: 'HS 95 · الأدوات الرياضية والألعاب التعليمية',
    baseDutyPercent: 5,
    complianceNote:
      'الألعاب التعليمية والمعدات الرياضية تحتاج علامات السلامة القياسية (مثل CE / EN71) وفحص جودة الخامات بالفيديو.',
  },
};

interface OriginAdjustmentMeta {
  rateDeltaPercent: number;
  gccZeroEligible: boolean;
  tradeNote: string;
}

export const ORIGIN_DUTY_RULES: Record<CountryOption, OriginAdjustmentMeta> = {
  'الصين': {
    rateDeltaPercent: 0,
    gccZeroEligible: false,
    tradeNote:
      'منشأ الصين يخضع للتعريفة الجمركية القياسية (MFN)؛ الفاتورة التجارية من المورد أساسية لتفادي التقييم التقديري.',
  },
  'تركيا': {
    rateDeltaPercent: -1,
    gccZeroEligible: false,
    tradeNote:
      'المنسوجات والمعدات التركية تحظى بتنافسية عالية؛ يُستحسن إرفاق شهادة المنشأ من الغرفة التجارية التركية.',
  },
  'الإمارات': {
    rateDeltaPercent: -5,
    gccZeroEligible: true,
    tradeNote:
      'السلع ذات المنشأ الوطني الإماراتي تستفيد من الإعفاء الجمركي الخليجي (0%) داخل دول التعاون عند إرفاق شهادة منشأ خليجية.',
  },
  'إيطاليا': {
    rateDeltaPercent: 0,
    gccZeroEligible: false,
    tradeNote:
      'معدات القهوة والأقمشة الإيطالية يُطلب معها أحياناً شهادة EUR.1 أو منشأ أوروبي لتأكيد الأصالة التجارية.',
  },
  'ألمانيا': {
    rateDeltaPercent: 0,
    gccZeroEligible: false,
    tradeNote:
      'المعدات وقطع الغيار الألمانية عالية القيمة تستفيد من توثيق رقم القطعة (Part Number) لتسريع التقييم الجمركي.',
  },
};

export interface CustomsCalculationInput {
  category: CategoryOption;
  originCountry: CountryOption;
  destinationId: DestinationTaxProfileId;
  customVatPercent: number;
  goodsValueUsd: number;
  freightAndCommissionUsd: number;
  insuranceUsd: number;
  clearanceMode: 'commercial' | 'sample_personal';
  hasOriginCertificate: boolean;
}

export interface CustomsCalculationResult {
  hsChapter: string;
  cifValueUsd: number;
  effectiveDutyPercent: number;
  effectiveVatPercent: number;
  customsDutyUsd: number;
  vatAmountUsd: number;
  clearanceFeeUsd: number;
  totalTaxesAndFeesUsd: number;
  totalLandedCostUsd: number;
  taxOverheadPercent: number;
  exemptionApplied: boolean;
  complianceNote: string;
  originTradeNote: string;
}

export function calculateCustomsEstimate(
  input: CustomsCalculationInput,
): CustomsCalculationResult {
  const categoryRule = CATEGORY_DUTY_RULES[input.category];
  const originRule = ORIGIN_DUTY_RULES[input.originCountry];
  const destProfile =
    DESTINATION_TAX_PROFILES.find((d) => d.id === input.destinationId) ||
    DESTINATION_TAX_PROFILES[0];

  const goodsValue = Math.max(0, input.goodsValueUsd);
  const freight = Math.max(0, input.freightAndCommissionUsd);
  const insurance = Math.max(0, input.insuranceUsd);
  const cifValueUsd = Math.round(goodsValue + freight + insurance);

  let effectiveDutyPercent = Math.max(
    0,
    categoryRule.baseDutyPercent + originRule.rateDeltaPercent,
  );

  // Preferential GCC origin exemption when eligible and origin certificate is attached
  if (
    originRule.gccZeroEligible &&
    destProfile.gccPreferential &&
    input.hasOriginCertificate
  ) {
    effectiveDutyPercent = 0;
  } else if (
    input.originCountry === 'الإمارات' &&
    !destProfile.gccPreferential
  ) {
    // Non-GCC destination applies standard category duty (minor regional agreement discount if certificate exists)
    effectiveDutyPercent = input.hasOriginCertificate
      ? Math.max(0, categoryRule.baseDutyPercent - 3)
      : categoryRule.baseDutyPercent;
  } else if (
    (input.originCountry === 'تركيا' ||
      input.originCountry === 'إيطاليا' ||
      input.originCountry === 'ألمانيا') &&
    !input.hasOriginCertificate
  ) {
    effectiveDutyPercent = categoryRule.baseDutyPercent;
  }

  const effectiveVatPercent =
    input.destinationId === 'custom'
      ? Math.max(0, input.customVatPercent)
      : destProfile.vatPercent;

  const exemptionApplied =
    input.clearanceMode === 'sample_personal' &&
    goodsValue <= destProfile.personalExemptionUsd;

  const customsDutyUsd = exemptionApplied
    ? 0
    : Math.round((cifValueUsd * effectiveDutyPercent) / 100);

  const taxableBaseUsd = cifValueUsd + customsDutyUsd;
  const vatAmountUsd = exemptionApplied
    ? 0
    : Math.round((taxableBaseUsd * effectiveVatPercent) / 100);

  const clearanceFeeUsd = exemptionApplied ? 0 : destProfile.clearanceFeeUsd;
  const totalTaxesAndFeesUsd = customsDutyUsd + vatAmountUsd + clearanceFeeUsd;
  const totalLandedCostUsd = cifValueUsd + totalTaxesAndFeesUsd;
  const taxOverheadPercent =
    goodsValue > 0 ? Math.round((totalTaxesAndFeesUsd / goodsValue) * 1000) / 10 : 0;

  return {
    hsChapter: categoryRule.hsChapter,
    cifValueUsd,
    effectiveDutyPercent: exemptionApplied ? 0 : effectiveDutyPercent,
    effectiveVatPercent: exemptionApplied ? 0 : effectiveVatPercent,
    customsDutyUsd,
    vatAmountUsd,
    clearanceFeeUsd,
    totalTaxesAndFeesUsd,
    totalLandedCostUsd,
    taxOverheadPercent,
    exemptionApplied,
    complianceNote: categoryRule.complianceNote,
    originTradeNote: originRule.tradeNote,
  };
}
