"use client"

// A number whose digits move as it changes, as the motion NumberInput, Slider, Badge and the rest show their values, in
// one of two styles: "step" (the default) moves only the digits that change, each one step to its new value, calm;
// "roll" turns each digit on a wheel as far as it really travelled, softly blurred while it turns. Either way the
// number's width glides as digits come and go. OdometerProvider sets the style for everything inside it; a component's
// own `odometer` prop wins over it.

import * as React from "react"
import { AnimatePresence, animate, motion, useMotionValue, useTransform, type MotionValue } from "motion/react"

import { cn } from "@dashral/ui/lib/utils"

import { useReducedMotion } from "./reduced"
import { duration, ease, spring } from "./tokens"

/** How the digits move: "step" changes only the digits that change, one calm step each; "roll" turns them on wheels. */
export type OdometerStyle = "step" | "roll"

const OdometerContext = React.createContext<OdometerStyle>("step")

/** Sets the odometer style for every motion component inside it (a whole app, a page, a card). */
export function OdometerProvider({ odometer, children }: { odometer: OdometerStyle; children: React.ReactNode }) {
  return <OdometerContext.Provider value={odometer}>{children}</OdometerContext.Provider>
}

/** The style to use: the component's own when it has one, else the nearest OdometerProvider's, else "step". */
export function useOdometerStyle(own?: OdometerStyle) {
  const inherited = React.useContext(OdometerContext)
  return own ?? inherited
}

type Column = { key: string; count: number } | { key: string; text: string }

/**
 * The number as columns keyed by place (ones, tens, tenths…), so the ones stay the ones as it grows. A digit's count
 * is the whole number of its place units (1,284 has 128 tens), so a column knows how far it really turned.
 */
function columnsOf(value: number, format: Intl.NumberFormat): Column[] {
  const parts = format.formatToParts(value)
  const fractionDigits = parts.filter((p) => p.type === "fraction").reduce((n, p) => n + p.value.length, 0)
  // From the digits as shown, so a percent (0.45 shown as 45%) or a rounded value counts what you see.
  const scaled = Number(parts.filter((p) => p.type === "integer" || p.type === "fraction").map((p) => p.value).join("")) || 0
  let place = parts.filter((p) => p.type === "integer").reduce((n, p) => n + p.value.length, 0)
  let fraction = 0
  return parts.flatMap((part, index): Column[] => {
    if (part.type === "integer")
      return [...part.value].map(() => {
        place--
        return { key: `i${place}`, count: Math.floor(scaled / 10 ** (place + fractionDigits)) }
      })
    if (part.type === "fraction")
      return [...part.value].map(() => {
        const at = fractionDigits - 1 - fraction++
        return { key: `f${fraction}`, count: Math.floor(scaled / 10 ** at) }
      })
    return [{ key: part.type === "group" ? `g${place}` : part.type === "decimal" ? "d" : `${part.type}${index}`, text: part.value }]
  })
}

/**
 * The columns, with the number's width gliding to fit as columns come and go (9 to 10 opens a tens column): a new
 * column comes in the way the number moved, and one that's no longer needed goes out.
 */
export function Odometer({
  value,
  format,
  odometer,
  travel: stepTravel = 55,
  className,
}: {
  value: number
  format: Intl.NumberFormat
  /** "step" or "roll"; the nearest OdometerProvider's (or "step") when not given. */
  odometer?: OdometerStyle
  /** How far a step moves, in percent of the digit's height. */
  travel?: number
  className?: string
}) {
  const reduced = useReducedMotion()
  const style = useOdometerStyle(odometer)
  const roll = style === "roll"
  const [shown, setShown] = React.useState(value)
  const [rise, setRise] = React.useState(1)
  if (shown !== value) {
    setShown(value)
    setRise(value < shown ? -1 : 1)
  }

  // The visible width follows the columns' on a glide; the first measure is at once.
  const inner = React.useRef<HTMLSpanElement>(null)
  const width = useMotionValue<number | "auto">("auto")
  React.useEffect(() => {
    const node = inner.current
    if (!node) return
    const observer = new ResizeObserver(([entry]) => {
      const next = entry?.borderBoxSize[0]?.inlineSize ?? node.offsetWidth
      if (!next) return
      if (reduced || width.get() === "auto") width.jump(next)
      else animate(width, next, roll ? spring.glide : { duration: duration.considered, ease: ease.standard })
    })
    observer.observe(node)
    return () => observer.disconnect()
  }, [reduced, roll, width])

  const travel = roll ? 100 : stepTravel
  const slot = {
    enter: (dir: number) => (reduced ? { opacity: 0 } : { opacity: 0, y: `${dir * travel}%`, ...(roll && { filter: "blur(2px)" }) }),
    shown: { opacity: 1, y: 0, ...(roll && { filter: "blur(0px)" }) },
    leave: (dir: number) => (reduced ? { opacity: 0 } : { opacity: 0, y: `${dir * -travel}%`, ...(roll && { filter: "blur(2px)" }) }),
  }
  return (
    // A number's columns always run left to right, Arabic pages included: in a right-to-left row they'd be laid out
    // backwards ("100%" as "%001"). Arabic digits are written left to right inside a number too.
    <motion.span dir="ltr" className={cn("flex justify-center overflow-hidden", className)} style={{ width }}>
      <span ref={inner} className="relative flex w-max shrink-0">
        {/* popLayout lifts a leaving column out of the row at once, so the new width is measured straight away. */}
        <AnimatePresence mode="popLayout" initial={false} custom={rise}>
          {columnsOf(value, format).map((column) => (
            <motion.span
              key={column.key}
              className="inline-flex"
              custom={rise}
              variants={slot}
              initial="enter"
              animate="shown"
              exit="leave"
              transition={reduced ? { duration: 0 } : roll ? { duration: duration.standard, ease: ease.enter } : { duration: stepDuration, ease: ease.standard }}
            >
              {"count" in column ? (
                roll ? (
                  <RollWheel count={column.count} reduced={reduced} />
                ) : (
                  <StepWheel count={column.count} rise={rise} travel={stepTravel} reduced={reduced} />
                )
              ) : (
                column.text
              )}
            </motion.span>
          ))}
        </AnimatePresence>
      </span>
    </motion.span>
  )
}

