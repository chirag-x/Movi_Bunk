import {
  HelpCircle,
  MessageSquarePlus,
  Search,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import type { Movie } from '../types/movie';
import { BrandLogo } from './BrandLogo';

interface NavbarProps {
  movies: Movie[];
  searchQuery: string;
  onSearchChange: (value: string) => void;
  activeFilterCount: number;
  isFilterDrawerOpen: boolean;
  onToggleFilterDrawer: () => void;
  onOpenHowToDownload?: () => void;
  onOpenRequestMovie?: () => void;
}

export function Navbar({
  movies,
  searchQuery,
  onSearchChange,
  activeFilterCount,
  isFilterDrawerOpen,
  onToggleFilterDrawer,
  onOpenHowToDownload,
  onOpenRequestMovie,
}: NavbarProps) {
  const navigate = useNavigate();
  const [debouncedQuery, setDebouncedQuery] = useState(searchQuery);
  const [isSuggestionsOpen, setIsSuggestionsOpen] = useState(false);
  const searchContainerRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const handleSlashShortcut = (e: KeyboardEvent) => {
      if (e.key !== '/') return;
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      e.preventDefault();
      searchInputRef.current?.focus();
    };
    window.addEventListener('keydown', handleSlashShortcut);
    return () => window.removeEventListener('keydown', handleSlashShortcut);
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedQuery(searchQuery);
    }, 250);
    return () => window.clearTimeout(timer);
  }, [searchQuery]);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        searchContainerRef.current &&
        !searchContainerRef.current.contains(event.target as Node)
      ) {
        setIsSuggestionsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const suggestions = useMemo(() => {
    const q = debouncedQuery.trim().toLowerCase();
    if (!q) return [];
    return movies
      .filter((movie) => {
        const haystack = [
          movie.title,
          movie.director ?? '',
          ...(movie.cast ?? []),
          ...movie.categories,
        ]
          .join(' ')
          .toLowerCase();
        return haystack.includes(q);
      })
      .slice(0, 6);
  }, [movies, debouncedQuery]);

  const handleSelectMovie = (slug: string) => {
    setIsSuggestionsOpen(false);
    navigate(`/movie/${slug}`);
  };

  return (
    <header className="sticky top-0 z-40 h-16 border-b border-white/10 bg-[#09090B]/90 backdrop-blur-md">
      <div className="mx-auto flex h-full max-w-7xl items-center justify-between gap-3 px-4">
        <Link
          to="/"
          className="flex shrink-0 items-center transition-opacity hover:opacity-90"
        >
          <BrandLogo size="md" hideTextOnMobile />
        </Link>

        <div ref={searchContainerRef} className="relative flex-1 max-w-xl">
          <div className="relative flex items-center">
            <Search
              className="pointer-events-none absolute left-3 h-4 w-4 text-[#A1A1AA]"
              aria-hidden="true"
            />
            <input
              ref={searchInputRef}
              type="text"
              value={searchQuery}
              onChange={(e) => {
                onSearchChange(e.target.value);
                setIsSuggestionsOpen(true);
              }}
              onFocus={() => {
                if (searchQuery.trim()) setIsSuggestionsOpen(true);
              }}
              onKeyDown={(e) => {
                if (e.key === 'Escape') {
                  setIsSuggestionsOpen(false);
                }
              }}
              placeholder="Search movies, genres, actors... (Press /)"
              aria-label="Search movies"
              className="h-10 w-full rounded-xl border border-white/10 bg-[#18181B] pl-9 pr-9 text-sm text-[#FAFAFA] placeholder-[#A1A1AA] outline-none transition-colors focus:border-[#E11D48] focus:bg-[#27272A]"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => {
                  onSearchChange('');
                  setIsSuggestionsOpen(false);
                }}
                aria-label="Clear search"
                className="absolute right-2.5 rounded-md p-1 text-[#A1A1AA] hover:text-[#FAFAFA]"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            )}
          </div>

          {isSuggestionsOpen && debouncedQuery.trim() !== '' && (
            <div
              role="listbox"
              aria-label="Search suggestions"
              className="absolute left-0 right-0 top-12 z-50 overflow-hidden rounded-xl border border-white/10 bg-[#18181B] shadow-2xl"
            >
              {suggestions.length === 0 ? (
                <div className="px-4 py-3 text-sm text-[#A1A1AA]">
                  No titles found for &ldquo;{debouncedQuery}&rdquo;
                </div>
              ) : (
                <ul className="divide-y divide-white/5">
                  {suggestions.map((movie) => {
                    const topQuality =
                      movie.downloads[movie.downloads.length - 1]?.quality ??
                      'HD';
                    return (
                      <li key={movie.id}>
                        <button
                          type="button"
                          onClick={() => handleSelectMovie(movie.slug)}
                          className="flex w-full items-center gap-3 px-3 py-2 text-left transition-colors hover:bg-[#27272A]"
                        >
                          <img
                            src={movie.posterUrl}
                            alt={movie.title}
                            loading="lazy"
                            className="h-12 w-8 shrink-0 rounded object-cover bg-[#27272A]"
                          />
                          <div className="min-w-0 flex-1">
                            <p className="truncate text-sm font-medium text-[#FAFAFA]">
                              {movie.title}
                            </p>
                            <p className="text-xs text-[#A1A1AA]">
                              {movie.releaseYear} • {movie.runtimeMinutes} min
                            </p>
                          </div>
                          <span className="shrink-0 rounded bg-[#27272A] px-2 py-0.5 font-mono text-[11px] font-semibold text-[#FAFAFA]">
                            {topQuality}
                          </span>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
          )}
        </div>

        <div className="flex shrink-0 items-center gap-2">
          {onOpenRequestMovie && (
            <button
              type="button"
              onClick={onOpenRequestMovie}
              aria-label="Request a movie"
              className="flex h-10 items-center gap-1.5 rounded-xl border border-white/10 bg-[#18181B] px-3 text-xs font-medium text-[#A1A1AA] transition-colors hover:bg-[#27272A] hover:text-[#FAFAFA]"
            >
              <MessageSquarePlus
                className="h-4 w-4 text-emerald-400"
                aria-hidden="true"
              />
              <span className="hidden lg:inline">Request Movie</span>
            </button>
          )}

          {onOpenHowToDownload && (
            <button
              type="button"
              onClick={onOpenHowToDownload}
              aria-label="How to download"
              className="flex h-10 items-center gap-1.5 rounded-xl border border-white/10 bg-[#18181B] px-3 text-xs font-medium text-[#A1A1AA] transition-colors hover:bg-[#27272A] hover:text-[#FAFAFA]"
            >
              <HelpCircle className="h-4 w-4 text-[#E11D48]" aria-hidden="true" />
              <span className="hidden md:inline">How to Download</span>
            </button>
          )}

          <button
            type="button"
            onClick={onToggleFilterDrawer}
            aria-expanded={isFilterDrawerOpen}
            aria-label="Toggle filters"
            className={`flex h-10 shrink-0 items-center gap-2 rounded-xl border px-3 text-sm font-medium transition-colors ${
              isFilterDrawerOpen || activeFilterCount > 0
                ? 'border-[#E11D48] bg-[#E11D48]/15 text-[#FAFAFA]'
                : 'border-white/10 bg-[#18181B] text-[#FAFAFA] hover:bg-[#27272A]'
            }`}
          >
            <SlidersHorizontal className="h-4 w-4" aria-hidden="true" />
            <span className="hidden sm:inline">Filters</span>
            {activeFilterCount > 0 && (
              <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-[#E11D48] px-1.5 text-xs font-semibold text-white">
                {activeFilterCount}
              </span>
            )}
          </button>
        </div>
      </div>
    </header>
  );
}
