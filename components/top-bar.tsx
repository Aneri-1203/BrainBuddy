'use client'

import { useEffect, useRef, useState } from 'react'
import { ChevronDown, Cpu, GraduationCap, Check } from 'lucide-react'
import { OLLAMA_MODELS } from '@/lib/types'
import { useAppStore } from './app-store'
import { cn } from '@/lib/utils'

export function TopBar() {
  const { model, setModel, ollamaOnline } = useAppStore()
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    function onClick(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false)
    }
    document.addEventListener('mousedown', onClick)
    return () => document.removeEventListener('mousedown', onClick)
  }, [])

  const active = OLLAMA_MODELS.find((m) => m.id === model)!

  return (
    <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-4 border-b border-border bg-background/80 px-4 backdrop-blur-md md:px-6">
      <div className="flex items-center gap-3">
        <div className="flex size-9 items-center justify-center rounded-lg bg-primary/15 text-primary ring-1 ring-primary/30">
          <GraduationCap className="size-5" />
        </div>
        <div className="leading-tight">
          <div className="flex items-center gap-1.5 text-sm font-semibold tracking-tight md:text-base">
            <span className="text-primary">Brain</span>
            <span>Buddy</span>
          </div>
          <p className="text-[11px] text-muted-foreground md:text-xs">AI Assignment Helper</p>
        </div>
      </div>

      <div className="flex items-center gap-2 md:gap-3">
        {/* Model selector */}
        <div ref={ref} className="relative">
          <button
            onClick={() => setOpen((v) => !v)}
            aria-haspopup="listbox"
            aria-expanded={open}
            className="flex items-center gap-2 rounded-lg border border-border bg-secondary px-3 py-2 text-sm text-secondary-foreground transition-colors hover:bg-muted"
          >
            <Cpu className="size-4 text-primary" />
            <span className="hidden font-medium sm:inline">{active.label}</span>
            <span className="font-mono text-xs text-muted-foreground">{active.id}</span>
            <ChevronDown className={cn('size-4 text-muted-foreground transition-transform', open && 'rotate-180')} />
          </button>

          {open && (
            <ul
              role="listbox"
              className="absolute right-0 mt-2 w-72 overflow-hidden rounded-xl border border-border bg-popover p-1 shadow-2xl shadow-black/40"
            >
              {OLLAMA_MODELS.map((m) => (
                <li key={m.id}>
                  <button
                    role="option"
                    aria-selected={m.id === model}
                    onClick={() => {
                      setModel(m.id)
                      setOpen(false)
                    }}
                    className={cn(
                      'flex w-full items-start gap-3 rounded-lg px-3 py-2 text-left transition-colors hover:bg-muted',
                      m.id === model && 'bg-muted',
                    )}
                  >
                    <Cpu className="mt-0.5 size-4 shrink-0 text-primary" />
                    <span className="flex-1">
                      <span className="flex items-center gap-2 text-sm font-medium">
                        {m.label}
                        {m.id === model && <Check className="size-3.5 text-primary" />}
                      </span>
                      <span className="block font-mono text-[11px] text-muted-foreground">{m.id}</span>
                      <span className="block text-xs text-muted-foreground">{m.description}</span>
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>

        {/* Status badge */}
        <StatusBadge online={ollamaOnline} />
      </div>
    </header>
  )
}

function StatusBadge({ online }: { online: boolean | null }) {
  const isOnline = online === true
  const label =
    online === null ? 'Detecting Ollama…' : isOnline ? 'Local SLM Active (Ollama)' : 'Demo Mode · Mock SLM'
  const dot = online === null ? 'bg-muted-foreground' : isOnline ? 'bg-[var(--success)]' : 'bg-[var(--warning)]'

  return (
    <div className="flex items-center gap-2 rounded-lg border border-border bg-secondary px-3 py-2">
      <span className="relative flex size-2.5">
        {isOnline && (
          <span className={cn('absolute inline-flex size-full animate-ping rounded-full opacity-75', dot)} />
        )}
        <span className={cn('relative inline-flex size-2.5 rounded-full', dot)} />
      </span>
      <span className="hidden text-xs font-medium text-secondary-foreground md:inline">{label}</span>
    </div>
  )
}
