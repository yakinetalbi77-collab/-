import { Box, Scale } from 'lucide-react';
import { TripLuggageSummary } from '../utils/luggageCapacity';

interface TripLuggageCapacityProps {
  summary: TripLuggageSummary;
}

export function TripLuggageCapacity({ summary }: TripLuggageCapacityProps) {
  return (
    <div className="p-3.5 rounded-xl bg-[#FAF8F3] border border-[#E6DFD1] space-y-2.5">
      <div className="flex items-center justify-between gap-2 text-xs">
        <span className="inline-flex items-center gap-1.5 font-semibold text-[#102A30]">
          <Scale className="w-3.5 h-3.5 text-[#114B55] shrink-0" />
          <span>استهلاك سعة الحقيبة</span>
        </span>
        <span
          className={`font-mono tabular-nums font-bold ${summary.badgeTextClass}`}
        >
          {summary.utilizationPercent}% · {summary.statusLabel}
        </span>
      </div>

      {/* Visual Progress Bar */}
      <div
        className="w-full h-2.5 bg-[#E6DFD1] rounded-md overflow-hidden"
        role="progressbar"
        aria-valuenow={summary.utilizationPercent}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-label={`نسبة إشغال حقيبة المسافر ${summary.utilizationPercent}%`}
      >
        <div
          className={`h-full transition-all duration-300 ${summary.barColorClass}`}
          style={{ width: `${summary.utilizationPercent}%` }}
        />
      </div>

      <div className="flex items-center justify-between gap-2 text-[11px] text-[#4A6066] font-mono tabular-nums">
        <span>
          محجوز: <strong className="text-[#102A30]">{summary.utilizedWeightKg} كجم</strong> من{' '}
          {summary.totalCapacityKg} كجم
        </span>
        <span className="font-semibold text-[#114B55]">
          متبقي {summary.remainingWeightKg} كجم
        </span>
      </div>

      {/* Recommended Item Dimensions */}
      <div className="pt-2 border-t border-[#E6DFD1] flex items-start gap-2 text-[11px]">
        <Box className="w-3.5 h-3.5 text-[#8F6B30] shrink-0 mt-0.5" />
        <div className="space-y-0.5">
          <div className="text-[#102A30]">
            <span className="text-[#4A6066]">الأبعاد الموصى بها للشحنة: </span>
            <span className="font-mono font-bold text-[#114B55]" dir="ltr">
              {summary.recommendedDimensionsCm}
            </span>
          </div>
          <div className="text-[#4A6066] leading-snug">
            {summary.packagingGuidance}
          </div>
        </div>
      </div>
    </div>
  );
}
