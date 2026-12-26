import {
  AlertTriangle,
  BarChart3,
  CheckCircle2,
  Clock,
  Copy,
  Download,
  Edit,
  Flame,
  LogOut,
  Megaphone,
  MessageSquarePlus,
  Plus,
  Trash2,
  Upload,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { BrandLogo } from '../../components/BrandLogo';
import {
  createAdminMovie,
  deleteAdminMovie,
  deleteAdminRequest,
  fetchAdminAds,
  fetchAdminMovies,
  fetchAdminReports,
  fetchAdminRequests,
  fetchAdminSettings,
  importAdminCatalog,
  logoutAdmin,
  resolveAdminReport,
  updateAdminAds,
  updateAdminMovie,
  updateAdminSettings,
  type BrokenLinkReport,
} from '../../services/adminService';
import type {
  AdConfig,
  FunnelSettings,
  MovieRequest,
} from '../../types/funnel';
import type { Movie } from '../../types/movie';
import { MovieForm } from './MovieForm';

interface AdminDashboardProps {
  onLogout: () => void;
}

const BACKUP_KEY = 'movibunk_last_export';
const SEVEN_DAYS_MS = 7 * 24 * 60 * 60 * 1000;

export function AdminDashboard({ onLogout }: AdminDashboardProps) {
  const [movies, setMovies] = useState<Movie[]>([]);
  const [reports, setReports] = useState<BrokenLinkReport[]>([]);
  const [requests, setRequests] = useState<MovieRequest[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [editingMovie, setEditingMovie] = useState<Movie | null>(null);
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [lastExportMs, setLastExportMs] = useState<number>(() => {
    try {
      return Number(window.localStorage.getItem(BACKUP_KEY) ?? 0);
    } catch {
      return 0;
    }
  });
  const [timerSettings, setTimerSettings] = useState<FunnelSettings>({
    step1Seconds: 10,
    step2Seconds: 10,
    step3Seconds: 10,
    step4Seconds: 10,
    telegramUrl: '',
    whatsappUrl: '',
  });
  const [isSavingTimers, setIsSavingTimers] = useState(false);
  const [adConfig, setAdConfig] = useState<AdConfig>({
    popunderUrl: '',
    directLinkUrl: '',
    socialBarScriptUrl: '',
    popunderCooldownMinutes: 15,
  });
  const [isSavingAds, setIsSavingAds] = useState(false);
  const importInputRef = useRef<HTMLInputElement>(null);

  const loadMovies = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const [moviesData, settingsData, reportsData, adsData, requestsData] =
        await Promise.all([
          fetchAdminMovies(),
          fetchAdminSettings().catch(() => null),
          fetchAdminReports().catch(() => []),
          fetchAdminAds().catch(() => null),
          fetchAdminRequests().catch(() => []),
        ]);
      setMovies(moviesData);
      setReports(reportsData);
      setRequests(requestsData);
      if (settingsData) setTimerSettings(settingsData);
      if (adsData) setAdConfig(adsData);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load catalog');
    } finally {
      setIsLoading(false);
    }
  }, []);

  const totalDownloads = useMemo(
    () => movies.reduce((sum, m) => sum + (m.downloadCount || 0), 0),
    [movies],
  );

  const top3Downloaded = useMemo(
    () =>
      [...movies]
        .sort((a, b) => (b.downloadCount || 0) - (a.downloadCount || 0))
        .slice(0, 3),
    [movies],
  );

  const reportByMovieId = useMemo(
    () => new Map(reports.map((r) => [r.movieId, r])),
    [reports],
  );

  const needsBackupReminder =
    movies.length > 0 &&
    (!lastExportMs || Date.now() - lastExportMs > SEVEN_DAYS_MS);

  const handleSaveTimers = async (e: FormEvent) => {
    e.preventDefault();
    setIsSavingTimers(true);
    setError(null);
    try {
      const saved = await updateAdminSettings(timerSettings);
      setTimerSettings(saved);
      setToast('Download step timers updated (0 deploy credits used).');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save timers');
    } finally {
      setIsSavingTimers(false);
    }
  };

  const handleSaveAds = async (e: FormEvent) => {
    e.preventDefault();
    setIsSavingAds(true);
    setError(null);
    try {
      const saved = await updateAdminAds(adConfig);
      setAdConfig(saved);
      setToast('Ad monetization settings saved (0 deploy credits used).');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save ad settings');
    } finally {
      setIsSavingAds(false);
    }
  };

  useEffect(() => {
    void loadMovies();
  }, [loadMovies]);

  const handleSave = async (payload: Partial<Movie>) => {
    if (editingMovie?.id) {
      await updateAdminMovie(payload);
      setToast('Updated! Live on MoviBunk within ~60s (0 deploy credits used).');
    } else {
      await createAdminMovie(payload);
      setToast('Published! Live on MoviBunk within ~60s (0 deploy credits used).');
    }
    setIsFormOpen(false);
    setEditingMovie(null);
    await loadMovies();
  };

  const handleClone = (movie: Movie) => {
    setEditingMovie({
      ...movie,
      id: '',
      title: `${movie.title} (Copy)`,
      slug: `${movie.slug}-copy`,
    });
    setIsFormOpen(true);
  };

  const handleResolveReport = async (movieId: string) => {
    try {
      const next = await resolveAdminReport(movieId);
      setReports(next);
      setToast('Broken link report marked as resolved.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to resolve report');
    }
  };

  const handleDeleteRequest = async (id: string) => {
    try {
      const next = await deleteAdminRequest(id);
      setRequests(next);
      setToast('Movie request dismissed.');
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Failed to dismiss request',
      );
    }
  };

  const handleToggleTrending = async (movie: Movie) => {
    try {
      const nextTrending = !movie.isTrending;
      await updateAdminMovie({ ...movie, isTrending: nextTrending });
      setMovies((prev) =>
        prev.map((m) =>
          m.id === movie.id ? { ...m, isTrending: nextTrending } : m,
        ),
      );
      setToast(
        nextTrending
          ? `Added "${movie.title}" to Trending.`
          : `Removed "${movie.title}" from Trending.`,
      );
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Failed to toggle trending status',
      );
    }
  };

  const handleDelete = async (movie: Movie) => {
    await deleteAdminMovie(movie.id);
    setToast(`Deleted "${movie.title}".`);
    await loadMovies();
  };

  const handleExportJson = () => {
    const blob = new Blob([JSON.stringify(movies, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `movibunk-catalog-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    const now = Date.now();
    setLastExportMs(now);
    try {
      window.localStorage.setItem(BACKUP_KEY, String(now));
    } catch {
      // Ignore storage error
    }
  };

  const handleImportJson = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text) as unknown;
      if (!Array.isArray(parsed)) {
        throw new Error('JSON backup must be an array of movie objects');
      }
      const { count } = await importAdminCatalog(parsed as Partial<Movie>[]);
      setToast(`Imported ${count} movies successfully.`);
      await loadMovies();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Import failed');
    } finally {
      e.target.value = '';
    }
  };

  const handleLogoutClick = async () => {
    await logoutAdmin();
    onLogout();
  };

  const filtered = movies.filter((m) =>
    m.title.toLowerCase().includes(search.trim().toLowerCase()),
  );

  return (
    <div className="min-h-screen bg-[#09090B] bg-[radial-gradient(ellipse_at_top,_rgba(225,29,72,0.12),_transparent_55%)] text-[#FAFAFA]">
      <header className="border-b border-white/10 bg-[#18181B]/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-4">
          <Link to="/" className="flex items-center gap-2.5">
            <BrandLogo size="md" showText={false} />
            <div>
              <span className="text-base font-bold">MoviBunk Admin</span>
              <span className="ml-2 rounded-full bg-[#10B981]/15 px-2 py-0.5 text-[11px] font-semibold text-[#10B981]">
                Zero-Redeploy
              </span>
            </div>
          </Link>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleExportJson}
              className="flex items-center gap-1.5 rounded-xl border border-white/10 bg-[#27272A] px-3 py-2 text-xs font-medium hover:bg-zinc-700"
            >
              <Download className="h-3.5 w-3.5" aria-hidden="true" />
              Export Catalog JSON
            </button>
            <button
              type="button"
              onClick={() => importInputRef.current?.click()}
              className="flex items-center gap-1.5 rounded-xl border border-white/10 bg-[#27272A] px-3 py-2 text-xs font-medium hover:bg-zinc-700"
            >
              <Upload className="h-3.5 w-3.5" aria-hidden="true" />
              Import JSON
            </button>
            <input
              ref={importInputRef}
              type="file"
              accept="application/json"
              onChange={handleImportJson}
              className="hidden"
              aria-label="Import Catalog JSON file"
            />
            <button
              type="button"
              onClick={() => {
                setEditingMovie(null);
                setIsFormOpen(true);
              }}
              className="flex items-center gap-1.5 rounded-xl bg-[#E11D48] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#BE123C]"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              Add Movie
            </button>
            <button
              type="button"
              onClick={handleLogoutClick}
              aria-label="Logout"
              className="rounded-xl border border-white/10 p-2 text-[#A1A1AA] hover:text-[#FAFAFA]"
            >
              <LogOut className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl space-y-6 px-4 py-6">
        {toast && (
          <div className="rounded-xl border border-[#10B981]/30 bg-[#10B981]/10 px-4 py-3 text-sm text-[#10B981]">
            {toast}
          </div>
        )}
        {needsBackupReminder && (
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#F59E0B]/30 bg-[#F59E0B]/10 px-4 py-3 text-xs text-[#FAFAFA]">
            <span className="flex items-center gap-2">
              <AlertTriangle className="h-4 w-4 shrink-0 text-[#F59E0B]" aria-hidden="true" />
              It has been over 7 days since your last backup. Export a Catalog JSON copy to stay safe.
            </span>
            <button
              type="button"
              onClick={handleExportJson}
              className="rounded-lg bg-[#F59E0B] px-3 py-1 font-semibold text-black hover:bg-amber-400"
            >
              Export Now
            </button>
          </div>
        )}
        {error && (
          <div
            role="alert"
            className="rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-300"
          >
            {error}
          </div>
        )}

        {isFormOpen ? (
          <MovieForm
            initialMovie={editingMovie}
            existingSlugs={movies
              .filter((m) => m.id !== editingMovie?.id)
              .map((m) => m.slug)}
            onSave={handleSave}
            onCancel={() => {
              setIsFormOpen(false);
              setEditingMovie(null);
            }}
          />
        ) : (
          <div className="space-y-6">
            {/* Admin Analytics Summary Card */}
            <section
              aria-label="Analytics Summary"
              className="grid gap-3 sm:grid-cols-3"
            >
              <div className="rounded-2xl border border-white/10 bg-[#18181B] p-4">
                <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[#A1A1AA]">
                  <BarChart3 className="h-3.5 w-3.5 text-[#E11D48]" aria-hidden="true" />
                  Total Catalog Movies
                </p>
                <p className="mt-2 font-mono text-2xl font-bold text-[#FAFAFA]">
                  {movies.length}
                </p>
              </div>
              <div className="rounded-2xl border border-white/10 bg-[#18181B] p-4">
                <p className="text-xs font-semibold uppercase tracking-wider text-[#A1A1AA]">
                  Total Downloads
                </p>
                <p className="mt-2 font-mono text-2xl font-bold text-[#10B981]">
                  {totalDownloads}
                </p>
              </div>
              <div className="rounded-2xl border border-white/10 bg-[#18181B] p-4">
                <p className="text-xs font-semibold uppercase tracking-wider text-[#A1A1AA]">
                  Top 3 Most Downloaded
                </p>
                {top3Downloaded.length === 0 ? (
                  <p className="mt-2 text-xs text-[#A1A1AA]">No movies yet</p>
                ) : (
                  <ul className="mt-1.5 space-y-1 text-xs">
                    {top3Downloaded.map((m, idx) => (
                      <li
                        key={m.id}
                        className="flex items-center justify-between gap-2"
                      >
                        <span className="truncate text-[#FAFAFA]">
                          {idx + 1}. {m.title}
                        </span>
                        <span className="shrink-0 font-mono text-[#A1A1AA]">
                          {m.downloadCount}
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </section>

            {/* Download Step Timer Settings */}
            <form
              onSubmit={handleSaveTimers}
              className="rounded-2xl border border-white/10 bg-[#18181B] p-4 sm:p-5"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="flex items-center gap-2 text-sm font-semibold uppercase tracking-wider text-[#FAFAFA]">
                  <Clock className="h-4 w-4 text-[#E11D48]" aria-hidden="true" />
                  Download Step Timer Settings (Seconds)
                </h2>
                <button
                  type="submit"
                  disabled={isSavingTimers}
                  className="rounded-xl bg-[#27272A] px-3.5 py-1.5 text-xs font-semibold text-[#FAFAFA] transition-colors hover:bg-[#E11D48] disabled:opacity-60"
                >
                  {isSavingTimers ? 'Saving...' : 'Save Timers'}
                </button>
              </div>
              <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
                {(
                  [
                    ['step1Seconds', 'Step 1 (s)'],
                    ['step2Seconds', 'Step 2 (s)'],
                    ['step3Seconds', 'Step 3 (s)'],
                    ['step4Seconds', 'Step 4 (s)'],
                  ] as const
                ).map(([key, label]) => (
                  <div key={key}>
                    <label
                      htmlFor={`timer-${key}`}
                      className="mb-1 block text-xs text-[#A1A1AA]"
                    >
                      {label}
                    </label>
                    <input
                      id={`timer-${key}`}
                      type="number"
                      min={0}
                      max={60}
                      value={timerSettings[key]}
                      onChange={(e) =>
                        setTimerSettings((prev) => ({
                          ...prev,
                          [key]: Number(e.target.value),
                        }))
                      }
                      className="h-9 w-full rounded-xl border border-white/10 bg-[#27272A] px-3 font-mono text-xs text-[#FAFAFA] outline-none focus:border-[#E11D48]"
                    />
                  </div>
                ))}
              </div>
              <div className="mt-4 grid gap-3 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="community-telegram-url"
                    className="mb-1 block text-xs text-[#A1A1AA]"
                  >
                    Telegram Channel URL (Optional)
                  </label>
                  <input
                    id="community-telegram-url"
                    type="url"
                    value={timerSettings.telegramUrl ?? ''}
                    onChange={(e) =>
                      setTimerSettings((prev) => ({
                        ...prev,
                        telegramUrl: e.target.value,
                      }))
                    }
                    placeholder="https://t.me/yourchannel"
                    className="h-9 w-full rounded-xl border border-white/10 bg-[#27272A] px-3 font-mono text-xs text-[#FAFAFA] outline-none focus:border-[#E11D48]"
                  />
                </div>
                <div>
                  <label
                    htmlFor="community-whatsapp-url"
                    className="mb-1 block text-xs text-[#A1A1AA]"
                  >
                    WhatsApp Channel URL (Optional)
                  </label>
                  <input
                    id="community-whatsapp-url"
                    type="url"
                    value={timerSettings.whatsappUrl ?? ''}
                    onChange={(e) =>
                      setTimerSettings((prev) => ({
                        ...prev,
                        whatsappUrl: e.target.value,
                      }))
                    }
                    placeholder="https://whatsapp.com/channel/..."
                    className="h-9 w-full rounded-xl border border-white/10 bg-[#27272A] px-3 font-mono text-xs text-[#FAFAFA] outline-none focus:border-[#E11D48]"
                  />
                </div>
              </div>
            </form>

            {/* Ad Monetization Settings (Popunder, Social Bar & Direct Link) */}
            <form
              onSubmit={handleSaveAds}
              className="rounded-2xl border border-white/10 bg-[#18181B] p-4 sm:p-5"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="flex items-center gap-2 text-sm font-semibold uppercase tracking-wider text-[#FAFAFA]">
                  <Megaphone className="h-4 w-4 text-[#E11D48]" aria-hidden="true" />
                  Ad Monetization Settings (Zero-Redeploy)
                </h2>
                <button
                  type="submit"
                  disabled={isSavingAds}
                  className="rounded-xl bg-[#27272A] px-3.5 py-1.5 text-xs font-semibold text-[#FAFAFA] transition-colors hover:bg-[#E11D48] disabled:opacity-60"
                >
                  {isSavingAds ? 'Saving...' : 'Save Ad Settings'}
                </button>
              </div>
              <div className="mt-4 grid gap-3 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="ad-popunder-url"
                    className="mb-1 block text-xs text-[#A1A1AA]"
                  >
                    Popunder / OnClick URL (Adsterra / Monetag)
                  </label>
                  <input
                    id="ad-popunder-url"
                    type="url"
                    value={adConfig.popunderUrl}
                    onChange={(e) =>
                      setAdConfig((prev) => ({
                        ...prev,
                        popunderUrl: e.target.value,
                      }))
                    }
                    placeholder="https://..."
                    className="h-9 w-full rounded-xl border border-white/10 bg-[#27272A] px-3 font-mono text-xs text-[#FAFAFA] outline-none focus:border-[#E11D48]"
                  />
                </div>
                <div>
                  <label
                    htmlFor="ad-direct-link"
                    className="mb-1 block text-xs text-[#A1A1AA]"
                  >
                    Step 4 Direct Link / Smartlink URL
                  </label>
                  <input
                    id="ad-direct-link"
                    type="url"
                    value={adConfig.directLinkUrl}
                    onChange={(e) =>
                      setAdConfig((prev) => ({
                        ...prev,
                        directLinkUrl: e.target.value,
                      }))
                    }
                    placeholder="https://..."
                    className="h-9 w-full rounded-xl border border-white/10 bg-[#27272A] px-3 font-mono text-xs text-[#FAFAFA] outline-none focus:border-[#E11D48]"
                  />
                </div>
                <div>
                  <label
                    htmlFor="ad-social-bar"
                    className="mb-1 block text-xs text-[#A1A1AA]"
                  >
                    Social Bar / In-Page Push Script URL (.js)
                  </label>
                  <input
                    id="ad-social-bar"
                    type="url"
                    value={adConfig.socialBarScriptUrl}
                    onChange={(e) =>
                      setAdConfig((prev) => ({
                        ...prev,
                        socialBarScriptUrl: e.target.value,
                      }))
                    }
                    placeholder="https://.../invoke.js"
                    className="h-9 w-full rounded-xl border border-white/10 bg-[#27272A] px-3 font-mono text-xs text-[#FAFAFA] outline-none focus:border-[#E11D48]"
                  />
                </div>
                <div>
                  <label
                    htmlFor="ad-cooldown"
                    className="mb-1 block text-xs text-[#A1A1AA]"
                  >
                    Popunder Cooldown (Minutes)
                  </label>
                  <input
                    id="ad-cooldown"
                    type="number"
                    min={1}
                    max={1440}
                    value={adConfig.popunderCooldownMinutes}
                    onChange={(e) =>
                      setAdConfig((prev) => ({
                        ...prev,
                        popunderCooldownMinutes: Number(e.target.value),
                      }))
                    }
                    className="h-9 w-full rounded-xl border border-white/10 bg-[#27272A] px-3 font-mono text-xs text-[#FAFAFA] outline-none focus:border-[#E11D48]"
                  />
                </div>
              </div>
            </form>

            {/* User Movie Requests */}
            {requests.length > 0 && (
              <section
                aria-label="User Movie Requests"
                className="rounded-2xl border border-white/10 bg-[#18181B] p-4 sm:p-5"
              >
                <h2 className="flex items-center gap-2 text-sm font-semibold uppercase tracking-wider text-[#FAFAFA]">
                  <MessageSquarePlus
                    className="h-4 w-4 text-emerald-400"
                    aria-hidden="true"
                  />
                  Movie Requests ({requests.length})
                </h2>
                <ul className="mt-3 divide-y divide-white/5">
                  {requests.map((reqItem) => (
                    <li
                      key={reqItem.id}
                      className="flex flex-wrap items-center justify-between gap-2 py-2.5 text-xs"
                    >
                      <div>
                        <span className="font-semibold text-[#FAFAFA]">
                          {reqItem.title}
                        </span>
                        {reqItem.year && (
                          <span className="ml-2 font-mono text-[#A1A1AA]">
                            ({reqItem.year})
                          </span>
                        )}
                        {reqItem.language && (
                          <span className="ml-2 rounded-md bg-white/5 px-1.5 py-0.5 text-[11px] text-[#A1A1AA]">
                            {reqItem.language}
                          </span>
                        )}
                        {reqItem.notes && (
                          <p className="mt-0.5 text-[11px] text-[#A1A1AA]">
                            {reqItem.notes}
                          </p>
                        )}
                      </div>
                      <button
                        type="button"
                        onClick={() => handleDeleteRequest(reqItem.id)}
                        aria-label={`Dismiss request ${reqItem.title}`}
                        className="rounded-lg border border-white/10 px-2.5 py-1 text-[11px] font-medium text-[#A1A1AA] hover:border-red-500/40 hover:text-red-300"
                      >
                        Dismiss
                      </button>
                    </li>
                  ))}
                </ul>
              </section>
            )}

            <div className="flex flex-wrap items-center justify-between gap-3">
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Filter admin catalog..."
                aria-label="Filter admin catalog"
                className="h-10 w-full max-w-sm rounded-xl border border-white/10 bg-[#18181B] px-3 text-sm text-[#FAFAFA] outline-none focus:border-[#E11D48]"
              />
              <span className="font-mono text-xs text-[#A1A1AA]">
                {filtered.length} movies in Blobs
              </span>
            </div>

            {isLoading ? (
              <p className="py-8 text-center text-sm text-[#A1A1AA]">
                Loading catalog...
              </p>
            ) : filtered.length === 0 ? (
              <div className="rounded-2xl border border-white/10 bg-[#18181B] p-10 text-center text-sm text-[#A1A1AA]">
                No movies in catalog yet. Click <strong>Add Movie</strong> to
                publish your first title.
              </div>
            ) : (
              <div className="overflow-x-auto rounded-2xl border border-white/10 bg-[#18181B]">
                <table className="w-full text-left text-sm">
                  <thead className="border-b border-white/10 text-xs uppercase text-[#A1A1AA]">
                    <tr>
                      <th className="px-4 py-3">Title</th>
                      <th className="px-4 py-3">Year</th>
                      <th className="px-4 py-3">Qualities</th>
                      <th className="px-4 py-3">Downloads</th>
                      <th className="px-4 py-3 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/5">
                    {filtered.map((movie) => {
                      const report = reportByMovieId.get(movie.id);
                      return (
                        <tr key={movie.id} className="hover:bg-[#27272A]/40">
                          <td className="px-4 py-3 font-medium">
                            <div className="flex flex-wrap items-center gap-2">
                              <span>{movie.title}</span>
                              {report && (
                                <span className="inline-flex items-center gap-1 rounded-full bg-red-500/15 px-2 py-0.5 text-[10px] font-semibold text-red-400">
                                  Reported ({report.count})
                                </span>
                              )}
                            </div>
                            <div className="font-mono text-[11px] text-[#A1A1AA]">
                              /{movie.slug}
                            </div>
                          </td>
                          <td className="px-4 py-3 font-mono text-xs">
                            {movie.releaseYear}
                          </td>
                          <td className="px-4 py-3 font-mono text-xs">
                            {movie.downloads.map((d) => d.quality).join(', ')}
                          </td>
                          <td className="px-4 py-3 font-mono text-xs">
                            {movie.downloadCount}
                          </td>
                          <td className="px-4 py-3 text-right">
                            <div className="inline-flex gap-1">
                              {report && (
                                <button
                                  type="button"
                                  onClick={() => handleResolveReport(movie.id)}
                                  aria-label={`Resolve report for ${movie.title}`}
                                  title="Mark report resolved"
                                  className="rounded-lg p-1.5 text-[#10B981] hover:bg-[#10B981]/10"
                                >
                                  <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                                </button>
                              )}
                              <button
                                type="button"
                                onClick={() => handleToggleTrending(movie)}
                                aria-label={`Toggle trending for ${movie.title}`}
                                aria-pressed={Boolean(movie.isTrending)}
                                title={
                                  movie.isTrending
                                    ? 'Remove from Trending'
                                    : 'Mark as Trending'
                                }
                                className={`rounded-lg p-1.5 transition-colors ${
                                  movie.isTrending
                                    ? 'bg-[#E11D48]/15 text-[#E11D48]'
                                    : 'text-[#A1A1AA] hover:bg-[#27272A] hover:text-[#FAFAFA]'
                                }`}
                              >
                                <Flame className="h-4 w-4" aria-hidden="true" />
                              </button>
                              <button
                                type="button"
                                onClick={() => handleClone(movie)}
                                aria-label={`Clone ${movie.title}`}
                                title="Clone movie"
                                className="rounded-lg p-1.5 text-[#A1A1AA] hover:bg-[#27272A] hover:text-[#FAFAFA]"
                              >
                                <Copy className="h-4 w-4" aria-hidden="true" />
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  setEditingMovie(movie);
                                  setIsFormOpen(true);
                                }}
                                aria-label={`Edit ${movie.title}`}
                                className="rounded-lg p-1.5 text-[#A1A1AA] hover:bg-[#27272A] hover:text-[#FAFAFA]"
                              >
                                <Edit className="h-4 w-4" aria-hidden="true" />
                              </button>
                              <button
                                type="button"
                                onClick={() => handleDelete(movie)}
                                aria-label={`Delete ${movie.title}`}
                                className="rounded-lg p-1.5 text-red-400 hover:bg-red-500/10"
                              >
                                <Trash2 className="h-4 w-4" aria-hidden="true" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}
      </main>
    </div>
  );
}
