/**
 * The differences between two texts, for DiffViewer: which lines were removed, which were added and which stayed, and
 * inside a changed line, which words. Myers' algorithm (the one git uses), with no dependency. It is meant for what a
 * page shows (a file, a record, a paragraph), not for whole repositories.
 */

export type DiffOp = { type: "equal" | "del" | "add"; a: number; b: number }

/** A range of characters inside one line, [start, end). */
export type DiffRange = [number, number]

export type DiffLine = {
  /** The line's number on its side, from 1. */
  no: number
  text: string
  /** The words that changed, when the line was paired with its counterpart. */
  ranges?: DiffRange[]
}

export type DiffSegment =
  | { kind: "equal"; lines: { oldNo: number; newNo: number; text: string }[] }
  | { kind: "change"; dels: DiffLine[]; adds: DiffLine[] }

// Past this many edits, Myers stops looking for the shortest script and calls the rest one big change, so two
// unrelated long texts can't stall the page.
const maxEdits = 4000

/**
 * The edit script turning `a` into `b`, one op per item: equal (both), del (only in a) or add (only in b). The common
 * start and end are trimmed first, so a small change in a long text costs little.
 */
export function diffSequences<T>(a: readonly T[], b: readonly T[]): DiffOp[] {
  let start = 0
  while (start < a.length && start < b.length && a[start] === b[start]) start++
  let endA = a.length
  let endB = b.length
  while (endA > start && endB > start && a[endA - 1] === b[endB - 1]) {
    endA--
    endB--
  }

  const ops: DiffOp[] = []
  for (let i = 0; i < start; i++) ops.push({ type: "equal", a: i, b: i })
  ops.push(...myers(a, b, start, endA, start, endB))
  for (let i = 0; endA + i < a.length; i++) ops.push({ type: "equal", a: endA + i, b: endB + i })
  return ops
}

function myers<T>(a: readonly T[], b: readonly T[], a0: number, a1: number, b0: number, b1: number): DiffOp[] {
  const n = a1 - a0
  const m = b1 - b0
  const ops: DiffOp[] = []
  if (n === 0 && m === 0) return ops
  if (n === 0 || m === 0) {
    for (let i = a0; i < a1; i++) ops.push({ type: "del", a: i, b: b0 })
    for (let j = b0; j < b1; j++) ops.push({ type: "add", a: a1, b: j })
    return ops
  }

  const max = Math.min(n + m, maxEdits)
  const offset = max + 1
  const v = new Int32Array(2 * max + 3)
  const trace: Int32Array[] = []
  let found = -1

  for (let d = 0; d <= max && found < 0; d++) {
    trace.push(v.slice())
    for (let k = -d; k <= d; k += 2) {
      let x = k === -d || (k !== d && v[offset + k - 1]! < v[offset + k + 1]!) ? v[offset + k + 1]! : v[offset + k - 1]! + 1
      let y = x - k
      while (x < n && y < m && a[a0 + x] === b[b0 + y]) {
        x++
        y++
      }
      v[offset + k] = x
      if (x >= n && y >= m) {
        found = d
        break
      }
    }
  }

  // Too different: everything removed, then everything added.
  if (found < 0) {
    for (let i = a0; i < a1; i++) ops.push({ type: "del", a: i, b: b0 })
    for (let j = b0; j < b1; j++) ops.push({ type: "add", a: a1, b: j })
    return ops
  }

  // Walk the trace back from the end, then reverse it.
  let x = n
  let y = m
  for (let d = found; d >= 0; d--) {
    const vd = trace[d]!
    const k = x - y
    const prevK = k === -d || (k !== d && vd[offset + k - 1]! < vd[offset + k + 1]!) ? k + 1 : k - 1
    const prevX = d === 0 ? 0 : vd[offset + prevK]!
    const prevY = prevX - prevK
    while (x > prevX && y > prevY) {
      x--
      y--
      ops.push({ type: "equal", a: a0 + x, b: b0 + y })
    }
    if (d === 0) break
    if (x === prevX) ops.push({ type: "add", a: a0 + x, b: b0 + prevY })
    else ops.push({ type: "del", a: a0 + prevX, b: b0 + y })
    x = prevX
    y = prevY
  }
  return ops.reverse()
}

