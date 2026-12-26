// Default preferences for Taxonomy Note-Taker (all keys live under extensions.taxonomy-notetaker.*)
// Every value here can be changed in Zotero → Edit → Settings → Taxonomy Note-Taker.

// ── Default note prose & typography ────────────────────────────────────────
pref("extensions.taxonomy-notetaker.prose.enabled", true);
// "dark" | "always"
pref("extensions.taxonomy-notetaker.prose.scope", "dark");
pref("extensions.taxonomy-notetaker.prose.color", "#B0B4BC");
pref("extensions.taxonomy-notetaker.prose.boldColor", "#D0D4DC");
// Default note font family (empty = Zotero default)
pref("extensions.taxonomy-notetaker.font.family", "");
// Optional note font size override in px (0 = Zotero default)
pref("extensions.taxonomy-notetaker.font.size", 0);
// Auto-load Google Fonts stylesheet when a curated webfont (e.g. Roboto Slab) is not installed locally
pref("extensions.taxonomy-notetaker.font.googleFontsFallback", true);
// Compact "F" font picker button in the note editor toolbar
pref("extensions.taxonomy-notetaker.font.toolbarButton", true);
// JSON map of per-note font overrides keyed by Zotero item key: {"ABCD1234": "\"Roboto Slab\", serif"}
pref("extensions.taxonomy-notetaker.font.perNote", "{}");

// ── Palette (Alt+1..9 text color, Alt+Shift+1..7 background, Alt+Shift+8 soft gray) ──
pref("extensions.taxonomy-notetaker.color.1.enabled", true);
pref("extensions.taxonomy-notetaker.color.1.hex", "#FFD400");
pref("extensions.taxonomy-notetaker.color.1.name", "Yellow");
pref("extensions.taxonomy-notetaker.color.1.label", "Noteworthy, Emphasis, Important, Directives");
pref("extensions.taxonomy-notetaker.color.2.enabled", true);
pref("extensions.taxonomy-notetaker.color.2.hex", "#F19837");
pref("extensions.taxonomy-notetaker.color.2.name", "Orange");
pref("extensions.taxonomy-notetaker.color.2.label", "Questions, Ethics, Conflict, Doubt, Ambiguity, Speculation");
pref("extensions.taxonomy-notetaker.color.3.enabled", true);
pref("extensions.taxonomy-notetaker.color.3.hex", "#FF6666");
pref("extensions.taxonomy-notetaker.color.3.name", "Red");
pref("extensions.taxonomy-notetaker.color.3.label", "Reserved, Consequential Emphasis, Imperatives");
pref("extensions.taxonomy-notetaker.color.4.enabled", true);
pref("extensions.taxonomy-notetaker.color.4.hex", "#5FB236");
pref("extensions.taxonomy-notetaker.color.4.name", "Green");
pref("extensions.taxonomy-notetaker.color.4.label", "Results, Findings, Assertions, Outcomes, Effects");
pref("extensions.taxonomy-notetaker.color.5.enabled", true);
pref("extensions.taxonomy-notetaker.color.5.hex", "#2EA8E5");
pref("extensions.taxonomy-notetaker.color.5.name", "Blue");
pref("extensions.taxonomy-notetaker.color.5.label", "Framework, Theories, Concepts, Variables, Terms");
pref("extensions.taxonomy-notetaker.color.6.enabled", true);
pref("extensions.taxonomy-notetaker.color.6.hex", "#9956BE");
pref("extensions.taxonomy-notetaker.color.6.name", "Deep Violet");
pref("extensions.taxonomy-notetaker.color.6.label", "Purpose, Methods, Procedures, Research Questions, Hypotheses");
pref("extensions.taxonomy-notetaker.color.7.enabled", true);
pref("extensions.taxonomy-notetaker.color.7.hex", "#E56EEE");
pref("extensions.taxonomy-notetaker.color.7.name", "Bright Magenta");
pref("extensions.taxonomy-notetaker.color.7.label", "Knowledge Gaps, Further Research");
pref("extensions.taxonomy-notetaker.color.8.enabled", true);
pref("extensions.taxonomy-notetaker.color.8.hex", "#7E8386");
pref("extensions.taxonomy-notetaker.color.8.name", "Slate Gray");
pref("extensions.taxonomy-notetaker.color.8.label", "Manavelins, Literature Abstracts, Archival Context");
pref("extensions.taxonomy-notetaker.color.9.enabled", true);
pref("extensions.taxonomy-notetaker.color.9.hex", "#FFFFFF");
pref("extensions.taxonomy-notetaker.color.9.name", "Pure White");
pref("extensions.taxonomy-notetaker.color.9.label", "Crisp White Standout Emphasis");
pref("extensions.taxonomy-notetaker.color.soft.enabled", true);
pref("extensions.taxonomy-notetaker.color.soft.hex", "#B0B4BC");
pref("extensions.taxonomy-notetaker.color.soft.name", "Default Soft Gray");
pref("extensions.taxonomy-notetaker.color.soft.label", "Explicit Soft Gray");
// Alpha suffix appended to background highlights (Zotero's own highlight palette uses "80" = 50%)
pref("extensions.taxonomy-notetaker.background.alpha", "80");
// Colored underline thickness in CSS (e.g. "2px", "2.5px", "1.5px")
pref("extensions.taxonomy-notetaker.underline.thickness", "2px");
// Multi-Profile Palette Presets (custom saved presets JSON + active preset id)
pref("extensions.taxonomy-notetaker.palette.presets", "{}");
pref("extensions.taxonomy-notetaker.palette.activePreset", "full-9");

