<div align="center">

<img src="docs/aporia-atelier-pill.svg" width="308" alt="Aporia Atelier">
<br>
<img src="docs/aporia-atelier-orb.svg" width="140" alt="Aporia Atelier Emblem (Beta)">
<br>
<img src="docs/release-date-badge.svg" height="26" alt="Public Beta · Zotero 7–11 &amp; Obsidian">

<h1>Taxonomy Note-Taker</h1>

<img src="docs/layer-badge.svg" height="26" alt="L1 · CODING">

<p><strong>Layer 1 · Semantic Coding Suite Plugin for Aporia Atelier</strong><br>
<sub>Zotero 7–11 · <code>v1.16.11</code> · Local-First · Verbatim-Grounded · Companion: <a href="https://github.com/Asstrole/obsidian-taxonomy-notetaker">Obsidian Edition</a></sub></p>

<p><sub><a href="https://github.com/Asstrole/obsidian-taxonomy-zotero-sync">L0 · Zotero Desk</a> · <a href="https://github.com/Asstrole/zotero-library-sentinel">L0 · Sentinel</a> · <strong>L1 · Note-Taker</strong> · <a href="https://github.com/Asstrole/zotero-qualitative-studio">L1.5 · Qualitative</a> · <a href="https://github.com/Asstrole/zotero-taxonomy-triage">L2 · Triage</a> · <a href="https://github.com/Asstrole/zotero-taxonomy-constellation">L3 · Constellation</a> · <a href="https://github.com/Asstrole/zotero-evidence-loom">L3.5 · Loom</a> · <a href="https://github.com/Asstrole/zotero-citation-provenance">L4 · Provenance</a> · <a href="https://github.com/Asstrole/zotero-atelier-organon">L5 · Organon</a> · <a href="https://github.com/Asstrole/obsidian-vault-fleet-sync">Fleet Sync</a> · <a href="https://github.com/Asstrole/aporia-atelier-mcp">MCP</a></sub></p>

<p><sub><strong>Jump to:</strong> <a href="#whats-new-in-v11611">What's New</a> · <a href="#installation">Install</a> · <a href="#try-everything-in-60-seconds-zero-downloads-required">60s Demo &amp; Quick Start</a> · <a href="#features">Features</a> · <a href="TESTING.md">Testing &amp; Status</a> · <a href="#citing-in-academic-work-apa-7th--bibtex">Cite (APA 7)</a> · <a href="CHANGELOG.md">Changelog</a></sub></p>

</div>

<!-- AA_BETA_CALLOUTS_START -->
<table>
  <tr>
    <td width="86" align="center" valign="middle"><img src="docs/bento-beta-alert.svg" width="72" alt="Beta Alert"></td>
    <td valign="middle"><strong>ALERT:</strong> This software is in <strong>Public Beta</strong>. Core workflows are feature-complete and heavily tested, though rough edges may remain: back up your vault and Zotero library first, and press <code>F4</code> (<strong>Organon Suite Doctor</strong>) or use the built-in reporting tools to file PII-scrubbed feedback effortlessly.</td>
  </tr>
  <tr>
    <td width="86" align="center" valign="middle"><img src="docs/bento-suite-install.svg" width="72" alt="Suite Quick Install"></td>
    <td valign="middle"><strong>NOTE:</strong> Bootstrap <strong>Vault Fleet Sync</strong> or <strong>Taxonomy Triage</strong> via <strong>BRAT</strong> (or a GitHub Release <code>.xpi</code> / <code>.zip</code>), then copy companion BRAT slugs in 1 click (or download Zotero <code>.xpi</code> releases) from <strong>Vault Fleet Sync</strong> or <strong>Taxonomy Triage&#39;s Command Center (Cockpit Tab)</strong>. Suggestions and feedback are encouraged for future updates.</td>
  </tr>
</table>
<!-- AA_BETA_CALLOUTS_END -->

