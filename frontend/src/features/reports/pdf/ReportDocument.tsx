import { Document, Page, Text, View, StyleSheet, Font } from '@react-pdf/renderer';
import type { ReportPayload } from './generateReport';

// Register Mukta (Latin) + a Devanagari face for the सक्षम wordmark. woff files
// live in public/fonts. If a browser/env can't parse them, generateReport falls
// back to a Latin-only render (see useDeva flag).
let registered = false;
export function registerFonts() {
  if (registered) return;
  Font.register({
    family: 'Mukta',
    fonts: [
      { src: '/fonts/mukta-latin-500.woff', fontWeight: 500 },
      { src: '/fonts/mukta-latin-700.woff', fontWeight: 700 },
    ],
  });
  Font.register({ family: 'MuktaDeva', src: '/fonts/mukta-devanagari-600.woff' });
  registered = true;
}

// @react-pdf cannot read CSS variables, so these are the fixed LIGHT-paper
// palette literals (Sodium Command, print register). No blue/cyan anywhere.
const INK = '#241C12'; // Espresso — primary ink / headings
const HAZE = '#6E6250'; // Umber — secondary text
const RULE = '#C4BBA9'; // Taupe — hairline rules
const ACCENT = '#A85F08'; // Sodium-deep — accent (was BEACON/MARIGOLD)
const TIER: Record<string, string> = {
  optimal: '#1F8F52',
  early_friction: '#9A7A16',
  significant_disruption: '#B4531A',
  critical_crisis: '#C0342D',
};

function styles(useDeva: boolean) {
  const body = useDeva ? 'Mukta' : 'Helvetica';
  return StyleSheet.create({
    page: { paddingTop: 48, paddingHorizontal: 44, paddingBottom: 56, fontFamily: body, color: INK, fontSize: 10 },
    brandRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 4 },
    deva: { fontFamily: useDeva ? 'MuktaDeva' : 'Helvetica', fontSize: 20, color: INK },
    ai: { fontFamily: useDeva ? 'Mukta' : 'Helvetica', fontWeight: 700, fontSize: 20, color: ACCENT, marginLeft: 3 },
    eyebrow: { fontSize: 8, letterSpacing: 2, color: HAZE, textTransform: 'uppercase' },
    h1: { fontSize: 22, color: INK, fontWeight: 700, marginTop: 10 },
    coverMeta: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 6 },
    hr: { borderBottomWidth: 1, borderBottomColor: RULE, marginVertical: 14 },
    sectionTitle: { fontSize: 11, color: INK, fontWeight: 700, marginBottom: 6, letterSpacing: 0.5 },
    scoreRow: { flexDirection: 'row', alignItems: 'flex-end', gap: 10 },
    scoreNum: { fontSize: 46, fontWeight: 700 },
    label: { fontSize: 8, color: HAZE, textTransform: 'uppercase', letterSpacing: 1 },
    row: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 4, borderBottomWidth: 0.5, borderBottomColor: RULE },
    cell: { fontSize: 9, color: INK },
    tierPill: { fontSize: 9, fontWeight: 700, paddingHorizontal: 6, paddingVertical: 2, borderRadius: 2, color: '#fff' },
    footer: { position: 'absolute', bottom: 28, left: 44, right: 44, borderTopWidth: 1, borderTopColor: RULE, paddingTop: 8, fontSize: 7.5, color: HAZE },
    chip: { fontSize: 8, color: ACCENT, fontWeight: 700 },
  });
}

