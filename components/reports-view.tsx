'use client'

import { useMemo, useState } from 'react'
import { Search, FileSpreadsheet, FileText, Download, Filter } from 'lucide-react'
import { useAppStore } from './app-store'
import { exportResultsToCsv, exportResultToPdf } from '@/lib/file-utils'
import type { Verdict } from '@/lib/types'
import { cn } from '@/lib/utils'

const VERDICTS: (Verdict | 'All')[] = ['All', 'Pass', 'Review', 'Fail']

const VERDICT_BADGE: Record<Verdict, string> = {
  Pass: 'bg-[var(--success)]/15 text-[var(--success)]',
  Review: 'bg-[var(--warning)]/15 text-[var(--warning)]',
  Fail: 'bg-destructive/15 text-destructive',
}

export function ReportsView() {
  const { history, selectResult, setActiveTab } = useAppStore()
  const [query, setQuery] = useState('')
  const [filter, setFilter] = useState<Verdict | 'All'>('All')

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    return history.filter((r) => {
      const matchesQuery =
        !q ||
        r.studentId.toLowerCase().includes(q) ||
        r.courseName.toLowerCase().includes(q) ||
        r.assignmentTitle.toLowerCase().includes(q)
      const matchesFilter = filter === 'All' || r.verdict === filter
      return matchesQuery && matchesFilter
    })
  }, [history, query, filter])

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="text-xl font-semibold tracking-tight">Reports & Batch Processing</h2>
          <p className="text-sm text-muted-foreground">
            Search, filter, and export the full evaluation history.
          </p>
        </div>
        <button
          onClick={() => exportResultsToCsv(filtered)}
          className="flex items-center gap-2 rounded-lg bg-primary px-3 py-2 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary/90"
        >
          <FileSpreadsheet className="size-4" /> Export CSV ({filtered.length})
        </button>
      </div>

      {/* Controls */}
      <div className="flex flex-wrap items-center gap-3">
        <div className="relative min-w-56 flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search by student, course, or title…"
            className="w-full rounded-lg border border-input bg-input/40 py-2 pl-9 pr-3 text-sm outline-none transition-colors placeholder:text-muted-foreground/60 focus:border-primary"
          />
        </div>
        <div className="flex items-center gap-1 rounded-lg border border-border bg-secondary p-1">
          <Filter className="ml-1.5 size-3.5 text-muted-foreground" />
          {VERDICTS.map((v) => (
            <button
              key={v}
              onClick={() => setFilter(v)}
              className={cn(
                'rounded-md px-2.5 py-1 text-xs font-medium transition-colors',
                filter === v ? 'bg-primary text-primary-foreground' : 'text-muted-foreground hover:text-foreground',
              )}
            >
              {v}
            </button>
          ))}
        </div>
      </div>

      {/* Table */}
      <div className="overflow-hidden rounded-2xl border border-border bg-card">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border bg-secondary/50 text-left text-xs uppercase tracking-wide text-muted-foreground">
                <Th>Student</Th>
                <Th>Course</Th>
                <Th>Assignment</Th>
                <Th>Model</Th>
                <Th>Score</Th>
                <Th>Verdict</Th>
                <Th>Source</Th>
                <Th className="text-right">Actions</Th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((r) => (
                <tr key={r.id} className="border-b border-border/60 transition-colors last:border-0 hover:bg-muted/40">
                  <td className="px-4 py-3 font-mono text-xs font-medium">{r.studentId}</td>
                  <td className="px-4 py-3 text-muted-foreground">{r.courseName}</td>
                  <td className="max-w-48 truncate px-4 py-3">{r.assignmentTitle}</td>
                  <td className="px-4 py-3 font-mono text-[11px] text-muted-foreground">{r.model}</td>
                  <td className="px-4 py-3 font-semibold tabular-nums">{r.score}</td>
                  <td className="px-4 py-3">
                    <span className={cn('rounded-full px-2 py-0.5 text-xs font-medium', VERDICT_BADGE[r.verdict])}>
                      {r.verdict}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <span
                      className={cn(
                        'text-[11px] font-medium',
                        r.source === 'ollama' ? 'text-primary' : 'text-muted-foreground',
                      )}
                    >
                      {r.source === 'ollama' ? 'Ollama' : 'Demo'}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex items-center justify-end gap-1">
                      {r.rubricScores.length > 0 && (
                        <button
                          onClick={() => {
                            selectResult(r)
                            setActiveTab('processor')
                          }}
                          className="rounded-md p-1.5 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                          title="View details"
                          aria-label="View details"
                        >
                          <FileText className="size-4" />
                        </button>
                      )}
                      <button
                        onClick={() => exportResultToPdf(r)}
                        className="rounded-md p-1.5 text-muted-foreground transition-colors hover:bg-muted hover:text-primary"
                        title="Export PDF"
                        aria-label="Export PDF"
                      >
                        <Download className="size-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {filtered.length === 0 && (
          <div className="p-10 text-center text-sm text-muted-foreground">No matching evaluations found.</div>
        )}
      </div>
    </div>
  )
}

function Th({ children, className }: { children: React.ReactNode; className?: string }) {
  return <th className={cn('px-4 py-3 font-medium', className)}>{children}</th>
}
