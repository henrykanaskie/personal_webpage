import type { Metadata } from "next";
import ResumeClient from "./ResumeClient";

export const metadata: Metadata = {
  title: "Resume",
  description: "Experience, projects and education of Henry Kanaskie, a CS master's student at Oregon State working in applied machine learning and systems programming.",
};

export default function ResumePage() {
  return <ResumeClient />;
}
