import { useMemo, useState } from 'react';
import { Footer } from '../../components/Footer';
import { HowToDownloadModal } from '../../components/HowToDownloadModal';
import { Navbar } from '../../components/Navbar';
import { PosterCard } from '../../components/PosterCard';
import {
  countActiveFilters,
  filterAndSortMovies,
} from '../../lib/catalogFilter';
import { DEFAULT_FILTER_STATE } from '../../lib/filterConstants';
import { getRecentlyViewedIds } from '../../lib/recentlyViewed';
import { useMovies } from '../../lib/useMovies';
import type { CatalogFilterState, Movie } from '../../types/movie';
import { FilterDrawer } from './FilterDrawer';
import { HeroSpotlight } from './HeroSpotlight';
import { PosterGrid } from './PosterGrid';
import { QuickFilterBar } from './QuickFilterBar';

const PAGE_SIZE = 24;

export function HomePage() {
  const { movies, isLoading, error, reload } = useMovies();
  const [filters, setFilters] =
    useState<CatalogFilterState>(DEFAULT_FILTER_STATE);
  const [isFilterDrawerOpen, setIsFilterDrawerOpen] = useState(false);
  const [isHowToOpen, setIsHowToOpen] = useState(false);
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);

  const filteredMovies = useMemo(
    () => filterAndSortMovies(movies, filters),
    [movies, filters],
  );

  const visibleMovies = useMemo(
    () => filteredMovies.slice(0, visibleCount),
    [filteredMovies, visibleCount],
  );

  const recentlyViewedMovies = useMemo(() => {
    const ids = getRecentlyViewedIds();
    if (ids.length === 0 || movies.length === 0) return [];
    const byId = new Map(movies.map((m) => [m.id, m]));
    return ids.map((id) => byId.get(id)).filter((m): m is Movie => Boolean(m));
  }, [movies]);

  const activeFilterCount = useMemo(
    () => countActiveFilters(filters),
    [filters],
  );

  const handleResetFilters = () => {
    setFilters(DEFAULT_FILTER_STATE);
    setVisibleCount(PAGE_SIZE);
  };

  const hasMore = visibleCount < filteredMovies.length;

  return (
    <div className="flex min-h-screen flex-col bg-[#09090B] bg-[radial-gradient(ellipse_at_top,_rgba(225,29,72,0.12),_transparent_55%)] text-[#FAFAFA]">
      <Navbar
        movies={movies}
        searchQuery={filters.search}
        onSearchChange={(search) => setFilters((prev) => ({ ...prev, search }))}
        activeFilterCount={activeFilterCount}
        isFilterDrawerOpen={isFilterDrawerOpen}
        onToggleFilterDrawer={() => setIsFilterDrawerOpen((prev) => !prev)}
        onOpenHowToDownload={() => setIsHowToOpen(true)}
      />

      <QuickFilterBar
        activePill={filters.quickPill}
        onSelectPill={(quickPill) =>
          setFilters((prev) => ({ ...prev, quickPill }))
        }
      />

      <FilterDrawer
        isOpen={isFilterDrawerOpen}
        filters={filters}
        onChange={setFilters}
        onReset={handleResetFilters}
        onClose={() => setIsFilterDrawerOpen(false)}
      />

      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:py-8">
        {!filters.search.trim() && activeFilterCount === 0 && (
          <HeroSpotlight movies={movies} isLoading={isLoading} />
        )}

        <div className="mb-5 flex flex-wrap items-center justify-between gap-2">
          <h1 className="text-lg font-bold tracking-tight sm:text-xl">
            Browse Movies
          </h1>
          <span className="font-mono text-xs text-[#A1A1AA]">
            {filteredMovies.length}{' '}
            {filteredMovies.length === 1 ? 'title' : 'titles'}
          </span>
        </div>

        <PosterGrid
          movies={visibleMovies}
          isLoading={isLoading}
          error={error}
          onRetry={reload}
          onClearFilters={handleResetFilters}
        />

        {hasMore && !isLoading && (
          <div className="mt-8 flex justify-center">
            <button
              type="button"
              onClick={() => setVisibleCount((prev) => prev + PAGE_SIZE)}
              className="rounded-xl border border-white/10 bg-[#18181B] px-6 py-2.5 text-sm font-semibold text-[#FAFAFA] transition-colors hover:border-[#E11D48] hover:bg-[#27272A]"
            >
              Load More Movies
            </button>
          </div>
        )}

        {recentlyViewedMovies.length > 0 && (
          <section aria-label="Recently Viewed" className="mt-12">
            <h2 className="mb-4 text-lg font-semibold">Recently Viewed</h2>
            <div className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-4 lg:grid-cols-6">
              {recentlyViewedMovies.map((m) => (
                <PosterCard key={m.id} movie={m} />
              ))}
            </div>
          </section>
        )}
      </main>

      <Footer onOpenHowToDownload={() => setIsHowToOpen(true)} />
      <HowToDownloadModal
        isOpen={isHowToOpen}
        onClose={() => setIsHowToOpen(false)}
      />
    </div>
  );
}