/**
 * One column: only its digit, which steps once to the new one when it changes (the old one leaving the way the number
 * moved, the new one coming in behind it, in the same cell), however far the number travelled. Calm, never a spin.
 */
function StepWheel({ count, rise, travel, reduced }: { count: number; rise: number; travel: number; reduced: boolean }) {
  const digit = ((count % 10) + 10) % 10
  return (
    <span className="relative inline-grid overflow-hidden">
      <AnimatePresence initial={false} custom={rise * travel}>
        <motion.span
          key={digit}
          className="col-start-1 row-start-1 text-center"
          custom={rise * travel}
          variants={step}
          initial={reduced ? false : "enter"}
          animate="shown"
          exit={reduced ? undefined : "leave"}
          transition={{ duration: reduced ? 0 : stepDuration, ease: ease.standard }}
        >
          {digit}
        </motion.span>
      </AnimatePresence>
    </span>
  )
}

/** A digit's step: in from a little below (or above, when the number went down), out the other way, fading. */
const step = {
  enter: (by: number) => ({ opacity: 0, y: `${by}%` }),
  shown: { opacity: 1, y: 0 },
  leave: (by: number) => ({ opacity: 0, y: `${-by}%` }),
}
const stepDuration = 0.3

/**
 * One column: the ten digits on a wheel. It turns as many places as its count moved (capped near two turns, so a
 * huge jump still lands quickly), takes longer the farther it goes, and blurs with its speed, sharp again at rest.
 */
function RollWheel({ count, reduced }: { count: number; reduced: boolean }) {
  const position = useMotionValue(count)
  // Blur from the wheel's speed as it turns, and none once it rests.
  const filter = useMotionValue("none")
  const turned = React.useRef({ count, target: count })
  React.useLayoutEffect(() => {
    const wheel = turned.current
    const delta = count - wheel.count
    if (!delta) return
    wheel.count = count
    // Past two turns it keeps only the last few places (same digit to land on), so it never spins for long.
    const travel = Math.abs(delta) > 20 ? Math.sign(delta) * (20 + (Math.abs(delta) % 10)) : delta
    wheel.target += travel
    if (reduced) {
      position.jump(wheel.target)
      return
    }
    const controls = animate(position, wheel.target, {
      type: "spring",
      visualDuration: Math.min(0.32 + Math.abs(travel) * 0.025, 0.85),
      bounce: 0.12,
      onUpdate: () => {
        // A soft blur on any turn (a single step too), growing with speed for a long spin.
        const speed = Math.abs(position.getVelocity())
        filter.set(speed < 0.4 ? "none" : `blur(${Math.min(0.6 + speed * 0.04, 2).toFixed(2)}px)`)
      },
      onComplete: () => filter.set("none"),
    })
    return () => {
      controls.stop()
      filter.set("none")
    }
  }, [count, filter, position, reduced])
  return (
    <motion.span className="relative inline-grid overflow-hidden" style={{ filter }}>
      <span className="invisible">0</span>
      {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((digit) => (
        <Glyph key={digit} digit={digit} position={position} />
      ))}
    </motion.span>
  )
}

/** Where a digit sits on its wheel: on the line when the wheel is at it, a line below for the next one up. */
function Glyph({ digit, position }: { digit: number; position: MotionValue<number> }) {
  const away = (at: number) => {
    let d = (digit - at) % 10
    if (d > 5) d -= 10
    if (d < -5) d += 10
    return d
  }
  const y = useTransform(position, (at) => `${away(at) * 100}%`)
  const opacity = useTransform(position, (at) => Math.max(0, 1 - Math.abs(away(at)) ** 1.4))
  // "inherit", not "visible", for the digit on show: a parent hidden (NumberInput's wheels while you type) hides it too.
  const visibility = useTransform(position, (at) => (Math.abs(away(at)) >= 1 ? "hidden" : "inherit"))
  return (
    <motion.span className="absolute inset-0 text-center" style={{ y, opacity, visibility }}>
      {digit}
    </motion.span>
  )
}
