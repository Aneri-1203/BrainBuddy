// Synthetic university dataset used to seed the dashboard and batch table
// for the hackathon demo (anonymized student IDs).

import type { EvaluationResult, Verdict } from './types'

export interface SubjectStat {
  subject: string
  evaluated: number
  avgScore: number
}

export const SUBJECT_BREAKDOWN: SubjectStat[] = [
  { subject: 'Data Structures', evaluated: 32, avgScore: 84 },
  { subject: 'Machine Learning', evaluated: 28, avgScore: 79 },
  { subject: 'DBMS', evaluated: 26, avgScore: 88 },
  { subject: 'Operating Systems', evaluated: 22, avgScore: 76 },
  { subject: 'Web Engineering', evaluated: 24, avgScore: 91 },
  { subject: 'Computer Networks', evaluated: 16, avgScore: 72 },
]

export const SCORE_TREND = [
  { week: 'W1', avgScore: 74, throughput: 18 },
  { week: 'W2', avgScore: 77, throughput: 22 },
  { week: 'W3', avgScore: 80, throughput: 26 },
  { week: 'W4', avgScore: 79, throughput: 24 },
  { week: 'W5', avgScore: 85, throughput: 31 },
  { week: 'W6', avgScore: 88, throughput: 27 },
]

const NAMES: [string, string, string, Verdict, number][] = [
  ['24CE001', 'Data Structures', 'AVL Tree Rotations', 'Pass', 92],
  ['24CE014', 'Machine Learning', 'Gradient Descent Report', 'Pass', 86],
  ['24CE023', 'DBMS', 'Normalization Case Study', 'Review', 68],
  ['24CE008', 'Operating Systems', 'Scheduling Algorithms', 'Pass', 81],
  ['24CE031', 'Web Engineering', 'REST API Design', 'Pass', 94],
  ['24CE042', 'Computer Networks', 'TCP Congestion Essay', 'Fail', 44],
  ['24CE017', 'Machine Learning', 'CNN Image Classifier', 'Review', 72],
  ['24CE005', 'DBMS', 'Transaction Isolation', 'Pass', 89],
  ['24CE050', 'Data Structures', 'Graph Traversal Proof', 'Review', 63],
  ['24CE029', 'Operating Systems', 'Deadlock Avoidance', 'Fail', 48],
  ['24CE036', 'Web Engineering', 'Accessibility Audit', 'Pass', 90],
  ['24CE011', 'Computer Networks', 'Subnetting Worksheet', 'Pass', 83],
]

const MODELS = ['llama3.2:3b', 'gemma2:2b', 'qwen2.5-coder:3b', 'deepseek-r1:1.5b'] as const

function letter(score: number) {
  if (score >= 90) return 'A+'
  if (score >= 85) return 'A'
  if (score >= 80) return 'A-'
  if (score >= 75) return 'B+'
  if (score >= 70) return 'B'
  if (score >= 60) return 'C'
  if (score >= 50) return 'D'
  return 'F'
}

export const SAMPLE_HISTORY: EvaluationResult[] = NAMES.map(
  ([studentId, courseName, assignmentTitle, verdict, score], i) => ({
    id: `seed_${i}`,
    studentId,
    courseName,
    assignmentTitle,
    model: MODELS[i % MODELS.length],
    source: 'mock',
    createdAt: new Date(Date.now() - i * 3600_000 * 6).toISOString(),
    grade: letter(score),
    score,
    verdict,
    confidence: 80 + ((i * 7) % 18),
    latencyMs: 1200 + ((i * 137) % 1300),
    summary: `Auto-evaluated submission for ${assignmentTitle}.`,
    rubricScores: [],
    strengths: [],
    weaknesses: [],
    improvements: [],
  }),
)

export const BASE_METRICS = {
  totalEvaluated: 148,
  passRate: 88.5,
  avgLatencySec: 2.3,
  aiConfidence: 89.2,
}
