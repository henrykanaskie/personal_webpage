// ─── Site-wide facts ────────────────────────────────────────────────────────
// Things more than one page states, kept in one place so they can't disagree.

/** The sections of the single-page CS view, in page order (also their element ids). */
export const CS_SECTIONS = ["about", "projects", "experience", "education"] as const;
export type CsSection = (typeof CS_SECTIONS)[number];

/** Section name as shown in navigation. */
export const sectionLabel = (id: CsSection) => id[0].toUpperCase() + id.slice(1);

/** A section's own address. The first section is the top of the page. */
export const sectionHref = (id: CsSection) => (id === CS_SECTIONS[0] ? "/cs" : `/cs#${id}`);

export const SITE_URL = "https://henrykanaskie.com";

export const EMAIL = "kanaskiehenry@gmail.com";

export const LINKS = {
  linkedin: "https://linkedin.com/in/henry-kanaskie",
  github: "https://github.com/henrykanaskie",
  email: `mailto:${EMAIL}`,
  resumePdf: "/Kanaskie_Henry_Resume.pdf",
} as const;

/** When the PDF was made, while it is behind /resume: the Resume buttons then lead to the page, not the PDF. Empty once it is up to date. */
export const RESUME_PDF_FROM: string = "March 2026";
