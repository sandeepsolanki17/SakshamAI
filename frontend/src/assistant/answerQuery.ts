import { tierMeta } from '@/lib/riskTiers';
import type { RiskTier } from '@/types';
import type { AssistantAnswer, AssistantChip, AssistantContext } from './types';

/**
 * THE SWAP SEAM. A local, deterministic context-matching engine — NOT an LLM
 * call. It pattern-matches the query against the live `AssistantContext` and
 * composes an answer. No API key is used or required.
 *
 * To move to a real (backend-proxied) LLM later, replace ONLY this function with
 * a network call that sends { query, context } to your server — the UI and the
 * context assembler stay unchanged. Never place an LLM API key in this frontend.
 */
export function answerQuery(query: string, ctx: AssistantContext): AssistantAnswer {
  const q = query.toLowerCase().trim();
  const has = (...words: string[]) => words.some((w) => q.includes(w));

  if (!q) return help();

  // Corridor / plant entity detection
  const corridor = ctx.corridors.find((c) => {
    const n = c.name.toLowerCase();
    return (
      q.includes(c.id.replace('_', ' ')) ||
      (c.id === 'hormuz' && has('hormuz', 'persian gulf', 'gulf')) ||
      (c.id === 'red_sea' && has('red sea', 'bab', 'mandeb', 'suez')) ||
      (c.id === 'malacca' && has('malacca', 'malaysia', 'singapore')) ||
      (c.id === 'arabian_sea' && has('arabian', 'mumbai')) ||
      n.split(' ').some((w) => w.length > 4 && q.includes(w))
    );
  });

  // 1. Help / greeting
  if (has('help', 'hello', 'hi ', 'what can you', 'who are you') || q === 'hi') return help();

  // 2. Projection / what-if
  if (has('what if', 'what happens', 'if it', 'stays', 'project', 'forecast', 'likely', 'escalat', 'worsen')) {
    return projection(ctx, corridor);
  }

  // 3. Reserve / SPR
  if (has('reserve', 'spr', 'cover', 'buffer', 'days of', 'stockpile')) {
    const c: AssistantChip[] = [
      { label: 'SPR cover', value: `${ctx.spr.daysCover.toFixed(1)} d`, tone: ctx.spr.daysCover < ctx.spr.targetDays * 0.85 ? 'warn' : 'ok' },
      { label: 'Target', value: `${ctx.spr.targetDays} d` },
    ];
    const tight = ctx.plants.filter((p) => p.bufferDays <= 7);
    return {
      text: `Strategic reserve cover is **${ctx.spr.daysCover.toFixed(1)} days** against a ${ctx.spr.targetDays}-day target${
        ctx.spr.daysCover < ctx.spr.targetDays ? ' — below target' : ''
      }. ${tight.length ? `Tightest plant buffers: ${tight.map((p) => `${p.name} (${p.bufferDays}d)`).join(', ')}.` : 'All plant buffers are comfortable.'}`,
      chips: c,
      followups: ['What should we do about the worst corridor?', 'Which vessels are deviating?'],
    };
  }

  // 4. Recommendation / action
  if (has('recommend', 'should we', 'what do', 'action', 'sourcing', 'alternativ', 'reroute', 'mitigat', 'do about')) {
    if (!ctx.recommendation) return { text: 'No active recommendation — corridors are stable.' };
    const r = ctx.recommendation;
    return {
      text: `For **${r.corridor}** → ${r.plantName}: ${r.headline}.${
        r.topOption ? ` Top compatible grade is **${r.topOption.crudeName}** (${r.topOption.source}, ${r.topOption.matchScore}% match, ETA ${r.topOption.etaDays}d).` : ''
      }`,
      chips: r.topOption
        ? [
            { label: 'Grade', value: r.topOption.crudeName, tone: 'info' },
            { label: 'Match', value: `${r.topOption.matchScore}%`, tone: 'ok' },
            { label: 'ETA', value: `${r.topOption.etaDays}d` },
          ]
        : undefined,
      followups: [`What if ${r.corridor.split(' ')[0]} stays elevated?`, 'Generate a situation report'],
    };
  }

  // 5. Alerts
  if (has('alert', 'alarm', 'warning', 'critical', 'degraded', 'partial data', 'events')) {
    const a = ctx.alerts;
    const chips: AssistantChip[] = [
      { label: 'Critical', value: String(a.critical), tone: a.critical ? 'crit' : 'ok' },
      { label: 'Warnings', value: String(a.warning), tone: a.warning ? 'warn' : 'ok' },
      { label: 'Total', value: String(a.total) },
    ];
    return {
      text: `There are **${a.critical} critical** and **${a.warning} warning** events (${a.total} total).${
        a.degraded ? ' ⚠ The coordinator is currently running on **partial data**, so confidence is reduced.' : ''
      }${a.recent.length ? ` Latest: “${a.recent[0].title}”.` : ''}`,
      chips,
      followups: ['What should we do about the worst corridor?'],
    };
  }

  // 6. Vessels / deviations
  if (has('vessel', 'ship', 'tanker', 'deviat', 'how many', 'fleet', 'loiter')) {
    const v = ctx.vessels;
    const scoped = corridor ? v.top.filter((t) => t.corridor === corridor.name) : v.top;
    return {
      text: `${v.deviating} of ${v.tracked} tracked India-bound tankers are deviating${
        corridor ? ` — ${scoped.length} on ${corridor.name}` : ''
      }.${scoped.length ? ` Most severe: ${scoped.slice(0, 3).map((t) => `${t.name} (${t.type}, ${t.magnitude}%)`).join('; ')}.` : ''}`,
      chips: [
        { label: 'Deviating', value: String(v.deviating), tone: v.deviating > 3 ? 'warn' : 'ok' },
        { label: 'Tracked', value: String(v.tracked) },
      ],
      followups: ['What should we do?', 'Which corridor is worst?'],
    };
  }

  // 7. Hazard / risk / status — corridor-specific or national
  if (corridor) {
    return {
      text: `**${corridor.name}** is at **${corridor.hazardScore}/100** (${tierMeta(corridor.riskTier).label}) with ${corridor.vesselsAffected} vessel${corridor.vesselsAffected === 1 ? '' : 's'} deviating.`,
      chips: [
        { label: corridor.name.split(' ')[0], value: `${corridor.hazardScore}`, tone: toneForTier(corridor.riskTier) },
        { label: 'Tier', value: tierMeta(corridor.riskTier).label, tone: toneForTier(corridor.riskTier) },
      ],
      followups: [`What if ${corridor.name.split(' ')[0]} stays elevated?`, 'What do you recommend?'],
    };
  }

  if (has('risk', 'hazard', 'status', 'situation', 'overview', 'worst', 'highest', 'safest', 'summary', 'brief')) {
    return national(ctx);
  }

  // 8. Fallback — give the national picture + guidance
  return {
    text: `I can answer on hazard scores, alerts, vessel deviations, reserve cover, and recommendations from live state. ${national(ctx).text}`,
    followups: ['Which corridor is worst?', 'Any critical alerts?', 'What should we do?'],
  };
}

