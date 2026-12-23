import type { Metadata } from "next";
import AboutClient from "./AboutClient";

export const metadata: Metadata = {
  title: "About the Photographer",
  description: "Henry Kanaskie, a photographer based in Salem, Oregon: the work, the gear and how to get in touch about commissions and prints.",
};

export const dynamic = "force-static";

export default function PhotographyAboutPage() {
  return <AboutClient />;
}
