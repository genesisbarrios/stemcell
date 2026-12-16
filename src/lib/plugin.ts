import Stripe from "stripe";
import { Resend } from "resend";

// Stemcell plugin sales: Stripe Embedded Checkout, files delivered by email and
// on the /purchase page, buyer added to the Enigma Labs newsletter.
//
// Server env (set in Vercel):
//   STRIPE_SECRET_KEY, STRIPE_WEBHOOK_SECRET, NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY
//   RESEND_API_KEY, EMAIL_FROM (optional)
//   STEMCELL_MAC_URL, STEMCELL_WIN_URL  — where the zips live (kept off the public repo)

export const PRICE_CENTS = 999;
export const PRODUCT_NAME = "Stemcell Plugin (Mac + Windows)";
export const SITE_URL = "https://stemcell.enigma-labs.com";
const NEWSLETTER_URL = "https://www.enigma-labs.com/api/newsletter/subscribe";

let client: Stripe | null = null;
export function stripe(): Stripe {
  if (!client) client = new Stripe(process.env.STRIPE_SECRET_KEY as string);
  return client;
}

export type Os = "mac" | "windows";

export function fileUrl(os: Os): string | undefined {
  return os === "mac" ? process.env.STEMCELL_MAC_URL : process.env.STEMCELL_WIN_URL;
}

/** Selling only makes sense once Stripe is set up and both builds are hosted. */
export function onSale(): boolean {
  return Boolean(process.env.STRIPE_SECRET_KEY && fileUrl("mac") && fileUrl("windows"));
}

export function downloadLink(sessionId: string, os: Os, base = SITE_URL): string {
  return `${base}/api/download?session_id=${encodeURIComponent(sessionId)}&os=${os}`;
}

/** Returns the session if it's a paid Stemcell plugin purchase, else null. */
export async function paidSession(sessionId: string): Promise<Stripe.Checkout.Session | null> {
  if (!/^cs_[A-Za-z0-9_]+$/.test(sessionId)) return null;
  try {
    const s = await stripe().checkout.sessions.retrieve(sessionId);
    if (s.payment_status !== "paid" || s.metadata?.product !== "stemcell-plugin") return null;
    return s;
  } catch {
    return null;
  }
}

/**
 * Emails the download links and subscribes the buyer, once per purchase.
 * Called from the webhook and from /purchase (whichever comes first); the
 * PaymentIntent's metadata records that it ran.
 */
export async function fulfill(session: Stripe.Checkout.Session): Promise<void> {
  const piId = typeof session.payment_intent === "string" ? session.payment_intent : session.payment_intent?.id;
  if (!piId) return;
  const pi = await stripe().paymentIntents.retrieve(piId);
  if (pi.metadata?.fulfilled === "1") return;
  await stripe().paymentIntents.update(piId, { metadata: { fulfilled: "1" } });

  const email = session.customer_details?.email;
  if (!email) return;
  const name = session.customer_details?.name ?? "";

  await Promise.allSettled([sendEmail(email, name, session.id), subscribe(email, name)]);
}

async function sendEmail(email: string, name: string, sessionId: string) {
  if (!process.env.RESEND_API_KEY) return;
  const resend = new Resend(process.env.RESEND_API_KEY);
  const mac = downloadLink(sessionId, "mac");
  const win = downloadLink(sessionId, "windows");
  const hi = name ? `Hi ${escapeHtml(name.split(" ")[0])},` : "Hi,";
  const btn =
    "display:inline-block;background:#3fd8f0;color:#0b0b0a;padding:12px 22px;text-decoration:none;font-weight:700;letter-spacing:2px;font-size:13px;margin:4px 8px 4px 0";
  await resend.emails.send({
    from: process.env.EMAIL_FROM || "Stemcell by Enigma Labs <plugins@enigma-labs.com>",
    to: email,
    subject: "Your Stemcell plugin download",
    html: `<div style="background:#0b0b0a;color:#e8e4dc;font-family:Helvetica,Arial,sans-serif;padding:32px">
  <p style="color:#3fd8f0;letter-spacing:3px;font-size:12px;margin:0 0 16px">STEMCELL PLUGIN</p>
  <p>${hi}</p>
  <p>Thanks for buying Stemcell. Your downloads:</p>
  <p><a href="${mac}" style="${btn}">MAC</a><a href="${win}" style="${btn}">WINDOWS</a></p>
  <p style="color:#8a877f;font-size:13px">Keep this email — these links work any time you need to reinstall.</p>
  <p style="color:#8a877f;font-size:13px">Questions? Reply to this email or write to info@enigma-labs.com.</p>
  <p style="color:#8a877f;font-size:12px;margin-top:28px">Enigma Labs · <a href="https://www.enigma-labs.com" style="color:#8a877f">enigma-labs.com</a></p>
</div>`,
    text: `Thanks for buying Stemcell.\n\nMac: ${mac}\nWindows: ${win}\n\nKeep this email; these links work any time you need to reinstall.\nQuestions: info@enigma-labs.com`,
    replyTo: "info@enigma-labs.com",
  });
}

async function subscribe(email: string, name: string) {
  await fetch(NEWSLETTER_URL, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      email,
      name,
      pluginsTemplates: true,
      interest: "stemcell-plugin",
      formSource: "plugin",
      website: "",
      formLoadedAt: Date.now() - 10_000,
    }),
  });
}

function escapeHtml(s: string) {
  return s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);
}
