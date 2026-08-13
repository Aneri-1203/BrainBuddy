'use client'

import {
  ThumbsUp,
  AlertTriangle,
  ArrowRight,
  Download,
  Sparkles,
  Info,
} from 'lucide-react'
import type { EvaluationResult, Verdict } from '@/lib/types'
import { exportResultToPdf } from '@/lib/file-utils'
import { cn } from '@/lib/utils'

const VERDICT_STYLE: Record<Verdict, string> = {
  Pass: 'bg-[var(--success)]/15 text-[var(--success)] ring-[var(--success)]/30',
  Review: 'bg-[var(--warning)]/15 text-[var(--warning)] ring-[var(--warning)]/30',
  Fail: 'bg-destructive/15 text-destructive ring-destructive/30',
}

export function FeedbackViewer({
  result,
  usedFallback,
}: {
  result: EvaluationResult
  usedFallback: boolean
}) {
  return (
    <div className="space-y-4 rounded-2xl border border-border bg-card p-5">
      {/* Header: grade + gauge */}
      <div className="flex items-start justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="text-4xl font-bold tracking-tight tabular-nums">{result.score}</span>
            <span className="text-sm text-muted-foreground">/100</span>
            <span className="text-2xl font-semibold text-primary">{result.grade}</span>
          </div>
          <span
            className={cn(
              'mt-2 inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium ring-1',
              VERDICT_STYLE[result.verdict],
            )}
          >
            {result.verdict}
          </span>
        </div>
        <ConfidenceGauge value={result.confidence} />
      </div>

      {/* Source banner */}
      <div
        className={cn(
          'flex items-start gap-2 rounded-lg border px-3 py-2 text-xs',
          usedFallback
            ? 'border-[var(--warning)]/30 bg-[var(--warning)]/10 text-[var(--warning)]'
            : 'border-primary/30 bg-primary/10 text-primary',
        )}
      >
        <Info className="mt-0.5 size-3.5 shrink-0" />
        <span className="text-foreground/80">
          {usedFallback
            ? 'Ollama unreachable — generated with synthetic demo engine. Start Ollama locally for live inference.'
            : `Generated live by ${result.model} via local Ollama.`}{' '}
          <span className="font-mono">{result.latencyMs}ms</span>
        </span>
      </div>

      {/* Submission details — aligned label/value rows */}
      <Section title="Submission Details">
        <dl className="grid grid-cols-1 gap-x-6 gap-y-2 sm:grid-cols-2">
          <DetailRow label="Student ID" value={result.studentId} />
          <DetailRow label="Course" value={result.courseName} />
          <DetailRow label="Assignment" value={result.assignmentTitle} />
          <DetailRow label="Model" value={result.model} mono />
          <DetailRow label="Verdict" value={result.verdict} />
          <DetailRow label="Confidence" value={`${result.confidence}%`} />
        </dl>
      </Section>

      {/* Summary */}
      <Section title="Assessment Summary" icon={Sparkles}>
        <p className="text-sm leading-relaxed text-muted-foreground">{result.summary}</p>
      </Section>

      {/* Rubric breakdown */}
      {result.rubricScores.length > 0 && (
        <Section title="Rubric Breakdown">
          <div className="space-y-2.5">
            {result.rubricScores.map((r, i) => (
              <div key={i}>
                <div className="mb-1 flex items-center justify-between text-xs">
                  <span className="font-medium">{r.criterion}</span>
                  <span className="tabular-nums text-muted-foreground">{r.score}/100</span>
                </div>
                <div className="h-1.5 overflow-hidden rounded-full bg-muted">
                  <div
                    className="h-full rounded-full bg-primary transition-all"
                    style={{ width: `${r.score}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </Section>
      )}

      {/* Explainable insights */}
      <InsightList icon={ThumbsUp} title="Strengths" items={result.strengths} tone="green" />
      <InsightList icon={AlertTriangle} title="Weaknesses" items={result.weaknesses} tone="amber" />
      <InsightList icon={ArrowRight} title="Improvement Steps" items={result.improvements} tone="cyan" />

      <button
        onClick={() => exportResultToPdf(result)}
        className="flex w-full items-center justify-center gap-2 rounded-lg border border-border bg-secondary px-3 py-2 text-sm font-medium text-secondary-foreground transition-colors hover:bg-muted"
      >
        <Download className="size-4" /> Export this report (PDF)
      </button>
    </div>
  )
}

/** A consistently-labeled, divided content block. */
function Section({
  title,
  icon: Icon,
  children,
}: {
  title: string
  icon?: typeof Sparkles
  children: React.ReactNode
}) {
  return (
    <section className="border-t border-border pt-4">
      <h4 className="mb-2 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
        {Icon && <Icon className="size-3.5 text-primary" />}
        {title}
      </h4>
      {children}
    </section>
  )
}

/** Aligned label / value pair used in the submission details grid. */
function DetailRow({ label, value, mono }: { label: string; value: string; mono?: boolean }) {
  return (
    <div className="flex items-baseline justify-between gap-3 border-b border-border/50 pb-1.5">
      <dt className="shrink-0 text-xs text-muted-foreground">{label}</dt>
      <dd className={cn('truncate text-right text-sm font-medium', mono && 'font-mono text-xs')}>
        {value}
      </dd>
    </div>
  )
}

const TONES = {
  green: 'text-[var(--success)]',
  amber: 'text-[var(--warning)]',
  cyan: 'text-primary',
}

function InsightList({
  icon: Icon,
  title,
  items,
  tone,
}: {
  icon: typeof ThumbsUp
  title: string
  items: string[]
  tone: keyof typeof TONES
}) {
  if (!items.length) return null
  return (
    <div className="border-t border-border pt-4">
      <h4 className={cn('mb-1.5 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide', TONES[tone])}>
        <Icon className="size-3.5" /> {title}
      </h4>
      <ul className="space-y-1">
        {items.map((item, i) => (
          <li key={i} className="flex gap-2 text-sm text-muted-foreground">
            <span className={cn('mt-1.5 size-1.5 shrink-0 rounded-full', {
              'bg-[var(--success)]': tone === 'green',
              'bg-[var(--warning)]': tone === 'amber',
              'bg-primary': tone === 'cyan',
            })} />
            {item}
          </li>
        ))}
      </ul>
    </div>
  )
}

function ConfidenceGauge({ value }: { value: number }) {
  const r = 32
  const circ = 2 * Math.PI * r
  const offset = circ - (value / 100) * circ
  return (
    <div className="relative flex size-[84px] shrink-0 items-center justify-center">
      <svg className="size-full -rotate-90" viewBox="0 0 80 80">
        <circle cx="40" cy="40" r={r} fill="none" stroke="var(--muted)" strokeWidth="7" />
        <circle
          cx="40"
          cy="40"
          r={r}
          fill="none"
          stroke="var(--primary)"
          strokeWidth="7"
          strokeLinecap="round"
          strokeDasharray={circ}
          strokeDashoffset={offset}
          className="transition-[stroke-dashoffset] duration-700"
        />
      </svg>
      <div className="absolute flex flex-col items-center">
        <span className="text-lg font-bold tabular-nums">{value}%</span>
        <span className="text-[9px] uppercase tracking-wide text-muted-foreground">Confidence</span>
      </div>
    </div>
  )
}
