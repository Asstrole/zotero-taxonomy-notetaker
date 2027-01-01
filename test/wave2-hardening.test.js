"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const notetaker = require("../addon/content/taxonomy-notetaker.js");
const tagTreeCore = require("../addon/content/tag-tree-core.js");
const notetakerCore = require("../addon/content/notetaker-core.js");
const manifest = require("../addon/manifest.json");

function loadBootstrapHarness({ loadSubScriptImpl, reason }) {
  const src = fs.readFileSync(path.join(__dirname, "../addon/bootstrap.js"), "utf8");
  let destructCount = 0;
  let cacheInvalidated = 0;
  const ctx = {
    ADDON_UPGRADE: 6,
    ADDON_INSTALL: 5,
    ADDON_DOWNGRADE: 7,
    APP_STARTUP: 1,
    APP_SHUTDOWN: 2,
    Zotero: {
      initializationPromise: Promise.resolve(),
      logError() {},
    },
    Services: {
      obs: {
        notifyObservers(_s, topic) {
          if (topic === "startupcache-invalidate") cacheInvalidated++;
        },
      },
      io: { newURI: (u) => ({ spec: u }) },
      scriptloader: { loadSubScript: loadSubScriptImpl },
    },
    Components: {
      classes: {
        "@mozilla.org/addons/addon-manager-startup;1": {
          getService() {
            return {
              registerChrome() {
                return {
                  destruct() {
                    destructCount++;
                  },
                };
              },
            };
          },
        },
      },
      interfaces: { amIAddonManagerStartup: {} },
    },
  };
  vm.runInNewContext(src, ctx);
  return {
    run: () => ctx.startup({ id: "zotero-taxonomy-notetaker@asstrole", version: "1.16.0", rootURI: "jar:file:///nt.xpi!/" }, reason),
    getDestructCount: () => destructCount,
    getCacheInvalidated: () => cacheInvalidated,
  };
}

test("W2-FA-60 & W2-FA-69: bootstrap.js gates startupcache-invalidate off cold start, uses safe loadFresh, destructs chromeHandle, and has 1.16.0 fallbacks", async () => {
  const bootSrc = fs.readFileSync(path.join(__dirname, "../addon/bootstrap.js"), "utf8");
  const ntSrc = fs.readFileSync(path.join(__dirname, "../addon/content/taxonomy-notetaker.js"), "utf8");
  assert.equal(manifest.version, "1.16.11");
  assert.doesNotMatch(bootSrc, /"1\.1[245]\.0"/, "bootstrap.js must not retain stale 1.14.0/1.15.0 fallbacks");
  assert.doesNotMatch(ntSrc, /addonVersion \|\| "1\.1[25]\.0"/, "taxonomy-notetaker.js must not retain stale 1.12.0/1.15.0 fallbacks");

  // Cold start (APP_STARTUP = 1) must NOT invalidate startup cache
  const cold = loadBootstrapHarness({
    reason: 1,
    loadSubScriptImpl(_url, target) {
      if (target && target.module) target.module.exports = {};
    },
  });
  await cold.run();
  assert.equal(cold.getCacheInvalidated(), 0, "Cold start must not fire startupcache-invalidate");

  // Upgrade (ADDON_UPGRADE = 6) MUST invalidate startup cache
  const upg = loadBootstrapHarness({
    reason: 6,
    loadSubScriptImpl(_url, target) {
      if (target && target.module) target.module.exports = {};
    },
  });
  await upg.run();
  assert.equal(upg.getCacheInvalidated(), 1, "Upgrade must fire startupcache-invalidate");

  // JS error must NOT double-eval and MUST call chromeHandle.destruct()
  let calls = 0;
  const fail = loadBootstrapHarness({
    reason: 1,
    loadSubScriptImpl() {
      calls++;
      throw new TypeError("runtime error");
    },
  });
  await assert.rejects(() => fail.run(), TypeError);
  assert.equal(calls, 1);
  assert.equal(fail.getDestructCount(), 1);
});

test("W2-ZP-05: ensureZoteroSuiteRegistry preserves capabilities and upgrades legacy stubs", () => {
  const host = {};
  const reg = notetaker.ensureZoteroSuiteRegistry(host, "ResearcherSuiteRegistry");
  assert.equal(typeof reg.subscribe, "function");
  assert.equal(typeof reg.onChange, "function");
  assert.equal(typeof reg.listAssetFolders, "function");
  assert.equal(typeof reg.getEgoNeighbors, "function");
  assert.equal(typeof reg.focusPaper, "function");
  const seen = [];
  reg.onChange((ev, d) => seen.push([ev, d && d.id]));
  const fn = () => "pal";
  reg.registerPlugin({ id: "zotero-taxonomy-notetaker", name: "Taxonomy Note-Taker", layer: 1, getPalette: fn });
  assert.equal(reg.getPlugin("zotero-taxonomy-notetaker").getPalette, fn);
  assert.deepEqual(seen, [["register", "zotero-taxonomy-notetaker"]]);
});

