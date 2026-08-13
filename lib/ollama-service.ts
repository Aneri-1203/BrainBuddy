// ---------------------------------------------------------------------------
// ollama-service.ts
// Robust handler that talks to a local Ollama instance at
// http://localhost:11434/api/generate and gracefully falls back to a rich
// synthetic ("mock") response so the hackathon demo never crashes offline.
// ---------------------------------------------------------------------------

import type {
  EvaluationInput,
  EvaluationResult,
  OllamaModelId,
  RubricScore,
  Verdict,
} from './types'

const OLLAMA_ENDPOINT = 'http://localhost:11434/api/generate'
const REQUEST_TIMEOUT_MS = 6000 // hard cap so we always beat the 10s target

/** Deterministic-ish pseudo random from a string seed (stable per input). */
function seededRandom(seed: string) {
  let h = 2166136261
  for (let i = 0; i < seed.length; i++) {
    h ^= seed.charCodeAt(i)
    h = Math.imul(h, 16777619)
  }
  return () => {
    h += 0x6d2b79f5
    let t = h
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

function verdictFromScore(score: number): Verdict {
  if (score >= 75) return 'Pass'
  if (score >= 50) return 'Review'
  return 'Fail'
}

function letterFromScore(score: number): string {
  if (score >= 90) return 'A+'
  if (score >= 85) return 'A'
  if (score >= 80) return 'A-'
  if (score >= 75) return 'B+'
  if (score >= 70) return 'B'
  if (score >= 60) return 'C'
  if (score >= 50) return 'D'
  return 'F'
}

/** Build the structured prompt we send to the SLM. */
function buildPrompt(input: EvaluationInput): string {
  return `You are an expert academic evaluator. Grade the student's assignment strictly against the rubric.
Return ONLY valid JSON matching this TypeScript type (no markdown, no commentary):
{
  "score": number,            // 0-100 overall
  "grade": string,            // letter grade
  "confidence": number,       // 0-100 how confident you are
  "summary": string,          // 2-3 sentence assessment
  "rubricScores": [ { "criterion": string, "score": number, "weight": number, "comment": string } ],
  "strengths": string[],
  "weaknesses": string[],
  "improvements": string[]
}

COURSE: ${input.courseName}
ASSIGNMENT: ${input.assignmentTitle}
STUDENT ID: ${input.studentId}
RUBRIC / CRITERIA:
${input.rubric || 'General academic quality, correctness, clarity, and structure.'}

SUBMISSION CONTENT:
${input.content?.slice(0, 6000) || '(no text extracted)'}
`
}

/** Try to parse JSON out of a possibly-noisy model completion. */
function extractJson(text: string): Record<string, unknown> | null {
  try {
    return JSON.parse(text)
  } catch {
    const start = text.indexOf('{')
    const end = text.lastIndexOf('}')
    if (start !== -1 && end !== -1 && end > start) {
      try {
        return JSON.parse(text.slice(start, end + 1))
      } catch {
        return null
      }
    }
    return null
  }
}

function normalizeRubric(raw: unknown, fallback: RubricScore[]): RubricScore[] {
  if (!Array.isArray(raw) || raw.length === 0) return fallback
  return raw.slice(0, 6).map((r, i) => {
    const item = (r ?? {}) as Record<string, unknown>
    return {
      criterion: String(item.criterion ?? fallback[i % fallback.length]?.criterion ?? 'Criterion'),
      score: clamp(Number(item.score) || 0, 0, 100),
      weight: Number(item.weight) || Number((1 / raw.length).toFixed(2)),
      comment: String(item.comment ?? ''),
    }
  })
}

function clamp(n: number, min: number, max: number) {
  return Math.max(min, Math.min(max, n))
}

// ---------------------------------------------------------------------------
// Mock generator — produces a realistic explainable evaluation offline.
// ---------------------------------------------------------------------------
export function generateMockEvaluation(
  input: EvaluationInput,
  model: OllamaModelId,
  latencyMs: number,
): EvaluationResult {
  const rnd = seededRandom(
    `${input.studentId}|${input.assignmentTitle}|${input.content?.length ?? 0}|${model}`,
  )
  const base = 62 + Math.floor(rnd() * 34) // 62..95
  const score = clamp(base, 0, 100)

  const criteria = deriveCriteria(input.rubric)
  const rubricScores: RubricScore[] = criteria.map((criterion) => {
    const jitter = Math.floor((rnd() - 0.45) * 18)
    return {
      criterion,
      score: clamp(score + jitter, 30, 100),
      weight: Number((1 / criteria.length).toFixed(2)),
      comment: mockComment(criterion, score + jitter),
    }
  })

  const verdict = verdictFromScore(score)

  return {
    id: cryptoId(),
    studentId: input.studentId || 'N/A',
    courseName: input.courseName || 'Untitled Course',
    assignmentTitle: input.assignmentTitle || 'Untitled Assignment',
    model,
    source: 'mock',
    createdAt: new Date().toISOString(),
    grade: letterFromScore(score),
    score,
    verdict,
    confidence: clamp(78 + Math.floor(rnd() * 18), 0, 100),
    latencyMs,
    summary: mockSummary(input, score, verdict),
    rubricScores,
    strengths: pick(MOCK_STRENGTHS, 3, rnd),
    weaknesses: pick(MOCK_WEAKNESSES, 3, rnd),
    improvements: pick(MOCK_IMPROVEMENTS, 3, rnd),
  }
}

function deriveCriteria(rubric: string): string[] {
  const lines = (rubric || '')
    .split(/[\n,;]+/)
    .map((s) => s.trim())
    .filter((s) => s.length > 2)
    .slice(0, 5)
  if (lines.length >= 3) return lines
  return ['Correctness & Accuracy', 'Depth of Analysis', 'Clarity & Structure', 'Originality']
}

function mockComment(criterion: string, score: number) {
  if (score >= 80) return `Strong performance on "${criterion.toLowerCase()}" with well-supported reasoning.`
  if (score >= 60) return `Adequate handling of "${criterion.toLowerCase()}"; some points need tighter justification.`
  return `"${criterion}" is underdeveloped — key requirements are missing or unclear.`
}

function mockSummary(input: EvaluationInput, score: number, verdict: Verdict) {
  return `The submission for "${input.assignmentTitle || 'this assignment'}" demonstrates a ${
    score >= 80 ? 'solid' : score >= 60 ? 'developing' : 'limited'
  } grasp of the core concepts, scoring ${score}/100 (${verdict}). ${
    verdict === 'Pass'
      ? 'It meets the rubric expectations with a few minor refinements suggested.'
      : verdict === 'Review'
        ? 'It partially meets expectations and would benefit from targeted revisions before final acceptance.'
        : 'Significant gaps remain against the rubric and a resubmission is recommended.'
  }`
}

const MOCK_STRENGTHS = [
  'Clear thesis and logical argument flow throughout the response.',
  'Correct use of domain terminology and formal notation.',
  'Well-structured sections with effective use of examples.',
  'Evidence is cited and directly supports the conclusions.',
  'Concise writing with minimal redundancy.',
  'Demonstrates independent reasoning beyond the lecture material.',
]

const MOCK_WEAKNESSES = [
  'Some claims lack supporting evidence or references.',
  'Edge cases and counter-arguments are not addressed.',
  'Occasional inconsistencies in methodology and notation.',
  'Conclusion restates the introduction without new synthesis.',
  'Formatting deviates from the required submission guidelines.',
  'Depth of analysis tapers off in the later sections.',
]

const MOCK_IMPROVEMENTS = [
  'Add at least two peer-reviewed citations to strengthen key claims.',
  'Include a short limitations / future-work section.',
  'Verify all calculations and label intermediate steps clearly.',
  'Tighten the conclusion to synthesise findings rather than repeat them.',
  'Follow the provided formatting template for headings and references.',
  'Address the primary counter-argument to demonstrate critical thinking.',
]

function pick<T>(arr: T[], n: number, rnd: () => number): T[] {
  const copy = [...arr]
  const out: T[] = []
  for (let i = 0; i < n && copy.length; i++) {
    out.push(copy.splice(Math.floor(rnd() * copy.length), 1)[0])
  }
  return out
}

function cryptoId() {
  if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) return crypto.randomUUID()
  return `eval_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`
}

// ---------------------------------------------------------------------------
// Public API: evaluateAssignment
// Attempts a real Ollama call; on any failure returns a mock result flagged
// with source: 'mock'. Never throws to the caller.
// ---------------------------------------------------------------------------
export interface EvaluateResponse {
  result: EvaluationResult
  usedFallback: boolean
  error?: string
}

export async function evaluateAssignment(
  input: EvaluationInput,
  model: OllamaModelId,
  knownOnline?: boolean | null,
): Promise<EvaluateResponse> {
  // If the health probe already told us Ollama is down, don't waste time
  // waiting on a doomed network request — return the synthetic result instantly.
  if (knownOnline === false) {
    const simulated = 700 + Math.floor(Math.random() * 900)
    return {
      result: generateMockEvaluation(input, model, simulated),
      usedFallback: true,
      error: 'Ollama offline (skipped network call)',
    }
  }

  const startedAt = performance.now()
  const controller = new AbortController()
  const timeout = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS)

  try {
    const res = await fetch(OLLAMA_ENDPOINT, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      signal: controller.signal,
      body: JSON.stringify({
        model,
        prompt: buildPrompt(input),
        stream: false,
        format: 'json',
        options: { temperature: 0.2 },
      }),
    })

    if (!res.ok) throw new Error(`Ollama responded ${res.status}`)

    const data = (await res.json()) as { response?: string }
    const parsed = extractJson(data.response ?? '')
    if (!parsed) throw new Error('Could not parse model JSON output')

    const latencyMs = Math.round(performance.now() - startedAt)
    const score = clamp(Number(parsed.score) || 0, 0, 100)
    const fallbackRubric = deriveCriteria(input.rubric).map((c) => ({
      criterion: c,
      score,
      weight: 0.25,
      comment: '',
    }))

    const result: EvaluationResult = {
      id: cryptoId(),
      studentId: input.studentId || 'N/A',
      courseName: input.courseName || 'Untitled Course',
      assignmentTitle: input.assignmentTitle || 'Untitled Assignment',
      model,
      source: 'ollama',
      createdAt: new Date().toISOString(),
      grade: String(parsed.grade ?? letterFromScore(score)),
      score,
      verdict: verdictFromScore(score),
      confidence: clamp(Number(parsed.confidence) || 85, 0, 100),
      latencyMs,
      summary: String(parsed.summary ?? mockSummary(input, score, verdictFromScore(score))),
      rubricScores: normalizeRubric(parsed.rubricScores, fallbackRubric),
      strengths: toStringArray(parsed.strengths, MOCK_STRENGTHS.slice(0, 3)),
      weaknesses: toStringArray(parsed.weaknesses, MOCK_WEAKNESSES.slice(0, 3)),
      improvements: toStringArray(parsed.improvements, MOCK_IMPROVEMENTS.slice(0, 3)),
    }

    return { result, usedFallback: false }
  } catch (err) {
    // Simulate a believable local-inference latency for the mock path.
    const simulated = 900 + Math.floor(Math.random() * 1400)
    const result = generateMockEvaluation(input, model, simulated)
    return {
      result,
      usedFallback: true,
      error: err instanceof Error ? err.message : 'Ollama unreachable',
    }
  } finally {
    clearTimeout(timeout)
  }
}

function toStringArray(raw: unknown, fallback: string[]): string[] {
  if (Array.isArray(raw) && raw.length) return raw.map((x) => String(x)).slice(0, 6)
  return fallback
}

/** Lightweight connectivity probe used by the status badge. */
export async function checkOllamaHealth(): Promise<boolean> {
  try {
    const controller = new AbortController()
    const t = setTimeout(() => controller.abort(), 1500)
    const res = await fetch('http://localhost:11434/api/tags', { signal: controller.signal })
    clearTimeout(t)
    return res.ok
  } catch {
    return false
  }
}
