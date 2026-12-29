"use client"

import * as React from "react"
import { ArrowLeftIcon, ArrowRightIcon, CheckIcon, SearchIcon } from "lucide-react"

import { useLocale } from "../lib/locale"
import { cssDuration, reducedMotion } from "../lib/motion"
import { cn } from "../lib/utils"
import { Button } from "./button"
import { Checkbox } from "./checkbox"
import { FieldWrapper, splitFieldProps, useFieldControl, type FieldClassNames, type FieldControlProps, type FieldOwnProps } from "./field"
import { Input } from "./input"
import { ScrollShadow } from "./scroll-shadow"

type TransferOption =
  | string
  | {
      value: string
      /** Its name: what's shown, searched and read out. The value without one. */
      label?: string
      /** A second line under it; the search looks here too. */
      description?: string
      /** At the start: an Avatar, an icon. */
      media?: React.ReactNode
      /** Stays on the side it's on: a permission every role has. */
      disabled?: boolean
    }

type Side = "available" | "selected"

type TransferListProps = FieldOwnProps & {
  /** Everything there is to pick from: strings, or { value, label, description, media, disabled }. */
  options: TransferOption[]
  /** The values in the second list, controlled. */
  value?: string[]
  defaultValue?: string[]
  /** The new values after each move, in the options' order. */
  onValueChange?: (value: string[]) => void
  /** The two lists' names, "Available" and "Selected" without them. */
  titles?: { available?: string; selected?: string }
  /** A search field over each list. */
  searchable?: boolean
  /** The height of each list in pixels; it scrolls past it. */
  height?: number
  /** Shown in a list with nothing in it. */
  empty?: { available?: React.ReactNode; selected?: React.ReactNode }
  /** The form field's name: each picked value is sent under it, as checkboxes are. */
  name?: string
  id?: string
  disabled?: boolean
  required?: boolean
  "aria-label"?: string
  "aria-invalid"?: React.AriaAttributes["aria-invalid"]
  className?: string
  classNames?: FieldClassNames & { panel?: string; header?: string; list?: string; item?: string; controls?: string }
}

type Item = { value: string; label: string; description?: string; media?: React.ReactNode; disabled?: boolean }

/** What a move looked like before it: where every row was, and a copy of each one leaving that was in view. */
type Flight = { rows: Map<string, DOMRect>; copies: Map<string, HTMLElement>; moved: Set<string>; to: Side }

/** More than this many at once and the rest simply appear: a crowd in the air is noise. */
const maxFlying = 12

/**
 * Two lists side by side to move things between: the permissions a role has, the people on a project, the columns in
 * a report. Tick rows and send them across with the arrow between the lists, or double-click one; each travels to its
 * place in the other list while the rest close up. From the keyboard the arrow keys walk a list, Space ticks and Enter
 * sends. Where it's narrow (a phone, a dialog) the lists stack. The value is what's in the second one, in the options'
 * order.
 */
function TransferList(props: TransferListProps) {
  const [field, control] = splitFieldProps(props)
  return (
    <FieldWrapper {...field} group>
      <TransferListControl {...control} />
    </FieldWrapper>
  )
}

