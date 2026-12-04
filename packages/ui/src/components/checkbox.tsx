"use client"
import { Checkbox as Primitive } from "@base-ui/react/checkbox"
import { Check } from "lucide-react"
import { cn } from "../lib/utils"
export function Checkbox({ className, ...props }: Omit<Primitive.Root.Props, "className"> & { className?: string }) { return <Primitive.Root className={cn("flex size-5 items-center justify-center rounded border border-input bg-transparent text-primary-foreground data-[checked]:border-primary data-[checked]:bg-primary disabled:opacity-50", className)} {...props}><Primitive.Indicator><Check className="size-3.5" /></Primitive.Indicator></Primitive.Root> }
