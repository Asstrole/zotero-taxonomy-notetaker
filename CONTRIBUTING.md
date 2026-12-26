# Contributing to Taxonomy Note-Taker for Zotero 7–10

Thank you for contributing to **Taxonomy Note-Taker for Zotero 7–10** (Layer 1 · 9-Slot Semantic Coding of the **Aporia Atelier** Scholarly Research Suite).

## Reporting Bugs & Feature Suggestions

- **Recommended (1-Click Scrubbed Diagnostics):** Press **`F4`** (or click the emerald Stethoscope **Suite Doctor** / **`BETA`** header button) inside Obsidian or Zotero to run `$0.00` offline diagnostics, optionally attach `160+`/`110+`-selector privacy-blurred screenshots via **Capture Cart 2.0** (pasted/attached images display an explicit **`⚠️ Unredacted`** badge until scrubbed in 1 click via batch **`✨ Smart Black-out (N)`**), and click **`↗ Open Pre-Filled on GitHub`**. Suite Doctor automatically strips API keys, filesystem paths, emails, library IDs, and note prose.
- **Manual GitHub Issue:** Include your OS, Obsidian or Zotero version, plugin version, and minimal anonymized steps to reproduce (never paste API keys, real participant names, or private manuscript prose).

## Local Development & Verification

```bash
git clone https://github.com/Asstrole/zotero-taxonomy-notetaker.git
cd zotero-taxonomy-notetaker
node --test test/*.test.js
python3 build.py
```

## Architecture & Quality Guidelines

- Keep `notetaker-core.js`, `tag-tree-core.js`, and `template-core.js` byte-identical (`cmp -s`) with their sibling Aporia Atelier repositories.
- Apply note colors, highlights, colored underlines, and `#subcode` chips through atomic ProseMirror transactions without monkey-patching Zotero internals.
- Cleanly tear down all injected note toolbars, preference panes, overlays, and `Zotero.ResearcherSuiteRegistry` hooks on shutdown.
- **Shared Module Byte-Parity (`cmp -s`):** Shared pure-JS cores and cross-app `pipeline-guide-*` modules across the 16-repository Aporia Atelier suite must remain byte-identical across every consuming repository and pass all unit tests + Zero-PII checks before opening a pull request.

## Pull Requests

1. Fork the repository and create a focused branch from `main`.
2. Add or update unit tests using synthetic, zero-PII fixtures for any behavioral change.
3. Verify all build, test, and privacy checks above pass with zero errors before submitting your pull request.
