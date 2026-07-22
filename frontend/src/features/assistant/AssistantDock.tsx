import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { assembleContext } from '@/assistant/context';
import { answerQuery } from '@/assistant/answerQuery';
import type { AssistantAnswer, AssistantContext } from '@/assistant/types';
import { useWorkflowStore } from '@/workflow/workflowStore';
import { STAGE_LABEL } from '@/workflow/types';
import { Mark } from '@/components/brand/Mark';
import { cn } from '@/lib/cn';
import { useReducedMotion } from '@/lib/useReducedMotion';

interface Msg {
  id: number;
  role: 'user' | 'assistant';
  text: string;
  answer?: AssistantAnswer;
}

const CHIP_TONE: Record<string, string> = {
  ok: 'text-tier-optimal border-tier-optimal/40',
  warn: 'text-tier-friction border-tier-friction/40',
  crit: 'text-tier-crisis border-tier-crisis/40',
  info: 'text-beacon border-beacon/40',
};

let msgId = 0;

/**
 * COMMAND ASSISTANT — context-aware, local, no LLM key. The console opens on
 * a briefing surface (not an empty chat): current context → suggested
 * questions derived from live state → quick actions → recent decisions →
 * workflow context. Same brass/hairline instrument chrome as the rest of
 * the system; the response engine is untouched.
 */
