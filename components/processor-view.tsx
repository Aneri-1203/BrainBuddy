'use client'

import { useCallback, useRef, useState } from 'react'
import {
  UploadCloud,
  FileText,
  X,
  Play,
  Loader2,
  ScanText,
  BrainCircuit,
  ClipboardCheck,
  Lightbulb,
  CheckCircle2,
  AlertTriangle,
} from 'lucide-react'
import { useAppStore, type RunStep } from './app-store'
import { extractTextFromFile, isLikelyAssignment } from '@/lib/file-utils'
import { FeedbackViewer } from './feedback-viewer'
import { cn } from '@/lib/utils'

const STEPS: { id: RunStep; label: string; icon: typeof ScanText }[] = [
  { id: 'ingest', label: 'Ingest & OCR', icon: ScanText },
  { id: 'analyze', label: 'Analyze', icon: BrainCircuit },
  { id: 'grade', label: 'Grade', icon: ClipboardCheck },
  { id: 'explain', label: 'Explain', icon: Lightbulb },
]

const SAMPLE_TEXT = `Assignment: Implement and analyze the time complexity of an AVL tree.
This report presents an AVL tree with insert, delete, and search operations.
Each operation maintains balance via rotations, guaranteeing O(log n) height.
We include correctness proofs for the four rotation cases and benchmark results
against an unbalanced BST on datasets of 10^3 to 10^6 elements.`

