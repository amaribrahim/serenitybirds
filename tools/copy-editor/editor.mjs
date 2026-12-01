import { parseDoc, formatDoc } from "./doc.mjs";
import { nightToggle } from "./theme.mjs";

const $ = id => document.getElementById(id);
const doc = $("doc"), save = $("save"), panel = $("editor");
nightToggle($("night"), { key: "copy-editor-night" });
function showEditor(open) {
  panel.hidden = !open;
  $("show-editor").hidden = open;
  (open ? $("hide-editor") : $("show-editor")).focus();
}
$("hide-editor").onclick = () => showEditor(false);
$("show-editor").onclick = () => showEditor(true);

const config = await fetch(new URL("config.json", import.meta.url)).then(r => r.json());
document.title = `${config.title} copy`;

const drafts = new Map();
let page, version;
const say = (kind, text) => { $("status").className = kind; $("status").textContent = text; };
const active = () => drafts.get(version);

function newDraft(json) {
  return { base: json, preview: json, text: formatDoc(json), dirty: false, errors: [], saving: false, saveError: "" };
}

function update() {
  const draft = active();
  doc.disabled = !draft;
  save.disabled = !draft?.dirty || draft.saving || draft.errors.length > 0;
  for (const button of $("versions").children) {
    const id = button.dataset.version;
    button.setAttribute("aria-pressed", String(id === version));
    button.classList.toggle("dirty", Boolean(drafts.get(id)?.dirty));
  }
  if (!draft) return;
  page.show(draft.preview, version);
  if (draft.errors.length) return say("err", draft.errors.join("\n"));
  if (draft.saveError) return say("err", draft.saveError);
  const unused = page.unused(draft.preview);
  if (unused.length) return say("warn", `Unused blocks: ${unused.join(", ")}`);
  say("", draft.saving ? "Saving…" : draft.dirty ? "Unsaved changes" : "Saved");
}

async function select(id) {
  version = id;
  const url = new URL(location.href);
  url.searchParams.set("v", id);
  history.replaceState(null, "", url);
  if (!drafts.has(id)) {
    doc.value = "";
    update();
    say("", `Loading version ${id.toUpperCase()}…`);
    try {
      const r = await fetch(page.files[id]);
      if (!r.ok) throw new Error();
      const json = await r.json();
      if (!drafts.has(id)) drafts.set(id, newDraft(json));
    } catch {
      if (id === version) say("err", `Couldn't load version ${id.toUpperCase()}. Select it to retry.`);
      return;
    }
  }
  if (id !== version) return;
  doc.value = active().text;
  doc.setAttribute("aria-label", `Version ${id.toUpperCase()} copy`);
  update();
}

doc.addEventListener("input", () => {
  const draft = active();
  draft.text = doc.value;
  const { json, errors } = parseDoc(doc.value);
  draft.errors = errors;
  if (!errors.length) draft.preview = json;
  draft.dirty = errors.length > 0 || JSON.stringify(json) !== JSON.stringify(draft.base);
  draft.saveError = "";
  update();
});

async function store() {
  const draft = active();
  if (!draft?.dirty || draft.saving || draft.errors.length) return;
  const next = draft.preview;
  draft.saving = true;
  draft.saveError = "";
  update();
  const r = await fetch(page.files[version], { method: "PUT", body: JSON.stringify({ base: draft.base, next }) }).catch(() => null);
  draft.saving = false;
  if (r?.status === 204) {
    draft.base = next;
    draft.dirty = draft.errors.length > 0 || JSON.stringify(draft.preview) !== JSON.stringify(next);
  } else if (r?.status === 409) {
    draft.saveError = "The file changed on disk. Copy your draft before reloading.";
  } else {
    draft.saveError = `Save failed. Restart the local preview with ${config.start} and try again.`;
  }
  update();
}

const onKey = e => {
  if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "s") { e.preventDefault(); store(); }
};
addEventListener("keydown", onKey);
save.addEventListener("click", store);
addEventListener("beforeunload", e => { if ([...drafts.values()].some(d => d.dirty)) e.preventDefault(); });

window.openCopy = opened => {
  page = opened;
  const inside = $("page").contentWindow;
  inside.addEventListener("keydown", onKey);
  inside.addEventListener("click", e => {
    const a = e.target.closest("a[href]");
    if (a && !a.getAttribute("href").startsWith("#")) a.target = "_blank";
  }, true);
  if (!drafts.has(opened.version)) drafts.set(opened.version, newDraft(opened.json));
  $("versions").replaceChildren(...Object.keys(opened.files).map(id => {
    const button = document.createElement("button");
    button.type = "button";
    button.dataset.version = id;
    button.textContent = id.toUpperCase();
    button.setAttribute("aria-label", `Edit version ${id.toUpperCase()}`);
    button.onclick = () => select(id);
    return button;
  }));
  select(version || opened.version);
};

$("page").addEventListener("load", () => setTimeout(() => {
  if (!page) say("err", "The preview couldn't load its copy. Reload to try again.");
}, 3000));
const local = ["127.0.0.1", "localhost"].includes(location.hostname);
if (local) $("page").src = config.page + location.search;
else say("err", `The copy editor only works on the local preview. Run ${config.start}.`);