export function AssistantDock() {
  const reduced = useReducedMotion();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<Msg[]>([]);
  const [ctx, setCtx] = useState<AssistantContext | null>(null);
  const [input, setInput] = useState('');
  const [busy, setBusy] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const threads = useWorkflowStore((s) => s.threads);
  const recentDecisions = useWorkflowStore((s) => s.recentDecisions);

  useEffect(() => {
    if (open) {
      void assembleContext().then(setCtx).catch(() => {});
      setTimeout(() => inputRef.current?.focus(), 60);
    }
  }, [open]);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: reduced ? 'auto' : 'smooth' });
  }, [messages, busy, reduced]);

  async function send(text: string) {
    const clean = text.trim();
    if (!clean || busy) return;
    setMessages((m) => [...m, { id: msgId++, role: 'user', text: clean }]);
    setInput('');
    setBusy(true);
    try {
      const liveCtx = await assembleContext();
      setCtx(liveCtx);
      const answer = answerQuery(clean, liveCtx);
      setMessages((m) => [...m, { id: msgId++, role: 'assistant', text: answer.text, answer }]);
    } catch {
      setMessages((m) => [...m, { id: msgId++, role: 'assistant', text: 'I could not read the live state just now — try again in a moment.' }]);
    } finally {
      setBusy(false);
    }
  }

  // Suggested questions tied to what is actually happening right now.
  const suggestions: string[] = [];
  if (ctx) {
    suggestions.push(`What is the situation in ${ctx.national.worst.name}?`);
    if (ctx.vessels.deviating > 0) suggestions.push('Which vessels are deviating?');
    if (ctx.spr.daysCover < ctx.spr.targetDays) suggestions.push('How many days of SPR cover remain?');
    suggestions.push('What should I do next?');
  }

  const openThreads = threads.filter((t) => t.stage !== 'resolved');
  const decisions = recentDecisions().slice(0, 2);

  return (
    <>
      {/* FAB */}
      <button
        onClick={() => setOpen((o) => !o)}
        aria-label={open ? 'Close assistant' : 'Open assistant'}
        aria-expanded={open}
        className={cn(
          'fixed bottom-5 right-5 z-40 flex h-12 w-12 items-center justify-center rounded-full border shadow-glow transition-colors',
          open ? 'border-beacon bg-beacon/20' : 'border-rule bg-hull hover:border-beacon',
        )}
      >
        {open ? <span className="font-mono text-lg text-beacon">✕</span> : <Mark size={26} />}
      </button>

      <AnimatePresence>
        {open && (
          <motion.aside
            role="dialog"
            aria-label="SakshamAI assistant"
            className="fixed bottom-20 right-5 z-40 flex h-[min(34rem,calc(100vh-7rem))] w-[min(24rem,calc(100vw-2.5rem))] flex-col overflow-hidden rounded-md border border-rule-hi bg-hull/95 shadow-panel backdrop-blur-md"
            initial={reduced ? { opacity: 0 } : { opacity: 0, y: 16, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={reduced ? { opacity: 0 } : { opacity: 0, y: 16, scale: 0.98 }}
            transition={{ type: 'spring', stiffness: 320, damping: 30 }}
          >
            {/* Header */}
            <div className="flex items-center gap-2 border-b border-rule px-4 py-3">
              <Mark size={22} />
              <div>
                <p className="font-display text-sm font-bold uppercase tracking-wide text-ink">Command Assistant</p>
                <p className="font-mono text-[10px] uppercase tracking-ribbon text-haze">
                  Local · reads live state · simulated
                </p>
              </div>
              <span className="ml-auto flex items-center gap-1 font-mono text-[10px] uppercase tracking-wider text-beacon">
                <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-beacon" aria-hidden />
                online
              </span>
            </div>

            <div ref={scrollRef} className="flex-1 space-y-3 overflow-y-auto p-3">
              {/* Briefing surface — always leads; chat continues under it */}
              {ctx && (
                <div className="space-y-2.5">
                  {/* 1 — current context */}
                  <ConsoleBlock label="Current context">
                    <div className="flex flex-wrap gap-1.5">
                      <ContextChip
                        label={ctx.national.worst.name}
                        value={String(ctx.national.worst.score)}
                        tone={ctx.national.worst.score < 40 ? 'crit' : ctx.national.worst.score < 65 ? 'warn' : 'ok'}
                      />
                      <ContextChip label="Deviating" value={String(ctx.vessels.deviating)} tone={ctx.vessels.deviating > 0 ? 'warn' : 'ok'} />
                      <ContextChip label="SPR" value={`${ctx.spr.daysCover.toFixed(1)}d`} tone={ctx.spr.daysCover < ctx.spr.targetDays * 0.85 ? 'warn' : 'ok'} />
                      <ContextChip label="Alerts" value={String(ctx.alerts.total)} tone={ctx.alerts.critical > 0 ? 'crit' : 'info'} />
                    </div>
                  </ConsoleBlock>

                  {/* 2 — suggested questions (live-state derived) */}
                  {messages.length === 0 && suggestions.length > 0 && (
                    <ConsoleBlock label="Suggested questions">
                      <div className="flex flex-col items-start gap-1">
                        {suggestions.slice(0, 4).map((s) => (
                          <button
                            key={s}
                            onClick={() => void send(s)}
                            className="rounded-sm border border-rule px-2 py-1 text-left font-mono text-[11px] text-haze transition-colors hover:border-beacon hover:text-beacon"
                          >
                            {s}
                          </button>
                        ))}
                      </div>
                    </ConsoleBlock>
                  )}

                  {/* 3 — quick actions */}
                  {messages.length === 0 && (
                    <ConsoleBlock label="Quick actions">
                      <div className="flex flex-wrap gap-1.5">
                        <QuickAction onClick={() => { setOpen(false); navigate('/control-room'); }}>
                          Open board
                        </QuickAction>
                        <QuickAction onClick={() => { setOpen(false); navigate('/reports'); }}>
                          Reports
                        </QuickAction>
                        <QuickAction onClick={() => { setOpen(false); navigate('/alerts'); }}>
                          Alerts
                        </QuickAction>
                      </div>
                    </ConsoleBlock>
                  )}

                  {/* 4 — recent decisions (from the workflow spine) */}
                  {messages.length === 0 && decisions.length > 0 && (
                    <ConsoleBlock label="Recent decisions">
                      {decisions.map((t) => {
                        const d = t.events.filter((e) => e.stage === 'approved' || e.stage === 'rejected').at(-1);
                        return (
                          <p key={t.id} className="text-2xs leading-snug text-haze">
                            <span className={d?.stage === 'approved' ? 'text-tier-optimal' : 'text-tier-crisis'}>
                              {d?.stage === 'approved' ? 'Approved' : 'Rejected'}
                            </span>{' '}
                            <span className="text-ink">{t.incident}</span>
                            <span className="font-mono text-[10px] text-haze"> · {d?.actor}</span>
                          </p>
                        );
                      })}
                    </ConsoleBlock>
                  )}

                  {/* 5 — workflow context */}
                  {messages.length === 0 && openThreads.length > 0 && (
                    <ConsoleBlock label="Workflow context">
                      {openThreads.slice(0, 3).map((t) => (
                        <p key={t.id} className="flex items-baseline justify-between gap-2 text-2xs leading-snug">
                          <span className="min-w-0 truncate text-ink">{t.incident}</span>
                          <span className="shrink-0 font-mono text-[10px] uppercase tracking-wider text-beacon">
                            {STAGE_LABEL[t.stage]}
                          </span>
                        </p>
                      ))}
                    </ConsoleBlock>
                  )}
                </div>
              )}

              {/* Conversation */}
              {messages.map((m) => (
                <Bubble key={m.id} msg={m} onFollowup={(t) => void send(t)} />
              ))}
              {busy && (
                <div className="flex items-center gap-1.5 px-1 text-haze">
                  <Dot /> <Dot delay={0.15} /> <Dot delay={0.3} />
                </div>
              )}
            </div>

            {/* Input */}
            <form
              className="flex items-center gap-2 border-t border-rule p-2.5"
              onSubmit={(e) => {
                e.preventDefault();
                void send(input);
              }}
            >
              <input
                ref={inputRef}
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Ask about hazard, alerts, vessels…"
                className="flex-1 rounded-sm border border-rule bg-abyss px-3 py-2 font-mono text-xs text-ink placeholder:text-haze/60 focus:border-beacon focus:outline-none"
                aria-label="Ask the assistant"
              />
              <button
                type="submit"
                disabled={busy || !input.trim()}
                className="rounded-sm border border-beacon/50 bg-beacon/15 px-3 py-2 font-mono text-2xs uppercase tracking-wider text-beacon transition-colors hover:bg-beacon/25 disabled:opacity-40"
              >
                Send
              </button>
            </form>
          </motion.aside>
        )}
      </AnimatePresence>
    </>
  );
}

/** Labelled instrument block — brass rule + mono eyebrow, matching Panel chrome. */
function ConsoleBlock({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="rounded-sm border border-rule bg-abyss/50 px-2.5 py-2">
      <p className="mb-1.5 font-mono text-[10px] uppercase tracking-ribbon text-haze">{label}</p>
      {children}
    </div>
  );
}

function ContextChip({ label, value, tone = 'info' }: { label: string; value: string; tone?: keyof typeof CHIP_TONE }) {
  return (
    <span className={cn('rounded-sm border bg-hull px-2 py-0.5 font-mono text-[10px] uppercase tracking-wider', CHIP_TONE[tone])}>
      {label} <span className="text-ink">{value}</span>
    </span>
  );
}

function QuickAction({ children, onClick }: { children: React.ReactNode; onClick: () => void }) {
  return (
    <button
      onClick={onClick}
      className="rounded-sm border border-beacon/40 px-2 py-1 font-mono text-[10px] uppercase tracking-wider text-beacon transition-colors hover:bg-beacon/15"
    >
      {children}
    </button>
  );
}

function Bubble({ msg, onFollowup }: { msg: Msg; onFollowup: (t: string) => void }) {
  const isUser = msg.role === 'user';
  return (
    <div className={cn('flex', isUser ? 'justify-end' : 'justify-start')}>
      <div className={cn('max-w-[85%]', isUser ? 'text-right' : 'text-left')}>
        <div
          className={cn(
            'rounded-sm border px-3 py-2 text-xs leading-relaxed',
            isUser ? 'border-beacon/30 bg-beacon/10 text-ink' : 'border-rule bg-abyss/50 text-ink',
          )}
        >
          <RichText text={msg.text} />
        </div>
        {msg.answer?.chips && (
          <div className="mt-1.5 flex flex-wrap gap-1.5">
            {msg.answer.chips.map((c) => (
              <span
                key={c.label}
                className={cn('rounded-sm border bg-hull px-2 py-0.5 font-mono text-[10px] uppercase tracking-wider', CHIP_TONE[c.tone ?? 'info'])}
              >
                {c.label} <span className="text-ink">{c.value}</span>
              </span>
            ))}
          </div>
        )}
        {msg.answer?.followups && (
          <div className="mt-2 flex flex-col items-start gap-1">
            {msg.answer.followups.map((f) => (
              <button
                key={f}
                onClick={() => onFollowup(f)}
                className="rounded-sm border border-rule px-2 py-1 text-left font-mono text-[11px] text-haze transition-colors hover:border-beacon hover:text-beacon"
              >
                {f}
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

/** Minimal **bold** renderer (the engine emits markdown-style emphasis). */
function RichText({ text }: { text: string }) {
  const parts = text.split(/(\*\*[^*]+\*\*)/g);
  return (
    <>
      {parts.map((p, i) =>
        p.startsWith('**') && p.endsWith('**') ? (
          <strong key={i} className="font-semibold text-ink">
            {p.slice(2, -2)}
          </strong>
        ) : (
          <span key={i}>{p}</span>
        ),
      )}
    </>
  );
}

function Dot({ delay = 0 }: { delay?: number }) {
  return (
    <motion.span
      className="h-1.5 w-1.5 rounded-full bg-haze"
      animate={{ opacity: [0.3, 1, 0.3] }}
      transition={{ duration: 1, repeat: Infinity, delay }}
    />
  );
}
