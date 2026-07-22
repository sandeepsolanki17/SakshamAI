import { useEffect, useRef, useState } from 'react';
import { Page, PageHeader } from '@/components/layout/PageHeader';
import { Panel } from '@/components/ui/Panel';
import { Button } from '@/components/ui/Button';
import { DataState, EmptyState } from '@/components/ui/states';
import { SkeletonLines } from '@/components/ui/Skeleton';
import { useReports, useRoutes } from '@/hooks/queries';
import { useReportJob } from '@/hooks/useReportJob';
import { useSelectionStore } from '@/store/selectionStore';
import { buildReportPayload, downloadBlob, renderReportPdf } from './pdf/generateReport';
import { fmtDateTime } from '@/lib/format';
import { cn } from '@/lib/cn';
import type { ReportCertificate } from '@/types';

const KIND_LABEL: Record<ReportCertificate['kind'], string> = {
  situation: 'Situation Report',
  certificate: 'Certificate',
  audit: 'Audit Trail',
};

const KIND_OPTIONS: Array<{ kind: ReportCertificate['kind']; title: string }> = [
  { kind: 'situation', title: 'Corridor Situation Report' },
  { kind: 'certificate', title: 'Reserve Cover Certificate' },
  { kind: 'audit', title: 'Sourcing Decision Audit Trail' },
];

export function ReportsView() {
  const reports = useReports();
  const routes = useRoutes();
  const routeId = useSelectionStore((s) => s.routeId);
  const { job, generate, isRunning } = useReportJob();
  const [kindIdx, setKindIdx] = useState(0);
  const [pdfBlob, setPdfBlob] = useState<Blob | null>(null);
  const [rendering, setRendering] = useState(false);
  const [downloadingId, setDownloadingId] = useState<string | null>(null);
  const autoDownloaded = useRef<string | null>(null);

  const route = routes.data?.find((r) => r.id === routeId);

  // Kick off the job (progress) + build the real PDF in parallel.
  async function onGenerate() {
    const opt = KIND_OPTIONS[kindIdx];
    setPdfBlob(null);
    autoDownloaded.current = null;
    setRendering(true);
    void generate(opt.kind, opt.title);
    try {
      const payload = await buildReportPayload(routeId, opt.kind, opt.title, `TMP-${opt.kind}`);
      const blob = await renderReportPdf(payload);
      setPdfBlob(blob);
    } finally {
      setRendering(false);
    }
  }

  // Auto-download once the job completes and the PDF is ready.
  useEffect(() => {
    if (job?.status === 'available' && pdfBlob && autoDownloaded.current !== job.id) {
      autoDownloaded.current = job.id;
      downloadBlob(pdfBlob, `${job.id}.pdf`);
    }
  }, [job?.status, job?.id, pdfBlob]);

  // Generate a fresh PDF on demand for a library entry.
  async function downloadExisting(r: ReportCertificate) {
    setDownloadingId(r.id);
    try {
      const payload = await buildReportPayload(routeId, r.kind, r.title, r.id);
      const blob = await renderReportPdf(payload);
      downloadBlob(blob, `${r.id}.pdf`);
    } finally {
      setDownloadingId(null);
    }
  }

  return (
    <Page>
      <PageHeader eyebrow="Audit-ready output" title="Reports & Certificates" />
      {route && (
        <p className="-mt-2 mb-4 font-mono text-2xs uppercase tracking-wider text-haze">
          Report scope · {route.label} · corridor {route.corridorId}
        </p>
      )}

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <Panel title="Generate New Report" className="lg:col-span-1">
          <label className="mb-3 block">
            <span className="eyebrow">Report type</span>
            <div className="relative mt-1.5">
              <select
                value={kindIdx}
                onChange={(e) => setKindIdx(Number(e.target.value))}
                className="w-full appearance-none rounded-sm border border-rule bg-elevated py-2 pl-3 pr-9 font-mono text-2xs uppercase tracking-wider text-ink hover:border-haze focus:border-beacon"
              >
                {KIND_OPTIONS.map((o, i) => (
                  <option key={o.kind} value={i}>{o.title}</option>
                ))}
              </select>
              <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 font-mono text-2xs text-haze">▾</span>
            </div>
          </label>

          <Button variant="primary" className="w-full" disabled={isRunning} onClick={onGenerate}>
            {isRunning ? `Generating… ${job?.progress ?? 0}%` : 'Generate PDF Report'}
          </Button>

          {job && (
            <div className="mt-3 rounded-sm border border-rule bg-void/40 p-3">
              <div className="flex items-center justify-between">
                <span className="font-mono text-2xs uppercase tracking-wider text-beacon">{job.id}</span>
                <span className="font-mono text-2xs text-haze">
                  {job.status === 'available' ? (pdfBlob ? 'ready' : rendering ? 'rendering…' : 'ready') : `${job.progress ?? 0}%`}
                </span>
              </div>
              <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-elevated">
                <div className="h-full rounded-full bg-beacon transition-all duration-300" style={{ width: `${job.status === 'available' ? 100 : job.progress ?? 0}%` }} />
              </div>
              {job.status === 'available' && pdfBlob && (
                <Button variant="primary" size="sm" className="mt-3 w-full" onClick={() => downloadBlob(pdfBlob, `${job.id}.pdf`)}>
                  ↓ Download {job.id}.pdf
                </Button>
              )}
            </div>
          )}
          <p className="mt-3 font-mono text-2xs leading-relaxed text-haze">
            Generates a real, downloadable PDF from live corridor state — hazard score, active
            deviations and the current recommendation.
          </p>
        </Panel>

        <Panel title="Available Documents" className="lg:col-span-2">
          <DataState
            isLoading={reports.isLoading}
            isError={reports.isError}
            data={reports.data}
            onRetry={() => reports.refetch()}
            isEmpty={(d) => d.length === 0}
            loading={<SkeletonLines rows={5} />}
            empty={<EmptyState title="No reports yet" message="Generate a report to populate the library." />}
          >
            {(data) => (
              <ul className="space-y-2">
                {data.map((r) => (
                  <li key={r.id} className="flex items-center justify-between gap-3 rounded-sm border border-rule bg-void/40 p-3">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-2xs text-beacon">{r.id}</span>
                        <span className="truncate font-display text-sm font-semibold text-ink">{r.title}</span>
                      </div>
                      <p className="mt-0.5 font-mono text-2xs text-haze">
                        {KIND_LABEL[r.kind]} · {fmtDateTime(r.createdAt)}
                        {r.sizeKb ? ` · ${r.sizeKb} KB` : ''}
                      </p>
                    </div>
                    <div className="shrink-0">
                      {r.status === 'available' ? (
                        <Button variant="outline" size="sm" disabled={downloadingId === r.id} onClick={() => downloadExisting(r)}>
                          {downloadingId === r.id ? '…' : '↓ PDF'}
                        </Button>
                      ) : (
                        <span className={cn('font-mono text-2xs uppercase tracking-wider', r.status === 'generating' ? 'text-tier-friction' : 'text-tier-crisis')}>
                          {r.status === 'generating' ? `${r.progress ?? 0}%` : 'failed'}
                        </span>
                      )}
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </DataState>
        </Panel>
      </div>
    </Page>
  );
}