test("W2-ZP-16: mergeSyncZoneHtml preserves data-obsidian-path attribute across resyncs", () => {
  const existing = [
    '<div data-schema-version="9">',
    "<h2>Synthesis &amp; Notes</h2><p>My manual memo.</p><hr/>",
    '<div data-tnt-sync-zone="1" data-obsidian-path="Literature/Smith (2024).md" data-tnt-template="preset_asstrole_suite"><p>Old synced body</p></div>',
    "</div>",
  ].join("");
  const res = notetaker.mergeSyncZoneHtml(existing, "<p>Updated synced body</p>");
  assert.equal(res.resynced, true);
  assert.match(res.html, /data-obsidian-path="Literature\/Smith \(2024\)\.md"/, "data-obsidian-path must be preserved");
  assert.match(res.html, /My manual memo\./);
  assert.match(res.html, /Updated synced body/);

  // Single-quoted variant
  const existingSq = `<div data-tnt-sync-zone='1' data-obsidian-path='Notes/Paper_A.md'><p>Old</p></div>`;
  const resSq = notetaker.mergeSyncZoneHtml(existingSq, "<p>New</p>");
  assert.match(resSq.html, /data-obsidian-path="Notes\/Paper_A\.md"/);
});

test("W2-FA-41: Reflow Reader extracts current page via PDF.js or form-feed split (never Page 1 on Page 15)", async () => {
  // 1. PDF.js getPage(pageNum) path
  let requestedPage = 0;
  const pdfJsReader = {
    itemID: 55,
    _state: { pageIndex: 14 }, // Page 15
    _internalReader: {
      _pdfDocument: {
        async getPage(num) {
          requestedPage = num;
          return {
            async getTextContent() {
              return {
                items: [
                  { str: "Fifteenth page empirical findings confirm qualitative convergence across cases.", hasEOL: true },
                ],
              };
            },
          };
        },
      },
    },
  };
  const r1 = await notetaker.extractReflowParagraphsForReader(pdfJsReader, {});
  assert.equal(requestedPage, 15);
  assert.equal(r1.pageNum, 15);
  assert.match(r1.paragraphs[0], /Fifteenth page empirical findings/);

  // 2. Fallback to ft.text.split("\f")[pageIndex]
  const ffReader = { itemID: 56, _state: { pageIndex: 2 } }; // Page 3
  const mockZoteroFf = {
    PDFWorker: {
      async getFullText() {
        return {
          text: "Page one introduction text that should not show.\fPage two methods text that should not show.\fPage three discussion paragraph with rich empirical detail.",
        };
      },
    },
  };
  const r2 = await notetaker.extractReflowParagraphsForReader(ffReader, mockZoteroFf);
  assert.equal(r2.pageNum, 3);
  assert.match(r2.paragraphs[0], /Page three discussion paragraph/);
  assert.doesNotMatch(r2.paragraphs.join(" "), /Page one introduction/);

  // 3. When form-feed pages are absent on Page 15, MUST NOT silently show Page 1 text
  const noFfReader = { itemID: 57, _state: { pageIndex: 14 } };
  const mockZoteroNoFf = {
    PDFWorker: {
      async getFullText() {
        return { text: "Page one only blob without any page breaks at all." };
      },
    },
  };
  const r3 = await notetaker.extractReflowParagraphsForReader(noFfReader, mockZoteroNoFf);
  assert.equal(r3.pageNum, 15);
  assert.doesNotMatch(r3.paragraphs.join(" "), /Page one only blob/);
});

