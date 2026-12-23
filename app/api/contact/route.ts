import { Resend } from "resend";
import { NextResponse } from "next/server";
import { isEmail, tooLong } from "@/lib/contact";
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
  try {
    const { name, email, subject, message, website, openForMs } =
      await request.json();

    // Honeypot: bots fill this hidden field, humans never see it
    if (website) {
      console.warn("contact: dropped a submission that filled the honeypot");
      return NextResponse.json({ success: true });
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

    // Rate limiting
    const ip = getClientIp(request);
    const now = Date.now();
    for (const [key, { resetAt }] of ipSubmissions) if (now >= resetAt) ipSubmissions.delete(key);
    const record = ipSubmissions.get(ip);
    if (record) {
      if (record.count >= RATE_LIMIT_MAX) {
        return NextResponse.json(
          { error: "Too many submissions. Please try again later." },
          { status: 429 }
        );
      }
      record.count++;
    } else {
      ipSubmissions.set(ip, { count: 1, resetAt: now + RATE_LIMIT_WINDOW_MS });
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

    // The message still goes out without it, just with nothing to verify it by
    if (!CONTACT_SECRET) console.error("contact: CONTACT_SECRET is not set");
    resend ??= new Resend(process.env.RESEND_API_KEY);
    const { error } = await resend.emails.send({
      from: "Website Contact <onboarding@resend.dev>",
      to: "kanaskiehenry@gmail.com",
      subject: `[Website] ${oneLine(subject)}`,
      replyTo: email,
      html: contactEmailHtml({ name, email, subject, message }, CONTACT_SECRET ?? "not set"),
    });

    if (error) {
      console.error("contact: Resend refused the message:", error.name);
      return NextResponse.json(
        { error: "Failed to send email." },
        { status: 500 }
      );
    }

    return NextResponse.json({ success: true });
  } catch (err) {
    console.error("contact: failed:", err instanceof Error ? err.message : "unknown error");
    return NextResponse.json(
      { error: "Something went wrong." },
      { status: 500 }
    );
  }
}
