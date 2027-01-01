"use client";

import { useEffect } from "react";
import { EMAIL } from "@/lib/site";
import { LOCATION } from "@/lib/profile";
import FadeImage from "@/components/photo/FadeImage";
import { motion } from "framer-motion";
import { useIsDark } from "@/hooks/useIsDark";
import { useContact } from "@/components/ContactProvider";
import type { ContactField } from "@/lib/contact";
import { MONO, EASE_OUT, photoTheme } from "@/components/photo/utils";

// ─── Gear data: update with your actual kit ─────────────────────────────────

type GearItem = { name: string; spec: string; note: string };
type GearCategory = { title: string; items: GearItem[] };

const GEAR: GearCategory[] = [
  {
    title: "Cameras",
    items: [
      { name: "Sony A7 IV", spec: "Full Frame · 33MP", note: "Primary body" },
      { name: "Olympus OM-1", spec: "35mm Film", note: "Film" },
    ],
  },
  {
    title: "Lenses",
    items: [
      { name: "Sigma 24-70mm f/2.8 Art", spec: "Standard Zoom", note: "Everyday carry" },
      { name: "Sigma 70-200mm f/2.8", spec: "Telephoto Zoom", note: "Reach" },
    ],
  },
  {
    title: "Accessories",
    items: [{ name: "PGYTech Sling", spec: "Small · Camera Bag", note: "Daily carry" }],
  },
];