export function ReportDocument({ payload, useDeva }: { payload: ReportPayload; useDeva: boolean }) {
  const s = styles(useDeva);
  const tierColor = TIER[payload.riskTier] ?? INK;
  return (
    <Document title={payload.title} author="SakshamAI">
      <Page size="A4" style={s.page}>
        {/* Cover */}
        <View style={s.brandRow}>
          <Text style={s.deva}>{useDeva ? 'सक्षम' : 'SAKSHAM'}</Text>
          <Text style={s.ai}>AI</Text>
        </View>
        <Text style={s.eyebrow}>National Energy Security Command · {payload.kindLabel}</Text>
        <Text style={s.h1}>{payload.title}</Text>
        <View style={s.coverMeta}>
          <Text style={s.label}>Ref {payload.id}</Text>
          <Text style={s.label}>Corridor · {payload.corridorName}</Text>
          <Text style={s.label}>Generated {payload.generatedAt}</Text>
        </View>

        <View style={s.hr} />

        {/* Hazard */}
        <Text style={s.sectionTitle}>Fused Hazard Assessment</Text>
        <View style={s.scoreRow}>
          <Text style={[s.scoreNum, { color: tierColor }]}>{payload.hazardScore}</Text>
          <Text style={{ color: HAZE, marginBottom: 8 }}>/ 100</Text>
          <View style={[s.tierPill, { backgroundColor: tierColor, marginBottom: 10 }]}>
            <Text>{payload.riskTierLabel}</Text>
          </View>
          <Text style={{ color: HAZE, marginBottom: 10, marginLeft: 6 }}>
            confidence {payload.confidence.toFixed(2)}
            {payload.degraded ? '  ·  partial data' : ''}
          </Text>
        </View>

        <View style={s.hr} />

        {/* Active hazards */}
        <Text style={s.sectionTitle}>Active Vessel Deviations ({payload.deviations.length})</Text>
        {payload.deviations.length === 0 ? (
          <Text style={s.cell}>No active deviations on this corridor.</Text>
        ) : (
          payload.deviations.slice(0, 8).map((d, i) => (
            <View style={s.row} key={i}>
              <Text style={[s.cell, { width: '40%' }]}>{d.name} · {d.vesselClass}</Text>
              <Text style={[s.cell, { width: '35%', color: HAZE }]}>{d.type}</Text>
              <Text style={[s.cell, { width: '25%', textAlign: 'right' }]}>{d.magnitude}% severity</Text>
            </View>
          ))
        )}

        <View style={s.hr} />

        {/* Recommendation */}
        <Text style={s.sectionTitle}>Recommendation · {payload.recommendation.plantName}</Text>
        <Text style={{ fontSize: 11, color: INK, fontWeight: 700, marginBottom: 3 }}>
          {payload.recommendation.headline}
        </Text>
        <Text style={{ fontSize: 9, color: INK, lineHeight: 1.5, marginBottom: 8 }}>
          {payload.recommendation.rationale}
        </Text>
        <View style={[s.row, { borderBottomColor: INK }]}>
          <Text style={[s.label, { width: '32%' }]}>Grade</Text>
          <Text style={[s.label, { width: '20%' }]}>Source</Text>
          <Text style={[s.label, { width: '16%' }]}>Verdict</Text>
          <Text style={[s.label, { width: '12%', textAlign: 'right' }]}>Match</Text>
          <Text style={[s.label, { width: '10%', textAlign: 'right' }]}>ETA</Text>
          <Text style={[s.label, { width: '10%', textAlign: 'right' }]}>$/bbl</Text>
        </View>
        {payload.recommendation.options.map((o, i) => (
          <View style={s.row} key={i}>
            <Text style={[s.cell, { width: '32%' }]}>{o.crudeName}</Text>
            <Text style={[s.cell, { width: '20%', color: HAZE }]}>{o.source}</Text>
            <Text style={[s.cell, { width: '16%', color: o.verdict === 'pass' ? TIER.optimal : o.verdict === 'fail' ? TIER.critical_crisis : TIER.early_friction }]}>
              {o.verdict}
            </Text>
            <Text style={[s.cell, { width: '12%', textAlign: 'right' }]}>{o.matchScore}%</Text>
            <Text style={[s.cell, { width: '10%', textAlign: 'right' }]}>{o.etaDays}d</Text>
            <Text style={[s.cell, { width: '10%', textAlign: 'right' }]}>${o.pricePerBbl.toFixed(0)}</Text>
          </View>
        ))}

        <Text style={s.footer}>
          Generated by SakshamAI · National Energy Security Command. This is a DEMO document
          produced from SIMULATED data for evaluation only — not an operational or official
          record. Figures are synthetic.
        </Text>
      </Page>
    </Document>
  );
}
