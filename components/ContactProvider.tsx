"use client";

import dynamic from "next/dynamic";
import { usePathname } from "next/navigation";
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { useContactForm } from "@/hooks/useContactForm";

// Fetched when somebody opens it
const ContactModal = dynamic(() => import("@/app/cs/ContactModal"), { ssr: false });

type Form = ReturnType<typeof useContactForm>;
const FormContext = createContext<Form | null>(null);
const OpenContext = createContext({ isOpen: false, open: () => {} });

/** The one contact form, for a page that shows it in place. */
export const useContact = () => useContext(FormContext)!;
/** The pop-up with the contact form. */
export const useContactPopUp = () => useContext(OpenContext);

/**
 * Holds the contact form above the pages, so a message on its way isn't lost
 * when the reader goes to another page, and says how it went if its form is
 * no longer there to.
 */
export function ContactProvider({ children }: { children: React.ReactNode }) {
  const form = useContactForm();
  const pathname = usePathname();
  const [isOpen, setOpen] = useState(false);

  const latest = useRef(form);
  latest.current = form;
  const open = useCallback(() => {
    setOpen(true);
    latest.current.begin();
  }, []);
  const close = useCallback(() => {
    setOpen(false);
    latest.current.end();
  }, []);

  // A pop-up belongs to the page it was opened on
  const page = useRef(pathname);
  useEffect(() => {
    if (page.current === pathname) return;
    page.current = pathname;
    if (isOpen) close();
  }, [pathname, isOpen, close]);

  // The header steps back for it (on /cs the page says so for all its pop-ups)
  useEffect(() => {
    if (pathname !== "/cs") window.dispatchEvent(new CustomEvent("csModal", { detail: { open: isOpen } }));
  }, [isOpen, pathname]);

  const popUp = useMemo(() => ({ isOpen, open }), [isOpen, open]);
  return (
    <FormContext.Provider value={form}>
      <OpenContext.Provider value={popUp}>
        {children}
        {isOpen && <ContactModal form={form} onClose={close} />}
        <div role="status" data-furniture className="fixed bottom-4 left-4 right-4 z-[80] flex justify-center pointer-events-none">
          {form.missed && (
            <div
              className="pointer-events-auto flex flex-wrap items-center justify-center gap-x-5 gap-y-1 rounded-2xl border px-5 py-3"
              style={{ background: "var(--paper)", color: "var(--ink)", borderColor: "var(--ink-3)" }}
            >
              <span>{form.status === "sent" ? "Your message was sent." : form.error}</span>
              {form.status === "error" && (
                <button type="button" onClick={open} className="underline underline-offset-4 py-1 cursor-pointer">
                  Open it again
                </button>
              )}
              <button type="button" onClick={form.dismiss} className="underline underline-offset-4 py-1 cursor-pointer">
                Dismiss
              </button>
            </div>
          )}
        </div>
      </OpenContext.Provider>
    </FormContext.Provider>
  );
}
