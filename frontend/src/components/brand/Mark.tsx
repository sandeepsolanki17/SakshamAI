/** Compact HUD reticle-and-arc mark echoing the hazard gauge + globe signature. */
export function Mark({ size = 28 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" fill="none" aria-hidden>
      {/* reticle brackets */}
      <path d="M1 6V1h5" stroke="rgb(var(--c-beacon))" strokeWidth="1.5" />
      <path d="M31 26v5h-5" stroke="rgb(var(--c-beacon))" strokeWidth="1.5" />
      {/* globe arcs */}
      <circle cx="16" cy="16" r="9.5" stroke="rgb(var(--c-rule))" strokeWidth="1.5" />
      <path
        d="M16 6.5a9.5 9.5 0 0 1 0 19"
        stroke="rgb(var(--c-beacon))"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
      <path d="M6.5 16h19" stroke="rgb(var(--c-beacon) / 0.5)" strokeWidth="1.2" />
      {/* orbit dot */}
      <circle cx="25.5" cy="16" r="1.8" fill="rgb(var(--c-marigold))" />
    </svg>
  );
}
