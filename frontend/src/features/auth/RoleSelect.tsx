import { useEffect, useId, useMemo, useRef, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import { useAuthStore, homePathForRole } from '@/store/authStore';
import { DEMO_PASSWORD, ROLE_LIST, type RoleDef } from '@/auth/roles';
import { Wordmark } from '@/components/brand/Wordmark';
import { Spotlight } from '@/components/fx/Spotlight';
import { useReducedMotion } from '@/lib/useReducedMotion';
import type { UserRole } from '@/types';

/* ─── Inline icons (project has no icon library) ─── */
type IconProps = { className?: string };
const strokeProps = { fill: 'none', stroke: 'currentColor', strokeWidth: 1.5, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const };
const Eye = ({ className }: IconProps) => (
  <svg viewBox="0 0 24 24" className={className} {...strokeProps}><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/></svg>
);
const EyeOff = ({ className }: IconProps) => (
  <svg viewBox="0 0 24 24" className={className} {...strokeProps}><path d="M3 3l18 18M10.6 6.1A10 10 0 0 1 12 6c6.5 0 10 7 10 7a17 17 0 0 1-3.2 4M6.6 6.6C3.6 8.5 2 12 2 12s3.5 7 10 7a10 10 0 0 0 4.6-1.1"/><path d="M9.9 9.9a3 3 0 0 0 4.2 4.2"/></svg>
);
const Loader2 = ({ className }: IconProps) => (
  <svg viewBox="0 0 24 24" className={className} {...strokeProps}><path d="M21 12a9 9 0 1 1-6.3-8.6"/></svg>
);
const ShieldCheck = ({ className }: IconProps) => (
  <svg viewBox="0 0 24 24" className={className} {...strokeProps}><path d="M12 3l8 3v6c0 5-3.5 8.5-8 9-4.5-.5-8-4-8-9V6l8-3Z"/><path d="M9 12l2 2 4-4"/></svg>
);
const ArrowRight = ({ className }: IconProps) => (
  <svg viewBox="0 0 24 24" className={className} {...strokeProps}><path d="M5 12h14M13 6l6 6-6 6"/></svg>
);
const Radio = ({ className }: IconProps) => (
  <svg viewBox="0 0 24 24" className={className} {...strokeProps}><circle cx="12" cy="12" r="2"/><path d="M8.5 8.5a5 5 0 0 0 0 7M15.5 15.5a5 5 0 0 0 0-7M5.5 5.5a9 9 0 0 0 0 13M18.5 18.5a9 9 0 0 0 0-13"/></svg>
);
const Factory = ({ className }: IconProps) => (
  <svg viewBox="0 0 24 24" className={className} {...strokeProps}><path d="M3 21V10l6 4V10l6 4V6l6 3v12H3Z"/><path d="M8 17h1M13 17h1M18 17h1"/></svg>
);
const Truck = ({ className }: IconProps) => (
  <svg viewBox="0 0 24 24" className={className} {...strokeProps}><path d="M2 7h11v10H2zM13 10h5l3 3v4h-8"/><circle cx="6.5" cy="18.5" r="1.5"/><circle cx="17.5" cy="18.5" r="1.5"/></svg>
);
const FileText = ({ className }: IconProps) => (
  <svg viewBox="0 0 24 24" className={className} {...strokeProps}><path d="M14 3H6v18h12V7l-4-4Z"/><path d="M14 3v4h4M8 12h8M8 16h8M8 8h3"/></svg>
);
const Briefcase = ({ className }: IconProps) => (
  <svg viewBox="0 0 24 24" className={className} {...strokeProps}><rect x="3" y="7" width="18" height="13" rx="2"/><path d="M9 7V5a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2v2M3 13h18"/></svg>
);

/**
 * Login portal — credential entry plus a "Demo access" catalogue of the five
 * role personas. The account you sign in as fully determines the experience;
 * this page is the only writeable seam into the auth store.
 */
export function RoleSelect() {
  const navigate = useNavigate();
  const login = useAuthStore((s) => s.login);
  const reduced = useReducedMotion();
  const [params] = useSearchParams();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState<'form' | UserRole | null>(null);

  const emailId = useId();
  const passwordId = useId();

  // Guard-redirect banner: shown when RoleRoute (or any future guard) sends
  // the user here with ?reason=…. We never fabricate this — only render when
  // the query is present.
  const reason = params.get('reason');
  const notice = useMemo(() => reasonToNotice(reason), [reason]);

  function complete(role: UserRole) {
    navigate(homePathForRole(role));
  }

  function submit(e: React.FormEvent) {
    e.preventDefault();
    if (pending) return;
    if (!email.trim() || !password) {
      setError('Enter email and password to continue.');
      return;
    }
    setError(null);
    setPending('form');
    // login() is synchronous today; defer a tick so the disabled/loading
    // state is visible instead of flashing past.
    window.setTimeout(() => {
      const ok = login(email, password);
      if (!ok) {
        setPending(null);
        setError('Authentication failed. Verify credentials or use a demo account below.');
        return;
      }
      complete(useAuthStore.getState().user!.role);
    }, 180);
  }

  function signInAs(r: RoleDef) {
    if (pending) return;
    setEmail(r.email);
    setPassword(DEMO_PASSWORD);
    setError(null);
    setPending(r.role);
    window.setTimeout(() => {
      const ok = login(r.email, DEMO_PASSWORD);
      if (!ok) {
        setPending(null);
        setError('Demo credentials unavailable. Refresh and retry.');
        return;
      }
      complete(r.role);
    }, 180);
  }

  return (
    <div className="jali relative flex min-h-full flex-col overflow-hidden">
      <LoginAmbient reduced={reduced} />

      <main className="relative mx-auto flex w-full max-w-6xl flex-1 flex-col justify-center gap-10 px-5 py-10 md:px-8 md:py-16 lg:grid lg:grid-cols-[5fr_7fr] lg:gap-16">
        {/* Identity column */}
        <motion.section
          initial={reduced ? { opacity: 0 } : { opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="flex flex-col justify-center"
          aria-labelledby="portal-heading"
        >
          <Wordmark size="lg" withTagline />
          <h2 id="portal-heading" className="sr-only">
            SakshamAI secure sign-in
          </h2>
          <p className="mt-6 max-w-md text-sm leading-relaxed text-haze md:text-base">
            National energy-security command centre. Fuses geopolitical, maritime, price
            and refinery intelligence into a single live hazard picture — compressing a
            47-day response cycle to under six hours.
          </p>

          <ul className="mt-8 space-y-2.5 text-2xs" role="list">
            <TrustRow>Simulated environment · no live operational systems</TrustRow>
            <TrustRow>Role-scoped access · every session is RBAC-bounded</TrustRow>
            <TrustRow>Session activity logged to the audit ledger</TrustRow>
          </ul>

          <SessionClock className="mt-10" />
        </motion.section>

        {/* Sign-in column */}
        <motion.section
          initial={reduced ? { opacity: 0 } : { opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: reduced ? 0 : 0.12, duration: 0.45 }}
          className="rounded-md border border-rule bg-hull/85 p-6 shadow-[0_1px_0_rgb(var(--c-rule-hi)/0.4)_inset] backdrop-blur-md md:p-8 lg:p-10"
          aria-labelledby="signin-heading"
        >
          <header className="flex items-baseline justify-between gap-4">
            <div>
              <p className="eyebrow text-beacon">Secure access</p>
              <h1 id="signin-heading" className="mt-1 font-display text-xl font-bold text-ink md:text-2xl">
                Sign in to continue
              </h1>
            </div>
            <span className="font-mono text-[10px] uppercase tracking-ribbon text-haze">v1.0 · prod</span>
          </header>

          {notice && (
            <div
              role="status"
              className="mt-5 flex items-start gap-2 rounded-sm border border-beacon/40 bg-beacon/5 px-3 py-2 text-2xs text-ink"
            >
              <span aria-hidden className="mt-0.5 font-mono text-beacon">▸</span>
              <span>
                <span className="font-mono uppercase tracking-wider text-beacon">{notice.code}</span>
                <span className="mx-1.5 text-haze">·</span>
                {notice.message}
              </span>
            </div>
          )}

          <form onSubmit={submit} className="mt-6 space-y-4" noValidate>
            <div>
              <label htmlFor={emailId} className="eyebrow">
                Operator email
              </label>
              <input
                id={emailId}
                type="email"
                autoComplete="username"
                inputMode="email"
                required
                aria-invalid={error ? true : undefined}
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="operator@sakshamai.in"
                className="mt-1.5 block h-11 w-full rounded-sm border border-rule bg-abyss px-3 text-sm text-ink placeholder:text-haze/50 focus:border-beacon focus:outline-none focus:ring-1 focus:ring-beacon/60"
              />
            </div>

            <div>
              <div className="flex items-baseline justify-between">
                <label htmlFor={passwordId} className="eyebrow">
                  Passphrase
                </label>
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  aria-pressed={showPassword}
                  aria-label={showPassword ? 'Hide passphrase' : 'Show passphrase'}
                  className="inline-flex items-center gap-1 font-mono text-[10px] uppercase tracking-wider text-haze hover:text-ink"
                >
                  {showPassword ? <EyeOff className="h-3 w-3" /> : <Eye className="h-3 w-3" />}
                  {showPassword ? 'Hide' : 'Show'}
                </button>
              </div>
              <input
                id={passwordId}
                type={showPassword ? 'text' : 'password'}
                autoComplete="current-password"
                required
                aria-invalid={error ? true : undefined}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="mt-1.5 block h-11 w-full rounded-sm border border-rule bg-abyss px-3 text-sm text-ink placeholder:text-haze/50 focus:border-beacon focus:outline-none focus:ring-1 focus:ring-beacon/60"
              />
            </div>

            {error && (
              <div
                role="alert"
                aria-live="assertive"
                className="flex items-start gap-2 rounded-sm border border-tier-crisis/40 bg-tier-crisis/10 px-3 py-2 text-2xs text-tier-crisis"
              >
                <span aria-hidden className="mt-0.5 h-3 w-0.5 shrink-0 bg-tier-crisis" />
                <span>
                  <span className="font-mono uppercase tracking-wider">ERR · AUTH_INVALID</span>
                  <span className="mx-1.5 opacity-60">·</span>
                  {error}
                </span>
              </div>
            )}

            <button
              type="submit"
              disabled={pending !== null}
              className="group flex h-11 w-full items-center justify-center gap-2 rounded-sm border border-beacon bg-beacon/15 font-mono text-xs uppercase tracking-wider text-beacon transition-colors hover:bg-beacon/25 focus-visible:outline focus-visible:outline-2 focus-visible:outline-beacon disabled:cursor-not-allowed disabled:opacity-60"
            >
              {pending === 'form' ? (
                <>
                  <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden />
                  Authenticating…
                </>
              ) : (
                <>
                  <ShieldCheck className="h-3.5 w-3.5" aria-hidden />
                  Sign in
                  <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" aria-hidden />
                </>
              )}
            </button>
          </form>

          <div className="mt-7 border-t border-rule/70 pt-6">
            <div className="flex items-baseline justify-between gap-4">
              <div>
                <p className="eyebrow text-haze">Demo access</p>
                <h2 className="mt-1 font-display text-sm font-bold text-ink">Sign in as a role persona</h2>
              </div>
              <span className="hidden font-mono text-[10px] uppercase tracking-ribbon text-haze sm:inline">
                5 roles · shared key
              </span>
            </div>

            <ul className="mt-4 grid gap-2 md:grid-cols-2" role="list">
              {ROLE_LIST.map((r) => (
                <li key={r.role}>
                  <RoleCard
                    role={r}
                    busy={pending === r.role}
                    disabled={pending !== null && pending !== r.role}
                    onSelect={() => signInAs(r)}
                  />
                </li>
              ))}
            </ul>
          </div>
        </motion.section>
      </main>

      <footer className="relative border-t border-rule/40 px-5 py-4 text-center font-mono text-[10px] uppercase tracking-ribbon text-haze/70 md:px-8">
        Prototype · Simulated data · Not connected to live operational systems
      </footer>
    </div>
  );
}

/* ─────────────── Bits ─────────────── */

function TrustRow({ children }: { children: React.ReactNode }) {
  return (
    <li className="flex items-start gap-2 text-haze">
      <span aria-hidden className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-beacon" />
      <span>{children}</span>
    </li>
  );
}

const ROLE_ICONS: Record<UserRole, React.ComponentType<{ className?: string }>> = {
  control_room: Radio,
  refinery_manager: Factory,
  logistics: Truck,
  policy_analyst: FileText,
  executive: Briefcase,
};

function RoleCard({
  role,
  busy,
  disabled,
  onSelect,
}: {
  role: RoleDef;
  busy: boolean;
  disabled: boolean;
  onSelect: () => void;
}) {
  const Icon = ROLE_ICONS[role.role];
  const scope = role.access.length;
  return (
    <button
      type="button"
      onClick={onSelect}
      disabled={disabled}
      aria-label={`Sign in as ${role.label} — ${role.org}`}
      className="group relative flex w-full items-start gap-3 rounded-sm border border-rule bg-hull/60 p-3 text-left transition-colors hover:border-rule-hi hover:bg-hull focus-visible:border-beacon focus-visible:outline focus-visible:outline-1 focus-visible:outline-beacon disabled:cursor-not-allowed disabled:opacity-50"
    >
      <span
        aria-hidden
        className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-sm border border-rule bg-abyss text-beacon group-hover:border-beacon/60"
      >
        <Icon className="h-4 w-4" />
      </span>
      <span className="min-w-0 flex-1">
        <span className="flex items-center justify-between gap-2">
          <span className="truncate text-2xs font-semibold text-ink">{role.label}</span>
          <span className="shrink-0 font-mono text-[9px] uppercase tracking-ribbon text-haze">
            {scope} mod
          </span>
        </span>
        <span className="mt-0.5 block truncate font-mono text-[10px] text-haze">{role.org}</span>
        <span className="mt-1 line-clamp-2 block text-[11px] leading-snug text-haze/90">{role.blurb}</span>
      </span>
      <span
        aria-hidden
        className="mt-0.5 shrink-0 self-center font-mono text-[10px] uppercase tracking-wider text-beacon"
      >
        {busy ? <Loader2 className="h-3 w-3 animate-spin" /> : '→'}
      </span>
    </button>
  );
}

function SessionClock({ className }: { className?: string }) {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(id);
  }, []);
  const time = now.toLocaleTimeString('en-IN', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
    timeZone: 'Asia/Kolkata',
  });
  const date = now.toLocaleDateString('en-IN', {
    weekday: 'short',
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    timeZone: 'Asia/Kolkata',
  });
  return (
    <div className={`inline-flex items-center gap-3 rounded-sm border border-rule bg-abyss/60 px-3 py-2 font-mono text-2xs text-haze ${className ?? ''}`}>
      <span className="flex items-center gap-1.5">
        <span aria-hidden className="h-1.5 w-1.5 animate-pulse rounded-full bg-beacon" />
        <span className="uppercase tracking-ribbon text-beacon">IST</span>
      </span>
      <span className="text-ink" aria-live="off">
        {time}
      </span>
      <span className="text-haze/70">{date}</span>
    </div>
  );
}

