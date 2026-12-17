import { useEffect, useState } from 'react';
import {
  CheckCircle2,
  Clock,
  Edit3,
  Globe2,
  MapPin,
  Plane,
  Radio,
  RefreshCw,
  Truck,
} from 'lucide-react';
import { DealRouteMap } from './DealRouteMap';
import {
  Deal,
  DealTrackingInfo,
  TrackingStatus,
  TransportMode,
} from '../types/marketplace';
import {
  buildDefaultDealTracking,
  TRACKING_STATUS_META,
} from '../utils/dealTracking';

interface DealTrackingWidgetProps {
  deal: Deal;
  onUpdateTracking: (dealId: string, tracking: DealTrackingInfo, notifyUser?: boolean) => void;
}

const TRANSPORT_MODE_LABELS: Record<TransportMode, string> = {
  air_luggage: 'رحلة جوية (ضمن أمتعة المسافر)',
  domestic_courier: 'مندوب / شحن بري محلي',
  combined: 'مسار مدمج: جوي + توصيل محلي',
};

const TRACKING_STATUS_OPTIONS: Array<{ value: TrackingStatus; label: string }> = [
  { value: 'awaiting_dispatch', label: TRACKING_STATUS_META.awaiting_dispatch.label },
  { value: 'checked_in_baggage', label: TRACKING_STATUS_META.checked_in_baggage.label },
  { value: 'in_flight', label: TRACKING_STATUS_META.in_flight.label },
  { value: 'customs_clearance', label: TRACKING_STATUS_META.customs_clearance.label },
  {
    value: 'out_for_courier_delivery',
    label: TRACKING_STATUS_META.out_for_courier_delivery.label,
  },
  { value: 'handed_over', label: TRACKING_STATUS_META.handed_over.label },
];

function nowTimeLabel(): string {
  return new Date().toLocaleTimeString('ar-SA', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });
}

