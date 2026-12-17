import { useMemo, useState } from 'react';
import {
  ArrowLeft,
  Calendar,
  Globe2,
  LayoutGrid,
  Plane,
  Plus,
  TableProperties,
} from 'lucide-react';
import { Deal, DealReview, TravelerTrip } from '../types/marketplace';
import { COUNTRIES } from '../data/seedData';
import { computeTrustMetrics } from '../utils/trustScore';
import { computeTripLuggageSummary } from '../utils/luggageCapacity';
import { TrustBadge } from './TrustBadge';
import { TripLuggageCapacity } from './TripLuggageCapacity';
import { TripCalculator } from './TripCalculator';
import { TradeCorridorsMap } from './TradeCorridorsMap';

interface AvailableTripsWorkspaceProps {
  trips: TravelerTrip[];
  allTrips: TravelerTrip[];
  deals: Deal[];
  reviews: DealReview[];
  selectedCountry: string;
  searchQuery: string;
  onSelectCountry: (country: string) => void;
  onResetGlobalFilters: () => void;
  onBookTrip: (trip: TravelerTrip) => void;
  onPublishTrip: () => void;
}

type StatusFilter = 'all' | TravelerTrip['status'];
type TripSortOption =
  | 'return_soonest'
  | 'weight_desc'
  | 'commission_asc'
  | 'rating_desc';
type ViewMode = 'cards' | 'table' | 'map';

const STATUS_LABELS: Record<TravelerTrip['status'], string> = {
  in_origin: 'متواجد بالمنشأ الآن',
  upcoming: 'مجدولة للمغادرة',
  returning: 'في رحلة العودة',
};

