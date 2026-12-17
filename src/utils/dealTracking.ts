import {
  CountryOption,
  Deal,
  DealStage,
  DealTrackingInfo,
  TrackingStatus,
} from '../types/marketplace';

export const TRACKING_STATUS_META: Record<
  TrackingStatus,
  { label: string; progressPercent: number }
> = {
  awaiting_dispatch: {
    label: 'بانتظار إقلاع الرحلة / التسليم للشحن',
    progressPercent: 18,
  },
  checked_in_baggage: {
    label: 'تم تسجيل الحقيبة في المطار',
    progressPercent: 42,
  },
  in_flight: {
    label: 'في الأجواء على متن الرحلة',
    progressPercent: 68,
  },
  customs_clearance: {
    label: 'وصلت المطار — قيد الفسح الجمركي',
    progressPercent: 82,
  },
  out_for_courier_delivery: {
    label: 'مع المندوب المحلي للتوصيل',
    progressPercent: 92,
  },
  handed_over: {
    label: 'تم التسليم النهائي للتاجر',
    progressPercent: 100,
  },
};

const COUNTRY_DEFAULT_ROUTE: Record<
  CountryOption,
  { carrier: string; code: string; originHub: string }
> = {
  'الصين': {
    carrier: 'الخطوط السعودية',
    code: 'SV 885',
    originHub: 'مطار قوانغتشو بايون (CAN)',
  },
  'تركيا': {
    carrier: 'الخطوط التركية',
    code: 'TK 140',
    originHub: 'مطار إسطنبول الدولي (IST)',
  },
  'الإمارات': {
    carrier: 'طيران الإمارات',
    code: 'EK 817',
    originHub: 'مطار دبي الدولي (DXB)',
  },
  'إيطاليا': {
    carrier: 'الخطوط السعودية',
    code: 'SV 210',
    originHub: 'مطار ميلانو مالبينسا (MXP)',
  },
  'ألمانيا': {
    carrier: 'لوفتهانزا',
    code: 'LH 622',
    originHub: 'مطار ميونخ الدولي (MUC)',
  },
};

export function getStatusForDealStage(stage: DealStage): TrackingStatus {
  switch (stage) {
    case 'pending_acceptance':
    case 'escrow_funded':
      return 'awaiting_dispatch';
    case 'purchased_inspected':
      return 'checked_in_baggage';
    case 'in_transit':
      return 'in_flight';
    case 'delivered':
      return 'handed_over';
    default:
      return 'awaiting_dispatch';
  }
}

export function buildDefaultDealTracking(deal: Deal): DealTrackingInfo {
  if (deal.tracking) return deal.tracking;

  const route = COUNTRY_DEFAULT_ROUTE[deal.country] || COUNTRY_DEFAULT_ROUTE['الصين'];
  const status = getStatusForDealStage(deal.stage);
  const statusMeta = TRACKING_STATUS_META[status];

  const isStarted =
    deal.stage === 'purchased_inspected' ||
    deal.stage === 'in_transit' ||
    deal.stage === 'delivered';
  const isTransitOrDone = deal.stage === 'in_transit' || deal.stage === 'delivered';
  const isDelivered = deal.stage === 'delivered';

  const lastLocation = isDelivered
    ? 'مستودع التاجر — تم التسليم'
    : isTransitOrDone
      ? `في الأجواء (${route.code}) متجه إلى مطار الملك خالد (RUH)`
      : isStarted
        ? `${deal.targetCity} — تم التغليف وتجهيز الحقيبة للسفر`
        : `${deal.targetCity} — بانتظار الشراء والتجهيز`;

  return {
    transportMode: 'combined',
    carrierName: route.carrier,
    trackingCode: route.code,
    courierName: 'سمسا / أرامكس محلي',
    courierTrackingCode: `MSR-${deal.id.replace(/\D/g, '').slice(-5) || '40912'}`,
    originHub: `${deal.targetCity} · ${route.originHub}`,
    destinationHub: 'الرياض · مطار الملك خالد (RUH)',
    currentStatus: status,
    progressPercent: statusMeta.progressPercent,
    estimatedArrivalLabel: isDelivered
      ? `وصلت بتاريخ ${deal.expectedReturnDate}`
      : `الوصول المتوقع: ${deal.expectedReturnDate}`,
    lastLocation,
    lastUpdatedAt: 'الآن',
    checkpoints: [
      {
        id: 'cp-1',
        label: 'الشراء والفحص الميداني وتغليف الطرد',
        location: deal.targetCity,
        timestamp: isStarted ? 'تم التوثيق' : 'قيد الانتظار',
        completed: isStarted,
      },
      {
        id: 'cp-2',
        label: 'تسجيل الحقيبة وشحنها على رحلة المسافر',
        location: route.originHub,
        timestamp: isTransitOrDone ? `${route.code}` : 'مجدول',
        completed: isTransitOrDone,
      },
      {
        id: 'cp-3',
        label: 'العبور الجمركي والوصول إلى مدينة الوجهة',
        location: 'مطار الملك خالد (RUH)',
        timestamp: isDelivered ? 'مكتمل' : deal.expectedReturnDate,
        completed: isDelivered,
      },
      {
        id: 'cp-4',
        label: 'التسليم يداً بيد أو عبر المندوب المحلي',
        location: 'عنوان التاجر',
        timestamp: isDelivered ? 'تم التسليم' : 'عند الوصول',
        completed: isDelivered,
      },
    ],
  };
}
