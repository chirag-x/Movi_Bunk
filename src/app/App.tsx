import { Route, Routes } from 'react-router-dom';
import { NotFoundPage } from '../components/NotFoundPage';
import { AdminPage } from '../features/admin/AdminPage';
import { HomePage } from '../features/catalog/HomePage';
import { FunnelStep1Page } from '../features/funnel/FunnelStep1Page';
import { FunnelStep2Page } from '../features/funnel/FunnelStep2Page';
import { FunnelStep3Page } from '../features/funnel/FunnelStep3Page';
import { FunnelStep4Page } from '../features/funnel/FunnelStep4Page';
import { MovieDetailPage } from '../features/movie-detail/MovieDetailPage';
import { ADMIN_ROUTE_PATH } from '../lib/adminRoute';

export function App() {
  return (
    <Routes>
      <Route path="/" element={<HomePage />} />
      <Route path="/movie/:slug" element={<MovieDetailPage />} />
      <Route path="/dl/step-1/:token" element={<FunnelStep1Page />} />
      <Route path="/dl/step-2/:token" element={<FunnelStep2Page />} />
      <Route path="/dl/step-3/:token" element={<FunnelStep3Page />} />
      <Route path="/dl/step-4/:token" element={<FunnelStep4Page />} />
      <Route path={ADMIN_ROUTE_PATH} element={<AdminPage />} />
      <Route path="*" element={<NotFoundPage />} />
    </Routes>
  );
}
