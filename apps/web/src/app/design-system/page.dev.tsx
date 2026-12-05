import { InteractiveExamples } from "./interactive";
import { notFound } from "next/navigation";
import { Badge, Button, Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle, Input, Label, Separator, Skeleton, Textarea } from "@concur/ui";

export default function DesignSystemPage() {
  if (process.env.NODE_ENV !== "development") notFound();
  return <main className="mx-auto max-w-6xl px-5 py-12 sm:px-8">
    <header className="mb-12"><p className="text-sm font-medium text-muted-foreground">CONCUR / DEVELOPMENT</p><h1 className="mt-3 text-4xl font-semibold tracking-tight">Design system</h1><p className="mt-3 max-w-2xl text-muted-foreground">Shared foundations and components for web and desktop. The appearance follows your system settings.</p></header>
    <div className="grid gap-10">
      <section aria-labelledby="colors"><h2 id="colors" className="text-xl font-semibold">Color</h2><p className="mt-2 text-sm text-muted-foreground">Semantic surfaces and actions</p><div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">{[["Background","bg-background"],["Card","bg-card"],["Muted","bg-muted"],["Accent","bg-accent"],["Primary","bg-primary"],["Secondary","bg-secondary"],["Destructive","bg-destructive"],["Border","bg-border"]].map(([name, color]) => <div key={name} className="overflow-hidden rounded-lg border"><div className={`h-16 ${color}`} /><p className="px-3 py-2 text-sm">{name}</p></div>)}</div></section>
      <Separator />
      <section aria-labelledby="buttons"><h2 id="buttons" className="text-xl font-semibold">Buttons</h2><div className="mt-5 flex flex-wrap items-center gap-3"><Button>Primary</Button><Button variant="secondary">Secondary</Button><Button variant="outline">Outline</Button><Button variant="ghost">Ghost</Button><Button variant="destructive">Destructive</Button><Button variant="link">Link</Button><Button disabled>Disabled</Button></div></section>
      <Separator />
      <section aria-labelledby="forms"><h2 id="forms" className="text-xl font-semibold">Form controls</h2><div className="mt-5 grid max-w-2xl gap-5 sm:grid-cols-2"><div className="grid gap-2"><Label htmlFor="name">Name</Label><Input id="name" placeholder="Your name" /></div><div className="grid gap-2"><Label htmlFor="disabled">Disabled</Label><Input id="disabled" disabled placeholder="Unavailable" /></div><div className="grid gap-2"><Label htmlFor="rounded-input">Rounded input</Label><Input id="rounded-input" variant="rounded" placeholder="Search or enter text" /></div><div className="grid gap-2 sm:col-span-2"><Label htmlFor="notes">Notes</Label><Textarea id="notes" placeholder="Add a note" /></div></div></section>
      <Separator />
      <section aria-labelledby="surfaces"><h2 id="surfaces" className="text-xl font-semibold">Surfaces and status</h2><div className="mt-5 grid gap-5 md:grid-cols-2"><Card><CardHeader><CardTitle>Shared context</CardTitle><CardDescription>A place to keep useful details together.</CardDescription></CardHeader><CardContent><div className="flex flex-wrap gap-2"><Badge>Active</Badge><Badge variant="secondary">Draft</Badge><Badge variant="outline">Optional</Badge><Badge variant="destructive">Attention</Badge></div></CardContent><CardFooter><Button variant="outline" size="sm">View details</Button></CardFooter></Card><Card><CardHeader><CardTitle>Loading</CardTitle><CardDescription>Placeholder for content in progress.</CardDescription></CardHeader><CardContent className="space-y-3"><Skeleton className="h-4 w-3/4" /><Skeleton className="h-4 w-full" /><Skeleton className="h-4 w-1/2" /></CardContent></Card></div></section>
      <Separator />
      <InteractiveExamples />
    </div>
  </main>;
}
