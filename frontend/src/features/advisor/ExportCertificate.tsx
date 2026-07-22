import { useState } from 'react';
import { Panel } from '@/components/ui/Panel';
import { Button } from '@/components/ui/Button';
import { useReportJob } from '@/hooks/useReportJob';
import { useSelectionStore } from '@/store/selectionStore';
import { fmtDateTime } from '@/lib/format';
import { buildReportPayload, downloadBlob, renderReportPdf } from '@/features/reports/pdf/generateReport';

/** One-click certificate export: async job with a progress indicator (~5s). */
export function ExportCertificate() {
  const { job, generate, reset, isRunning } = useReportJob();
  const routeId = useSelectionStore((s) => s.routeId);
  const [busy, setBusy] = useState(false);

  async function download() {
    if (!job) return;
    setBusy(true);
    try {
      const payload = await buildReportPayload(routeId, 'certificate', job.title, job.id);
      const blob = await renderReportPdf(payload);
      downloadBlob(blob, `${job.id}.pdf`);
    } finally {
      setBusy(false);
    }
  }

  return (
    <Panel title="Report Generation Agent" className="h-full">
      <div className="flex h-full flex-col">
        <p className="text-xs leading-relaxed text-mute">
          Produce an audit-ready reserve-cover certificate capturing the current national risk
          picture, corridor status and recommended posture.
        </p>

        <div className="mt-4 flex-1">
          {!job && (
            <div className="rounded-sm border border-dashed border-hairline px-4 py-8 text-center">
              <p className="font-mono text-2xs uppercase tracking-ribbon text-mute">
                No active job
              </p>
            </div>
          )}

          {job && (
            <div className="rounded-sm border border-hairline bg-void/40 p-4">
              <div className="flex items-center justify-between">
                <span className="font-mono text-2xs uppercase tracking-wider text-signal">
                  {job.id}
                </span>
                <span className="font-mono text-2xs text-mute">
                  {job.status === 'generating'
                    ? `${job.progress ?? 0}%`
                    : job.status === 'available'
                      ? 'complete'
                      : 'failed'}
                </span>
              </div>
              <p className="mt-1 font-display text-sm text-ink">{job.title}</p>

              <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-elevated">
                <div
                  className="h-full rounded-full bg-signal transition-all duration-300"
                  style={{ width: `${job.status === 'available' ? 100 : job.progress ?? 0}%` }}
                />
              </div>

              {job.status === 'available' && (
                <div className="mt-3 flex items-center gap-2">
                  <Button variant="primary" size="sm" disabled={busy} onClick={download}>
                    {busy ? 'Rendering…' : '↓ Download PDF'}
                  </Button>
                  <span className="font-mono text-2xs text-mute">
                    {fmtDateTime(job.createdAt)} · {job.sizeKb} KB
                  </span>
                </div>
              )}
            </div>
          )}
        </div>

        <div className="mt-4 flex items-center gap-2">
          <Button
            variant="primary"
            onClick={() => generate('certificate', 'Reserve Cover Certificate')}
            disabled={isRunning}
          >
            {isRunning ? 'Generating…' : 'Export Certificate'}
          </Button>
          {job && !isRunning && (
            <Button variant="ghost" size="sm" onClick={reset}>
              Clear
            </Button>
          )}
        </div>
      </div>
    </Panel>
  );
}
