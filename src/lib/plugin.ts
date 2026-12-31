import { Resend } from "resend";

// Stemcell plugin sales: Square checkout (a one-time Square payment link per
// purchase), files delivered by email and on the /purchase page, buyer added
// to the Enigma Labs newsletter. Nothing is stored here: every check asks
// Square whether the order was paid.
//
// Server env (set in Vercel):
//   SQUARE_ACCESS_TOKEN, SQUARE_LOCATION_ID, SQUARE_WEBHOOK_SIGNATURE_KEY
//   SQUARE_ENVIRONMENT=sandbox (optional, for testing; default production)
//   RESEND_API_KEY, EMAIL_FROM (optional)
//   STEMCELL_MAC_URL, STEMCELL_WIN_URL  — where the files live (kept off the public repo)

export const PRICE_CENTS = 999;
export const PRODUCT_NAME = "Stemcell Plugin (Mac + Windows)";
export const PRODUCT_KEY = "stemcell-plugin";
export const SITE_URL = "https://stemcell.enigma-labs.com";
const NEWSLETTER_URL = "https://www.enigma-labs.com/api/newsletter/subscribe";

const SQUARE_API =
  process.env.SQUARE_ENVIRONMENT === "sandbox" ? "https://connect.squareupsandbox.com" : "https://connect.squareup.com";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Json = any;

/**
 * Calls the Square REST API; throws on a non-2xx response. No Square-Version
 * header, so it uses the API version set on the app in the Square dashboard.
 */
