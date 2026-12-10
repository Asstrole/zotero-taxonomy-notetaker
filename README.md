# Taxonomy Note-Taker for Zotero

Keyboard-first **semantic text colors and highlights** for the Zotero 7+ note editor, a **softer default prose color** so pure white can serve as an emphasis color, and **one-click Obsidian buttons** (via [ZotFlow](https://github.com/duanxianpi/obsidian-zotflow)) for notes and PDF annotations.

It started as a feature request for [Better Notes](https://github.com/windingwind/zotero-better-notes/discussions/1195): coloring a phrase in Zotero normally takes *select → move to the `A` toolbar icon → open the palette → pick one of a few swatches*. With this plugin it is **one keystroke or one click**, using a palette you define.

![Floating swatch bar preview](docs/preview.svg)

## Features

| Feature | What it does |
|---|---|
| **Soft default prose** | Uncolored note text renders in `#B0B4BC` (configurable, dark mode by default). Only CSS is injected; the note's HTML is never touched. |
| **`Alt+1` … `Alt+9`** | Applies palette text colors 1–9 to the selection. |
| **`Alt+Shift+8`** | Applies an explicit soft-gray text color. |
| **`Alt+Shift+1` … `Alt+Shift+7`** | Applies palette colors 1–7 as a **background highlight** (Zotero's 50 % alpha convention, e.g. `#ffd40080`). |
| **`Alt+0` / `Alt+Shift+0`** | Clears text color **and** highlight / clears only the highlight. |
| **Floating swatch bar** | Select 2+ characters and a small pill with color dots appears above the selection. One click colors it; `A`/`🖍` switches between text and background mode; `🧹` clears. |
| **Right-click menu** | `🎨 Taxonomy Text Color` and `🖍️ Taxonomy Background` submenus with color dots, labels and shortcut hints, plus `🧹 Clear` and `🚀 Open in Obsidian`. |
| **Native ProseMirror marks** | Colors go through the editor's own text-color / highlight plugins (the same code path as the toolbar picker). The result is ordinary `<span style="color: …">` HTML, `Ctrl+Z` works, and sync tools see standard Zotero markup. |
| **`🚀 Obsidian` toolbar button** | Saves pending keystrokes, optionally runs a quick Zotero sync, then opens the note with `obsidian://zotflow?type=open-item-note…`. |
| **PDF reader annotation menu** | `🚀 Open in Obsidian (Note + PDF Region)` opens the item's literature note (by citation key) and the PDF at that annotation in ZotFlow. Separate *PDF Region* and *Literature Note* items are also available. |
| **Vault-aware links** | Every link carries `vault=<name>`, so Obsidian opens the right vault even when a different vault was focused last. |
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
| `Alt+0` | — | — | Clear color and highlight |

Six of these hexes are identical to Zotero's own annotation colors, so note colors line up with PDF highlights.

## Installation

1. Download `zotero-taxonomy-notetaker.xpi` from the [latest release](https://github.com/Asstrole/zotero-taxonomy-notetaker/releases/latest).
2. In Zotero: **Tools → Plugins**, then the gear icon → **Install Plugin From File…**, and pick the `.xpi`.
3. Open a note, select a word, press `Alt+1`.

Requires Zotero 7 or newer (tested on Zotero 10). Better Notes, ZotLit and Better BibTeX can be installed alongside it. It uses no shortcuts they use and does not patch their code.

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

- **Default note prose:** on/off, dark-mode-only or always, prose color, bold color.
- **Palette:** color, name and meaning for every slot (shown in tooltips and menus), background opacity suffix, and a *Reset palette* button.
- **Input:** toggle shortcuts, background shortcuts, the floating bar (and its digits / minimum selection length), and the right-click section.
- **Obsidian bridge:**
  - **Vault name:** added as `vault=` to every link. If you leave it empty, the plugin asks once the first time you click a bridge button.
  - **ZotFlow library ID:** detected automatically. ZotFlow uses Zotero *Web API* IDs: your zotero.org user ID for My Library (shown in the pane once you are signed in to sync) and the group ID for groups. Override it only if detection fails.
  - **Quick sync before opening:** ZotFlow reads from zotero.org, so a fast sync makes sure the note you just edited is the version Obsidian shows.
  - **Reader:** literature-note target (a vault file named from the citation key, e.g. `@{citekey}` or `Literature/@{citekey}`, or ZotFlow's own literature note), plus the extra menu items.

### Matching styles in Obsidian

To get the same soft prose in Obsidian, add a CSS snippet:

```css
.theme-dark { --text-normal: #b0b4bc; }
.theme-dark .markdown-rendered strong { color: #d0d4dc; }
.theme-dark span[style*="color"] strong { color: inherit; }
```

## How it works (for contributors)

- `addon/bootstrap.js` is a standard Zotero 7 bootstrap entry point that loads `content/taxonomy-notetaker.js`.
- The plugin wraps `Zotero.Notes.registerEditorInstance` (chain-safe, so it coexists with Better Notes) to attach to every note editor. It waits for the editor's ProseMirror core, then injects one `<style>` element, a key listener, the floating bar, and the toolbar button. A `popupshowing` listener on the editor's own context menu adds the taxonomy section.
- Colors are applied with `_editorCore.pluginState.textColor.setColor()` / `highlightColor.setColor()`. If a future Zotero build changes that API, a raw ProseMirror transaction (`removeMark` + `addMark` on the `textColor` / `backgroundColor` schema marks) takes over.
- The reader menu uses the official `Zotero.Reader.registerEventListener('createAnnotationContextMenu', …)`.
- Disabling or removing the plugin removes everything it added from open editors without a restart.

## Known limitations

- On some Linux desktops `Alt+Shift` switches the keyboard layout; turn that system shortcut off or use the floating bar / right-click menu for backgrounds.
- Shortcuts use physical number-row keys (`event.code`), so they behave the same on non-US layouts.
- ZotFlow links need the item to exist on zotero.org; brand-new notes become reachable after the first sync (the quick sync option handles this).

## License

[MIT](LICENSE)
