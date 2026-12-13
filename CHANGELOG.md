# Changelog

## 1.1.1 — 2026-12-12

- **Faster Data-Only Quick Sync Before Obsidian Handoff:** `quickSync()` now passes `fileLibraries: []` and `fullTextLibraries: []` to `Zotero.Sync.Runner.sync`, syncing note/annotation metadata to Zotero Cloud without blocking on slow PDF attachment or full-text sync.
- **Version-Aware `obsidian://zotflow` Deep Links:** Appends `&v=<itemVersion>` (or `&sync=1` for newly created items) to `obsidian://zotflow` links so companion Obsidian bridge (`ZotLit + ZotFlow Bridge 2.9.2+`) automatically pulls missing or updated notes into ZotFlow's cache before opening (backwards-compatible with vanilla ZotFlow, which ignores extra query parameters).

## 1.1.0 — 2026-12-12

- **Colored Underlining (`U` mode):** Uses Zotero 7's native ProseMirror `underline` color mark (`<u style="text-decoration-color: …">`) from a new 3-way segmented mode switcher (`A` Text · `🖍` Highlight · `U` Underline) in the floating bar and a new `🖊️ Taxonomy Underline` right-click submenu. `Alt+0` / `🧹` clears text color, highlight, and colored underline together.
- **Text Formatting (`Aa`) Menu Inside Floating Bar:** Mirrors Zotero's Format Text menu right inside the selection palette (`B`, `I`, `U`, `S`, `X₂`, `X²`, `</> `, Heading 1–3, Paragraph, Monospaced, Bulleted List, To-do List, Numbered List, Block Quote, Math Block, Clear Formatting) with live active indicators.
- **5-Tier Studio Audio Pronunciation (`🔊`):** Added pronunciation button to the floating palette, note right-click menu, and PDF reader annotation right-click menu (Google Dictionary Studio MP3 → Oxford MP3 → Free Dictionary API → Google Neural TTS → offline speechSynthesis, US/UK accent selectable).
- **Default Note Font, Per-Note Font Override & Toolbar `F` Button:** Choose a default note font & size in Settings or click the compact **`F`** button in the note toolbar to switch fonts for **This note** or **All notes**, search all locally installed system fonts, or auto-load curated Google Fonts (such as Roboto Slab, Lora, Merriweather, Inter) when not installed locally.
- **Batch Update Library Notes (Font & Color):** Safe preview-first (dry run) batch tool in Settings (and `Tools → Taxonomy Note-Taker: Batch Update Notes & Settings…`) to replace or strip inline text colors, strip legacy `font-family` attributes, or reset per-note font overrides across selected notes, the current collection, or the entire library.
- **Obsidian Gem Icon & Compact Toolbar Fix:** Replaced `🚀 Obsidian` with a crisp Obsidian crystal SVG icon (icon-only by default) and tightened narrow-pane toolbar layout so native Zotero buttons no longer wrap or clip.
- **Direct `obsidian://` Launch with "Always Open" Checkbox & Zero Stuck Toast:** Added a one-time confirmation dialog with a real **"Always open obsidian:// links without asking"** checkbox, launching directly via `nsIHandlerInfo.launchWithURI` (eliminating Gecko's checkbox-less System Handler dialog), and eliminated the separate `ProgressWindow` launch toast window (replaced by an optional non-blocking in-editor pill).

## 1.0.0 — 2026-12-10

- Softer default prose color in all note editors (dark mode by default), so Pure White works as an emphasis color.
- Ten-color semantic palette: `Alt+1..9` text color, `Alt+Shift+8` explicit soft gray, `Alt+Shift+1..7` background highlight, `Alt+0` clear, `Alt+Shift+0` clear highlight.
- Floating quick-swatch bar above selections, with a text/background mode toggle.
- Taxonomy submenus in the note editor right-click menu, with color dots and shortcut hints.
- Colors are applied through the note editor's native ProseMirror marks (undo/redo, saving and sync behave exactly like the toolbar color picker).
- `🚀 Obsidian` toolbar button: flushes the note, optionally runs a quick sync, then opens it through ZotFlow.
- PDF reader annotation menu: `🚀 Open in Obsidian (Note + PDF Region)`, plus separate region / literature-note items, all vault-aware.
- Settings pane for every color, label, behavior and the Obsidian vault / library ID.
