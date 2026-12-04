import type { ComponentProps } from "react"
import { cn } from "../lib/utils"

export function Input({ className, type, variant = "default", ...props }: ComponentProps<"input"> & { variant?: "default" | "rounded" }) {
  return <input type={type} className={cn("h-10 w-full border border-input bg-transparent px-3 text-base placeholder:text-muted-foreground focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-50 aria-invalid:border-destructive md:text-sm", variant === "rounded" ? "rounded-full px-4" : "rounded-lg", className)} {...props} />
}
