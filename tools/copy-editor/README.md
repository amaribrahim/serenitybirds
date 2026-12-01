# Copy editor

Run the local preview and open `/tools/copy-editor/`. A, B and C switch both the preview and the document. Each version keeps its draft while the editor is open, including incomplete block tags. Save (or Cmd/Ctrl+S) writes the selected version. Hide editor expands the preview to the full window.

Each entry in `assets/serenity/versions.json` names a complete, independently editable copy file. To add a version, duplicate a copy file and add its filename under a new lowercase ID in the manifest. Host these files with the page and use `serenity.html?v=b` to link directly to version B. A is the default. Old S links select C.

## Reuse on another page

Point `config.json` at the page, its version manifest, and the local preview command. The page loads the selected file and calls `connectEditor({ json, files, version, asked, show })`. Pass absolute file URLs keyed by version ID, the set of block names the page renders, and a callback that renders an edited document. Mix `CopySave` into the local Python preview handler to enable saving.
