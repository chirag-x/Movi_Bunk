import { CheckCircle2, Film, X } from 'lucide-react';
import { useEffect, useState } from 'react';

interface RequestMovieModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export function RequestMovieModal({ isOpen, onClose }: RequestMovieModalProps) {
  const [title, setTitle] = useState('');
  const [year, setYear] = useState('');
  const [language, setLanguage] = useState('');
  const [notes, setNotes] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || isSubmitting) return;
    setIsSubmitting(true);
    setError(null);
    try {
      const res = await fetch('/api/request-movie', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: title.trim(),
          year: year.trim() || undefined,
          language: language.trim() || undefined,
          notes: notes.trim() || undefined,
        }),
      });
      if (!res.ok) {
        const data = (await res.json()) as { error?: string };
        throw new Error(data.error || 'Could not submit request');
      }
      setSubmitted(true);
      setTitle('');
      setYear('');
      setLanguage('');
      setNotes('');
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Failed to submit movie request.',
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleClose = () => {
    setSubmitted(false);
    setError(null);
    onClose();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="request-movie-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm"
      onClick={handleClose}
    >
      <div
        className="w-full max-w-md rounded-2xl border border-white/10 bg-[#18181B] p-6 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Film className="h-5 w-5 text-[#E11D48]" aria-hidden="true" />
            <h2 id="request-movie-title" className="text-lg font-bold">
              Request a Movie
            </h2>
          </div>
          <button
            type="button"
            onClick={handleClose}
            aria-label="Close request modal"
            className="rounded-lg p-1.5 text-[#A1A1AA] transition-colors hover:bg-white/10 hover:text-[#FAFAFA]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {submitted ? (
          <div className="space-y-4 py-4 text-center">
            <CheckCircle2
              className="mx-auto h-10 w-10 text-emerald-400"
              aria-hidden="true"
            />
            <div>
              <p className="text-base font-semibold text-[#FAFAFA]">
                Request Submitted!
              </p>
              <p className="mt-1 text-xs text-[#A1A1AA]">
                Our team will review your request and upload it soon.
              </p>
            </div>
            <button
              type="button"
              onClick={handleClose}
              className="w-full rounded-xl bg-[#E11D48] px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#BE123C]"
            >
              Done
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-3.5">
            {error && (
              <p
                role="alert"
                className="rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-2 text-xs text-red-200"
              >
                {error}
              </p>
            )}
            <div>
              <label
                htmlFor="req-movie-title"
                className="mb-1 block text-xs font-medium text-[#A1A1AA]"
              >
                Movie / Series Title *
              </label>
              <input
                id="req-movie-title"
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Interstellar"
                className="w-full rounded-xl border border-white/10 bg-[#09090B] px-3 py-2 text-sm text-[#FAFAFA] outline-none focus:border-[#E11D48]"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label
                  htmlFor="req-movie-year"
                  className="mb-1 block text-xs font-medium text-[#A1A1AA]"
                >
                  Release Year
                </label>
                <input
                  id="req-movie-year"
                  type="text"
                  value={year}
                  onChange={(e) => setYear(e.target.value)}
                  placeholder="2014"
                  className="w-full rounded-xl border border-white/10 bg-[#09090B] px-3 py-2 text-sm text-[#FAFAFA] outline-none focus:border-[#E11D48]"
                />
              </div>
              <div>
                <label
                  htmlFor="req-movie-lang"
                  className="mb-1 block text-xs font-medium text-[#A1A1AA]"
                >
                  Language
                </label>
                <input
                  id="req-movie-lang"
                  type="text"
                  value={language}
                  onChange={(e) => setLanguage(e.target.value)}
                  placeholder="Hindi / English"
                  className="w-full rounded-xl border border-white/10 bg-[#09090B] px-3 py-2 text-sm text-[#FAFAFA] outline-none focus:border-[#E11D48]"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="req-movie-notes"
                className="mb-1 block text-xs font-medium text-[#A1A1AA]"
              >
                Preferred Quality / Notes (optional)
              </label>
              <textarea
                id="req-movie-notes"
                rows={2}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="1080p Dual Audio..."
                className="w-full rounded-xl border border-white/10 bg-[#09090B] px-3 py-2 text-sm text-[#FAFAFA] outline-none focus:border-[#E11D48]"
              />
            </div>

            <button
              type="submit"
              disabled={isSubmitting || !title.trim()}
              className="w-full rounded-xl bg-[#E11D48] px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#BE123C] disabled:opacity-50"
            >
              {isSubmitting ? 'Submitting...' : 'Submit Request'}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
