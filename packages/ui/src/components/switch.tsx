"use client"
import { Switch as Primitive } from "@base-ui/react/switch"
import { cn } from "../lib/utils"
export function Switch({ className, ...props }: Omit<Primitive.Root.Props, "className"> & { className?: string }) { return <Primitive.Root className={cn("relative inline-flex h-6 w-11 items-center rounded-full border border-input bg-muted transition-colors data-[checked]:border-primary data-[checked]:bg-primary disabled:opacity-50", className)} {...props}><Primitive.Thumb className="ml-0.5 size-4 rounded-full bg-foreground transition-transform data-[checked]:translate-x-5 data-[checked]:bg-primary-foreground" /></Primitive.Root> }