export function AvailableTripsWorkspace({
  trips,
  allTrips,
  deals,
  reviews,
  selectedCountry,
  searchQuery,
  onSelectCountry,
  onResetGlobalFilters,
  onBookTrip,
  onPublishTrip,
}: AvailableTripsWorkspaceProps) {
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [minWeightKg, setMinWeightKg] = useState<number>(0);
  const [sortBy, setSortBy] = useState<TripSortOption>('return_soonest');
  const [viewMode, setViewMode] = useState<ViewMode>('cards');

  const enrichedTrips = useMemo(() => {
    return trips.map((trip) => {
      const luggage = computeTripLuggageSummary(trip, deals);
      const trust = computeTrustMetrics({
        targetName: trip.travelerName,
        targetRole: 'traveler',
        baseRating: trip.rating,
        baseCompletedCount: trip.completedTrips,
        verifiedId: trip.verifiedPassport,
        verifiedTicket: trip.verifiedTicket,
        reviews,
      });
      return { trip, luggage, trust };
    });
  }, [trips, deals, reviews]);

  // Only show trips that still have available luggage space (> 0 kg)
  const availableOnly = useMemo(
    () => enrichedTrips.filter((item) => item.luggage.remainingWeightKg > 0),
    [enrichedTrips],
  );

  const summaryStats = useMemo(() => {
    const allAvailable = allTrips
      .map((t) => ({ trip: t, luggage: computeTripLuggageSummary(t, deals) }))
      .filter((x) => x.luggage.remainingWeightKg > 0);

    const totalRemainingKg = allAvailable.reduce(
      (sum, x) => sum + x.luggage.remainingWeightKg,
      0,
    );
    const inOriginCount = allAvailable.filter(
      (x) => x.trip.status === 'in_origin',
    ).length;
    const minRate =
      allAvailable.length > 0
        ? Math.min(...allAvailable.map((x) => x.trip.commissionRatePercent))
        : 0;

    return {
      totalTrips: allAvailable.length,
      totalRemainingKg: Math.round(totalRemainingKg * 10) / 10,
      inOriginCount,
      minRate,
    };
  }, [allTrips, deals]);

  const filteredAndSorted = useMemo(() => {
    const filtered = availableOnly.filter(({ trip, luggage }) => {
      if (statusFilter !== 'all' && trip.status !== statusFilter) return false;
      if (minWeightKg > 0 && luggage.remainingWeightKg < minWeightKg) return false;
      return true;
    });

    return [...filtered].sort((a, b) => {
      if (sortBy === 'weight_desc') {
        return b.luggage.remainingWeightKg - a.luggage.remainingWeightKg;
      }
      if (sortBy === 'commission_asc') {
        return a.trip.commissionRatePercent - b.trip.commissionRatePercent;
      }
      if (sortBy === 'rating_desc') {
        return b.trust.averageRating - a.trust.averageRating;
      }
      return a.trip.returnDate.localeCompare(b.trip.returnDate);
    });
  }, [availableOnly, statusFilter, minWeightKg, sortBy]);

  const handleResetAll = () => {
    setStatusFilter('all');
    setMinWeightKg(0);
    setSortBy('return_soonest');
    onResetGlobalFilters();
  };

  return (
    <div className="space-y-6">
      {/* Executive Availability Header & 4-Column Tabular KPI Strip */}
      <div className="bg-white/95 backdrop-blur-sm border border-white/25 rounded-2xl overflow-hidden">
        <div className="p-5 sm:p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-[#F0EAE0]">
          <div className="space-y-1">
            <div className="text-xs font-semibold text-[#8F6B30]">
              دليل الرحلات المفتوحة للحجز المباشر
            </div>
            <h2 className="font-display text-xl sm:text-2xl font-bold text-[#102A30]">
              رحلات المسافرين المتاحة الآن
            </h2>
            <p className="text-xs sm:text-sm text-[#4A6066] max-w-2xl leading-relaxed">
              تصفح المسافرين الموثقين الذين لديهم سعة متاحة في حقائبهم حالياً، قارن تواريخ العودة ونسب العمولة والأبعاد الموصى بها، واحجز مساحتك مباشرة.
            </p>
          </div>

          <button
            type="button"
            onClick={onPublishTrip}
            className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-[#114B55] hover:bg-[#0D3B43] rounded-lg transition-colors whitespace-nowrap shrink-0 self-start lg:self-auto"
          >
            <Plus className="w-4 h-4" />
            <span>أعلن عن رحلة سفرك</span>
          </button>
        </div>

        {/* Clean Hairline-Divided 4-Column KPI Strip */}
        <div className="grid grid-cols-2 lg:grid-cols-4 divide-y lg:divide-y-0 lg:divide-x lg:divide-x-reverse divide-[#E6DFD1] bg-[#FAF8F3]">
          <div className="p-4 sm:px-6">
            <div className="text-[11px] font-medium text-[#4A6066]">
              الرحلات المتاحة للحجز
            </div>
            <div className="text-xl font-bold text-[#102A30] font-mono tabular-nums mt-1">
              {summaryStats.totalTrips} رحلة
            </div>
          </div>
          <div className="p-4 sm:px-6">
            <div className="text-[11px] font-medium text-[#4A6066]">
              إجمالي الوزن المتاح
            </div>
            <div className="text-xl font-bold text-[#114B55] font-mono tabular-nums mt-1">
              {summaryStats.totalRemainingKg} كجم
            </div>
          </div>
          <div className="p-4 sm:px-6">
            <div className="text-[11px] font-medium text-[#4A6066]">
              متواجدون بالمنشأ حالياً
            </div>
            <div className="text-xl font-bold text-[#8F6B30] font-mono tabular-nums mt-1">
              {summaryStats.inOriginCount} مسافر
            </div>
          </div>
          <div className="p-4 sm:px-6">
            <div className="text-[11px] font-medium text-[#4A6066]">
              أقل نسبة عمولة متاحة
            </div>
            <div className="text-xl font-bold text-[#102A30] font-mono tabular-nums mt-1">
              {summaryStats.minRate}%
            </div>
          </div>
        </div>
      </div>

      {/* Dedicated Trip Availability Filter & View Controls */}
      <div className="bg-white/95 backdrop-blur-sm border border-white/25 rounded-2xl p-4 space-y-3.5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          {/* Status Filter Segmented Tabs */}
          <div className="flex flex-wrap items-center gap-1 p-1 bg-[#F5EFE3] rounded-lg self-start">
            {(
              [
                { key: 'all', label: `كل المتاحة (${availableOnly.length})` },
                { key: 'in_origin', label: 'متواجد بالمنشأ الآن' },
                { key: 'upcoming', label: 'مجدولة للمغادرة' },
                { key: 'returning', label: 'عائدة قريباً' },
              ] as Array<{ key: StatusFilter; label: string }>
            ).map((opt) => (
              <button
                key={opt.key}
                type="button"
                onClick={() => setStatusFilter(opt.key)}
                className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
                  statusFilter === opt.key
                    ? 'bg-white text-[#114B55] shadow-xs'
                    : 'text-[#4A6066] hover:text-[#114B55]'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          {/* Country Quick Filter Pills + View Switcher */}
          <div className="flex flex-wrap items-center gap-2.5">
            <select
              aria-label="الحد الأدنى للوزن المتاح"
              value={minWeightKg}
              onChange={(e) => setMinWeightKg(Number(e.target.value))}
              className="px-3 py-1.5 text-xs font-medium border border-[#D8CFC0] rounded-lg bg-white text-[#102A30] focus:outline-none focus:ring-2 focus:ring-[#114B55]"
            >
              <option value={0}>الوزن: أي سعة متاحة</option>
              <option value={5}>5 كجم متبقية فأكثر</option>
              <option value={10}>10 كجم متبقية فأكثر</option>
              <option value={15}>15 كجم متبقية فأكثر</option>
            </select>

            <select
              aria-label="ترتيب الرحلات المتاحة"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as TripSortOption)}
              className="px-3 py-1.5 text-xs font-medium border border-[#D8CFC0] rounded-lg bg-white text-[#102A30] focus:outline-none focus:ring-2 focus:ring-[#114B55]"
            >
              <option value="return_soonest">الترتيب: أقرب موعد عودة</option>
              <option value="weight_desc">الترتيب: أكبر وزن متبقي</option>
              <option value="commission_asc">الترتيب: أقل نسبة عمولة</option>
              <option value="rating_desc">الترتيب: أعلى تقييم ثقة</option>
            </select>

            <div className="flex items-center gap-1 p-1 bg-[#F5EFE3] rounded-lg">
              <button
                type="button"
                onClick={() => setViewMode('cards')}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
                  viewMode === 'cards'
                    ? 'bg-white text-[#114B55] shadow-xs'
                    : 'text-[#4A6066] hover:text-[#114B55]'
                }`}
              >
                <LayoutGrid className="w-3.5 h-3.5" />
                <span>بطاقات</span>
              </button>
              <button
                type="button"
                onClick={() => setViewMode('table')}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
                  viewMode === 'table'
                    ? 'bg-white text-[#114B55] shadow-xs'
                    : 'text-[#4A6066] hover:text-[#114B55]'
                }`}
              >
                <TableProperties className="w-3.5 h-3.5" />
                <span>جدول مقارنة</span>
              </button>
              <button
                type="button"
                onClick={() => setViewMode('map')}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
                  viewMode === 'map'
                    ? 'bg-white text-[#114B55] shadow-xs'
                    : 'text-[#4A6066] hover:text-[#114B55]'
                }`}
              >
                <Globe2 className="w-3.5 h-3.5" />
                <span>خريطة المسارات</span>
              </button>
            </div>
          </div>
        </div>

        {/* Corridor Country Quick Tabs */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-[#F0EAE0]">
          <div className="flex flex-wrap items-center gap-1.5">
            {COUNTRIES.map((country) => (
              <button
                key={country}
                type="button"
                onClick={() => onSelectCountry(country)}
                className={`px-3 py-1 text-xs font-semibold rounded-md border transition-colors whitespace-nowrap ${
                  selectedCountry === country
                    ? 'bg-[#114B55] text-white border-[#114B55]'
                    : 'bg-[#FAF8F3] text-[#4A6066] border-[#E6DFD1] hover:border-[#C7A163] hover:text-[#102A30]'
                }`}
              >
                {country === 'الكل' ? 'كل الوجهات' : country}
              </button>
            ))}
          </div>

          <div className="text-xs text-[#4A6066] font-mono tabular-nums">
            عرض {filteredAndSorted.length} من {summaryStats.totalTrips} رحلة متاحة
          </div>
        </div>
      </div>

      {/* Collapsible Traveler Commission & Capacity Calculator */}
      <TripCalculator
        trips={allTrips}
        defaultExpanded={false}
        onBookSelectedTrip={onBookTrip}
      />

      {/* Empty State or Cards / Comparison Table */}
      {filteredAndSorted.length === 0 ? (
        <div className="bg-white/95 backdrop-blur-sm border border-white/25 rounded-2xl p-12 text-center space-y-3">
          <h3 className="text-base font-bold text-[#102A30]">
            لا توجد رحلات متاحة مطابقة للبحث أو التصفية الحالية
          </h3>
          <p className="text-xs sm:text-sm text-[#4A6066]">
            {searchQuery || selectedCountry !== 'الكل' || minWeightKg > 0 || statusFilter !== 'all'
              ? 'جرّب تخفيف شرط الوزن المتاح أو اختيار جميع الوجهات لعرض كافة الرحلات المفتوحة.'
              : 'أعلن عن رحلتك الأولى ليتمكن التجار من حجز مساحة فيها.'}
          </p>
          <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
            <button
              type="button"
              onClick={handleResetAll}
              className="px-4 py-2 text-xs sm:text-sm font-semibold text-[#114B55] bg-[#F5EFE3] hover:bg-[#EDE3D0] rounded-lg transition-colors"
            >
              عرض جميع الرحلات المتاحة
            </button>
            <button
              type="button"
              onClick={onPublishTrip}
              className="px-4 py-2 text-xs sm:text-sm font-semibold text-white bg-[#114B55] hover:bg-[#0D3B43] rounded-lg transition-colors"
            >
              إضافة رحلة جديدة
            </button>
          </div>
        </div>
      ) : viewMode === 'map' ? (
        <TradeCorridorsMap
          requests={[]}
          trips={filteredAndSorted.map((item) => item.trip)}
          initialLayer="trips"
          selectedCountry={selectedCountry}
          onSelectTrip={onBookTrip}
          onFilterByCountry={(country) => onSelectCountry(country)}
        />
      ) : viewMode === 'cards' ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredAndSorted.map(({ trip, luggage, trust }) => (
            <article
              key={trip.id}
              className="bg-white/95 backdrop-blur-sm border border-white/25 rounded-2xl p-5 flex flex-col justify-between space-y-5 transition-colors duration-150 hover:bg-white hover:border-[#C7A163]"
            >
              <div className="space-y-3">
                {/* Zero-pill route + live status header */}
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#4A6066]">
                  <span className="inline-flex items-center gap-1.5 font-semibold text-[#114B55]">
                    <Plane className="w-3.5 h-3.5 text-[#8F6B30] shrink-0" />
                    <span>{trip.originCity}</span>
                    <ArrowLeft className="w-3 h-3 shrink-0" />
                    <span>
                      {trip.destinationCountry} ({trip.destinationCity})
                    </span>
                  </span>
                  <span
                    className={`font-semibold ${
                      trip.status === 'in_origin'
                        ? 'text-emerald-700'
                        : 'text-[#8F6B30]'
                    }`}
                  >
                    {STATUS_LABELS[trip.status]}
                  </span>
                </div>

                <div className="space-y-1.5">
                  <h3 className="text-lg font-bold text-[#102A30]">
                    {trip.travelerName}
                  </h3>
                  <TrustBadge metrics={trust} />
                  <div className="text-xs text-[#4A6066]">
                    {trust.completedCount} رحلة مكتملة · موثق الهوية والتذكرة ·{' '}
                    {trip.languages.join('، ')}
                  </div>
                </div>

                <p className="text-sm text-[#4A6066] leading-relaxed line-clamp-3">
                  {trip.bio}
                </p>

                <div className="text-xs text-[#4A6066]">
                  الأسواق المستهدفة:{' '}
                  <span className="font-medium text-[#102A30]">
                    {trip.marketsVisiting.join(' · ')}
                  </span>
                </div>

                <TripLuggageCapacity summary={luggage} />
              </div>

              <div className="pt-4 border-t border-[#F0EAE0] space-y-4">
                <div className="grid grid-cols-3 gap-2">
                  <div>
                    <div className="text-[11px] text-[#4A6066]">تاريخ العودة</div>
                    <div className="text-xs font-semibold text-[#102A30] font-mono tabular-nums mt-0.5 flex items-center gap-1">
                      <Calendar className="w-3 h-3 text-[#8F6B30] shrink-0" />
                      <span>{trip.returnDate}</span>
                    </div>
                  </div>
                  <div>
                    <div className="text-[11px] text-[#4A6066]">الوزن المتاح</div>
                    <div className="text-sm font-bold text-[#114B55] font-mono tabular-nums">
                      {luggage.remainingWeightKg} كجم
                    </div>
                  </div>
                  <div>
                    <div className="text-[11px] text-[#4A6066]">العمولة</div>
                    <div className="text-sm font-bold text-[#8F6B30] font-mono tabular-nums">
                      {trip.commissionRatePercent}% (حد ${trip.minCommissionUsd})
                    </div>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => onBookTrip(trip)}
                  className="w-full py-2.5 px-4 text-sm font-semibold text-white bg-[#114B55] hover:bg-[#0D3B43] rounded-lg transition-colors whitespace-nowrap"
                >
                  حجز مساحة في هذه الرحلة
                </button>
              </div>
            </article>
          ))}
        </div>
      ) : (
        /* High-Density B2B Comparison Table View */
        <div className="bg-white/95 backdrop-blur-sm border border-white/25 rounded-2xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-right border-collapse">
              <thead>
                <tr className="border-b border-[#E6DFD1] bg-[#FAF8F3] text-xs font-semibold text-[#4A6066]">
                  <th className="py-3.5 px-4 whitespace-nowrap">المسافر والثقة</th>
                  <th className="py-3.5 px-4 whitespace-nowrap">المسار والأسواق</th>
                  <th className="py-3.5 px-4 whitespace-nowrap">الحالة والعودة</th>
                  <th className="py-3.5 px-4 whitespace-nowrap">السعة والأبعاد</th>
                  <th className="py-3.5 px-4 whitespace-nowrap">العمولة</th>
                  <th className="py-3.5 px-4 whitespace-nowrap">الإجراء</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F0EAE0] text-xs sm:text-sm">
                {filteredAndSorted.map(({ trip, luggage, trust }) => (
                  <tr
                    key={trip.id}
                    className="hover:bg-[#FAF8F3]/80 transition-colors"
                  >
                    <td className="py-3.5 px-4 align-top">
                      <div className="font-bold text-[#102A30]">
                        {trip.travelerName}
                      </div>
                      <div className="mt-1">
                        <TrustBadge metrics={trust} showPoints={false} />
                      </div>
                    </td>
                    <td className="py-3.5 px-4 align-top">
                      <div className="font-semibold text-[#114B55] whitespace-nowrap">
                        {trip.originCity} ➔ {trip.destinationCountry} ({trip.destinationCity})
                      </div>
                      <div className="text-xs text-[#4A6066] mt-0.5 max-w-xs truncate">
                        {trip.marketsVisiting.join(' · ')}
                      </div>
                    </td>
                    <td className="py-3.5 px-4 align-top whitespace-nowrap">
                      <div
                        className={`text-xs font-semibold ${
                          trip.status === 'in_origin'
                            ? 'text-emerald-700'
                            : 'text-[#8F6B30]'
                        }`}
                      >
                        {STATUS_LABELS[trip.status]}
                      </div>
                      <div className="text-xs text-[#4A6066] font-mono tabular-nums mt-0.5">
                        عودة: {trip.returnDate}
                      </div>
                    </td>
                    <td className="py-3.5 px-4 align-top whitespace-nowrap">
                      <div className="font-bold text-[#102A30] font-mono tabular-nums">
                        {luggage.remainingWeightKg} كجم متاح / {luggage.totalCapacityKg} كجم
                      </div>
                      <div className="text-[11px] text-[#4A6066] font-mono tabular-nums mt-0.5">
                        {luggage.recommendedDimensionsCm}
                      </div>
                    </td>
                    <td className="py-3.5 px-4 align-top whitespace-nowrap">
                      <div className="font-bold text-[#8F6B30] font-mono tabular-nums">
                        {trip.commissionRatePercent}%
                      </div>
                      <div className="text-[11px] text-[#4A6066] font-mono tabular-nums mt-0.5">
                        حد أدنى ${trip.minCommissionUsd}
                      </div>
                    </td>
                    <td className="py-3.5 px-4 align-top whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => onBookTrip(trip)}
                        className="px-3.5 py-2 text-xs font-semibold text-white bg-[#114B55] hover:bg-[#0D3B43] rounded-lg transition-colors whitespace-nowrap"
                      >
                        حجز مساحة
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