function TransferListControl({
  options,
  value,
  defaultValue = [],
  onValueChange,
  titles,
  searchable = false,
  height = 240,
  empty,
  name,
  className,
  classNames,
  "aria-label": ariaLabel,
  ...rest
}: Omit<TransferListProps, keyof FieldOwnProps>) {
  const { t } = useLocale()
  const { id, disabled, ...aria } = useFieldControl<FieldControlProps>({
    id: rest.id,
    disabled: rest.disabled,
    required: rest.required,
    "aria-invalid": rest["aria-invalid"],
  })
  const [internal, setInternal] = React.useState(defaultValue)
  const [ticked, setTicked] = React.useState<ReadonlySet<string>>(new Set())
  const [query, setQuery] = React.useState<Record<Side, string>>({ available: "", selected: "" })
  const [said, setSaid] = React.useState("")
  const root = React.useRef<HTMLDivElement>(null)
  const air = React.useRef<HTMLDivElement>(null)
  const flight = React.useRef<Flight | null>(null)

  const current = value ?? internal
  const items: Item[] = options.map((option) => (typeof option === "string" ? { value: option, label: option } : { ...option, label: option.label ?? option.value }))
  const picked = new Set(current)
  const lists: Record<Side, Item[]> = {
    available: items.filter((item) => !picked.has(item.value)),
    selected: items.filter((item) => picked.has(item.value)),
  }
  const names: Record<Side, string> = { available: titles?.available ?? t("transferAvailable"), selected: titles?.selected ?? t("selected") }
  const tickedIn = (side: Side) => lists[side].filter((item) => ticked.has(item.value) && !item.disabled)

  const move = (values: string[], to: Side) => {
    const from: Side = to === "selected" ? "available" : "selected"
    const moved = new Set(lists[from].filter((item) => values.includes(item.value) && !item.disabled).map((item) => item.value))
    if (!moved.size || disabled) return
    flight.current = lift(root.current, moved, to)
    const next = items.map((item) => item.value).filter((v) => (moved.has(v) ? to === "selected" : picked.has(v)))
    if (value === undefined) setInternal(next)
    onValueChange?.(next)
    setTicked(new Set([...ticked].filter((v) => !moved.has(v))))
    // What arrives is always in sight, not hidden by a search left in that list.
    setQuery({ ...query, [to]: "" })
    setSaid(t("transferMoved", { count: moved.size, list: names[to] }))
  }

  const order = lists.selected.map((item) => item.value).join("\u0000")
  React.useLayoutEffect(() => {
    const before = flight.current
    flight.current = null
    if (before && root.current && air.current) land(root.current, air.current, before)
  }, [order])

  const panel = (side: Side) => (
    <Panel
      side={side}
      title={names[side]}
      items={lists[side]}
      ticked={ticked}
      onTickedChange={setTicked}
      query={query[side]}
      onQueryChange={(text) => setQuery({ ...query, [side]: text })}
      onMove={(values) => move(values, side === "available" ? "selected" : "available")}
      searchable={searchable}
      height={height}
      empty={empty?.[side]}
      disabled={disabled}
      invalid={Boolean(aria["aria-invalid"])}
      classNames={classNames}
    />
  )
  const send = (to: Side) => {
    const from: Side = to === "selected" ? "available" : "selected"
    const count = tickedIn(from).length
    const Arrow = to === "selected" ? ArrowRightIcon : ArrowLeftIcon
    return (
      <Button
        size="icon-sm"
        // It fills in once there's something to send.
        variant={count ? "solid" : "outline"}
        aria-label={t("transferTo", { list: names[to] })}
        disabled={disabled}
        // Not `disabled`: it empties the moment it's pressed, and focus would be thrown off it.
        aria-disabled={count === 0 || undefined}
        onClick={() =>
          move(
            tickedIn(from).map((item) => item.value),
            to
          )
        }
        className="aria-disabled:cursor-default aria-disabled:text-muted-foreground aria-disabled:shadow-none aria-disabled:hover:bg-transparent"
      >
        {/* Stacked, the lists are above and below each other, so the arrows point down and up. */}
        <Arrow aria-hidden className="rotate-90 @lg:rotate-0 @lg:rtl:-scale-x-100" />
      </Button>
    )
  }

  return (
    <div
      ref={root}
      id={id}
      role="group"
      data-slot="transfer-list"
      aria-label={ariaLabel}
      aria-labelledby={ariaLabel ? undefined : aria["aria-labelledby"]}
      aria-describedby={aria["aria-describedby"]}
      className={cn("@container relative w-full min-w-0", className)}
    >
      <div className="grid gap-3 @lg:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)]">
        {panel("available")}
        <div className={cn("flex items-center justify-center gap-2 @lg:flex-col", classNames?.controls)}>
          {send("selected")}
          {send("available")}
        </div>
        {panel("selected")}
      </div>
      {/* Rows on their way from one list to the other, above both so neither clips them. */}
      <div ref={air} aria-hidden className="pointer-events-none absolute inset-0 z-10" />
      <span role="status" className="sr-only">
        {said}
      </span>
      {name && !disabled && lists.selected.map((item) => <input key={item.value} type="hidden" name={name} value={item.value} />)}
    </div>
  )
}

