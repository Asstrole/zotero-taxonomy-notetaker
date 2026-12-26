"use strict";

const { describe, it } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const Core = require("../addon/content/notetaker-core.js");

const ROOT = path.resolve(__dirname, "..");

describe("zotero-taxonomy-notetaker notetaker-core.js & packaging", () => {
  it("formats Zotero-safe #subcode HTML chips and builds hierarchy trees", () => {
    const html = Core.formatSubcodeChipHtml("Theory::Authenticity/Adjuvant", {
      slot: { num: "5", hex: "#2EA8E5" },
      selection: "verbatim phrase",
      backgroundAlpha: "26",
      highlightAlpha: "80",
    });
    assert.ok(html.includes('data-tnt-subcode="theory/authenticity/adjuvant"'));
    assert.ok(html.includes("#2ea8e580"));
    assert.ok(html.includes("#2ea8e526"));
    assert.ok(html.includes("#theory/authenticity/adjuvant"));

    const found = Core.extractSubcodeChipsFromText(html, { isHtmlOnly: true });
    assert.ok(found.some((e) => e.path === "theory/authenticity/adjuvant"));
  });

  it("recolors Zotero HTML note markup across text, highlights, underlines & #subcode chips", () => {
    const html = [
      '<p><span style="color: #FFD400">text</span></p>',
      '<p><span style="background-color: #ffd40080">bg</span></p>',
      '<p><u style="text-decoration-color: #FFD400">ul</u></p>',
      Core.formatSubcodeChipHtml("methods/case", { slot: { num: "1", hex: "#FFD400" } }),
    ].join("");
    const res = Core.applyBatchRecolorToText(html, {
      mode: "recolor",
      fromHex: "#FFD400",
      toHex: "#5FB236",
      isHtmlOnly: true,
    });
    assert.equal(res.changes, 4);
    assert.equal(res.byTarget.text, 1);
    assert.equal(res.byTarget.highlight, 1);
    assert.equal(res.byTarget.underline, 1);
    assert.equal(res.byTarget.subcode, 1);
    assert.ok(res.text.includes("#5fb23680"));
    assert.ok(res.text.includes("#5FB236"));
  });

  it("audits WCAG 2.1 contrast and guarantees AA auto-fix on dark & light backgrounds", () => {
    const audit = Core.auditPaletteContrast({
      1: { hex: "#FFD400", name: "Yellow", enabled: true },
      6: { hex: "#9956BE", name: "Deep Violet", enabled: true },
      9: { hex: "#FFFFFF", name: "White", enabled: true },
    });
    assert.equal(audit.summary.enabledCount, 3);
    for (const row of audit.slots) {
      const fDark = Core.suggestAccessibleHex(row.hex, "#1E1E1E", 4.5);
      const fLight = Core.suggestAccessibleHex(row.hex, "#FFFFFF", 4.5);
      assert.ok(Core.contrastRatio(fDark, "#1E1E1E") >= 4.5);
      assert.ok(Core.contrastRatio(fLight, "#FFFFFF") >= 4.5);
    }
  });

  it("prefs.js lines match Zotero strict format and .xhtml fragments omit <?xml", () => {
    const prefs = fs.readFileSync(path.join(ROOT, "addon/prefs.js"), "utf8").split(/\r?\n/);
    prefs.forEach((line, idx) => {
      const s = line.trim();
      if (!s || s.startsWith("//")) return;
      assert.match(s, /^pref\("[^"]+",\s*(".*"|true|false|-?\d+)\);$/, `prefs.js:${idx + 1}: ${s}`);
    });
    const contentDir = path.join(ROOT, "addon/content");
    for (const fn of fs.readdirSync(contentDir)) {
      if (!fn.endsWith(".xhtml")) continue;
      const body = fs.readFileSync(path.join(contentDir, fn), "utf8");
      assert.equal(body.trimStart().startsWith("<?xml"), false, `${fn} must not start with <?xml`);
    }
  });
});
