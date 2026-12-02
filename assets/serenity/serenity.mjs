/*
  Serenity Birdscapes page.
  Copy files are listed in versions.json (run serve.command to edit them beside the page). Links and keys live in CONFIG below.

  Copy versions: ?v=b loads the B copy file. No ?v= is version a.
  Layout: laptops get the wide 16:9 player; ?layout=narrow shows the narrow column instead. Combine freely: ?v=b&layout=narrow
  Tag shared links with ?utm_source=..., e.g. ?utm_source=qr or ?utm_source=pasadena-audubon&v=s
  Analytics: PostHog events named web_* (no cookies, no person profiles), only on serenitybirds.com.

  The PostHog project key is public by design: it can only send events.
*/
import { isLiveHost } from "./site.mjs";
import { frameFrom } from "./frame.mjs";
import { playsAfterSwitch } from "./player-state.mjs";
import { cleanEmail, eventBody, subscribe, platformFromUA } from "./waitlist.mjs";
import { flatten, pickVersion, toHTML, toPlain, connectEditor } from "./copy-core.mjs";

const CONFIG = {
  product: "serenity-birdscapes",
  testflightUrl: "https://testflight.apple.com/join/E7mVsDQ9",

  posthogHost: "https://us.i.posthog.com",
  posthogKey: "phc_kF8GUqW5xdrx7mxpK4M3HsZbXJ7e6UdFd3KrzdjBbskV",   // the app's project; page events are web_*

  // Shown only if copy.json can't be loaded.
  fallback: { Page: { name: "Serenity Birdscapes", button: "Try it on iPhone" } }
};

const C = CONFIG;
const $ = id => document.getElementById(id);
const q = new URLSearchParams(location.search);
// Laptops get the wide 16:9 player; ?layout=narrow keeps the narrow column (phones look the same either way).
const layout = q.get("layout") === "narrow" ? "narrow" : "wide";
document.documentElement.dataset.layout = layout;
if (frameFrom(location.search)) document.documentElement.dataset.frame = frameFrom(location.search);   // a phone is drawn around the video by default; ?frame=none leaves the plain player
const counting = isLiveHost(location.hostname);   // local previews count nothing

// The public page only loads the selected version.
async function loadJSON(url) {
  const r = await fetch(url, { signal: AbortSignal.timeout?.(8000) });
  if (!r.ok) throw new Error(`Failed to load ${url}: ${r.status}`);
  return r.json();
}
let files, json, v = "a";
try {
  const manifest = new URL("versions.json", import.meta.url);
  const names = await loadJSON(manifest);
  files = Object.fromEntries(Object.entries(names).map(([id, name]) => [id, new URL(name, manifest).href]));
  v = pickVersion(Object.keys(files), q, { s: "c" });
  json = await loadJSON(files[v]);
} catch (err) { console.error(err); }
let copy = flatten(json || C.fallback);
const asked = new Set();
const t = key => { asked.add(key); return copy[key] ?? ""; };

// ---- session id (storage can throw in private modes)
const newId = () => Math.random().toString(36).slice(2, 12);
let session;
try {
  session = sessionStorage.getItem("fd_s");
  if (!session) { session = newId(); sessionStorage.setItem("fd_s", session); }
} catch { session = newId(); }

const attrib = {
  product: C.product, variant: json ? v : "copy-error", session,
  utm_source: q.get("utm_source"), utm_medium: q.get("utm_medium"),
  utm_campaign: q.get("utm_campaign"), utm_content: q.get("utm_content"),
  layout,
  referrer: document.referrer ? document.referrer.slice(0, 500) : null,
  path: location.pathname.slice(0, 200)
};

// ---- analytics: PostHog
// Resolves true when the event was accepted (or in a local preview), false on a network error or a refusal.
async function track(event, props = {}) {
  if (!counting) { console.info("[page preview]", event, props); return true; }
  if (!C.posthogKey) return false;
  try {
    const r = await fetch(`${C.posthogHost}/i/v0/e/`, {
      method: "POST", keepalive: true, headers: { "Content-Type": "application/json" },
      body: JSON.stringify(eventBody({ key: C.posthogKey, event, session, attrib, props, url: location.href }))
    });
    return r.ok;
  } catch { return false; }
}

