"use client"

import * as React from "react"
import { flushSync } from "react-dom"
import { UnfoldVerticalIcon } from "lucide-react"

import { tokenizeLines, type CodeToken } from "../lib/code-tokens"
import { CountTo } from "../lib/count-to"
import { diffLines, type DiffLine, type DiffRange } from "../lib/diff"
import { useLocale } from "../lib/locale"
import { cssDuration, reducedMotion } from "../lib/motion"
import { cn } from "../lib/utils"
import { codeTokenColors } from "./code-block"
import { SegmentedControl } from "./segmented-control"

type DiffView = "split" | "unified"

type DiffViewerProps = Omit<React.ComponentProps<"div">, "children"> & {
  /** The text before the change. */
  oldValue: string
  /** The text after it. */
  newValue: string
  /** A file name in the header: "app/page.tsx". */
  filename?: string
  /** What the code is colored as, like CodeBlock: ts, tsx, js, jsx, json, css, html and bash. Others show plain. */
  language?: string
  /** Colors the code by its language. On by default; false shows it plain. */
  highlight?: boolean
  /**
   * Split: before on the left, after on the right. Unified: one column, removed lines above the added ones. Below
   * 640px wide, split shows as unified and the switch hides.
   */
  view?: DiffView
  /** The view shown first when it isn't controlled. Split by default. */
  defaultView?: DiffView
  onViewChange?: (view: DiffView) => void
  /** The Split / Unified switch in the header. On by default. */
  viewToggle?: boolean
  /** Numbers each line, on both sides. On by default. */
  lineNumbers?: boolean
  /** Marks the words that changed inside a changed line. On by default. */
  wordDiff?: boolean
  /** Unchanged lines kept around each change; longer unchanged runs fold behind a button. Infinity shows them all. */
  context?: number
  /** Long lines wrap in the unified view instead of scrolling sideways. The split view always wraps. */
  wrap?: boolean
  /** The count of added and removed lines in the header. On by default. */
  stats?: boolean
  /** Your own buttons at the end of the header, e.g. Accept and Reject. */
  actions?: React.ReactNode
  /** Scrolls past this height, in pixels or any CSS length. */
  maxHeight?: number | string
  classNames?: { header?: string; body?: string; line?: string }
}

type EqualLine = { oldNo: number; newNo: number; text: string }

type Item =
  | { kind: "equal"; line: EqualLine }
  | { kind: "fold"; id: string; lines: EqualLine[] }
  | { kind: "change"; dels: DiffLine[]; adds: DiffLine[] }

// How each kind of line is drawn. Every class is written out in full so Tailwind finds it.
const tones = {
  add: {
    row: "bg-success/10",
    gutter: "bg-success/15 text-success-text/80",
    marker: "text-success-text",
    mark: "rounded-xs bg-success/25",
    sign: "+",
  },
  del: {
    row: "bg-destructive/10",
    gutter: "bg-destructive/15 text-destructive-text/80",
    marker: "text-destructive-text",
    mark: "rounded-xs bg-destructive/25",
    sign: "−",
  },
  equal: { row: "", gutter: "text-muted-foreground/70", marker: "", mark: "", sign: "" },
} as const

type Tone = keyof typeof tones

/** The tokens covering characters [start, end) of a line, cut at the edges. */
function sliceTokens(tokens: CodeToken[], start: number, end: number) {
  const pieces: React.ReactNode[] = []
  let pos = 0
  for (const token of tokens) {
    const tokenEnd = pos + token.text.length
    if (tokenEnd > start && pos < end) {
      const text = token.text.slice(Math.max(0, start - pos), Math.min(token.text.length, end - pos))
      pieces.push(
        token.kind ? (
          <span key={pos} className={codeTokenColors[token.kind]}>
            {text}
          </span>
        ) : (
          text
        )
      )
    }
    pos = tokenEnd
    if (pos >= end) break
  }
  return pieces
}

/** A line's text: colored by its language, with its changed words marked. */
function LineText({ text, tokens, ranges, tone }: { text: string; tokens?: CodeToken[]; ranges?: DiffRange[]; tone: Tone }) {
  if (!text) return " "
  const all = tokens?.length ? tokens : [{ text }]
  if (!ranges?.length) return <>{sliceTokens(all, 0, text.length)}</>
  // Plain and marked runs in turn; a mark wraps the tokens inside it, so it reads as one piece.
  const runs: React.ReactNode[] = []
  let pos = 0
  for (const [start, end] of ranges) {
    if (start > pos) runs.push(<React.Fragment key={`p${pos}`}>{sliceTokens(all, pos, start)}</React.Fragment>)
    runs.push(
      <span key={`m${start}`} className={tones[tone].mark}>
        {sliceTokens(all, start, end)}
      </span>
    )
    pos = end
  }
  if (pos < text.length) runs.push(<React.Fragment key={`p${pos}`}>{sliceTokens(all, pos, text.length)}</React.Fragment>)
  return <>{runs}</>
}

