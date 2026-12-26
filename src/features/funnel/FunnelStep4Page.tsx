import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  Download,
  ExternalLink,
  Info,
} from 'lucide-react';
import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { AdSlot } from '../../components/AdSlot';
import { triggerPopunderOnce, useAdConfig } from '../../lib/adManager';
import { completeFunnel } from '../../services/funnelService';
import type { FunnelCompleteResponse } from '../../types/funnel';
import { FunnelLayout } from './FunnelLayout';
import { useStepCountdown } from './useStepCountdown';

export function FunnelStep4Page() {
  const { token } = useParams<{ token: string }>();
  const adConfig = useAdConfig();
  const { secondsLeft, isWaiting } = useStepCountdown(4);
  const [isLoading, setIsLoading] = useState(false);
  const [result, setResult] = useState<FunnelCompleteResponse | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleDownloadNow = async () => {
    if (!token || isWaiting || isLoading) return;
    if (adConfig.adsEnabled !== false) {
      triggerPopunderOnce(
        adConfig.popunderUrl,
        adConfig.popunderCooldownSeconds,
      );
    }
    setIsLoading(true);
    setError(null);
    try {
      const data = await completeFunnel(token);
      setResult(data);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Download link expired or invalid. Please restart from the movie page.',
      );
    } finally {
      setIsLoading(false);
    }
  };

  if (!token) {
    return (
      <FunnelLayout
        step={4}
        title="Invalid Link"
        subtitle="Please select a movie from the catalog to start your download."
      >
        <Link
          to="/"
          className="inline-block rounded-xl bg-[#E11D48] px-5 py-2.5 text-sm font-semibold text-white"
        >
          Return to Catalog
        </Link>
      </FunnelLayout>
    );
  }

  return (
    <FunnelLayout
      step={4}
      title="Your Download is Ready"
      subtitle="Click below to start downloading your file."
    >
      <AdSlot slotId="step4-top-banner" variant="banner" className="mb-6" />

      <div className="rounded-2xl border border-white/10 bg-[#18181B] p-6 text-center">
        {isWaiting && !result && (
          <div className="mb-4 flex items-center justify-center gap-2 font-mono text-sm text-[#FAFAFA]">
            <Clock className="h-4 w-4 text-[#E11D48]" aria-hidden="true" />
            <span>
              {secondsLeft === null
                ? 'Finalizing link...'
                : `Unlocking download button in ${secondsLeft}s...`}
            </span>
          </div>
        )}

        {error && (
          <div
            role="alert"
            className="mb-4 flex items-center justify-center gap-2 rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-300"
          >
            <AlertTriangle className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{error}</span>
          </div>
        )}

        {!result ? (
          <button
            type="button"
            disabled={isWaiting || isLoading}
            onClick={handleDownloadNow}
            className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#10B981] px-6 py-4 text-base font-bold text-black transition-colors hover:bg-emerald-400 disabled:cursor-not-allowed disabled:bg-[#27272A] disabled:text-[#A1A1AA]"
          >
            <Download className="h-5 w-5" aria-hidden="true" />
            {isLoading ? 'Generating Link...' : 'Download Now'}
          </button>
        ) : (
          <div className="space-y-4">
            <div className="flex items-center justify-center gap-2 text-[#10B981]">
              <CheckCircle2 className="h-5 w-5" aria-hidden="true" />
              <span className="text-sm font-semibold">
                {result.movieTitle} ({result.quality}) — {result.mirrorLabel}
              </span>
            </div>
            <a
              href={result.downloadUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#10B981] px-6 py-4 text-base font-bold text-black transition-colors hover:bg-emerald-400"
            >
              <ExternalLink className="h-5 w-5" aria-hidden="true" />
              Start File Download
            </a>
            {adConfig.adsEnabled !== false && adConfig.directLinkUrl && (
              <a
                href={adConfig.directLinkUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-white/15 bg-[#27272A] px-6 py-3 text-sm font-semibold text-[#FAFAFA] transition-colors hover:border-[#E11D48] hover:bg-zinc-700"
              >
                <ExternalLink className="h-4 w-4" aria-hidden="true" />
                Fast Mirror (Sponsored)
              </a>
            )}
          </div>
        )}

        {/* Generic Server Limit Tip (No storage provider mentioned) */}
        <div className="mt-6 flex items-start gap-3 rounded-xl border border-[#F59E0B]/30 bg-[#F59E0B]/10 p-4 text-left text-xs leading-relaxed text-[#FAFAFA]">
          <Info
            className="mt-0.5 h-4 w-4 shrink-0 text-[#F59E0B]"
            aria-hidden="true"
          />
          <p>
            <strong className="text-[#F59E0B]">Download limit reached?</strong>{' '}
            Try Backup Server 2, or save a copy to your cloud account and
            download from there.
          </p>
        </div>
      </div>

      <AdSlot slotId="step4-native" variant="native" className="mt-6" />
    </FunnelLayout>
  );
}
