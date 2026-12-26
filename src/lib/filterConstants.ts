import type { CatalogFilterState, QualityOption, SortOption } from '../types/movie';

export interface QuickFilterPill {
  id: string;
  label: string;
}

export const QUICK_FILTER_PILLS: QuickFilterPill[] = [
  { id: 'all', label: 'All' },
  { id: 'trending', label: 'Trending' },
  { id: 'new-release', label: 'New Release' },
  { id: 'hollywood', label: 'Hollywood' },
  { id: 'bollywood', label: 'Bollywood' },
  { id: 'south-indian', label: 'South Indian' },
  { id: 'english', label: 'English' },
  { id: 'hindi', label: 'Hindi' },
  { id: 'web-series', label: 'Web Series' },
  { id: '4k-1080p', label: '4K / 1080p' },
];

export const LANGUAGE_OPTIONS = [
  { id: 'hindi', label: 'Hindi' },
  { id: 'english', label: 'English' },
  { id: 'tamil', label: 'Tamil' },
  { id: 'telugu', label: 'Telugu' },
  { id: 'malayalam', label: 'Malayalam' },
  { id: 'dual-audio', label: 'Dual Audio' },
];

export const GENRE_OPTIONS = [
  { id: 'action', label: 'Action' },
  { id: 'thriller', label: 'Thriller' },
  { id: 'sci-fi', label: 'Sci-Fi' },
  { id: 'drama', label: 'Drama' },
  { id: 'horror', label: 'Horror' },
  { id: 'comedy', label: 'Comedy' },
];

export const YEAR_OPTIONS = [
  { id: 'all', label: 'Any Year' },
  { id: '2026', label: '2026' },
  { id: '2025', label: '2025' },
  { id: '2020s', label: '2020s' },
  { id: 'classic', label: 'Classic (< 2000)' },
];

export const QUALITY_OPTIONS: QualityOption[] = ['480p', '720p', '1080p', '4K'];

export const SORT_OPTIONS: { id: SortOption; label: string }[] = [
  { id: 'trending', label: 'Trending (Most Downloads)' },
  { id: 'latest-added', label: 'Latest Added' },
  { id: 'release-date', label: 'Release Date' },
  { id: 'rating', label: 'Rating' },
];

export const DEFAULT_FILTER_STATE: CatalogFilterState = {
  search: '',
  quickPill: 'all',
  languages: [],
  genres: [],
  year: 'all',
  qualities: [],
  sortBy: 'trending',
};
