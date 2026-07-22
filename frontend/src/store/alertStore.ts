import { create } from 'zustand';
import type { AlertEvent } from '@/types';

/** A visible toast — either a single alert or a collapsed burst group. */
export type Toast =
  | { kind: 'single'; id: string; alert: AlertEvent }
  | { kind: 'group'; id: string; count: number; latestId: string };

const TOAST_CAP = 3; // max toasts on screen at once
const BURST_MS = 10_000; // alerts within this window collapse into a group
const BURST_INDIVIDUAL = 2; // show first N of a burst individually, then group
const TOAST_COOLDOWN_MS = 60_000; // 60s cooldown per route/title so identical toasts don't repeat again and again

interface AlertState {
  alerts: AlertEvent[];
  toasts: Toast[];
  seeded: boolean;
  systemDegraded: boolean;
  degradedMethods: string[];
  recentToastKeys: Record<string, number>;
  // burst window bookkeeping
  windowStart: number;
  windowCount: number;
  // detail drawer
  drawerOpen: boolean;
  selectedAlertId: string | null;

  seed: (alerts: AlertEvent[]) => void;
  add: (alert: AlertEvent, now: number) => void;
  dismissToast: (id: string) => void;
  openDrawer: (id?: string) => void;
  closeDrawer: () => void;
  select: (id: string | null) => void;
  acknowledge: (id: string) => void;
  resolve: (id: string) => void;
  markAllRead: () => void;
  unreadCount: () => number;
  degradedActive: () => boolean;
  setSystemDegraded: (degraded: boolean, methods?: string[]) => void;
}

export const useAlertStore = create<AlertState>((set, get) => ({
  alerts: [],
  toasts: [],
  seeded: false,
  systemDegraded: false,
  degradedMethods: [],
  recentToastKeys: {},
  windowStart: 0,
  windowCount: 0,
  drawerOpen: false,
  selectedAlertId: null,

  seed: (alerts) => set({ alerts, seeded: true }),

  add: (alert, now) =>
    set((s) => {
      // Ensure alert has fresh ISO timestamp
      const freshAlert: AlertEvent = {
        ...alert,
        createdAt: alert.createdAt || new Date(now).toISOString(),
      };

      const alerts = [freshAlert, ...s.alerts.filter((a) => a.id !== freshAlert.id)].slice(0, 80);

      // Deduplicate toasts by route/corridor/title key within 60 seconds
      const toastKey = `${freshAlert.routeId || freshAlert.corridorId || freshAlert.facility || 'gen'}-${freshAlert.toTier || freshAlert.title}`;
      const lastShown = s.recentToastKeys[toastKey] || 0;

      if (now - lastShown < TOAST_COOLDOWN_MS) {
        // Skip repeating duplicate toast popup
        return { alerts };
      }

      const updatedKeys = { ...s.recentToastKeys, [toastKey]: now };

      // Debounce + group: reset the window if it's stale.
      const fresh = now - s.windowStart > BURST_MS;
      const windowStart = fresh ? now : s.windowStart;
      const windowCount = fresh ? 1 : s.windowCount + 1;

      const single: Toast = { kind: 'single', id: freshAlert.id, alert: freshAlert };
      let toasts: Toast[];
      if (windowCount <= BURST_INDIVIDUAL) {
        toasts = [single, ...s.toasts.filter((t) => t.kind === 'single')].slice(0, TOAST_CAP);
      } else {
        const groupId = `grp-${windowStart}`;
        const group: Toast = {
          kind: 'group',
          id: groupId,
          count: windowCount - BURST_INDIVIDUAL,
          latestId: freshAlert.id,
        };
        const withoutGroup = s.toasts.filter((t) => t.id !== groupId);
        toasts = [group, ...withoutGroup].slice(0, TOAST_CAP);
      }

      return { alerts, toasts, recentToastKeys: updatedKeys, windowStart, windowCount };
    }),

  dismissToast: (id) => set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) })),

  openDrawer: (id) =>
    set((s) => ({
      drawerOpen: true,
      selectedAlertId: id ?? s.selectedAlertId,
      alerts: s.alerts.map((a) => ({ ...a, read: true })),
    })),
  closeDrawer: () => set({ drawerOpen: false }),
  select: (id) => set({ selectedAlertId: id }),

  acknowledge: (id) =>
    set((s) => ({
      alerts: s.alerts.map((a) => (a.id === id ? { ...a, acknowledged: true, read: true } : a)),
    })),
  resolve: (id) =>
    set((s) => ({
      alerts: s.alerts.map((a) =>
        a.id === id ? { ...a, resolved: true, acknowledged: true, read: true } : a,
      ),
    })),

  markAllRead: () => set((s) => ({ alerts: s.alerts.map((a) => ({ ...a, read: true })) })),
  unreadCount: () => get().alerts.filter((a) => !a.read).length,
  degradedActive: () => get().systemDegraded || get().alerts.slice(0, 6).some((a) => a.degraded),
  setSystemDegraded: (degraded, methods = []) =>
    set({ systemDegraded: degraded, degradedMethods: methods }),
}));
