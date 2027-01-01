"use client";

import dynamic from "next/dynamic";
import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import GlassTitle from "@/components/GlassTitle";
import InfoBox from "@/components/InfoBox";
import AboutSheet, { ContactButtons } from "@/components/AboutSheet";
import ProjectCard from "@/components/ProjectCard";
import EducationCard from "@/components/EducationCard";
import { useContactForm } from "@/hooks/useContactForm";
import { keepAddress, scrollToId } from "@/lib/csAddress";
import { EDUCATION } from "@/lib/profile";
import { LEAD, PROJECTS, type Project } from "@/lib/projects";
import { spill } from "@/lib/spill";
import { ABOUT, EXPERIENCE } from "./content";
import SectionIndicator, { useSectionScroll } from "./SectionIndicator";
import ResumeModal from "./ResumeModal";
import ContactModal from "./ContactModal";

// Fetched when somebody opens it
const SolverModal = dynamic(() => import("./SolverModal"), { ssr: false });

function SectionDivider() {
  return (
    <div className="w-full px-[5%] my-10 md:my-16" aria-hidden>
      <div className="dot-rule" />
    </div>
  );
}

function ScrollHint({ hidden }: { hidden: boolean }) {
  return (
    <motion.div
      data-furniture
      animate={{ opacity: hidden ? 0 : 1 }}
      transition={{ duration: 0.6, ease: "easeOut" }}
      className="relative z-[1] flex flex-col items-center gap-1 pointer-events-none select-none -mt-4 md:-mt-12"
      style={{ opacity: 1 }}
    >
      <span
        style={{
          color: "var(--ink-2)",
          fontSize: "0.75rem",
          fontWeight: 600,
          letterSpacing: "0.18em",
          textTransform: "uppercase",
        }}
      >
        scroll
      </span>
      {/* a CSS animation, so the compositor runs it: a Framer Motion loop
          here kept the main thread rendering every frame, forever */}
      <div className="scroll-nudge flex flex-col items-center">
        {[0, 1].map((i) => (
          <svg
            key={i}
            width="22"
            height="14"
            viewBox="0 0 24 14"
            fill="none"
            style={{
              stroke: "var(--ink)",
              opacity: i === 0 ? 0.6 : 0.28,
              strokeWidth: 2,
              strokeLinecap: "round",
              strokeLinejoin: "round",
              marginTop: i === 1 ? "-4px" : undefined,
            }}
          >
            <polyline points="3 3 12 11 21 3" />
          </svg>
        ))}
      </div>
    </motion.div>
  );
}

/** Cards two to a row, which keeps each at full width and leaves room for its side bubble. */
function ProjectRows({ projects, onDemo }: { projects: Project[]; onDemo: () => void }) {
  const rows = Array.from({ length: Math.ceil(projects.length / 2) }, (_, i) => projects.slice(i * 2, i * 2 + 2));
  return (
    <div className="flex flex-col gap-14 md:gap-20 w-full">
      {rows.map((row) => (
        <div key={row[0].id} className="flex flex-col items-center gap-14 md:flex-row md:items-stretch md:justify-center md:gap-16 w-full">
          {row.map((project, i) => (
            <ProjectCard key={project.id} project={project} bubbleSide={i < row.length / 2 ? "left" : "right"} numCardsInRow={row.length} onDemo={onDemo} />
          ))}
        </div>
      ))}
    </div>
  );
}

