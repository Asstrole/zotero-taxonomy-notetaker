<h1><img src="addon/content/icons/icon.svg" width="38" align="absmiddle" alt="Taxonomy Note-Taker icon"> Taxonomy Note-Taker for Zotero</h1>

Keyboard-first **semantic text colors, background highlights, and colored underlines** for the Zotero 7+ note editor, a **fully customizable truncated floating palette** (show or hide any individual color swatch `1..9` + Soft Gray, any mode button `[A]` / `[🖍]` / `[U]`, or any tool `Aa` / `🧹` / `🔊`), **customizable default and per-note fonts** (`F` toolbar picker + live library-wide typography), an embedded **`Aa` text-formatting dropdown** and **studio audio pronunciation (`🔊`)**, a **preview-first Batch Update Library Notes tool**, a **softer default prose color**, and **one-click Obsidian bridge buttons** (via [ZotFlow](https://github.com/duanxianpi/obsidian-zotflow)) for notes and PDF annotations.

It started as a feature request for [Better Notes](https://github.com/windingwind/zotero-better-notes/discussions/1195): coloring a phrase in Zotero normally takes *select → move to the `A` toolbar icon → open the palette → pick one of a few swatches*. With this plugin it is **one keystroke or one click**, using a palette you define.

> **Companion Research Suite:**
> - **[Taxonomy PDF Triage for Zotero 7](https://github.com/Asstrole/zotero-taxonomy-triage)** — optional verbatim-grounded AI first-pass PDF highlighter that automatically inherits your live custom palette from this plugin.
> - **[Taxonomy Note-Taker for Obsidian](https://github.com/Asstrole/obsidian-taxonomy-notetaker)** — identical 3-mode floating palette, colored underlines, `Aa` formatting, `🔊` pronunciation, `Alt+1..9` shortcuts, and `[!tnt-1..9]` visual summary boxes in Obsidian.
> - **[ZotLit + ZotFlow Bridge](https://github.com/Asstrole/obsidian-zotlit-zotflow-bridge)** — seamless split-pane PDF & note sync across Zotero 7 and Obsidian.

![Floating swatch bar preview](docs/preview.svg)

### Visual Taxonomy Summary Notes (`📊`)

Click the **`📊`** button in the PDF Reader toolbar, right-click any PDF/parent item in the library tree, or right-click any note (**📊 Extract Taxonomy Digest**) to generate color-grouped visual summary child notes with clickable `zotero://open-pdf/...` page/annotation back-links:

![Zotero 7 Visual Taxonomy Summary Child Note](docs/summary-boxes.svg)

## Features

| Feature | What it does |
|---|---|
| **Soft default prose** | Uncolored note text renders in `#B0B4BC` (configurable, dark mode by default). Only CSS is injected; raw note HTML is never touched. |
| **Default & per-note fonts (`F`)** | Choose a global Default Note Font & size in Settings (applies live across your entire library), or click the compact **`F`** toolbar button to pick curated fonts, search all locally installed system fonts, or override a single note. Includes optional Google Fonts fallback (e.g. *Roboto Slab*, *Lora*, *Merriweather*, *Inter*). |
| **`Alt+1` … `Alt+9`** | Applies palette text colors 1–9 to the selection. |
| **`Alt+Shift+8`** | Applies an explicit soft-gray text color. |
| **`Alt+Shift+1` … `Alt+Shift+7`** | Applies palette colors 1–7 as a **background highlight** (Zotero's 50% alpha convention, e.g. `#ffd40080`). |
| **Colored underlines (`U`)** | Uses Zotero 7's native ProseMirror `underline` color mark (`<u style="text-decoration-color: …">`) via the floating bar's `U` mode or right-click `🖊️ Taxonomy Underline`. |
| **`Alt+0` / `Alt+Shift+0`** | Clears text color, highlight **and** colored underline / clears only the highlight. |
| **`Alt+R` / `Alt+M` / `Alt+P`** | **`Alt+R`** repeats your most recently applied text color, highlight, or colored underline on a new selection in one keystroke; **`Alt+M`** cycles the floating bar between `A` Text, `🖍` Highlight, and `U` Underline; **`Alt+P`** (or **`Ctrl+Shift+Click`**) opens the floating palette at your cursor with zero text selected. |
| **PDF Annotations → Visual Summary Notes (`📊`)** | Right-click any PDF or parent item in the library tree, right-click a PDF annotation, or click `📊` in the PDF Reader toolbar to build a color-grouped Visual Summary child note (or Markdown clipboard export) with dynamic category boxes, comment sub-bullets, and clickable `zotero://open-pdf/…&annotation=` page back-links. |
| **Extract Taxonomy Digest (`📊`)** | Right-click any note → **📊 Extract Taxonomy Digest** to **Copy Digest as Markdown** or **Create Summary Note** automatically grouping every color-coded passage (text, highlight & colored underline) into matching colored summary boxes under its live semantic meaning. |
| **Shareable Taxonomy Codebook (`.md` / Note) & Universal Sync (Zotero ⇄ Obsidian)** | Click **📄 Export Codebook (.md / Note)…** to save a human-readable & reloadable Markdown Codebook file, copy Markdown, or save a standalone Zotero Note (`#taxonomy-codebook`). Click **📂 Import Shared Taxonomy (.md / Pack / JSON)…** to preview and import from any `.md` Codebook, saved Zotero Note, Full Research Methodology Pack / Batch Triage Report from `Taxonomy PDF Triage v1.6.0+`, plain Markdown legend table, or Palette JSON (100% compatible with [Taxonomy Note-Taker for Obsidian](https://github.com/Asstrole/obsidian-taxonomy-notetaker) `1.5.0+`). |
| **Below-Selection AI "Zing" Strip & Live Style Sample *(Optional, with Taxonomy PDF Triage v1.8.0+)*** | Zero hard dependency & zero API keys stored here: when **[Taxonomy PDF Triage `v1.8.0+`](https://github.com/Asstrole/zotero-taxonomy-triage)** is also installed, selecting a sentence or paragraph (`≥ 60` chars, configurable) inside Zotero's Note Editor floats a high-contrast frosted-glass **AI Zing strip** *below* your selection plus an **auto-displayed Live Style Sample Card** rendered in your live custom Zotero palette colors (pauses on hover, auto-fades after ~7s, toggleable with `👁`). Click **`✨ Zing`** to apply verbatim-verified **Layered** (**Same-Color** or **⇄ Cross-Code**), **Highlight**, **Text**, or **Underline** marks in **one atomic ProseMirror transaction** (native `Ctrl+Z` + 1-click **`↩ Undo`**, **`Try Sparse`**, and **`⇄ Cross-Code`** toast buttons), while strictly protecting citations, math, code, links, and existing manual highlights. |
| **1-Click `📊 Insert Taxonomy Card` (On-the-Fly Compact Card Image & HTML)** | Click **`📊`** right on the floating selection bar (or Note Editor right-click → **📊 Insert Taxonomy Card**) with a live **`🌙 Dark` / `☀️ Light`** toggle to insert a crisp 2× HiDPI **🖼️ Visual Summary Card Image**, editable **📝 Visual Summary Boxes (HTML)**, a **🎨 Compact Color Key Card Image**, or an editable **📋 Color Key Table** right inside your Zotero note. |
| **Cross-App Copy for Obsidian (Preserves Colors)** | Right-click any selection or note → **`📋 Copy Selection / Note for Obsidian (Keep Colors)`** to convert Zotero note HTML into clean Obsidian Markdown preserving every semantic highlight, text color, and colored underline (and automatically stripping pasted dark-mode background wrappers). |
| **Customizable Truncated Floating Bar (`A` / `🖍` / `U` + `Aa` + `📊` + `🔊`)** | Select 2+ characters — or press **`Alt+P`** / **`Ctrl+Shift+Click`** at your cursor with no text selected — to reveal a floating pill with 1-click mode switching (`A` Text · `🖍` Highlight · `U` Underline), color dots, an embedded **`Aa` Format Text dropdown** (including **`🔤 Note Font ▸`**), `🧹` Clear, **`📊` Insert Taxonomy Card**, and `🔊` Studio Audio Pronunciation. Uncheck any color (`1..9` + Soft Gray) in Settings to hide it from the floating bar & right-click menus (existing colored passages still extract cleanly in Digest & Batch tools), or toggle individual mode/tool buttons — leaving only 1 mode checked auto-selects it and hides the mode-switcher pill with zero trailing dividers. |
| **Studio audio pronunciation (`🔊`)** | 5-tier pronunciation engine (Google Dictionary Studio MP3 → Oxford MP3 → Free Dictionary API → Google Neural TTS → offline `speechSynthesis`) available in the floating bar, note right-click menu, and PDF reader annotation menu (US/UK accent selectable). |
| **Batch update library notes** | Safe preview-first tool in Settings (`Tools → Taxonomy Note-Taker…`) to replace or strip inline text colors, strip legacy inline `font-family` styles, or clear per-note font overrides across selected notes, the current collection, or the entire library. |
| **Right-click menus** | `🎨 Taxonomy Text Color`, `🖍️ Taxonomy Background`, `🖊️ Taxonomy Underline`, `🔤 Note Font`, `🔊 Pronounce`, `🧹 Clear`, and `Open in Obsidian`. |
| **Native ProseMirror marks** | Colors, highlights, underlines, and formatting run through the editor's native ProseMirror plugins, so `Ctrl+Z`, saving, and sync behave natively. |
| **Compact Obsidian gem toolbar button** | Crisp Obsidian crystal icon (icon-only by default so narrow note panes never wrap/clip), flushes pending edits, optionally syncs, and launches `obsidian://` directly with a one-time **"Always open"** confirmation and zero OS popup toasts. |
| **PDF reader annotation menu & toolbar** | `Open in Obsidian (Note + PDF Region)`, separate *PDF Region* and *Literature Note* items (all vault-aware), `📊 Build Taxonomy Summary Note from PDF Annotations` (context menu + `📊` toolbar button), plus `🔊 Pronounce` on highlighted text. |
| **Works everywhere** | Item-pane notes, notes in the reader's context pane, and notes in separate windows. |

### Default palette

| Shortcut | Color | Hex | Meaning (editable) |
|---|---|---|---|
| `Alt+1` | Yellow | `#FFD400` | Noteworthy, Emphasis, Important, Directives |
| `Alt+2` | Orange | `#F19837` | Questions, Ethics, Conflict, Doubt, Ambiguity, Speculation |
| `Alt+3` | Red | `#FF6666` | Reserved, Consequential Emphasis, Imperatives |
| `Alt+4` | Green | `#5FB236` | Results, Findings, Assertions, Outcomes, Effects |
| `Alt+5` | Blue | `#2EA8E5` | Framework, Theories, Concepts, Variables, Terms |
| `Alt+6` | Deep Violet | `#9956BE` | Purpose, Methods, Procedures, Research Questions, Hypotheses |
| `Alt+7` | Bright Magenta | `#E56EEE` | Knowledge Gaps, Further Research |
| `Alt+8` | Slate Gray | `#7E8386` | Manavelins, Literature Abstracts, Archival Context |
| `Alt+9` | Pure White | `#FFFFFF` | Crisp White Standout Emphasis |
| `Alt+Shift+8` | Default Soft Gray | `#B0B4BC` | Explicit Soft Gray |
| `Alt+0` | — | — | Clear color, highlight, and colored underline |

Six of these hexes are identical to Zotero's own annotation colors, so note colors line up with PDF highlights and underlines.

## Installation

1. Download `zotero-taxonomy-notetaker.xpi` from the [latest release](https://github.com/Asstrole/zotero-taxonomy-notetaker/releases/latest).
   - **Firefox users:** Left-clicking a `.xpi` link on GitHub causes Firefox to intercept it as a Firefox add-on installation and immediately block/dismiss it. **Right-click** the `.xpi` link and choose **Save Link As…** to save the file.
2. In Zotero: **Tools → Plugins**, then the gear icon → **Install Plugin From File…**, and pick the `.xpi`.
3. Open a note, select a word, press `Alt+1` (or click a swatch in the floating bar).

Requires Zotero 7 or newer (tested on Zotero 7–10). Better Notes, ZotLit, and Better BibTeX can be installed alongside it. It uses no shortcuts they use and does not patch their code.

### Build from source

```bash
git clone https://github.com/Asstrole/zotero-taxonomy-notetaker.git
cd zotero-taxonomy-notetaker
python3 build.py            # validates sources, writes zotero-taxonomy-notetaker.xpi and update.json
# optional: copy straight into a profile (then restart Zotero once)
python3 build.py --install ~/.zotero/zotero/<your-profile>.default
```

`make` / `make install PROFILE=…` do the same. The build needs only Python 3; Node.js, if present, adds a JS syntax check.

## Customization

Everything lives in **Edit → Settings → Taxonomy Note-Taker** (macOS: **Zotero → Settings**):

- **Default note prose & typography:** soft prose color, bold color, Default Note Font (curated + all system fonts + custom CSS stack), optional font size override, Google Fonts fallback toggle, toolbar `F` picker toggle, and per-note override reset.
- **Palette:** per-slot **Show** checkmark (`1..9` + Soft Gray) for truncated palettes, color hex, name, and meaning for every slot, background opacity suffix, colored underline thickness, **📄 Export Codebook (.md / Note)…**, **Copy Palette JSON**, **📂 Import Shared Taxonomy (.md / Pack / JSON)…** (with slot preview confirmation), and *Reset palette*.
- **Floating bar, formatting & pronunciation:** toggle shortcuts, floating bar, digits inside dots, individual mode buttons (`[A]` Text, `[🖍]` Highlight, `[U]` Underline — auto-collapses when 1 mode stays active), `Aa` Format Text dropdown, `🧹` Clear button, `🔊` pronunciation button + US/UK accent, and right-click sections.
- **Obsidian bridge:** vault name, ZotFlow library ID override, Obsidian gem toolbar button (icon-only or with label), **"Always open obsidian:// links without asking"**, optional non-blocking in-editor launch pill, quick sync, and PDF reader items.
- **Batch update library notes:** dry-run preview and apply color replacement/stripping and legacy font-family cleanup across selected notes, current collection, or library.

### Matching styles in Obsidian

To get matching soft prose and crisp colored underlines in Obsidian (also built into [ZotLit + ZotFlow Bridge](https://github.com/Asstrole/obsidian-zotlit-zotflow-bridge)), add a CSS snippet:

```css
.theme-dark { --text-normal: #b0b4bc; }
.theme-dark .markdown-rendered strong { color: #d0d4dc; }
.theme-dark span[style*="color"] strong { color: inherit; }
u[style*="text-decoration-color"] { text-decoration-thickness: 2px; text-underline-offset: 2px; }
```

## Known limitations

- On some Linux desktops `Alt+Shift` switches the keyboard layout; turn that system shortcut off or use the floating bar / right-click menu for backgrounds.
- On Linux Wayland compositors (e.g., KDE Plasma KWin), focus-stealing prevention may prevent Obsidian from raising over Zotero when opened via `obsidian://`. Setting a window rule for Obsidian with **Focus stealing prevention → Force → None** resolves this at the compositor level.
- ZotFlow's stock HTML→Markdown serializer currently strips inline `style` attributes from plain `<u>` tags during Zotero → Obsidian export (turning colored underlines into standard `<u>`), whereas Obsidian → Zotero sync and Zotero PDF underline annotations preserve underline color.
- Shortcuts use physical number-row keys (`event.code`), so they behave the same on non-US layouts.

## License

[MIT](LICENSE)
