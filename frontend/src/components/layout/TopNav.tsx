import { useState } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { cn } from '@/lib/cn';
import { useAuthStore } from '@/store/authStore';
import { AlertBell } from './AlertBell';
import { ProfileMenu } from './ProfileMenu';
import { visibleNav } from './navConfig';
import { Wordmark } from '@/components/brand/Wordmark';

export function TopNav() {
  const user = useAuthStore((s) => s.user);
  const logout = useAuthStore((s) => s.logout);
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);
  if (!user) return null;

  const items = visibleNav(user.role);

  const linkClass = ({ isActive }: { isActive: boolean }) =>
    cn(
      'relative px-3 py-1.5 font-mono text-2xs uppercase tracking-wider transition-colors',
      isActive ? 'text-signal' : 'text-mute hover:text-ink',
    );

  return (
    <header className="sticky top-0 z-40 border-b border-hairline bg-void/90 backdrop-blur">
      <div className="flex h-14 items-center gap-4 px-4">
        <button
          onClick={() => navigate(`/${user.role}`)}
          className="flex items-center"
          aria-label="SakshamAI home"
        >
          <Wordmark withTagline />
        </button>

        {/* Desktop nav */}
        <nav className="ml-4 hidden items-center gap-0.5 lg:flex">
          {items.map((i) => (
            <NavLink key={i.to} to={i.to} className={linkClass}>
              {({ isActive }) => (
                <>
                  {i.label}
                  {isActive && (
                    <span className="absolute inset-x-2 -bottom-[13px] h-0.5 bg-signal" />
                  )}
                </>
              )}
            </NavLink>
          ))}
        </nav>

        <div className="ml-auto flex items-center gap-3">
          <AlertBell />
          <ProfileMenu />
          <button
            className="flex h-9 w-9 items-center justify-center rounded-sm border border-hairline text-mute lg:hidden"
            aria-label="Toggle navigation"
            aria-expanded={mobileOpen}
            onClick={() => setMobileOpen((o) => !o)}
          >
            <span className="font-mono text-sm">{mobileOpen ? '✕' : '≡'}</span>
          </button>
        </div>
      </div>

      {/* Mobile nav drawer */}
      {mobileOpen && (
        <nav className="grid grid-cols-2 gap-1 border-t border-hairline bg-surface px-3 py-3 lg:hidden">
          {items.map((i) => (
            <NavLink
              key={i.to}
              to={i.to}
              onClick={() => setMobileOpen(false)}
              className={({ isActive }) =>
                cn(
                  'rounded-sm border px-3 py-2 font-mono text-2xs uppercase tracking-wider',
                  isActive
                    ? 'border-signal/50 bg-signal/10 text-signal'
                    : 'border-hairline text-mute',
                )
              }
            >
              {i.label}
            </NavLink>
          ))}
          <button
            onClick={() => {
              logout();
              navigate('/login');
            }}
            className="col-span-2 rounded-sm border border-hairline px-3 py-2 font-mono text-2xs uppercase tracking-wider text-tier-crisis"
          >
            Exit session
          </button>
        </nav>
      )}
    </header>
  );
}
