"use client";

import { useEffect, useRef, useState } from "react";
import { CONTACT_FIELDS, EMPTY_CONTACT, validateContact, type ContactErrors, type ContactField } from "@/lib/contact";
import { LINKS } from "@/lib/site";

/** Where a half-written message waits while the tab is open. */
const DRAFT_KEY = "contactDraft";
const SEND_TIMEOUT_MS = 20_000;
const FAILED = "The message didn't go through. Please try again, or email me instead.";

type ContactStatus = "idle" | "sending" | "sent" | "error";

/**
 * State and submission for a contact form posting to /api/contact. The route
 * drops anything that fills the honeypot and turns back anything sent within two
 * seconds of the form opening, so call `begin` whenever the form is (re)opened.
 * The time is measured with performance.now(), which the visitor's clock can't skew.
 */
export function useContactForm() {
  const [values, setValues] = useState(EMPTY_CONTACT);
  const [honeypot, setHoneypot] = useState("");
  const openedAt = useRef(performance.now());
  const [status, setStatus] = useState<ContactStatus>("idle");
  const [error, setError] = useState("");
  const [fieldErrors, setFieldErrors] = useState<ContactErrors>({});
  const [focused, setFocused] = useState<ContactField | null>(null);

  // A message half written survives a closed pop-up, a reload or another page
  useEffect(() => {
    try {
      const draft = JSON.parse(sessionStorage.getItem(DRAFT_KEY) ?? "null");
      if (draft) setValues(Object.fromEntries(Object.keys(EMPTY_CONTACT).map((f) => [f, String(draft[f] ?? "")])) as typeof EMPTY_CONTACT);
    } catch {
      // storage is off or the draft is unreadable: start empty
    }
  }, []);
  const keep = (v: typeof EMPTY_CONTACT | null) => {
    try {
      if (v) sessionStorage.setItem(DRAFT_KEY, JSON.stringify(v));
      else sessionStorage.removeItem(DRAFT_KEY);
    } catch {
      // storage is off: the form still works, it just isn't remembered
    }
  };

  const update = (field: ContactField, value: string) => {
    const next = { ...values, [field]: value };
    setValues(next);
    keep(next);
    if (fieldErrors[field])
      setFieldErrors((fe) => {
        const n = { ...fe };
        delete n[field];
        return n;
      });
  };

  // An outcome that arrived while the form was closed is kept until it has been seen
  const open = useRef(true);
  const [missed, setMissed] = useState(false);
  const settle = (s: "sent" | "error") => {
    setStatus(s);
    if (!open.current) setMissed(true);
  };

  const begin = () => {
    open.current = true;
    if (!missed) setStatus((s) => (s === "sending" ? s : "idle")); // one still on its way isn't sent again
    setMissed(false);
    setFieldErrors({});
    openedAt.current = performance.now();
  };

  // The Send button goes once the message has: keyboard focus moves to the news instead of nowhere
  const sentRef = useRef<HTMLParagraphElement>(null);
  useEffect(() => {
    if (status === "sent") sentRef.current?.focus();
  }, [status]);

  const end = () => {
    open.current = false;
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const errs = validateContact(values);
    setFieldErrors(errs);
    const [first] = CONTACT_FIELDS.filter((f) => errs[f]);
    if (first) {
      (e.currentTarget as HTMLFormElement).querySelector<HTMLElement>(`[name="${first}"]`)?.focus();
      return;
    }
    if (status === "sending") return;
    setStatus("sending");
    setError("");
    try {
      const res = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: AbortSignal.timeout(SEND_TIMEOUT_MS),
        body: JSON.stringify({ ...values, website: honeypot, openForMs: performance.now() - openedAt.current }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.success) {
        settle("error");
        setError(data.error || FAILED);
        return;
      }
      settle("sent");
      setValues(EMPTY_CONTACT);
      keep(null);
    } catch (e) {
      settle("error");
      if ((e as Error).name === "TimeoutError") setError("I couldn't confirm that your message was sent. Please try again in a minute, or email me instead.");
      else setError(navigator.onLine ? FAILED : "You seem to be offline. Your message is still here, so try again once you're connected.");
    }
  };

  // Visually hidden: bots fill it, people never see it.
  const honeypotProps = {
    type: "text",
    name: "website",
    value: honeypot,
    onChange: (e: React.ChangeEvent<HTMLInputElement>) => setHoneypot(e.target.value),
    tabIndex: -1,
    "aria-hidden": true,
    autoComplete: "off",
    // Password managers would otherwise fill it and make a person look like a bot
    "data-1p-ignore": true,
    "data-lpignore": "true",
    style: { position: "absolute", left: "-9999px", opacity: 0, pointerEvents: "none" },
  } as const;

  /** What every field shares: its name, its error said with it, and its focus. */
  const fieldProps = (field: ContactField) => ({
    name: field,
    readOnly: status === "sending", // what is typed while it goes would be lost
    autoComplete: field === "name" || field === "email" ? field : "off",
    "aria-invalid": !!fieldErrors[field],
    "aria-describedby": fieldErrors[field] ? `${field}-error` : undefined,
    onFocus: () => setFocused(field),
    onBlur: () => setFocused(null),
  });

  // For screen readers: the outcome, or what still needs fixing
  const announcement = Object.values(fieldErrors).join(". ") || (status === "sent" ? "Message sent" : status === "error" ? error : "");

  /** Opens the visitor's own mail app with what they've written so far. */
  const emailInstead = `${LINKS.email}?subject=${encodeURIComponent(values.subject)}&body=${encodeURIComponent(values.message)}`;

  return { emailInstead, values, update, status, setStatus, sentRef, missed, dismiss: () => setMissed(false), error, fieldErrors, focused, fieldProps, honeypotProps, announcement, begin, end, submit };
}