/** Words, runs of spaces and single punctuation marks: the units a changed line is compared in. */
function words(line: string) {
  return line.match(/[\p{L}\p{N}_]+|\s+|[^\p{L}\p{N}_\s]/gu) ?? []
}

/**
 * The changed words of a pair of lines, as character ranges on each side. Null when the two lines share too little
 * for word marks to help: then the whole line's color says it.
 */
export function diffWords(before: string, after: string): { del: DiffRange[]; add: DiffRange[] } | null {
  const a = words(before)
  const b = words(after)
  const ops = diffSequences(a, b)
  const del: DiffRange[] = []
  const add: DiffRange[] = []
  let posA = 0
  let posB = 0
  let same = 0
  const push = (ranges: DiffRange[], start: number, end: number) => {
    const last = ranges[ranges.length - 1]
    if (last && last[1] === start) last[1] = end
    else ranges.push([start, end])
  }
  for (const op of ops) {
    if (op.type === "equal") {
      const length = a[op.a]!.length
      if (a[op.a]!.trim()) same += length
      posA += length
      posB += length
    } else if (op.type === "del") {
      const length = a[op.a]!.length
      push(del, posA, posA + length)
      posA += length
    } else {
      const length = b[op.b]!.length
      push(add, posB, posB + length)
      posB += length
    }
  }
  const longest = Math.max(before.trim().length, after.trim().length)
  if (!longest || same / longest < 0.35) return null
  return { del: trimRanges(del, before), add: trimRanges(add, after) }
}

/** Spaces at a mark's edges aren't the change: "within 5 days", not " within 5 days". */
function trimRanges(ranges: DiffRange[], line: string) {
  return ranges.flatMap(([start, end]): DiffRange[] => {
    while (start < end && /\s/.test(line[start]!)) start++
    while (end > start && /\s/.test(line[end - 1]!)) end--
    return start < end ? [[start, end]] : []
  })
}

/** Splits a text into lines; a final newline doesn't make an extra empty line. */
export function splitLines(text: string) {
  if (!text) return []
  return text.replace(/\r\n?/g, "\n").replace(/\n$/, "").split("\n")
}

/**
 * The two texts as runs of unchanged lines and changes. In a change, the n-th removed line is paired with the n-th
 * added one, and when they're alike, their changed words are marked.
 */
export function diffLines(before: string, after: string, { words: withWords = true } = {}): DiffSegment[] {
  const a = splitLines(before)
  const b = splitLines(after)
  const segments: DiffSegment[] = []
  for (const op of diffSequences(a, b)) {
    let last = segments[segments.length - 1]
    if (op.type === "equal") {
      if (last?.kind !== "equal") segments.push((last = { kind: "equal", lines: [] }))
      last.lines.push({ oldNo: op.a + 1, newNo: op.b + 1, text: a[op.a]! })
    } else {
      if (last?.kind !== "change") segments.push((last = { kind: "change", dels: [], adds: [] }))
      if (op.type === "del") last.dels.push({ no: op.a + 1, text: a[op.a]! })
      else last.adds.push({ no: op.b + 1, text: b[op.b]! })
    }
  }
  if (withWords) {
    for (const segment of segments) {
      if (segment.kind !== "change") continue
      const pairs = Math.min(segment.dels.length, segment.adds.length)
      for (let i = 0; i < pairs; i++) {
        const marks = diffWords(segment.dels[i]!.text, segment.adds[i]!.text)
        if (!marks) continue
        segment.dels[i]!.ranges = marks.del
        segment.adds[i]!.ranges = marks.add
      }
    }
  }
  return segments
}
