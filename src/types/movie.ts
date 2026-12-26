export type QualityOption = '480p' | '720p' | '1080p' | '4K';

export type VideoFormat = 'MP4' | 'MKV';

export interface DownloadEntry {
  quality: QualityOption;
  size: string;
  format: VideoFormat;
  /**
   * Drive mirror URLs [Drive A, Drive B].
   * Stripped from public GET /api/movies responses; only used server-side and in /admin.
   */
  mirrors?: [string, string];
}

export interface Movie {
  id: string;
  title: string;
  slug: string;
  releaseYear: number;
  rating: number;
  runtimeMinutes: number;
  synopsis: string;
  director?: string;
  cast?: string[];
  audioTracks?: string[];
  subtitles?: string[];
  categories: string[];
  languages: string[];
  isTrending: boolean;
  posterUrl: string;
  backdropUrl: string;
  trailerUrl?: string;
  screenshots: string[];
  downloads: DownloadEntry[];
  downloadCount: number;
  createdAt: string;
}

export type SortOption = 'trending' | 'latest-added' | 'release-date' | 'rating';

export interface CatalogFilterState {
  search: string;
  quickPill: string;
  languages: string[];
  genres: string[];
  year: string;
  qualities: QualityOption[];
  sortBy: SortOption;
}
