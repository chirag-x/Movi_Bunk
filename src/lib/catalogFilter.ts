import type { CatalogFilterState, Movie } from '../types/movie';

function matchesQuickPill(movie: Movie, pill: string): boolean {
  if (!pill || pill === 'all') return true;
  if (pill === 'trending') return movie.isTrending;
  if (pill === 'new-release') return movie.releaseYear >= 2024;
  if (pill === '4k-1080p') {
    return movie.downloads.some(
      (d) => d.quality === '4K' || d.quality === '1080p',
    );
  }
  if (pill === 'english' || pill === 'hindi') {
    return movie.languages.some((l) => l.toLowerCase() === pill);
  }
  return movie.categories.some((c) => c.toLowerCase() === pill);
}

function matchesYearFilter(releaseYear: number, yearFilter: string): boolean {
  if (!yearFilter || yearFilter === 'all') return true;
  if (yearFilter === '2026') return releaseYear === 2026;
  if (yearFilter === '2025') return releaseYear === 2025;
  if (yearFilter === '2020s') return releaseYear >= 2020 && releaseYear <= 2029;
  if (yearFilter === 'classic') return releaseYear < 2000;
  return String(releaseYear) === yearFilter;
}

export function filterAndSortMovies(
  movies: Movie[],
  filters: CatalogFilterState,
): Movie[] {
  const q = filters.search.trim().toLowerCase();

  const filtered = movies.filter((movie) => {
    if (q) {
      const haystack = [
        movie.title,
        movie.synopsis,
        movie.director ?? '',
        ...(movie.cast ?? []),
        ...movie.categories,
        ...movie.languages,
      ]
        .join(' ')
        .toLowerCase();
      if (!haystack.includes(q)) return false;
    }

    if (!matchesQuickPill(movie, filters.quickPill)) {
      return false;
    }

    if (filters.languages.length > 0) {
      const movieLangs = new Set(movie.languages.map((l) => l.toLowerCase()));
      const hasLang = filters.languages.some((l) =>
        movieLangs.has(l.toLowerCase()),
      );
      if (!hasLang) return false;
    }

    if (filters.genres.length > 0) {
      const movieCats = new Set(movie.categories.map((c) => c.toLowerCase()));
      const hasGenre = filters.genres.some((g) =>
        movieCats.has(g.toLowerCase()),
      );
      if (!hasGenre) return false;
    }

    if (!matchesYearFilter(movie.releaseYear, filters.year)) {
      return false;
    }

    if (filters.qualities.length > 0) {
      const movieQualities = new Set(movie.downloads.map((d) => d.quality));
      const hasQuality = filters.qualities.some((qual) =>
        movieQualities.has(qual),
      );
      if (!hasQuality) return false;
    }

    return true;
  });

  return [...filtered].sort((a, b) => {
    switch (filters.sortBy) {
      case 'trending': {
        if (a.isTrending !== b.isTrending) return a.isTrending ? -1 : 1;
        return b.downloadCount - a.downloadCount;
      }
      case 'latest-added':
        return (
          new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
        );
      case 'release-date':
        return b.releaseYear - a.releaseYear;
      case 'rating':
        return b.rating - a.rating;
    }
  });
}

export function countActiveFilters(filters: CatalogFilterState): number {
  let count = 0;
  if (filters.quickPill !== 'all') count += 1;
  count += filters.languages.length;
  count += filters.genres.length;
  if (filters.year !== 'all') count += 1;
  count += filters.qualities.length;
  return count;
}
