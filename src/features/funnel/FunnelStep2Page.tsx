import { AlertTriangle, ArrowRight, Clock } from 'lucide-react';
import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { AdSlot } from '../../components/AdSlot';
import { advanceFunnelStep } from '../../services/funnelService';
import { FunnelLayout } from './FunnelLayout';
import { useStepCountdown } from './useStepCountdown';

export function FunnelStep2Page() {
  const { token } = useParams<{ token: string }>();
  const navigate = useNavigate();
  const { secondsLeft, isWaiting } = useStepCountdown(2);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleContinue = async () => {
    if (!token || isWaiting || isSubmitting) return;
    setIsSubmitting(true);
    setError(null);
    try {
      const { token: nextToken } = await advanceFunnelStep(token, 3);
      navigate(`/dl/step-3/${encodeURIComponent(nextToken)}`);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Failed to continue. Please start again.',
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!token) {
    return (
      <FunnelLayout
        step={2}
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
      step={2}
      title="Preparing Your File..."
      subtitle="Checking available high-speed download servers for your file."
    >
      <AdSlot slotId="step2-top-banner" variant="banner" className="mb-6" />

      <div className="rounded-2xl border border-white/10 bg-[#18181B] p-6 text-center">
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full border border-[#E11D48]/30 bg-[#E11D48]/10 text-[#E11D48]">
          <Clock className="h-7 w-7" aria-hidden="true" />
        </div>

        <p className="mt-4 font-mono text-lg font-semibold text-[#FAFAFA]">
          {secondsLeft === null
            ? 'Preparing your file...'
            : secondsLeft > 0
              ? `Preparing your file... ${secondsLeft}s`
              : 'Ready to choose server'}
        </p>

        {error && (
          <div
            role="alert"
            className="mt-4 flex items-center justify-center gap-2 rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-300"
          >
            <AlertTriangle className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{error}</span>
          </div>
        )}

        <button
          type="button"
          disabled={isWaiting || isSubmitting}
          onClick={handleContinue}
          className="mt-6 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#E11D48] px-6 py-3.5 text-sm font-semibold text-white transition-colors hover:bg-[#BE123C] disabled:cursor-not-allowed disabled:bg-[#27272A] disabled:text-[#A1A1AA]"
        >
          {isSubmitting ? 'Loading...' : 'Continue (2 of 4)'}
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>

      <AdSlot
        slotId="step2-interstitial"
        variant="interstitial"
        className="mt-6"
      />
    </FunnelLayout>
  );
}
