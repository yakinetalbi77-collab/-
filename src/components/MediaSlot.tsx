import { useState } from 'react';
import { Package } from 'lucide-react';

interface MediaSlotProps {
  src?: string;
  alt: string;
  categoryLabel?: string;
  className?: string;
}

export function MediaSlot({ src, alt, categoryLabel, className = '' }: MediaSlotProps) {
  const [hasError, setHasError] = useState(false);

  if (!src || hasError) {
    return (
      <div
        className={`flex flex-col items-center justify-center bg-gradient-to-br from-[#FAF8F3] to-[#F5EFE3] text-[#4A6066] p-6 text-center ${className}`}
      >
        <Package className="w-8 h-8 text-[#8F6B30] mb-2" strokeWidth={1.5} />
        <span className="text-xs font-medium text-[#102A30]">
          {categoryLabel || alt}
        </span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setHasError(true)}
      className={className}
    />
  );
}
