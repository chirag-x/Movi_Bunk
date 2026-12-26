import {
  ChevronLeft,
  ChevronRight,
  Download,
  Flame,
  Star,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import type { Movie } from '../../types/movie';

const AUTO_SLIDE_MS = 5000;

interface HeroSpotlightProps {
  movies: Movie[];
  isLoading?: boolean;
}

export function HeroSpotlight({
  movies,
  isLoading = false,
}: HeroSpotlightProps) {
  const [activeIndex, setActiveIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);

  const topTrending = useMemo(() => {
    if (movies.length === 0) return [];
    return [...movies]
      .sort((a, b) => {
        if (a.isTrending !== b.isTrending) return a.isTrending ? -1 : 1;
        return b.downloadCount - a.downloadCount;
      })
      .slice(0, 10);
  }, [movies]);

  useEffect(() => {
    if (topTrending.length <= 1 || isPaused) return;
    const timer = window.setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % topTrending.length);
    }, AUTO_SLIDE_MS);
    return () => window.clearInterval(timer);
  }, [topTrending.length, isPaused]);

  if (isLoading) {
    return (
      <div
        aria-label="Loading trending spotlight"
        className="mb-8 h-[260px] w-full animate-pulse rounded-2xl border border-white/10 bg-[#18181B]"
      />
    );
  }

  if (topTrending.length === 0) return null;

  const safeIndex = activeIndex % topTrending.length;
  const featured = topTrending[safeIndex];
  const topQuality =
    featured.downloads[featured.downloads.length - 1]?.quality ?? 'HD';

  const handlePrev = () => {
    setActiveIndex(
      (prev) => (prev - 1 + topTrending.length) % topTrending.length,
    );
  };

  const handleNext = () => {
    setActiveIndex((prev) => (prev + 1) % topTrending.length);
  };

  return (
    <section
      aria-label="Trending Now"
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
      className="relative mb-8 overflow-hidden rounded-2xl border border-white/10 bg-[#18181B]"
    >
      <img
        key={featured.id + '-bg'}
        src={featured.backdropUrl || featured.posterUrl}
        alt=""
        aria-hidden="true"
        decoding="async"
        className="absolute inset-0 h-full w-full object-cover opacity-40 blur-sm transition-opacity duration-500"
      />

      <div className="relative flex flex-col justify-between bg-gradient-to-r from-[#09090B] via-[#09090B]/85 to-[#09090B]/40 p-6 sm:min-h-[280px] sm:p-8">
        <div className="flex flex-col gap-6 sm:flex-row sm:items-center">
          <img
            src={featured.posterUrl}
            alt={`${featured.title} poster`}
            decoding="async"
            className="hidden aspect-[2/3] w-32 shrink-0 rounded-xl border border-white/10 object-cover shadow-2xl sm:block"
          />

          <div className="max-w-xl flex-1 space-y-3">
            <div className="flex flex-wrap items-center gap-2 text-xs font-semibold">
              <span className="inline-flex items-center gap-1 rounded-full bg-[#E11D48] px-2.5 py-0.5 text-white">
                <Flame className="h-3 w-3" aria-hidden="true" />#{safeIndex + 1}{' '}
                Trending
              </span>
              <span className="rounded-md bg-white/10 px-2 py-0.5 font-mono text-[#FAFAFA]">
                {topQuality}
              </span>
              <span className="flex items-center gap-1 text-[#F59E0B]">
                <Star
                  className="h-3.5 w-3.5 fill-[#F59E0B]"
                  aria-hidden="true"
                />
                {featured.rating.toFixed(1)}
              </span>
              <span className="text-[#A1A1AA]">{featured.releaseYear}</span>
            </div>

            <h2 className="text-2xl font-bold tracking-tight text-[#FAFAFA] sm:text-3xl">
              {featured.title}
            </h2>

            <p className="line-clamp-2 text-sm text-[#A1A1AA]">
              {featured.synopsis}
            </p>

            <div className="pt-1">
              <Link
                to={`/movie/${featured.slug}`}
                className="inline-flex items-center gap-2 rounded-xl bg-[#E11D48] px-5 py-2.5 text-sm font-semibold text-white shadow-lg shadow-[#E11D48]/20 transition-colors hover:bg-[#BE123C]"
              >
                <Download className="h-4 w-4" aria-hidden="true" />
                View &amp; Download
              </Link>
            </div>
          </div>
        </div>

        {/* Bottom Controls: Indicator Dots & Prev/Next Arrows */}
        {topTrending.length > 1 && (
          <div className="mt-5 flex items-center justify-between gap-4">
            <div
              className="flex items-center gap-1.5"
              role="tablist"
              aria-label="Trending slides"
            >
              {topTrending.map((item, idx) => (
                <button
                  key={item.id}
                  type="button"
                  role="tab"
                  aria-selected={idx === safeIndex}
                  aria-label={`Show #${idx + 1} trending: ${item.title}`}
                  onClick={() => setActiveIndex(idx)}
                  className={`h-1.5 rounded-full transition-all ${
                    idx === safeIndex
                      ? 'w-6 bg-[#E11D48]'
                      : 'w-2 bg-white/25 hover:bg-white/50'
                  }`}
                />
              ))}
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handlePrev}
                aria-label="Previous trending movie"
                className="rounded-lg border border-white/15 bg-black/50 p-1.5 text-[#FAFAFA] backdrop-blur-sm transition-colors hover:border-[#E11D48] hover:bg-[#E11D48]"
              >
                <ChevronLeft className="h-4 w-4" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={handleNext}
                aria-label="Next trending movie"
                className="rounded-lg border border-white/15 bg-black/50 p-1.5 text-[#FAFAFA] backdrop-blur-sm transition-colors hover:border-[#E11D48] hover:bg-[#E11D48]"
              >
                <ChevronRight className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
