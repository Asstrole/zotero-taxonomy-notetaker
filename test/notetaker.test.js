"use strict";

const { describe, it } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

// Lightweight pure-JS HTML parser stub for noteHtmlToObsidianMarkdown unit test
function createMiniDOMParser() {
  const voidTags = new Set(["br", "hr", "img"]);
  function parseAttrs(str) {
    const attrs = {};
    const style = {};
    const re = /([a-zA-Z0-9_-]+)\s*=\s*"([^"]*)"/g;
    let m;
    while ((m = re.exec(str || "")) !== null) {
      attrs[m[1].toLowerCase()] = m[2];
    }
    if (attrs.style) {
      for (const decl of attrs.style.split(";")) {
        const idx = decl.indexOf(":");
        if (idx === -1) continue;
        const k = decl.slice(0, idx).trim().toLowerCase().replace(/-([a-z])/g, (_, c) => c.toUpperCase());
        const v = decl.slice(idx + 1).trim();
        style[k] = v;
      }
    }
    return { attrs, style };
  }
  function makeEl(tag, rawAttrs = "") {
    const { attrs, style } = parseAttrs(rawAttrs);
    const node = {
      nodeType: 1,
      tagName: tag.toUpperCase(),
      childNodes: [],
      get children() {
        return this.childNodes.filter((c) => c.nodeType === 1);
      },
      style,
      classList: {
        contains: (cls) => (attrs.class || "").split(/\s+/).includes(cls),
      },
      getAttribute: (k) => (k.toLowerCase() in attrs ? attrs[k.toLowerCase()] : null),
      get textContent() {
        return this.childNodes.map((c) => (c.nodeType === 3 ? c.nodeValue : c.textContent)).join("");
      },
    };
    return node;
  }
  return class MiniDOMParser {
    parseFromString(html) {
      const root = makeEl("div", 'id="__tnt_md"');
      const stack = [root];
      const tokRe = /<\/?([a-zA-Z0-9]+)([^>]*)>|([^<]+)/g;
      let m;
      while ((m = tokRe.exec(String(html || ""))) !== null) {
        if (m[3] !== undefined) {
          stack[stack.length - 1].childNodes.push({ nodeType: 3, nodeValue: m[3] });
          continue;
        }
        const full = m[0];
        const tag = m[1].toLowerCase();
        const isClose = full.startsWith("</");
        if (isClose) {
          for (let i = stack.length - 1; i > 0; i--) {
            if (stack[i].tagName.toLowerCase() === tag) {
              stack.length = i;
              break;
            }
          }
          continue;
        }
        const el = makeEl(tag, m[2]);
        stack[stack.length - 1].childNodes.push(el);
        if (!voidTags.has(tag) && !full.endsWith("/>")) {
          stack.push(el);
        }
      }
      const wrapper = root.children[0] || root;
      return {
        body: wrapper,
        getElementById: (id) => (id === "__tnt_md" ? wrapper : null),
      };
    }
  };
}

globalThis.DOMParser = createMiniDOMParser();
globalThis.Zotero = {
  Prefs: { get: () => null, set: () => {} },
  getMainWindow: () => ({ DOMParser: globalThis.DOMParser }),
  debug: () => {},
  logError: () => {},
};
const helpers = require("../addon/content/taxonomy-notetaker.js");

