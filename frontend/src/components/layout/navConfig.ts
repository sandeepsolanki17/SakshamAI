import type { UserRole } from '@/types';
import { ROLES, ROUTE_PATH, type RouteKey } from '@/auth/roles';

export interface NavItem {
  to: string;
  label: string;
  key: RouteKey;
}

const NAV_LABEL: Record<RouteKey, string> = {
  'control-room': 'Command Center',
  refinery: 'Refinery',
  logistics: 'Logistics',
  policy: 'National View',
  executive: 'Executive',
  globe: 'Globe',
  heatmap: 'Heatmap',
  analytics: 'Analytics',
  reports: 'Reports',
  alerts: 'Alerts',
  admin: 'Admin',
  foresight: 'Foresight',
  settings: 'Settings',
};

export const ROLE_LABEL: Record<UserRole, string> = {
  control_room: ROLES.control_room.label,
  refinery_manager: ROLES.refinery_manager.label,
  logistics: ROLES.logistics.label,
  policy_analyst: ROLES.policy_analyst.label,
  executive: ROLES.executive.label,
};

/**
 * Presentation-layer nav trims per role. RBAC access lists are untouched —
 * deep links still work — but the top nav shows each role a workspace-shaped
 * item set instead of a flat route dump. For the Operator, Globe/Heatmap/
 * Alerts fold into the Command Center workspace (the Board's drill-down and
 * the Decision Queue are those surfaces).
 */
const NAV_HIDDEN: Partial<Record<UserRole, RouteKey[]>> = {
  control_room: ['globe', 'heatmap', 'alerts'],
};

/** Main-nav items for a role, derived from its access list (settings lives in the gear). */
export function visibleNav(role: UserRole): NavItem[] {
  const hidden = NAV_HIDDEN[role] ?? [];
  return ROLES[role].access
    .filter((k) => k !== 'settings' && !hidden.includes(k))
    .map((k) => ({ to: ROUTE_PATH[k], label: NAV_LABEL[k], key: k }));
}
