import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useNavigate } from 'react-router-dom';
import { useCorridorRisks, useReports, useVessels } from '@/hooks/queries';
import { useWorkflowStore } from '@/workflow/workflowStore';
import { useAuthStore } from '@/store/authStore';
import { useAlertStore } from '@/store/alertStore';
import { canAccess, ROUTE_PATH } from '@/auth/roles';
import { STAGE_LABEL } from '@/workflow/types';
import { cn } from '@/lib/cn';

/**
 * COMMAND PALETTE — Ctrl/Cmd+K. Searches across vessels, corridors, workflow
 * threads, alerts, reports and navigable views (RBAC-scoped), all from data
 * already in the query cache / stores. No new dependency: a plain filtered
 * list with full keyboard support (↑↓ move, Enter run, Esc close).
 */

interface Entry {
  id: string;
  group: 'Threads' | 'Corridors' | 'Vessels' | 'Alerts' | 'Reports' | 'Go to';
  title: string;
  hint?: string;
  run: () => void;
}

export function CommandPalette() {
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState('');
  const [cursor, setCursor] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const restoreRef = useRef<HTMLElement | null>(null);
  const navigate = useNavigate();

  const user = useAuthStore((s) => s.user);
  const vessels = useVessels();
  const risks = useCorridorRisks();
  const reports = useReports();
  const threads = useWorkflowStore((s) => s.threads);
  const alerts = useAlertStore((s) => s.alerts);
  const openDrawer = useAlertStore((s) => s.openDrawer);

  // Global hotkey.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setOpen((o) => !o);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  // Focus management.
  useEffect(() => {
    if (open) {
      restoreRef.current = document.activeElement as HTMLElement | null;
      setQ('');
      setCursor(0);
      requestAnimationFrame(() => inputRef.current?.focus());
    } else {
      restoreRef.current?.focus?.();
      restoreRef.current = null;
    }
  }, [open]);

  const close = useCallback(() => setOpen(false), []);

  const entries = useMemo<Entry[]>(() => {
    if (!user) return [];
    const out: Entry[] = [];

    threads
      .filter((t) => t.stage !== 'resolved')
      .forEach((t) =>
        out.push({
          id: `wf-${t.id}`,
          group: 'Threads',
          title: t.incident,
          hint: STAGE_LABEL[t.stage],
          run: () => navigate(ROUTE_PATH[user.role === 'control_room' ? 'control-room' : 'alerts'] ?? '/'),
        }),
      );

    (risks.data ?? []).forEach((r) =>
      out.push({
        id: `c-${r.corridorId}`,
        group: 'Corridors',
        title: r.name,
        hint: `hazard ${r.hazardScore}`,
        run: () => navigate(canAccess(user.role, 'heatmap') ? '/heatmap' : ROUTE_PATH[user.role === 'control_room' ? 'control-room' : 'alerts']),
      }),
    );

    (vessels.data ?? []).forEach((v) =>
      out.push({
        id: `v-${v.id}`,
        group: 'Vessels',
        title: v.name,
        hint: `${v.vesselClass} · ${v.speed.toFixed(1)} kn${v.deviation ? ' · deviating' : ''}`,
        run: () => navigate(canAccess(user.role, 'globe') ? '/globe' : '/'),
      }),
    );

    alerts.slice(0, 12).forEach((a) =>
      out.push({
        id: `a-${a.id}`,
        group: 'Alerts',
        title: a.title,
        hint: a.severity,
        run: () => openDrawer(a.id),
      }),
    );

    (reports.data ?? []).slice(0, 8).forEach((r) =>
      out.push({
        id: `r-${r.id}`,
        group: 'Reports',
        title: r.title,
        run: () => navigate('/reports'),
      }),
    );

    // Navigable views, RBAC-scoped.
    (Object.keys(ROUTE_PATH) as Array<keyof typeof ROUTE_PATH>)
      .filter((k) => canAccess(user.role, k))
      .forEach((k) =>
        out.push({
          id: `nav-${k}`,
          group: 'Go to',
          title: k.replace('-', ' ').replace(/\b\w/g, (c) => c.toUpperCase()),
          run: () => navigate(ROUTE_PATH[k]),
        }),
      );

    return out;
  }, [user, threads, risks.data, vessels.data, alerts, reports.data, navigate, openDrawer]);

  const filtered = useMemo(() => {
    const needle = q.trim().toLowerCase();
    const hits = needle
      ? entries.filter((e) => `${e.title} ${e.hint ?? ''} ${e.group}`.toLowerCase().includes(needle))
      : entries;
    return hits.slice(0, 24);
  }, [entries, q]);

  // Keep cursor in range as the list changes.
  useEffect(() => {
    setCursor((c) => Math.min(c, Math.max(0, filtered.length - 1)));
  }, [filtered.length]);

  function onKeyDown(e: React.KeyboardEvent) {
    if (e.key === 'Escape') close();
    else if (e.key === 'ArrowDown') {
      e.preventDefault();
      setCursor((c) => Math.min(c + 1, filtered.length - 1));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setCursor((c) => Math.max(c - 1, 0));
    } else if (e.key === 'Enter' && filtered[cursor]) {
      filtered[cursor].run();
      close();
    }
  }

  // Scroll the active row into view.
  useEffect(() => {
    listRef.current
      ?.querySelector<HTMLElement>(`[data-idx="${cursor}"]`)
      ?.scrollIntoView({ block: 'nearest' });
  }, [cursor]);

  if (!open || typeof document === 'undefined') return null;

  let lastGroup: Entry['group'] | null = null;

  return createPortal(
    <div className="fixed inset-0 z-[70] flex items-start justify-center px-4 pt-[12vh]" role="dialog" aria-modal="true" aria-label="Command palette">
      <button className="absolute inset-0 bg-abyss/70 backdrop-blur-sm" aria-label="Close palette" onClick={close} />
      <div className="relative w-full max-w-lg overflow-hidden rounded-md border border-rule-hi bg-hull shadow-panel">
        <div className="flex items-center gap-2 border-b border-rule px-3.5 py-3">
          <span className="font-mono text-2xs uppercase tracking-ribbon text-beacon" aria-hidden>⌘K</span>
          <input
            ref={inputRef}
            value={q}
            onChange={(e) => setQ(e.target.value)}
            onKeyDown={onKeyDown}
            placeholder="Search vessels, corridors, threads, alerts, reports, views…"
            className="flex-1 bg-transparent font-mono text-sm text-ink placeholder:text-haze/60 focus:outline-none"
            aria-label="Search"
          />
          <kbd className="rounded-sm border border-rule px-1.5 py-0.5 font-mono text-[10px] uppercase text-haze">esc</kbd>
        </div>

        <div ref={listRef} className="max-h-[50vh] overflow-y-auto p-1.5">
          {filtered.length === 0 ? (
            <p className="px-3 py-6 text-center font-mono text-2xs uppercase tracking-ribbon text-haze">
              No matches
            </p>
          ) : (
            filtered.map((e, i) => {
              const showGroup = e.group !== lastGroup;
              lastGroup = e.group;
              return (
                <div key={e.id}>
                  {showGroup && (
                    <p className="px-2.5 pb-1 pt-2.5 font-mono text-[10px] uppercase tracking-ribbon text-haze">
                      {e.group}
                    </p>
                  )}
                  <button
                    data-idx={i}
                    onClick={() => {
                      e.run();
                      close();
                    }}
                    onMouseEnter={() => setCursor(i)}
                    className={cn(
                      'flex w-full items-baseline justify-between gap-3 rounded-sm px-2.5 py-1.5 text-left',
                      i === cursor ? 'bg-beacon/15 text-ink' : 'text-haze',
                    )}
                  >
                    <span className="min-w-0 truncate text-xs text-ink">{e.title}</span>
                    {e.hint && (
                      <span className="shrink-0 font-mono text-[10px] uppercase tracking-wider text-haze">
                        {e.hint}
                      </span>
                    )}
                  </button>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>,
    document.body,
  );
}