// ── Input surfaces & pronunciation ─────────────────────────────────────────
pref("extensions.taxonomy-notetaker.shortcuts.enabled", true);
pref("extensions.taxonomy-notetaker.shortcuts.background", true);
pref("extensions.taxonomy-notetaker.bar.enabled", true);
pref("extensions.taxonomy-notetaker.bar.ctrlShiftClick", true);
pref("extensions.taxonomy-notetaker.bar.minChars", 2);
pref("extensions.taxonomy-notetaker.bar.showDigits", true);
// "text" | "background" | "underline"
pref("extensions.taxonomy-notetaker.bar.mode", "text");
pref("extensions.taxonomy-notetaker.bar.showModeText", true);
pref("extensions.taxonomy-notetaker.bar.showModeHighlight", true);
pref("extensions.taxonomy-notetaker.bar.showModeUnderline", true);
pref("extensions.taxonomy-notetaker.bar.showFormatMenu", true);
pref("extensions.taxonomy-notetaker.bar.showClearButton", true);
pref("extensions.taxonomy-notetaker.bar.showCardButton", true);
pref("extensions.taxonomy-notetaker.bar.showSubcodeButton", true);
// "floating" | "rail-left" | "rail-right"
pref("extensions.taxonomy-notetaker.bar.dockMode", "floating");
pref("extensions.taxonomy-notetaker.bar.railCollapsed", false);
pref("extensions.taxonomy-notetaker.subcode.syncToItemTags", true);
pref("extensions.taxonomy-notetaker.subcode.recent", "[]");
pref("extensions.taxonomy-notetaker.bar.showPronounce", true);
// "us" | "gb"
pref("extensions.taxonomy-notetaker.pronunciation.accent", "us");
pref("extensions.taxonomy-notetaker.contextMenu.enabled", true);

// ── Below-selection AI Semantic Highlighting ("Zing" Bar — unlocks passively with Taxonomy Triage >= 1.8.0) ──
// "full" | "pill" | "off"
pref("extensions.taxonomy-notetaker.ai.barMode", "full");
pref("extensions.taxonomy-notetaker.ai.minChars", 60);
// "layered" | "highlight" | "text" | "underline"
pref("extensions.taxonomy-notetaker.ai.style", "layered");
// "same-color" | "cross-code"
pref("extensions.taxonomy-notetaker.ai.layeredMode", "same-color");
// "sparse" | "balanced" | "thorough"
pref("extensions.taxonomy-notetaker.ai.density", "balanced");
pref("extensions.taxonomy-notetaker.ai.showStylePreview", true);
pref("extensions.taxonomy-notetaker.ai.permitLayering", false);
pref("extensions.taxonomy-notetaker.atelier.unlocked", false);
pref("extensions.taxonomy-notetaker.atelier.showThemes", true);

// ── Obsidian bridge ────────────────────────────────────────────────────────
pref("extensions.taxonomy-notetaker.obsidian.vault", "");
pref("extensions.taxonomy-notetaker.obsidian.vaultPrompted", false);
// Leave empty to auto-detect (personal library → your zotero.org user ID; groups → group ID)
pref("extensions.taxonomy-notetaker.obsidian.libraryIDOverride", "");
pref("extensions.taxonomy-notetaker.obsidian.toolbarButton", true);
// Icon-only by default (Obsidian gem icon) to prevent toolbar wrapping on narrow panes
pref("extensions.taxonomy-notetaker.obsidian.toolbarButtonLabel", false);
// When true, skips confirmation and opens obsidian:// directly via OS handler
pref("extensions.taxonomy-notetaker.obsidian.alwaysOpen", false);
// Subtle in-editor launch pill (off by default — never spawns a separate OS window)
pref("extensions.taxonomy-notetaker.obsidian.showLaunchNotice", false);
pref("extensions.taxonomy-notetaker.obsidian.syncBeforeOpen", true);
pref("extensions.taxonomy-notetaker.obsidian.syncTimeoutMs", 6000);
// PDF reader annotation menu
pref("extensions.taxonomy-notetaker.reader.enabled", true);
pref("extensions.taxonomy-notetaker.reader.extraItems", true);
pref("extensions.taxonomy-notetaker.reader.pronounceItem", true);
// "citekey" | "zotflow"
pref("extensions.taxonomy-notetaker.reader.noteTarget", "citekey");
pref("extensions.taxonomy-notetaker.reader.notePathTemplate", "@{citekey}");
pref("extensions.taxonomy-notetaker.reader.secondLaunchDelayMs", 900);
// Visual Child-Note Sync Zone & Reflow Reader
pref("extensions.taxonomy-notetaker.summary.templatePreset", "preset_asstrole_suite");
pref("extensions.taxonomy-notetaker.summary.includeSynthesisZone", true);
pref("extensions.taxonomy-notetaker.summary.surgicalResync", true);
