"use client";

import { spill } from "@/lib/spill";
import Link from "next/link";
import { useInViewFromBelow } from "@/hooks/useInViewFromBelow";
import { useRef } from "react";
import { motion } from "framer-motion";
import GlassTitle from "@/components/GlassTitle";
import EducationCard from "@/components/EducationCard";
import { GlassCard } from "@/lib/glass";
import { useIsDark } from "@/hooks/useIsDark";
import { rise, settle, leave } from "@/lib/motion";
import { EDUCATION, HEADLINE, LOCATION, NAME, ROLES, roleDates, type Role } from "@/lib/profile";
import { FEATURED, type Project } from "@/lib/projects";
import StackTags from "@/components/StackTags";
import { LINKS } from "@/lib/site";

/** What the roles and projects on this page were built with. */
const SKILLS = [...new Set([...ROLES, ...FEATURED].flatMap((x) => x.stack))];

// ─── Section label with divider line ─────────────────────────────────────────

function SectionLabel({ label, isDark }: { label: string; isDark: boolean }) {
  return (
    <div className="flex items-center gap-4 px-4 md:px-12 lg:px-20">
      <h2 className="sheet-text inline-block m-0 leading-none">
        <span
          className="bg-clip-text text-transparent"
          style={{
            WebkitBackgroundClip: "text",
            backgroundImage: "var(--title-fill)",
            fontSize: 12.5,
            fontWeight: 700,
            textTransform: "uppercase",
            letterSpacing: "0.15em",
            whiteSpace: "nowrap",
          }}
        >
          {label}
        </span>
      </h2>
      <div
        style={{
          flex: 1,
          height: 1,
          background: isDark
            ? "linear-gradient(90deg, rgba(180,200,255,0.18), transparent)"
            : "linear-gradient(90deg, rgba(100,115,145,0.18), transparent)",
        }}
      />
    </div>
  );
}

// ─── Experience card ──────────────────────────────────────────────────────────

function ExperienceCard({ role }: { role: Role }) {
  const { title, org: company, location, stack, bullets } = role;
  const dates = roleDates(role);
  const ref = useRef<HTMLDivElement>(null);
  const isInView = useInViewFromBelow(ref, 0.1);

  return (
    <motion.div
      ref={ref}
      initial={rise.hidden}
      animate={isInView ? rise.shown : rise.hidden}
      exit={leave}
      transition={settle}
    >
      <GlassCard className="p-5 md:p-8">
        {/* Header: title + dates */}
        <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-1 mb-2">
          <div>
            <h3 className="relative inline-block m-0">
              <span
                className="bg-clip-text text-transparent"
                style={{
                  WebkitBackgroundClip: "text",
                  backgroundImage: "var(--title-fill)",
                  fontSize: "clamp(1rem, 1.5vw, 1.2rem)",
                  fontWeight: 700,
                }}
              >
                {title}
              </span>
            </h3>
            <div style={{ marginTop: 2 }}>
              <span
                style={{
                  fontSize: "clamp(0.82rem, 1.1vw, 0.95rem)",
                  fontWeight: 500,
                  color: "var(--body-ink)",
                }}
              >
                {company}
              </span>
              <span
                className="text-black/55 dark:text-white/60"
                style={{ fontSize: "0.78rem", marginLeft: 8, fontFamily: "var(--font-elevated)", letterSpacing: "0.02em" }}
              >
                {location}
              </span>
            </div>
          </div>
          <span
            className="text-black/60 dark:text-white/65"
            style={{ fontSize: 13.5 }}
          >
            {dates}
          </span>
        </div>

        {stack.length > 0 && (
          <div style={{ marginBottom: 12 }}>
            <StackTags stack={stack} />
          </div>
        )}

        {/* Divider */}
        <div className="bg-black/[0.08] dark:bg-white/[0.1]" style={{ height: 1, marginBottom: 10 }} />

        {/* Bullets */}
        <ul style={{ margin: 0, padding: 0, listStyle: "none", display: "flex", flexDirection: "column", gap: 5 }}>
          {bullets.map((bullet, i) => (
            <li key={i} style={{ display: "flex", gap: 8, alignItems: "flex-start" }}>
              <span
                className="text-black/40 dark:text-white/45"
                style={{ fontSize: "0.62rem", marginTop: "0.3em", flexShrink: 0 }}
              >
                ▸
              </span>
              <span
                className="text-black/90 dark:text-white/90"
                style={{
                  fontSize: "clamp(0.92rem, 1.05vw, 1rem)",
                  fontWeight: 400,
                  lineHeight: 1.55,
                }}
              >
                <span className="relative inline-block">{bullet}</span>
              </span>
            </li>
          ))}
        </ul>
      </GlassCard>
    </motion.div>
  );
}

// ─── Project card ─────────────────────────────────────────────────────────────

