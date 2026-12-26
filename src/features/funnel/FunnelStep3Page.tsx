import { AlertTriangle, Clock, HardDrive, Server } from 'lucide-react';
import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { AdSlot } from '../../components/AdSlot';
import { selectFunnelMirror } from '../../services/funnelService';
import { FunnelLayout } from './FunnelLayout';
import { useStepCountdown } from './useStepCountdown';

export function FunnelStep3Page() {
  const { token } = useParams<{ token: string }>();
  const navigate = useNavigate();
  const { secondsLeft, isWaiting } = useStepCountdown(3);
  const [loadingMirror, setLoadingMirror] = useState<0 | 1 | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleSelectMirror = async (mirrorIndex: 0 | 1) => {
    if (!token || isWaiting || loadingMirror !== null) return;
    setLoadingMirror(mirrorIndex);
    setError(null);
    try {
      const { token: nextToken } = await selectFunnelMirror(
        token,
        mirrorIndex,
      );
      navigate(`/dl/step-4/${encodeURIComponent(nextToken)}`);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Could not connect to server. Please start again.',
      );
      setLoadingMirror(null);
    }
  };

  if (!token) {
    return (
      <FunnelLayout
        step={3}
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
      step={3}
      title="Select Download Server"
      subtitle="Pick a server below to continue. If one server is busy, try the backup server."
    >
      <AdSlot slotId="step3-top-banner" variant="banner" className="mb-6" />

      {isWaiting && (
        <div className="mb-5 flex items-center justify-center gap-2 rounded-xl border border-white/10 bg-[#18181B] px-4 py-3 font-mono text-sm text-[#FAFAFA]">
          <Clock className="h-4 w-4 text-[#E11D48]" aria-hidden="true" />
          <span>
            {secondsLeft === null
              ? 'Checking servers...'
              : `Unlocking servers in ${secondsLeft}s...`}
          </span>
        </div>
      )}

      {error && (
        <div
          role="alert"
          className="mb-5 flex items-center gap-2 rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-300"
        >
          <AlertTriangle className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{error}</span>
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-2">
        <button
          type="button"
          disabled={isWaiting || loadingMirror !== null}
          onClick={() => handleSelectMirror(0)}
          className="flex flex-col items-start rounded-2xl border border-white/10 bg-[#18181B] p-5 text-left transition-colors hover:border-[#10B981] hover:bg-[#27272A] disabled:cursor-not-allowed disabled:opacity-50"
        >
          <div className="flex w-full items-center justify-between">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#10B981]/15 text-[#10B981]">
              <Server className="h-5 w-5" aria-hidden="true" />
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#10B981]/15 px-2.5 py-0.5 text-[11px] font-semibold text-[#10B981]">
              <span className="h-1.5 w-1.5 rounded-full bg-[#10B981]" />
              Online
            </span>
          </div>
          <h2 className="mt-4 text-base font-semibold text-[#FAFAFA]">
            Server 1 (Primary)
          </h2>
          <p className="mt-1 text-xs text-[#A1A1AA]">
            Fast primary download server.
          </p>
          <span className="mt-4 rounded-lg bg-[#10B981] px-3 py-1.5 text-xs font-semibold text-black">
            {loadingMirror === 0 ? 'Connecting...' : 'Select Server 1'}
          </span>
        </button>

        <button
          type="button"
          disabled={isWaiting || loadingMirror !== null}
          onClick={() => handleSelectMirror(1)}
          className="flex flex-col items-start rounded-2xl border border-white/10 bg-[#18181B] p-5 text-left transition-colors hover:border-[#3B82F6] hover:bg-[#27272A] disabled:cursor-not-allowed disabled:opacity-50"
        >
          <div className="flex w-full items-center justify-between">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#3B82F6]/15 text-[#3B82F6]">
              <HardDrive className="h-5 w-5" aria-hidden="true" />
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#10B981]/15 px-2.5 py-0.5 text-[11px] font-semibold text-[#10B981]">
              <span className="h-1.5 w-1.5 rounded-full bg-[#10B981]" />
              Online
            </span>
          </div>
          <h2 className="mt-4 text-base font-semibold text-[#FAFAFA]">
            Server 2 (Backup)
          </h2>
          <p className="mt-1 text-xs text-[#A1A1AA]">
            Backup mirror server for high-traffic titles.
          </p>
          <span className="mt-4 rounded-lg bg-[#3B82F6] px-3 py-1.5 text-xs font-semibold text-white">
            {loadingMirror === 1 ? 'Connecting...' : 'Select Server 2'}
          </span>
        </button>
      </div>

      <AdSlot
        slotId="step3-sticky-bottom"
        variant="sticky-bottom"
        className="mt-8"
      />
    </FunnelLayout>
  );
}
