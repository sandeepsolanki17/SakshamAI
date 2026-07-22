import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuthStore } from '@/store/authStore';
import { useThemeStore } from '@/store/themeStore';
import { ROLE_LABEL } from './navConfig';
import { cn } from '@/lib/cn';

/**
 * ProfileMenu — the one identity/preferences control in the top nav (U1).
 * Replaces the separate theme-toggle button, settings gear and exit button
 * with a single professional profile menu: identity block, preferences
 * (theme lives HERE, not as floating nav buttons), shortcuts, about, logout.
 * Accessible popover: focus into menu on open, Esc / outside-click close,
 * focus restored to the trigger.
 */
export function ProfileMenu() {
  const user = useAuthStore((s) => s.user);
  const logout = useAuthStore((s) => s.logout);
  const theme = useThemeStore((s) => s.theme);
  const setTheme = useThemeStore((s) => s.set);
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  // Outside click + Esc close.
  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpen(false);
        triggerRef.current?.focus();
      }
    };
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  // Focus first item on open.
  useEffect(() => {
    if (open) requestAnimationFrame(() => menuRef.current?.querySelector<HTMLElement>('[role="menuitem"]')?.focus());
  }, [open]);

  if (!user) return null;

  const initials = user.name
    .split(/\s+/)
    .map((w) => w[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  return (
    <div ref={rootRef} className="relative">
      <button
        ref={triggerRef}
        onClick={() => setOpen((o) => !o)}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label="Account menu"
        className={cn(
          'flex items-center gap-2.5 rounded-sm border py-1 pl-1 pr-2.5 transition-colors',
          open ? 'border-beacon/50 bg-hull' : 'border-rule hover:border-rule-hi',
        )}
      >
        <span className="flex h-7 w-7 items-center justify-center rounded-sm bg-beacon/15 font-display text-2xs font-bold text-beacon">
          {initials}
        </span>
        <span className="hidden text-left sm:block">
          <span className="block font-mono text-2xs leading-tight text-ink">{user.name}</span>
          <span className="block font-mono text-[10px] uppercase leading-tight tracking-wider text-beacon">
            {ROLE_LABEL[user.role]}
          </span>
        </span>
        <svg width="10" height="10" viewBox="0 0 10 10" aria-hidden className={cn('text-haze transition-transform duration-200', open && 'rotate-180')}>
          <path d="M2 3.5 5 6.5 8 3.5" stroke="currentColor" strokeWidth="1.4" fill="none" strokeLinecap="round" />
        </svg>
      </button>

      {open && (
        <div
          ref={menuRef}
          role="menu"
          aria-label="Account"
          className="absolute right-0 top-full z-50 mt-2 w-64 overflow-hidden rounded-md border border-rule-hi bg-hull shadow-e2"
        >
          {/* Identity block */}
          <div className="border-b border-rule px-3.5 py-3">
            <p className="font-display text-sm font-bold text-ink">{user.name}</p>
            <p className="font-mono text-[10px] uppercase tracking-wider text-beacon">{ROLE_LABEL[user.role]}</p>
            <p className="mt-1 font-mono text-[10px] text-haze">{user.org}</p>
            <p className="font-mono text-[10px] text-haze">{user.email}</p>
            <p className="mt-1.5 flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-wider text-tier-optimal">
              <span className="h-1.5 w-1.5 rounded-full bg-tier-optimal" aria-hidden /> On duty
            </p>
          </div>

          {/* Preferences — theme control lives here */}
          <div className="border-b border-rule px-3.5 py-2.5" role="group" aria-label="Appearance">
            <p className="mb-1.5 font-mono text-[10px] uppercase tracking-ribbon text-haze">Appearance</p>
            <div className="grid grid-cols-2 gap-1" role="radiogroup" aria-label="Theme">
              {(['dark', 'light'] as const).map((t) => (
                <button
                  key={t}
                  role="radio"
                  aria-checked={theme === t}
                  onClick={() => setTheme(t)}
                  className={cn(
                    'rounded-sm border px-2 py-1.5 font-mono text-[10px] uppercase tracking-wider transition-colors',
                    theme === t
                      ? 'border-beacon/60 bg-beacon/10 text-beacon'
                      : 'border-rule text-haze hover:border-rule-hi hover:text-ink',
                  )}
                >
                  {t === 'dark' ? 'Nightshift' : 'Daylight'}
                </button>
              ))}
            </div>
          </div>

          {/* Menu items */}
          <div className="py-1">
            <MenuItem onClick={() => { setOpen(false); navigate('/settings'); }}>
              Preferences
              <Hint>settings</Hint>
            </MenuItem>
            <MenuItem onClick={() => { setOpen(false); navigate('/alerts'); }}>
              Notifications
            </MenuItem>
            <MenuItem
              onClick={() => {
                setOpen(false);
                // Surface the palette — synthesize the global shortcut.
                window.dispatchEvent(new KeyboardEvent('keydown', { key: 'k', ctrlKey: true }));
              }}
            >
              Command palette
              <Hint>Ctrl K</Hint>
            </MenuItem>
            <MenuItem onClick={() => { setOpen(false); navigate('/reports'); }}>
              Report library
            </MenuItem>
          </div>

          {/* About + logout */}
          <div className="border-t border-rule py-1">
            <p className="px-3.5 py-1.5 font-mono text-[10px] uppercase tracking-ribbon text-haze">
              SakshamAI · ET AI Hackathon 2026 · simulated data
            </p>
            <MenuItem
              danger
              onClick={() => {
                setOpen(false);
                logout();
                navigate('/login');
              }}
            >
              End session
            </MenuItem>
          </div>
        </div>
      )}
    </div>
  );
}

function MenuItem({
  children,
  onClick,
  danger = false,
}: {
  children: React.ReactNode;
  onClick: () => void;
  danger?: boolean;
}) {
  return (
    <button
      role="menuitem"
      onClick={onClick}
      className={cn(
        'flex w-full items-center justify-between px-3.5 py-2 text-left font-mono text-2xs transition-colors',
        'focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-beacon',
        danger ? 'text-tier-crisis hover:bg-tier-crisis/10' : 'text-ink hover:bg-steel/60',
      )}
    >
      {children}
    </button>
  );
}

function Hint({ children }: { children: React.ReactNode }) {
  return <span className="font-mono text-[10px] uppercase tracking-wider text-haze">{children}</span>;
}
