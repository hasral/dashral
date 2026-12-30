import * as React from "react"
import { Loader2 } from "lucide-react"

import { cn } from "../lib/utils"

const sizes = {
  sm: "size-4",
  default: "size-6",
  lg: "size-8",
  xl: "size-12",
}

type SpinnerStyleProps = { size?: keyof typeof sizes | null }
type ClassValue = Parameters<typeof cn>[0]

/** The classes for a spinner, for an icon of your own that should turn like one. */
function spinnerVariants({ size = "default", class: classProp, className }: SpinnerStyleProps & { class?: ClassValue; className?: ClassValue } = {}) {
  return cn("animate-spin motion-reduce:animate-[spin_1.5s_linear_infinite]", size && sizes[size], classProp, className)
}

function Spinner({
  className,
  size,
  label = "Loading",
  ...props
}: React.ComponentProps<"svg"> & SpinnerStyleProps & { label?: string }) {
  return (
    <Loader2
      data-slot="spinner"
      role="status"
      aria-label={label}
      className={spinnerVariants({ size, className })}
      {...props}
    />
  )
}

export { Spinner, spinnerVariants }