function Panel({
  side,
  title,
  items,
  ticked,
  onTickedChange,
  query,
  onQueryChange,
  onMove,
  searchable,
  height,
  empty,
  disabled,
  invalid,
  classNames,
}: {
  side: Side
  title: string
  items: Item[]
  ticked: ReadonlySet<string>
  onTickedChange: (ticked: ReadonlySet<string>) => void
  query: string
  onQueryChange: (query: string) => void
  onMove: (values: string[]) => void
  searchable: boolean
  height: number
  empty?: React.ReactNode
  disabled?: boolean
  invalid: boolean
  classNames?: TransferListProps["classNames"]
}) {
  const { t, locale } = useLocale()
  const uid = React.useId()
  const list = React.useRef<HTMLElement>(null)
  const [active, setActive] = React.useState<string | null>(null)
  // Where a Shift-click's or Shift-arrow's stretch starts.
  const anchor = React.useRef<string | null>(null)

  const words = query.trim().toLocaleLowerCase(locale)
  const shown = words ? items.filter((item) => `${item.label} ${item.description ?? ""}`.toLocaleLowerCase(locale).includes(words)) : items
  const free = shown.filter((item) => !item.disabled)
  const chosen = items.filter((item) => ticked.has(item.value) && !item.disabled)
  const chosenShown = free.filter((item) => ticked.has(item.value)).length
  const all = chosenShown === 0 ? false : chosenShown === free.length ? true : ("indeterminate" as const)
  const at = shown.findIndex((item) => item.value === active)
  const rowId = (value: string) => `${uid}-${items.findIndex((item) => item.value === value)}`

  const tick = (values: string[], on: boolean) => {
    const next = new Set(ticked)
    for (const value of values) {
      if (on) next.add(value)
      else next.delete(value)
    }
    onTickedChange(next)
  }
  const stretch = (to: string) => {
    const a = shown.findIndex((item) => item.value === anchor.current)
    const b = shown.findIndex((item) => item.value === to)
    if (a < 0) return [to]
    return shown
      .slice(Math.min(a, b), Math.max(a, b) + 1)
      .filter((item) => !item.disabled)
      .map((item) => item.value)
  }
  const send = (values: string[]) => {
    // The place in the list stays: whatever row comes up there is the next one.
    const going = new Set(values)
    const staying = (item: Item) => !going.has(item.value) || item.disabled
    const next = shown.slice(Math.max(at, 0)).find(staying) ?? shown.slice(0, Math.max(at, 0)).filter(staying).at(-1)
    setActive(next?.value ?? null)
    anchor.current = null
    onMove(values)
  }
  const walk = (index: number, extend: boolean) => {
    const item = shown[Math.min(Math.max(index, 0), shown.length - 1)]
    if (!item) return
    if (extend) {
      anchor.current ??= active
      tick(stretch(item.value), true)
    } else anchor.current = item.value
    setActive(item.value)
    document.getElementById(rowId(item.value))?.scrollIntoView({ block: "nearest" })
  }

  const onKeyDown = (event: React.KeyboardEvent) => {
    if (disabled) return
    const item = shown[at]
    const page = Math.max(1, Math.floor(height / 36) - 1)
    const steps: Record<string, number> = { ArrowDown: at + 1, ArrowUp: at < 0 ? shown.length - 1 : at - 1, Home: 0, End: shown.length - 1, PageDown: at + page, PageUp: at - page }
    const step = steps[event.key]
    if (step !== undefined) walk(step, event.shiftKey)
    else if (event.key === " ") {
      if (!item || item.disabled) return event.preventDefault()
      anchor.current = item.value
      tick([item.value], !ticked.has(item.value))
    } else if (event.key === "Enter") {
      // What's ticked, or the row you're on when nothing is.
      if (chosen.length) send(chosen.map((c) => c.value))
      else if (item && !item.disabled) send([item.value])
    } else if (event.key.toLowerCase() === "a" && (event.metaKey || event.ctrlKey)) {
      tick(
        free.map((f) => f.value),
        all !== true
      )
    } else return
    event.preventDefault()
  }

  return (
    <div
      data-slot="transfer-list-panel"
      data-side={side}
      className={cn("min-w-0 overflow-hidden rounded-lg border bg-card shadow-xs", invalid && "border-destructive", disabled && "opacity-50", classNames?.panel)}
    >
      <div className={cn("flex h-10 items-center gap-2.5 border-b px-3", classNames?.header)}>
        <Checkbox
          aria-label={`${title}: ${t("selectAll")}`}
          checked={all}
          disabled={disabled || free.length === 0}
          onCheckedChange={() =>
            tick(
              free.map((item) => item.value),
              all !== true
            )
          }
        />
        <span className="min-w-0 flex-1 truncate text-sm font-medium">{title}</span>
        <span className="shrink-0 text-xs text-muted-foreground tabular-nums">
          {chosen.length ? t("rowsSelected", { selected: chosen.length, total: items.length }) : new Intl.NumberFormat(locale).format(items.length)}
        </span>
      </div>
      {searchable && (
        <Input
          type="search"
          value={query}
          disabled={disabled}
          placeholder={t("search")}
          aria-label={`${title}: ${t("search")}`}
          prefix={<SearchIcon aria-hidden className="size-4" />}
          onChange={(event) => onQueryChange(event.target.value)}
          onKeyDown={(event) => {
            // Into the results; Enter here would send the form it's in.
            if (event.key !== "ArrowDown" && event.key !== "Enter") return
            event.preventDefault()
            if (!shown.length) return
            list.current?.focus()
            walk(0, false)
          }}
          className="rounded-none border-0 border-b border-border shadow-none has-focus-visible:ring-0"
        />
      )}
      <div className="relative" style={{ height }}>
        <ScrollShadow
          as="ul"
          ref={list}
          scrollbar
          size={24}
          role="listbox"
          aria-multiselectable
          aria-label={title}
          aria-disabled={disabled || undefined}
          aria-activedescendant={at >= 0 ? rowId(shown[at]!.value) : undefined}
          tabIndex={disabled ? -1 : 0}
          onFocus={() => at < 0 && setActive(shown[0]?.value ?? null)}
          onKeyDown={onKeyDown}
          className={cn("group/list h-full overscroll-contain p-1 outline-none", classNames?.list)}
        >
          {shown.map((item) => {
            const on = ticked.has(item.value) && !item.disabled
            return (
              <li
                key={item.value}
                id={rowId(item.value)}
                role="option"
                data-slot="transfer-list-item"
                data-value={item.value}
                data-active={item.value === active || undefined}
                aria-selected={on}
                aria-disabled={item.disabled || disabled || undefined}
                onClick={(event) => {
                  if (item.disabled || disabled) return
                  setActive(item.value)
                  if (event.shiftKey) return tick(stretch(item.value), true)
                  anchor.current = item.value
                  tick([item.value], !on)
                }}
                onDoubleClick={() => !item.disabled && send([item.value])}
                className={cn(
                  "flex min-h-9 cursor-default items-center gap-2.5 rounded-md px-2 py-1.5 text-sm transition-colors select-none hover:bg-accent/60 aria-disabled:opacity-50 aria-disabled:hover:bg-transparent aria-selected:bg-accent",
                  "data-active:group-focus-visible/list:ring-2 data-active:group-focus-visible/list:ring-ring/50 data-active:group-focus-visible/list:ring-inset",
                  classNames?.item
                )}
              >
                <span
                  aria-hidden
                  className={cn(
                    "flex size-4 shrink-0 items-center justify-center rounded-[4px] border border-input shadow-xs transition-colors",
                    on && "border-primary bg-primary text-primary-foreground"
                  )}
                >
                  {on && <CheckIcon className="size-3 animate-in zoom-in-50 fade-in-0 duration-(--duration-fast) motion-reduce:animate-none" />}
                </span>
                {item.media && <span className="flex shrink-0 text-muted-foreground [&_svg:not([class*='size-'])]:size-4">{item.media}</span>}
                <span className="grid min-w-0 flex-1">
                  <span className="truncate">{item.label}</span>
                  {item.description && <span className="truncate text-xs text-muted-foreground">{item.description}</span>}
                </span>
              </li>
            )
          })}
        </ScrollShadow>
        {shown.length === 0 && (
          <div className="pointer-events-none absolute inset-0 flex animate-in items-center justify-center p-4 text-center text-sm text-muted-foreground fade-in-0 duration-(--duration-considered) motion-reduce:animate-none">
            {words ? t("noMatches") : (empty ?? t("transferEmpty"))}
          </div>
        )}
      </div>
    </div>
  )
}

