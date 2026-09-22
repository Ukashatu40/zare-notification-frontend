import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { lazy, Suspense } from 'react';
import { useTranslation } from 'react-i18next';
import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { ApiError } from '@/api/errors';
import { AuthProvider, useAuth, useCan, type Permission } from '@/auth/AuthProvider';
import { AppShell } from '@/components/AppShell';
import { EmptyState, Skeleton } from '@/components/ui';
import Login from '@/pages/Login';

const Live = lazy(() => import('@/pages/Live'));
const FindNotification = lazy(() => import('@/pages/FindNotification'));
const NotificationPage = lazy(() => import('@/pages/NotificationPage'));
const Users = lazy(() => import('@/pages/Users'));
const UserWorkspace = lazy(() => import('@/pages/UserWorkspace'));
const Dlq = lazy(() => import('@/pages/Dlq'));
const Analytics = lazy(() => import('@/pages/Analytics'));
const Compliance = lazy(() => import('@/pages/Compliance'));
const SendEvent = lazy(() => import('@/pages/SendEvent'));
const Preview = lazy(() => import('@/pages/Preview'));
const System = lazy(() => import('@/pages/System'));

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 15_000,
      refetchOnWindowFocus: false,
      // Retrying a 4xx never helps; only retry transient failures.
      retry: (count, err) => !(err instanceof ApiError && err.status < 500) && count < 2,
    },
  },
});

function RequireAuth() {
  const { status } = useAuth();
  const location = useLocation();
  if (status === 'restoring') return <Skeleton lines={3} />;
  if (status === 'anonymous') return <Navigate to="/login" replace state={{ from: location.pathname + location.search }} />;
  return <AppShell />;
}

function Guard({ needs, children }: { needs: Permission; children: React.ReactNode }) {
  const { t } = useTranslation();
  const allowed = useCan(needs);
  return allowed ? children : <EmptyState icon="lock" title={t('errors.forbidden')} />;
}

function Home() {
  const { role } = useAuth();
  return <Navigate to={role === 'ADMIN' || role === 'OPERATOR' ? '/live' : '/users'} replace />;
}

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <BrowserRouter>
          <Suspense fallback={<Skeleton lines={3} />}>
            <Routes>
              <Route path="/login" element={<Login />} />
              <Route element={<RequireAuth />}>
                <Route index element={<Home />} />
                <Route path="live" element={<Guard needs="live"><Live /></Guard>} />
                <Route path="notifications" element={<FindNotification />} />
                <Route path="notifications/:id" element={<NotificationPage />} />
                <Route path="users" element={<Users />} />
                <Route path="users/:userId/*" element={<UserWorkspace />} />
                <Route path="dlq" element={<Guard needs="dlqView"><Dlq /></Guard>} />
                <Route path="analytics" element={<Guard needs="analytics"><Analytics /></Guard>} />
                <Route path="compliance" element={<Guard needs="audit"><Compliance /></Guard>} />
                <Route path="events" element={<Guard needs="ingest"><SendEvent /></Guard>} />
                <Route path="preview" element={<Preview />} />
                <Route path="system" element={<System />} />
                <Route path="*" element={<Home />} />
              </Route>
            </Routes>
          </Suspense>
        </BrowserRouter>
      </AuthProvider>
    </QueryClientProvider>
  );
}
