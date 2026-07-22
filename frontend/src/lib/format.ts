// Small formatting helpers shared across telemetry displays.

function ensureUtcIso(iso: string): string {
  if (!iso) return iso;
  if (iso.endsWith('Z') || iso.includes('+') || (iso.includes('-') && iso.split('-').length > 3)) {
    return iso;
  }
  if (iso.includes('T')) {
    return `${iso}Z`;
  }
  if (iso.includes(' ')) {
    return `${iso.replace(' ', 'T')}Z`;
  }
  return iso;
}

export function fmtTime(iso: string): string {
  const d = new Date(ensureUtcIso(iso));
  return d.toLocaleTimeString('en-GB', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });
}

export function fmtDate(iso: string): string {
  return new Date(ensureUtcIso(iso)).toLocaleDateString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

export function fmtDateTime(iso: string): string {
  return `${fmtDate(iso)} · ${fmtTime(iso)}`;
}

/** "3s ago", "4m ago" — compact relative time for status ribbons. */
export function fmtAgo(iso: string, now = Date.now()): string {
  const secs = Math.max(0, Math.round((now - new Date(ensureUtcIso(iso)).getTime()) / 1000));
  if (secs < 60) return `${secs}s`;
  const mins = Math.floor(secs / 60);
  if (mins < 60) return `${mins}m ${secs % 60}s`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ${mins % 60}m`;
  return `${Math.floor(hrs / 24)}d`;
}

export function fmtLatLon(lat: number, lon: number): string {
  const ns = lat >= 0 ? 'N' : 'S';
  const ew = lon >= 0 ? 'E' : 'W';
  return `${Math.abs(lat).toFixed(3)}°${ns} ${Math.abs(lon).toFixed(3)}°${ew}`;
}

export function fmtUsd(n: number): string {
  return `$${n.toFixed(2)}`;
}

export function clamp(n: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, n));
}

/** Deterministic pseudo-random in [0,1) from a numeric seed — no Math.random. */
export function seeded(seed: number): number {
  const x = Math.sin(seed * 12.9898) * 43758.5453;
  return x - Math.floor(x);
}
