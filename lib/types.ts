// Shared domain types for the AI Assignment Helper.

export type OllamaModelId =
  | 'llama3.2:3b'
  | 'gemma2:2b'
  | 'qwen2.5-coder:3b'
  | 'deepseek-r1:1.5b'

export interface OllamaModel {
  id: OllamaModelId
  label: string
  description: string
}

export const OLLAMA_MODELS: OllamaModel[] = [
  { id: 'llama3.2:3b', label: 'Llama 3.2', description: 'General reasoning · 3B' },
  { id: 'gemma2:2b', label: 'Gemma 2', description: 'Fast & lightweight · 2B' },
  { id: 'qwen2.5-coder:3b', label: 'Qwen 2.5 Coder', description: 'Code & technical · 3B' },
  { id: 'deepseek-r1:1.5b', label: 'DeepSeek-R1', description: 'Chain-of-thought · 1.5B' },
]

export type Verdict = 'Pass' | 'Review' | 'Fail'

export interface RubricScore {
  criterion: string
  score: number // out of 100
  weight: number // 0..1
  comment: string
}

export interface EvaluationInput {
  studentId: string
  courseName: string
  assignmentTitle: string
  rubric: string
  content: string
  fileName?: string
}

export interface EvaluationResult {
  id: string
  studentId: string
  courseName: string
  assignmentTitle: string
  model: OllamaModelId
  source: 'ollama' | 'mock'
  createdAt: string
  grade: string // letter grade
  score: number // 0..100
  verdict: Verdict
  confidence: number // 0..100
  latencyMs: number
  summary: string
  rubricScores: RubricScore[]
  strengths: string[]
  weaknesses: string[]
  improvements: string[]
}
