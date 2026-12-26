import { Check, ChevronDown, RotateCcw, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import {
  GENRE_OPTIONS,
  LANGUAGE_OPTIONS,
  QUALITY_OPTIONS,
  SORT_OPTIONS,
  YEAR_OPTIONS,
} from '../../lib/filterConstants';
import type {
  CatalogFilterState,
  QualityOption,
  SortOption,
} from '../../types/movie';

interface FilterDrawerProps {
  isOpen: boolean;
  filters: CatalogFilterState;
  onChange: (next: CatalogFilterState) => void;
  onReset: () => void;
  onClose: () => void;
}

function toggleArrayItem<T extends string>(items: T[], value: T): T[] {
  return items.includes(value)
    ? items.filter((item) => item !== value)
    : [...items, value];
}

export function FilterDrawer({
  isOpen,
  filters,
  onChange,
  onReset,
  onClose,
}: FilterDrawerProps) {
  const [isSortOpen, setIsSortOpen] = useState(false);
  const sortRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (sortRef.current && !sortRef.current.contains(e.target as Node)) {
        setIsSortOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  if (!isOpen) return null;

  const activeSortLabel =
    SORT_OPTIONS.find((s) => s.id === filters.sortBy)?.label ?? 'Trending';

  return (
    <section
      aria-label="Multi-filter drawer"
      className="border-b border-white/10 bg-[#18181B]"
    >
      <div className="mx-auto max-w-7xl space-y-5 px-4 py-5">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-semibold uppercase tracking-wider text-[#FAFAFA]">
            Filters
          </h2>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onReset}
              className="flex items-center gap-1.5 rounded-lg border border-white/10 px-3 py-1.5 text-xs font-medium text-[#A1A1AA] transition-colors hover:bg-[#27272A] hover:text-[#FAFAFA]"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              Clear All
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close filters"
              className="rounded-lg p-1.5 text-[#A1A1AA] hover:bg-[#27272A] hover:text-[#FAFAFA]"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>

        <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-5">
          {/* Language */}
          <div>
            <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-[#A1A1AA]">
              Language
            </p>
            <div className="flex flex-wrap gap-1.5">
              {LANGUAGE_OPTIONS.map((opt) => {
                const active = filters.languages.includes(opt.id);
                return (
                  <button
                    key={opt.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() =>
                      onChange({
                        ...filters,
                        languages: toggleArrayItem(filters.languages, opt.id),
                      })
                    }
                    className={`rounded-lg px-2.5 py-1 text-xs font-medium transition-colors ${
                      active
                        ? 'bg-[#E11D48] text-white'
                        : 'bg-[#27272A] text-[#A1A1AA] hover:text-[#FAFAFA]'
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Genre */}
          <div>
            <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-[#A1A1AA]">
              Genre
            </p>
            <div className="flex flex-wrap gap-1.5">
              {GENRE_OPTIONS.map((opt) => {
                const active = filters.genres.includes(opt.id);
                return (
                  <button
                    key={opt.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() =>
                      onChange({
                        ...filters,
                        genres: toggleArrayItem(filters.genres, opt.id),
                      })
                    }
                    className={`rounded-lg px-2.5 py-1 text-xs font-medium transition-colors ${
                      active
                        ? 'bg-[#E11D48] text-white'
                        : 'bg-[#27272A] text-[#A1A1AA] hover:text-[#FAFAFA]'
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Quality */}
          <div>
            <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-[#A1A1AA]">
              Quality
            </p>
            <div className="flex flex-wrap gap-1.5">
              {QUALITY_OPTIONS.map((qual: QualityOption) => {
                const active = filters.qualities.includes(qual);
                return (
                  <button
                    key={qual}
                    type="button"
                    aria-pressed={active}
                    onClick={() =>
                      onChange({
                        ...filters,
                        qualities: toggleArrayItem(filters.qualities, qual),
                      })
                    }
                    className={`rounded-lg px-2.5 py-1 font-mono text-xs font-medium transition-colors ${
                      active
                        ? 'bg-[#E11D48] text-white'
                        : 'bg-[#27272A] text-[#A1A1AA] hover:text-[#FAFAFA]'
                    }`}
                  >
                    {qual}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Release Year — Custom Dark-Mode Pills */}
          <div>
            <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-[#A1A1AA]">
              Release Year
            </p>
            <div className="flex flex-wrap gap-1.5">
              {YEAR_OPTIONS.map((opt) => {
                const active = filters.year === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => onChange({ ...filters, year: opt.id })}
                    className={`rounded-lg px-2.5 py-1 text-xs font-medium transition-colors ${
                      active
                        ? 'bg-[#E11D48] text-white'
                        : 'bg-[#27272A] text-[#A1A1AA] hover:text-[#FAFAFA]'
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Sort By — Custom Styled Dark Dropdown */}
          <div ref={sortRef} className="relative">
            <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-[#A1A1AA]">
              Sort By
            </p>
            <button
              type="button"
              aria-haspopup="listbox"
              aria-expanded={isSortOpen}
              aria-label="Sort By"
              onClick={() => setIsSortOpen((prev) => !prev)}
              className="flex h-10 w-full items-center justify-between rounded-xl border border-white/10 bg-[#27272A] px-3 text-xs font-medium text-[#FAFAFA] transition-colors hover:border-[#E11D48]"
            >
              <span className="truncate">{activeSortLabel}</span>
              <ChevronDown
                className={`h-4 w-4 shrink-0 text-[#A1A1AA] transition-transform ${
                  isSortOpen ? 'rotate-180' : ''
                }`}
                aria-hidden="true"
              />
            </button>

            {isSortOpen && (
              <ul
                role="listbox"
                aria-label="Sort options"
                className="absolute left-0 right-0 top-[70px] z-30 overflow-hidden rounded-xl border border-white/10 bg-[#09090B] py-1 shadow-2xl"
              >
                {SORT_OPTIONS.map((opt) => {
                  const selected = filters.sortBy === opt.id;
                  return (
                    <li key={opt.id}>
                      <button
                        type="button"
                        role="option"
                        aria-selected={selected}
                        onClick={() => {
                          onChange({
                            ...filters,
                            sortBy: opt.id as SortOption,
                          });
                          setIsSortOpen(false);
                        }}
                        className={`flex w-full items-center justify-between px-3 py-2 text-left text-xs transition-colors hover:bg-[#27272A] ${
                          selected
                            ? 'font-semibold text-[#E11D48]'
                            : 'text-[#FAFAFA]'
                        }`}
                      >
                        <span>{opt.label}</span>
                        {selected && (
                          <Check className="h-3.5 w-3.5" aria-hidden="true" />
                        )}
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