test("W2-FA-70: digest.css light-mode .tnt-aa-mark rule appears after base .tnt-aa-mark and .tnt-aa-corner-seal", () => {
  const css = fs.readFileSync(path.join(__dirname, "../addon/content/digest.css"), "utf8");
  const baseIdx = css.indexOf(".tnt-aa-mark {");
  const sealIdx = css.indexOf(".tnt-aa-corner-seal {");
  const lightIdx = css.lastIndexOf("@media (prefers-color-scheme: light)");
  assert.ok(baseIdx !== -1 && sealIdx !== -1 && lightIdx !== -1);
  assert.ok(lightIdx > sealIdx, "@media (prefers-color-scheme: light) must follow .tnt-aa-corner-seal");
  const lightBlock = css.slice(lightIdx);
  assert.match(lightBlock, /\.tnt-aa-mark\s*\{[\s\S]*?color:\s*#5b21b6/);
});

test("W2-FA-45, W2-FA-71, W2-FA-73, W2-ZP-13, W2-FA-41 shutdown: read-only guards, shared Notes dispatcher, and dialog/reflow/TTS cleanup", async () => {
  const src = fs.readFileSync(path.join(__dirname, "../addon/content/taxonomy-notetaker.js"), "utf8");
  let origRegisterCalls = 0;
  const origRegister = function () { origRegisterCalls++; return "ok"; };
  let ttsCancelled = 0;
  let drawerRemoved = false;
  let digestClosed = false;
  let tagTreeClosed = false;
  let getAllTopLevelFlags = [];
  let roItemSaved = 0;
  let rwItemSaved = 0;

  const roItem = {
    id: 1,
    libraryID: 2,
    isRegularItem: () => true,
    getTags: () => [{ tag: "theme/a" }],
    removeTag() { roItemSaved++; },
    addTag() { roItemSaved++; },
    async saveTx() { roItemSaved++; },
  };
  const rwItem = {
    id: 2,
    libraryID: 1,
    isRegularItem: () => true,
    getTags: () => [{ tag: "theme/a" }],
    removeTag() {},
    addTag() {},
    async saveTx() { rwItemSaved++; },
  };
  const fakeWin = {
    speechSynthesis: { cancel() { ttsCancelled++; } },
    document: { getElementById: () => null, querySelectorAll: () => [] },
    openDialog(_url, name) {
      if (name === "tnt-digest") return { closed: false, close() { digestClosed = true; this.closed = true; } };
      return { closed: false, close() { tagTreeClosed = true; this.closed = true; } };
    },
  };

  const zoteroMock = {
    Prefs: { get: () => undefined, set() {}, registerObserver: () => "obs-1", unregisterObserver() {} },
    PreferencePanes: { register: async () => "pane-1", unregister() {} },
    Reader: {
      _readers: [
        {
          _iframeWindow: {
            speechSynthesis: { cancel() { ttsCancelled++; } },
            document: { getElementById: (id) => (id === "tnt-reflow-drawer" ? { remove() { drawerRemoved = true; } } : null) },
          },
        },
      ],
      registerEventListener() {},
      unregisterEventListener() {},
    },
    Notes: {
      _editorInstances: [],
      registerEditorInstance: origRegister,
    },
    Libraries: {
      userLibraryID: 1,
      get(id) {
        if (id === 2) return { libraryID: 2, editable: false, libraryType: "group" };
        if (id === 3) return { libraryID: 3, editable: true, libraryType: "feed" };
        return { libraryID: 1, editable: true, libraryType: "user" };
      },
      getAll() {
        return [
          { libraryID: 1, editable: true, libraryType: "user" },
          { libraryID: 2, editable: false, libraryType: "group" },
          { libraryID: 3, editable: true, libraryType: "feed" },
        ];
      },
    },
    Items: {
      async getAll(libID, onlyTopLevel) {
        getAllTopLevelFlags.push([libID, onlyTopLevel]);
        return libID === 1 ? [rwItem] : [roItem];
      },
    },
    getMainWindows: () => [fakeWin],
    getMainWindow: () => fakeWin,
    debug() {},
    logError() {},
  };

  const ctx = {
    Zotero: zoteroMock,
    Services: { wm: { getEnumerator: () => ({ hasMoreElements: () => false }) } },
    Components: { classes: {}, interfaces: {}, utils: { isDeadWrapper: () => false } },
    Cu: { isDeadWrapper: () => false },
    TagTreeCore: tagTreeCore,
    NotetakerCore: notetakerCore,
    rootURI: "chrome://taxonomy-notetaker/",
    addonID: "zotero-taxonomy-notetaker@asstrole",
    addonVersion: "1.16.0",
    console,
    Promise,
    Map,
    Set,
    WeakMap,
  };
  vm.runInNewContext(src, ctx);
  await zoteroMock.TaxonomyNotetaker.hooks.onStartup();

  // Shared _aporiaEditorSubscribers Set dispatcher installed (zero chaining)
  assert.ok(zoteroMock.Notes._aporiaEditorSubscribers instanceof Set);
  assert.equal(zoteroMock.Notes._aporiaEditorSubscribers.size, 1);
  // Add a simulated second add-on subscriber (e.g., Provenance)
  const peerCalls = [];
  const peerSub = (inst) => peerCalls.push(inst);
  zoteroMock.Notes._aporiaEditorSubscribers.add(peerSub);
  zoteroMock.Notes.registerEditorInstance({ instanceID: "ed-x" });
  assert.equal(origRegisterCalls, 1);
  assert.equal(peerCalls.length, 1);

  // collectLibraryTagSnapshot uses onlyTopLevel = true, renameTagSubtree skips read-only & feed libraries
  const renRes = await zoteroMock.TaxonomyNotetaker.api.renameTagSubtree("theme", "topic");
  assert.equal(renRes.ok, true);
  assert.equal(roItemSaved, 0, "read-only group items must never be mutated");
  assert.equal(rwItemSaved, 1, "editable personal items must be updated");
  assert.ok(getAllTopLevelFlags.some(([lib, top]) => lib === 1 && top === true), "collectLibraryTagSnapshot must pass onlyTopLevel=true");

  // Open tag-tree dialog and verify shutdown closes it, removes reflow drawer, cancels TTS, and drops only Note-Taker's subscriber
  zoteroMock.TaxonomyNotetaker.api.openTagTreeWindow(fakeWin);
  await zoteroMock.TaxonomyNotetaker.hooks.onShutdown();
  assert.equal(tagTreeClosed, true, "onShutdown must close open tag-tree-window");
  assert.equal(drawerRemoved, true, "onShutdown must remove #tnt-reflow-drawer");
  assert.ok(ttsCancelled >= 2, "onShutdown must cancel speechSynthesis on main & reader windows");
  assert.equal(zoteroMock.Notes._aporiaEditorSubscribers.size, 1, "peer subscriber must remain intact");
  assert.equal(zoteroMock.Notes._aporiaEditorSubscribers.has(peerSub), true);

  // Removing peer restores original registerEditorInstance
  zoteroMock.Notes._aporiaEditorSubscribers.delete(peerSub);
  // Simulate peer shutdown cleanup
  if (zoteroMock.Notes._aporiaEditorSubscribers.size === 0) {
    zoteroMock.Notes.registerEditorInstance = zoteroMock.Notes._aporiaEditorOrigRegister;
  }
  assert.equal(zoteroMock.Notes.registerEditorInstance, origRegister);

  // Guarded picker when no window exists
  zoteroMock.getMainWindow = () => null;
  assert.equal(await zoteroMock.TaxonomyNotetaker.api.saveTextFileViaPicker(null, "test.md", "hi"), null);

  // W2-FA-45: linkAnnotationToCopied uses getByLibraryAndKeyAsync and verifies BOTH annA and annB are editable BEFORE writing either
  let annBSaved = 0;
  let annASaved = 0;
  let getByLibKeyAsyncCalls = 0;
  const attA = { id: 901, key: "ATTA0001", libraryID: 2, parentID: 900 };
  const attB = { id: 902, key: "ATTB0002", libraryID: 1, parentID: 910 };
  const annA = {
    id: 903,
    key: "ANNA0001",
    libraryID: 2, // read-only group!
    isAnnotation: () => true,
    annotationPageLabel: "4",
    annotationText: "Read-only source quote",
    annotationComment: "",
    async saveTx() { annASaved++; },
  };
  const annB = {
    id: 904,
    key: "ANNB0002",
    libraryID: 1, // editable personal library!
    isAnnotation: () => true,
    annotationPageLabel: "9",
    annotationText: "Editable target quote",
    annotationComment: "",
    async saveTx() { annBSaved++; },
  };
  const itemsById = new Map([[901, attA], [902, attB]]);
  zoteroMock.Items.get = (id) => itemsById.get(id) || null;
  zoteroMock.Items.getAsync = async (id) => itemsById.get(id) || null;
  zoteroMock.Items.getByLibraryAndKey = (lib, k) => (lib === 2 && k === "ANNA0001" ? annA : lib === 1 && k === "ANNB0002" ? annB : null);
  zoteroMock.Items.getByLibraryAndKeyAsync = async (lib, k) => {
    getByLibKeyAsyncCalls++;
    return lib === 2 && k === "ANNA0001" ? annA : lib === 1 && k === "ANNB0002" ? annB : null;
  };
  zoteroMock.TaxonomyNotetaker.api.copyAnnotationAnchor({ itemID: 901 }, "ANNA0001");
  const linkRes = await zoteroMock.TaxonomyNotetaker.api.linkAnnotationToCopied({ itemID: 902 }, "ANNB0002", "Supports");
  assert.equal(linkRes.ok, false, "Must reject linking when source annotation is in a read-only library");
  assert.ok(getByLibKeyAsyncCalls >= 2, "Must use getByLibraryAndKeyAsync for both endpoints");
  assert.equal(annBSaved, 0, "annB must NOT be saved when annA is read-only (no half-written one-way link)");
  assert.equal(annASaved, 0);
});
