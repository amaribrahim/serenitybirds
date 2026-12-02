// The iPhone frame is the default; only the exact value ?frame=none leaves the plain player.
export const frameFrom = search => new URLSearchParams(search).get("frame") === "none" ? "" : "iphone";
