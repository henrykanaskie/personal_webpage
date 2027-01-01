import type { Metadata } from "next";
import { DM_Sans, Space_Grotesk } from "next/font/google";
import "./globals.css";
import Header from "@/components/Header";
import { ContactProvider } from "@/components/ContactProvider";
import PageTransition from "@/components/PageTransition";
import PhotographyBackground from "@/components/PhotographyBackground";
import DotField from "@/components/DotField";
import { photo } from "@/lib/tokens";
import { CURRENT_ROLE, EDUCATION, HEADLINE, LOCATION, NAME, ROLE_LINE } from "@/lib/profile";
import { LINKS, SITE_URL } from "@/lib/site";
import { THEME_KEY } from "@/lib/theme";

const dmSans = DM_Sans({ subsets: ["latin"], weight: ["400", "500", "700"] });
const spaceGrotesk = Space_Grotesk({
  subsets: ["latin"],
  variable: "--font-elevated",
});

/** Who the site is about, for search engines. */
const PERSON = {
  "@context": "https://schema.org",
  "@type": "Person",
  name: NAME,
  url: SITE_URL,
  description: HEADLINE,
  jobTitle: ROLE_LINE.split(" at ")[0],
  affiliation: { "@type": "Organization", name: `${CURRENT_ROLE.org}, ${CURRENT_ROLE.area}` },
  alumniOf: { "@type": "CollegeOrUniversity", name: EDUCATION.school },
  sameAs: [LINKS.linkedin, LINKS.github, "https://instagram.com/henrykanaskie"],
};

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: "Henry Kanaskie", template: "%s | Henry Kanaskie" },
  description: `Machine learning researcher and photographer in ${LOCATION}. ${HEADLINE}`,
  // "./" is each page's own address; titles and descriptions follow the page's
  alternates: { canonical: "./" },
  openGraph: { siteName: "Henry Kanaskie", type: "website", url: "./" },
  twitter: { card: "summary_large_image" },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html: `
              (function() {
                var prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
                try {
                  var chosen = localStorage.getItem('${THEME_KEY}');
                  if (chosen) prefersDark = chosen === 'dark';
                } catch (e) {}
                if (prefersDark) {
                  document.documentElement.classList.add('dark');
                }
                // Prevent white flash on photography routes before React hydrates
                try {
                  var path = window.location.pathname || "";
                  if (path.indexOf("/photography") === 0) {
                    var bg = prefersDark ? "${photo.background.dark}" : "${photo.background.light}";
                    document.documentElement.classList.add('photography-boot');
                    document.documentElement.style.backgroundColor = bg;
                    document.body.style.backgroundColor = bg;
                    document.body.style.backgroundImage = "none";
                  }
                } catch (e) {}
                // Someone who starts reading before the page's scripts arrive isn't moved by them (lib/place.ts)
                ["wheel", "touchmove", "keydown", "pointerdown"].forEach(function (type) {
                  addEventListener(type, function () { window.readerMoved = true; }, { once: true, passive: true });
                });
              })();
            `,
          }}
        />
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(PERSON) }} />
        {/* Photos and words fade in, which takes a script; without one they're simply there */}
        <noscript>
          <style>{'img,main [style*="opacity:0"]{opacity:1!important;transform:none!important}.mini-flight{display:none}'}</style>
        </noscript>
      </head>
      <body className={`${dmSans.className} ${spaceGrotesk.variable}`}>
        <PhotographyBackground />
        <DotField />
        <ContactProvider>
          <div className="w-full">
            <Header />
            <main className="px-3 pt-10 md:pt-0">
              <PageTransition>{children}</PageTransition>
            </main>
          </div>
        </ContactProvider>
      </body>
    </html>
  );
}
