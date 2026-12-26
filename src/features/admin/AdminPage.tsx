import { useEffect, useState } from 'react';
import { usePageSeo } from '../../lib/seo';
import { checkAdminSession } from '../../services/adminService';
import { AdminDashboard } from './AdminDashboard';
import { AdminLogin } from './AdminLogin';

export function AdminPage() {
  const [isAuthenticated, setIsAuthenticated] = useState<boolean | null>(null);

  usePageSeo({
    title: 'Admin Portal | MoviBunk',
    noIndex: true,
  });

  useEffect(() => {
    void checkAdminSession().then(setIsAuthenticated);
  }, []);

  if (isAuthenticated === null) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#09090B] text-sm text-[#A1A1AA]">
        Checking admin session...
      </main>
    );
  }

  if (!isAuthenticated) {
    return <AdminLogin onSuccess={() => setIsAuthenticated(true)} />;
  }

  return <AdminDashboard onLogout={() => setIsAuthenticated(false)} />;
}
