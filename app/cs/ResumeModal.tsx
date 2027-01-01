"use client";

import { useState } from "react";
import Link from "next/link";
import Modal, { CloseButton } from "./Modal";
import { LINKS, RESUME_PDF_FROM } from "@/lib/site";
import { spill } from "@/lib/spill";
import RESUME_PAGES from "@/lib/resumePages.json";

/**
 * Phones and tablets can't show a PDF inside a page: iOS draws a dead first
 * page at best, Android nothing. They get pictures of the pages instead
 * (scripts/resume-pages.mjs, drawn from the PDF before every build).
 */
function showsPdfInPage(): boolean {
  return window.matchMedia("(pointer: fine) and (min-width: 768px)").matches && navigator.pdfViewerEnabled !== false;
}

export default function ResumeModal({ onClose }: { onClose: () => void }) {
  const [inPage] = useState(showsPdfInPage); // the pop-up only ever opens on a click, so never on the server

  return (
    <Modal label="Resume" onClose={onClose} className="max-w-3xl">
      <div className="sticky top-0 z-10 flex justify-between items-center p-4">
        <a href={LINKS.resumePdf} download aria-label="Download PDF" className={`${spill("pill", 1)} flex items-center gap-2 px-4 py-2 rounded-full`}>
          <span
            className="flex items-center gap-2 bg-clip-text text-transparent"
            style={{
              WebkitBackgroundClip: "text",
              backgroundImage: "var(--title-fill)",
              fontSize: "0.9rem",
              fontWeight: 600,
            }}
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
              <polyline points="7 10 12 15 17 10" />
              <line x1="12" y1="15" x2="12" y2="3" />
            </svg>
            {RESUME_PDF_FROM ? `${RESUME_PDF_FROM} PDF` : "Download PDF"}
          </span>
        </a>
        {RESUME_PDF_FROM && (
          <Link href="/resume" className={`${spill("pill", 2)} rounded-full px-5 py-2 text-[0.9rem] font-semibold`}>
            <span>Current resume</span>
          </Link>
        )}
        <CloseButton onClick={onClose} />
      </div>
      {RESUME_PDF_FROM && (
        <p className="relative z-[1] m-0 px-4 pb-3 text-center" style={{ color: "var(--body-ink)", fontSize: 14 }}>
          This PDF is from {RESUME_PDF_FROM}, before my current roles.
        </p>
      )}
      {inPage ? (
        <div className="p-6 pt-0 relative z-[1]">
          <div className="w-full rounded-lg" style={{ height: "80vh", overflow: "hidden", position: "relative" }}>
            <iframe
              src={`${LINKS.resumePdf}#toolbar=0&navpanes=0`}
              style={{
                border: "none",
                outline: "none",
                position: "absolute",
                top: "-4px",
                left: "-4px",
                width: "calc(100% + 8px)",
                height: "calc(100% + 8px)",
                colorScheme: "light",
              }}
              title="Resume"
            />
          </div>
        </div>
      ) : (
        <div className="p-3 pt-0 relative z-[1]">
          {RESUME_PAGES.map((page, i) => (
            <a key={page.src} href={LINKS.resumePdf} target="_blank" rel="noopener" className="block mb-3">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={page.src} width={page.width} height={page.height} alt={`Resume, page ${i + 1}. Opens the PDF.`} className="block w-full h-auto rounded-lg" />
            </a>
          ))}
          <p className="text-center pb-2" style={{ color: "var(--ink-2)", fontSize: "0.8rem" }}>
            Tap the page to open it full size
          </p>
        </div>
      )}
    </Modal>
  );
}
