"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const nt = require("../addon/content/taxonomy-notetaker.js");

test("Wave B: CIE76 Lab color-snap maps external E-Ink / iPad highlight hexes to nearest Taxonomy slot", () => {
  const palette = [
    { num: "1", hex: "#FFD400", name: "Yellow", enabled: true },
    { num: "3", hex: "#FF6666", name: "Red", enabled: true },
    { num: "4", hex: "#5FB236", name: "Green", enabled: true },
    { num: "5", hex: "#2EA8E5", name: "Blue", enabled: true },
    { num: "6", hex: "#9956BE", name: "Deep Violet", enabled: true },
  ];

  // Exact match
  const exact = nt.snapHexToNearestPaletteSlot("#5fb236", palette);
  assert.equal(exact.exact, true);
  assert.equal(exact.deltaE, 0);
  assert.equal(exact.slot.num, "4");

  // iPad PDF Expert / Zotero legacy purple (#A28AE5) -> Slot 6 Deep Violet (#9956BE)
  const snapViolet = nt.snapHexToNearestPaletteSlot("#A28AE5", palette);
  assert.equal(snapViolet.exact, false);
  assert.equal(snapViolet.slot.num, "6");
  assert.ok(snapViolet.deltaE > 0 && snapViolet.deltaE < 35);

  // External warm highlighter yellow (#FFEA00) -> Slot 1 Yellow (#FFD400)
  const snapYellow = nt.snapHexToNearestPaletteSlot("#FFEA00", palette);
  assert.equal(snapYellow.slot.num, "1");
});

test("Wave B: mergeSyncZoneHtml surgically updates <div data-tnt-sync-zone=\"1\"> while preserving user Synthesis prose", () => {
  const initial = nt.mergeSyncZoneHtml("", "<h3>Synced Pass 1</h3><p>Quote A</p>", {
    presetId: "preset_asstrole_suite",
    includeSynthesis: true,
  });
  assert.equal(initial.resynced, false);
  assert.match(initial.html, /Synthesis &amp; Notes/);
  assert.match(initial.html, /data-tnt-sync-zone="1"/);

  // Simulate researcher writing custom synthesis prose above and below the sync zone
  const userEdited = initial.html
    .replace("<p></p>", "<p>My custom doctoral synthesis paragraph that MUST NEVER be overwritten.</p>")
    .replace("</div>", "</div><p>Post-sync methodological memo.</p>");

  const resynced = nt.mergeSyncZoneHtml(userEdited, "<h3>Synced Pass 2</h3><div><p>Quote A + Quote B</p></div>", {
    presetId: "preset_asstrole_suite",
  });
  assert.equal(resynced.resynced, true);
  assert.match(resynced.html, /My custom doctoral synthesis paragraph that MUST NEVER be overwritten\./);
  assert.match(resynced.html, /Post-sync methodological memo\./);
  assert.match(resynced.html, /Synced Pass 2/);
  assert.doesNotMatch(resynced.html, /Synced Pass 1/);
});

test("Wave B: formatAnnotationCitation formats APA Z-Link, Pandoc [@key, p. X], and LaTeX \\cite", () => {
  const meta = {
    text: "Provenance anchors archival trust.",
    citekey: "rivera2025",
    sourceAuthorYear: "Rivera, 2025",
  };
  const url = "zotero://open-pdf/library/items/ATT12345?page=14&annotation=ANN67890";
  assert.equal(nt.formatAnnotationCitation(meta, "14", url, "pandoc"), "[@rivera2025, p. 14]");
  assert.equal(nt.formatAnnotationCitation(meta, "14", url, "latex"), "\\cite[p.~14]{rivera2025}");
  assert.equal(
    nt.formatAnnotationCitation(meta, "14", url, "apa-zlink"),
    `"Provenance anchors archival trust." ([Rivera, 2025, p. 14](${url}))`
  );
});

test("Wave C1: 2-Way Obsidian Markdown -> Zotero ProseMirror HTML preserves colors, callouts & strips XSS", () => {
  const md = [
    "> [!tnt-4] Findings",
    "> <mark class=\"hl-slot-4\" data-tnt-slot=\"4\">Empirical finding</mark> with <span style=\"color: #2EA8E5\">blue theory</span> and <u style=\"text-decoration-color: #9956BE\">method</u>.",
    "",
    "==Highlighted excerpt== #provenance/trust <script>alert(1)</script> [Bad](javascript:alert(2)) [Good](zotero://open-pdf/library/items/ABC?page=4)",
  ].join("\n");
  const html = nt.convertObsidianMarkdownToZoteroHtml(md);
  assert.match(html, /border-left: 3px solid #5FB236/i);
  assert.match(html, /background-color: #5fb23680/i);
  assert.match(html, /color: #2EA8E5/i);
  assert.match(html, /text-decoration-color: #9956BE/i);
  assert.match(html, /data-tnt-subcode="provenance\/trust"/);
  assert.match(html, /zotero:\/\/open-pdf\/library\/items\/ABC\?page=4/);
  assert.doesNotMatch(html, /<script|javascript:/i);
});

test("Wave C1: mergeSyncZoneHtml resolves TemplateCore presets distinctly while keeping sync zone safe", () => {
  const compact = nt.mergeSyncZoneHtml("", "<blockquote><p>Verbatim</p></blockquote>", {
    presetId: "preset_clean_minimal",
    includeSynthesis: true,
  });
  assert.match(compact.html, /data-tnt-sync-zone="1"/);
  assert.match(compact.html, /data-tnt-template="preset_clean_minimal"/);
  assert.match(compact.html, /Template: Clean Minimal Markdown/);
});
