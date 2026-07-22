import { Page, PageHeader } from '@/components/layout/PageHeader';
import { StatTile } from '@/components/ui/StatTile';
import { SprReservePanel } from './SprReservePanel';
import { CorridorHeatmapMini } from './CorridorHeatmapMini';
import { ExportCertificate } from './ExportCertificate';
import { useCorridorRisks, useVessels } from '@/hooks/queries';
import { cssColor, tierColorKey, tierForScore } from '@/lib/riskTiers';

/** National Ministry Command Dashboard — macro, multi-corridor view. */
export function AdvisorDashboard() {
  const risks = useCorridorRisks();
  const vessels = useVessels();

  const avgHazard = risks.data?.length
    ? Math.round(risks.data.reduce((a, b) => a + b.hazardScore, 0) / risks.data.length)
    : 0;
  const corridorsAtRisk = risks.data?.filter((r) => r.hazardScore < 65).length ?? 0;
  const deviating = vessels.data?.filter((v) => v.deviation).length ?? 0;

  return (
    <Page>
      <PageHeader eyebrow="Ministry of Petroleum & Natural Gas" title="National Command Dashboard" />

      <div className="mb-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatTile
          label="National Avg Hazard"
          value={avgHazard}
          suffix="/ 100"
          accent={cssColor(`--c-tier-${tierColorKey(tierForScore(avgHazard))}`)}
        />
        <StatTile label="Corridors at Risk" value={corridorsAtRisk} suffix={`/ ${risks.data?.length ?? 0}`} />
        <StatTile label="Vessels Deviating" value={deviating} hint="AIS agent" />
        <StatTile label="Import Dependence" value={88} suffix="%" hint="crude, illustrative" />
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <div className="lg:col-span-4">
          <SprReservePanel />
        </div>
        <div className="lg:col-span-4">
          <CorridorHeatmapMini />
        </div>
        <div className="lg:col-span-4">
          <ExportCertificate />
        </div>
      </div>
    </Page>
  );
}
