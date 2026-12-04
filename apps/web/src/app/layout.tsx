import type { Metadata } from "next";
import "./globals.css";
export const metadata: Metadata = { title: "Concur", description: "A shared workspace for your AI assistants." };
export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) { return <html lang="en"><body>{children}</body></html>; }