/**
 * What changed between two texts, in one tag: `<DiffViewer oldValue={before} newValue={after} filename="app.tsx" />`.
 * Split or unified, changed words marked inside changed lines, long unchanged runs folded, the code colored by its
 * language (like CodeBlock), and a count of added and removed lines. For an AI's suggested edit, a record's history,
 * a config change, a document's revision.
 */
function DiffViewer({
  oldValue,
  newValue,
  filename,
  language,
  highlight = true,
  view: viewProp,
  defaultView = "split",
  onViewChange,
  viewToggle = true,
  lineNumbers = true,
  wordDiff = true,
  context = 3,
  wrap = false,
  stats = true,
  actions,
  maxHeight,
  className,
  classNames,
  ...props
}: DiffViewerProps) {
  const { t } = useLocale()
  const rootRef = React.useRef<HTMLDivElement>(null)
  const bodyRef = React.useRef<HTMLDivElement>(null)
  const [ownView, setOwnView] = React.useState<DiffView>(defaultView)
  const chosenView = viewProp ?? ownView
  const [narrow, setNarrow] = React.useState(false)
  const view: DiffView = narrow ? "unified" : chosenView
  const [opened, setOpened] = React.useState<Set<string>>(() => new Set())

  // Too narrow for two columns: show one.
  React.useLayoutEffect(() => {
    const root = rootRef.current
    if (!root) return
    const observer = new ResizeObserver(([entry]) => setNarrow((entry?.contentRect.width ?? 1000) < 640))
    observer.observe(root)
    return () => observer.disconnect()
  }, [])

  const segments = React.useMemo(() => diffLines(oldValue, newValue, { words: wordDiff }), [oldValue, newValue, wordDiff])
  const colors = React.useMemo(
    () => (highlight ? { old: tokenizeLines(oldValue.replace(/\r\n?/g, "\n"), language), new: tokenizeLines(newValue.replace(/\r\n?/g, "\n"), language) } : null),
    [highlight, oldValue, newValue, language]
  )

  const { items, added, removed } = React.useMemo(() => {
    const items: Item[] = []
    let added = 0
    let removed = 0
    segments.forEach((segment, index) => {
      if (segment.kind === "change") {
        added += segment.adds.length
        removed += segment.dels.length
        items.push(segment)
        return
      }
      const lines = segment.lines
      const head = index === 0 ? 0 : context
      const tail = index === segments.length - 1 ? 0 : context
      // Folding fewer than two lines would hide one line behind a button just as tall.
      if (segments.length > 1 && lines.length - head - tail >= 2) {
        lines.slice(0, head).forEach((line) => items.push({ kind: "equal", line }))
        const hidden = lines.slice(head, lines.length - tail)
        items.push({ kind: "fold", id: `${hidden[0]!.oldNo}`, lines: hidden })
        lines.slice(lines.length - tail).forEach((line) => items.push({ kind: "equal", line }))
      } else {
        lines.forEach((line) => items.push({ kind: "equal", line }))
      }
    })
    return { items, added, removed }
  }, [segments, context])

  const unchanged = added === 0 && removed === 0
  const digits = Math.max(2, String(Math.max(oldValue.split("\n").length, newValue.split("\n").length)).length)
  const gutterWidth = `calc(${digits}ch + 1rem)`
  const scrolls = view === "unified" && !wrap

  const switching = React.useRef(0)

  // The old view fades out, then the new one fades in while the diff glides to its new height; the header stays still.
  // Crossfading the two at once would lay two different layouts of the same code over each other.
  async function changeView(next: string) {
    const apply = () => {
      if (viewProp === undefined) setOwnView(next as DiffView)
      onViewChange?.(next as DiffView)
    }
    const body = bodyRef.current
    if (!body || reducedMotion()) return apply()
    const run = ++switching.current
    const root = getComputedStyle(document.documentElement)
    const fast = cssDuration("--duration-fast", 150)
    const standard = cssDuration("--duration-standard", 250)
    const from = body.offsetHeight
    body.getAnimations().forEach((animation) => animation.cancel())
    const out = body.animate([{ opacity: 1 }, { opacity: 0 }], { duration: fast, easing: root.getPropertyValue("--ease-exit").trim() || "ease-in", fill: "forwards" })
    await out.finished.catch(() => {})
    if (run !== switching.current) return
    flushSync(apply)
    const to = body.offsetHeight
    const easing = root.getPropertyValue("--ease-standard").trim() || "ease"
    body.animate([{ height: `${from}px` }, { height: `${to}px` }], { duration: standard, easing })
    body.animate([{ opacity: 0 }, { opacity: 1 }], { duration: standard, easing })
    out.cancel()
  }

  function openFold(id: string) {
    setOpened((current) => new Set(current).add(id))
    // The button folds away under the lines it showed; keep the keyboard in the diff.
    bodyRef.current?.focus({ preventScroll: true })
  }

  const gutter = (no: number | undefined, tone: Tone) =>
    lineNumbers && (
      <span aria-hidden style={{ width: gutterWidth }} className={cn("shrink-0 px-2 text-end tabular-nums select-none", tones[tone].gutter)}>
        {no ?? ""}
      </span>
    )

  const marker = (tone: Tone) => (
    <span aria-hidden className={cn("w-5 shrink-0 text-center select-none", tones[tone].marker)}>
      {tones[tone].sign}
    </span>
  )

  const text = (line: { text: string; ranges?: DiffRange[] }, no: number, side: "old" | "new", tone: Tone) => {
    const content = <LineText text={line.text} tokens={colors?.[side]?.[no - 1]} ranges={line.ranges} tone={tone} />
    const lineClass = cn("min-w-0 flex-1 pe-4 no-underline", (view === "split" || wrap) && "break-words whitespace-pre-wrap")
    if (tone === "del")
      return (
        <del className={lineClass}>
          <span className="sr-only">{t("diffRemovedLine")} </span>
          {content}
        </del>
      )
    if (tone === "add")
      return (
        <ins className={lineClass}>
          <span className="sr-only">{t("diffAddedLine")} </span>
          {content}
        </ins>
      )
    return <span className={lineClass}>{content}</span>
  }

  const rowClass = (tone: Tone) => cn("flex", tones[tone].row, classNames?.line)

  function unifiedEqual(line: EqualLine) {
    return (
      <div key={`e${line.oldNo}`} className={rowClass("equal")}>
        {gutter(line.oldNo, "equal")}
        {gutter(line.newNo, "equal")}
        {marker("equal")}
        {text(line, line.oldNo, "old", "equal")}
      </div>
    )
  }

  function splitEqual(line: EqualLine) {
    return (
      <div key={`e${line.oldNo}`} className="flex">
        <div className={cn(rowClass("equal"), "min-w-0 flex-1 basis-0")}>
          {gutter(line.oldNo, "equal")}
          {marker("equal")}
          {text(line, line.oldNo, "old", "equal")}
        </div>
        <div className={cn(rowClass("equal"), "min-w-0 flex-1 basis-0 border-s")}>
          {gutter(line.newNo, "equal")}
          {marker("equal")}
          {text(line, line.newNo, "new", "equal")}
        </div>
      </div>
    )
  }

  function changeRows(item: Extract<Item, { kind: "change" }>) {
    if (view === "unified") {
      return [
        ...item.dels.map((line) => (
          <div key={`d${line.no}`} className={rowClass("del")}>
            {gutter(line.no, "del")}
            {gutter(undefined, "del")}
            {marker("del")}
            {text(line, line.no, "old", "del")}
          </div>
        )),
        ...item.adds.map((line) => (
          <div key={`a${line.no}`} className={rowClass("add")}>
            {gutter(undefined, "add")}
            {gutter(line.no, "add")}
            {marker("add")}
            {text(line, line.no, "new", "add")}
          </div>
        )),
      ]
    }
    // Side by side: the n-th removed line beside the n-th added one; a side with nothing left stays empty.
    return Array.from({ length: Math.max(item.dels.length, item.adds.length) }, (_, i) => {
      const del = item.dels[i]
      const add = item.adds[i]
      return (
        <div key={`c${del?.no ?? "-"}:${add?.no ?? "-"}`} className="flex">
          {del ? (
            <div className={cn(rowClass("del"), "min-w-0 flex-1 basis-0")}>
              {gutter(del.no, "del")}
              {marker("del")}
              {text(del, del.no, "old", "del")}
            </div>
          ) : (
            <div aria-hidden className="min-w-0 flex-1 basis-0 bg-muted/60" />
          )}
          {add ? (
            <div className={cn(rowClass("add"), "min-w-0 flex-1 basis-0 border-s")}>
              {gutter(add.no, "add")}
              {marker("add")}
              {text(add, add.no, "new", "add")}
            </div>
          ) : (
            <div aria-hidden className="min-w-0 flex-1 basis-0 border-s bg-muted/60" />
          )}
        </div>
      )
    })
  }

  const equalRow = view === "unified" ? unifiedEqual : splitEqual
  const hasHeader = Boolean(filename || stats || (viewToggle && !narrow) || actions)

  return (
    <div
      ref={rootRef}
      data-slot="diff-viewer"
      data-view={view}
      className={cn("min-w-0 overflow-hidden rounded-lg border bg-muted/40 text-sm", className)}
      {...props}
    >
      {hasHeader && (
        <div className={cn("flex h-10 items-center gap-2 border-b bg-muted/40 ps-3 pe-1", classNames?.header)}>
          {/* File names and counts read left to right on Arabic pages too. */}
          {filename && (
            <span dir="ltr" className="min-w-0 truncate font-mono text-xs text-muted-foreground">
              {filename}
            </span>
          )}
          {stats && !unchanged && (
            <span dir="ltr" className="flex shrink-0 items-center gap-1.5 font-mono text-xs tabular-nums">
              <span aria-hidden className="text-success-text">
                +<CountTo value={added} />
              </span>
              <span aria-hidden className="text-destructive-text">
                −<CountTo value={removed} />
              </span>
              <span className="sr-only">
                {t("diffAdded", { count: added })}, {t("diffRemoved", { count: removed })}
              </span>
            </span>
          )}
          <span className="ms-auto flex shrink-0 items-center gap-1">
            {viewToggle && !narrow && !unchanged && (
              <SegmentedControl
                aria-label={t("diffView")}
                value={chosenView}
                onValueChange={changeView}
                options={[
                  { value: "split", label: t("diffSplit") },
                  { value: "unified", label: t("diffUnified") },
                ]}
                classNames={{ group: "h-8", item: "px-2.5 text-xs" }}
              />
            )}
            {/* Buttons are a size below the switch: a little more room at the end keeps the gaps around them even. */}
            {actions && <span className="flex items-center gap-1 pe-0.5">{actions}</span>}
          </span>
        </div>
      )}
      <div
        ref={bodyRef}
        role="region"
        aria-label={filename ?? t("diffChanges")}
        tabIndex={0}
        dir="ltr"
        style={{ maxHeight: typeof maxHeight === "number" ? `${maxHeight}px` : maxHeight }}
        className={cn(
          "overflow-auto font-mono text-[13px] leading-6 outline-none focus-visible:ring-2 focus-visible:ring-ring/50 focus-visible:ring-inset",
          scrolls ? "whitespace-pre" : "",
          classNames?.body
        )}
      >
        {unchanged ? (
          <p className="px-4 py-6 text-center font-sans text-sm text-muted-foreground">{t("diffNoChanges")}</p>
        ) : (
          <div className={cn("grid py-1", scrolls ? "min-w-max" : "min-w-0")}>
            {items.map((item) =>
              item.kind === "equal" ? (
                equalRow(item.line)
              ) : item.kind === "change" ? (
                changeRows(item)
              ) : (
                <Fold key={`f${item.id}`} count={item.lines.length} open={opened.has(item.id)} onOpen={() => openFold(item.id)}>
                  {item.lines.map(equalRow)}
                </Fold>
              )
            )}
          </div>
        )}
      </div>
    </div>
  )
}

