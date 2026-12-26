export type AdSlotVariant =
  | 'banner'
  | 'native'
  | 'interstitial'
  | 'sticky-bottom';

interface AdSlotProps {
  slotId: string;
  variant?: AdSlotVariant;
  className?: string;
}

const VARIANT_HEIGHT: Record<AdSlotVariant, string> = {
  banner: 'min-h-[90px]',
  native: 'min-h-[160px]',
  interstitial: 'min-h-[250px]',
  'sticky-bottom': 'min-h-[70px]',
};

/**
 * CLS-safe reserved container for ad network scripts.
 */
export function AdSlot({
  slotId,
  variant = 'banner',
  className = '',
}: AdSlotProps) {
  return (
    <aside
      data-ad-slot={slotId}
      aria-label="Sponsored advertisement"
      className={`flex w-full items-center justify-center rounded-xl border border-white/5 bg-[#18181B]/40 px-4 py-3 text-center ${VARIANT_HEIGHT[variant]} ${className}`}
    >
      <span className="text-[11px] uppercase tracking-widest text-[#A1A1AA]/50">
        Advertisement
      </span>
    </aside>
  );
}
