import { useMemo, useState } from 'react';
import {
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  FileText,
  Filter,
  Globe2,
  Info,
  Landmark,
  Receipt,
} from 'lucide-react';
import {
  CategoryOption,
  CountryOption,
  SourcingRequest,
} from '../types/marketplace';
import { CATEGORIES, COUNTRIES } from '../data/seedData';
import {
  calculateCustomsEstimate,
  DESTINATION_TAX_PROFILES,
  DestinationTaxProfileId,
} from '../utils/customsCalculator';

interface CustomsTaxCalculatorProps {
  requests: SourcingRequest[];
  defaultExpanded?: boolean;
  onFilterMatchingRequests?: (country: CountryOption, category: CategoryOption) => void;
}

const ORIGIN_COUNTRIES = COUNTRIES.filter((c): c is CountryOption => c !== 'الكل');
const GOODS_CATEGORIES = CATEGORIES.filter((c): c is CategoryOption => c !== 'الكل');

export function CustomsTaxCalculator({
  requests,
  defaultExpanded = true,
  onFilterMatchingRequests,
}: CustomsTaxCalculatorProps) {
  const [isExpanded, setIsExpanded] = useState(defaultExpanded);
  const [selectedRequestId, setSelectedRequestId] = useState<string>('custom');

  const [originCountry, setOriginCountry] = useState<CountryOption>('الصين');
  const [category, setCategory] = useState<CategoryOption>('إلكترونيات');
  const [destinationId, setDestinationId] = useState<DestinationTaxProfileId>('sa');
  const [customVatPercent, setCustomVatPercent] = useState<number>(15);

  const [goodsValueUsd, setGoodsValueUsd] = useState<number>(950);
  const [freightAndCommissionUsd, setFreightAndCommissionUsd] = useState<number>(180);
  const [insuranceUsd, setInsuranceUsd] = useState<number>(25);

  const [clearanceMode, setClearanceMode] = useState<'commercial' | 'sample_personal'>(
    'commercial',
  );
  const [hasOriginCertificate, setHasOriginCertificate] = useState<boolean>(true);

  const handleSelectRequest = (id: string) => {
    setSelectedRequestId(id);
    const matched = requests.find((r) => r.id === id);
    if (matched) {
      setOriginCountry(matched.country);
      setCategory(matched.category);
      setGoodsValueUsd(matched.goodsBudgetUsd);
      setFreightAndCommissionUsd(matched.travelerCommissionUsd);
      setInsuranceUsd(Math.max(15, Math.round(matched.goodsBudgetUsd * 0.02)));
      setHasOriginCertificate(matched.requiresFactoryInvoice);
    }
  };

  const result = useMemo(
    () =>
      calculateCustomsEstimate({
        category,
        originCountry,
        destinationId,
        customVatPercent,
        goodsValueUsd,
        freightAndCommissionUsd,
        insuranceUsd,
        clearanceMode,
        hasOriginCertificate,
      }),
    [
      category,
      originCountry,
      destinationId,
      customVatPercent,
      goodsValueUsd,
      freightAndCommissionUsd,
      insuranceUsd,
      clearanceMode,
      hasOriginCertificate,
    ],
  );

  const activeDestination = useMemo(
    () =>
      DESTINATION_TAX_PROFILES.find((d) => d.id === destinationId) ||
      DESTINATION_TAX_PROFILES[0],
    [destinationId],
  );

  return (
    <section
      aria-label="حاسبة الرسوم الجمركية وضريبة الاستيراد التفاعلية"
      className="bg-white border border-[#E6DFD1] rounded-2xl overflow-hidden shadow-xs"
    >
      {/* Header Bar */}
      <div className="px-5 py-4 bg-[#FAF8F3] border-b border-[#E6DFD1] flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-lg bg-[#114B55] text-white flex items-center justify-center shrink-0">
            <Landmark className="w-4 h-4 text-[#E5C891]" />
          </div>
          <div>
            <h3 className="text-sm sm:text-base font-bold text-[#102A30]">
              حاسبة تقدير الرسوم الجمركية وضريبة الاستيراد
            </h3>
            <p className="text-xs text-[#4A6066]">
              احسب التكلفة الجمركية التقديرية وضريبة القيمة المضافة حسب تصنيف البضاعة ودولة المنشأ وسوق الوصول
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setIsExpanded((prev) => !prev)}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-[#114B55] bg-white hover:bg-[#F5EFE3] border border-[#E6DFD1] rounded-lg transition-colors whitespace-nowrap"
        >
          <span>{isExpanded ? 'إخفاء الحاسبة' : 'فتح حاسبة الجمارك'}</span>
          {isExpanded ? (
            <ChevronUp className="w-4 h-4" />
          ) : (
            <ChevronDown className="w-4 h-4" />
          )}
        </button>
      </div>

      {isExpanded && (
        <div className="p-5 sm:p-6 grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
          {/* Controls Column */}
          <div className="lg:col-span-7 space-y-5">
            {/* Import from Request + Destination Market */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-[#102A30] mb-1.5">
                  استيراد بيانات من طلب مفتوح
                </label>
                <select
                  value={selectedRequestId}
                  onChange={(e) => handleSelectRequest(e.target.value)}
                  className="w-full px-3 py-2.5 text-xs sm:text-sm border border-[#D8CFC0] rounded-lg bg-white text-[#102A30] focus:outline-none focus:ring-2 focus:ring-[#114B55]"
                >
                  <option value="custom">تخصيص يدوي للتصنيف والمنشأ</option>
                  {requests.map((req) => (
                    <option key={req.id} value={req.id}>
                      {req.title.slice(0, 34)}... ({req.country} · ${req.goodsBudgetUsd})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#102A30] mb-1.5">
                  وجهة الاستيراد (نظام الضريبة)
                </label>
                <select
                  value={destinationId}
                  onChange={(e) =>
                    setDestinationId(e.target.value as DestinationTaxProfileId)
                  }
                  className="w-full px-3 py-2.5 text-xs sm:text-sm border border-[#D8CFC0] rounded-lg bg-white text-[#102A30] focus:outline-none focus:ring-2 focus:ring-[#114B55]"
                >
                  {DESTINATION_TAX_PROFILES.map((profile) => (
                    <option key={profile.id} value={profile.id}>
                      {profile.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Category & Origin Country */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-[#102A30] mb-1.5">
                  تصنيف البضاعة (الفصل الجمركي)
                </label>
                <select
                  value={category}
                  onChange={(e) => {
                    setSelectedRequestId('custom');
                    setCategory(e.target.value as CategoryOption);
                  }}
                  className="w-full px-3 py-2.5 text-xs sm:text-sm border border-[#D8CFC0] rounded-lg bg-white text-[#102A30] focus:outline-none focus:ring-2 focus:ring-[#114B55]"
                >
                  {GOODS_CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
                <div className="text-[11px] text-[#8F6B30] font-medium mt-1">
                  {result.hsChapter}
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#102A30] mb-1.5">
                  بلد المنشأ / الشراء
                </label>
                <select
                  value={originCountry}
                  onChange={(e) => {
                    setSelectedRequestId('custom');
                    setOriginCountry(e.target.value as CountryOption);
                  }}
                  className="w-full px-3 py-2.5 text-xs sm:text-sm border border-[#D8CFC0] rounded-lg bg-white text-[#102A30] focus:outline-none focus:ring-2 focus:ring-[#114B55]"
                >
                  {ORIGIN_COUNTRIES.map((country) => (
                    <option key={country} value={country}>
                      {country}
                    </option>
                  ))}
                </select>
                <div className="text-[11px] text-[#4A6066] mt-1 inline-flex items-center gap-1">
                  <Globe2 className="w-3 h-3 text-[#114B55]" />
                  <span>
                    التعريفة المحتسبة: {result.effectiveDutyPercent}%
                  </span>
                </div>
              </div>
            </div>

            {/* Goods Value Slider + Freight & Insurance */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="p-3.5 rounded-xl bg-[#FAF8F3] border border-[#E6DFD1] space-y-2.5">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-semibold text-[#102A30]">
                    قيمة الفاتورة / البضاعة ($)
                  </label>
                  <span className="text-sm font-bold text-[#114B55] font-mono tabular-nums">
                    ${goodsValueUsd}
                  </span>
                </div>
                <input
                  type="range"
                  min={50}
                  max={6000}
                  step={50}
                  value={goodsValueUsd}
                  onChange={(e) => {
                    setSelectedRequestId('custom');
                    setGoodsValueUsd(Number(e.target.value));
                  }}
                  className="w-full accent-[#114B55] cursor-pointer"
                />
                <div className="flex items-center justify-between text-[11px] text-[#4A6066] font-mono tabular-nums">
                  <span>$50</span>
                  <input
                    type="number"
                    min={10}
                    max={50000}
                    value={goodsValueUsd}
                    onChange={(e) => {
                      setSelectedRequestId('custom');
                      setGoodsValueUsd(Math.max(10, Number(e.target.value) || 10));
                    }}
                    aria-label="قيمة البضاعة بالدولار"
                    className="w-24 px-2 py-0.5 text-center text-xs border border-[#D8CFC0] rounded bg-white text-[#102A30]"
                  />
                  <span>$6000</span>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3 p-3.5 rounded-xl bg-[#FAF8F3] border border-[#E6DFD1]">
                <div>
                  <label className="block text-[11px] font-semibold text-[#102A30] mb-1">
                    عمولة النقل ($)
                  </label>
                  <input
                    type="number"
                    min={0}
                    step={10}
                    value={freightAndCommissionUsd}
                    onChange={(e) =>
                      setFreightAndCommissionUsd(Math.max(0, Number(e.target.value) || 0))
                    }
                    className="w-full px-2.5 py-2 text-xs sm:text-sm font-mono tabular-nums border border-[#D8CFC0] rounded-lg bg-white text-[#102A30] focus:outline-none focus:ring-2 focus:ring-[#114B55]"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-[#102A30] mb-1">
                    تأمين وتغليف ($)
                  </label>
                  <input
                    type="number"
                    min={0}
                    step={5}
                    value={insuranceUsd}
                    onChange={(e) =>
                      setInsuranceUsd(Math.max(0, Number(e.target.value) || 0))
                    }
                    className="w-full px-2.5 py-2 text-xs sm:text-sm font-mono tabular-nums border border-[#D8CFC0] rounded-lg bg-white text-[#102A30] focus:outline-none focus:ring-2 focus:ring-[#114B55]"
                  />
                </div>
                <div className="col-span-2 text-[11px] text-[#4A6066] flex items-center justify-between pt-1 border-t border-[#E6DFD1]">
                  <span>الوعاء الجمركي (CIF):</span>
                  <span className="font-mono tabular-nums font-bold text-[#102A30]">
                    ${result.cifValueUsd}
                  </span>
                </div>
              </div>
            </div>

            {/* Clearance Mode & Certificate Options */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-center">
              <div className="flex items-center gap-1 p-1 bg-[#F5EFE3] rounded-xl">
                <button
                  type="button"
                  onClick={() => setClearanceMode('commercial')}
                  className={`flex-1 py-2 px-3 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap ${
                    clearanceMode === 'commercial'
                      ? 'bg-white text-[#114B55] shadow-xs'
                      : 'text-[#4A6066] hover:text-[#114B55]'
                  }`}
                >
                  بيان تجاري / مصنع
                </button>
                <button
                  type="button"
                  onClick={() => setClearanceMode('sample_personal')}
                  className={`flex-1 py-2 px-3 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap ${
                    clearanceMode === 'sample_personal'
                      ? 'bg-white text-[#114B55] shadow-xs'
                      : 'text-[#4A6066] hover:text-[#114B55]'
                  }`}
                >
                  عينات / حد شخصي
                </button>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3">
                <label className="inline-flex items-center gap-2 text-xs font-medium text-[#102A30] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={hasOriginCertificate}
                    onChange={(e) => setHasOriginCertificate(e.target.checked)}
                    className="rounded border-[#D8CFC0] text-[#114B55] focus:ring-[#114B55]"
                  />
                  <span>مرفق فاتورة مصنع وشهادة منشأ</span>
                </label>

                {destinationId === 'custom' && (
                  <div className="flex items-center gap-1.5">
                    <label className="text-[11px] text-[#4A6066]">الضريبة %:</label>
                    <input
                      type="number"
                      min={0}
                      max={50}
                      value={customVatPercent}
                      onChange={(e) =>
                        setCustomVatPercent(Math.max(0, Number(e.target.value) || 0))
                      }
                      className="w-16 px-2 py-1 text-xs font-mono tabular-nums border border-[#D8CFC0] rounded bg-white text-[#102A30]"
                    />
                  </div>
                )}
              </div>
            </div>

            {/* Advisory Notes */}
            <div className="p-3.5 rounded-xl bg-[#FAF5EB] border border-[#E5C891] space-y-1.5 text-xs text-[#102A30]">
              <div className="flex items-start gap-2">
                <FileText className="w-4 h-4 text-[#8F6B30] shrink-0 mt-0.5" />
                <span>{result.originTradeNote}</span>
              </div>
              <div className="flex items-start gap-2 text-[#4A6066]">
                <Info className="w-4 h-4 text-[#114B55] shrink-0 mt-0.5" />
                <span>{result.complianceNote}</span>
              </div>
            </div>
          </div>

          {/* Results Summary Card */}
          <div className="lg:col-span-5 bg-[#114B55] text-white rounded-xl p-5 sm:p-6 flex flex-col justify-between space-y-5">
            <div className="space-y-4">
              <div className="flex items-center justify-between border-b border-white/15 pb-3">
                <span className="text-xs font-semibold text-[#E5C891] inline-flex items-center gap-1.5">
                  <Receipt className="w-4 h-4" />
                  <span>التقدير الجمركي والضريبي</span>
                </span>
                <span className="text-[11px] text-white/75 font-mono tabular-nums">
                  +{result.taxOverheadPercent}% على البضاعة
                </span>
              </div>

              <div>
                <div className="text-xs text-white/80">
                  إجمالي الجمارك والضرائب المقدرة
                </div>
                <div className="text-3xl font-bold text-[#E5C891] font-mono tabular-nums mt-1">
                  ${result.totalTaxesAndFeesUsd}
                </div>
                {result.exemptionApplied ? (
                  <div className="mt-1.5 inline-flex items-center gap-1.5 text-[11px] text-[#E5C891]">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>
                      ضمن حد الإعفاء الشخصي/العينات (حتى ${activeDestination.personalExemptionUsd})
                    </span>
                  </div>
                ) : (
                  <div className="text-[11px] text-white/75 mt-1">
                    {clearanceMode === 'sample_personal'
                      ? `تجاوزت القيمة حد الإعفاء التقديري ($${activeDestination.personalExemptionUsd}) فتُطبق الرسوم.`
                      : 'تقدير استرشادي بناءً على قيمة CIF والتعريفة المتداولة للفئة.'}
                  </div>
                )}
              </div>

              <div className="grid grid-cols-2 gap-3 pt-3 border-t border-white/15">
                <div>
                  <div className="text-[11px] text-white/75">الوعاء الجمركي (CIF)</div>
                  <div className="text-lg font-bold font-mono tabular-nums mt-0.5">
                    ${result.cifValueUsd}
                  </div>
                </div>
                <div>
                  <div className="text-[11px] text-white/75">
                    التكلفة الإجمالية الواصلة
                  </div>
                  <div className="text-lg font-bold font-mono tabular-nums mt-0.5">
                    ${result.totalLandedCostUsd}
                  </div>
                </div>
              </div>

              <div className="text-xs text-white/85 space-y-1.5 pt-3 border-t border-white/15">
                <div className="flex items-center justify-between">
                  <span>
                    الرسوم الجمركية ({result.effectiveDutyPercent}%):
                  </span>
                  <span className="font-mono tabular-nums font-semibold">
                    ${result.customsDutyUsd}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span>
                    ضريبة الاستيراد / القيمة المضافة ({result.effectiveVatPercent}%):
                  </span>
                  <span className="font-mono tabular-nums font-semibold">
                    ${result.vatAmountUsd}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span>رسوم التخليص والبيان التقديرية:</span>
                  <span className="font-mono tabular-nums font-semibold">
                    ${result.clearanceFeeUsd}
                  </span>
                </div>
              </div>
            </div>

            {onFilterMatchingRequests ? (
              <button
                type="button"
                onClick={() => onFilterMatchingRequests(originCountry, category)}
                className="w-full py-2.5 px-4 text-xs sm:text-sm font-semibold text-[#102A30] bg-[#E5C891] hover:bg-[#C7A163] rounded-lg transition-colors inline-flex items-center justify-center gap-2"
              >
                <Filter className="w-4 h-4" />
                <span>
                  عرض طلبات ({category}) من ({originCountry})
                </span>
              </button>
            ) : (
              <div className="text-[11px] text-white/80 bg-[#0D3B43] px-3.5 py-2.5 rounded-lg">
                الأرقام تقديرية للمساعدة في تسعير الصفقات؛ تختلف التعريفة النهائية حسب رمز HS الدقيق.
              </div>
            )}
          </div>
        </div>
      )}
    </section>
  );
}
