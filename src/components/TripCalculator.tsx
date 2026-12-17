import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  Calculator,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Scale,
} from 'lucide-react';
import { TravelerTrip } from '../types/marketplace';

interface TripCalculatorProps {
  trips: TravelerTrip[];
  defaultExpanded?: boolean;
  onBookSelectedTrip: (trip: TravelerTrip) => void;
}

export function TripCalculator({
  trips,
  defaultExpanded = true,
  onBookSelectedTrip,
}: TripCalculatorProps) {
  const [isExpanded, setIsExpanded] = useState(defaultExpanded);
  const [selectedTripId, setSelectedTripId] = useState<string>(trips[0]?.id || 'custom');

  const initialTrip = trips[0];
  const [goodsValueUsd, setGoodsValueUsd] = useState<number>(1000);
  const [requestedWeightKg, setRequestedWeightKg] = useState<number>(8);
  const [capacityKg, setCapacityKg] = useState<number>(
    initialTrip ? initialTrip.availableWeightKg : 22,
  );
  const [commissionPercent, setCommissionPercent] = useState<number>(
    initialTrip ? initialTrip.commissionRatePercent : 12,
  );
  const [minCommissionUsd, setMinCommissionUsd] = useState<number>(
    initialTrip ? initialTrip.minCommissionUsd : 150,
  );
  const [perKgFeeUsd, setPerKgFeeUsd] = useState<number>(0);

  const selectedTrip = useMemo(
    () => trips.find((t) => t.id === selectedTripId) || null,
    [trips, selectedTripId],
  );

  const handleSelectTrip = (id: string) => {
    setSelectedTripId(id);
    const matched = trips.find((t) => t.id === id);
    if (matched) {
      setCapacityKg(matched.availableWeightKg);
      setCommissionPercent(matched.commissionRatePercent);
      setMinCommissionUsd(matched.minCommissionUsd);
    }
  };

  const percentageCommission = Math.round((goodsValueUsd * commissionPercent) / 100);
  const weightSurcharge = Math.round(requestedWeightKg * perKgFeeUsd);
  const calculatedBase = percentageCommission + weightSurcharge;
  const finalCommissionUsd = Math.max(minCommissionUsd, calculatedBase);
  const minApplied = calculatedBase < minCommissionUsd;
  const totalMerchantOutlayUsd = goodsValueUsd + finalCommissionUsd;
  const profitPerKg =
    requestedWeightKg > 0 ? Math.round((finalCommissionUsd / requestedWeightKg) * 10) / 10 : 0;

  const remainingWeightKg = Math.round((capacityKg - requestedWeightKg) * 10) / 10;
  const isOverCapacity = requestedWeightKg > capacityKg;
  const utilizationPercent =
    capacityKg > 0 ? Math.min(100, Math.round((requestedWeightKg / capacityKg) * 100)) : 100;

  const compatibleTripsCount = useMemo(
    () => trips.filter((t) => t.availableWeightKg >= requestedWeightKg).length,
    [trips, requestedWeightKg],
  );

  return (
    <section
      aria-label="حاسبة العمولة ووزن الأمتعة للمسافرين"
      className="bg-white border border-[#E6DFD1] rounded-2xl overflow-hidden shadow-xs"
    >
      {/* Header Bar */}
      <div className="px-5 py-4 bg-[#FAF8F3] border-b border-[#E6DFD1] flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-lg bg-[#114B55] text-white flex items-center justify-center shrink-0">
            <Calculator className="w-4 h-4 text-[#E5C891]" />
          </div>
          <div>
            <h3 className="text-sm sm:text-base font-bold text-[#102A30]">
              حاسبة العمولة وسعة الأمتعة التفاعلية
            </h3>
            <p className="text-xs text-[#4A6066]">
              احسب عائد المسافر لكل كيلوغرام وتكلفة الشراء الإجمالية وتوافق الوزن مع الرحلات المتاحة
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setIsExpanded((prev) => !prev)}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-[#114B55] bg-white hover:bg-[#F5EFE3] border border-[#E6DFD1] rounded-lg transition-colors whitespace-nowrap"
        >
          <span>{isExpanded ? 'إخفاء الحاسبة' : 'فتح الحاسبة'}</span>
          {isExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
        </button>
      </div>

      {isExpanded && (
        <div className="p-5 sm:p-6 grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
          {/* Controls Column */}
          <div className="lg:col-span-7 space-y-5">
            {/* Quick Preset from Existing Traveler Trips */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-[#102A30] mb-1.5">
                  استيراد شروط رحلة مسافر حالية
                </label>
                <select
                  value={selectedTripId}
                  onChange={(e) => handleSelectTrip(e.target.value)}
                  className="w-full px-3 py-2.5 text-xs sm:text-sm border border-[#D8CFC0] rounded-lg bg-white text-[#102A30] focus:outline-none focus:ring-2 focus:ring-[#114B55]"
                >
                  <option value="custom">تخصيص يدوي لحساب العمولة والوزن</option>
                  {trips.map((trip) => (
                    <option key={trip.id} value={trip.id}>
                      {trip.travelerName} · {trip.destinationCity} ({trip.availableWeightKg} كجم · {trip.commissionRatePercent}%)
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#102A30] mb-1.5">
                  سعة الحقيبة المتاحة (كجم)
                </label>
                <input
                  type="number"
                  min={1}
                  max={60}
                  step="0.5"
                  value={capacityKg}
                  onChange={(e) => {
                    setSelectedTripId('custom');
                    setCapacityKg(Math.max(1, Number(e.target.value) || 1));
                  }}
                  className="w-full px-3.5 py-2 text-sm font-mono tabular-nums border border-[#D8CFC0] rounded-lg bg-white text-[#102A30] focus:outline-none focus:ring-2 focus:ring-[#114B55]"
                />
              </div>
            </div>

            {/* Goods Value & Requested Weight Sliders */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 pt-1">
              <div className="p-3.5 rounded-xl bg-[#FAF8F3] border border-[#E6DFD1] space-y-2.5">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-semibold text-[#102A30]">
                    قيمة البضاعة ($)
                  </label>
                  <span className="text-sm font-bold text-[#114B55] font-mono tabular-nums">
                    ${goodsValueUsd}
                  </span>
                </div>
                <input
                  type="range"
                  min={100}
                  max={5000}
                  step={50}
                  value={goodsValueUsd}
                  onChange={(e) => setGoodsValueUsd(Number(e.target.value))}
                  className="w-full accent-[#114B55] cursor-pointer"
                />
                <div className="flex items-center justify-between text-[11px] text-[#4A6066] font-mono tabular-nums">
                  <span>$100</span>
                  <input
                    type="number"
                    min={50}
                    max={25000}
                    value={goodsValueUsd}
                    onChange={(e) => setGoodsValueUsd(Math.max(50, Number(e.target.value) || 50))}
                    aria-label="قيمة البضاعة بالدولار"
                    className="w-24 px-2 py-0.5 text-center text-xs border border-[#D8CFC0] rounded bg-white text-[#102A30]"
                  />
                  <span>$5000</span>
                </div>
              </div>

              <div className="p-3.5 rounded-xl bg-[#FAF8F3] border border-[#E6DFD1] space-y-2.5">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-semibold text-[#102A30]">
                    وزن الشحنة المطلوب (كجم)
                  </label>
                  <span
                    className={`text-sm font-bold font-mono tabular-nums ${
                      isOverCapacity ? 'text-red-700' : 'text-[#114B55]'
                    }`}
                  >
                    {requestedWeightKg} كجم
                  </span>
                </div>
                <input
                  type="range"
                  min={0.5}
                  max={35}
                  step={0.5}
                  value={requestedWeightKg}
                  onChange={(e) => setRequestedWeightKg(Number(e.target.value))}
                  className="w-full accent-[#114B55] cursor-pointer"
                />
                <div className="flex items-center justify-between text-[11px] text-[#4A6066] font-mono tabular-nums">
                  <span>0.5 كجم</span>
                  <input
                    type="number"
                    min={0.5}
                    max={60}
                    step={0.5}
                    value={requestedWeightKg}
                    onChange={(e) =>
                      setRequestedWeightKg(Math.max(0.5, Number(e.target.value) || 0.5))
                    }
                    aria-label="وزن الشحنة بالكيلوغرام"
                    className="w-20 px-2 py-0.5 text-center text-xs border border-[#D8CFC0] rounded bg-white text-[#102A30]"
                  />
                  <span>35 كجم</span>
                </div>
              </div>
            </div>

            {/* Commission Parameters */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
              <div>
                <label className="block text-xs font-medium text-[#4A6066] mb-1">
                  نسبة العمولة (%)
                </label>
                <input
                  type="number"
                  min={3}
                  max={30}
                  step={1}
                  value={commissionPercent}
                  onChange={(e) => {
                    setSelectedTripId('custom');
                    setCommissionPercent(Math.max(1, Number(e.target.value) || 1));
                  }}
                  className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-[#D8CFC0] rounded-lg bg-white text-[#102A30] focus:outline-none focus:ring-2 focus:ring-[#114B55]"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#4A6066] mb-1">
                  الحد الأدنى للعمولة ($)
                </label>
                <input
                  type="number"
                  min={0}
                  step={10}
                  value={minCommissionUsd}
                  onChange={(e) => {
                    setSelectedTripId('custom');
                    setMinCommissionUsd(Math.max(0, Number(e.target.value) || 0));
                  }}
                  className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-[#D8CFC0] rounded-lg bg-white text-[#102A30] focus:outline-none focus:ring-2 focus:ring-[#114B55]"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#4A6066] mb-1">
                  رسوم إضافية لكل كجم ($)
                </label>
                <input
                  type="number"
                  min={0}
                  max={50}
                  step={1}
                  value={perKgFeeUsd}
                  onChange={(e) => setPerKgFeeUsd(Math.max(0, Number(e.target.value) || 0))}
                  className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-[#D8CFC0] rounded-lg bg-white text-[#102A30] focus:outline-none focus:ring-2 focus:ring-[#114B55]"
                />
              </div>
            </div>

            {/* Luggage Capacity Utilization Bar */}
            <div className="p-3.5 rounded-xl border border-[#E6DFD1] bg-[#FAF8F3] space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="font-semibold text-[#102A30] inline-flex items-center gap-1.5">
                  <Scale className="w-4 h-4 text-[#114B55]" />
                  <span>استهلاك مساحة الحقيبة ({utilizationPercent}%)</span>
                </span>
                {isOverCapacity ? (
                  <span className="text-red-700 font-semibold inline-flex items-center gap-1 font-mono tabular-nums">
                    <AlertTriangle className="w-3.5 h-3.5" />
                    تجاوز السعة بمقدار {Math.abs(remainingWeightKg)} كجم
                  </span>
                ) : (
                  <span className="text-[#114B55] font-semibold inline-flex items-center gap-1 font-mono tabular-nums">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    يتبقى {remainingWeightKg} كجم في الحقيبة
                  </span>
                )}
              </div>

              <div className="w-full h-2.5 bg-[#E6DFD1] rounded-full overflow-hidden">
                <div
                  className={`h-full rounded-full transition-all duration-200 ${
                    isOverCapacity ? 'bg-red-600' : 'bg-[#114B55]'
                  }`}
                  style={{ width: `${utilizationPercent}%` }}
                />
              </div>

              <div className="text-[11px] text-[#4A6066]">
                تتوفر حالياً{' '}
                <span className="font-mono tabular-nums font-bold text-[#102A30]">
                  {compatibleTripsCount}
                </span>{' '}
                رحلات مسافرين تستوعب وزن {requestedWeightKg} كجم أو أكثر.
              </div>
            </div>
          </div>

          {/* Results Summary Card */}
          <div className="lg:col-span-5 bg-[#114B55] text-white rounded-xl p-5 sm:p-6 flex flex-col justify-between space-y-5">
            <div className="space-y-4">
              <div className="flex items-center justify-between border-b border-white/15 pb-3">
                <span className="text-xs font-semibold text-[#E5C891]">ملخص الحسبة التقديرية</span>
                <span className="text-[11px] text-white/75 font-mono tabular-nums">
                  {commissionPercent}% + ${perKgFeeUsd}/كجم
                </span>
              </div>

              <div>
                <div className="text-xs text-white/80">عمولة المسافر المستحقة</div>
                <div className="text-3xl font-bold text-[#E5C891] font-mono tabular-nums mt-1">
                  ${finalCommissionUsd}
                </div>
                {minApplied && (
                  <div className="text-[11px] text-white/75 mt-1">
                    تم تطبيق الحد الأدنى لعمولة الرحلة (${minCommissionUsd})
                  </div>
                )}
              </div>

              <div className="grid grid-cols-2 gap-3 pt-3 border-t border-white/15">
                <div>
                  <div className="text-[11px] text-white/75">إجمالي تكلفة التاجر</div>
                  <div className="text-lg font-bold font-mono tabular-nums mt-0.5">
                    ${totalMerchantOutlayUsd}
                  </div>
                </div>
                <div>
                  <div className="text-[11px] text-white/75">العائد لكل كيلوغرام</div>
                  <div className="text-lg font-bold font-mono tabular-nums mt-0.5">
                    ${profitPerKg} / كجم
                  </div>
                </div>
              </div>

              <div className="text-xs text-white/80 space-y-1 pt-2 border-t border-white/15">
                <div className="flex items-center justify-between">
                  <span>عمولة النسبة ({commissionPercent}%):</span>
                  <span className="font-mono tabular-nums font-semibold">
                    ${percentageCommission}
                  </span>
                </div>
                {weightSurcharge > 0 && (
                  <div className="flex items-center justify-between">
                    <span>رسوم الوزن ({requestedWeightKg} كجم × ${perKgFeeUsd}):</span>
                    <span className="font-mono tabular-nums font-semibold">
                      ${weightSurcharge}
                    </span>
                  </div>
                )}
              </div>
            </div>

            {selectedTrip && !isOverCapacity ? (
              <button
                type="button"
                onClick={() => onBookSelectedTrip(selectedTrip)}
                className="w-full py-2.5 px-4 text-xs sm:text-sm font-semibold text-[#102A30] bg-[#E5C891] hover:bg-[#C7A163] rounded-lg transition-colors inline-flex items-center justify-center gap-2"
              >
                <span>إرسال طلب لـ {selectedTrip.travelerName}</span>
                <ArrowLeft className="w-4 h-4" />
              </button>
            ) : (
              <div className="text-[11px] text-white/80 bg-[#0D3B43] px-3.5 py-2.5 rounded-lg">
                {isOverCapacity
                  ? 'الوزن المطلوب يتجاوز سعة هذه الرحلة؛ يمكنك تقليل الوزن أو اختيار رحلة بسعة أكبر أدناه.'
                  : 'اختر أي مسافر من الرحلات أدناه لتقديم طلب شراء بهذه التكلفة التقديرية.'}
              </div>
            )}
          </div>
        </div>
      )}
    </section>
  );
}
