"use client"
import { Tabs as Primitive } from "@base-ui/react/tabs"
import { cn } from "../lib/utils"
export const Tabs = Primitive.Root
export function TabsList({ className, ...props }: Omit<Primitive.List.Props, "className"> & { className?: string }) { return <Primitive.List className={cn("inline-flex h-10 items-center gap-1 rounded-lg bg-muted p-1 text-muted-foreground", className)} {...props} /> }
export function TabsTrigger({ className, ...props }: Omit<Primitive.Tab.Props, "className"> & { className?: string }) { return <Primitive.Tab className={cn("inline-flex h-8 items-center justify-center rounded-md px-3 text-sm font-medium transition-colors hover:text-foreground data-[active]:bg-accent data-[active]:text-foreground disabled:opacity-50", className)} {...props} /> }
export function TabsContent({ className, ...props }: Omit<Primitive.Panel.Props, "className"> & { className?: string }) { return <Primitive.Panel className={cn("mt-3 text-sm", className)} {...props} /> }
