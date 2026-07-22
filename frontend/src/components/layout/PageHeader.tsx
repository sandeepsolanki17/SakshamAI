import type { ReactNode } from 'react';

export function PageHeader({
  eyebrow,
  title,
  children,
}: {
  eyebrow: string;
  title: string;
  children?: ReactNode;
}) {
  return (
    <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
      <div>
        <p className="eyebrow text-signal">{eyebrow}</p>
        <h1 className="mt-1 font-display text-xl font-bold tracking-tight text-ink sm:text-2xl">
          {title}
        </h1>
      </div>
      {children && <div className="flex flex-wrap items-center gap-2">{children}</div>}
    </div>
  );
}

/** Standard page padding wrapper. */
export function Page({ children }: { children: ReactNode }) {
  return <div className="mx-auto max-w-[1600px] p-4 sm:p-6">{children}</div>;
}
