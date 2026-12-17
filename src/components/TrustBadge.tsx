import { Award, CheckCircle2, ShieldCheck, Star } from 'lucide-react';
import { TrustMetrics } from '../utils/trustScore';

interface TrustBadgeProps {
  metrics: TrustMetrics;
  showPoints?: boolean;
}

export function TrustBadge({ metrics, showPoints = true }: TrustBadgeProps) {
  const toneClass =
    metrics.tier === 'elite'
      ? 'text-[#8F6B30]'
      : metrics.tier === 'trusted'
        ? 'text-[#114B55]'
        : 'text-[#4A6066]';

  const Icon =
    metrics.tier === 'elite'
      ? Award
      : metrics.tier === 'trusted'
        ? ShieldCheck
        : CheckCircle2;

  return (
    <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs">
      <span className={`inline-flex items-center gap-1 font-semibold ${toneClass}`}>
        <Icon className="w-3.5 h-3.5 shrink-0" />
        <span>{metrics.badgeLabel}</span>
      </span>

      <span aria-hidden="true" className="text-[#C7A163]">·</span>

      <span className="inline-flex items-center gap-1 text-[#102A30] font-mono tabular-nums font-semibold">
        <Star className="w-3.5 h-3.5 text-[#C7A163] fill-[#C7A163]" />
        <span>{metrics.averageRating.toFixed(1)}</span>
      </span>

      {showPoints && (
        <>
          <span aria-hidden="true" className="text-[#D8CFC0]">·</span>
          <span className="text-[#4A6066] font-mono tabular-nums">
            {metrics.trustScore}/100 نقطة ثقة
          </span>
        </>
      )}
    </div>
  );
}
