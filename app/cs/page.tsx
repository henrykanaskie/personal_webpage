import type { Metadata } from "next";
import CSClient from "./CSClient";

export const metadata: Metadata = {
  title: "Computer Science",
  description: "Henry Kanaskie's software work: projects and experience in machine learning, optimization, and embedded systems.",
};

export default function CSPage() {
  return <CSClient />;
}
