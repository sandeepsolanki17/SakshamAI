import { Navigate, Outlet } from 'react-router-dom';
import type { ReactNode } from 'react';
import { useAuthStore } from '@/store/authStore';
import { canAccess, homePath, type RouteKey } from '@/auth/roles';

/** Auth-only gate: unauthenticated users go to /login. */
export function RoleRoute() {
  const user = useAuthStore((s) => s.user);
  if (!user) return <Navigate to="/login" replace />;
  return <Outlet />;
}

/**
 * Per-route RBAC guard. A role lacking access is redirected to its home — a real
 * guard (direct-URL access is blocked), not hidden UI.
 */
export function RequireAccess({ routeKey, children }: { routeKey: RouteKey; children: ReactNode }) {
  const user = useAuthStore((s) => s.user);
  if (!user) return <Navigate to="/login" replace />;
  if (!canAccess(user.role, routeKey)) return <Navigate to={homePath(user.role)} replace />;
  return <>{children}</>;
}
