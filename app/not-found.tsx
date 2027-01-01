import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = { title: "Page not found", alternates: { canonical: null } };

export default function NotFound() {
  return (
    <div
      className="relative z-[1] flex flex-col items-center justify-center gap-5 px-4 text-center"
      style={{ minHeight: "80vh", color: "var(--ink)", fontFamily: "var(--font-elevated)" }}
    >
      <h1 className="sheet-text" style={{ margin: 0, fontSize: "clamp(2rem, 6vw, 4rem)", fontWeight: 700, letterSpacing: "-0.03em", lineHeight: 1 }}>Page not found</h1>
      <p className="sheet-text" style={{ margin: 0, color: "var(--ink-2)" }}>There&apos;s nothing at this address.</p>
      <nav aria-label="Where to go instead" className="sheet-text flex flex-wrap justify-center gap-x-6 gap-y-3">
        {[
          { href: "/", label: "Home" },
          { href: "/cs", label: "Computer science" },
          { href: "/photography", label: "Photography" },
        ].map((l) => (
          <Link key={l.href} href={l.href} className="underline underline-offset-4">
            {l.label}
          </Link>
        ))}
      </nav>
    </div>
  );
}
