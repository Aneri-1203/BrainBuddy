'use client'

import { LayoutDashboard, FileUp, FileDown, Sparkles } from 'lucide-react'
import { useAppStore, type TabId } from './app-store'
import { cn } from '@/lib/utils'

const NAV: { id: TabId; label: string; icon: typeof LayoutDashboard; hint: string }[] = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard, hint: 'Overview & analytics' },
  { id: 'processor', label: 'Assignment Processor', icon: FileUp, hint: 'Upload & evaluate' },
  { id: 'reports', label: 'Reports & Batch', icon: FileDown, hint: 'Export & history' },
]

export function SideNav() {
  const { activeTab, setActiveTab, isEvaluating, currentResult, history } = useAppStore()

  const status: Record<TabId, { text: string; tone: 'idle' | 'active' | 'ready' }> = {
    dashboard: { text: `${history.length} records`, tone: 'idle' },
    processor: isEvaluating
      ? { text: 'Running…', tone: 'active' }
      : currentResult
        ? { text: 'Result ready', tone: 'ready' }
        : { text: 'Awaiting input', tone: 'idle' },
    reports: { text: `${history.length} to export`, tone: 'idle' },
  }

  return (
    <aside className="hidden w-64 shrink-0 flex-col border-r border-sidebar-border bg-sidebar p-3 md:flex">
      <nav className="flex flex-col gap-1">
        {NAV.map(({ id, label, icon: Icon, hint }) => {
          const isActive = activeTab === id
          const s = status[id]
          return (
            <button
              key={id}
              onClick={() => setActiveTab(id)}
              className={cn(
                'group relative flex items-center gap-3 rounded-lg px-3 py-2.5 text-left transition-colors',
                isActive
                  ? 'bg-sidebar-accent text-sidebar-accent-foreground'
                  : 'text-sidebar-foreground hover:bg-sidebar-accent/50',
              )}
            >
              {isActive && (
                <span className="absolute left-0 top-1/2 h-6 w-1 -translate-y-1/2 rounded-r-full bg-primary" />
              )}
              <Icon className={cn('size-5 shrink-0', isActive ? 'text-primary' : 'text-muted-foreground')} />
              <span className="flex-1">
                <span className="block text-sm font-medium">{label}</span>
                <span className="block text-[11px] text-muted-foreground">{hint}</span>
              </span>
              <StatusDot tone={s.tone} />
            </button>
          )
        })}
      </nav>

      <div className="mt-auto rounded-xl border border-sidebar-border bg-sidebar-accent/40 p-3">
        <div className="flex items-center gap-2 text-xs font-medium text-primary">
          <Sparkles className="size-4" />
          Explainable AI
        </div>
        <p className="mt-1.5 text-[11px] leading-relaxed text-muted-foreground">
          Every grade ships with rubric scores, strengths, and actionable steps — fully transparent and
          exportable.
        </p>
      </div>
    </aside>
  )
}

function StatusDot({ tone }: { tone: 'idle' | 'active' | 'ready' }) {
  const color =
    tone === 'active' ? 'bg-primary' : tone === 'ready' ? 'bg-[var(--success)]' : 'bg-muted-foreground/50'
  return (
    <span className="relative flex size-2">
      {tone === 'active' && (
        <span className={cn('absolute inline-flex size-full animate-ping rounded-full opacity-75', color)} />
      )}
      <span className={cn('relative inline-flex size-2 rounded-full', color)} />
    </span>
  )
}
