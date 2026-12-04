"use client"
import type { ComponentProps } from "react"
import { Dialog as Primitive } from "@base-ui/react/dialog"
import { X } from "lucide-react"
import { cn } from "../lib/utils"
export const Dialog = Primitive.Root
export const DialogTrigger = Primitive.Trigger
export const DialogClose = Primitive.Close
export function DialogContent({ className, children, ...props }: Omit<Primitive.Popup.Props, "className"> & { className?: string }) {
  return <Primitive.Portal><Primitive.Backdrop className="fixed inset-0 z-50 bg-overlay" /><Primitive.Popup className={cn("fixed left-1/2 top-1/2 z-50 grid w-[calc(100%-2rem)] max-w-lg -translate-x-1/2 -translate-y-1/2 gap-4 rounded-xl border bg-popover p-6 text-popover-foreground shadow-lg", className)} {...props}>{children}<Primitive.Close aria-label="Close" className="absolute right-4 top-4 rounded-md p-1 text-muted-foreground hover:bg-accent hover:text-foreground"><X className="size-4" /></Primitive.Close></Primitive.Popup></Primitive.Portal>
}
export function DialogHeader({ className, ...props }: ComponentProps<"div">) { return <div className={cn("flex flex-col gap-2", className)} {...props} /> }
export function DialogFooter({ className, ...props }: ComponentProps<"div">) { return <div className={cn("flex flex-wrap justify-end gap-2", className)} {...props} /> }
export function DialogTitle({ className, ...props }: Omit<Primitive.Title.Props, "className"> & { className?: string }) { return <Primitive.Title className={cn("text-lg font-semibold", className)} {...props} /> }
export function DialogDescription({ className, ...props }: Omit<Primitive.Description.Props, "className"> & { className?: string }) { return <Primitive.Description className={cn("text-sm text-muted-foreground", className)} {...props} /> }