Keyboard-first **semantic text colors, background highlights, and colored underlines** for the Zotero 7–11 note editor, a **customizable truncated floating palette** (show or hide any individual color swatch `1..9` + Soft Gray, any mode button `[A]` / `[🖍]` / `[U]`, or any tool `Aa` / `🧹` / `📊` / `🔊`), an **in-app 60-Second Zero-Download Live Playground (`🧪`)**, a **Unified Aporia Atelier Suite Health Strip**, **customizable default and per-note fonts** (`F` toolbar picker + live library-wide typography), an embedded **`Aa` text-formatting dropdown** and **studio audio pronunciation (`🔊`)**, a **preview-first Batch Update Library Notes tool**, a **softer default prose color**, and **one-click Obsidian bridge buttons** (natively paired with **[Zotero Desk](https://github.com/Asstrole/obsidian-taxonomy-zotero-sync)**) for notes and PDF annotations.

It started as a feature request for [Better Notes](https://github.com/windingwind/zotero-better-notes/discussions/1195): coloring a phrase in Zotero normally takes *select → move to the `A` toolbar icon → open the palette → pick one of a few swatches*. With this plugin it is **one keystroke or one click**, using a palette you define.

> **Aporia Atelier Suite (Modular Local-First Architecture):**
> - **L0 · [Zotero Desk](https://github.com/Asstrole/obsidian-taxonomy-zotero-sync) (`v1.18.14`) & [Library Sentinel](https://github.com/Asstrole/zotero-library-sentinel) (`v1.3.14`):** Zero-dependency Zotero 7–11 Local API sync, Living Frontier snowballing & Multi-Reference Bibliography Chaser, exact-coordinate in-tab PDF reader & APA 7 hygiene linter.
> - **L1 · [Taxonomy Note-Taker for Obsidian](https://github.com/Asstrole/obsidian-taxonomy-notetaker) (`v1.16.11`):** Identical 3-mode floating palette, `#subcode` chips, colored underlines, `Aa` formatting, `🔊` pronunciation, `Alt+1..9` shortcuts, Batch Recolor, WCAG 4-Tab Auditor & `[!tnt-1..9]` visual summary boxes.
> - **L1.5 · [Qualitative Studio for Zotero 7–11](https://github.com/Asstrole/zotero-qualitative-studio) (`v1.0.7`) & [for Obsidian](https://github.com/Asstrole/obsidian-qualitative-studio) (`v1.3.11`):** Zotero & Plain-Markdown CAQDAS workbench with playable 24s waveform demo, draggable Bento co-occurrence/saturation analytics, IRB Shield, and lossless REFI-QDA `.qdpx`.
> - **L2 · [Taxonomy Triage for Zotero](https://github.com/Asstrole/zotero-taxonomy-triage) (`v1.32.12`) & [for Obsidian](https://github.com/Asstrole/obsidian-taxonomy-triage) (`v1.33.11`):** Native Zotero `Aporia Atelier` item-tree column, verbatim-grounded AI & `$0.00` offline multi-modality triage, 8-tab Command Center + 6-Bay Package & Share Console, FSRS `.apkg` decks, 5 Discipline Packs, and Visual Books.
> - **L3 · [Taxonomy Constellation for Zotero 7–11](https://github.com/Asstrole/zotero-taxonomy-constellation) (`v1.6.12`) & [for Obsidian](https://github.com/Asstrole/obsidian-taxonomy-constellation) (`v1.12.12`):** Standalone 5-Lens Synthesis Matrix (2-way `#tier/#prisma/#stance` tag sync), 100% offline Louvain clusters, Swanson A-B-C bridges, 7-Metric Reviewer #2, Dialectical Pairs, Nested Tag Tree, and 5-Zone Panoramic Murals.
> - **L3.5–L5 · [Evidence Loom](https://github.com/Asstrole/zotero-evidence-loom) (`v1.0.7` / [Obsidian](https://github.com/Asstrole/obsidian-evidence-loom) `v1.4.11`), [Citation Provenance](https://github.com/Asstrole/zotero-citation-provenance) (`v1.1.12` / [Obsidian](https://github.com/Asstrole/obsidian-citation-provenance) `v1.7.11`), [Atelier Organon](https://github.com/Asstrole/zotero-atelier-organon) (`v1.1.11` / [Obsidian](https://github.com/Asstrole/obsidian-atelier-organon) `v1.0.11`), [Vault Fleet Sync](https://github.com/Asstrole/obsidian-vault-fleet-sync) (`v2.0.11`), & [Aporia Atelier MCP](https://github.com/Asstrole/aporia-atelier-mcp) (`v1.2.0`):** `.docx`/`.tex`/`.qmd`/`.typ` compilation & `.docx`/`.odt` quote provenance, Zotero AI workbench & Blueprint Studio, and 33-tool · 6-resource local MCP server.

![Floating swatch bar preview](docs/preview.svg)

![Zotero 7–11 Power-Ups: Nested Tag Tree Explorer, Cross-PDF Deep Links, Edge Rail & WCAG Auditor](docs/notetaker-sprint4-powerups.svg)

![Aporia Atelier Architecture & Unified Suite Health Strip](docs/suite-architecture-onboarding.svg)

---

### What's New in v1.16.11

- **ProseMirror Note-Iframe Floating `[Ⓐ]` Orb & Tag Tree Seal `L0 → L5` Suite Menu Routing + Dual-Open Digest:** Wired Zotero Note-Taker's ProseMirror note-iframe floating `[Ⓐ]` Orb (`#tnt-aa-orb`, with cross-`<browser>`/`<iframe>` screen-coordinate translation) and Tag Tree corner seal directly to the unified **`L0 → L5 Suite & Active Study`** menu (`Shift+Click` → Command Center), and upgraded Interactive Taxonomy Digest with Dual-Open **`[Open Note | ⧉]`** & **`[Open PDF | ⧉]`** standalone window pop-out clusters, rectangular LED filter keys, and wrapped footer bars.
- **`100%` Zero-`<select>`/`<menulist>` Zotero Avionics Selectors, Atomic Atelier Cart Persistence & Upgraded `[?]` Studio Guides:** Replaced all remaining native `<select>`/`<menulist>` dropdowns with keyboard-navigable Dark/Light Zotero Avionics selectors + live Dark/Light overlay theme watching, synced atomic `.tmp`/`.bak` cross-session `[🛒]` Atelier Cart persistence & the `41`-module in-suite Organon Component Picker, and refreshed `[?]` Visual Studio Guides.

### What's New in v1.16.0

- **Zotero Visual Template Studio & Live Preview in Preferences:** Expose `summary.templatePreset`, `summary.includeSynthesisZone`, and `summary.surgicalResync` with an interactive live HTML preview directly inside Zotero Settings (`template-core.js` byte-identical with Obsidian Zotero Desk).
- **`📜 L1 Study Chronicle` Tracking, Digest & Tag-Tree `F4` Suite Doctor & Wrong-File Guards:** Publishes `L1 · CODING` 9-slot palette, `#subcode` hierarchy, and Nested Tag Tree telemetry to the Zotero Study Chronicle runtime, mounts `[BETA]`, `[Doctor]`, and `[?]` quick guides across both Nested Tag Tree Explorer and Interactive Taxonomy Digest, and guards codebook imports against wrong file types.
- **2-Way Obsidian → Zotero Color Paste (`convertObsidianMarkdownToZoteroHtml`):** Safely converts Obsidian `<mark>` / `[!tnt-1..9]` / `#subcode` blocks into XSS-sanitized ProseMirror HTML for Zotero child notes.

### What's New in v1.15.0

- **Surgical Anti-Overwrite Child-Note Re-Sync & Template Presets (`template-core.js`):** Shares `template-core.js` (byte-identical `2-way cmp -s`) with Obsidian *Zotero Desk* and wraps generated annotation blocks in `<div data-tnt-sync-zone="1">` so re-syncing never overwrites researcher prose in `## Synthesis & Critique`.
- **CIE76 Lab External Highlight Color-Snap Normalizer:** Preview-first perceptual Lab (`ΔE*ab`) mapper snaps arbitrary E-Ink (Boox/Supernote/reMarkable) and iPad PDF highlight hexes onto the nearest 9-slot Taxonomy color.
- **Collection/Library Faceted `[AI]`/Manual Digest, 1-Click `Copy Cite` & Reader Reflow/TTS Drawer (`📖`):** Multi-item Digest with `All · Manual · [AI]` pills, hover context banner, `Z-Link` / Pandoc `[@key, p. X]` / LaTeX `\cite` quick-copy (`c` / `p` hotkeys), in-Reader Reflow & multi-sentence Read-Aloud drawer, and `28×28` top-right corner seals.

## Try Everything in 60 Seconds (Zero Downloads Required)

Click **`🧪 Try 60-Second Live Playground`** inside **Edit → Settings → Taxonomy Note-Taker** (or **`Tools → Taxonomy Note-Taker: 🧪 Launch 60-Second Live Playground Note`**):

1. Creates and opens a self-contained CC-BY 4.0 Zotero sample note (`#taxonomy-playground`) pre-loaded with 3 short academic paragraphs and step-by-step callouts.
2. **10s (Manual Palette):** Select any sentence in *Section 1* to reveal the floating 3-mode bar or press `Alt+6` (Methods), `Alt+4` (Findings), or `Alt+7` (Knowledge Gaps).
3. **25s (AI Semantic Zing):** Select *Section 2* (`≥ 60` characters) to test the frosted-glass **`✨ Zing`** selection bar when **Taxonomy Triage for Zotero 7–11** is installed.
4. **40s (Summary Card):** *Section 3* comes pre-coded. Click **`📊`** on the floating bar to insert a 2× HiDPI Visual Summary Card image or editable HTML Summary Boxes with **zero API key**.
5. **55s (Scholar Easter Egg · *Epoché!*):** Press **`Alt+Shift+E`** (or rapid-click the **`✨`** sparkle button 5 times in Settings) to trigger a 1.5s prismatic shimmer and unlock the 4 museum-grade **Atelier Visual Book Themes** (*1890s Blueprint Cyanotype*, *Illuminated Manuscript Parchment*, *Swiss Bauhaus Grid*, and *Obsidian Synthwave*) across Zotero Taxonomy Triage!

### Visual Taxonomy Summary Notes (`📊`)

Click the **`📊`** button in the PDF Reader toolbar, right-click any PDF/parent item in the library tree, or right-click any note (**📊 Extract Taxonomy Digest**) to generate color-grouped visual summary child notes with clickable `zotero://open-pdf/...` page/annotation back-links:

![Zotero 7–11 Visual Taxonomy Summary Child Note](docs/summary-boxes.svg)

---

## Features

| Feature | What it does |
|---|---|
| **Nested Tag Tree Explorer (`parent/child` & `parent::child`, `v1.13.0+`)** | Open **Tools → Taxonomy Note-Taker: Nested Tag Tree Explorer…** (or click **`🌳 Tag Tree`** in Taxonomy Constellation) to browse your Zotero library's tags as an expandable tree with recursive direct/subtree counts, multi-branch **OR / AND** filtering, preview-first collision-guarded **Subtree Rename**, and 1-click **Explore in Constellation** — with zero database schema changes. |
| **Cross-PDF Annotation-to-Annotation Deep Links & Pinned Diagrams (`v1.13.0+`)** | Right-click any highlight in Zotero's PDF Reader → **Copy Highlight Anchor**, then right-click a related or contrasting highlight in another PDF → **Link to Copied Highlight…** (`Supports`, `Contrasts`, `Extends`, `Methodological Critique`). Jump between linked PDF highlights in 1 click, and visualize them automatically as **Gold `manual-link` edges** in **Taxonomy Constellation**! Includes XSS-safe **Pinned Diagram Reference** cards in the Note Editor. |
| **Hierarchical `#subcode` Chips, Dockable Vertical Edge Rail & Live WCAG 2.1 Contrast Auditor (`v1.14.0`)** | Insert slot-colored `#parent/child` sub-code chips directly inside Zotero ProseMirror notes (auto-syncing to Zotero note tags), dock the palette as a collapsible **Left or Right Vertical Edge Rail** (`floating` / `rail-left` / `rail-right`), run slot-aware **Batch Recolor**, and audit Dark/Light WCAG 2.1 AA/AAA contrast ratios with 1-click hue-preserving Auto-Fix in Settings. |
| **Unified Suite Health Strip & Cross-Suite Palette Sync (`v1.12.3+`)** | Compact header strip in Settings shows live Zotero companion status (`Note-Taker · Taxonomy Triage · Constellation · Citation Provenance · Library Sentinel · Atelier Organon`), shared BYOK / Local Ollama provider summary, **`🔄 Sync Palette Across Suite`**, **`? Quick Start`**, and **`🧪 Try 60-Second Live Playground`**. |
| **Soft default prose** | Uncolored note text renders in `#B0B4BC` (configurable, dark mode by default). Only CSS is injected; raw note HTML is never touched. |
| **Default & per-note fonts (`F`)** | Choose a global Default Note Font & size in Settings (applies live across your entire library), or click the compact **`F`** toolbar button to pick curated fonts, search all locally installed system fonts, or override a single note. Includes optional Google Fonts fallback (e.g. *Roboto Slab*, *Lora*, *Merriweather*, *Inter*). |
| **`Alt+1` … `Alt+9` & `Alt+Shift+8`** | Applies palette text colors 1–9 to the selection (`Alt+Shift+8` applies explicit soft gray). |
| **`Alt+Shift+1` … `Alt+Shift+7`** | Applies palette colors 1–7 as a **background highlight** (Zotero's 50% alpha convention, e.g. `#ffd40080`). |
| **Colored underlines (`U`)** | Uses Zotero 7–11's native ProseMirror `underline` color mark (`<u style="text-decoration-color: …">`) via the floating bar's `U` mode or right-click `🖊️ Taxonomy Underline`. |
| **`Alt+0` / `Alt+Shift+0`** | Clears text color, highlight **and** colored underline / clears only the highlight. |
| **`Alt+R` / `Alt+Shift+R` / `Alt+M` / `Alt+P` / `Alt+Shift+E`** | **`Alt+R`** repeats your most recently applied style in one keystroke; **`Alt+Shift+R`** arms the **Sticky Format Painter** to continuously paint selections on `mouseup` (`Escape` disarms); **`Alt+M`** cycles `A` Text / `🖍` Highlight / `U` Underline; **`Alt+P`** (or **`Ctrl+Shift+Click`**) opens the floating palette at your cursor with zero text selected; **`Alt+Shift+E`** unlocks the 4 Atelier Visual Book themes. |
| **Interactive Taxonomy Digest Window (`📊`)** | Right-click any note or library item → **📊 Extract Taxonomy Digest → Interactive Digest Window…** to open a frosted-glass explorer with **clickable true-color circular slot filter pills** and live counts, keyword search, **keyboard-only navigation** (`j`/`k` move, `1..9` toggle slots, `0` reset, `Enter` jump, `c` copy quote+link, `/` search), click-to-jump directly into Zotero's ProseMirror note or PDF Reader page, Copy Markdown, Create Summary Note, and 1-click **Offline Visual Board** handoff to Taxonomy Triage. |
| **Multi-Profile Palette Presets & Universal True-Color Circular Dots** | Switch between 4 built-in named presets (**Full 9-Slot**, **Minimal 4-Slot**, **Qualitative Coding**, **Peer Review**) or save custom presets in Settings, portable via Codebook `.md` JSON. All summary notes, legends, tables, and Codebooks emit **exact-hex circular dots** (`<span style="color: #HEX;">●</span>` in HTML/Markdown, vector `<circle>` dots in SVG/PDF/menus) while legacy codebooks import cleanly and auto-upgrade. |
| **PDF Annotations → Visual Summary Notes (`📊`)** | Right-click any PDF or parent item in the library tree, right-click a PDF annotation, or click `📊` in the PDF Reader toolbar to build a color-grouped Visual Summary child note (or Markdown clipboard export) with dynamic category boxes, true-color dots, comment sub-bullets, and clickable `zotero://open-pdf/…&annotation=` page back-links. |
| **Human-in-the-Loop AI Zing Promotion Controls *(Optional, with Taxonomy Triage v1.10.0+)*** | Zero hard dependency & zero API keys stored here: when **[Taxonomy Triage `v1.10.0+`](https://github.com/Asstrole/zotero-taxonomy-triage)** is installed, selecting a paragraph floats the **AI Zing strip** + **Live Style Sample Card**, and hovering or right-clicking any `data-tnt-ai="1"` AI span offers 1-click **`✓ Promote to Manual`** (strips AI tag while keeping the highlight), **`🎨 Re-Slot`**, or **`× Dismiss`** in native atomic ProseMirror transactions. |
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

Requires Zotero 7 or newer (tested on Zotero 7–11). Better Notes, ZotLit, and Better BibTeX can be installed alongside it without shortcut collisions or monkey-patching.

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

- **Suite Health Strip & Quick Onboarding:** Live companion detector (`Note-Taker · Taxonomy Triage · Constellation · Citation Provenance · Library Sentinel · Atelier Organon · Obsidian Bridge`), **`🔄 Sync Palette Across Suite`**, **`? Quick Start`**, **`🧪 Try 60-Second Live Playground`**, and the `✨` *Epoché!* Atelier theme unlock button.
- **Default note prose & typography:** Soft prose color, bold color, Default Note Font (curated + all system fonts + custom CSS stack), optional font size override, Google Fonts fallback toggle, toolbar `F` picker toggle, and per-note override reset.
- **Palette:** Per-slot **Show** checkmark (`1..9` + Soft Gray) for truncated palettes, color hex, name, and meaning for every slot, background opacity suffix, colored underline thickness, **📄 Export Codebook (.md / Note)…**, **Copy Palette JSON**, **📂 Import Shared Taxonomy (.md / Pack / JSON)…**, and *Reset palette*.
- **Floating bar, formatting & pronunciation:** Toggle shortcuts, floating bar, digits inside dots, individual mode buttons (`[A]` Text, `[🖍]` Highlight, `[U]` Underline), `Aa` Format Text dropdown, `🧹` Clear button, `📊` Taxonomy Card button, and `🔊` pronunciation button + US/UK accent.
- **Obsidian bridge:** Vault name, ZotFlow library ID override, Obsidian gem toolbar button, **"Always open obsidian:// links without asking"**, optional non-blocking in-editor launch pill, quick sync, and PDF reader items.
- **Batch update library notes:** Dry-run preview and apply color replacement/stripping and legacy font-family cleanup across selected notes, current collection, or library.

### Matching styles in Obsidian

To get matching soft prose and crisp colored underlines in Obsidian (also supported automatically by [Taxonomy Note-Taker for Obsidian](https://github.com/Asstrole/obsidian-taxonomy-notetaker) and [Zotero Desk](https://github.com/Asstrole/obsidian-taxonomy-zotero-sync)), add a CSS snippet:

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

## Citing in Academic Work (APA 7th & BibTeX)

Machine-readable citation metadata is available in [`CITATION.cff`](CITATION.cff) (used by GitHub's *Cite this repository* sidebar), and offline test scope plus Public Beta limitations are documented in [`TESTING.md`](TESTING.md).

**APA 7th Edition (§10.10 Computer Software):**
> Aporia Atelier. (2026). *Taxonomy Note-Taker for Zotero 7–11* (Version 1.16.11) [Computer software]. https://github.com/Asstrole/zotero-taxonomy-notetaker

**BibTeX:**
```bibtex
@software{aporia_atelier_zotero_taxonomy_notetaker_2026,
  author  = {{Aporia Atelier}},
  title   = {Taxonomy Note-Taker for Zotero 7--11},
  version = {1.16.11},
  year    = {2026},
  url     = {https://github.com/Asstrole/zotero-taxonomy-notetaker},
  license = {MIT}
}
```

**Sample Methods-Section Transparency Note (adapt as needed):**
> Literature organization and quote-to-source verification were conducted locally using *Taxonomy Note-Taker for Zotero 7–11* (Aporia Atelier, 2026). Direct quotations and page locators were verified deterministically against local source documents prior to manuscript compilation. *(If optional LLM features were used, specify the model/provider and note that model outputs were checked against deterministic text-layer matching and researcher review; if offline mode was used, note that zero external LLM or cloud requests were executed.)*

## License

[MIT](LICENSE)
