import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  Copy,
  Download,
  Edit,
  LogOut,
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
  fetchAdminMovies,
  fetchAdminReports,
  fetchAdminSettings,
  importAdminCatalog,
  logoutAdmin,
  resolveAdminReport,
  updateAdminMovie,
  updateAdminSettings,
  type BrokenLinkReport,
} from '../../services/adminService';
import type { FunnelSettings } from '../../types/funnel';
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
  });
  const [isSavingTimers, setIsSavingTimers] = useState(false);
  const importInputRef = useRef<HTMLInputElement>(null);

  const loadMovies = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const [moviesData, settingsData, reportsData] = await Promise.all([
        fetchAdminMovies(),
        fetchAdminSettings().catch(() => null),
        fetchAdminReports().catch(() => []),
      ]);
      setMovies(moviesData);
      setReports(reportsData);
      if (settingsData) setTimerSettings(settingsData);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load catalog');
    } finally {
      setIsLoading(false);
    }
  }, []);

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
    const next = await resolveAdminReport(movieId);
    setReports(next);
    setToast('Broken link alert resolved.');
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
            </form>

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
