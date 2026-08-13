// Client-side helpers for reading uploaded files and exporting reports.
// OCR (Tesseract) integration point is marked; text/CSV are read directly.

import type { EvaluationResult } from './types'

// Keywords that strongly indicate academic assignment content
const ASSIGNMENT_KEYWORDS = [
  'assignment', 'homework', 'project', 'report', 'solution', 'answer',
  'question', 'problem', 'submit', 'submission', 'analysis', 'essay',
  'research', 'study', 'exam', 'quiz', 'task', 'exercise', 'objective',
  'introduction', 'conclusion', 'methodology', 'references', 'abstract',
  'algorithm', 'implementation', 'data structure', 'function', 'class',
  'theorem', 'proof', 'experiment', 'hypothesis', 'result', 'discussion',
]

/**
 * Checks whether extracted text looks like an academic assignment.
 * Returns true if it passes basic content heuristics.
 */
export function isLikelyAssignment(text: string): boolean {
  if (!text || text.trim().length < 50) return false

  // Placeholder-only content (no real text extracted) — let it through;
  // the user can still fill in the Submission Text field manually.
  if (text.startsWith('[') && text.endsWith(']')) return true

  const lower = text.toLowerCase()
  const matchCount = ASSIGNMENT_KEYWORDS.filter((kw) => lower.includes(kw)).length

  // At least 2 keyword hits OR enough text volume (>300 chars) considered valid
  return matchCount >= 2 || text.trim().length > 300
}

export async function extractTextFromFile(file: File): Promise<string> {
  const type = file.type
  // Plain text, markdown, CSV — read directly.
  if (type.startsWith('text/') || /\.(txt|md|csv)$/i.test(file.name)) {
    return file.text()
  }
  // PDFs and images would be routed through a PDF parser / Tesseract OCR in
  // production. For the demo we surface a descriptive placeholder so the SLM
  // (or mock) still produces an explainable evaluation.
  if (type === 'application/pdf' || /\.pdf$/i.test(file.name)) {
    return `[PDF document: ${file.name}] Extracted assignment text would appear here after PDF parsing.`
  }
  if (type.startsWith('image/')) {
    return `[Image: ${file.name}] OCR-extracted text (Tesseract) would appear here.`
  }
  try {
    return await file.text()
  } catch {
    return `[Binary file: ${file.name}]`
  }
}

/** Trigger a browser download for a text/blob payload. */
function download(filename: string, content: BlobPart, mime: string) {
  const blob = new Blob([content], { type: mime })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  document.body.appendChild(a)
  a.click()
  document.body.removeChild(a)
  URL.revokeObjectURL(url)
}

export function exportResultsToCsv(results: EvaluationResult[]) {
  const headers = [
    'Student ID',
    'Course',
    'Assignment',
    'Model',
    'Grade',
    'Score',
    'Verdict',
    'Confidence',
    'Latency (ms)',
    'Source',
    'Evaluated At',
  ]
  const rows = results.map((r) =>
    [
      r.studentId,
      r.courseName,
      r.assignmentTitle,
      r.model,
      r.grade,
      r.score,
      r.verdict,
      `${r.confidence}%`,
      r.latencyMs,
      r.source,
      new Date(r.createdAt).toLocaleString(),
    ]
      .map((v) => `"${String(v).replace(/"/g, '""')}"`)
      .join(','),
  )
  download('assignment-evaluations.csv', [headers.join(','), ...rows].join('\n'), 'text/csv')
}

/**
 * Generate a self-contained, print-ready HTML report and open the browser's
 * print dialog (which lets the user "Save as PDF"). No external PDF library
 * required — keeps the demo dependency-light and offline-friendly.
 */
export function exportResultToPdf(result: EvaluationResult) {
  const win = window.open('', '_blank', 'width=900,height=1000')
  if (!win) return
  const chip = (label: string, val: string) =>
    `<span style="display:inline-block;padding:4px 10px;border-radius:9999px;background:#0f172a;color:#e2e8f0;font-size:12px;margin-right:6px">${label}: <b>${val}</b></span>`
  const list = (title: string, items: string[], color: string) =>
    items.length
      ? `<h3 style="color:${color};margin:18px 0 6px">${title}</h3><ul style="margin:0;padding-left:18px;color:#334155">${items
          .map((i) => `<li style="margin:4px 0">${i}</li>`)
          .join('')}</ul>`
      : ''

  win.document.write(`<!doctype html><html><head><meta charset="utf-8"/>
  <title>Evaluation Report — ${result.studentId}</title>
  <style>
    body{font-family:ui-sans-serif,system-ui,Arial;margin:40px;color:#0f172a}
    header{border-bottom:3px solid #06b6d4;padding-bottom:12px;margin-bottom:20px}
    h1{font-size:20px;margin:0}
    .muted{color:#64748b;font-size:13px}
    .score{font-size:44px;font-weight:800;color:#06b6d4}
    table{width:100%;border-collapse:collapse;margin-top:10px;font-size:13px}
    th,td{border:1px solid #e2e8f0;padding:8px;text-align:left}
    th{background:#f1f5f9}
  </style></head><body>
  <header>
    <h1>Brain Buddy — AI Assignment Evaluation Report</h1>
    <div class="muted">Generated ${new Date().toLocaleString()} · Model: ${result.model} · Source: ${result.source}</div>
  </header>
  <div style="display:flex;justify-content:space-between;align-items:flex-start">
    <div>
      <div><b>Student:</b> ${result.studentId}</div>
      <div><b>Course:</b> ${result.courseName}</div>
      <div><b>Assignment:</b> ${result.assignmentTitle}</div>
      <div style="margin-top:8px">${chip('Grade', result.grade)}${chip('Verdict', result.verdict)}${chip('Confidence', result.confidence + '%')}</div>
    </div>
    <div style="text-align:center"><div class="score">${result.score}</div><div class="muted">out of 100</div></div>
  </div>
  <h3 style="margin:20px 0 6px">Assessment Summary</h3>
  <p style="color:#334155;line-height:1.6">${result.summary}</p>
  ${
    result.rubricScores.length
      ? `<h3 style="margin:18px 0 6px">Rubric Breakdown</h3>
  <table><thead><tr><th>Criterion</th><th>Score</th><th>Weight</th><th>Comment</th></tr></thead><tbody>
  ${result.rubricScores
    .map(
      (r) =>
        `<tr><td>${r.criterion}</td><td>${r.score}/100</td><td>${Math.round(r.weight * 100)}%</td><td>${r.comment}</td></tr>`,
    )
    .join('')}
  </tbody></table>`
      : ''
  }
  ${list('Strengths', result.strengths, '#16a34a')}
  ${list('Areas for Improvement', result.weaknesses, '#d97706')}
  ${list('Recommended Next Steps', result.improvements, '#0891b2')}
  <p class="muted" style="margin-top:30px">Explainable AI evaluation generated locally via Ollama SLM. Review recommended for borderline cases.</p>
  <script>window.onload=()=>setTimeout(()=>window.print(),300)</script>
  </body></html>`)
  win.document.close()
}