const rowsOf = (root: HTMLElement) => root.querySelectorAll<HTMLElement>('[data-slot="transfer-list-item"]')

/** Before a move: where every row is, and a copy of the ones leaving, as they look now. */
function lift(root: HTMLElement | null, moved: Set<string>, to: Side): Flight | null {
  if (!root || reducedMotion()) return null
  const rows = new Map<string, DOMRect>()
  const copies = new Map<string, HTMLElement>()
  for (const row of rowsOf(root)) {
    const value = row.dataset.value!
    const rect = row.getBoundingClientRect()
    rows.set(value, rect)
    if (!moved.has(value) || copies.size >= maxFlying) continue
    const box = row.parentElement!.getBoundingClientRect()
    if (rect.bottom <= box.top || rect.top >= box.bottom) continue
    const copy = row.cloneNode(true) as HTMLElement
    for (const attribute of ["id", "role", "data-slot", "data-active", "aria-selected", "aria-disabled"]) copy.removeAttribute(attribute)
    copies.set(value, copy)
  }
  return { rows, copies, moved, to }
}

/** After it: each copy travels to its row's new place, which shows once it's there; the other rows slide to theirs. */
function land(root: HTMLElement, air: HTMLElement, { rows, copies, moved, to }: Flight) {
  const timing = { duration: cssDuration("--duration-considered", 480) * 0.85, easing: "cubic-bezier(0.4, 0, 0.2, 1)" }
  const base = air.getBoundingClientRect()
  const list = root.querySelector<HTMLElement>(`[data-side="${to}"] [role="listbox"]`)
  if (!list) return
  const box = list.getBoundingClientRect()
  const arrived = [...rowsOf(list)].filter((row) => moved.has(row.dataset.value!))
  // The first to arrive is in view, where the reader is looking for it.
  const first = arrived[0]?.getBoundingClientRect()
  if (first && first.top < box.top) list.scrollTop -= box.top - first.top + 4
  else if (first && first.bottom > box.bottom) list.scrollTop += first.bottom - box.bottom + 4

  for (const row of rowsOf(root)) {
    const value = row.dataset.value!
    const before = rows.get(value)
    const after = row.getBoundingClientRect()
    if (!moved.has(value)) {
      if (before && Math.abs(before.top - after.top) > 1) row.animate([{ transform: `translateY(${before.top - after.top}px)` }, { transform: "none" }], timing)
      continue
    }
    const copy = copies.get(value)
    if (!before || !copy) {
      row.animate([{ opacity: 0 }, { opacity: 1 }], timing)
      continue
    }
    // Its place may be past the list's edge: then it goes as far as the edge and fades there.
    const top = Math.min(Math.max(after.top, box.top), box.bottom - after.height)
    const seen = Math.abs(top - after.top) < 1
    Object.assign(copy.style, { position: "absolute", left: `${before.left - base.left}px`, top: `${before.top - base.top}px`, width: `${before.width}px`, height: `${before.height}px` })
    copy.classList.add("bg-card", "shadow-md")
    air.append(copy)
    const there = `translate(${after.left - before.left}px, ${top - before.top}px)`
    const trip = copy.animate([{ transform: "none" }, { transform: there, opacity: 1, offset: 0.8 + (seen ? 0.2 : 0) }, ...(seen ? [] : [{ transform: there, opacity: 0 }])], timing)
    trip.onfinish = trip.oncancel = () => copy.remove()
    row.animate([{ opacity: 0 }, { opacity: 0 }], timing)
  }
}

export { TransferList, type TransferListProps, type TransferOption }
