import { twMerge } from "tailwind-merge"

/** What cn() takes: class names, arrays of them, and objects whose keys are kept while their value is truthy. */
type ClassValue = ClassValue[] | Record<string, unknown> | string | number | bigint | boolean | null | undefined

function classNames(value: ClassValue): string {
  if (!value) return ""
  if (typeof value === "string" || typeof value === "number") return String(value)
  if (typeof value !== "object") return ""
  if (Array.isArray(value)) return value.map(classNames).filter(Boolean).join(" ")
  return Object.keys(value).filter((name) => value[name]).join(" ")
}

/** Joins class names; where two Tailwind classes set the same thing, the later one wins. */
export function cn(...inputs: ClassValue[]) {
  return twMerge(classNames(inputs))
}
