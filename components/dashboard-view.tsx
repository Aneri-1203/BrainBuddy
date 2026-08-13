'use client'

import { useMemo } from 'react'
import {
  Bar,
  BarChart,
  Cell,
  Area,
  AreaChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
  CartesianGrid,
} from 'recharts'
import { FileCheck2, Gauge, Timer, BadgeCheck } from 'lucide-react'
import { MetricCard } from './metric-card'
import { useAppStore } from './app-store'
import { BASE_METRICS, SCORE_TREND, SUBJECT_BREAKDOWN } from '@/lib/sample-data'

const VERDICT_COLORS: Record<string, string> = {
  Pass: 'var(--chart-2)',
  Review: 'var(--chart-3)',
  Fail: 'var(--chart-4)',
}

function ChartCard({
  title,
  subtitle,
  children,
}: {
  title: string
  subtitle?: string
  children: React.ReactNode
}) {
  return (
    <div className="rounded-2xl border border-border bg-card p-5">
      <div className="mb-4">
        <h3 className="text-sm font-semibold">{title}</h3>
        {subtitle && <p className="text-xs text-muted-foreground">{subtitle}</p>}
      </div>
      {children}
    </div>
  )
}

function TooltipBox({ active, payload, label }: any) {
  if (!active || !payload?.length) return null
  return (
    <div className="rounded-lg border border-border bg-popover px-3 py-2 text-xs shadow-xl">
      {label && <p className="mb-1 font-medium text-popover-foreground">{label}</p>}
      {payload.map((p: any, i: number) => (
        <p key={i} className="flex items-center gap-2 text-muted-foreground">
          <span className="size-2 rounded-full" style={{ background: p.color || p.fill }} />
          {p.name}: <span className="font-medium text-popover-foreground">{p.value}</span>
        </p>
      ))}
    </div>
  )
}

export function DashboardView() {
  const { history } = useAppStore()

  const distribution = useMemo(() => {
    const counts = { Pass: 0, Review: 0, Fail: 0 }
    history.forEach((h) => {
      counts[h.verdict] = (counts[h.verdict] ?? 0) + 1
    })
    return [
      { name: 'Pass', value: counts.Pass },
      { name: 'Review', value: counts.Review },
      { name: 'Fail', value: counts.Fail },
    ]
  }, [history])

  const total = history.length

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-semibold tracking-tight">Evaluation Overview</h2>
        <p className="text-sm text-muted-foreground">
          Real-time analytics across all AI-assisted assignment evaluations.
        </p>
      </div>

      {/* Metrics */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <MetricCard
          label="Total Assignments Evaluated"
          value={String(BASE_METRICS.totalEvaluated + (total - 12 > 0 ? total - 12 : 0))}
          delta="+12%"
          icon={FileCheck2}
          accent="cyan"
        />
        <MetricCard label="Average Pass Rate" value={`${BASE_METRICS.passRate}%`} delta="+4.1%" icon={BadgeCheck} accent="green" />
        <MetricCard label="Processing Latency" value={`${BASE_METRICS.avgLatencySec}s`} icon={Timer} accent="amber" />
        <MetricCard label="AI Confidence Rating" value={`${BASE_METRICS.aiConfidence}%`} delta="+1.8%" icon={Gauge} accent="violet" />
      </div>

      {/* Charts row 1 */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <ChartCard title="Submission Distribution" subtitle="Pass / Review / Fail breakdown">
          <div className="flex items-center gap-4">
            <div className="h-[180px] w-[180px] shrink-0">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={distribution}
                    dataKey="value"
                    nameKey="name"
                    innerRadius={50}
                    outerRadius={80}
                    paddingAngle={3}
                    stroke="none"
                  >
                    {distribution.map((d) => (
                      <Cell key={d.name} fill={VERDICT_COLORS[d.name]} />
                    ))}
                  </Pie>
                  <Tooltip content={<TooltipBox />} />
                </PieChart>
              </ResponsiveContainer>
            </div>
            <ul className="flex-1 space-y-2">
              {distribution.map((d) => (
                <li key={d.name} className="flex items-center justify-between text-sm">
                  <span className="flex items-center gap-2">
                    <span className="size-2.5 rounded-full" style={{ background: VERDICT_COLORS[d.name] }} />
                    {d.name}
                  </span>
                  <span className="font-medium tabular-nums">
                    {d.value}
                    <span className="ml-1 text-xs text-muted-foreground">
                      ({total ? Math.round((d.value / total) * 100) : 0}%)
                    </span>
                  </span>
                </li>
              ))}
            </ul>
          </div>
        </ChartCard>

        <div className="lg:col-span-2">
          <ChartCard title="Average Score Trend" subtitle="Weekly average score & throughput">
            <ResponsiveContainer width="100%" height={200}>
              <AreaChart data={SCORE_TREND} margin={{ left: -20, right: 8, top: 4 }}>
                <defs>
                  <linearGradient id="scoreFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="var(--chart-1)" stopOpacity={0.5} />
                    <stop offset="100%" stopColor="var(--chart-1)" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
                <XAxis dataKey="week" stroke="var(--muted-foreground)" fontSize={12} tickLine={false} axisLine={false} />
                <YAxis stroke="var(--muted-foreground)" fontSize={12} tickLine={false} axisLine={false} domain={[60, 100]} />
                <Tooltip content={<TooltipBox />} />
                <Area
                  type="monotone"
                  dataKey="avgScore"
                  name="Avg Score"
                  stroke="var(--chart-1)"
                  strokeWidth={2.5}
                  fill="url(#scoreFill)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </ChartCard>
        </div>
      </div>

      {/* Subject breakdown */}
      <ChartCard title="Subject-wise Breakdown" subtitle="Evaluations and average score per course">
        <ResponsiveContainer width="100%" height={260}>
          <BarChart data={SUBJECT_BREAKDOWN} margin={{ left: -20, right: 8 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
            <XAxis dataKey="subject" stroke="var(--muted-foreground)" fontSize={11} tickLine={false} axisLine={false} interval={0} angle={-12} textAnchor="end" height={50} />
            <YAxis stroke="var(--muted-foreground)" fontSize={12} tickLine={false} axisLine={false} />
            <Tooltip content={<TooltipBox />} cursor={{ fill: 'var(--muted)', opacity: 0.4 }} />
            <Bar dataKey="avgScore" name="Avg Score" radius={[6, 6, 0, 0]} fill="var(--chart-1)" />
            <Bar dataKey="evaluated" name="Evaluated" radius={[6, 6, 0, 0]} fill="var(--chart-5)" />
          </BarChart>
        </ResponsiveContainer>
      </ChartCard>
    </div>
  )
}
