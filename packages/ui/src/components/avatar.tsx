"use client"
import { Avatar as Primitive } from "@base-ui/react/avatar"
import { cn } from "../lib/utils"
export function Avatar({ className, ...props }: Omit<Primitive.Root.Props, "className"> & { className?: string }) { return <Primitive.Root className={cn("relative flex size-10 shrink-0 overflow-hidden rounded-full", className)} {...props} /> }
export function AvatarImage({ className, ...props }: Omit<Primitive.Image.Props, "className"> & { className?: string }) { return <Primitive.Image className={cn("aspect-square size-full object-cover", className)} {...props} /> }
export function AvatarFallback({ className, ...props }: Omit<Primitive.Fallback.Props, "className"> & { className?: string }) { return <Primitive.Fallback className={cn("flex size-full items-center justify-center rounded-full bg-secondary text-sm font-medium text-secondary-foreground", className)} {...props} /> }
