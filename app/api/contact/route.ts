import { Resend } from "resend";
import { NextResponse } from "next/server";
import { isEmail, tooLong } from "@/lib/contact";
import { EMAIL } from "@/lib/site";
import { contactEmailHtml, oneLine } from "@/lib/contactEmail";

// Created on first use, not at import: the build imports this module to
// collect route data, and Resend throws without an API key.
let resend: Resend | null = null;
const CONTACT_SECRET = process.env.CONTACT_SECRET;

// In-memory rate limiter: 3 submissions per IP per 15 minutes
const RATE_LIMIT_WINDOW_MS = 15 * 60 * 1000;
const RATE_LIMIT_MAX = 3;
const ipSubmissions = new Map<string, { count: number; resetAt: number }>();

function getClientIp(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) return forwarded.split(",")[0].trim();
  return request.headers.get("x-real-ip") ?? "unknown";
}

export async function POST(request: Request) {
  const ip = getClientIp(request);
  let counted = false;
  // A message that never went out doesn't use up a try
  const giveBack = () => {
    const used = ipSubmissions.get(ip);
    if (counted && used) used.count--;
  };
  try {
    const body = await request.json().catch(() => null);
    if (!body || typeof body !== "object") return NextResponse.json({ error: "All fields are required." }, { status: 400 });
    const { name, email, subject, message, website, openForMs } = body;

    // Honeypot: bots fill this hidden field, humans never see it. A browser
    // can still fill it for someone, so it says the message didn't go.
    if (website) {
      console.warn("contact: turned back a submission that filled the honeypot");
      return NextResponse.json({ error: "This looked automated, so it wasn't sent. Please email me instead." }, { status: 400 });
    }

    // Timing check: turn back submissions faster than 2 seconds (bots are instant).
    // The browser reports how long the form was open, so this can be wrong; it says
    // so instead of claiming success, and a person can simply press send again.
    if (typeof openForMs === "number" && openForMs < 2000) {
      return NextResponse.json(
        { error: "That was quick! Please press send again." },
        { status: 400 }
      );
    }

    // Anything but a non-empty string (a number, an array, an object) is rejected
    // here rather than stringified into the email.
    const fields = [name, email, subject, message];
    if (!fields.every((f) => typeof f === "string" && f.trim())) {
      return NextResponse.json(
        { error: "All fields are required." },
        { status: 400 }
      );
    }

    const [long] = Object.values(tooLong({ name, email, subject, message }));
    if (long) {
      return NextResponse.json({ error: `${long}.` }, { status: 400 });
    }

    if (!isEmail(email)) {
      return NextResponse.json(
        { error: "Invalid email address." },
        { status: 400 }
      );
    }

    // Rate limiting, after the checks above so a typo doesn't use up a try
    const now = Date.now();
    for (const [key, { resetAt }] of ipSubmissions) if (now >= resetAt) ipSubmissions.delete(key);
    const record = ipSubmissions.get(ip);
    if (record) {
      if (record.count >= RATE_LIMIT_MAX) {
        return NextResponse.json(
          { error: "That's a few messages in a row. Please wait 15 minutes, or email me instead." },
          { status: 429 }
        );
      }
      record.count++;
    } else {
      ipSubmissions.set(ip, { count: 1, resetAt: now + RATE_LIMIT_WINDOW_MS });
    }

    counted = true;

    // The message still goes out without it, just with nothing to verify it by
    if (!CONTACT_SECRET) console.error("contact: CONTACT_SECRET is not set");
    resend ??= new Resend(process.env.RESEND_API_KEY);
    const { error } = await resend.emails.send({
      from: "Website Contact <onboarding@resend.dev>",
      to: EMAIL,
      subject: `[Website] ${oneLine(subject)}`,
      replyTo: email,
      html: contactEmailHtml({ name, email, subject, message }, CONTACT_SECRET ?? "not set"),
    });

    if (error) {
      console.error("contact: Resend refused the message:", error.name);
      giveBack();
      return NextResponse.json(
        { error: "The message didn't go through. Please try again, or email me instead." },
        { status: 502 }
      );
    }

    return NextResponse.json({ success: true });
  } catch (err) {
    giveBack();
    console.error("contact: failed:", err instanceof Error ? err.message : "unknown error");
    return NextResponse.json(
      { error: "The message didn't go through. Please try again, or email me instead." },
      { status: 500 }
    );
  }
}
