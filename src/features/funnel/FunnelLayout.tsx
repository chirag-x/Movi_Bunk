import { ArrowLeft, CheckCircle2, ShieldCheck } from 'lucide-react';
import { useState, type ReactNode } from 'react';
import { Link, useParams } from 'react-router-dom';
import { BrandLogo } from '../../components/BrandLogo';
import { AdSlot } from '../../components/AdSlot';
import { Footer } from '../../components/Footer';
import { HowToDownloadModal } from '../../components/HowToDownloadModal';
import { useAdConfig } from '../../lib/adManager';
import { usePageSeo } from '../../lib/seo';
import type { FunnelStep, FunnelTokenPayload } from '../../types/funnel';

interface FunnelLayoutProps {
  step: FunnelStep;
  title: string;
  subtitle: string;
  children: ReactNode;
}

const STEP_LABELS: { num: FunnelStep; label: string }[] = [
  { num: 1, label: 'Checking' },
  { num: 2, label: 'Preparing' },
  { num: 3, label: 'Server' },
  { num: 4, label: 'Download' },
];

function decodeTokenDisplay(token?: string): Partial<FunnelTokenPayload> | null {
  if (!token) return null;
  try {
    const payloadPart = token.split('.')[0];
    if (!payloadPart) return null;
    const base64 = payloadPart.replace(/-/g, '+').replace(/_/g, '/');
    const json = atob(base64);
    return JSON.parse(json) as Partial<FunnelTokenPayload>;
  } catch {
    return null;
  }
}

export function FunnelLayout({
  step,
  title,
  subtitle,
  children,
}: FunnelLayoutProps) {
  const { token } = useParams<{ token: string }>();
  const fileInfo = decodeTokenDisplay(token);
  const [isHowToOpen, setIsHowToOpen] = useState(false);
  useAdConfig();
  usePageSeo({
    title: `Step ${step} of 4 — ${title} | MoviBunk`,
    noIndex: true,
  });

  return (
    <div className="flex min-h-screen flex-col bg-[#09090B] bg-[radial-gradient(ellipse_at_top,_rgba(225,29,72,0.16),_transparent_58%)] text-[#FAFAFA]">
      <header className="sticky top-0 z-40 h-16 border-b border-white/10 bg-[#09090B]/90 backdrop-blur-md">
        <div className="mx-auto flex h-full max-w-4xl items-center justify-between px-4">
          <Link
            to="/"
            className="flex items-center gap-2 text-sm font-medium text-[#A1A1AA] transition-colors hover:text-[#FAFAFA]"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Back to Catalog
          </Link>
          <Link
            to="/"
            className="flex items-center transition-opacity hover:opacity-90"
          >
            <BrandLogo size="sm" />
          </Link>
        </div>
      </header>

      <main className="mx-auto w-full max-w-2xl flex-1 px-4 py-8">
        {/* 4-Step Visual Stepper */}
        <div className="mb-6">
          <div className="mb-3 flex items-center justify-between text-xs font-semibold uppercase tracking-wider text-[#A1A1AA]">
            <span>Download Progress</span>
            <span className="font-mono text-[#E11D48]">Step {step} of 4</span>
          </div>

          <div className="grid grid-cols-4 gap-2">
            {STEP_LABELS.map((item) => {
              const isDone = item.num < step;
              const isCurrent = item.num === step;
              return (
                <div
                  key={item.num}
                  className={`flex items-center gap-1.5 rounded-xl border px-2.5 py-2 text-xs font-medium ${
                    isCurrent
                      ? 'border-[#E11D48] bg-[#E11D48]/15 text-[#FAFAFA]'
                      : isDone
                        ? 'border-[#10B981]/40 bg-[#10B981]/10 text-[#10B981]'
                        : 'border-white/5 bg-[#18181B] text-[#A1A1AA]'
                  }`}
                >
                  <span
                    className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full font-mono text-[11px] font-bold ${
                      isCurrent
                        ? 'bg-[#E11D48] text-white'
                        : isDone
                          ? 'bg-[#10B981] text-black'
                          : 'bg-[#27272A] text-[#A1A1AA]'
                    }`}
                  >
                    {isDone ? (
                      <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                    ) : (
                      item.num
                    )}
                  </span>
                  <span className="hidden truncate sm:inline">{item.label}</span>
                </div>
              );
            })}
          </div>

          {/* File Summary Trust Card */}
          {fileInfo?.movieTitle && (
            <div className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-white/10 bg-[#18181B] px-4 py-3">
              <div>
                <p className="text-sm font-semibold text-[#FAFAFA]">
                  {fileInfo.movieTitle}
                </p>
                <p className="font-mono text-xs text-[#A1A1AA]">
                  {[fileInfo.quality, fileInfo.size, fileInfo.format]
                    .filter(Boolean)
                    .join(' • ')}
                </p>
              </div>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#10B981]/15 px-2.5 py-1 text-xs font-semibold text-[#10B981]">
                <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                File Verified
              </span>
            </div>
          )}

          <h1 className="mt-5 text-2xl font-bold tracking-tight">{title}</h1>
          <p className="mt-1 text-sm text-[#A1A1AA]">{subtitle}</p>
        </div>

        {children}

        <AdSlot
          slotId={`step${step}-sticky-bottom`}
          variant="sticky-bottom"
          className="mt-6"
        />
      </main>

      <Footer onOpenHowToDownload={() => setIsHowToOpen(true)} />
      <HowToDownloadModal
        isOpen={isHowToOpen}
        onClose={() => setIsHowToOpen(false)}
      />
    </div>
  );
}
