<h1><img src="addon/content/icons/icon.svg" width="38" align="absmiddle" alt="Taxonomy Note-Taker icon"> Taxonomy Note-Taker for Zotero 7+ (<code>v1.10.0</code>)</h1>

Keyboard-first **semantic text colors, background highlights, and colored underlines** for the Zotero 7+ note editor, a **customizable truncated floating palette** (show or hide any individual color swatch `1..9` + Soft Gray, any mode button `[A]` / `[🖍]` / `[U]`, or any tool `Aa` / `🧹` / `📊` / `🔊`), an **in-app 60-Second Zero-Download Live Playground (`🧪`)**, a **Unified Researcher Suite Health Strip**, **customizable default and per-note fonts** (`F` toolbar picker + live library-wide typography), an embedded **`Aa` text-formatting dropdown** and **studio audio pronunciation (`🔊`)**, a **preview-first Batch Update Library Notes tool**, a **softer default prose color**, and **one-click Obsidian bridge buttons** (via [ZotFlow](https://github.com/duanxianpi/obsidian-zotflow)) for notes and PDF annotations.

It started as a feature request for [Better Notes](https://github.com/windingwind/zotero-better-notes/discussions/1195): coloring a phrase in Zotero normally takes *select → move to the `A` toolbar icon → open the palette → pick one of a few swatches*. With this plugin it is **one keystroke or one click**, using a palette you define.

> **Asstrole Researcher Suite (4-Layer Local-First Architecture):**
> - **Layer 0 · [ZotLit + ZotFlow Bridge](https://github.com/Asstrole/obsidian-zotlit-zotflow-bridge):** Seamless split-pane PDF & note sync across Zotero 7 and Obsidian.
> - **Layer 1 · [Taxonomy Note-Taker for Obsidian](https://github.com/Asstrole/obsidian-taxonomy-notetaker):** Identical 3-mode floating palette, colored underlines, `Aa` formatting, `🔊` pronunciation, `Alt+1..9` shortcuts, 60-Second Playground, and `[!tnt-1..9]` visual summary boxes in Obsidian (`v1.10.0`).
> - **Layer 2 · [Taxonomy PDF Triage for Zotero 7](https://github.com/Asstrole/zotero-taxonomy-triage) & [for Obsidian](https://github.com/Asstrole/obsidian-taxonomy-triage):** Optional verbatim-grounded AI first-pass PDF & Note highlighter, 5 Discipline Methodology Packs, and standalone `.pdf` / `.svg` / Excalidraw Visual Books + 16:9 Seminar Slide Decks (`v1.10.0`).
> - **Layer 3 · [Taxonomy Constellation for Obsidian](https://github.com/Asstrole/obsidian-taxonomy-constellation):** 100% offline cross-corpus Louvain clusters, Swanson A-B-C structural-hole bridges, Gap-to-Finding matchmaker, Track A Objective-Guided vs. Track B Epoché synthesis, and 5-Zone Panoramic Murals (`v1.1.0`).

![Floating swatch bar preview](docs/preview.svg)

![Researcher Suite 4-Layer Architecture & Unified Suite Health Strip](docs/suite-architecture-onboarding.svg)

---

## Try Everything in 60 Seconds (Zero Downloads Required)

Click **`🧪 Try 60-Second Live Playground`** inside **Edit → Settings → Taxonomy Note-Taker** (or **`Tools → Taxonomy Note-Taker: 🧪 Launch 60-Second Live Playground Note`**):

1. Creates and opens a self-contained CC-BY 4.0 Zotero sample note (`#taxonomy-playground`) pre-loaded with 3 short academic paragraphs and step-by-step callouts.
2. **10s (Manual Palette):** Select any sentence in *Section 1* to reveal the floating 3-mode bar or press `Alt+6` (Methods), `Alt+4` (Findings), or `Alt+7` (Knowledge Gaps).
3. **25s (AI Semantic Zing):** Select *Section 2* (`≥ 60` characters) to test the frosted-glass **`✨ Zing`** selection bar when **Taxonomy PDF Triage for Zotero 7** is installed.
4. **40s (Summary Card):** *Section 3* comes pre-coded. Click **`📊`** on the floating bar to insert a 2× HiDPI Visual Summary Card image or editable HTML Summary Boxes with **zero API key**.
5. **55s (Scholar Easter Egg · *Epoché!*):** Press **`Alt+Shift+E`** (or rapid-click the **`✨`** sparkle button 5 times in Settings) to trigger a 1.5s prismatic shimmer and unlock the 4 museum-grade **Atelier Visual Book Themes** (*1890s Blueprint Cyanotype*, *Illuminated Manuscript Parchment*, *Swiss Bauhaus Grid*, and *Obsidian Synthwave*) across Zotero PDF Triage!

### Visual Taxonomy Summary Notes (`📊`)

Click the **`📊`** button in the PDF Reader toolbar, right-click any PDF/parent item in the library tree, or right-click any note (**📊 Extract Taxonomy Digest**) to generate color-grouped visual summary child notes with clickable `zotero://open-pdf/...` page/annotation back-links:

![Zotero 7 Visual Taxonomy Summary Child Note](docs/summary-boxes.svg)

---

## Features

| Feature | What it does |
|---|---|
| **Unified Suite Health Strip & Cross-Suite Palette Sync (`v1.10.0`)** | Compact header strip in Settings shows live Zotero companion status (`🟢/⚪ Note-Taker · PDF Triage · Obsidian Bridge`), shared BYOK / Local Ollama provider summary, **`🔄 Sync Palette Across Suite`** (1-click sync with Zotero PDF Triage), **`? Quick Start`**, and **`🧪 Try 60-Second Live Playground`**. |
| **Soft default prose** | Uncolored note text renders in `#B0B4BC` (configurable, dark mode by default). Only CSS is injected; raw note HTML is never touched. |
| **Default & per-note fonts (`F`)** | Choose a global Default Note Font & size in Settings (applies live across your entire library), or click the compact **`F`** toolbar button to pick curated fonts, search all locally installed system fonts, or override a single note. Includes optional Google Fonts fallback (e.g. *Roboto Slab*, *Lora*, *Merriweather*, *Inter*). |
| **`Alt+1` … `Alt+9` & `Alt+Shift+8`** | Applies palette text colors 1–9 to the selection (`Alt+Shift+8` applies explicit soft gray). |
| **`Alt+Shift+1` … `Alt+Shift+7`** | Applies palette colors 1–7 as a **background highlight** (Zotero's 50% alpha convention, e.g. `#ffd40080`). |
| **Colored underlines (`U`)** | Uses Zotero 7's native ProseMirror `underline` color mark (`<u style="text-decoration-color: …">`) via the floating bar's `U` mode or right-click `🖊️ Taxonomy Underline`. |
| **`Alt+0` / `Alt+Shift+0`** | Clears text color, highlight **and** colored underline / clears only the highlight. |
| **`Alt+R` / `Alt+Shift+R` / `Alt+M` / `Alt+P` / `Alt+Shift+E`** | **`Alt+R`** repeats your most recently applied style in one keystroke; **`Alt+Shift+R`** arms the **Sticky Format Painter** to continuously paint selections on `mouseup` (`Escape` disarms); **`Alt+M`** cycles `A` Text / `🖍` Highlight / `U` Underline; **`Alt+P`** (or **`Ctrl+Shift+Click`**) opens the floating palette at your cursor with zero text selected; **`Alt+Shift+E`** unlocks the 4 Atelier Visual Book themes. |
| **Interactive Taxonomy Digest Window (`📊`)** | Right-click any note or library item → **📊 Extract Taxonomy Digest → Interactive Digest Window…** to open a frosted-glass explorer with **clickable true-color circular slot filter pills** and live counts, keyword search, **keyboard-only navigation** (`j`/`k` move, `1..9` toggle slots, `0` reset, `Enter` jump, `c` copy quote+link, `/` search), click-to-jump directly into Zotero's ProseMirror note or PDF Reader page, Copy Markdown, Create Summary Note, and 1-click **Offline Visual Board** handoff to Taxonomy PDF Triage. |
| **Multi-Profile Palette Presets & Universal True-Color Circular Dots** | Switch between 4 built-in named presets (**Full 9-Slot**, **Minimal 4-Slot**, **Qualitative Coding**, **Peer Review**) or save custom presets in Settings, portable via Codebook `.md` JSON. All summary notes, legends, tables, and Codebooks emit **exact-hex circular dots** (`<span style="color: #HEX;">●</span>` in HTML/Markdown, vector `<circle>` dots in SVG/PDF/menus) while legacy codebooks import cleanly and auto-upgrade. |
| **PDF Annotations → Visual Summary Notes (`📊`)** | Right-click any PDF or parent item in the library tree, right-click a PDF annotation, or click `📊` in the PDF Reader toolbar to build a color-grouped Visual Summary child note (or Markdown clipboard export) with dynamic category boxes, true-color dots, comment sub-bullets, and clickable `zotero://open-pdf/…&annotation=` page back-links. |
| **Human-in-the-Loop AI Zing Promotion Controls *(Optional, with Taxonomy PDF Triage v1.10.0+)*** | Zero hard dependency & zero API keys stored here: when **[Taxonomy PDF Triage `v1.10.0+`](https://github.com/Asstrole/zotero-taxonomy-triage)** is installed, selecting a paragraph floats the **AI Zing strip** + **Live Style Sample Card**, and hovering or right-clicking any `data-tnt-ai="1"` AI span offers 1-click **`✓ Promote to Manual`** (strips AI tag while keeping the highlight), **`🎨 Re-Slot`**, or **`× Dismiss`** in native atomic ProseMirror transactions. |
| **1-Click `📊 Insert Taxonomy Card` (On-the-Fly Compact Card Image & HTML)** | Click **`📊`** right on the floating selection bar (or Note Editor right-click → **📊 Insert Taxonomy Card**) with a live **`🌙 Dark` / `☀️ Light`** toggle to insert a crisp 2× HiDPI **🖼️ Visual Summary Card Image**, editable **📝 Visual Summary Boxes (HTML)**, a **🎨 Compact Color Key Card Image**, or an editable **📋 Color Key Table** right inside your Zotero note. |
| **Cross-App Copy for Obsidian (Preserves Colors)** | Right-click any selection or note → **`📋 Copy Selection / Note for Obsidian (Keep Colors)`** to convert Zotero note HTML into clean Obsidian Markdown preserving every semantic highlight, text color, and colored underline (automatically stripping pasted dark-mode background wrappers). |
| **Customizable Truncated Floating Bar (`A` / `🖍` / `U` + `Aa` + `📊` + `🔊`)** | Select 2+ characters, or press **`Alt+P`** / **`Ctrl+Shift+Click`** at your cursor with no text selected, to reveal a floating pill with 1-click mode switching (`A` Text · `🖍` Highlight · `U` Underline), color dots, an embedded **`Aa` Format Text dropdown** (including **`🔤 Note Font ▸`**), `🧹` Clear, **`📊` Insert Taxonomy Card**, and `🔊` Studio Audio Pronunciation. Uncheck any color (`1..9` + Soft Gray) in Settings to hide it from the floating bar & right-click menus, or toggle individual mode/tool buttons. |
| **Studio audio pronunciation (`🔊`)** | 5-tier pronunciation engine (Google Dictionary Studio MP3 → Oxford MP3 → Free Dictionary API → Google Neural TTS → offline `speechSynthesis`) available in the floating bar, note right-click menu, and PDF reader annotation menu (US/UK accent selectable). |
| **Batch update library notes** | Safe preview-first tool in Settings (`Tools → Taxonomy Note-Taker…`) to replace or strip inline text colors, strip legacy inline `font-family` styles, or clear per-note font overrides across selected notes, the current collection, or the entire library. |
| **Native ProseMirror marks & Compact Obsidian Gem Button** | Colors, highlights, underlines, and formatting run through native ProseMirror transactions (`Ctrl+Z`, saving, and Zotero sync behave natively). The compact Obsidian crystal toolbar button flushes pending edits and launches `obsidian://` directly. |

### Default Palette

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
| `Alt+Shift+E` | *Epoché!* Unlock | - | Unlock 4 collector Atelier Visual Book themes across Zotero Triage |
| `Alt+0` | - | - | Clear color, highlight, and colored underline |

Six of these hexes match Zotero's built-in PDF annotation colors so note coding aligns directly with PDF highlights and underlines.

---

## Installation

1. Download `zotero-taxonomy-notetaker.xpi` from the [latest release](https://github.com/Asstrole/zotero-taxonomy-notetaker/releases/latest).
   - **Firefox users:** Left-clicking a `.xpi` link on GitHub causes Firefox to intercept it as a browser add-on installation and dismiss it. **Right-click** the `.xpi` link and choose **Save Link As…** to save the file.
2. In Zotero: **Tools → Plugins**, then the gear icon → **Install Plugin From File…**, and pick the `.xpi`.
3. Open **Edit → Settings → Taxonomy Note-Taker** and click **`🧪 Try 60-Second Live Playground`** (or open any note, select a phrase, and press `Alt+1`).

Requires Zotero 7 or newer (tested on Zotero 7–10). Better Notes, ZotLit, and Better BibTeX can be installed alongside it without shortcut collisions or monkey-patching.

### Build from source

```bash
git clone https://github.com/Asstrole/zotero-taxonomy-notetaker.git
cd zotero-taxonomy-notetaker
python3 build.py            # validates sources, writes zotero-taxonomy-notetaker.xpi and update.json
# optional: copy straight into a profile (then restart Zotero once)
python3 build.py --install ~/.zotero/zotero/<your-profile>.default
```

---

## Customization

Everything lives in **Edit → Settings → Taxonomy Note-Taker** (macOS: **Zotero → Settings**):

- **Suite Health Strip & Quick Onboarding:** Live companion detector (`Note-Taker · PDF Triage · Obsidian Bridge`), **`🔄 Sync Palette Across Suite`**, **`? Quick Start`**, **`🧪 Try 60-Second Live Playground`**, and the `✨` *Epoché!* Atelier theme unlock button.
- **Default note prose & typography:** Soft prose color, bold color, Default Note Font (curated + all system fonts + custom CSS stack), optional font size override, Google Fonts fallback toggle, toolbar `F` picker toggle, and per-note override reset.
- **Palette:** Per-slot **Show** checkmark (`1..9` + Soft Gray) for truncated palettes, color hex, name, and meaning for every slot, background opacity suffix, colored underline thickness, **📄 Export Codebook (.md / Note)…**, **Copy Palette JSON**, **📂 Import Shared Taxonomy (.md / Pack / JSON)…**, and *Reset palette*.
- **Floating bar, formatting & pronunciation:** Toggle shortcuts, floating bar, digits inside dots, individual mode buttons (`[A]` Text, `[🖍]` Highlight, `[U]` Underline), `Aa` Format Text dropdown, `🧹` Clear button, `📊` Taxonomy Card button, and `🔊` pronunciation button + US/UK accent.
- **Obsidian bridge:** Vault name, ZotFlow library ID override, Obsidian gem toolbar button, **"Always open obsidian:// links without asking"**, optional non-blocking in-editor launch pill, quick sync, and PDF reader items.
- **Batch update library notes:** Dry-run preview and apply color replacement/stripping and legacy font-family cleanup across selected notes, current collection, or library.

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
- ZotFlow's stock HTML→Markdown serializer strips inline `style` attributes from plain `<u>` tags during Zotero → Obsidian export (turning colored underlines into standard `<u>`), whereas **`📋 Copy for Obsidian (Keep Colors)`**, Obsidian → Zotero sync, and Zotero PDF underline annotations preserve underline color.
- Shortcuts use physical number-row keys (`event.code`), so they behave consistently across non-US layouts.

## License

[MIT](LICENSE)