export function ProcessorView() {
  const { runEvaluation, isEvaluating, runStep, currentResult, lastUsedFallback } = useAppStore()

  const [studentId, setStudentId] = useState('')
  const [courseName, setCourseName] = useState('')
  const [assignmentTitle, setAssignmentTitle] = useState('')
  const [rubric, setRubric] = useState('')
  const [content, setContent] = useState('')
  const [fileName, setFileName] = useState<string | undefined>()
  const [dragging, setDragging] = useState(false)
  const [invalidFile, setInvalidFile] = useState(false)
  const inputRef = useRef<HTMLInputElement>(null)

  const handleFiles = useCallback(async (files: FileList | null) => {
    if (!files?.length) return
    const file = files[0]
    const text = await extractTextFromFile(file)

    if (!isLikelyAssignment(text)) {
      setInvalidFile(true)
      setFileName(undefined)
      setContent('')
      return
    }

    setInvalidFile(false)
    setFileName(file.name)
    setContent(text)
  }, [])

  const onDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault()
      setDragging(false)
      handleFiles(e.dataTransfer.files)
    },
    [handleFiles],
  )

  const loadSample = () => {
    setStudentId('24CE001')
    setCourseName('Data Structures')
    setAssignmentTitle('AVL Tree Rotations')
    setRubric('Correctness & Accuracy, Complexity Analysis, Clarity & Structure, Originality')
    setContent(SAMPLE_TEXT)
    setFileName('avl_report.txt')
    setInvalidFile(false)
  }

  const canRun = (content.trim().length > 0 || fileName) && assignmentTitle.trim() && !isEvaluating

  const submit = () => {
    if (!canRun) return
    runEvaluation({ studentId, courseName, assignmentTitle, rubric, content, fileName })
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="text-xl font-semibold tracking-tight">Assignment Processor</h2>
          <p className="text-sm text-muted-foreground">
            Upload a submission, define the rubric, and run AI-assisted evaluation.
          </p>
        </div>
        <button
          onClick={loadSample}
          className="rounded-lg border border-border bg-secondary px-3 py-2 text-sm font-medium text-secondary-foreground transition-colors hover:bg-muted"
        >
          Load sample data
        </button>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-5">
        {/* Left: input */}
        <div className="space-y-4 lg:col-span-3">
          {/* Dropzone */}
          <div
            onDragOver={(e) => {
              e.preventDefault()
              setDragging(true)
            }}
            onDragLeave={() => setDragging(false)}
            onDrop={onDrop}
            onClick={() => inputRef.current?.click()}
            role="button"
            tabIndex={0}
            onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && inputRef.current?.click()}
            className={cn(
              'group relative flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed p-8 text-center transition-all',
              dragging
                ? 'border-primary bg-primary/10 scale-[1.01]'
                : invalidFile
                  ? 'border-destructive bg-destructive/5 hover:bg-destructive/10'
                  : 'border-border bg-card hover:border-primary/50 hover:bg-muted/40',
            )}
          >
            <input
              ref={inputRef}
              type="file"
              accept=".pdf,.csv,.txt,.md,image/*"
              className="hidden"
              onChange={(e) => handleFiles(e.target.files)}
            />
            {invalidFile ? (
              <>
                <div className="flex size-14 items-center justify-center rounded-2xl bg-destructive/15 text-destructive">
                  <AlertTriangle className="size-7" />
                </div>
                <p className="mt-3 text-sm font-semibold text-destructive">Invalid Assignment</p>
                <p className="mt-1 text-xs text-muted-foreground">
                  This file doesn't appear to be an assignment. Please upload a valid document.
                </p>
                <button
                  onClick={(e) => {
                    e.stopPropagation()
                    setInvalidFile(false)
                    if (inputRef.current) inputRef.current.value = ''
                  }}
                  className="mt-3 rounded-lg border border-border bg-secondary px-3 py-1.5 text-xs font-medium text-secondary-foreground hover:bg-muted"
                >
                  Try another file
                </button>
              </>
            ) : (
              <>
                <div
                  className={cn(
                    'flex size-14 items-center justify-center rounded-2xl bg-primary/15 text-primary transition-transform',
                    dragging && 'scale-110',
                  )}
                >
                  <UploadCloud className="size-7" />
                </div>
                <p className="mt-3 text-sm font-medium">
                  Drag & drop or <span className="text-primary">browse</span>
                </p>
                <p className="mt-1 text-xs text-muted-foreground">
                  PDF, CSV, TXT, or Images (OCR-ready via Tesseract)
                </p>
              </>
            )}
          </div>

          {fileName && (
            <div className="flex items-center gap-3 rounded-xl border border-border bg-card p-3">
              <FileText className="size-5 text-primary" />
              <div className="flex-1 truncate">
                <p className="truncate text-sm font-medium">{fileName}</p>
                <p className="text-xs text-muted-foreground">{content.length} chars extracted</p>
              </div>
              <button
                onClick={() => {
                  setFileName(undefined)
                  setContent('')
                  setInvalidFile(false)
                  if (inputRef.current) inputRef.current.value = ''
                }}
                className="rounded-md p-1 text-muted-foreground hover:bg-muted hover:text-foreground"
                aria-label="Remove file"
              >
                <X className="size-4" />
              </button>
            </div>
          )}

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Field label="Student ID" value={studentId} onChange={setStudentId} placeholder="24CE001" />
            <Field label="Course Name" value={courseName} onChange={setCourseName} placeholder="Data Structures" />
          </div>
          <Field
            label="Assignment Title"
            value={assignmentTitle}
            onChange={setAssignmentTitle}
            placeholder="AVL Tree Rotations"
            required
          />
          <div>
            <label className="mb-1.5 block text-sm font-medium">Evaluation Criteria / Rubric</label>
            <textarea
              value={rubric}
              onChange={(e) => setRubric(e.target.value)}
              rows={2}
              placeholder="Correctness, Depth of Analysis, Clarity, Originality…"
              className="w-full resize-none rounded-lg border border-input bg-input/40 px-3 py-2 text-sm outline-none transition-colors placeholder:text-muted-foreground/60 focus:border-primary"
            />
          </div>
          <div>
            <label className="mb-1.5 block text-sm font-medium">Submission Text</label>
            <textarea
              value={content}
              onChange={(e) => setContent(e.target.value)}
              rows={4}
              placeholder="Paste submission text, or upload a file above…"
              className="w-full resize-none rounded-lg border border-input bg-input/40 px-3 py-2 font-mono text-xs outline-none transition-colors placeholder:text-muted-foreground/60 focus:border-primary"
            />
          </div>

          <button
            onClick={submit}
            disabled={!canRun}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-primary px-4 py-3 text-sm font-semibold text-primary-foreground transition-all hover:bg-primary/90 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {isEvaluating ? (
              <>
                <Loader2 className="size-4 animate-spin" /> Evaluating…
              </>
            ) : (
              <>
                <Play className="size-4" /> Run AI Evaluation
              </>
            )}
          </button>
        </div>

        {/* Right: stepper + result */}
        <div className="space-y-4 lg:col-span-2">
          <Stepper current={runStep} active={isEvaluating} />
          {currentResult ? (
            <FeedbackViewer result={currentResult} usedFallback={lastUsedFallback} />
          ) : (
            <div className="flex h-48 flex-col items-center justify-center rounded-2xl border border-dashed border-border bg-card/50 text-center">
              <BrainCircuit className="size-8 text-muted-foreground/40" />
              <p className="mt-2 text-sm text-muted-foreground">Run an evaluation to see explainable results here.</p>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

function Field({
  label,
  value,
  onChange,
  placeholder,
  required,
}: {
  label: string
  value: string
  onChange: (v: string) => void
  placeholder?: string
  required?: boolean
}) {
  return (
    <div>
      <label className="mb-1.5 block text-sm font-medium">
        {label}
        {required && <span className="ml-0.5 text-primary">*</span>}
      </label>
      <input
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className="w-full rounded-lg border border-input bg-input/40 px-3 py-2 text-sm outline-none transition-colors placeholder:text-muted-foreground/60 focus:border-primary"
      />
    </div>
  )
}

function Stepper({ current, active }: { current: RunStep; active: boolean }) {
  const order: RunStep[] = ['ingest', 'analyze', 'grade', 'explain', 'done']
  const currentIdx = order.indexOf(current)

  return (
    <div className="rounded-2xl border border-border bg-card p-4">
      <h3 className="mb-3 text-sm font-semibold">Processing Pipeline</h3>
      <ol className="space-y-2.5">
        {STEPS.map((step) => {
          const idx = order.indexOf(step.id)
          const isDone = current === 'done' || (currentIdx > idx && currentIdx !== -1)
          const isCurrent = current === step.id && active
          const Icon = step.icon
          return (
            <li key={step.id} className="flex items-center gap-3">
              <span
                className={cn(
                  'flex size-8 items-center justify-center rounded-lg ring-1 transition-colors',
                  isDone
                    ? 'bg-[var(--success)]/15 text-[var(--success)] ring-[var(--success)]/30'
                    : isCurrent
                      ? 'bg-primary/15 text-primary ring-primary/30'
                      : 'bg-muted/50 text-muted-foreground ring-border',
                )}
              >
                {isDone ? (
                  <CheckCircle2 className="size-4" />
                ) : isCurrent ? (
                  <Loader2 className="size-4 animate-spin" />
                ) : (
                  <Icon className="size-4" />
                )}
              </span>
              <span
                className={cn(
                  'text-sm transition-colors',
                  isDone || isCurrent ? 'font-medium text-foreground' : 'text-muted-foreground',
                )}
              >
                {step.label}
              </span>
            </li>
          )
        })}
      </ol>
    </div>
  )
}
