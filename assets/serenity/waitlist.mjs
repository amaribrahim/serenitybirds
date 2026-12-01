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
