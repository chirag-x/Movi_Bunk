import { Plus, Sparkles, Trash2, X } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import {
  GENRE_OPTIONS,
  LANGUAGE_OPTIONS,
  QUALITY_OPTIONS,
} from '../../lib/filterConstants';
import { fetchTmdbMovie } from '../../services/adminService';
import type {
  DownloadEntry,
  Movie,
  QualityOption,
  VideoFormat,
} from '../../types/movie';

interface MovieFormProps {
  initialMovie?: Movie | null;
  existingSlugs?: string[];
  onSave: (moviePayload: Partial<Movie>) => Promise<void>;
  onCancel: () => void;
}

function makeUniqueSlug(base: string, existingSlugs: string[]): string {
  if (!existingSlugs.includes(base)) return base;
  let counter = 2;
  while (existingSlugs.includes(`${base}-${counter}`)) {
    counter += 1;
  }
  return `${base}-${counter}`;
}

function toSlug(text: string): string {
  return text
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

const DEFAULT_DOWNLOAD: DownloadEntry = {
  quality: '1080p',
  size: '1.5 GB',
  format: 'MP4',
  mirrors: ['', ''],
};

export function MovieForm({
  initialMovie,
  existingSlugs = [],
  onSave,
  onCancel,
}: MovieFormProps) {
  const isEditing = Boolean(initialMovie?.id);
  const [tmdbId, setTmdbId] = useState('');
  const [isAutoFilling, setIsAutoFilling] = useState(false);
  const [autoFillNotice, setAutoFillNotice] = useState<string | null>(null);
  const [title, setTitle] = useState(initialMovie?.title ?? '');
  const [slug, setSlug] = useState(initialMovie?.slug ?? '');
  const [slugManuallyEdited, setSlugManuallyEdited] = useState(isEditing);
  const [releaseYear, setReleaseYear] = useState(
    initialMovie?.releaseYear ?? 2026,
  );
  const [rating, setRating] = useState(initialMovie?.rating ?? 7.5);
  const [runtimeMinutes, setRuntimeMinutes] = useState(
    initialMovie?.runtimeMinutes ?? 110,
  );
  const [director, setDirector] = useState(initialMovie?.director ?? '');
  const [castText, setCastText] = useState(
    initialMovie?.cast?.join(', ') ?? '',
  );
  const [synopsis, setSynopsis] = useState(initialMovie?.synopsis ?? '');
  const [categories, setCategories] = useState<string[]>(
    initialMovie?.categories ?? ['hollywood'],
  );
  const [languages, setLanguages] = useState<string[]>(
    initialMovie?.languages ?? ['english'],
  );
  const [isTrending, setIsTrending] = useState(
    initialMovie?.isTrending ?? false,
  );
  const [posterUrl, setPosterUrl] = useState(initialMovie?.posterUrl ?? '');
  const [backdropUrl, setBackdropUrl] = useState(
    initialMovie?.backdropUrl ?? '',
  );
  const [trailerUrl, setTrailerUrl] = useState(
    initialMovie?.trailerUrl ?? '',
  );
  const [screenshotsText, setScreenshotsText] = useState(
    initialMovie?.screenshots.join('\n') ?? '',
  );
  const [downloads, setDownloads] = useState<DownloadEntry[]>(
    initialMovie?.downloads.length
      ? initialMovie.downloads.map((d) => ({
          ...d,
          mirrors: [d.mirrors?.[0] ?? '', d.mirrors?.[1] ?? ''],
        }))
      : [DEFAULT_DOWNLOAD],
  );
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleTitleChange = (val: string) => {
    setTitle(val);
    if (!slugManuallyEdited) {
      setSlug(makeUniqueSlug(toSlug(`${val}-${releaseYear}`), existingSlugs));
    }
  };

  const handleTmdbAutofill = async () => {
    if (!tmdbId.trim() || isAutoFilling) return;
    setIsAutoFilling(true);
    setError(null);
    setAutoFillNotice(null);
    try {
      const data = await fetchTmdbMovie(tmdbId);
      setTitle(data.title);
      setReleaseYear(data.releaseYear);
      setRating(data.rating);
      setRuntimeMinutes(data.runtimeMinutes);
      if (data.synopsis) setSynopsis(data.synopsis);
      if (data.director) setDirector(data.director);
      if (data.cast.length > 0) setCastText(data.cast.join(', '));
      if (data.posterUrl) setPosterUrl(data.posterUrl);
      if (data.backdropUrl) setBackdropUrl(data.backdropUrl);
      if (data.trailerUrl) setTrailerUrl(data.trailerUrl);
      if (data.screenshots && data.screenshots.length > 0) {
        setScreenshotsText(data.screenshots.join('\n'));
      }
      if (data.categories.length > 0) setCategories(data.categories);
      if (data.languages.length > 0) setLanguages(data.languages);
      if (data.notice) setAutoFillNotice(data.notice);
      if (!slugManuallyEdited) {
        setSlug(
          makeUniqueSlug(
            toSlug(`${data.title}-${data.releaseYear}`),
            existingSlugs,
          ),
        );
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'TMDB auto-fill failed');
    } finally {
      setIsAutoFilling(false);
    }
  };

  const toggleItem = (list: string[], value: string, setter: (v: string[]) => void) => {
    setter(
      list.includes(value)
        ? list.filter((i) => i !== value)
        : [...list, value],
    );
  };

  const handleDownloadChange = (
    idx: number,
    patch: Partial<DownloadEntry>,
  ) => {
    setDownloads((prev) =>
      prev.map((item, i) => (i === idx ? { ...item, ...patch } : item)),
    );
  };

  const handleMirrorChange = (
    idx: number,
    mirrorIdx: 0 | 1,
    value: string,
  ) => {
    setDownloads((prev) =>
      prev.map((item, i) => {
        if (i !== idx) return item;
        const nextMirrors: [string, string] = [
          item.mirrors?.[0] ?? '',
          item.mirrors?.[1] ?? '',
        ];
        nextMirrors[mirrorIdx] = value;
        return { ...item, mirrors: nextMirrors };
      }),
    );
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    setError(null);
    try {
      const screenshots = screenshotsText
        .split('\n')
        .map((s) => s.trim())
        .filter(Boolean);

      await onSave({
        ...(initialMovie ? { id: initialMovie.id } : {}),
        title,
        slug,
        releaseYear: Number(releaseYear),
        rating: Number(rating),
        runtimeMinutes: Number(runtimeMinutes),
        director: director.trim() || undefined,
        cast: castText
          .split(',')
          .map((c) => c.trim())
          .filter(Boolean),
        synopsis,
        categories,
        languages,
        isTrending,
        posterUrl,
        backdropUrl: backdropUrl.trim() || posterUrl,
        trailerUrl: trailerUrl.trim() || undefined,
        screenshots,
        downloads,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save movie');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="space-y-6 rounded-2xl border border-white/10 bg-[#18181B] p-5 sm:p-6"
    >
      <div className="flex items-center justify-between border-b border-white/10 pb-4">
        <h2 className="text-lg font-bold">
          {isEditing ? `Edit: ${initialMovie?.title}` : 'Publish New Movie'}
        </h2>
        <button
          type="button"
          onClick={onCancel}
          aria-label="Cancel form"
          className="rounded-lg p-1.5 text-[#A1A1AA] hover:bg-[#27272A] hover:text-[#FAFAFA]"
        >
          <X className="h-5 w-5" aria-hidden="true" />
        </button>
      </div>

      {error && (
        <div
          role="alert"
          className="rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-300"
        >
          {error}
        </div>
      )}

      {/* IMDb / TMDB Auto-Fill Helper */}
      <div className="flex flex-wrap items-end gap-2 rounded-xl border border-white/10 bg-[#09090B]/60 p-3">
        <div className="min-w-[200px] flex-1">
          <label
            htmlFor="tmdb-id-input"
            className="mb-1 block text-xs font-semibold uppercase text-[#A1A1AA]"
          >
            IMDb / TMDB Auto-Fill (ID or URL)
          </label>
          <input
            id="tmdb-id-input"
            value={tmdbId}
            onChange={(e) => setTmdbId(e.target.value)}
            placeholder="e.g. tt1375666, IMDb URL, or TMDB ID 27205"
            className="h-9 w-full rounded-lg border border-white/10 bg-[#27272A] px-3 font-mono text-xs text-[#FAFAFA] outline-none focus:border-[#E11D48]"
          />
        </div>
        <button
          type="button"
          onClick={handleTmdbAutofill}
          disabled={isAutoFilling || !tmdbId.trim()}
          className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[#E11D48] px-3.5 text-xs font-semibold text-white hover:bg-[#BE123C] disabled:opacity-50"
        >
          <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
          {isAutoFilling ? 'Fetching...' : 'Auto-Fill'}
        </button>
        {autoFillNotice && (
          <p className="w-full text-xs text-[#F59E0B]">{autoFillNotice}</p>
        )}
      </div>

      {/* Identity */}
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label
            htmlFor="movie-title"
            className="mb-1 block text-xs font-semibold uppercase text-[#A1A1AA]"
          >
            Title *
          </label>
          <input
            id="movie-title"
            required
            value={title}
            onChange={(e) => handleTitleChange(e.target.value)}
            className="h-10 w-full rounded-xl border border-white/10 bg-[#27272A] px-3 text-sm text-[#FAFAFA] outline-none focus:border-[#E11D48]"
          />
        </div>
        <div>
          <label
            htmlFor="movie-slug"
            className="mb-1 block text-xs font-semibold uppercase text-[#A1A1AA]"
          >
            Slug (URL) *
          </label>
          <input
            id="movie-slug"
            required
            value={slug}
            onChange={(e) => {
              setSlugManuallyEdited(true);
              setSlug(e.target.value);
            }}
            className="h-10 w-full rounded-xl border border-white/10 bg-[#27272A] px-3 font-mono text-xs text-[#FAFAFA] outline-none focus:border-[#E11D48]"
          />
        </div>
        <div className="grid grid-cols-3 gap-2">
          <div>
            <label
              htmlFor="movie-year"
              className="mb-1 block text-xs font-semibold uppercase text-[#A1A1AA]"
            >
              Year
            </label>
            <input
              id="movie-year"
              type="number"
              required
              value={releaseYear}
              onChange={(e) => setReleaseYear(Number(e.target.value))}
              className="h-10 w-full rounded-xl border border-white/10 bg-[#27272A] px-3 text-sm text-[#FAFAFA]"
            />
          </div>
          <div>
            <label
              htmlFor="movie-rating"
              className="mb-1 block text-xs font-semibold uppercase text-[#A1A1AA]"
            >
              Rating
            </label>
            <input
              id="movie-rating"
              type="number"
              step="0.1"
              min="0"
              max="10"
              value={rating}
              onChange={(e) => setRating(Number(e.target.value))}
              className="h-10 w-full rounded-xl border border-white/10 bg-[#27272A] px-3 text-sm text-[#FAFAFA]"
            />
          </div>
          <div>
            <label
              htmlFor="movie-runtime"
              className="mb-1 block text-xs font-semibold uppercase text-[#A1A1AA]"
            >
              Mins
            </label>
            <input
              id="movie-runtime"
              type="number"
              value={runtimeMinutes}
              onChange={(e) => setRuntimeMinutes(Number(e.target.value))}
              className="h-10 w-full rounded-xl border border-white/10 bg-[#27272A] px-3 text-sm text-[#FAFAFA]"
            />
          </div>
        </div>
        <div className="flex items-end pb-2">
          <label className="flex cursor-pointer items-center gap-2 text-sm font-medium text-[#FAFAFA]">
            <input
              type="checkbox"
              checked={isTrending}
              onChange={(e) => setIsTrending(e.target.checked)}
              className="h-4 w-4 accent-[#E11D48]"
            />
            Mark as Trending
          </label>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label
            htmlFor="movie-director"
            className="mb-1 block text-xs font-semibold uppercase text-[#A1A1AA]"
          >
            Director
          </label>
          <input
            id="movie-director"
            value={director}
            onChange={(e) => setDirector(e.target.value)}
            className="h-10 w-full rounded-xl border border-white/10 bg-[#27272A] px-3 text-sm text-[#FAFAFA]"
          />
        </div>
        <div>
          <label
            htmlFor="movie-cast"
            className="mb-1 block text-xs font-semibold uppercase text-[#A1A1AA]"
          >
            Cast (comma separated)
          </label>
          <input
            id="movie-cast"
            value={castText}
            onChange={(e) => setCastText(e.target.value)}
            className="h-10 w-full rounded-xl border border-white/10 bg-[#27272A] px-3 text-sm text-[#FAFAFA]"
          />
        </div>
      </div>

      <div>
        <label
          htmlFor="movie-synopsis"
          className="mb-1 block text-xs font-semibold uppercase text-[#A1A1AA]"
        >
          Synopsis *
        </label>
        <textarea
          id="movie-synopsis"
          rows={3}
          required
          value={synopsis}
          onChange={(e) => setSynopsis(e.target.value)}
          className="w-full rounded-xl border border-white/10 bg-[#27272A] p-3 text-sm text-[#FAFAFA] outline-none focus:border-[#E11D48]"
        />
      </div>

      {/* Taxonomy */}
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <p className="mb-2 text-xs font-semibold uppercase text-[#A1A1AA]">
            Categories / Genres
          </p>
          <div className="flex flex-wrap gap-1.5">
            {[
              { id: 'hollywood', label: 'Hollywood' },
              { id: 'bollywood', label: 'Bollywood' },
              { id: 'south-indian', label: 'South Indian' },
              { id: 'web-series', label: 'Web Series' },
              ...GENRE_OPTIONS,
            ].map((opt) => {
              const active = categories.includes(opt.id);
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => toggleItem(categories, opt.id, setCategories)}
                  className={`rounded-lg px-2.5 py-1 text-xs font-medium ${
                    active
                      ? 'bg-[#E11D48] text-white'
                      : 'bg-[#27272A] text-[#A1A1AA]'
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
        </div>
        <div>
          <p className="mb-2 text-xs font-semibold uppercase text-[#A1A1AA]">
            Languages
          </p>
          <div className="flex flex-wrap gap-1.5">
            {LANGUAGE_OPTIONS.map((opt) => {
              const active = languages.includes(opt.id);
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => toggleItem(languages, opt.id, setLanguages)}
                  className={`rounded-lg px-2.5 py-1 text-xs font-medium ${
                    active
                      ? 'bg-[#E11D48] text-white'
                      : 'bg-[#27272A] text-[#A1A1AA]'
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* External Images + Live Previews */}
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label
            htmlFor="movie-poster"
            className="mb-1 block text-xs font-semibold uppercase text-[#A1A1AA]"
          >
            Poster URL (HTTPS ImgBB/Cloudinary) *
          </label>
          <input
            id="movie-poster"
            type="url"
            required
            value={posterUrl}
            onChange={(e) => setPosterUrl(e.target.value)}
            placeholder="https://i.ibb.co/..."
            className="h-10 w-full rounded-xl border border-white/10 bg-[#27272A] px-3 text-sm text-[#FAFAFA]"
          />
          {posterUrl.startsWith('https://') && (
            <img
              src={posterUrl}
              alt="Poster preview"
              className="mt-2 h-24 w-16 rounded-lg border border-white/10 object-cover bg-[#09090B]"
            />
          )}
        </div>
        <div>
          <label
            htmlFor="movie-backdrop"
            className="mb-1 block text-xs font-semibold uppercase text-[#A1A1AA]"
          >
            Backdrop URL (HTTPS)
          </label>
          <input
            id="movie-backdrop"
            type="url"
            value={backdropUrl}
            onChange={(e) => setBackdropUrl(e.target.value)}
            placeholder="https://i.ibb.co/..."
            className="h-10 w-full rounded-xl border border-white/10 bg-[#27272A] px-3 text-sm text-[#FAFAFA]"
          />
          {backdropUrl.startsWith('https://') && (
            <img
              src={backdropUrl}
              alt="Backdrop preview"
              className="mt-2 h-24 w-44 rounded-lg border border-white/10 object-cover bg-[#09090B]"
            />
          )}
        </div>
      </div>

      <div>
        <label
          htmlFor="movie-trailer"
          className="mb-1 block text-xs font-semibold uppercase text-[#A1A1AA]"
        >
          Official Trailer URL (Optional YouTube HTTPS Link)
        </label>
        <input
          id="movie-trailer"
          type="url"
          value={trailerUrl}
          onChange={(e) => setTrailerUrl(e.target.value)}
          placeholder="https://www.youtube.com/watch?v=..."
          className="h-10 w-full rounded-xl border border-white/10 bg-[#27272A] px-3 font-mono text-xs text-[#FAFAFA]"
        />
      </div>

      <div>
        <label
          htmlFor="movie-screenshots"
          className="mb-1 block text-xs font-semibold uppercase text-[#A1A1AA]"
        >
          Media &amp; Showcase Images (16:9 HTTPS URLs, one per line) *
        </label>
        <textarea
          id="movie-screenshots"
          rows={4}
          required
          value={screenshotsText}
          onChange={(e) => setScreenshotsText(e.target.value)}
          placeholder="https://i.ibb.co/frame1.jpg&#10;https://i.ibb.co/frame2.jpg"
          className="w-full rounded-xl border border-white/10 bg-[#27272A] p-3 font-mono text-xs text-[#FAFAFA]"
        />
        {screenshotsText.trim() && (
          <div className="mt-2 flex flex-wrap gap-2">
            {screenshotsText
              .split('\n')
              .map((s) => s.trim())
              .filter((s) => s.startsWith('https://'))
              .slice(0, 6)
              .map((src, i) => (
                <img
                  key={src + i}
                  src={src}
                  alt={`Screenshot preview ${i + 1}`}
                  className="h-14 w-24 rounded-lg border border-white/10 object-cover bg-[#09090B]"
                />
              ))}
          </div>
        )}
      </div>

      {/* Multi-Mirror Downloads */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <p className="text-xs font-semibold uppercase text-[#A1A1AA]">
            Download Quality &amp; Server Links
          </p>
          <button
            type="button"
            onClick={() =>
              setDownloads((prev) => [...prev, { ...DEFAULT_DOWNLOAD }])
            }
            className="flex items-center gap-1 rounded-lg bg-[#27272A] px-2.5 py-1 text-xs font-medium text-[#FAFAFA] hover:bg-zinc-700"
          >
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            Add Quality
          </button>
        </div>

        {downloads.map((dl, idx) => (
          <div
            key={idx}
            className="space-y-2 rounded-xl border border-white/10 bg-[#09090B]/60 p-3"
          >
            <div className="grid grid-cols-3 gap-2 sm:grid-cols-[1fr_1fr_1fr_auto]">
              <select
                aria-label={`Quality ${idx + 1}`}
                value={dl.quality}
                onChange={(e) =>
                  handleDownloadChange(idx, {
                    quality: e.target.value as QualityOption,
                  })
                }
                className="h-9 rounded-lg border border-white/10 bg-[#27272A] px-2 text-xs text-[#FAFAFA]"
              >
                {QUALITY_OPTIONS.map((q) => (
                  <option key={q} value={q}>
                    {q}
                  </option>
                ))}
              </select>
              <input
                aria-label={`Size ${idx + 1}`}
                value={dl.size}
                onChange={(e) =>
                  handleDownloadChange(idx, { size: e.target.value })
                }
                placeholder="1.5 GB"
                className="h-9 rounded-lg border border-white/10 bg-[#27272A] px-2 text-xs text-[#FAFAFA]"
              />
              <select
                aria-label={`Format ${idx + 1}`}
                value={dl.format}
                onChange={(e) =>
                  handleDownloadChange(idx, {
                    format: e.target.value as VideoFormat,
                  })
                }
                className="h-9 rounded-lg border border-white/10 bg-[#27272A] px-2 text-xs text-[#FAFAFA]"
              >
                <option value="MP4">MP4</option>
                <option value="MKV">MKV</option>
              </select>
              {downloads.length > 1 && (
                <button
                  type="button"
                  onClick={() =>
                    setDownloads((prev) => prev.filter((_, i) => i !== idx))
                  }
                  aria-label={`Remove quality ${idx + 1}`}
                  className="rounded-lg p-2 text-red-400 hover:bg-red-500/10"
                >
                  <Trash2 className="h-4 w-4" aria-hidden="true" />
                </button>
              )}
            </div>
            <input
              type="url"
              aria-label={`Server 1 Download Link ${idx + 1}`}
              value={dl.mirrors?.[0] ?? ''}
              onChange={(e) => handleMirrorChange(idx, 0, e.target.value)}
              placeholder="Server 1 Download Link (optional for testing, https://...)"
              className="h-9 w-full rounded-lg border border-white/10 bg-[#27272A] px-3 font-mono text-xs text-[#FAFAFA]"
            />
            <input
              type="url"
              aria-label={`Server 2 Backup Link ${idx + 1}`}
              value={dl.mirrors?.[1] ?? ''}
              onChange={(e) => handleMirrorChange(idx, 1, e.target.value)}
              placeholder="Server 2 Backup Link (optional)"
              className="h-9 w-full rounded-lg border border-white/10 bg-[#27272A] px-3 font-mono text-xs text-[#FAFAFA]"
            />
          </div>
        ))}
      </div>

      <div className="flex justify-end gap-3 pt-2">
        <button
          type="button"
          onClick={onCancel}
          className="rounded-xl border border-white/10 px-4 py-2 text-sm font-medium text-[#A1A1AA] hover:text-[#FAFAFA]"
        >
          Cancel
        </button>
        <button
          type="submit"
          disabled={isSaving}
          className="rounded-xl bg-[#E11D48] px-5 py-2 text-sm font-semibold text-white hover:bg-[#BE123C] disabled:opacity-60"
        >
          {isSaving
            ? 'Publishing...'
            : isEditing
              ? 'Save Changes'
              : 'Publish Movie'}
        </button>
      </div>
    </form>
  );
}
