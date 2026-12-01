// Each version has a sectioned document. Section names group blocks in the editor.
export const flatten = json => Object.assign(Object.create(null), ...Object.values(json));

export function pickVersion(list, params, aliases = {}) {
  const requested = (params.get("v") || (params.get("utm_content") || "").charAt(0)).toLowerCase();
  const version = Object.hasOwn(aliases, requested) ? aliases[requested] : requested;
  return list.includes(version) ? version : "a";
}

export const unusedBlocks = (copy, asked) => Object.keys(copy).filter(key => !asked.has(key));

export function connectEditor({ json, files, version, asked, show }) {
  if (!["127.0.0.1", "localhost"].includes(location.hostname) || parent === window) return;
  parent.openCopy?.({ json, files, version, show, unused: next => unusedBlocks(flatten(next), asked) });
}

const LINK = /\[([^\]]+)\]\(((?:[^()\s]|\([^()\s]*\))+)\)/g;
const SAFE = /^(https?:|mailto:|[^:]*$)/i;
const escape = s => s.replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
const inline = s => escape(s).replace(/\*([^*]+)\*/g, "<em>$1</em>").replace(/\n/g, "<br>");

export function toHTML(text) {
  let out = "", from = 0;
  for (const m of text.matchAll(LINK)) {
    if (!SAFE.test(m[2])) continue;
    out += `${inline(text.slice(from, m.index))}<a href="${escape(m[2])}">${inline(m[1])}</a>`;
    from = m.index + m[0].length;
  }
  return out + inline(text.slice(from));
}

export const toPlain = text => text.replace(LINK, "$1").replace(/\*([^*]+)\*/g, "$1").replace(/\s+/g, " ").trim();
