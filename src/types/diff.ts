export type DiffType = "replace" | "insert" | "delete"

export type Highlight = {
  page: number
  x0: number
  y0: number
  x1: number
  y1: number
  type: DiffType
}

export type Summary = {
  [page: string]: Highlight[]
}

export type CompareResponse = {
  summary: Summary
  highlights: Highlight[]
}