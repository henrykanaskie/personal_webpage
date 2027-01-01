import type { Metadata } from "next";
import { DM_Sans, Space_Grotesk } from "next/font/google";
import "./globals.css";
import Header from "@/components/Header";
import PageTransition from "@/components/PageTransition";
import PhotographyBackground from "@/components/PhotographyBackground";
import DotField from "@/components/DotField";
import { photo } from "@/lib/tokens";
import { HEADLINE, LOCATION } from "@/lib/profile";
import { SITE_URL } from "@/lib/site";
import { THEME_KEY } from "@/lib/theme";

const dmSans = DM_Sans({ subsets: ["latin"], weight: ["400", "500", "700"] });
const spaceGrotesk = Space_Grotesk({
  subsets: ["latin"],
  variable: "--font-elevated",
});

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
              })();
            `,
          }}
        />
        {/* Photos fade in when they load, which takes a script; without one they're simply there */}
        <noscript>
          <style>{"img{opacity:1!important}"}</style>
        </noscript>
      </head>
      <body className={`${dmSans.className} ${spaceGrotesk.variable}`}>
        <PhotographyBackground />
        <DotField />
        <div className="w-full">
          <Header />
          <main className="px-3 pt-10 md:pt-0">
            <PageTransition>{children}</PageTransition>
          </main>
        </div>
      </body>
    </html>
  );
}
