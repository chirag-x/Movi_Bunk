import { Download, Star } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import type { Movie } from '../types/movie';

const FALLBACK_POSTER =
  'https://placehold.co/400x600/18181b/a1a1aa?text=No+Poster';

interface PosterCardProps {
  movie: Movie;
}

function getLanguageBadge(languages: string[]): string {
  if (languages.some((l) => l.toLowerCase() === 'dual-audio')) {
    return 'Dual Audio';
  }
  if (languages.length >= 2) {
    return languages
      .slice(0, 2)
      .map((l) => l.slice(0, 3).toUpperCase())
      .join('/');
  }
  return languages[0]?.toUpperCase() ?? 'ENG';
}

export function PosterCard({ movie }: PosterCardProps) {
  const [imgSrc, setImgSrc] = useState(movie.posterUrl);
  const topQuality =
    movie.downloads[movie.downloads.length - 1]?.quality ?? 'HD';
  const langBadge = getLanguageBadge(movie.languages);

  return (
    <Link
      to={`/movie/${movie.slug}`}
      className="group flex flex-col focus:outline-none"
    >
      <div className="relative aspect-[2/3] w-full overflow-hidden rounded-xl border border-white/10 bg-[#18181B] transition-all duration-300 group-hover:border-[#E11D48]/60 group-hover:shadow-lg group-hover:shadow-[#E11D48]/10">
        <img
          src={imgSrc}
          alt={`${movie.title} (${movie.releaseYear}) poster`}
          loading="lazy"
          decoding="async"
          onError={() => setImgSrc(FALLBACK_POSTER)}
          className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
        />

        <span className="absolute left-2 top-2 rounded-md bg-black/75 px-2 py-0.5 font-mono text-[11px] font-semibold text-[#FAFAFA] backdrop-blur-sm">
          {topQuality}
        </span>

        <span className="absolute right-2 top-2 rounded-md bg-[#E11D48]/90 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-white backdrop-blur-sm">
          {langBadge}
        </span>

        <div className="pointer-events-none absolute inset-x-0 bottom-0 flex items-center justify-between bg-gradient-to-t from-black/90 via-black/50 to-transparent px-2.5 pb-2.5 pt-8 opacity-0 transition-opacity duration-200 group-hover:opacity-100">
          <span className="text-[11px] font-medium text-[#FAFAFA]">
            {movie.runtimeMinutes}m
          </span>
          <span className="inline-flex items-center gap-1 rounded-md bg-[#E11D48] px-2 py-0.5 text-[10px] font-semibold text-white">
            <Download className="h-2.5 w-2.5" aria-hidden="true" />
            Download
          </span>
        </div>
      </div>

      <div className="mt-2 space-y-0.5">
        <h3 className="line-clamp-2 text-sm font-medium leading-snug text-[#FAFAFA] transition-colors group-hover:text-[#E11D48]">
          {movie.title}
        </h3>
        <div className="flex items-center justify-between text-xs text-[#A1A1AA]">
          <span>{movie.releaseYear}</span>
          <span className="flex items-center gap-1">
            <Star
              className="h-3 w-3 fill-[#F59E0B] text-[#F59E0B]"
              aria-hidden="true"
            />
            {movie.rating.toFixed(1)}
          </span>
        </div>
      </div>
    </Link>
  );
}
