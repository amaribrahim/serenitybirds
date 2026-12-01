/*
  The copy editor's document format, to and from copy.json.

    # Section
    <block>
    Text, on as many lines as you like
    </block>
*/
const OPEN = /^\s*<([a-z][a-z0-9-]*)>(.*)$/i;
const CLOSE = /^\s*<\/[^>]+>\s*$/;

export function parseDoc(text) {
  const json = {}, errors = [], seen = new Set();
  const lines = text.split(/\r?\n/);
  let section = "Copy";
  const put = (key, value, line) => {
    if (seen.has(key)) return errors.push(`Line ${line}: <${key}> is used twice`);
    seen.add(key);
    (json[section] ??= {})[key] = value.trim();
  };

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i], start = i + 1;
    if (!line.trim()) continue;
    if (line.startsWith("#")) { section = line.replace(/^#+/, "").trim() || "Copy"; continue; }
    const open = line.match(OPEN);
    if (!open) { errors.push(`Line ${start}: text outside a block`); continue; }

    const key = open[1].toLowerCase(), close = `</${key}>`, body = [];
    const closes = text => text.trimEnd().toLowerCase().endsWith(close);
    let rest = open[2];
    while (!closes(rest)) {
      body.push(rest);
      // another block opening or closing means this one was never closed
      const next = lines[i + 1];
      if (next === undefined || OPEN.test(next)) break;
      i++;
      rest = next;
      if (CLOSE.test(rest) && !closes(rest)) break;
    }
    if (closes(rest)) body.push(rest.trimEnd().slice(0, -close.length));
    else errors.push(`Line ${start}: <${key}> is never closed`);
    put(key, body.join("\n"), start);
  }
  return { json, errors };
}

export const formatDoc = json => Object.entries(json).map(([section, blocks]) =>
  [`# ${section}`, ...Object.entries(blocks).map(([key, text]) => `<${key}>\n${text}\n</${key}>`)].join("\n\n")
).join("\n\n\n") + "\n";
