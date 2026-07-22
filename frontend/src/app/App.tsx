import { Suspense, lazy } from 'react';
import { QueryClientProvider } from '@tanstack/react-query';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { queryClient } from '@/lib/queryClient';
import { LiveDataProvider } from './LiveDataProvider';
import type { ReactNode } from 'react';
import { AppShell } from '@/components/layout/AppShell';
import { RoleRoute, RequireAccess } from '@/components/auth/RoleRoute';
import type { RouteKey } from '@/auth/roles';
import { RoleSelect } from '@/features/auth/RoleSelect';
import { OperatorPortal } from '@/features/operator/OperatorPortal';
import { AdvisorDashboard } from '@/features/advisor/AdvisorDashboard';
import { AnalystInterface } from '@/features/analyst/AnalystInterface';
import { AdminConsole } from '@/features/admin/AdminConsole';
import { LogisticsDashboard } from '@/features/logistics/LogisticsDashboard';
import { ExecutiveDashboard } from '@/features/executive/ExecutiveDashboard';
import { RefineryDashboard } from '@/features/refinery/RefineryDashboard';
import { RiskHeatmap } from '@/features/heatmap/RiskHeatmap';
import { ReportsView } from '@/features/reports/ReportsView';
import { ForesightWorkspace } from '@/features/foresight/ForesightWorkspace';
import { AlertsView } from '@/features/alerts/AlertsView';
import { SettingsView } from '@/features/settings/SettingsView';
import { useAuthStore, homePathForRole } from '@/store/authStore';
import { LoadingScreen } from '@/components/brand/LoadingScreen';

// Code-split the Mapbox globe so non-globe routes don't load the map engine.
const GlobeView = lazy(() =>
  import('@/features/globe/GlobeView').then((m) => ({ default: m.GlobeView })),
);

// The marketing landing page — its own bundle (pulls Mapbox for the hero globe).
const LandingPage = lazy(() =>
  import('@/features/landing/LandingPage').then((m) => ({ default: m.LandingPage })),
);

function RootRedirect() {
  const user = useAuthStore((s) => s.user);
  // Signed-in users land in their portal; visitors get the marketing page.
  if (user) return <Navigate to={homePathForRole(user.role)} replace />;
  return (
    <Suspense fallback={<LoadingScreen label="Loading" />}>
      <LandingPage />
    </Suspense>
  );
}

/** Short alias for the per-route RBAC guard. */
function Gate({ k, children }: { k: RouteKey; children: ReactNode }) {
  return <RequireAccess routeKey={k}>{children}</RequireAccess>;
}

function AppRoutes() {
  // AppShell stays mounted across navigations (persistent TopNav + Toaster);
  // the per-page transition lives inside AppShell around the routed content.
  return (
    <Routes>
      <Route path="/" element={<RootRedirect />} />
      <Route path="/login" element={<RoleSelect />} />

      <Route element={<RoleRoute />}>
        <Route element={<AppShell />}>
          <Route path="/control-room" element={<Gate k="control-room"><OperatorPortal /></Gate>} />
          <Route path="/refinery" element={<Gate k="refinery"><RefineryDashboard /></Gate>} />
          <Route path="/logistics" element={<Gate k="logistics"><LogisticsDashboard /></Gate>} />
          <Route path="/policy" element={<Gate k="policy"><AdvisorDashboard /></Gate>} />
          <Route path="/executive" element={<Gate k="executive"><ExecutiveDashboard /></Gate>} />
          <Route
            path="/globe"
            element={
              <Gate k="globe">
                <Suspense fallback={<LoadingScreen label="Initializing globe engine" />}>
                  <GlobeView />
                </Suspense>
              </Gate>
            }
          />
          <Route path="/heatmap" element={<Gate k="heatmap"><RiskHeatmap /></Gate>} />
          <Route path="/analytics" element={<Gate k="analytics"><AnalystInterface /></Gate>} />
          <Route path="/reports" element={<Gate k="reports"><ReportsView /></Gate>} />
          <Route path="/alerts" element={<Gate k="alerts"><AlertsView /></Gate>} />
          <Route path="/admin" element={<Gate k="admin"><AdminConsole /></Gate>} />
          <Route path="/foresight" element={<Gate k="foresight"><ForesightWorkspace /></Gate>} />
          <Route path="/settings" element={<Gate k="settings"><SettingsView /></Gate>} />
        </Route>
      </Route>

      <Route path="*" element={<RootRedirect />} />
    </Routes>
  );
}

export function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <LiveDataProvider>
        <BrowserRouter>
          <AppRoutes />
        </BrowserRouter>
      </LiveDataProvider>
    </QueryClientProvider>
  );
}
