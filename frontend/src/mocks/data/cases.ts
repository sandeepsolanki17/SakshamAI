import type { HistoricalCase } from '@/types';

// Illustrative historical analogues surfaced by the Recommendation Agent.
// Clearly labelled as reference cases within the demo, not live claims.
export const HISTORICAL_CASES: HistoricalCase[] = [
  {
    id: 'case-2019-hormuz',
    title: 'Gulf of Oman tanker incidents',
    year: 2019,
    corridor: 'Strait of Hormuz',
    outcome: 'War-risk premiums spiked; cargoes rerouted, +6 day avg ETA.',
    similarity: 0.82,
  },
  {
    id: 'case-2021-suez',
    title: 'Suez Canal blockage',
    year: 2021,
    corridor: 'Red Sea — Bab-el-Mandeb',
    outcome: '12% of seaborne crude delayed; Cape reroute added ~14 days.',
    similarity: 0.61,
  },
  {
    id: 'case-2024-redsea',
    title: 'Red Sea shipping diversions',
    year: 2024,
    corridor: 'Red Sea — Bab-el-Mandeb',
    outcome: 'Sustained Cape of Good Hope rerouting; freight rates +140%.',
    similarity: 0.74,
  },
  {
    id: 'case-2022-price',
    title: 'Post-sanctions crude realignment',
    year: 2022,
    corridor: 'Arabian Sea Approach',
    outcome: 'Discounted grades absorbed; refinery slate rebalanced in 3 weeks.',
    similarity: 0.68,
  },
];
