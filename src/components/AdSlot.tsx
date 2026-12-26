import { useEffect, useRef } from 'react';
import { useAdConfig } from '../lib/adManager';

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
 * CLS-safe reserved container for ad network scripts or sponsored image banners.
 */
export function AdSlot({
  slotId,
  variant = 'banner',
  className = '',
}: AdSlotProps) {
  const adConfig = useAdConfig();
  const containerRef = useRef<HTMLElement>(null);
  const slotConfig = adConfig.slots?.[slotId];

  const isGlobalDisabled = adConfig.adsEnabled === false;
  const isSlotDisabled = slotConfig?.enabled === false;
  const scriptUrl =
    !isGlobalDisabled &&
    !isSlotDisabled &&
    slotConfig?.scriptUrl &&
    slotConfig.scriptUrl.startsWith('https://')
      ? slotConfig.scriptUrl
      : '';

  useEffect(() => {
    const container = containerRef.current;
    if (!container || !scriptUrl) return;
    if (container.querySelector(`script[data-slot-script="${slotId}"]`)) return;

    const script = document.createElement('script');
    script.src = scriptUrl;
    script.async = true;
    script.dataset.slotScript = slotId;
    container.appendChild(script);
  }, [slotId, scriptUrl]);

  if (isGlobalDisabled || isSlotDisabled) {
    return null;
  }

  const sponsorImageUrl =
    slotConfig?.imageUrl && slotConfig.imageUrl.startsWith('https://')
      ? slotConfig.imageUrl
      : '';
  const sponsorClickUrl =
    slotConfig?.clickUrl && slotConfig.clickUrl.startsWith('https://')
      ? slotConfig.clickUrl
      : '';
  const hasSponsorBanner = Boolean(sponsorImageUrl && sponsorClickUrl);

  return (
    <aside
      ref={containerRef}
      data-ad-slot={slotId}
      aria-label="Sponsored advertisement"
      className={`flex w-full items-center justify-center overflow-hidden rounded-xl border border-white/5 bg-[#18181B]/40 px-4 py-3 text-center ${VARIANT_HEIGHT[variant]} ${className}`}
    >
      {hasSponsorBanner ? (
        <a
          href={sponsorClickUrl}
          target="_blank"
          rel="noopener noreferrer sponsored"
          className="block max-w-full"
        >
          <img
            src={sponsorImageUrl}
            alt="Sponsored advertisement"
            loading="lazy"
            className="mx-auto max-h-[240px] rounded-lg object-contain"
          />
        </a>
      ) : (
        <span className="text-[11px] uppercase tracking-widest text-[#A1A1AA]/50">
          Advertisement
        </span>
      )}
    </aside>
  );
}
