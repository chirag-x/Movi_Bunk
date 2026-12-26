import { Lock } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { BrandLogo } from '../../components/BrandLogo';
import { loginAdmin } from '../../services/adminService';

interface AdminLoginProps {
  onSuccess: () => void;
}

export function AdminLogin({ onSuccess }: AdminLoginProps) {
  const [password, setPassword] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!password.trim() || isSubmitting) return;
    setIsSubmitting(true);
    setError(null);
    try {
      await loginAdmin(password);
      onSuccess();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Login failed');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-[#09090B] bg-[radial-gradient(ellipse_at_top,_rgba(225,29,72,0.14),_transparent_55%)] px-4 text-[#FAFAFA]">
      <div className="w-full max-w-md rounded-2xl border border-white/10 bg-[#18181B]/90 p-6 shadow-2xl backdrop-blur-sm sm:p-8">
        <div className="flex items-center gap-3">
          <BrandLogo size="lg" showText={false} />
          <div>
            <h1 className="text-xl font-bold tracking-tight">
              MoviBunk Admin
            </h1>
            <p className="text-xs text-[#A1A1AA]">
              Zero-redeploy catalog management
            </p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div>
            <label
              htmlFor="admin-password"
              className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-[#A1A1AA]"
            >
              Admin Password
            </label>
            <div className="relative">
              <Lock
                className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-[#A1A1AA]"
                aria-hidden="true"
              />
              <input
                id="admin-password"
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter ADMIN_PASSWORD"
                className="h-10 w-full rounded-xl border border-white/10 bg-[#27272A] pl-9 pr-3 text-sm text-[#FAFAFA] placeholder-[#A1A1AA] outline-none focus:border-[#E11D48]"
              />
            </div>
          </div>

          {error && (
            <div
              role="alert"
              className="rounded-xl border border-red-500/30 bg-red-500/10 px-3 py-2 text-xs text-red-300"
            >
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full rounded-xl bg-[#E11D48] py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#BE123C] disabled:opacity-60"
          >
            {isSubmitting ? 'Signing In...' : 'Sign In'}
          </button>
        </form>

        <div className="mt-5 text-center">
          <Link
            to="/"
            className="text-xs text-[#A1A1AA] underline-offset-4 hover:text-[#FAFAFA] hover:underline"
          >
            Back to MoviBunk Catalog
          </Link>
        </div>
      </div>
    </main>
  );
}
