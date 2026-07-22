// Central RBAC config — the single source of truth for the 5 demo roles, their
// scoped route access, seeded credentials, and identity. Route guards + nav both
// derive from this, so access is defined in exactly one place.
import type { UserRole } from '@/types';

/** Every gated route key in the app. */
export type RouteKey =
  | 'control-room'
  | 'refinery'
  | 'logistics'
  | 'policy'
  | 'executive'
  | 'globe'
  | 'heatmap'
  | 'analytics'
  | 'reports'
  | 'alerts'
  | 'admin'
  | 'foresight'
  | 'settings';

export interface RoleDef {
  role: UserRole;
  label: string;
  name: string;
  org: string;
  email: string;
  /** Landing route after login. */
  home: RouteKey;
  /** Routes this role may reach; anything else redirects home. */
  access: RouteKey[];
  blurb: string;
}

// Shared demo password across all roles — shown on the login screen.
export const DEMO_PASSWORD = 'Demo@2026';

export const ROLES: Record<UserRole, RoleDef> = {
  control_room: {
    role: 'control_room',
    label: 'Control Room Operator',
    name: 'K. Rao',
    org: 'National Energy Security Cell',
    email: 'controlroom@sakshamai.in',
    home: 'control-room',
    access: ['control-room', 'globe', 'heatmap', 'analytics', 'reports', 'alerts', 'admin', 'foresight', 'settings'],
    blurb: 'Full real-time monitoring — every live alert, chart, facility feed and the heatmap drill-down. Highest data density.',
  },
  refinery_manager: {
    role: 'refinery_manager',
    label: 'Refinery Manager',
    name: 'S. Pillai',
    org: 'Jamnagar Refinery Complex',
    email: 'refinery.manager@sakshamai.in',
    home: 'refinery',
    access: ['refinery', 'reports', 'alerts', 'settings'],
    blurb: 'Scoped to assigned refineries — uptime, maintenance schedule, production KPIs. No fleet or other-refinery data.',
  },
  logistics: {
    role: 'logistics',
    label: 'Logistics Coordinator',
    name: 'A. Fernandes',
    org: 'Supply Chain Operations',
    email: 'logistics@sakshamai.in',
    home: 'logistics',
    access: ['logistics', 'globe', 'heatmap', 'analytics', 'reports', 'alerts', 'settings'],
    blurb: 'Vessel, rake and pipeline tracking — route status, ETAs, port congestion. No refinery internals.',
  },
  policy_analyst: {
    role: 'policy_analyst',
    label: 'Policy Analyst',
    name: 'Dr. S. Menon',
    org: 'Ministry of Petroleum & Natural Gas',
    email: 'policy.analyst@sakshamai.in',
    home: 'policy',
    access: ['policy', 'heatmap', 'reports', 'alerts', 'foresight', 'settings'],
    blurb: 'National aggregated view — resilience score, environmental impact, punctuality trends. Read-only, no drill-down.',
  },
  executive: {
    role: 'executive',
    label: 'Executive',
    name: 'R. Iyer',
    org: 'Office of the Chairman',
    email: 'executive@sakshamai.in',
    home: 'executive',
    access: ['executive', 'reports', 'foresight', 'settings'],
    blurb: 'Top-line KPIs, trend arrows and one-click report export. Minimal chart density, no raw feeds.',
  },
};

export const ROLE_LIST: RoleDef[] = Object.values(ROLES);

export function roleDef(role: UserRole): RoleDef {
  return ROLES[role];
}

/** Path for a route key. */
export const ROUTE_PATH: Record<RouteKey, string> = {
  'control-room': '/control-room',
  refinery: '/refinery',
  logistics: '/logistics',
  policy: '/policy',
  executive: '/executive',
  globe: '/globe',
  heatmap: '/heatmap',
  analytics: '/analytics',
  reports: '/reports',
  alerts: '/alerts',
  admin: '/admin',
  foresight: '/foresight',
  settings: '/settings',
};

export const homePath = (role: UserRole): string => ROUTE_PATH[ROLES[role].home];

export function canAccess(role: UserRole, key: RouteKey): boolean {
  return ROLES[role].access.includes(key);
}

/** Validate seeded demo credentials. */
export function authenticate(email: string, password: string): UserRole | null {
  if (password !== DEMO_PASSWORD) return null;
  const match = ROLE_LIST.find((r) => r.email.toLowerCase() === email.trim().toLowerCase());
  return match?.role ?? null;
}
