interface BrandLogoProps {
  size?: 'sm' | 'md' | 'lg';
  showText?: boolean;
  hideTextOnMobile?: boolean;
  subtitle?: string;
}

const ICON_SIZES = {
  sm: 'h-7 w-7',
  md: 'h-8 w-8',
  lg: 'h-10 w-10',
};

const TEXT_SIZES = {
  sm: 'text-base',
  md: 'text-lg',
  lg: 'text-xl',
};

export function BrandLogo({
  size = 'md',
  showText = true,
  hideTextOnMobile = false,
  subtitle,
}: BrandLogoProps) {
  return (
    <span className="inline-flex items-center gap-2.5">
      <svg
        viewBox="0 0 64 64"
        fill="none"
        aria-hidden="true"
        className={`${ICON_SIZES[size]} shrink-0 rounded-xl shadow-md shadow-[#E11D48]/30`}
      >
        <defs>
          <linearGradient
            id="movibunkLogoGrad"
            x1="0"
            y1="0"
            x2="64"
            y2="64"
            gradientUnits="userSpaceOnUse"
          >
            <stop offset="0%" stopColor="#FB7185" />
            <stop offset="50%" stopColor="#E11D48" />
            <stop offset="100%" stopColor="#9F1239" />
          </linearGradient>
        </defs>
        <rect width="64" height="64" rx="16" fill="url(#movibunkLogoGrad)" />
        <rect x="10" y="14" width="6" height="8" rx="2" fill="white" fillOpacity="0.85" />
        <rect x="10" y="28" width="6" height="8" rx="2" fill="white" fillOpacity="0.85" />
        <rect x="10" y="42" width="6" height="8" rx="2" fill="white" fillOpacity="0.85" />
        <rect x="48" y="14" width="6" height="8" rx="2" fill="white" fillOpacity="0.85" />
        <rect x="48" y="28" width="6" height="8" rx="2" fill="white" fillOpacity="0.85" />
        <rect x="48" y="42" width="6" height="8" rx="2" fill="white" fillOpacity="0.85" />
        <path d="M25 21L44 32L25 43V21Z" fill="white" />
      </svg>

      {showText && (
        <span className={hideTextOnMobile ? 'hidden sm:block' : 'block'}>
          <span
            className={`${TEXT_SIZES[size]} font-bold tracking-tight text-[#FAFAFA]`}
          >
            MoviBunk
          </span>
          {subtitle && (
            <span className="block text-xs text-[#A1A1AA]">{subtitle}</span>
          )}
        </span>
      )}
    </span>
  );
}
