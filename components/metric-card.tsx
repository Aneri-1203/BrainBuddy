'use client'

import type { LucideIcon } from 'lucide-react'
import { ArrowUpRight } from 'lucide-react'
import { cn } from '@/lib/utils'

interface MetricCardProps {
  label: string
  value: string
  delta?: string
  icon: LucideIcon
  accent?: 'cyan' | 'green' | 'amber' | 'violet'
}

const ACCENTS = {
  cyan: 'text-primary bg-primary/15 ring-primary/25',
  green: 'text-[var(--success)] bg-[var(--success)]/15 ring-[var(--success)]/25',
  amber: 'text-[var(--warning)] bg-[var(--warning)]/15 ring-[var(--warning)]/25',
  violet: 'text-[var(--chart-5)] bg-[var(--chart-5)]/15 ring-[var(--chart-5)]/25',
}

export function MetricCard({ label, value, delta, icon: Icon, accent = 'cyan' }: MetricCardProps) {
  return (
    <div className="group relative overflow-hidden rounded-2xl border border-border bg-card p-5 transition-colors hover:border-primary/40">
      <div className="flex items-start justify-between">
        <div className={cn('flex size-10 items-center justify-center rounded-xl ring-1', ACCENTS[accent])}>
          <Icon className="size-5" />
        </div>
        {delta && (
          <span className="flex items-center gap-0.5 rounded-full bg-[var(--success)]/10 px-2 py-0.5 text-xs font-medium text-[var(--success)]">
            <ArrowUpRight className="size-3" />
            {delta}
          </span>
        )}
      </div>
      <p className="mt-4 text-3xl font-semibold tracking-tight tabular-nums">{value}</p>
      <p className="mt-1 text-sm text-muted-foreground">{label}</p>
      <div className="pointer-events-none absolute -right-6 -top-6 size-24 rounded-full bg-primary/5 blur-2xl transition-opacity group-hover:opacity-100 md:opacity-0" />
    </div>
  )
}
