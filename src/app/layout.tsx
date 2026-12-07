import type { Metadata } from "next";
import Link from "next/link";
import { Public_Sans, JetBrains_Mono } from "next/font/google";
import "./globals.css";
import { site } from "@/lib/config";
import { DemoBanner } from "@/components/DemoBanner";
import { ViewerProvider } from "@/components/Viewer";
import { UserMenu } from "@/components/UserMenu";

const sans = Public_Sans({ variable: "--font-public-sans", subsets: ["latin"] });
const mono = JetBrains_Mono({ variable: "--font-jetbrains-mono", subsets: ["latin"] });

export const metadata: Metadata = {
  title: { default: `${site.name}: tech groups, events and discussion in ${site.city}`, template: `%s · ${site.name}` },
  description: `Upcoming tech events, groups and community discussion for ${site.city}.`,
  robots: site.demo ? { index: false, follow: false } : undefined,
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${sans.variable} ${mono.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col font-sans">
        {site.demo && <DemoBanner />}
        <ViewerProvider>
          <header className="border-b border-stone-200 bg-white">
            <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-6 gap-y-2 px-4 py-3">
              <Link href="/" className="flex items-baseline gap-2">
                <span className="font-mono text-lg font-bold tracking-tight text-accent">localtech</span>
                <span className="text-sm font-semibold text-stone-500">/ {site.city}</span>
              </Link>
              <nav className="flex gap-4 text-sm font-medium text-stone-700">
                <Link href="/events" className="hover:text-accent">Events</Link>
                <Link href="/groups" className="hover:text-accent">Groups</Link>
                <Link href="/discuss" className="hover:text-accent">Discuss</Link>
                <Link href="/tags" className="hover:text-accent">Tags</Link>
                <Link href="/submit" className="hover:text-accent">Post</Link>
              </nav>
              <div className="ml-auto"><UserMenu /></div>
            </div>
          </header>
          <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6">{children}</main>
          <footer className="border-t border-stone-200 py-6 text-center text-xs text-stone-500">
            <p>
              {site.name} runs on <a className="underline" href="https://github.com/rosskarchner/localtech.events">localtech.events</a>, an
              open-source community hub built on AWS Amplify. <Link className="underline" href="/about">About</Link> ·{" "}
              <a className="underline" href="/calendar.ics">Subscribe (iCal)</a>
            </p>
          </footer>
        </ViewerProvider>
      </body>
    </html>
  );
}
