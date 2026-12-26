import { Send, MessageCircle } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { AdSlot } from '../../components/AdSlot';
import { Footer } from '../../components/Footer';
import { HowToDownloadModal } from '../../components/HowToDownloadModal';
import { Navbar } from '../../components/Navbar';
import { PosterCard } from '../../components/PosterCard';
import { RequestMovieModal } from '../../components/RequestMovieModal';
import {
  countActiveFilters,
  filterAndSortMovies,
} from '../../lib/catalogFilter';
import { DEFAULT_FILTER_STATE } from '../../lib/filterConstants';
import { getRecentlyViewedIds } from '../../lib/recentlyViewed';
import { usePageSeo } from '../../lib/seo';
import { useMovies } from '../../lib/useMovies';
import { fetchFunnelSettings } from '../../services/funnelService';
import type { FunnelSettings } from '../../types/funnel';
import type { CatalogFilterState, Movie } from '../../types/movie';
import { FilterDrawer } from './FilterDrawer';
import { HeroSpotlight } from './HeroSpotlight';
import { PosterGrid } from './PosterGrid';
import { QuickFilterBar } from './QuickFilterBar';

const NEW_RELEASE_CAP = 15;
const SEARCH_PAGE_SIZE = 24;

export function HomePage() {
  const { movies, isLoading, error, reload } = useMovies();
  const [searchParams] = useSearchParams();
  const initialSearch = searchParams.get('q') ?? '';
  const [filters, setFilters] = useState<CatalogFilterState>(() => ({
    ...DEFAULT_FILTER_STATE,
    search: initialSearch,
  }));

  usePageSeo({
    title:
      'MoviBunk — Download Free HD & 4K Movies | Watch & Save Latest Movies Online',
    description:
      'Discover and download free HD, 1080p, and 4K Ultra HD movies on MoviBunk. Browse Hollywood, Bollywood, South Indian, Dual Audio movies and web series worldwide.',
    canonicalUrl:
      typeof window !== 'undefined' && window.location.origin.startsWith('http')
        ? `${window.location.origin}/`
        : 'https://movibunk.netlify.app/',
  });
  const [isFilterDrawerOpen, setIsFilterDrawerOpen] = useState(false);
  const [isHowToOpen, setIsHowToOpen] = useState(false);
  const [isRequestOpen, setIsRequestOpen] = useState(false);
  const [channelSettings, setChannelSettings] = useState<FunnelSettings | null>(
    null,
  );
  const [visibleCount, setVisibleCount] = useState(SEARCH_PAGE_SIZE);

  useEffect(() => {
    fetchFunnelSettings()
      .then(setChannelSettings)
      .catch(() => {
        // Ignore settings failure on home page
      });
  }, []);

  const activeFilterCount = useMemo(
    () => countActiveFilters(filters),
    [filters],
  );

  const isSearchingOrFiltering =
    filters.search.trim() !== '' || activeFilterCount > 0;

  const displayedMovies = useMemo(() => {
    if (!isSearchingOrFiltering) {
      // Default Home view: show only the 15 most recently uploaded movies
      return [...movies]
        .sort(
          (a, b) =>
            new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
        )
        .slice(0, NEW_RELEASE_CAP);
    }
    // Search / Filter mode: search across the entire catalog
    return filterAndSortMovies(movies, filters);
  }, [movies, filters, isSearchingOrFiltering]);

  const visibleMovies = useMemo(
    () =>
      isSearchingOrFiltering
        ? displayedMovies.slice(0, visibleCount)
        : displayedMovies,
    [displayedMovies, isSearchingOrFiltering, visibleCount],
  );

  const recentlyViewedMovies = useMemo(() => {
    const ids = getRecentlyViewedIds();
    if (ids.length === 0 || movies.length === 0) return [];
    const byId = new Map(movies.map((m) => [m.id, m]));
    return ids
      .map((id) => byId.get(id))
      .filter((m): m is Movie => Boolean(m))
      .slice(0, 7);
  }, [movies]);

  const handleResetFilters = () => {
    setFilters(DEFAULT_FILTER_STATE);
    setVisibleCount(SEARCH_PAGE_SIZE);
  };

  const hasMore =
    isSearchingOrFiltering && visibleCount < displayedMovies.length;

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
        onOpenRequestMovie={() => setIsRequestOpen(true)}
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
        {!isSearchingOrFiltering && (
          <HeroSpotlight movies={movies} isLoading={isLoading} />
        )}

        <div className="mb-5 flex flex-wrap items-center justify-between gap-2">
          <h1 className="text-lg font-bold tracking-tight sm:text-xl">
            {isSearchingOrFiltering ? 'Search & Filter Results' : 'New Release'}
          </h1>
          <span className="font-mono text-xs text-[#A1A1AA]">
            {displayedMovies.length}{' '}
            {displayedMovies.length === 1 ? 'title' : 'titles'}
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
              onClick={() => setVisibleCount((prev) => prev + SEARCH_PAGE_SIZE)}
              className="rounded-xl border border-white/10 bg-[#18181B] px-6 py-2.5 text-sm font-semibold text-[#FAFAFA] transition-colors hover:border-[#E11D48] hover:bg-[#27272A]"
            >
              Load More Movies
            </button>
          </div>
        )}

        <AdSlot slotId="home-mid-native" variant="native" className="mt-10" />

        {(channelSettings?.telegramUrl || channelSettings?.whatsappUrl) && (
          <section
            aria-label="Join our community"
            className="mt-10 flex flex-col items-start justify-between gap-4 rounded-2xl border border-white/10 bg-gradient-to-r from-[#18181B] via-[#18181B] to-[#E11D48]/10 p-5 sm:flex-row sm:items-center"
          >
            <div>
              <h2 className="text-base font-bold text-[#FAFAFA]">
                Get Instant New Movie Alerts
              </h2>
              <p className="mt-1 text-xs text-[#A1A1AA]">
                Join our official channel for daily 4K/1080p uploads and backup links.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2.5">
              {channelSettings?.telegramUrl && (
                <a
                  href={channelSettings.telegramUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 rounded-xl bg-sky-500 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-sky-400"
                >
                  <Send className="h-3.5 w-3.5" aria-hidden="true" />
                  Join Telegram
                </a>
              )}
              {channelSettings?.whatsappUrl && (
                <a
                  href={channelSettings.whatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-emerald-500"
                >
                  <MessageCircle className="h-3.5 w-3.5" aria-hidden="true" />
                  Join WhatsApp
                </a>
              )}
            </div>
          </section>
        )}

        {recentlyViewedMovies.length > 0 && (
          <section aria-label="Recently Viewed" className="mt-12">
            <h2 className="mb-4 text-lg font-semibold">Recently Viewed</h2>
            <div className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-4 lg:grid-cols-7">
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
      <RequestMovieModal
        isOpen={isRequestOpen}
        onClose={() => setIsRequestOpen(false)}
      />
    </div>
  );
}
