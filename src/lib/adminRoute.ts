const rawPath = (import.meta.env.VITE_ADMIN_PATH as string | undefined)?.trim();

export const ADMIN_ROUTE_PATH =
  rawPath && rawPath.startsWith('/') ? rawPath : '/mb-portal-9x7k';