export default function AboutClient() {
  const isDark = useIsDark();
  const t = photoTheme(isDark);

  const { values, update, status, setStatus, error, fieldErrors, focused, fieldProps, honeypotProps, announcement, submit, emailInstead, sentRef, begin, end } = useContact();
  useEffect(() => {
    begin();
    return end;
    // once per visit: both only touch the form's own state
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const errorColor = isDark ? "rgb(255,150,150)" : "rgb(185,50,55)";
  const fieldStyle = (field: ContactField): React.CSSProperties => ({
    width: "100%",
    padding: "13px 14px",
    // 16px keeps iOS Safari from zooming into the field on focus
    fontSize: 16,
    fontFamily: "inherit",
    background: isDark ? "rgba(255,255,255,0.035)" : "rgba(255,255,255,0.7)",
    border: `1px solid ${fieldErrors[field] ? errorColor : focused === field ? t.accent : t.rule}`,
    borderRadius: 10,
    color: t.ink,
    outline: "none",
    boxShadow: focused === field ? `0 0 0 4px ${t.accentSoft}` : "none",
    transition: "border-color 0.25s ease, box-shadow 0.25s ease",
  });

  const section: React.CSSProperties = {
    maxWidth: 1180,
    margin: "0 auto",
    padding: "0 clamp(18px, 5vw, 72px)",
  };
  const eyebrow = (label: string) => (
    <h2 style={{ ...MONO, margin: 0, fontWeight: 400, fontSize: 11, color: t.sub, display: "flex", alignItems: "center", gap: 12 }}>
      <span aria-hidden style={{ width: 28, height: 1, background: t.rule }} />
      {label}
    </h2>
  );

  return (
    <div style={{ paddingTop: "clamp(28px, 6vw, 64px)", paddingBottom: "clamp(80px, 12vh, 140px)" }}>
      {/* ── Profile ───────────────────────────────────────────────────────── */}
      <section
        style={{
          ...section,
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 320px), 1fr))",
          gap: "clamp(36px, 6vw, 88px)",
          alignItems: "center",
        }}
      >
        <motion.figure
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 1, ease: EASE_OUT }}
          style={{ margin: 0, justifySelf: "center", width: "min(100%, 420px)", position: "relative", padding: 14 }}
        >
          {/* Viewfinder brackets around the portrait */}
          {[
            { left: 0, top: 0, rot: 0 },
            { right: 0, top: 0, rot: 90 },
            { right: 0, bottom: 0, rot: 180 },
            { left: 0, bottom: 0, rot: 270 },
          ].map(({ rot, ...pos }) => (
            <span
              key={rot}
              aria-hidden
              style={{
                position: "absolute",
                width: 22,
                height: 22,
                borderTop: `1.5px solid ${t.ink}`,
                borderLeft: `1.5px solid ${t.ink}`,
                transform: `rotate(${rot}deg)`,
                opacity: 0.6,
                ...pos,
              }}
            />
          ))}
          <div
            style={{
              position: "relative",
              aspectRatio: "3 / 4",
              overflow: "hidden",
              borderRadius: 3,
              background: isDark ? "#1a1620" : "#e6e0da",
            }}
          >
            <div style={{ position: "absolute", inset: 0 }}>
              <FadeImage
                src="/photography/photo_profile/IMG_8692.jpeg"
                alt="Henry Kanaskie"
                fill
                priority
                sizes="(min-width: 768px) 420px, 90vw"
                style={{ objectFit: "cover" }}
              />
            </div>
          </div>
          <figcaption style={{ ...MONO, fontSize: 11, color: t.sub, marginTop: 14 }}>
            <span>Based in {LOCATION}</span>
          </figcaption>
        </motion.figure>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 1, delay: 0.15, ease: EASE_OUT }}
          style={{ display: "flex", flexDirection: "column", gap: 22 }}
        >
          <div style={{ ...MONO, fontSize: 11, color: t.sub }}>Henry Kanaskie</div>
          <h1
            style={{
              margin: 0,
              fontFamily: "var(--font-elevated)",
              fontWeight: 300,
              fontSize: "clamp(3rem, 6.4vw, 5rem)",
              lineHeight: 0.92,
              letterSpacing: "-0.04em",
              color: t.ink,
            }}
          >
            Photographer
          </h1>
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              gap: 16,
              maxWidth: "60ch",
              fontSize: "clamp(0.98rem, 1.25vw, 1.08rem)",
              lineHeight: 1.75,
              color: t.sub,
            }}
          >
            <p style={{ margin: 0 }}>
              I&apos;m a photographer based in {LOCATION}. I started taking photos to document my travels, and it has become an important part
              of how I experience new places. I enjoy street, landscape, and portrait photography, but astrophotography is the subject that
              continues to amaze me the most.
            </p>
            <p style={{ margin: 0 }}>
              I focus on composition and keep my editing light, with film as a major influence. My goal is for each photo to convey how the
              moment felt when I took it.
            </p>
          </div>
          <div style={{ ...MONO, fontSize: 11, color: t.ink, display: "flex", flexWrap: "wrap", gap: 8 }}>
            {["Digital", "Film", "Available for commissions"].map((tag) => (
              <span key={tag} style={{ padding: "8px 12px", borderRadius: 999, border: `1px solid ${t.rule}` }}>
                {tag}
              </span>
            ))}
          </div>
        </motion.div>
      </section>

      {/* ── Equipment ────────────────────────────────────────────────────── */}
      <section style={{ ...section, marginTop: "clamp(96px, 16vh, 180px)", display: "flex", flexDirection: "column", gap: 28 }}>
        {eyebrow("Equipment")}
        <div
          style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 280px), 1fr))", gap: "clamp(28px, 4vw, 56px)" }}
        >
          {GEAR.map((cat) => (
            <div key={cat.title}>
              <h3 style={{ ...MONO, fontSize: 11, color: t.sub, margin: "0 0 6px", fontWeight: 400 }}>{cat.title}</h3>
              {cat.items.map((item) => (
                <div
                  key={item.name}
                  style={{
                    display: "flex",
                    flexDirection: "column",
                    gap: 6,
                    padding: "16px 0",
                    borderBottom: `1px solid ${t.rule}`,
                  }}
                >
                  <span style={{ fontFamily: "var(--font-elevated)", fontSize: "1.15rem", color: t.ink }}>{item.name}</span>
                  <span style={{ ...MONO, letterSpacing: "0.14em", fontSize: 11, color: t.sub }}>
                    {item.spec} · {item.note}
                  </span>
                </div>
              ))}
            </div>
          ))}
        </div>
      </section>

      {/* ── Contact ───────────────────────────────────────────────────────── */}
      <section
        id="contact"
        style={{
          ...section,
          marginTop: "clamp(96px, 16vh, 180px)",
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 340px), 1fr))",
          gap: "clamp(36px, 6vw, 88px)",
          alignItems: "start",
        }}
      >
        <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
          {eyebrow("Contact")}
          <h2
            style={{
              margin: 0,
              fontFamily: "var(--font-elevated)",
              fontWeight: 300,
              fontSize: "clamp(2.4rem, 6vw, 4.6rem)",
              lineHeight: 0.95,
              letterSpacing: "-0.035em",
              color: t.ink,
            }}
          >
            Get in touch
          </h2>
          <p style={{ margin: 0, color: t.sub, fontSize: "clamp(0.98rem, 1.25vw, 1.08rem)", lineHeight: 1.7, maxWidth: "42ch" }}>
            Available for commissions, collaborations, and print inquiries.
          </p>
          <a
            href="https://instagram.com/henrykanaskie"
            target="_blank"
            rel="noopener noreferrer"
            style={{
              ...MONO,
              alignSelf: "flex-start",
              fontSize: 11,
              color: t.ink,
              textDecoration: "none",
              padding: "12px 18px",
              borderRadius: 999,
              border: `1px solid ${t.rule}`,
            }}
          >
            Instagram ↗
          </a>
        </div>

        <form onSubmit={submit} noValidate style={{ display: "flex", flexDirection: "column", gap: 16, position: "relative" }}>
          <input {...honeypotProps} />
          <p role="status" className="sr-only">
            {announcement}
          </p>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 200px), 1fr))", gap: 16 }}>
            {(["name", "email"] as const).map((field) => (
              <label key={field} style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                <span style={{ ...MONO, fontSize: 11, color: t.sub }}>{field}</span>
                <input
                  id={`contact-${field}`}
                  type={field === "email" ? "email" : "text"}
                  value={values[field]}
                  onChange={(e) => update(field, e.target.value)}
                  {...fieldProps(field)}
                  style={fieldStyle(field)}
                />
                {fieldErrors[field] && <span id={`${field}-error`} style={{ fontSize: 12, color: errorColor }}>{fieldErrors[field]}</span>}
              </label>
            ))}
          </div>
          <label style={{ display: "flex", flexDirection: "column", gap: 8 }}>
            <span style={{ ...MONO, fontSize: 11, color: t.sub }}>Subject</span>
            <input
              id="contact-subject"
              type="text"
              value={values.subject}
              onChange={(e) => update("subject", e.target.value)}
              {...fieldProps("subject")}
              style={fieldStyle("subject")}
            />
            {fieldErrors.subject && <span id="subject-error" style={{ fontSize: 12, color: errorColor }}>{fieldErrors.subject}</span>}
          </label>
          <label style={{ display: "flex", flexDirection: "column", gap: 8 }}>
            <span style={{ ...MONO, fontSize: 11, color: t.sub }}>Message</span>
            <textarea
              id="contact-message"
              rows={6}
              value={values.message}
              onChange={(e) => update("message", e.target.value)}
              {...fieldProps("message")}
              style={{ ...fieldStyle("message"), resize: "vertical", minHeight: 140 }}
            />
            {fieldErrors.message && <span id="message-error" style={{ fontSize: 12, color: errorColor }}>{fieldErrors.message}</span>}
          </label>

          {status === "error" && <p style={{ margin: 0, fontSize: 14, color: errorColor }}>{error}</p>}
          <p style={{ margin: 0, fontSize: 14, color: t.sub }}>
            Or write to{" "}
            <a href={emailInstead} style={{ color: t.ink, textUnderlineOffset: 4 }}>
              {EMAIL}
            </a>
          </p>

          {status === "sent" ? (
            <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: 16 }}>
              <p ref={sentRef} tabIndex={-1} style={{ margin: 0, outline: "none", fontSize: 15, color: isDark ? "rgb(150, 215, 175)" : "rgb(40, 125, 80)" }}>
                Message sent. I&apos;ll reply soon.
              </p>
              <button
                type="button"
                onClick={() => setStatus("idle")}
                style={{
                  ...MONO,
                  fontSize: 11,
                  padding: "12px 18px",
                  borderRadius: 999,
                  border: `1px solid ${t.rule}`,
                  background: "transparent",
                  color: t.ink,
                  cursor: "pointer",
                }}
              >
                Send another
              </button>
            </div>
          ) : (
            <button
              type="submit"
              aria-disabled={status === "sending"}
              style={{
                ...MONO,
                alignSelf: "flex-start",
                fontSize: 11,
                padding: "15px 26px",
                borderRadius: 999,
                border: "none",
                background: t.ink,
                color: t.bg,
                cursor: status === "sending" ? "wait" : "pointer",
                opacity: status === "sending" ? 0.6 : 1,
                transition: "opacity 0.2s ease",
              }}
            >
              {status === "sending" ? "Sending..." : "Send message →"}
            </button>
          )}
        </form>
      </section>
    </div>
  );
}
