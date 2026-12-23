// ─── Contact form ───────────────────────────────────────────────────────────
// Shared by both contact forms (the CS page's modal and the photography About
// page) and by the /api/contact route that receives them.

export const CONTACT_FIELDS = ["name", "email", "subject", "message"] as const;
export type ContactField = (typeof CONTACT_FIELDS)[number];
type ContactValues = Record<ContactField, string>;
export type ContactErrors = Partial<Record<ContactField, string>>;

export const EMPTY_CONTACT: ContactValues = { name: "", email: "", subject: "", message: "" };

// The length check comes first: the pattern backtracks quadratically, so a long
// run of dots would hold the server for seconds. 254 is the longest real address.
export const isEmail = (v: string) => v.length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v);

/** The most a field may hold; the API turns back anything longer. */
const MAX_LENGTH: Record<ContactField, number> = { name: 200, email: 254, subject: 200, message: 10_000 };

export function tooLong(values: ContactValues): ContactErrors {
  const errs: ContactErrors = {};
  for (const field of CONTACT_FIELDS) {
    if (values[field].length > MAX_LENGTH[field]) errs[field] = `Keep the ${field} under ${MAX_LENGTH[field].toLocaleString("en-US")} characters`;
  }
  return errs;
}

export function validateContact(values: ContactValues): ContactErrors {
  const errs: ContactErrors = {};
  if (!values.name.trim()) errs.name = "Name is required";
  if (!values.email.trim()) errs.email = "Email is required";
  else if (!isEmail(values.email)) errs.email = "Enter a valid email";
  if (!values.subject.trim()) errs.subject = "Subject is required";
  if (!values.message.trim()) errs.message = "Message is required";
  return { ...errs, ...tooLong(values) };
}
