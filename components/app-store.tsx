'use client'

// Central client-side state (Context API) for the demo: selected model,
// Ollama connectivity, evaluation history, and the active evaluation run.

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react'
import { checkOllamaHealth, evaluateAssignment } from '@/lib/ollama-service'
import { SAMPLE_HISTORY } from '@/lib/sample-data'
import type { EvaluationInput, EvaluationResult, OllamaModelId } from '@/lib/types'

export type TabId = 'dashboard' | 'processor' | 'reports'
export type RunStep = 'idle' | 'ingest' | 'analyze' | 'grade' | 'explain' | 'done'

interface AppState {
  activeTab: TabId
  setActiveTab: (t: TabId) => void

  model: OllamaModelId
  setModel: (m: OllamaModelId) => void

  ollamaOnline: boolean | null // null = probing

  history: EvaluationResult[]
  currentResult: EvaluationResult | null
  selectResult: (r: EvaluationResult) => void

  isEvaluating: boolean
  runStep: RunStep
  lastUsedFallback: boolean

  runEvaluation: (input: EvaluationInput) => Promise<void>
}

const Ctx = createContext<AppState | null>(null)

const STEP_SEQUENCE: RunStep[] = ['ingest', 'analyze', 'grade', 'explain']

export function AppStoreProvider({ children }: { children: ReactNode }) {
  const [activeTab, setActiveTab] = useState<TabId>('dashboard')
  const [model, setModel] = useState<OllamaModelId>('llama3.2:3b')
  const [ollamaOnline, setOllamaOnline] = useState<boolean | null>(null)
  const [history, setHistory] = useState<EvaluationResult[]>(SAMPLE_HISTORY)
  const [currentResult, setCurrentResult] = useState<EvaluationResult | null>(null)
  const [isEvaluating, setIsEvaluating] = useState(false)
  const [runStep, setRunStep] = useState<RunStep>('idle')
  const [lastUsedFallback, setLastUsedFallback] = useState(false)

  // Probe Ollama once on mount (used purely for the status badge).
  useEffect(() => {
    let active = true
    checkOllamaHealth().then((ok) => {
      if (active) setOllamaOnline(ok)
    })
    return () => {
      active = false
    }
  }, [])

  const selectResult = useCallback((r: EvaluationResult) => {
    setCurrentResult(r)
  }, [])

  const runEvaluation = useCallback(
    async (input: EvaluationInput) => {
      setIsEvaluating(true)
      setLastUsedFallback(false)

      // Kick off the real evaluation and the stepper animation in parallel so
      // the pipeline UI never adds latency on top of the actual inference.
      const evalPromise = evaluateAssignment(input, model, ollamaOnline)

      const animation = (async () => {
        for (const step of STEP_SEQUENCE) {
          setRunStep(step)
          await new Promise((r) => setTimeout(r, 350))
        }
      })()

      const [{ result, usedFallback }] = await Promise.all([evalPromise, animation])

      setCurrentResult(result)
      setHistory((prev) => [result, ...prev])
      setLastUsedFallback(usedFallback)
      setRunStep('done')
      setIsEvaluating(false)
    },
    [model, ollamaOnline],
  )

  const value = useMemo<AppState>(
    () => ({
      activeTab,
      setActiveTab,
      model,
      setModel,
      ollamaOnline,
      history,
      currentResult,
      selectResult,
      isEvaluating,
      runStep,
      lastUsedFallback,
      runEvaluation,
    }),
    [
      activeTab,
      model,
      ollamaOnline,
      history,
      currentResult,
      selectResult,
      isEvaluating,
      runStep,
      lastUsedFallback,
      runEvaluation,
    ],
  )

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}

export function useAppStore() {
  const ctx = useContext(Ctx)
  if (!ctx) throw new Error('useAppStore must be used within AppStoreProvider')
  return ctx
}