/** Unchanged lines behind a button; once shown, they grow open in its place while the button folds away. */
function Fold({ count, open, onOpen, children }: { count: number; open: boolean; onOpen: () => void; children: React.ReactNode }) {
  const { t } = useLocale()
  const motion = "grid transition-[grid-template-rows,opacity] duration-(--duration-considered) ease-standard motion-reduce:transition-none"
  return (
    <div data-slot="diff-fold">
      <div className={cn(motion, open ? "grid-rows-[0fr] opacity-0" : "grid-rows-[1fr] opacity-100")} inert={open}>
        <div className="min-h-0 overflow-hidden">
          <button
            type="button"
            onClick={onOpen}
            className="my-1 flex h-8 w-full items-center bg-muted/70 font-sans text-xs text-muted-foreground outline-none transition-colors hover:bg-muted hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring/50 focus-visible:ring-inset"
          >
            {/* Stays in view when a long line makes the diff scroll sideways. */}
            <span className="sticky start-0 flex items-center gap-2 px-4">
              <UnfoldVerticalIcon aria-hidden className="size-3.5" />
              {t("diffShowUnchanged", { count })}
            </span>
          </button>
        </div>
      </div>
      <div className={cn(motion, open ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0")} inert={!open}>
        <div className="min-h-0 overflow-hidden">{open && children}</div>
      </div>
    </div>
  )
}

export { DiffViewer, type DiffViewerProps, type DiffView }