export async function square(path: string, init: { method?: string; body?: unknown } = {}): Promise<Json> {
  const res = await fetch(`${SQUARE_API}${path}`, {
    method: init.method || "GET",
    headers: {
      Authorization: `Bearer ${process.env.SQUARE_ACCESS_TOKEN}`,
      "Content-Type": "application/json",
    },
    body: init.body === undefined ? undefined : JSON.stringify(init.body),
    cache: "no-store",
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const detail = data?.errors?.[0]?.detail || res.statusText;
    throw new Error(`Square ${path} ${res.status}: ${detail}`);
  }
  return data;
}

// The plugin as an item in the Square catalog, with the plugin picture, so the
// checkout page shows the image. Made the first time it's needed, then reused.
const PRODUCT_IMAGE = "/stemcell-synth.png";
let variationPromise: Promise<string> | null = null;

async function findOrCreateVariation(origin: string): Promise<string> {
  const found = await square("/v2/catalog/search", {
    method: "POST",
    body: {
      object_types: ["ITEM"],
      query: { exact_query: { attribute_name: "name", attribute_value: PRODUCT_NAME } },
      limit: 1,
    },
  });
  const existing = found.objects?.find((o: Json) => !o.is_deleted);
  if (existing?.item_data?.variations?.[0]?.id) return existing.item_data.variations[0].id;

  const created = await square("/v2/catalog/object", {
    method: "POST",
    body: {
      idempotency_key: crypto.randomUUID(),
      object: {
        type: "ITEM",
        id: "#stemcell",
        item_data: {
          name: PRODUCT_NAME,
          description: "VST3 + AU for Mac, VST3 for Windows, plus standalone app. Instant download.",
          variations: [
            {
              type: "ITEM_VARIATION",
              id: "#stemcell-regular",
              item_variation_data: {
                name: "Regular",
                pricing_type: "FIXED_PRICING",
                price_money: { amount: PRICE_CENTS, currency: "USD" },
              },
            },
          ],
        },
      },
    },
  });
  const item = created.catalog_object;
  const variationId = item.item_data.variations[0].id as string;

  // Attach the plugin picture. If this fails the checkout still works, just without it.
  try {
    const img = await fetch(`${origin}${PRODUCT_IMAGE}`, { cache: "no-store" });
    if (!img.ok) throw new Error(`image ${img.status}`);
    const form = new FormData();
    form.append(
      "request",
      JSON.stringify({
        idempotency_key: crypto.randomUUID(),
        object_id: item.id,
        is_primary: true,
        image: { type: "IMAGE", id: "#stemcell-image", image_data: { name: "Stemcell plugin", caption: PRODUCT_NAME } },
      })
    );
    form.append("image_file", new Blob([await img.arrayBuffer()], { type: "image/png" }), "stemcell-synth.png");
    const res = await fetch(`${SQUARE_API}/v2/catalog/images`, {
      method: "POST",
      headers: { Authorization: `Bearer ${process.env.SQUARE_ACCESS_TOKEN}` },
      body: form,
    });
    if (!res.ok) throw new Error(`Square image upload ${res.status}: ${await res.text()}`);
  } catch (e) {
    console.error("Could not add the plugin image to the Square item", e);
  }
  return variationId;
}

function pluginVariation(origin: string): Promise<string> {
  if (!variationPromise) {
    variationPromise = findOrCreateVariation(origin).catch((e) => {
      variationPromise = null;
      throw e;
    });
  }
  return variationPromise;
}

export type Os = "mac" | "windows";

export function fileUrl(os: Os): string | undefined {
  return os === "mac" ? process.env.STEMCELL_MAC_URL : process.env.STEMCELL_WIN_URL;
}

/** Selling only makes sense once Square is set up and both builds are hosted. */
export function onSale(): boolean {
  return Boolean(
    process.env.SQUARE_ACCESS_TOKEN && process.env.SQUARE_LOCATION_ID && fileUrl("mac") && fileUrl("windows")
  );
}

export function downloadLink(orderId: string, os: Os, base = SITE_URL): string {
  return `${base}/api/download?order_id=${encodeURIComponent(orderId)}&os=${os}`;
}

/**
 * Makes a one-time Square checkout link for the plugin and returns its URL.
 * After paying, Square sends the buyer to /purchase?order_id=…
 */
export async function createCheckoutUrl(origin: string): Promise<string> {
  const locationId = process.env.SQUARE_LOCATION_ID;
  const note = "VST3 + AU for Mac, VST3 for Windows, plus standalone app. Instant download.";
  // Sell the catalog item (shows the plugin picture); fall back to a plain line if that fails.
  let lineItem: Json = {
    name: PRODUCT_NAME,
    quantity: "1",
    note,
    base_price_money: { amount: PRICE_CENTS, currency: "USD" },
  };
  try {
    lineItem = { catalog_object_id: await pluginVariation(origin), quantity: "1", note };
  } catch (e) {
    console.error("Could not use the Square catalog item", e);
  }
  const created = await square("/v2/online-checkout/payment-links", {
    method: "POST",
    body: {
      idempotency_key: crypto.randomUUID(),
      description: PRODUCT_NAME,
      order: {
        location_id: locationId,
        line_items: [lineItem],
        metadata: { product: PRODUCT_KEY },
      },
      checkout_options: { redirect_url: `${origin}/purchase`, ask_for_shipping_address: false },
    },
  });
  const link = created.payment_link;
  // The order id only exists once the link does, so add it to the return URL
  // now. If that fails the buyer still gets the emailed links (webhook).
  try {
    await square(`/v2/online-checkout/payment-links/${link.id}`, {
      method: "PUT",
      body: {
        payment_link: {
          version: link.version,
          checkout_options: {
            redirect_url: `${origin}/purchase?order_id=${encodeURIComponent(link.order_id)}`,
            ask_for_shipping_address: false,
          },
        },
      },
    });
  } catch (e) {
    console.error("Could not set the Square return URL", e);
  }
  return link.url as string;
}

export type PaidOrder = { orderId: string; email: string; name: string };

/** Returns the buyer if this is a fully paid Stemcell plugin order, else null. */
export async function paidOrder(orderId: string): Promise<PaidOrder | null> {
  if (!/^[A-Za-z0-9_-]{8,64}$/.test(orderId) || !process.env.SQUARE_ACCESS_TOKEN) return null;
  try {
    const { order } = await square(`/v2/orders/${orderId}`);
    if (!order || order.location_id !== process.env.SQUARE_LOCATION_ID) return null;
    if (order.metadata?.product !== PRODUCT_KEY) return null;
    if (order.state === "CANCELED") return null;

    let paid = 0;
    let email = "";
    let name = "";
    for (const tender of order.tenders ?? []) {
      if (!tender.payment_id) continue;
      const { payment } = await square(`/v2/payments/${tender.payment_id}`);
      if (payment?.status !== "COMPLETED") continue;
      paid += Number(payment.amount_money?.amount || 0) - Number(payment.refunded_money?.amount || 0);
      email ||= payment.buyer_email_address || "";
      const a = payment.billing_address || payment.shipping_address || {};
      name ||= [a.first_name, a.last_name].filter(Boolean).join(" ");
    }
    if (paid < PRICE_CENTS) return null;
    return { orderId: order.id, email, name };
  } catch (e) {
    console.error("Could not check Square order", e);
    return null;
  }
}

/**
 * Emails the download links and subscribes the buyer. Called from the webhook
 * and from /purchase (whichever comes first); Resend's idempotency key keeps
 * it to one email per order.
 */
export async function fulfill(order: PaidOrder): Promise<void> {
  if (!order.email) return;
  await Promise.allSettled([sendEmail(order.email, order.name, order.orderId), subscribe(order.email, order.name)]);
}

async function sendEmail(email: string, name: string, orderId: string) {
  if (!process.env.RESEND_API_KEY) return;
  const resend = new Resend(process.env.RESEND_API_KEY);
  const mac = downloadLink(orderId, "mac");
  const win = downloadLink(orderId, "windows");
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
  }, { idempotencyKey: `${PRODUCT_KEY}/${orderId}` });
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
