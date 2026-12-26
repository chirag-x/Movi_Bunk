import { ChevronLeft, ChevronRight, X } from 'lucide-react';
import { useEffect } from 'react';

interface ScreenshotLightboxProps {
  screenshots: string[];
  activeIndex: number | null;
  movieTitle: string;
  onClose: () => void;
  onChangeIndex: (nextIndex: number) => void;
}

export function ScreenshotLightbox({
  screenshots,
  activeIndex,
  movieTitle,
  onClose,
  onChangeIndex,
}: ScreenshotLightboxProps) {
  const isOpen = activeIndex !== null && screenshots.length > 0;

  useEffect(() => {
    if (!isOpen || activeIndex === null) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      } else if (e.key === 'ArrowRight') {
        onChangeIndex((activeIndex + 1) % screenshots.length);
      } else if (e.key === 'ArrowLeft') {
        onChangeIndex(
          (activeIndex - 1 + screenshots.length) % screenshots.length,
        );
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, activeIndex, screenshots.length, onClose, onChangeIndex]);

  if (!isOpen || activeIndex === null) return null;

  const currentSrc = screenshots[activeIndex];

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`${movieTitle} screenshot preview`}
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/90 p-4 backdrop-blur-sm"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="relative flex w-full max-w-5xl flex-col items-center"
      >
        <div className="mb-3 flex w-full items-center justify-between text-sm text-[#FAFAFA]">
          <span className="font-mono text-xs text-[#A1A1AA]">
            Screenshot {activeIndex + 1} / {screenshots.length}
          </span>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close lightbox"
            className="rounded-lg bg-[#18181B] p-2 text-[#FAFAFA] transition-colors hover:bg-[#27272A]"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <div className="relative flex w-full items-center justify-center">
          <button
            type="button"
            onClick={() =>
              onChangeIndex(
                (activeIndex - 1 + screenshots.length) % screenshots.length,
              )
            }
            aria-label="Previous screenshot"
            className="absolute left-2 z-10 rounded-full bg-black/70 p-2.5 text-white transition-colors hover:bg-[#E11D48]"
          >
            <ChevronLeft className="h-6 w-6" aria-hidden="true" />
          </button>

          <img
            src={currentSrc}
            alt={`${movieTitle} screenshot ${activeIndex + 1}`}
            className="max-h-[78vh] w-full rounded-xl border border-white/10 bg-[#18181B] object-contain"
          />

          <button
            type="button"
            onClick={() => onChangeIndex((activeIndex + 1) % screenshots.length)}
            aria-label="Next screenshot"
            className="absolute right-2 z-10 rounded-full bg-black/70 p-2.5 text-white transition-colors hover:bg-[#E11D48]"
          >
            <ChevronRight className="h-6 w-6" aria-hidden="true" />
          </button>
        </div>
      </div>
    </div>
  );
}