// ---- fill the page. Runs again on every edit in the copy editor. Empty text hides its element.
function render() {
  for (const el of document.querySelectorAll("[data-copy]")) {
    const text = t(el.dataset.copy);
    el.innerHTML = toHTML(text);
    el.hidden = !text;
  }
  for (const el of document.querySelectorAll("[data-copy-placeholder]")) el.placeholder = toPlain(t(el.dataset.copyPlaceholder));
  const [name, tagline, subtext] = ["name", "tagline", "subtext"].map(key => toPlain(t(key)));
  document.title = [name, tagline === name ? subtext : tagline].filter(Boolean).join(": ");
  $("mark").setAttribute("aria-label", `${toPlain(t("name"))}, top of page`);
  fitCopy();
}

// text too long for the video scrolls; a fade at the bottom shows there's more
const copyBox = $("read");
function fitCopy() {
  const more = copyBox.scrollHeight - copyBox.scrollTop - copyBox.clientHeight > 4;
  copyBox.classList.toggle("is-cut", more);
}
copyBox.addEventListener("scroll", fitCopy, { passive: true });
new ResizeObserver(fitCopy).observe(copyBox);

for (const a of document.querySelectorAll("[data-get]")) {
  a.href = C.testflightUrl;
  a.addEventListener("click", () => track("testflight_click", { where: a.dataset.where }));
}

// ---- waitlist: the state on #wl (closed, open, sending, done, error) decides in CSS what shows
const wl = $("wl"), wlForm = $("waitlist"), wlInput = wlForm.elements.email;
const wlState = s => { wl.dataset.state = s; wlForm.querySelector("[type=submit]").disabled = s === "sending"; };
const isLocal = /^(127\.0\.0\.1|localhost)$/.test(location.hostname);
const wlGuess = platformFromUA(navigator.userAgent);
if (wlGuess) wlForm.querySelector(`[name=platform][value=${wlGuess}]`).checked = true;
let wlOpened = false;
$("wl-open").addEventListener("click", () => {
  wlState("open");
  wlInput.focus();
  if (!wlOpened) { wlOpened = true; track("waitlist_open"); }
});
wlInput.addEventListener("input", () => wlInput.setCustomValidity(""));
wlForm.addEventListener("submit", async e => {
  e.preventDefault();
  const email = cleanEmail(wlInput.value);
  if (!email) { wlInput.setCustomValidity("Enter a valid email address."); wlInput.reportValidity(); return; }
  wlInput.setCustomValidity("");
  wlState("sending");
  const platform = wlForm.elements.platform.value || null;
  // only the live site reaches Kit; any other host (local, LAN, a preview) just logs, as track() does
  const ok = !counting ? (console.info("[page preview] kit subscribe", { email, platform }), true)
    : await subscribe({ email, platform, fetch: window.fetch.bind(window) });
  if (ok) track("waitlist_join", { where: listen.classList.contains("is-ended") ? "ended" : "hero", platform });   // PostHog only counts: no email
  wlState(ok ? "done" : "error");
});
// Local previews only: ?wl=open|sending|done|error shows that state, for screenshots.
if (isLocal && q.get("wl")) { wlState(q.get("wl")); if (q.get("wl") !== "done") wlInput.value = "amar@example.com"; }

// ---- footer: Privacy and Credits open their text in place; opening one closes the other
const foldButtons = [...document.querySelectorAll("[data-fold]")];
for (const b of foldButtons) b.addEventListener("click", () => {
  const open = b.getAttribute("aria-expanded") !== "true";
  for (const o of foldButtons) {
    const on = o === b && open;
    o.setAttribute("aria-expanded", String(on));
    $(o.dataset.fold).hidden = !on;
  }
});

// ---- place videos: the tabs in the HTML are the list of places. One player, no native controls:
// the copy sits on the video whenever it isn't playing, a tap anywhere plays or pauses.
const player = $("player"), listen = $("listen"), stage = $("stage"), cta = $("cta"), pauseBtn = $("pause");
const placeButtons = [...document.querySelectorAll("[data-place]")];
let place = placeButtons.find(b => b.getAttribute("aria-pressed") === "true") || placeButtons[0];
const furthest = {}, sent = {};   // whole seconds per place: furthest reached, and last reported