function reasonToNotice(reason: string | null): { code: string; message: string } | null {
  if (!reason) return null;
  switch (reason) {
    case 'session-ended':
      return { code: 'SESSION · TIMEOUT', message: 'Your session ended. Sign in to resume.' };
    case 'unauthorized':
      return { code: 'ACCESS · DENIED', message: 'Your role cannot reach that module. Sign in with an authorised account.' };
    case 'signed-out':
      return { code: 'SIGNED · OUT', message: 'You have been signed out.' };
    default:
      return null;
  }
}

function LoginAmbient({ reduced }: { reduced: boolean }) {
  const ref = useRef<HTMLDivElement>(null);
  return (
    <div ref={ref} className="pointer-events-none absolute inset-0 hidden overflow-hidden sm:block" aria-hidden>
      <Spotlight className="-left-1/4 -top-1/3" />
      <svg
        className="absolute left-1/2 top-1/2 h-[560px] w-[560px] -translate-x-1/2 -translate-y-1/2 opacity-20 md:h-[720px] md:w-[720px]"
        viewBox="0 0 400 400"
        fill="none"
      >
        <circle cx="200" cy="200" r="150" stroke="rgb(var(--c-beacon))" strokeWidth="0.5" />
        <ellipse cx="200" cy="200" rx="180" ry="70" stroke="rgb(var(--c-beacon))" strokeWidth="0.5" />
        <ellipse cx="200" cy="200" rx="70" ry="180" stroke="rgb(var(--c-rule))" strokeWidth="0.5" />
        {!reduced && (
          <circle r="3" fill="rgb(var(--c-marigold))">
            <animateMotion dur="18s" repeatCount="indefinite" path="M200,50 a150,150 0 1,1 -0.1,0" />
          </circle>
        )}
      </svg>
    </div>
  );
}
