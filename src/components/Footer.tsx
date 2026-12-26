import { HelpCircle } from 'lucide-react';
import { Link } from 'react-router-dom';
import { BrandLogo } from './BrandLogo';

interface FooterProps {
  onOpenHowToDownload?: () => void;
}

export function Footer({ onOpenHowToDownload }: FooterProps) {
  return (
    <footer className="mt-16 border-t border-white/10 bg-[#09090B]/90">
      <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-4 px-4 py-8 text-center sm:flex-row sm:text-left">
        <div>
          <BrandLogo size="sm" />
          <p className="mt-1 text-xs text-[#A1A1AA]">
            Fast, global HD &amp; 4K movie discovery across Hollywood, Bollywood, South Indian &amp; Dual Audio releases.
          </p>
        </div>

        <div className="flex flex-wrap items-center justify-center gap-4 text-xs text-[#A1A1AA]">
          <Link to="/" className="hover:text-[#FAFAFA]">
            Browse Catalog
          </Link>
          {onOpenHowToDownload && (
            <>
              <span>•</span>
              <button
                type="button"
                onClick={onOpenHowToDownload}
                className="inline-flex items-center gap-1 font-medium text-[#FAFAFA] hover:text-[#E11D48]"
              >
                <HelpCircle
                  className="h-3.5 w-3.5 text-[#E11D48]"
                  aria-hidden="true"
                />
                How to Download
              </button>
            </>
          )}
          <span>•</span>
          <span>Public Domain &amp; Authorized Releases Only</span>
        </div>
      </div>
    </footer>
  );
}