describe("zotero-taxonomy-notetaker v1.12.0 pure helpers", () => {
  it("parses raw JSON, fenced tnt-palette-v1 Codebook MD, Markdown table, and REFI-QDA .qdc", () => {
    const jsonInput = JSON.stringify({
      version: 1,
      slots: {
        1: { hex: "#FFD400", name: "Key", label: "Important ideas", enabled: true },
        4: { hex: "#5FB236", name: "Findings", label: "Results", enabled: true },
      },
    });
    const rJson = helpers.parseSharedTaxonomyInput(jsonInput);
    assert.equal(rJson.sourceKind, "json");
    assert.equal(rJson.slotCount, 2);

    const mdCodebook = [
      "# Codebook",
      "```json tnt-palette-v1",
      jsonInput,
      "```",
    ].join("\n");
    const rMd = helpers.parseSharedTaxonomyInput(mdCodebook);
    assert.equal(rMd.sourceKind, "codebook-md");
    assert.equal(rMd.payload.slots["4"].hex, "#5FB236");

    const mdTable = [
      "| Shortcut | Color | Hex | Meaning |",
      "|---|---|---|---|",
      "| Alt+1 | Yellow | #FFD400 | Emphasis |",
      "| Alt+6 | Violet | #9956BE | Methods |",
    ].join("\n");
    const rTable = helpers.parseSharedTaxonomyInput(mdTable);
    assert.equal(rTable.sourceKind, "markdown-table");
    assert.equal(rTable.slotCount, 2);
    assert.equal(rTable.payload.slots["6"].hex, "#9956BE");

    const qdc = `<?xml version="1.0" encoding="UTF-8"?>
<CodeBook xmlns="urn:QDA-XML:codebook:1.0">
  <Codes>
    <Code guid="1" name="Theme Alpha" color="#2EA8E5" isCodable="true"/>
    <Code color="#e56eee" guid="2" name="Research Gap" />
  </Codes>
</CodeBook>`;
    const rQdc = helpers.parseSharedTaxonomyInput(qdc);
    assert.equal(rQdc.sourceKind, "refi-qda-qdc");
    assert.equal(rQdc.slotCount, 2);
    assert.equal(rQdc.payload.slots["1"].name, "Theme Alpha");
    assert.equal(rQdc.payload.slots["1"].hex, "#2EA8E5");
    assert.equal(rQdc.payload.slots["2"].hex, "#E56EEE");
  });

  it("computes colorDistance / rgbDistance accurately", () => {
    assert.equal(helpers.colorDistance, helpers.rgbDistance);
    assert.equal(helpers.colorDistance("#FFD400", "#FFD400"), 0);
    assert.ok(Math.abs(helpers.colorDistance("#000000", "#FFFFFF") - Math.sqrt(3 * 255 * 255)) < 0.01);
    assert.equal(helpers.colorDistance("invalid", "#FFFFFF"), 999);
  });

  it("emits true-color circular dots with zero U+1F338 flower glyphs across addon/", () => {
    const dotGold = helpers.formatSlotDotHTML("#FFD400");
    assert.ok(dotGold.includes("●") && dotGold.includes("#FFD400"));
    assert.ok(!dotGold.includes("\u{1F338}"));

    const dotWhite = helpers.formatSlotDotHTML("#FFFFFF");
    assert.ok(dotWhite.includes("tnt-dot-glyph"));

    const addonDir = path.join(__dirname, "..", "addon");
    const walk = (dir) => {
      for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
        const full = path.join(dir, ent.name);
        if (ent.isDirectory()) walk(full);
        else if (/\.(js|xhtml|css|ftl|json)$/i.test(ent.name)) {
          const text = fs.readFileSync(full, "utf8");
          assert.ok(!text.includes("\u{1F338}"), `Unexpected U+1F338 in ${full}`);
        }
      }
    };
    walk(addonDir);
  });

  it("converts Zotero note HTML to Obsidian Markdown preserving highlights, text colors, underlines, and links", () => {
    const html = [
      "<h2>Findings</h2>",
      '<p>Key <strong>result</strong> with <span style="color: #5FB236">green claim</span> and ',
      '<u style="text-decoration-color: #2EA8E5">blue term</u> and ',
      '<span style="background-color: #FFD40080">yellow highlight</span> ',
      '(<a href="zotero://open-pdf/library/items/ABCD1234?page=3">p. 3</a>).</p>',
      "<script>alert(1)</script>",
      "<ul><li>Item one</li><li>Item two</li></ul>",
    ].join("");
    const md = helpers.noteHtmlToObsidianMarkdown(html);
    assert.ok(md.includes("## Findings"), "Preserves heading");
    assert.ok(md.includes("**result**"), "Preserves bold");
    assert.ok(md.includes("#5FB236") && md.includes("green claim"), "Preserves text color");
    assert.ok(md.includes('text-decoration-color: #2EA8E5') && md.includes("blue term"), "Preserves colored underline");
    assert.ok(md.includes("yellow highlight"), "Preserves highlight text");
    assert.ok(md.includes("[p. 3](zotero://open-pdf/library/items/ABCD1234?page=3)"), "Preserves deep link");
    assert.ok(!md.includes("alert(1)"), "Strips script tags");
    assert.ok(md.includes("- Item one") && md.includes("- Item two"), "Preserves list items");
  });

  it("never passes an icon property on append({...}) inside registerReaderMenu (Zotero 10 crash guard)", () => {
    const src = fs.readFileSync(
      path.join(__dirname, "..", "addon", "content", "taxonomy-notetaker.js"),
      "utf8"
    );
    const start = src.indexOf("function registerReaderMenu()");
    assert.ok(start !== -1, "registerReaderMenu function must exist");
    const nextFn = src.indexOf("\n  function ", start + 1);
    const block = src.slice(start, nextFn !== -1 ? nextFn : src.length);
    const appendCalls = block.match(/append\s*\(\s*\{[\s\S]*?\}\s*\)/g) || [];
    assert.ok(appendCalls.length > 0, "Expected at least one append({...}) call in registerReaderMenu");
    for (const call of appendCalls) {
      assert.ok(!/\bicon\s*:/.test(call), `Forbidden icon: property in registerReaderMenu append call:\n${call}`);
    }
  });

  it("awaits Zotero.Items.getAll Promises in collectLibraryTagSnapshot and renameTagSubtree (Zotero 10 Gecko fix)", () => {
    const src = fs.readFileSync(
      path.join(__dirname, "..", "addon", "content", "taxonomy-notetaker.js"),
      "utf8"
    );
    assert.ok(/async\s+function\s+collectLibraryTagSnapshot\s*\(/.test(src), "collectLibraryTagSnapshot must be async");
    const getAllMatches = src.match(/[^\n]*Zotero\.Items(?:\?\.|\.)getAll\s*\([^\n]*/g) || [];
    assert.ok(getAllMatches.length >= 2, "Expected Zotero.Items.getAll calls in tag tree helpers");
    for (const line of getAllMatches) {
      assert.ok(/\bawait\s+Zotero\.Items(?:\?\.|\.)getAll\s*\(/.test(line), `Un-awaited Zotero.Items.getAll Promise:\n${line}`);
    }
  });

  it("lowercases annotationColor in applyExternalHighlightSnap (Zotero 7-11 validator guard)", () => {
    const src = fs.readFileSync(
      path.join(__dirname, "..", "addon", "content", "taxonomy-notetaker.js"),
      "utf8"
    );
    const start = src.indexOf("async function applyExternalHighlightSnap(");
    assert.ok(start !== -1, "applyExternalHighlightSnap must exist");
    const end = src.indexOf("\n  async function ", start + 1);
    const block = src.slice(start, end !== -1 ? end : start + 900);
    assert.ok(/annotationColor\s*=\s*String\([^)]*\)\.toLowerCase\(\)/.test(block), "applyExternalHighlightSnap must lowercase annotationColor for Zotero item.js");
  });

  it("routes Note-Taker floating (#tnt-aa-orb) and Tag Tree (.tnt-tt-aa-seal) Atelier orbs to unified Zotero Suite & Active Study menu", () => {
    const pgzSrc = fs.readFileSync(
      path.join(__dirname, "..", "addon", "content", "pipeline-guide-zotero.js"),
      "utf8"
    );
    assert.ok(pgzSrc.includes('"[class*=\'-aa-seal\']"'), "ZOTERO_UNIFIED_ORB_SELECTOR must match *-aa-seal");
    assert.ok(pgzSrc.includes('"[class*=\'-aa-orb\']"'), "ZOTERO_UNIFIED_ORB_SELECTOR must match *-aa-orb");
    assert.ok(pgzSrc.includes('"[id$=\'-aa-orb\']"'), "ZOTERO_UNIFIED_ORB_SELECTOR must match *-aa-orb IDs");

    const ntSrc = fs.readFileSync(
      path.join(__dirname, "..", "addon", "content", "taxonomy-notetaker.js"),
      "utf8"
    );
    assert.ok(
      ntSrc.includes("handleZoteroAporiaOrbActivation(hostWin, hostDoc, aaOrb.__aaHostVirtualAnchor"),
      "#tnt-aa-orb must bridge iframe coordinates to hostWin handleZoteroAporiaOrbActivation"
    );

    const ttSrc = fs.readFileSync(
      path.join(__dirname, "..", "addon", "content", "tag-tree-window.js"),
      "utf8"
    );
    assert.ok(
      ttSrc.includes("handleZoteroAporiaOrbActivation(window, doc, aaSeal"),
      "tag-tree-window .tnt-tt-aa-seal must delegate to handleZoteroAporiaOrbActivation"
    );
  });
});
