import { Deal, TravelerTrip } from '../types/marketplace';

export interface TripLuggageSummary {
  totalCapacityKg: number;
  utilizedWeightKg: number;
  remainingWeightKg: number;
  utilizationPercent: number;
  recommendedDimensionsCm: string;
  packagingGuidance: string;
  statusLabel: string;
  barColorClass: string;
  badgeTextClass: string;
}

export function getRecommendedDimensionsForWeight(weightKg: number): {
  dimensionsCm: string;
  packagingGuidance: string;
} {
  if (weightKg >= 20) {
    return {
      dimensionsCm: '55 × 40 × 25 سم',
      packagingGuidance: 'يناسب كرتون عينات متوسط أو طرود متعددة داخل حقيبة الشحن',
    };
  }
  if (weightKg >= 12) {
    return {
      dimensionsCm: '45 × 34 × 20 سم',
      packagingGuidance: 'مناسب للأجهزة المدمجة، الملابس، وعلب التغليف المرتبة',
    };
  }
  if (weightKg >= 6) {
    return {
      dimensionsCm: '36 × 26 × 15 سم',
      packagingGuidance: 'يفضّل الطرود المسطحة أو القطع الخفيفة سهلة الترتيب',
    };
  }
  return {
    dimensionsCm: '28 × 20 × 10 سم',
    packagingGuidance: 'مخصص للقطع الصغيرة، الحساسات، أو العينات الدقيقة فقط',
  };
}

export function computeTripLuggageSummary(
  trip: TravelerTrip,
  deals: Deal[],
): TripLuggageSummary {
  const totalCapacityKg = Math.max(1, trip.availableWeightKg);

  const activeDealsWeightKg = deals
    .filter((d) => d.tripId === trip.id && d.stage !== 'delivered')
    .reduce((sum, d) => sum + (Number(d.estimatedWeightKg) || 0), 0);

  const rawUtilized = (trip.reservedWeightKg ?? 0) + activeDealsWeightKg;
  const utilizedWeightKg = Math.min(
    totalCapacityKg,
    Math.round(rawUtilized * 10) / 10,
  );
  const remainingWeightKg = Math.max(
    0,
    Math.round((totalCapacityKg - utilizedWeightKg) * 10) / 10,
  );
  const utilizationPercent = Math.min(
    100,
    Math.round((utilizedWeightKg / totalCapacityKg) * 100),
  );

  const derivedDims = getRecommendedDimensionsForWeight(remainingWeightKg);
  const recommendedDimensionsCm =
    trip.recommendedDimensionsCm?.trim() || derivedDims.dimensionsCm;

  let statusLabel = 'سعة متاحة مريحة';
  let barColorClass = 'bg-[#114B55]';
  let badgeTextClass = 'text-[#114B55]';

  if (utilizationPercent >= 85) {
    statusLabel = 'شارف على الامتلاء';
    barColorClass = 'bg-[#B45309]';
    badgeTextClass = 'text-[#B45309]';
  } else if (utilizationPercent >= 60) {
    statusLabel = 'إشغال متوسط';
    barColorClass = 'bg-[#C7A163]';
    badgeTextClass = 'text-[#8F6B30]';
  }

  return {
    totalCapacityKg,
    utilizedWeightKg,
    remainingWeightKg,
    utilizationPercent,
    recommendedDimensionsCm,
    packagingGuidance: derivedDims.packagingGuidance,
    statusLabel,
    barColorClass,
    badgeTextClass,
  };
}
