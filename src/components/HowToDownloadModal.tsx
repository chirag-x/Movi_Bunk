import { CheckCircle2, Clock, Download, HelpCircle, Server, X } from 'lucide-react';
import { useEffect } from 'react';

interface HowToDownloadModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export function HowToDownloadModal({
  isOpen,
  onClose,
}: HowToDownloadModalProps) {
  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="How to Download Guide"
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-lg rounded-2xl border border-white/10 bg-[#18181B] p-6 text-[#FAFAFA] shadow-2xl"
      >
        <div className="flex items-center justify-between border-b border-white/10 pb-4">
          <div className="flex items-center gap-2.5">
            <HelpCircle className="h-5 w-5 text-[#E11D48]" aria-hidden="true" />
            <h2 className="text-lg font-bold">How to Download on MoviBunk</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close guide"
            className="rounded-lg p-1.5 text-[#A1A1AA] hover:bg-[#27272A] hover:text-[#FAFAFA]"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <ol className="mt-5 space-y-4 text-sm">
          <li className="flex items-start gap-3">
            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#E11D48]/15 font-mono text-xs font-bold text-[#E11D48]">
              1
            </span>
            <div>
              <p className="font-semibold text-[#FAFAFA]">
                Pick Your Movie &amp; Quality
              </p>
              <p className="mt-0.5 text-xs text-[#A1A1AA]">
                Open any movie, inspect the screenshots, and click your
                preferred resolution (480p, 720p, 1080p, or 4K).
              </p>
            </div>
          </li>

          <li className="flex items-start gap-3">
            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#E11D48]/15 font-mono text-xs font-bold text-[#E11D48]">
              <Clock className="h-3.5 w-3.5" aria-hidden="true" />
            </span>
            <div>
              <p className="font-semibold text-[#FAFAFA]">
                Complete the 4 Quick Verification Steps
              </p>
              <p className="mt-0.5 text-xs text-[#A1A1AA]">
                Wait for each short countdown timer to unlock the Continue
                button until you reach Step 4.
              </p>
            </div>
          </li>

          <li className="flex items-start gap-3">
            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#10B981]/15 text-[#10B981]">
              <Server className="h-3.5 w-3.5" aria-hidden="true" />
            </span>
            <div>
              <p className="font-semibold text-[#FAFAFA]">
                Select Server 1 or Backup Server 2 &amp; Download
              </p>
              <p className="mt-0.5 text-xs text-[#A1A1AA]">
                On Step 3 choose a fast server, then click{' '}
                <strong>Download Now</strong> on Step 4. If a server hits a
                traffic limit, try Backup Server 2 or save a copy to your cloud
                account.
              </p>
            </div>
          </li>
        </ol>

        <div className="mt-6 flex items-center justify-between rounded-xl border border-[#10B981]/20 bg-[#10B981]/10 px-4 py-3 text-xs text-[#10B981]">
          <span className="flex items-center gap-2 font-medium">
            <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
            100% Free Direct Downloads — No Account Needed
          </span>
          <Download className="h-4 w-4 shrink-0" aria-hidden="true" />
        </div>
      </div>
    </div>
  );
}
