import { useEffect } from 'react';
import type { Movie } from '../types/movie';

export interface PageSeoOptions {
  title: string;
  description?: string;
  canonicalUrl?: string;
  noIndex?: boolean;
  jsonLd?: unknown;
}

const DEFAULT_TITLE =
  'MoviBunk — Download Free HD & 4K Movies | Watch & Save Latest Movies Online';
const DEFAULT_ROBOTS =
  'index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1';

function upsertMeta(name: string, content: string): void {
  let el = document.querySelector<HTMLMetaElement>(`meta[name="${name}"]`);
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute('name', name);
    document.head.appendChild(el);
  }
  el.setAttribute('content', content);
}

function upsertCanonical(href: string): void {
  let el = document.querySelector<HTMLLinkElement>('link[rel="canonical"]');
  if (!el) {
    el = document.createElement('link');
    el.setAttribute('rel', 'canonical');
    document.head.appendChild(el);
  }
  el.setAttribute('href', href);
}

export function buildMovieJsonLd(
  movie: Movie,
  canonicalUrl: string,
  origin: string,
) {
  const movieSchema: Record<string, unknown> = {
    '@context': 'https://schema.org',
    '@type': 'Movie',
    name: movie.title,
    url: canonicalUrl,
    image: movie.backdropUrl || movie.posterUrl,
    description: movie.synopsis,
    datePublished: String(movie.releaseYear),
  };

  if (movie.runtimeMinutes > 0) {
    movieSchema.duration = `PT${movie.runtimeMinutes}M`;
  }
  if (movie.director) {
    movieSchema.director = { '@type': 'Person', name: movie.director };
  }
  if (movie.cast && movie.cast.length > 0) {
    movieSchema.actor = movie.cast
      .slice(0, 8)
      .map((name) => ({ '@type': 'Person', name }));
  }
  if (movie.categories.length > 0) {
    movieSchema.genre = movie.categories;
  }
  if (movie.languages.length > 0) {
    movieSchema.inLanguage = movie.languages;
  }
  if (movie.rating > 0) {
    movieSchema.aggregateRating = {
      '@type': 'AggregateRating',
      ratingValue: movie.rating.toFixed(1),
      bestRating: '10',
      worstRating: '1',
      ratingCount: Math.max(120, movie.downloadCount || 0),
    };
  }

  const breadcrumbSchema = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Home', item: `${origin}/` },
      {
        '@type': 'ListItem',
        position: 2,
        name: movie.title,
        item: canonicalUrl,
      },
    ],
  };

  return [movieSchema, breadcrumbSchema];
}

export function usePageSeo({
  title,
  description,
  canonicalUrl,
  noIndex = false,
  jsonLd,
}: PageSeoOptions): void {
  const jsonLdSerialized = jsonLd ? JSON.stringify(jsonLd) : null;

  useEffect(() => {
    document.title = title;
    upsertMeta('robots', noIndex ? 'noindex, nofollow' : DEFAULT_ROBOTS);

    if (description) {
      upsertMeta('description', description);
    }
    if (canonicalUrl) {
      upsertCanonical(canonicalUrl);
    }

    let scriptEl = document.querySelector<HTMLScriptElement>(
      'script[data-seo-ld="dynamic"]',
    );
    if (jsonLdSerialized) {
      if (!scriptEl) {
        scriptEl = document.createElement('script');
        scriptEl.type = 'application/ld+json';
        scriptEl.setAttribute('data-seo-ld', 'dynamic');
        document.head.appendChild(scriptEl);
      }
      scriptEl.textContent = jsonLdSerialized;
    } else if (scriptEl) {
      scriptEl.remove();
    }

    return () => {
      document.title = DEFAULT_TITLE;
      const existing = document.querySelector<HTMLScriptElement>(
        'script[data-seo-ld="dynamic"]',
      );
      if (existing) existing.remove();
    };
  }, [title, description, canonicalUrl, noIndex, jsonLdSerialized]);
}
