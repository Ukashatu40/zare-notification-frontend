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

const PortalLogin = lazy(() => import('@/portal/PortalLogin'));
const PortalSignup = lazy(() => import('@/portal/PortalSignup'));
const PortalShell = lazy(() => import('@/portal/PortalShell'));
const PortalInbox = lazy(() => import('@/portal/PortalInbox'));
const PortalPreferences = lazy(() => import('@/portal/PortalPreferences'));
const PortalConsent = lazy(() => import('@/portal/PortalConsent'));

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
  const { status, role } = useAuth();
  const location = useLocation();
  if (status === 'restoring') return <Skeleton lines={3} />;
  if (status === 'anonymous') return <Navigate to="/login" replace state={{ from: location.pathname + location.search }} />;
  // A USER token has no ops routes to reach — every one of them 403s it. Send it home rather than showing chrome that only errors.
  if (role === 'USER') return <Navigate to="/portal" replace />;
  return <AppShell />;
}

function RequirePortalAuth() {
  const { status, role } = useAuth();
  const location = useLocation();
  if (status === 'restoring') return <Skeleton lines={3} />;
  if (status === 'anonymous') return <Navigate to="/portal/login" replace state={{ from: location.pathname + location.search }} />;
  if (role !== 'USER') return <Navigate to="/" replace />;
  return <PortalShell />;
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
              <Route path="/portal/login" element={<PortalLogin />} />
              <Route path="/portal/signup" element={<PortalSignup />} />
              <Route path="/portal" element={<RequirePortalAuth />}>
                <Route index element={<PortalInbox />} />
                <Route path="preferences" element={<PortalPreferences />} />
                <Route path="consent" element={<PortalConsent />} />
              </Route>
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
