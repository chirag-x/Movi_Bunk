import { Link } from 'react-router-dom';
import { BrandLogo } from './BrandLogo';

interface NotFoundPageProps {
  title?: string;
  message?: string;
}

export function NotFoundPage({
  title = 'Page Not Found',
  message = 'The page or movie you are looking for does not exist.',
}: NotFoundPageProps) {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-[#09090B] bg-[radial-gradient(ellipse_at_top,_rgba(225,29,72,0.14),_transparent_55%)] px-4 text-center text-[#FAFAFA]">
      <BrandLogo size="lg" />
      <h1 className="mt-6 text-3xl font-bold tracking-tight">{title}</h1>
      <p className="mt-2 max-w-md text-sm text-[#A1A1AA]">{message}</p>
      <Link
        to="/"
        className="mt-6 rounded-xl bg-[#E11D48] px-5 py-2.5 text-sm font-semibold text-white shadow-lg shadow-[#E11D48]/20 transition-colors hover:bg-[#BE123C]"
      >
        Back to Catalog
      </Link>
    </main>
  );
}
