import type { Metadata } from "next";
import { EDUCATION, NAME } from "@/lib/profile";
import ResumeClient from "./ResumeClient";

export const metadata: Metadata = {
  title: "Resume",
  description: `Experience, projects, and education of ${NAME}, a machine learning researcher studying for an ${EDUCATION.degree.replace(" ", " in ")} at Oregon State.`,
};

export default function ResumePage() {
  return <ResumeClient />;
}