export function DealTrackingWidget({
  deal,
  onUpdateTracking,
}: DealTrackingWidgetProps) {
  const tracking = buildDefaultDealTracking(deal);

  const [isEditing, setIsEditing] = useState(false);
  const [autoLiveSync, setAutoLiveSync] = useState(false);
  const [isSyncing, setIsSyncing] = useState(false);
  const [showRouteMap, setShowRouteMap] = useState(false);

  // Edit form state initialized from active tracking when editor opens
  const [transportMode, setTransportMode] = useState<TransportMode>(tracking.transportMode);
  const [carrierName, setCarrierName] = useState(tracking.carrierName);
  const [trackingCode, setTrackingCode] = useState(tracking.trackingCode);
  const [courierName, setCourierName] = useState(tracking.courierName || '');
  const [courierTrackingCode, setCourierTrackingCode] = useState(
    tracking.courierTrackingCode || '',
  );
  const [currentStatus, setCurrentStatus] = useState<TrackingStatus>(
    tracking.currentStatus,
  );
  const [lastLocation, setLastLocation] = useState(tracking.lastLocation);
  const [estimatedArrivalLabel, setEstimatedArrivalLabel] = useState(
    tracking.estimatedArrivalLabel,
  );

  const openEditor = () => {
    setTransportMode(tracking.transportMode);
    setCarrierName(tracking.carrierName);
    setTrackingCode(tracking.trackingCode);
    setCourierName(tracking.courierName || '');
    setCourierTrackingCode(tracking.courierTrackingCode || '');
    setCurrentStatus(tracking.currentStatus);
    setLastLocation(tracking.lastLocation);
    setEstimatedArrivalLabel(tracking.estimatedArrivalLabel);
    setIsEditing((prev) => !prev);
  };

  const handleLiveRefresh = (silent = false) => {
    if (!silent) setIsSyncing(true);

    const statusBase = TRACKING_STATUS_META[tracking.currentStatus].progressPercent;
    const nextProgress =
      tracking.currentStatus === 'in_flight'
        ? Math.min(78, Math.max(statusBase, tracking.progressPercent) + 2)
        : tracking.progressPercent;

    onUpdateTracking(
      deal.id,
      {
        ...tracking,
        progressPercent: nextProgress,
        lastUpdatedAt: nowTimeLabel(),
      },
      false,
    );

    if (!silent) {
      window.setTimeout(() => setIsSyncing(false), 450);
    }
  };

  useEffect(() => {
    if (!autoLiveSync || tracking.currentStatus === 'handed_over') return;
    const timer = window.setInterval(() => {
      handleLiveRefresh(true);
    }, 12000);
    return () => window.clearInterval(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [autoLiveSync, deal.id, tracking.currentStatus, tracking.progressPercent]);

  const handleSaveTracking = (e: React.FormEvent) => {
    e.preventDefault();
    const statusMeta = TRACKING_STATUS_META[currentStatus];
    const timeStr = nowTimeLabel();

    const updatedCheckpoints = tracking.checkpoints.map((cp, idx) => {
      if (currentStatus === 'handed_over') return { ...cp, completed: true };
      if (currentStatus === 'out_for_courier_delivery') {
        return { ...cp, completed: idx <= 2 };
      }
      if (currentStatus === 'customs_clearance') {
        return { ...cp, completed: idx <= 2 };
      }
      if (currentStatus === 'in_flight') {
        return { ...cp, completed: idx <= 1 };
      }
      if (currentStatus === 'checked_in_baggage') {
        return { ...cp, completed: idx === 0 };
      }
      return cp;
    });

    const newCheckpoint = {
      id: `cp-${Date.now()}`,
      label: statusMeta.label,
      location: lastLocation.trim() || tracking.originHub,
      timestamp: timeStr,
      completed: true,
    };

    const nextCheckpoints = [
      ...updatedCheckpoints.slice(0, 4),
      newCheckpoint,
    ];

    onUpdateTracking(
      deal.id,
      {
        ...tracking,
        transportMode,
        carrierName: carrierName.trim() || tracking.carrierName,
        trackingCode: trackingCode.trim() || tracking.trackingCode,
        courierName: courierName.trim() || undefined,
        courierTrackingCode: courierTrackingCode.trim() || undefined,
        currentStatus,
        progressPercent: statusMeta.progressPercent,
        lastLocation: lastLocation.trim() || tracking.lastLocation,
        estimatedArrivalLabel:
          estimatedArrivalLabel.trim() || tracking.estimatedArrivalLabel,
        lastUpdatedAt: timeStr,
        checkpoints: nextCheckpoints,
      },
      true,
    );

    setIsEditing(false);
  };

  const isActiveTransit =
    tracking.currentStatus !== 'handed_over' &&
    tracking.currentStatus !== 'awaiting_dispatch';
  const showTruckIcon =
    tracking.transportMode === 'domestic_courier' ||
    tracking.currentStatus === 'out_for_courier_delivery';

  return (
    <div className="mt-4 p-4 sm:p-5 rounded-xl border border-[#E6DFD1] bg-white space-y-4">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-[#F0EAE0]">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-lg bg-[#114B55] text-white flex items-center justify-center shrink-0">
            {showTruckIcon ? (
              <Truck className="w-4 h-4 text-[#E5C891]" />
            ) : (
              <Plane className="w-4 h-4 text-[#E5C891]" />
            )}
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h4 className="text-sm font-bold text-[#102A30]">
                تتبع الرحلة الجوية والمندوب المباشر
              </h4>
              {isActiveTransit && (
                <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-md">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-600 animate-pulse" />
                  <span>بث حي</span>
                </span>
              )}
            </div>
            <div className="text-xs text-[#4A6066] mt-0.5">
              {TRANSPORT_MODE_LABELS[tracking.transportMode]} · آخر تحديث:{' '}
              <span className="font-mono tabular-nums">{tracking.lastUpdatedAt}</span>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {tracking.currentStatus !== 'handed_over' && (
            <button
              type="button"
              onClick={() => setAutoLiveSync((prev) => !prev)}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-semibold rounded-lg border transition-colors ${
                autoLiveSync
                  ? 'bg-[#114B55] text-white border-[#114B55]'
                  : 'bg-[#FAF8F3] text-[#4A6066] border-[#E6DFD1] hover:border-[#C7A163]'
              }`}
            >
              <Radio className="w-3.5 h-3.5" />
              <span>{autoLiveSync ? 'تتبع تلقائي مفعّل' : 'تفعيل التتبع التلقائي'}</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => handleLiveRefresh(false)}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-semibold text-[#114B55] bg-[#FAF8F3] hover:bg-[#F5EFE3] border border-[#E6DFD1] rounded-lg transition-colors"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isSyncing ? 'animate-spin' : ''}`} />
            <span>تحديث الآن</span>
          </button>

          <button
            type="button"
            onClick={openEditor}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-semibold text-[#8F6B30] bg-[#FAF5EB] hover:bg-[#F5EFE3] border border-[#E5C891] rounded-lg transition-colors"
          >
            <Edit3 className="w-3.5 h-3.5" />
            <span>{isEditing ? 'إغلاق التعديل' : 'تحديث رقم الرحلة / البوليصة'}</span>
          </button>
        </div>
      </div>

      {/* Live Carrier & Tracking Numbers Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
        <div className="p-3 rounded-lg bg-[#FAF8F3] border border-[#E6DFD1]">
          <div className="text-[11px] text-[#4A6066]">الناقل الجوي / رقم الرحلة</div>
          <div className="font-bold text-[#102A30] mt-0.5 flex items-center justify-between gap-2">
            <span>{tracking.carrierName}</span>
            <span className="font-mono text-[#114B55]" dir="ltr">
              {tracking.trackingCode}
            </span>
          </div>
        </div>

        <div className="p-3 rounded-lg bg-[#FAF8F3] border border-[#E6DFD1]">
          <div className="text-[11px] text-[#4A6066]">شركة التوصيل / بوليصة المتابعة</div>
          <div className="font-bold text-[#102A30] mt-0.5 flex items-center justify-between gap-2">
            <span>{tracking.courierName || 'تسليم مباشر من المسافر'}</span>
            {tracking.courierTrackingCode && (
              <span className="font-mono text-[#8F6B30]" dir="ltr">
                {tracking.courierTrackingCode}
              </span>
            )}
          </div>
        </div>

        <div className="p-3 rounded-lg bg-[#FAF5EB] border border-[#E5C891]">
          <div className="text-[11px] text-[#8F6B30]">الحالة الحالية للشحنة</div>
          <div className="font-bold text-[#102A30] mt-0.5">
            {TRACKING_STATUS_META[tracking.currentStatus].label}
          </div>
        </div>
      </div>

      {/* Visual Flight / Courier Route Progress */}
      <div className="p-3.5 rounded-xl bg-[#FAF8F3] border border-[#E6DFD1] space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
          <span className="font-semibold text-[#102A30]">{tracking.originHub}</span>
          <span className="font-mono tabular-nums font-bold text-[#114B55]">
            {tracking.progressPercent}% من المسار
          </span>
          <span className="font-semibold text-[#102A30]">{tracking.destinationHub}</span>
        </div>

        <div className="relative w-full h-2.5 bg-[#E6DFD1] rounded-md overflow-hidden">
          <div
            className="h-full bg-[#114B55] transition-all duration-500"
            style={{ width: `${tracking.progressPercent}%` }}
          />
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-[#4A6066]">
          <span className="inline-flex items-center gap-1.5 text-[#102A30] font-medium">
            <MapPin className="w-3.5 h-3.5 text-[#8F6B30] shrink-0" />
            <span>{tracking.lastLocation}</span>
          </span>
          <div className="flex flex-wrap items-center gap-3">
            <span className="inline-flex items-center gap-1.5 font-mono tabular-nums text-[#114B55] font-semibold">
              <Clock className="w-3.5 h-3.5 shrink-0" />
              <span>{tracking.estimatedArrivalLabel}</span>
            </span>
            <button
              type="button"
              onClick={() => setShowRouteMap((prev) => !prev)}
              className="inline-flex items-center gap-1.5 px-2.5 py-1 text-[11px] font-semibold text-[#114B55] bg-white hover:bg-[#F5EFE3] border border-[#D8CFC0] rounded-md transition-colors whitespace-nowrap"
            >
              <Globe2 className="w-3.5 h-3.5 text-[#8F6B30]" />
              <span>
                {showRouteMap ? 'إخفاء خريطة المسار' : 'خريطة المسار (Google Maps)'}
              </span>
            </button>
          </div>
        </div>

        {showRouteMap && (
          <DealRouteMap
            tracking={tracking}
            country={deal.country}
            targetCity={deal.targetCity}
          />
        )}
      </div>

      {/* Inline Editor for Flight/Courier Telemetry */}
      {isEditing && (
        <form
          onSubmit={handleSaveTracking}
          className="p-4 rounded-xl bg-[#FAF5EB] border border-[#C7A163] space-y-3.5"
        >
          <div className="text-xs font-bold text-[#102A30]">
            تحديث بيانات الرحلة الجوية أو بوليصة المندوب وإشعار التاجر
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] font-semibold text-[#102A30] mb-1">
                طريقة النقل
              </label>
              <select
                value={transportMode}
                onChange={(e) => setTransportMode(e.target.value as TransportMode)}
                className="w-full px-3 py-2 text-xs border border-[#D8CFC0] rounded-lg bg-white text-[#102A30] focus:outline-none focus:ring-2 focus:ring-[#114B55]"
              >
                <option value="air_luggage">{TRANSPORT_MODE_LABELS.air_luggage}</option>
                <option value="combined">{TRANSPORT_MODE_LABELS.combined}</option>
                <option value="domestic_courier">
                  {TRANSPORT_MODE_LABELS.domestic_courier}
                </option>
              </select>
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-[#102A30] mb-1">
                مرحلة النقل الحالية
              </label>
              <select
                value={currentStatus}
                onChange={(e) => setCurrentStatus(e.target.value as TrackingStatus)}
                className="w-full px-3 py-2 text-xs border border-[#D8CFC0] rounded-lg bg-white text-[#102A30] focus:outline-none focus:ring-2 focus:ring-[#114B55]"
              >
                {TRACKING_STATUS_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div>
              <label className="block text-[11px] font-semibold text-[#102A30] mb-1">
                شركة الطيران
              </label>
              <input
                type="text"
                value={carrierName}
                onChange={(e) => setCarrierName(e.target.value)}
                className="w-full px-3 py-2 text-xs border border-[#D8CFC0] rounded-lg bg-white text-[#102A30]"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-[#102A30] mb-1">
                رقم الرحلة
              </label>
              <input
                type="text"
                value={trackingCode}
                onChange={(e) => setTrackingCode(e.target.value)}
                dir="ltr"
                className="w-full px-3 py-2 text-xs font-mono border border-[#D8CFC0] rounded-lg bg-white text-[#102A30]"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-[#102A30] mb-1">
                شركة التوصيل المحلي
              </label>
              <input
                type="text"
                value={courierName}
                onChange={(e) => setCourierName(e.target.value)}
                placeholder="أرامكس، سمسا، مندوب خاص"
                className="w-full px-3 py-2 text-xs border border-[#D8CFC0] rounded-lg bg-white text-[#102A30]"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-[#102A30] mb-1">
                رقم البوليصة (AWB)
              </label>
              <input
                type="text"
                value={courierTrackingCode}
                onChange={(e) => setCourierTrackingCode(e.target.value)}
                dir="ltr"
                className="w-full px-3 py-2 text-xs font-mono border border-[#D8CFC0] rounded-lg bg-white text-[#102A30]"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] font-semibold text-[#102A30] mb-1">
                الموقع الحالي / نقطة التفتيش
              </label>
              <input
                type="text"
                value={lastLocation}
                onChange={(e) => setLastLocation(e.target.value)}
                className="w-full px-3 py-2 text-xs border border-[#D8CFC0] rounded-lg bg-white text-[#102A30]"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-[#102A30] mb-1">
                وقت الوصول المتوقع (ETA)
              </label>
              <input
                type="text"
                value={estimatedArrivalLabel}
                onChange={(e) => setEstimatedArrivalLabel(e.target.value)}
                className="w-full px-3 py-2 text-xs border border-[#D8CFC0] rounded-lg bg-white text-[#102A30]"
              />
            </div>
          </div>

          <div className="flex items-center justify-end gap-2 pt-1">
            <button
              type="button"
              onClick={() => setIsEditing(false)}
              className="px-3.5 py-2 text-xs font-medium text-[#4A6066] hover:bg-white rounded-lg transition-colors"
            >
              إلغاء
            </button>
            <button
              type="submit"
              className="px-4 py-2 text-xs font-semibold text-white bg-[#114B55] hover:bg-[#0D3B43] rounded-lg transition-colors"
            >
              حفظ وتحديث حالة التتبع
            </button>
          </div>
        </form>
      )}

      {/* Checkpoints Log */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5 pt-1">
        {tracking.checkpoints.slice(-4).map((cp) => (
          <div
            key={cp.id}
            className={`p-2.5 rounded-lg border text-xs space-y-1 ${
              cp.completed
                ? 'bg-[#FAF8F3] border-[#C7A163]/60 text-[#102A30]'
                : 'bg-white border-[#F0EAE0] text-[#4A6066]/70'
            }`}
          >
            <div className="flex items-center justify-between gap-1.5">
              <CheckCircle2
                className={`w-3.5 h-3.5 shrink-0 ${
                  cp.completed ? 'text-[#114B55]' : 'text-[#D8CFC0]'
                }`}
              />
              <span className="text-[10px] font-mono tabular-nums">
                {cp.timestamp}
              </span>
            </div>
            <div className="font-semibold leading-snug line-clamp-2">{cp.label}</div>
            <div className="text-[11px] text-[#4A6066] truncate">{cp.location}</div>
          </div>
        ))}
      </div>
    </div>
  );
}
