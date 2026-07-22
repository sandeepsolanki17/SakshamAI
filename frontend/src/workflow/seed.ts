import type { WorkflowThread } from './types';

/**
 * Seeded in-flight threads — 3 issues at different stages so every role's
 * inbox has something real to show from first login. IDs reference live
 * simulation entities (corridors/routes/vessels from src/mocks). All
 * figures simulated. Actor names match the seeded role identities in
 * src/auth/roles.ts.
 */

const minsAgo = (m: number) => new Date(Date.now() - m * 60_000).toISOString();
const minsAhead = (m: number) => new Date(Date.now() + m * 60_000).toISOString();

export function seedThreads(): WorkflowThread[] {
  return [
    {
      id: 'wf-101',
      priority: 'critical',
      incident: 'VLCC speed collapse on the Hormuz approach',
      recommendation: 'Divert Basra–Jamnagar liftings via the Cape reroute corridor',
      confidence: 92,
      reasoning: 'Historical pattern match — 3 comparable Hormuz constriction events (simulated)',
      impact: '4 laden VLCCs at risk of 30h+ holding; ~2.1 days refinery cover exposure (simulated)',
      stage: 'under_analysis',
      assignedAnalyst: 'Dr. S. Menon',
      stageEta: minsAhead(35),
      corridorId: 'hormuz',
      routeId: 'route-basra-jamnagar',
      vesselId: 'v-1',
      riskTier: 'significant_disruption',
      createdAt: minsAgo(74),
      events: [
        { stage: 'detected', by: 'control_room', actor: 'K. Rao', at: minsAgo(74), note: 'Coordinated speed drop across 4 tracked vessels' },
        { stage: 'assessment_requested', by: 'control_room', actor: 'K. Rao', at: minsAgo(68) },
        { stage: 'under_analysis', by: 'policy_analyst', actor: 'Dr. S. Menon', at: minsAgo(51) },
      ],
    },
    {
      id: 'wf-102',
      priority: 'high',
      incident: 'Red Sea war-risk premium spike affecting Suez liftings',
      recommendation: 'Hold Sidi Kerir–Vadinar nominations 48h pending premium settlement',
      confidence: 84,
      reasoning: 'Premium trajectory matches Feb window that self-corrected in 41h (simulated)',
      impact: 'Freight cost +18% on 2 in-transit Suezmax liftings (simulated)',
      stage: 'findings_submitted',
      assignedAnalyst: 'Dr. S. Menon',
      stageEta: minsAhead(90),
      corridorId: 'red_sea',
      routeId: 'route-sidi-kerir-vadinar',
      riskTier: 'early_friction',
      createdAt: minsAgo(190),
      events: [
        { stage: 'detected', by: 'control_room', actor: 'K. Rao', at: minsAgo(190) },
        { stage: 'assessment_requested', by: 'control_room', actor: 'K. Rao', at: minsAgo(180) },
        { stage: 'under_analysis', by: 'policy_analyst', actor: 'Dr. S. Menon', at: minsAgo(155) },
        { stage: 'findings_submitted', by: 'policy_analyst', actor: 'Dr. S. Menon', at: minsAgo(40), note: 'Hold recommended; premium curve flattening' },
      ],
    },
    {
      id: 'wf-103',
      priority: 'routine',
      incident: 'Malacca transit congestion — eastbound product carriers',
      recommendation: 'Re-sequence Dumai–Paradip arrivals to off-peak berth windows',
      confidence: 77,
      reasoning: 'Berth queue model on 30-day congestion baseline (simulated)',
      impact: 'Avoids ~9h demurrage per carrier at Paradip (simulated)',
      stage: 'executing',
      assignedAnalyst: 'Dr. S. Menon',
      stageEta: minsAhead(240),
      corridorId: 'malacca',
      routeId: 'route-dumai-paradip',
      riskTier: 'early_friction',
      createdAt: minsAgo(320),
      events: [
        { stage: 'detected', by: 'control_room', actor: 'K. Rao', at: minsAgo(320) },
        { stage: 'assessment_requested', by: 'control_room', actor: 'K. Rao', at: minsAgo(300) },
        { stage: 'under_analysis', by: 'policy_analyst', actor: 'Dr. S. Menon', at: minsAgo(280) },
        { stage: 'findings_submitted', by: 'policy_analyst', actor: 'Dr. S. Menon', at: minsAgo(210) },
        { stage: 'approved', by: 'executive', actor: 'R. Iyer', at: minsAgo(95), note: 'Approved as recommended' },
        { stage: 'executing', by: 'logistics', actor: 'A. Fernandes', at: minsAgo(60) },
      ],
    },
  ];
}