function ResumeProjectCard({ project }: { project: Project }) {
  const ref = useRef<HTMLDivElement>(null);
  const isInView = useInViewFromBelow(ref, 0.1);
  return (
    <motion.div
      ref={ref}
      initial={rise.hidden}
      animate={isInView ? rise.shown : rise.hidden}
      exit={leave}
      transition={settle}
      className="flex-1 min-w-0 flex flex-col"
    >
      <GlassCard className="p-5 md:p-6 flex-1 flex flex-col">
        <h3 className="m-0" style={{ fontSize: "1.05rem", fontWeight: 700, color: "var(--title-ink)" }}>
          <Link href={`/cs#${project.id}`} scroll={false} className="underline underline-offset-4" style={{ textDecorationColor: "var(--ink-3)" }}>
            {project.title}
          </Link>
        </h3>
        {project.context && <p style={{ margin: "4px 0 0", fontSize: 13, color: "var(--ink-2)" }}>{project.context}</p>}
        <p style={{ margin: "10px 0 14px", fontSize: 15, lineHeight: 1.55, color: "var(--body-ink)" }}>{project.line}</p>
        <StackTags stack={project.stack} />
      </GlassCard>
    </motion.div>
  );
}

// ─── Page ─────────────────────────────────────────────────────────────────────

/** Where to find me: under the title and again at the end. */
function ContactRow({ isDark }: { isDark: boolean }) {
  return (
    <div className="sheet-text flex items-center">
      {[
        { label: "LinkedIn", href: LINKS.linkedin },
        { label: "GitHub", href: LINKS.github },
        { label: "Email", href: LINKS.email },
      ].map((item, i, arr) => (
        <span key={item.label} className="flex items-center">
          <a
            href={item.href}
            data-print={item.href.replace(/^(https:\/\/|mailto:)/, "")}
            target="_blank"
            rel="noopener noreferrer"
            className="hover:opacity-70 transition-opacity"
            style={{ fontSize: "clamp(1rem, 1.6vw, 1.3rem)", fontWeight: 600 }}
          >
            <span
              className="bg-clip-text text-transparent"
              style={{
                WebkitBackgroundClip: "text",
                backgroundImage: "var(--title-fill)",
              }}
            >
              {item.label}
            </span>
          </a>
          {i < arr.length - 1 && (
            <span
              className="mx-5 inline-block"
              style={{
                width: 1,
                height: "1em",
                background: isDark
                  ? "linear-gradient(180deg, transparent, rgba(180,200,255,0.3), transparent)"
                  : "linear-gradient(180deg, transparent, rgba(100,115,145,0.25), transparent)",
              }}
            />
          )}
        </span>
      ))}
    </div>
  );
}

export default function ResumeClient() {
  const isDark = useIsDark();

  return (
    <div className="flex flex-col gap-10 md:gap-16 pb-[10vh]">
      <GlassTitle as="h1" text="Resume" />
      <motion.div
        initial={rise.hidden}
        animate={rise.shown}
        exit={leave}
        transition={{ ...settle, delay: 0.1 }}
        className="-mt-4 md:-mt-20 flex flex-col items-center gap-4"
      >
        <p className="sheet-text m-0 px-4 text-center" style={{ fontSize: "clamp(1.15rem, 2vw, 1.5rem)", fontWeight: 600, color: "var(--ink)" }}>
          {NAME}, {LOCATION}
        </p>
        {/* Tagline */}
        <span className="sheet-text inline-block px-4 max-w-[68ch] text-balance">
          <span
            className="bg-clip-text text-transparent text-center block"
            style={{
              WebkitBackgroundClip: "text",
              backgroundImage: "var(--body-fill)",
              fontSize: "clamp(0.88rem, 1.3vw, 1.05rem)",
              fontWeight: 500,
            }}
          >
            {HEADLINE}
          </span>
        </span>

        <ContactRow isDark={isDark} />
        {/* A copy to keep or pass on: this page, which prints as a resume */}
        <button type="button" onClick={() => window.print()} className={`${spill("pill", 3)} rounded-full px-5 py-2 font-semibold cursor-pointer text-[0.9rem]`}>
          <span>Print or save as PDF</span>
        </button>
      </motion.div>

      {/* ── Experience ── */}
      <div className="flex flex-col gap-4 md:gap-5">
        <SectionLabel label="Experience" isDark={isDark} />
        <div className="flex flex-col gap-4 px-4 md:px-12 lg:px-20">
          {ROLES.map((role) => (
            <ExperienceCard key={role.id} role={role} />
          ))}
        </div>
      </div>

      {/* ── Projects ── */}
      <div className="flex flex-col gap-4 md:gap-5">
        <SectionLabel label="Projects" isDark={isDark} />
        <div className="flex flex-col md:flex-row md:items-stretch gap-4 md:gap-5 px-4 md:px-12 lg:px-20">
          {FEATURED.map((project) => (
            <ResumeProjectCard key={project.id} project={project} />
          ))}
        </div>
      </div>

      {/* ── Skills ── */}
      <div className="flex flex-col gap-4 md:gap-5">
        <SectionLabel label="Skills" isDark={isDark} />
        <div className="px-4 md:px-12 lg:px-20">
          <GlassCard className="p-5 md:p-6">
            <StackTags stack={SKILLS} />
          </GlassCard>
        </div>
      </div>

      {/* ── Education ── */}
      <div className="flex flex-col gap-4 md:gap-5">
        <SectionLabel label="Education" isDark={isDark} />
        <EducationCard {...EDUCATION} />
      </div>

      <div data-furniture className="flex justify-center pb-10">
        <ContactRow isDark={isDark} />
      </div>
    </div>
  );
}