export default function CSClient() {
  const { active, hasScrolled, fillRef } = useSectionScroll();

  const [resumeOpen, setResumeOpen] = useState(false);
  const [emailOpen, setEmailOpen] = useState(false);
  const [solverOpen, setSolverOpen] = useState(false);
  const contact = useContactForm();
  const openEmail = () => {
    setEmailOpen(true);
    contact.begin();
  };

  // Tell the header to hide its nav while a modal is open
  useEffect(() => {
    window.dispatchEvent(new CustomEvent("csModal", { detail: { open: resumeOpen || emailOpen || solverOpen } }));
  }, [resumeOpen, emailOpen, solverOpen]);

  // Open at the address: /cs#experience, or a project's /cs#trashbot. After the
  // page's entrance, so the target is where it will stay; again on back/forward.
  const [settled, setSettled] = useState(false);
  useEffect(() => {
    const go = (smooth: boolean) => {
      const id = window.location.hash.slice(1);
      if (!id || !scrollToId(id, smooth)) window.scrollTo({ top: 0, behavior: "instant" });
    };
    go(false);
    const t = window.setTimeout(() => {
      go(false);
      setSettled(true);
    }, 120);
    const onBack = () => {
      if (window.location.pathname === "/cs") go(true); // not when leaving the page
    };
    window.addEventListener("popstate", onBack);
    return () => {
      window.clearTimeout(t);
      window.removeEventListener("popstate", onBack);
    };
  }, []);
  useEffect(() => {
    if (settled) keepAddress(active);
  }, [settled, active]);

  return (
    <div>
      <SectionIndicator active={active} fillRef={fillRef} />

      {/* ── About ──────────────────────────────────────────────────────── */}
      <section
        id="about"
        tabIndex={-1}
        style={{ scrollMarginTop: "80px", position: "relative", outline: "none" }}
        className="flex flex-col items-center gap-12 md:gap-20 pb-[2vh]"
      >
        <AboutSheet
          about={ABOUT}
          onEmail={openEmail}
          onResume={() => setResumeOpen(true)}
        />
        <ScrollHint hidden={hasScrolled} />
      </section>

      <SectionDivider />

      {/* ── Projects ───────────────────────────────────────────────────── */}
      <section id="projects" tabIndex={-1} style={{ scrollMarginTop: "80px", outline: "none" }} className="flex flex-col gap-8 md:gap-14 pb-[6vh]">
        <GlassTitle text="Projects" />
        <ProjectRows projects={PROJECTS.slice(0, LEAD)} onDemo={() => setSolverOpen(true)} />
        {/* The browser's own disclosure: it works before, and without, any script */}
        <details className="more-projects group w-full">
          <summary className={`${spill("pill", 2)} mx-auto w-max rounded-full px-7 py-3 font-semibold cursor-pointer`}>
            <span className="relative z-10">
              <span className="group-open:hidden">Show {PROJECTS.length - LEAD} more projects</span>
              <span className="hidden group-open:inline">Show fewer projects</span>
            </span>
          </summary>
          <div className="pt-14 md:pt-20">
            <ProjectRows projects={PROJECTS.slice(LEAD)} onDemo={() => setSolverOpen(true)} />
          </div>
        </details>
        {solverOpen && <SolverModal onClose={() => setSolverOpen(false)} />}
      </section>

      <SectionDivider />

      {/* ── Experience ─────────────────────────────────────────────────── */}
      <section id="experience" tabIndex={-1} style={{ scrollMarginTop: "80px", outline: "none" }} className="flex flex-col gap-12 md:gap-28 pb-[10vh]">
        <GlassTitle
          text="Experience"
          svgDrawingLeft="rocket"
          svgDrawingRight="cpu"
          svgRotateLeft={5}
          svgRotateRight={10}
          svgOffsetLeft={{ x: 40, y: 35 }}
          svgOffsetRight={{ x: 10, y: 10 }}
          svgSizeRight={47}
        />
        {EXPERIENCE.map((job) => (
          <InfoBox key={job.company} {...job} />
        ))}
      </section>

      <SectionDivider />

      {/* ── Education ──────────────────────────────────────────────────── */}
      <section id="education" tabIndex={-1} style={{ scrollMarginTop: "80px", outline: "none" }} className="flex flex-col gap-12 md:gap-28 pb-[10vh]">
        <GlassTitle text="Education" />
        <EducationCard {...EDUCATION} />
      </section>

      <ContactButtons onEmail={openEmail} onResume={() => setResumeOpen(true)} className="justify-center px-4 pb-24" />
      {resumeOpen && <ResumeModal onClose={() => setResumeOpen(false)} />}
      {emailOpen && (
        <ContactModal
          form={contact}
          onClose={() => {
            contact.end();
            setEmailOpen(false);
          }}
        />
      )}
      {/* How a message went, when its form was closed before it was known */}
      <div role="status" className="fixed bottom-4 left-4 right-4 z-[60] flex justify-center pointer-events-none">
        {contact.missed && (
          <div className="pointer-events-auto flex flex-wrap items-center justify-center gap-x-5 gap-y-1 rounded-2xl border px-5 py-3" style={{ background: "var(--paper)", color: "var(--ink)", borderColor: "var(--ink-3)" }}>
            <span>{contact.status === "sent" ? "Your message was sent." : "Your message didn't go through."}</span>
            {contact.status === "error" && (
              <button type="button" onClick={openEmail} className="underline underline-offset-4 py-1 cursor-pointer">
                Open it again
              </button>
            )}
            <button type="button" onClick={contact.dismiss} className="underline underline-offset-4 py-1 cursor-pointer">
              Dismiss
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
