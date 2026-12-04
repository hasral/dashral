"use client"

import * as React from "react"
import { createPortal } from "react-dom"
import { XIcon } from "lucide-react"

import { cn } from "../lib/utils"
import { useLocale } from "../lib/locale"
import { cssDuration, reducedMotion } from "../lib/motion"
import { usePortalContainer } from "../lib/portal"
import { Button } from "./button"

type TourTarget = string | React.RefObject<HTMLElement | null> | (() => HTMLElement | null)

type TourStep = {
  /**
   * What the step points at: a CSS selector ("#search", "[data-tour=export]"), a ref, or a function returning the
   * element. Leave it out, or point at nothing on the page, for a step in the middle of the screen (a welcome or a
   * last word).
   */
  target?: TourTarget
  title: React.ReactNode
  description?: React.ReactNode
  /** A picture or anything else above the title. */
  media?: React.ReactNode
  /** Which side of the target the card sits on; it moves to another side when there isn't room. */
  side?: "top" | "right" | "bottom" | "left"
  /** How the card lines up with the target along that side. */
  align?: "start" | "center" | "end"
}

type ProductTourProps = {
  steps: TourStep[]
  /** What starts the tour, e.g. a button; it must take a ref and focus. Or open it yourself with `open`. */
  trigger?: React.ReactElement<{ onClick?: React.MouseEventHandler }>
  /** Whether the tour is showing, controlled. */
  open?: boolean
  defaultOpen?: boolean
  onOpenChange?: (open: boolean) => void
  /** The step showing (zero-based), controlled. */
  step?: number
  defaultStep?: number
  onStepChange?: (step: number) => void
  /** Called when the last step's Done is pressed (closing early with × or Escape doesn't count). */
  onFinish?: () => void
  /** Room in pixels between the target and the edge of its spotlight. */
  padding?: number
  /** The card's classes, e.g. a width. */
  className?: string
  classNames?: { card?: string; spotlight?: string }
}

type Box = { x: number; y: number; width: number; height: number }

// Room kept between the card and the screen's edges, and between the card and its spotlight.
const MARGIN = 12
const GAP = 12

function resolve(target: TourTarget | undefined): HTMLElement | null {
  if (!target || typeof document === "undefined") return null
  if (typeof target === "string") return document.querySelector<HTMLElement>(target)
  if (typeof target === "function") return target()
  return target.current
}

/** Where the card goes: the asked side if it fits, else its opposite, else the roomiest; along it, the asked line-up kept on screen. */
function placeCard(hole: Box | null, card: { width: number; height: number }, step: TourStep, rtl: boolean) {
  const vw = window.innerWidth
  const vh = window.innerHeight
  const clampX = (x: number) => Math.max(MARGIN, Math.min(x, vw - card.width - MARGIN))
  const clampY = (y: number) => Math.max(MARGIN, Math.min(y, vh - card.height - MARGIN))
  if (!hole) return { x: clampX((vw - card.width) / 2), y: clampY((vh - card.height) / 2) }

  const room = {
    top: hole.y - GAP - MARGIN,
    bottom: vh - (hole.y + hole.height) - GAP - MARGIN,
    left: hole.x - GAP - MARGIN,
    right: vw - (hole.x + hole.width) - GAP - MARGIN,
  }
  const fits = (side: keyof typeof room) => room[side] >= (side === "top" || side === "bottom" ? card.height : card.width)
  const asked = step.side ?? "bottom"
  const opposite = ({ top: "bottom", bottom: "top", left: "right", right: "left" } as const)[asked]
  const side =
    [asked, opposite, "bottom", "top", "right", "left"].find((s) => fits(s as keyof typeof room)) ??
    (room.bottom >= room.top ? "bottom" : "top")

  const align = step.align ?? "center"
  if (side === "top" || side === "bottom") {
    const start = rtl ? hole.x + hole.width - card.width : hole.x
    const end = rtl ? hole.x : hole.x + hole.width - card.width
    const x = align === "center" ? hole.x + (hole.width - card.width) / 2 : align === "start" ? start : end
    const y = side === "bottom" ? hole.y + hole.height + GAP : hole.y - GAP - card.height
    return { x: clampX(x), y: clampY(y) }
  }
  const y = align === "center" ? hole.y + (hole.height - card.height) / 2 : align === "start" ? hole.y : hole.y + hole.height - card.height
  const x = side === "right" ? hole.x + hole.width + GAP : hole.x - GAP - card.width
  return { x: clampX(x), y: clampY(y) }
}

const focusable = 'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'

