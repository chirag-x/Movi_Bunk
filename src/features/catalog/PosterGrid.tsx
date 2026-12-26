import { AlertTriangle, Film } from 'lucide-react';
import type { Movie } from '../../types/movie';
import { PosterCard } from '../../components/PosterCard';

interface PosterGridProps {
  movies: Movie[];
  isLoading?: boolean;
  error?: string | null;
  onRetry?: () => void;
  onClearFilters: () => void;
}

export function PosterGrid({
  movies,
  isLoading = false,
  error = null,
  onRetry,
  onClearFilters,
}: PosterGridProps) {
  if (isLoading) {
    return (
      <div
        aria-label="Loading catalog"
        className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6"
      >
        {Array.from({ length: 12 }).map((_, idx) => (
          <div key={idx} className="space-y-2">
            <div className="aspect-[2/3] w-full animate-pulse rounded-xl bg-[#18181B]" />
            <div className="h-4 w-3/4 animate-pulse rounded bg-[#18181B]" />
            <div className="h-3 w-1/2 animate-pulse rounded bg-[#18181B]" />
          </div>
        ))}
      </div>
    );
  }

  if (error) {
    return (
      <div
        role="alert"
        className="flex flex-col items-center justify-center rounded-2xl border border-red-500/20 bg-[#18181B] px-6 py-12 text-center"
      >
        <AlertTriangle className="h-10 w-10 text-red-500" aria-hidden="true" />
        <h2 className="mt-3 text-lg font-semibold text-[#FAFAFA]">
          Failed to Load Catalog
        </h2>
        <p className="mt-1 max-w-md text-sm text-[#A1A1AA]">{error}</p>
        {onRetry && (
          <button
            type="button"
            onClick={onRetry}
            className="mt-5 rounded-xl bg-[#E11D48] px-5 py-2 text-sm font-semibold text-white hover:bg-[#BE123C]"
          >
            Try Again
          </button>
        )}
      </div>
    );
  }

  if (movies.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center rounded-2xl border border-white/10 bg-[#18181B] px-6 py-16 text-center">
        <Film className="h-10 w-10 text-[#A1A1AA]" aria-hidden="true" />
        <h2 className="mt-3 text-lg font-semibold text-[#FAFAFA]">
          No movies match your filters
        </h2>
        <p className="mt-1 max-w-md text-sm text-[#A1A1AA]">
          Try removing a few filter conditions or clearing your search query.
        </p>
        <button
          type="button"
          onClick={onClearFilters}
          className="mt-5 rounded-xl bg-[#E11D48] px-5 py-2 text-sm font-semibold text-white transition-colors hover:bg-[#BE123C]"
        >
          Clear all filters
        </button>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6">
      {movies.map((movie) => (
        <PosterCard key={movie.id} movie={movie} />
      ))}
    </div>
  );
}