function national(ctx: AssistantContext): AssistantAnswer {
  const w = ctx.national.worst;
  return {
    text: `National average hazard is **${ctx.national.avgHazard}/100**. The worst corridor is **${w.name}** at ${w.score} (${tierMeta(w.tier).label}). ${ctx.vessels.deviating} vessels deviating; ${ctx.alerts.critical} critical alerts.`,
    chips: [
      { label: 'Nat. avg', value: `${ctx.national.avgHazard}` },
      { label: 'Worst', value: `${w.score}`, tone: toneForTier(w.tier) },
      { label: 'Deviating', value: `${ctx.vessels.deviating}` },
    ],
    followups: [`What if ${w.name.split(' ')[0]} stays elevated?`, 'What do you recommend?'],
  };
}

function projection(ctx: AssistantContext, corridor?: AssistantContext['corridors'][number]): AssistantAnswer {
  const c = corridor ?? ctx.corridors.find((x) => x.name === ctx.national.worst.name) ?? ctx.corridors[0];
  if (!c) return { text: 'No corridor data to project from.' };
  const tightest = [...ctx.plants].sort((a, b) => a.bufferDays - b.bufferDays)[0];
  const rec = ctx.recommendation;
  const worsening = c.riskTier === 'critical_crisis' || c.riskTier === 'significant_disruption';
  return {
    text: `If **${c.name}** stays at ${tierMeta(c.riskTier).label} (${c.hazardScore}/100): ${
      worsening
        ? `sourcing pressure builds fastest at ${tightest.name} (~${tightest.bufferDays} days of cover). Expect rerouting and freight-premium exposure within that window.`
        : `impact stays contained — buffers hold and no rerouting is forced near-term.`
    }${rec ? ` Mitigation: ${rec.headline}${rec.topOption ? `, staging ${rec.topOption.crudeName} (${rec.topOption.matchScore}% fit, ETA ${rec.topOption.etaDays}d).` : '.'}` : ''} *(Projection is heuristic, from live buffers + tier — not a forecast model.)*`,
    chips: [
      { label: c.name.split(' ')[0], value: `${c.hazardScore}`, tone: toneForTier(c.riskTier) },
      { label: 'Tightest buffer', value: `${tightest.bufferDays}d`, tone: tightest.bufferDays <= 7 ? 'warn' : 'ok' },
    ],
    followups: ['What do you recommend?', 'Which vessels are deviating there?'],
  };
}

function help(): AssistantAnswer {
  return {
    text: 'I read the live command state and can answer questions like these. I run locally on the platform — I don’t call an external model.',
    followups: [
      'What’s the national hazard picture?',
      'Which corridor is worst right now?',
      'Any critical alerts?',
      'What if Hormuz stays elevated?',
      'What do you recommend?',
    ],
  };
}

function toneForTier(tier: RiskTier): AssistantChip['tone'] {
  return tier === 'optimal' ? 'ok' : tier === 'early_friction' ? 'info' : tier === 'significant_disruption' ? 'warn' : 'crit';
}