/**
 * A guided tour in one tag: each step dims the page around one element, lights it up and explains it in a card beside
 * it. The spotlight and the card glide from step to step.
 */
function ProductTour({
  steps,
  trigger,
  open: openProp,
  defaultOpen = false,
  onOpenChange,
  step: stepProp,
  defaultStep = 0,
  onStepChange,
  onFinish,
  padding = 6,
  className,
  classNames,
}: ProductTourProps) {
  const { t, dir } = useLocale()
  const portalContainer = usePortalContainer()
  const [openState, setOpenState] = React.useState(defaultOpen)
  const [stepState, setStepState] = React.useState(defaultStep)
  const open = openProp ?? openState
  const index = Math.max(0, Math.min(stepProp ?? stepState, steps.length - 1))
  const current = steps[index]
  const last = index === steps.length - 1

  // Mounted from opening until the closing fade has played.
  const [mounted, setMounted] = React.useState(open)
  const [closing, setClosing] = React.useState(false)
  // The step whose words are fading out while the new ones come in.
  const [leaving, setLeaving] = React.useState<number | null>(null)
  const shownIndex = React.useRef(index)

  const card = React.useRef<HTMLDivElement>(null)
  const body = React.useRef<HTMLDivElement>(null)
  const content = React.useRef<HTMLDivElement>(null)
  const spotlight = React.useRef<HTMLDivElement>(null)
  const returnFocus = React.useRef<HTMLElement | null>(null)
  // While a step change glides, positions move on a transition; the rest of the time (scrolling, resizing) they follow at once.
  const gliding = React.useRef(false)
  const glideTimer = React.useRef<number>(undefined)
  const [bodyHeight, setBodyHeight] = React.useState<number | null>(null)
  const titleId = React.useId()
  const descriptionId = React.useId()

  function setOpen(next: boolean) {
    if (openProp === undefined) setOpenState(next)
    onOpenChange?.(next)
  }
  function go(next: number) {
    if (next < 0 || next >= steps.length) return
    if (stepProp === undefined) setStepState(next)
    onStepChange?.(next)
  }
  function finish() {
    setOpen(false)
    onFinish?.()
  }

  // Opening and closing: stay mounted through the fade out, and give focus back to where it was.
  React.useEffect(() => {
    if (open) {
      returnFocus.current = document.activeElement as HTMLElement | null
      setClosing(false)
      setMounted(true)
      return
    }
    if (!mounted) return
    setClosing(true)
    const timer = window.setTimeout(() => {
      setMounted(false)
      setClosing(false)
      setLeaving(null)
      const back = returnFocus.current
      if (back && back.isConnected) back.focus({ preventScroll: true })
    }, reducedMotion() ? 0 : cssDuration("--duration-standard", 240))
    return () => window.clearTimeout(timer)
    // Only when open changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open])

  // Put the spotlight round the target and the card beside it.
  const place = React.useCallback(() => {
    const cardNode = card.current
    const light = spotlight.current
    if (!cardNode || !light || !current) return
    const target = resolve(current.target)
    const r = target?.getBoundingClientRect()
    const hole = r && (r.width > 0 || r.height > 0) ? { x: r.x - padding, y: r.y - padding, width: r.width + padding * 2, height: r.height + padding * 2 } : null

    const glide = gliding.current && !reducedMotion()
    light.dataset.glide = glide ? "true" : "false"
    cardNode.dataset.glide = glide ? "true" : "false"
    // No target: the hole closes to a point in the middle, so the whole page is dimmed.
    const box = hole ?? { x: window.innerWidth / 2, y: window.innerHeight / 2, width: 0, height: 0 }
    light.style.left = `${box.x}px`
    light.style.top = `${box.y}px`
    light.style.width = `${box.width}px`
    light.style.height = `${box.height}px`
    light.dataset.empty = hole ? "false" : "true"
    // Its corners sit round the target's (the target's radius plus the padding); a square target gets the theme's.
    const corner = target ? parseFloat(getComputedStyle(target).borderTopLeftRadius) : NaN
    light.style.borderRadius = corner > 0 ? `${corner + padding}px` : ""

    // The card's height once its words have grown or shrunk to the new step's.
    const height = cardNode.offsetHeight - (body.current?.offsetHeight ?? 0) + (content.current?.offsetHeight ?? 0)
    const { x, y } = placeCard(hole, { width: cardNode.offsetWidth, height }, current, dir === "rtl")
    cardNode.style.left = `${x}px`
    cardNode.style.top = `${y}px`
  }, [current, padding, dir])

  // A new step: bring its target into view, then glide there; the old words fade out as the new ones come in.
  React.useLayoutEffect(() => {
    if (!mounted) return
    const previous = shownIndex.current
    shownIndex.current = index
    const changed = previous !== index
    const still = reducedMotion()
    if (changed && !still) setLeaving(previous)
    gliding.current = changed
    window.clearTimeout(glideTimer.current)
    const duration = cssDuration("--duration-considered", 480)
    glideTimer.current = window.setTimeout(() => {
      gliding.current = false
      setLeaving(null)
    }, duration + 40)

    const target = resolve(current?.target)
    if (target) {
      const r = target.getBoundingClientRect()
      const outside = r.top < MARGIN || r.bottom > window.innerHeight - MARGIN || r.left < 0 || r.right > window.innerWidth
      if (outside) target.scrollIntoView({ block: "center", inline: "nearest", behavior: still ? "auto" : "smooth" })
    }
    place()
  }, [index, mounted, current, place])

  // Follow the page as it scrolls or resizes, and the target as it changes size.
  React.useEffect(() => {
    if (!mounted) return
    let frame = 0
    const update = () => {
      cancelAnimationFrame(frame)
      frame = requestAnimationFrame(place)
    }
    window.addEventListener("scroll", update, true)
    window.addEventListener("resize", update)
    const observer = new ResizeObserver(update)
    const target = resolve(current?.target)
    if (target) observer.observe(target)
    if (content.current) observer.observe(content.current)
    return () => {
      cancelAnimationFrame(frame)
      window.removeEventListener("scroll", update, true)
      window.removeEventListener("resize", update)
      observer.disconnect()
    }
  }, [mounted, current, place])

  // The words' height, for the card to grow or shrink to it.
  React.useLayoutEffect(() => {
    const node = content.current
    if (!node) return
    setBodyHeight(node.offsetHeight)
    const observer = new ResizeObserver(() => setBodyHeight(node.offsetHeight))
    observer.observe(node)
    return () => observer.disconnect()
  }, [mounted, index])

  // Focus the card as it opens, so the first step is read out.
  React.useEffect(() => {
    if (mounted && !closing) card.current?.focus({ preventScroll: true })
  }, [mounted, closing])

  // Keys anywhere while it shows: Escape closes, the arrows step (mirrored right to left).
  React.useEffect(() => {
    if (!mounted || closing) return
    const onKey = (event: KeyboardEvent) => {
      if (event.defaultPrevented) return
      if (event.key === "Escape") {
        event.preventDefault()
        setOpen(false)
        return
      }
      const typing = event.target instanceof HTMLElement && event.target.closest("input, textarea, select, [contenteditable=true]")
      if (typing) return
      const forward = dir === "rtl" ? "ArrowLeft" : "ArrowRight"
      const backward = dir === "rtl" ? "ArrowRight" : "ArrowLeft"
      if (event.key === forward && !last) {
        event.preventDefault()
        go(index + 1)
      } else if (event.key === backward && index > 0) {
        event.preventDefault()
        go(index - 1)
      }
    }
    document.addEventListener("keydown", onKey)
    return () => document.removeEventListener("keydown", onKey)
  })

  // Focus stays in the card: Tab wraps round its buttons. A button that goes away (Back on the first step) hands
  // focus to Next.
  React.useEffect(() => {
    const node = card.current
    if (!node || !mounted) return
    if (!node.contains(document.activeElement)) node.querySelector<HTMLElement>("[data-tour-next]")?.focus({ preventScroll: true })
  }, [index, mounted])

  function onCardKeyDown(event: React.KeyboardEvent<HTMLDivElement>) {
    if (event.key !== "Tab") return
    const items = Array.from(card.current?.querySelectorAll<HTMLElement>(focusable) ?? []).filter(
      (el) => !el.closest("[data-tour-leaving]")
    )
    if (!items.length) return
    const first = items[0]!
    const lastItem = items[items.length - 1]!
    if (event.shiftKey && (document.activeElement === first || document.activeElement === card.current)) {
      event.preventDefault()
      lastItem.focus()
    } else if (!event.shiftKey && document.activeElement === lastItem) {
      event.preventDefault()
      first.focus()
    }
  }

  const triggerElement =
    trigger &&
    React.cloneElement(trigger, {
      onClick: (event: React.MouseEvent) => {
        trigger.props.onClick?.(event)
        if (event.defaultPrevented) return
        if (stepProp === undefined) setStepState(0)
        else onStepChange?.(0)
        setOpen(true)
      },
    })

  const renderWords = (step: TourStep, ids: boolean) => (
    <>
      {step.media && <div className="mb-3 overflow-hidden rounded-md [&_img]:w-full">{step.media}</div>}
      <h2 id={ids ? titleId : undefined} className="pe-8 text-base leading-snug font-semibold">
        {step.title}
      </h2>
      {step.description && (
        <div id={ids ? descriptionId : undefined} className="mt-1.5 text-sm text-muted-foreground">
          {step.description}
        </div>
      )}
    </>
  )

  const leavingStep = leaving !== null ? steps[leaving] : undefined

  return (
    <>
      {triggerElement}
      {mounted &&
        current &&
        createPortal(
          <div data-slot="product-tour" dir={dir}>
            {/* Catches clicks on the page while the tour shows; the dimming is the spotlight's shadow. */}
            <div aria-hidden className="fixed inset-0 z-50" />
            <div
              ref={spotlight}
              aria-hidden
              data-slot="product-tour-spotlight"
              className={cn(
                "pointer-events-none fixed z-50 rounded-lg shadow-[0_0_0_9999px_rgb(0_0_0/0.5)] outline-2 outline-white/70 dark:outline-white/40",
                "data-[glide=true]:transition-[left,top,width,height,border-radius] data-[glide=true]:duration-(--duration-considered) data-[glide=true]:ease-standard",
                "data-[empty=true]:outline-transparent",
                closing
                  ? "animate-out fade-out-0 fill-mode-forwards duration-(--duration-standard)"
                  : "animate-in fade-in-0 duration-(--duration-standard)",
                classNames?.spotlight
              )}
            />
            <div
              ref={card}
              role="dialog"
              aria-modal="true"
              aria-labelledby={titleId}
              aria-describedby={current.description ? descriptionId : undefined}
              tabIndex={-1}
              onKeyDown={onCardKeyDown}
              data-slot="product-tour-card"
              className={cn(
                "fixed z-50 w-80 max-w-[calc(100vw-24px)] rounded-xl border bg-popover p-4 text-popover-foreground shadow-lg outline-none",
                "data-[glide=true]:transition-[left,top] data-[glide=true]:duration-(--duration-considered) data-[glide=true]:ease-standard",
                closing
                  ? "animate-out fade-out-0 zoom-out-95 fill-mode-forwards duration-(--duration-fast)"
                  : "animate-in fade-in-0 zoom-in-95",
                className,
                classNames?.card
              )}
            >
              <Button
                variant="ghost"
                size="icon-sm"
                className="absolute end-2.5 top-2.5 text-muted-foreground"
                aria-label={t("close")}
                onClick={() => setOpen(false)}
              >
                <XIcon />
              </Button>

              {/* The words: the old step's fade out on top while the new step's fade in, and the card's height glides between them. */}
              <div
                ref={body}
                className="relative transition-[height] duration-(--duration-considered) ease-standard motion-reduce:transition-none"
                style={{ height: bodyHeight ?? undefined }}
              >
                <div
                  key={index}
                  ref={content}
                  className={cn(leaving !== null && "animate-in fade-in-0 fill-mode-both delay-100 duration-(--duration-standard)")}
                >
                  {renderWords(current, true)}
                </div>
                {leavingStep && (
                  <div
                    key={`leaving-${leaving}`}
                    data-tour-leaving
                    aria-hidden
                    inert
                    className="absolute inset-x-0 top-0 animate-out fade-out-0 fill-mode-forwards duration-(--duration-fast)"
                  >
                    {renderWords(leavingStep, false)}
                  </div>
                )}
              </div>

              <div className="mt-4 flex items-center gap-2">
                {steps.length > 1 && (
                  <div aria-hidden className="flex items-center gap-1.5">
                    {steps.map((_, i) => (
                      <span
                        key={i}
                        className={cn(
                          "h-1.5 rounded-full transition-[width,background-color] duration-(--duration-considered) ease-standard motion-reduce:transition-none",
                          i === index ? "w-4 bg-primary" : "w-1.5 bg-foreground/15"
                        )}
                      />
                    ))}
                  </div>
                )}
                <span className="sr-only" aria-live="polite">
                  {t("tourStep", { index: index + 1, total: steps.length })}
                </span>
                <div className="ms-auto flex items-center gap-2">
                  {index > 0 && (
                    <Button variant="outline" size="sm" onClick={() => go(index - 1)}>
                      {t("back")}
                    </Button>
                  )}
                  <Button size="sm" data-tour-next onClick={() => (last ? finish() : go(index + 1))}>
                    {last ? t("done") : t("next")}
                  </Button>
                </div>
              </div>
            </div>
          </div>,
          portalContainer ?? document.body
        )}
    </>
  )
}

export { ProductTour, type ProductTourProps, type TourStep, type TourTarget }
