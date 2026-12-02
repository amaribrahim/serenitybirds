// Waitlist logic, kept apart from the page so node can test it.

// The address trimmed and lower-cased, or null if it can't be one.
export function cleanEmail(raw) {
  const s = String(raw ?? "").trim().toLowerCase();
  if (!s || s.length > 254 || /\s/.test(s)) return null;
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s) ? s : null;
}

// The JSON body PostHog's /i/v0/e/ takes for one page event.
export function eventBody({ key, event, session, attrib, props, url }) {
  return {
    api_key: key, event: "web_" + event, distinct_id: "web-" + session,
    properties: {
      ...attrib, ...props, $current_url: url, $referrer: attrib.referrer,
      $process_person_profile: false, $lib: "serenity-page"
    }
  };
}

// Kit (kit.com) form the waitlist posts to. Double opt-in is on, so people confirm by email.
export const KIT_URL = "https://app.kit.com/forms/10271372/subscriptions";

// "iphone" or "android" from the user agent, or null when we can't tell.
export function platformFromUA(ua) {
  const s = String(ua ?? "");
  if (/android/i.test(s)) return "android";
  if (/iphone|ipad|ipod/i.test(s)) return "iphone";
  return null;
}

// Posts the email (and the platform, when chosen) to Kit; resolves true when Kit took it. `fetch` is injected for tests.
export async function subscribe({ email, platform, fetch }) {
  const body = new URLSearchParams();
  body.set("email_address", email);
  if (platform) body.set("fields[platform]", platform);
  try {
    const r = await fetch(KIT_URL, { method: "POST", headers: { Accept: "application/json" }, body });
    if (!r.ok) return false;
    let json;
    try { json = await r.json(); } catch { return true; }
    return json?.status === undefined || json.status === "success";
  } catch { return false; }
}