function reportWatched(name = place.dataset.place) {
  if (!(name in furthest) || furthest[name] <= (sent[name] ?? -1)) return;
  sent[name] = furthest[name];
  track("video_watched", { place: name, seconds: sent[name] });
}
function setPlaceLabel() {
  player.setAttribute("aria-label", `Screen recording of the app at ${toPlain(place.querySelector(".name").textContent)}`);
}
// The page's look follows the player: is-playing hides the copy, is-ended turns the play button into replay.
function sync() {
  const playing = !player.paused && !player.ended;
  listen.classList.toggle("is-playing", playing);
  listen.classList.toggle("is-ended", player.ended);
  listen.classList.toggle("is-started", playing || player.ended || player.currentTime > 0);
  if (!playing) listen.classList.remove("is-loading");
  cta.dataset.where = player.ended ? "ended" : "hero";
  $("play").setAttribute("aria-label", player.ended ? "Play again" : "Play");
}
function showProgress() {
  const p = player.duration ? player.currentTime / player.duration : 0;
  pauseBtn.style.setProperty("--p", String(Math.min(1, p)));   // fills the ring around the pause button
}
const playNow = () => player.play().catch(() => {});

// ---- the glow: the current frame (or the poster before there is one) drawn tiny and blurred behind the whole page
const glow = $("glow"), paint = glow.getContext("2d"), posterImg = new Image();
let glowTimer = 0;
function paintGlow() {
  const src = player.readyState >= 2 ? player : posterImg;
  try { if (src === player || posterImg.complete) paint.drawImage(src, 0, 0, glow.width, glow.height); } catch {}
}
function glowFollows(on) { clearInterval(glowTimer); if (on) glowTimer = setInterval(paintGlow, 150); }
posterImg.addEventListener("load", paintGlow);
posterImg.src = place.dataset.poster;

function choosePlace(button) {
  reportWatched();
  const resume = playsAfterSwitch(player);   // read before the pause below
  player.pause();
  place = button;
  for (const b of placeButtons) b.setAttribute("aria-pressed", String(b === button));
  player.poster = posterImg.src = button.dataset.poster;
  player.src = button.dataset.video;
  showProgress();
  setPlaceLabel();
  if (resume) playNow();
}
for (const b of placeButtons) b.addEventListener("click", () => {
  if (b !== place) choosePlace(b);   // the same place does nothing; play and pause are the buttons and the video
});
$("play").addEventListener("click", e => { e.stopPropagation(); playNow(); });
$("pause").addEventListener("click", e => { e.stopPropagation(); player.pause(); });
stage.addEventListener("click", e => {
  if (e.target.closest("a, button, input, form, label, .wl")) return;   // the copy's own links, buttons and the waitlist
  if (String(getSelection?.() ?? "")) return;            // someone selecting text
  if (!player.paused && !player.ended) player.pause(); else playNow();
});

player.addEventListener("play", () => {
  furthest[place.dataset.place] ??= 0;   // a place counts as played from its first start
  track("video_play", { place: place.dataset.place });
  if (player.readyState < 3) listen.classList.add("is-loading");
  sync();
});
player.addEventListener("waiting", () => listen.classList.add("is-loading"));
player.addEventListener("playing", () => { listen.classList.remove("is-loading"); glowFollows(true); sync(); });
player.addEventListener("pause", () => { glowFollows(false); paintGlow(); sync(); });
player.addEventListener("emptied", () => { glowFollows(false); sync(); });
player.addEventListener("error", () => { listen.classList.remove("is-loading"); glowFollows(false); sync(); });
player.addEventListener("loadeddata", paintGlow);
player.addEventListener("seeked", paintGlow);
player.addEventListener("timeupdate", () => {
  const name = place.dataset.place, s = Math.floor(player.currentTime);
  if (s > (furthest[name] ?? -1)) furthest[name] = s;
  showProgress();
});
player.addEventListener("ended", () => {
  const name = place.dataset.place;
  furthest[name] = Math.max(furthest[name] ?? 0, Math.floor(player.duration) || 0);
  reportWatched();
  glowFollows(false);
  showProgress();
  sync();
});
addEventListener("pagehide", () => reportWatched());
document.addEventListener("visibilitychange", () => { if (document.visibilityState === "hidden") reportWatched(); });

render();
setPlaceLabel();
sync();
track("view");

// ---- inside the local copy editor (tools/copy-editor), show edits as they're typed
if (json) connectEditor({
  json, files, asked, version: v,
  show(next, version) { copy = flatten(next); v = version; render(); }
});
