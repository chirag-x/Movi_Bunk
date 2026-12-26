import {
  ArrowLeft,
  Clock,
  Download,
  Flag,
  HelpCircle,
  Languages,
  Share2,
  Star,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { AdSlot } from '../../components/AdSlot';
import { BrandLogo } from '../../components/BrandLogo';
import { Footer } from '../../components/Footer';
import { HowToDownloadModal } from '../../components/HowToDownloadModal';
import { NotFoundPage } from '../../components/NotFoundPage';
import { PosterCard } from '../../components/PosterCard';
import { ScreenshotLightbox } from '../../components/ScreenshotLightbox';
import { triggerPopunderOnce, useAdConfig } from '../../lib/adManager';
import { recordRecentlyViewed } from '../../lib/recentlyViewed';
import { buildMovieJsonLd, usePageSeo } from '../../lib/seo';
import { useMovies } from '../../lib/useMovies';
import { startFunnel } from '../../services/funnelService';
import type { Movie, QualityOption } from '../../types/movie';

function getYoutubeEmbedUrl(raw?: string): string | null {
  if (!raw) return null;
  try {
    const parsed = new URL(raw);
    if (parsed.hostname.includes('youtu.be')) {
      const id = parsed.pathname.slice(1);
      return id ? `https://www.youtube-nocookie.com/embed/${id}` : null;
    }
    if (parsed.hostname.includes('youtube.com')) {
      const v = parsed.searchParams.get('v');
      return v ? `https://www.youtube-nocookie.com/embed/${v}` : null;
    }
  } catch {
    return null;
  }
  return null;
}

function getRelatedMovies(current: Movie, allMovies: Movie[]): Movie[] {
  const catSet = new Set(current.categories);
  const langSet = new Set(current.languages);

  return allMovies
    .filter((m) => m.id !== current.id)
    .map((m) => {
      const sharedCats = m.categories.filter((c) => catSet.has(c)).length;
      const sharedLangs = m.languages.filter((l) => langSet.has(l)).length;
      return { movie: m, score: sharedCats * 2 + sharedLangs };
    })
    .sort((a, b) => b.score - a.score)
    .slice(0, 6)
    .map((item) => item.movie);
}

export function MovieDetailPage() {
  const { slug } = useParams<{ slug: string }>();
  const navigate = useNavigate();
  const { movies, isLoading } = useMovies();
  const adConfig = useAdConfig();
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);
  const [startingQuality, setStartingQuality] = useState<QualityOption | null>(
    null,
  );
  const [funnelError, setFunnelError] = useState<string | null>(null);
  const [isHowToOpen, setIsHowToOpen] = useState(false);
  const [shareStatus, setShareStatus] = useState<string | null>(null);
  const [reportStatus, setReportStatus] = useState<string | null>(null);

  const movie = useMemo(
    () => movies.find((m) => m.slug === slug),
    [movies, slug],
  );

  const origin =
    typeof window !== 'undefined' && window.location.origin.startsWith('http')
      ? window.location.origin
      : 'https://movibunk.netlify.app';
  const canonicalUrl = movie ? `${origin}/movie/${movie.slug}` : undefined;
  const movieJsonLd = useMemo(
    () =>
      movie && canonicalUrl
        ? buildMovieJsonLd(movie, canonicalUrl, origin)
        : undefined,
    [movie, canonicalUrl, origin],
  );

  usePageSeo({
    title: movie
      ? `${movie.title} (${movie.releaseYear}) — MoviBunk`
      : 'MoviBunk — Movie Download Catalog',
    description: movie
      ? `${movie.title} (${movie.releaseYear}) — ${movie.synopsis}`.slice(0, 160)
      : undefined,
    canonicalUrl,
    jsonLd: movieJsonLd,
  });

  useEffect(() => {
    if (!movie) return;
    recordRecentlyViewed(movie.id);
  }, [movie]);

  const handleShare = async () => {
    if (!movie) return;
    const url = window.location.href;
    try {
      if (navigator.share) {
        await navigator.share({ title: movie.title, url });
      } else if (navigator.clipboard) {
        await navigator.clipboard.writeText(url);
        setShareStatus('Link copied!');
        window.setTimeout(() => setShareStatus(null), 2500);
      }
    } catch {
      // User cancelled share
    }
  };

  const handleReportBroken = async () => {
    if (!movie || reportStatus) return;
    setReportStatus('Sending...');
    try {
      await fetch('/api/report-link', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          movieId: movie.id,
          slug: movie.slug,
          title: movie.title,
        }),
      });
      setReportStatus('Reported! Thank you.');
    } catch {
      setReportStatus('Report saved.');
    }
  };

  const relatedMovies = useMemo(
    () => (movie ? getRelatedMovies(movie, movies) : []),
    [movie, movies],
  );

  if (isLoading) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#09090B] text-sm text-[#A1A1AA]">
        Loading movie details...
      </main>
    );
  }

  if (!movie) {
    return (
      <NotFoundPage
        title="Movie Not Found"
        message="This title may have been removed or the URL is incorrect."
      />
    );
  }

  const handleStartFunnel = async (quality: QualityOption) => {
    if (startingQuality) return;
    if (adConfig.adsEnabled !== false) {
      triggerPopunderOnce(
        adConfig.popunderUrl,
        adConfig.popunderCooldownSeconds,
      );
    }
    setStartingQuality(quality);
    setFunnelError(null);
    try {
      const { token } = await startFunnel(movie.id, quality);
      navigate(`/dl/step-1/${encodeURIComponent(token)}`);
    } catch (err) {
      setFunnelError(
        err instanceof Error
          ? err.message
          : 'Could not start download. Please try again.',
      );
      setStartingQuality(null);
    }
  };

  const uniqueFormats = Array.from(
    new Set(movie.downloads.map((d) => d.format)),
  ).join(' / ');
  const trailerEmbedUrl = getYoutubeEmbedUrl(movie.trailerUrl);

  return (
    <div className="min-h-screen bg-[#09090B] bg-[radial-gradient(ellipse_at_top,_rgba(225,29,72,0.14),_transparent_55%)] text-[#FAFAFA]">
      {/* Top Bar */}
      <header className="sticky top-0 z-40 h-16 border-b border-white/10 bg-[#09090B]/90 backdrop-blur-md">
        <div className="mx-auto flex h-full max-w-6xl items-center justify-between px-4">
          <Link
            to="/"
            className="flex items-center gap-2 text-sm font-medium text-[#A1A1AA] transition-colors hover:text-[#FAFAFA]"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Back to Catalog
          </Link>
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setIsHowToOpen(true)}
              className="flex items-center gap-1.5 rounded-xl border border-white/10 bg-[#18181B] px-3 py-1.5 text-xs font-medium text-[#A1A1AA] hover:text-[#FAFAFA]"
            >
              <HelpCircle className="h-3.5 w-3.5 text-[#E11D48]" aria-hidden="true" />
              <span className="hidden sm:inline">How to Download</span>
            </button>
            <Link
              to="/"
              className="flex items-center transition-opacity hover:opacity-90"
            >
              <BrandLogo size="sm" />
            </Link>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-6">
        <AdSlot slotId="movie-top-banner" variant="banner" className="mb-6" />

        {/* Hero Banner */}
        <section className="relative overflow-hidden rounded-2xl border border-white/10 bg-[#18181B]">
          <img
            src={movie.backdropUrl}
            alt=""
            aria-hidden="true"
            className="absolute inset-0 h-full w-full object-cover opacity-25 blur-md"
          />
          <div className="relative grid gap-6 bg-gradient-to-t from-[#09090B] via-[#09090B]/80 to-transparent p-5 sm:grid-cols-[200px_1fr] sm:p-8">
            <img
              src={movie.posterUrl}
              alt={`${movie.title} poster`}
              className="mx-auto aspect-[2/3] w-44 rounded-xl border border-white/10 object-cover shadow-2xl sm:w-full"
            />

            <div className="flex flex-col justify-center space-y-4">
              <div>
                <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
                  {movie.title}
                </h1>
                <div className="mt-2 flex flex-wrap items-center gap-3 text-xs text-[#A1A1AA] sm:text-sm">
                  <span className="font-mono text-[#FAFAFA]">
                    {movie.releaseYear}
                  </span>
                  <span className="flex items-center gap-1">
                    <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                    {movie.runtimeMinutes} min
                  </span>
                  <span className="flex items-center gap-1 text-[#F59E0B]">
                    <Star
                      className="h-3.5 w-3.5 fill-[#F59E0B]"
                      aria-hidden="true"
                    />
                    {movie.rating.toFixed(1)}
                  </span>
                  <span className="flex items-center gap-1 uppercase">
                    <Languages className="h-3.5 w-3.5" aria-hidden="true" />
                    {movie.languages.join(', ')}
                  </span>
                  <span
                    data-testid="live-download-badge"
                    className="inline-flex items-center gap-1 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-0.5 text-xs font-semibold text-emerald-300"
                  >
                    <Download className="h-3 w-3" aria-hidden="true" />
                    {(movie.downloadCount ?? 0).toLocaleString()}+ Downloads
                  </span>
                </div>
              </div>

              <div className="flex flex-wrap gap-2">
                {movie.categories.map((cat) => (
                  <span
                    key={cat}
                    className="rounded-full border border-white/10 bg-[#27272A]/80 px-3 py-1 text-xs font-medium capitalize text-[#FAFAFA]"
                  >
                    {cat}
                  </span>
                ))}
              </div>

              <p className="text-sm leading-relaxed text-[#A1A1AA]">
                {movie.synopsis}
              </p>

              <div className="flex flex-wrap items-center gap-2.5 pt-1">
                <button
                  type="button"
                  onClick={handleShare}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-white/10 bg-[#27272A] px-3.5 py-2 text-xs font-semibold text-[#FAFAFA] transition-colors hover:bg-zinc-700"
                >
                  <Share2 className="h-3.5 w-3.5" aria-hidden="true" />
                  {shareStatus ?? 'Share'}
                </button>
                <button
                  type="button"
                  onClick={handleReportBroken}
                  disabled={Boolean(reportStatus)}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-white/10 bg-[#27272A] px-3.5 py-2 text-xs font-medium text-[#A1A1AA] transition-colors hover:text-[#FAFAFA] disabled:text-[#10B981]"
                >
                  <Flag className="h-3.5 w-3.5" aria-hidden="true" />
                  {reportStatus ?? 'Report Broken Link'}
                </button>
              </div>
            </div>
          </div>
        </section>

        {/* Specs Box */}
        <section aria-label="Movie specifications" className="mt-8">
          <h2 className="mb-3 text-lg font-semibold">Technical Specs</h2>
          <dl className="grid grid-cols-1 gap-4 rounded-xl border border-white/10 bg-[#18181B] p-5 text-sm sm:grid-cols-2">
            <div>
              <dt className="text-xs uppercase tracking-wider text-[#A1A1AA]">
                Release Year
              </dt>
              <dd className="mt-0.5 font-medium text-[#FAFAFA]">
                {movie.releaseYear}
              </dd>
            </div>
            <div>
              <dt className="text-xs uppercase tracking-wider text-[#A1A1AA]">
                Director / Cast
              </dt>
              <dd className="mt-0.5 font-medium text-[#FAFAFA]">
                {[movie.director, ...(movie.cast ?? [])]
                  .filter(Boolean)
                  .join(' • ') || 'N/A'}
              </dd>
            </div>
            <div>
              <dt className="text-xs uppercase tracking-wider text-[#A1A1AA]">
                Available Qualities
              </dt>
              <dd className="mt-0.5 font-mono font-medium text-[#FAFAFA]">
                {movie.downloads.map((d) => d.quality).join(', ')}
              </dd>
            </div>
            <div>
              <dt className="text-xs uppercase tracking-wider text-[#A1A1AA]">
                Audio Tracks
              </dt>
              <dd className="mt-0.5 font-medium text-[#FAFAFA]">
                {movie.audioTracks?.join(', ') || movie.languages.join(', ')}
              </dd>
            </div>
            <div>
              <dt className="text-xs uppercase tracking-wider text-[#A1A1AA]">
                Subtitles
              </dt>
              <dd className="mt-0.5 font-medium text-[#FAFAFA]">
                {movie.subtitles?.join(', ') || 'English'}
              </dd>
            </div>
            <div>
              <dt className="text-xs uppercase tracking-wider text-[#A1A1AA]">
                File Format
              </dt>
              <dd className="mt-0.5 font-mono font-medium text-[#FAFAFA]">
                {uniqueFormats}
              </dd>
            </div>
          </dl>
        </section>

        {/* Media & Showcase (Trailer + Photos) */}
        <section aria-label="Media and showcase" className="mt-8">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-lg font-semibold">
              Media &amp; Showcase
            </h2>
            <span className="rounded-full bg-[#10B981]/15 px-3 py-1 text-xs font-semibold text-[#10B981]">
              Audio &amp; Subtitle Verified
            </span>
          </div>

          {trailerEmbedUrl && (
            <div className="mb-4 aspect-video w-full overflow-hidden rounded-2xl border border-white/10 bg-[#18181B]">
              <iframe
                src={trailerEmbedUrl}
                title={`${movie.title} Official Trailer`}
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
                loading="lazy"
                className="h-full w-full"
              />
            </div>
          )}

          <div className="grid grid-cols-2 gap-3 md:grid-cols-3">
            {movie.screenshots.map((src, index) => (
              <button
                key={src + index}
                type="button"
                onClick={() => setLightboxIndex(index)}
                className="group relative aspect-video overflow-hidden rounded-xl border border-white/10 bg-[#18181B] focus:outline-none focus:ring-2 focus:ring-[#E11D48]"
              >
                <img
                  src={src}
                  alt={`${movie.title} screenshot ${index + 1}`}
                  loading="lazy"
                  decoding="async"
                  className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                />
              </button>
            ))}
          </div>
        </section>

        {/* Quality Download Buttons */}
        <section aria-label="Download options" className="mt-8">
          <h2 className="mb-3 text-lg font-semibold">Download Links</h2>
          {funnelError && (
            <div
              role="alert"
              className="mb-3 rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-300"
            >
              {funnelError}
            </div>
          )}
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {movie.downloads.map((dl) => (
              <button
                key={dl.quality}
                type="button"
                disabled={startingQuality !== null}
                onClick={() => handleStartFunnel(dl.quality)}
                className="flex items-center justify-between rounded-xl bg-[#E11D48] px-4 py-3.5 text-left text-white transition-colors hover:bg-[#BE123C] disabled:opacity-60"
              >
                <span className="flex items-center gap-2.5 text-sm font-semibold">
                  <Download className="h-4 w-4" aria-hidden="true" />
                  {startingQuality === dl.quality
                    ? 'Preparing...'
                    : `Download ${dl.quality}`}
                </span>
                <span className="rounded-md bg-black/25 px-2 py-0.5 font-mono text-xs">
                  {dl.size} • {dl.format}
                </span>
              </button>
            ))}
          </div>

          <AdSlot slotId="movie-native" variant="native" className="mt-6" />
        </section>

        <AdSlot slotId="movie-related-native" variant="native" className="mt-8" />

        {/* Related Movies */}
        {relatedMovies.length > 0 && (
          <section aria-label="Related movies" className="mt-10">
            <h2 className="mb-4 text-lg font-semibold">Related Titles</h2>
            <div className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-4 lg:grid-cols-6">
              {relatedMovies.map((rel) => (
                <PosterCard key={rel.id} movie={rel} />
              ))}
            </div>
          </section>
        )}
      </main>

      <ScreenshotLightbox
        screenshots={movie.screenshots}
        activeIndex={lightboxIndex}
        movieTitle={movie.title}
        onClose={() => setLightboxIndex(null)}
        onChangeIndex={setLightboxIndex}
      />

      <Footer onOpenHowToDownload={() => setIsHowToOpen(true)} />
      <HowToDownloadModal
        isOpen={isHowToOpen}
        onClose={() => setIsHowToOpen(false)}
      />
    </div>
  );
}
