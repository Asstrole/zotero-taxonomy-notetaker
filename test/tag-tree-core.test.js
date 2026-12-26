"use strict";

const { describe, it } = require("node:test");
const assert = require("node:assert/strict");
const Core = require("../addon/content/tag-tree-core.js");

describe("tag-tree-core", () => {
  it("parses hierarchical / and :: tag paths cleanly", () => {
    const p1 = Core.parseTagPath("#methods/qualitative/interviews");
    assert.deepEqual(p1.segments, ["methods", "qualitative", "interviews"]);
    assert.equal(p1.normalized, "methods/qualitative/interviews");
    assert.equal(p1.depth, 3);

    const p2 = Core.parseTagPath("theory::phenomenology::husserl");
    assert.deepEqual(p2.segments, ["theory", "phenomenology", "husserl"]);
    assert.equal(p2.delimiter, "::");
  });

  it("builds nested tag tree with direct/subtree counts, filtering, and OR/AND selection", () => {
    const items = [
      { key: "A", tags: ["methods/qual", "theory::phenom"] },
      { key: "B", tags: ["methods/qual/interviews", "theory::phenom"] },
      { key: "C", tags: ["methods/quant"] },
    ];
    const tree = Core.buildNestedTagTree(items);
    assert.equal(tree.length, 2);
    const methods = tree.find((n) => n.label === "methods");
    assert.equal(methods.directCount, 0);
    assert.equal(methods.subtreeCount, 3);
    const qual = methods.children.find((n) => n.label === "qual");
    assert.equal(qual.directCount, 1);
    assert.equal(qual.subtreeCount, 2);

    const filtered = Core.filterTagTree(tree, "interviews");
    assert.equal(filtered.length, 1);
    assert.equal(filtered[0]._autoExpand, true);
    assert.equal(filtered[0].children[0].children[0].label, "interviews");

    assert.deepEqual(Core.collectMatchingItemKeys(tree, ["methods/qual", "methods/quant"], { mode: "OR" }), ["A", "B", "C"]);
    assert.deepEqual(Core.collectMatchingItemKeys(tree, ["methods/qual", "theory/phenom"], { mode: "AND" }), ["A", "B"]);
  });

  it("plans safe subtree tag renames and blocks collisions", () => {
    const counts = new Map([
      ["methods/qual", 2],
      ["methods/qual/interviews", 4],
      ["theory::ethics", 1],
    ]);
    const ok = Core.planSubtreeTagRename(counts, "methods/qual", "methodology/qualitative");
    assert.equal(ok.valid, true);
    assert.equal(ok.totalTags, 2);
    assert.equal(ok.totalItems, 6);
    assert.equal(ok.changes[0].newTag, "methodology/qualitative");
    assert.equal(ok.changes[1].newTag, "methodology/qualitative/interviews");

    counts.set("methodology/qualitative", 1);
    const blocked = Core.planSubtreeTagRename(counts, "methods/qual", "methodology/qualitative");
    assert.equal(blocked.valid, false);
    assert.equal(blocked.collisions.length, 1);
  });

  it("builds and parses personal and group cross-PDF annotation links", () => {
    const md1 = Core.buildAnnotationLinkMarkdown({
      relation: "Contrasts",
      targetLabel: "Smith 2024 p. 12",
      libraryPath: "library",
      attachmentKey: "PDF11111",
      pageLabel: "12",
      annotationKey: "ANN11111",
      excerpt: "Sample quote.",
    });
    const md2 = Core.buildAnnotationLinkMarkdown({
      relation: "Supports",
      targetLabel: "Jones 2023 p. 5",
      libraryPath: "groups/4242",
      attachmentKey: "PDF22222",
      pageLabel: "5",
      annotationKey: "ANN22222",
    });
    const parsed = Core.parseAnnotationLinks(md1 + "\n" + md2);
    assert.equal(parsed.length, 2);
    assert.equal(parsed[0].relation, "Contrasts");
    assert.equal(parsed[0].attachmentKey, "PDF11111");
    assert.equal(parsed[0].annotationKey, "ANN11111");
    assert.equal(parsed[0].pageLabel, "12");
    assert.equal(parsed[1].libraryPath, "groups/4242");
    assert.equal(parsed[1].relation, "Supports");
  });

  it("builds and parses pinned diagram references while blocking javascript/HTML XSS", () => {
    const html = Core.buildPinnedDiagramHtml({
      title: "Plate IV <script>alert(1)</script>",
      locator: "Fig. 2, p. 44",
      sourceRef: "javascript:alert(1)",
      caption: "Visual comparison of framing.",
      dataUri: "data:text/html;base64,PHNjcmlwdD4=",
    });
    assert.ok(!html.includes("<script>"));
    assert.ok(!html.includes("javascript:"));
    assert.ok(!html.includes("data:text/html"));
    const refs = Core.parsePinnedDiagramRefs(html);
    assert.equal(refs.length, 1);
    assert.equal(refs[0].locator, "Fig. 2, p. 44");
    assert.equal(refs[0].sourceRef, "");
    assert.equal(refs[0].hasImage, false);

    const safeImg = "data:image/png;base64,iVBORw0KGgo=";
    const html2 = Core.buildPinnedDiagramHtml({
      title: "Safe Figure",
      locator: "p. 9",
      sourceRef: "https://example.org/fig.png",
      dataUri: safeImg,
    });
    const refs2 = Core.parsePinnedDiagramRefs(html2);
    assert.equal(refs2[0].hasImage, true);
    assert.equal(refs2[0].sourceRef, "https://example.org/fig.png");
  });
});
