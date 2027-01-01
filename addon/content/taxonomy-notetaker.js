/* Taxonomy Note-Taker for Zotero 7+
 *
 * - Softer default prose color & customizable default/per-note fonts inside every note editor
 * - Alt+1..9 / Alt+Shift+1..7 / Alt+Shift+8 / Alt+0 semantic text colors, highlights & colored underlines
 * - Floating quick-swatch bar above selections with 3-mode switcher (Text / Highlight / Underline),
 *   embedded Aa Format Text dropdown, and 5-tier Studio Audio Pronunciation (🔊)
 * - Compact toolbar "F" font picker popover and Obsidian crystal icon button (zero toolbar wrap)
 * - Taxonomy, Font, and Pronunciation sections in the note editor & PDF reader right-click menus
 * - Direct obsidian:// launch with a real "Always open" option and zero stuck ProgressWindow popups
 * - Safe preview-first Batch Update Library Notes tool (fonts & colors)
 *
 * Colors and underlines go through the note editor's own ProseMirror plugins
 * (the same code path as Zotero's native toolbar buttons), so undo/redo, saving and sync work natively.
 *
 * License: MIT
 */
/* global Zotero, Services, Components, rootURI, addonID, addonVersion, TagTreeCore, NotetakerCore */
"use strict";

(function () {
  const { classes: Cc, interfaces: Ci, utils: Cu } =
    typeof Components !== "undefined"
      ? Components
      : { classes: {}, interfaces: {}, utils: {} };

  const PREF = "extensions.taxonomy-notetaker.";
  const NS = "tnt"; // CSS / DOM id namespace
  const STYLE_ID = `${NS}-style`;
  const GFONT_ID = `${NS}-gfont`;
  const BAR_ID = `${NS}-bar`;
  const AA_ORB_ID = `${NS}-aa-orb`;
  const AI_BAR_ID = `${NS}-ai-bar`;
  const AI_PREVIEW_ID = `${NS}-ai-preview-card`;
  const FMT_POP_ID = `${NS}-fmt-popover`;
  const CARD_POP_ID = `${NS}-card-popover`;
  const FONT_BTN_ID = `${NS}-font-btn`;
  const FONT_POP_ID = `${NS}-font-popover`;
  const BTN_ID = `${NS}-obsidian-btn`;
  const NOTICE_ID = `${NS}-inline-notice`;
  const MENU_CLASS = `${NS}-menu`;
  const TOOLS_ITEM_ID = `${NS}-tools-batch-item`;
  const TOOLS_PLAYGROUND_ID = `${NS}-tools-playground-item`;
  const TOOLS_TAG_TREE_ID = `${NS}-tools-tag-tree-item`;
  const _tagTreeCore = (function () {
    if (typeof TagTreeCore !== "undefined" && TagTreeCore) return TagTreeCore;
    if (typeof globalThis !== "undefined" && globalThis.TagTreeCore) return globalThis.TagTreeCore;
    if (typeof require === "function") {
      try {
        return require("./tag-tree-core.js");
      } catch (_) {}
    }
    return null;
  })();
  const _notetakerCore = (function () {
    if (typeof NotetakerCore !== "undefined" && NotetakerCore) return NotetakerCore;
    if (typeof globalThis !== "undefined" && globalThis.TaxonomyNotetakerCore) return globalThis.TaxonomyNotetakerCore;
    if (typeof require === "function") {
      try {
        return require("./notetaker-core.js");
      } catch (_) {}
    }
    return null;
  })();
  const _templateCore = (function () {
    if (typeof TemplateCore !== "undefined" && TemplateCore) return TemplateCore;
    if (typeof globalThis !== "undefined" && globalThis.TaxonomyZoteroTemplateCore) return globalThis.TaxonomyZoteroTemplateCore;
    if (typeof require === "function") {
      try {
        return require("./template-core.js");
      } catch (_) {}
    }
    return null;
  })();
  let _copiedAnnotationAnchor = null;
  let readerViewHandler = null;
  const colMenuListeners = [];
  const HEX_RE = /^#[0-9a-f]{6}$/i;
  const SVG_NS = "http://www.w3.org/2000/svg";

  const SLOT_DEFAULTS = {
    1: ["#FFD400", "Yellow", "Noteworthy, Emphasis, Important, Directives"],
    2: ["#F19837", "Orange", "Questions, Ethics, Conflict, Doubt, Ambiguity, Speculation"],
    3: ["#FF6666", "Red", "Reserved, Consequential Emphasis, Imperatives"],
    4: ["#5FB236", "Green", "Results, Findings, Assertions, Outcomes, Effects"],
    5: ["#2EA8E5", "Blue", "Framework, Theories, Concepts, Variables, Terms"],
    6: ["#9956BE", "Deep Violet", "Purpose, Methods, Procedures, Research Questions, Hypotheses"],
    7: ["#E56EEE", "Bright Magenta", "Knowledge Gaps, Further Research"],
    8: ["#7E8386", "Slate Gray", "Manavelins, Literature Abstracts, Archival Context"],
    9: ["#FFFFFF", "Pure White", "Crisp White Standout Emphasis"],
    soft: ["#B0B4BC", "Default Soft Gray", "Explicit Soft Gray"],
  };
  const NUMERIC_SLOTS = ["1", "2", "3", "4", "5", "6", "7", "8", "9"];
  const BG_SHORTCUT_SLOTS = ["1", "2", "3", "4", "5", "6", "7"];

  const CURATED_FONTS = [
    { label: "Zotero Default", value: "", google: null },
    { label: "Roboto Slab", value: '"Roboto Slab", Georgia, serif', google: "Roboto+Slab:wght@400;600;700" },
    { label: "Georgia", value: 'Georgia, "Liberation Serif", serif', google: null },
    { label: "Merriweather", value: '"Merriweather", Georgia, serif', google: "Merriweather:ital,wght@0,400;0,700;1,400" },
    { label: "Lora", value: '"Lora", Georgia, serif', google: "Lora:ital,wght@0,400;0,600;0,700;1,400" },
    { label: "Source Serif 4", value: '"Source Serif 4", Georgia, serif', google: "Source+Serif+4:ital,wght@0,400;0,600;0,700;1,400" },
    { label: "Inter", value: '"Inter", -apple-system, sans-serif', google: "Inter:wght@400;600;700" },
    { label: "IBM Plex Sans", value: '"IBM Plex Sans", sans-serif', google: "IBM+Plex+Sans:ital,wght@0,400;0,600;0,700;1,400" },
    { label: "Noto Serif", value: '"Noto Serif", Georgia, serif', google: "Noto+Serif:ital,wght@0,400;0,700;1,400" },
    { label: "Noto Sans", value: '"Noto Sans", sans-serif', google: null },
    { label: "Liberation Serif", value: '"Liberation Serif", Georgia, serif', google: null },
    { label: "Liberation Sans", value: '"Liberation Sans", Arial, sans-serif', google: null },
    { label: "JetBrains Mono", value: '"JetBrains Mono", "Liberation Mono", monospace', google: "JetBrains+Mono:wght@400;600;700" },
    { label: "Monospace", value: 'ui-monospace, "Liberation Mono", Consolas, monospace', google: null },
  ];

  // ── helpers ────────────────────────────────────────────────────────────────
  const getPref = (k) => Zotero.Prefs.get(PREF + k, true);
  const setPref = (k, v) => Zotero.Prefs.set(PREF + k, v, true);
  const log = (...a) => Zotero.debug(`[Taxonomy Note-Taker] ${a.join(" ")}`);
  const logError = (e) => {
    try {
      Zotero.logError(e);
    } catch (_) {
      /* ignore */
    }
  };
  const isDead = (o) => {
    try {
      return !o || Cu.isDeadWrapper(o);
    } catch (_) {
      return true;
    }
  };

  function validHex(v, fallback) {
    v = String(v || "").trim();
    if (/^[0-9a-f]{6}$/i.test(v)) v = "#" + v;
    return HEX_RE.test(v) ? v.toUpperCase() : fallback;
  }

  function hexToRgbTuple(hex) {
    const h = validHex(hex, "");
    if (!h) return null;
    const n = parseInt(h.slice(1), 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  }

  function normalizeColorToHex(val) {
    const s = String(val || "").trim().toLowerCase();
    if (!s) return "";
    const mHex = /^#([0-9a-f]{6})(?:[0-9a-f]{2})?$/i.exec(s);
    if (mHex) return ("#" + mHex[1]).toUpperCase();
    const mShort = /^#([0-9a-f])([0-9a-f])([0-9a-f])$/i.exec(s);
    if (mShort) return ("#" + mShort[1] + mShort[1] + mShort[2] + mShort[2] + mShort[3] + mShort[3]).toUpperCase();
    const mRgb = /^rgba?\(\s*(\d{1,3})\s*,\s*(\d{1,3})\s*,\s*(\d{1,3})/i.exec(s);
    if (mRgb) {
      const toH = (x) => Math.max(0, Math.min(255, parseInt(x, 10) || 0)).toString(16).padStart(2, "0");
      return ("#" + toH(mRgb[1]) + toH(mRgb[2]) + toH(mRgb[3])).toUpperCase();
    }
    return "";
  }

  function isSlotEnabled(slot) {
    return getPref(`color.${slot}.enabled`) !== false;
  }

  function visibleNumericSlots() {
    return NUMERIC_SLOTS.filter((s) => isSlotEnabled(s));
  }

  function getEnabledBarModes() {
    const out = [];
    if (getPref("bar.showModeText") !== false) out.push("text");
    if (getPref("bar.showModeHighlight") !== false) out.push("bg");
    if (getPref("bar.showModeUnderline") !== false) out.push("underline");
    return out;
  }

  function slotInfo(slot) {
    const d = SLOT_DEFAULTS[slot];
    return {
      slot,
      hex: validHex(getPref(`color.${slot}.hex`), d[0]),
      name: String(getPref(`color.${slot}.name`) || d[1]),
      label: String(getPref(`color.${slot}.label`) || d[2]),
      enabled: isSlotEnabled(slot),
    };
  }

  function bgColor(hex) {
    let a = String(getPref("background.alpha") ?? "80").trim();
    if (!/^[0-9a-f]{2}$/i.test(a)) a = "80";
    return (hex + a).toLowerCase();
  }

  function luminance(hex) {
    const n = parseInt(hex.slice(1), 16);
    const [r, g, b] = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((c) => {
      c /= 255;
      return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
    });
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  }

  function isNearWhiteHex(hex) {
    const rgb = hexToRgbTuple(validHex(hex, "#888888"));
    if (!rgb) return false;
    return (0.2126 * rgb[0] + 0.7152 * rgb[1] + 0.0722 * rgb[2]) / 255 > 0.88;
  }

  function formatSlotDotHTML(hex, { includeClass = true } = {}) {
    const norm = validHex(hex, "#888888");
    if (includeClass && isNearWhiteHex(norm)) {
      return `<span class="tnt-dot-glyph" style="color: ${norm};">●</span>`;
    }
    return `<span style="color: ${norm};">●</span>`;
  }

  function dotDataURI(hex, kind) {
    let body;
    if (kind === "bg") {
      body = `<circle cx="8" cy="8" r="5.5" fill="${hex}" fill-opacity="0.5" stroke="${hex}" stroke-width="1.5"/>`;
    } else if (kind === "underline") {
      body =
        `<text x="8" y="10.5" text-anchor="middle" font-family="sans-serif" font-size="10" font-weight="700" fill="#888">A</text>` +
        `<rect x="2" y="12.5" width="12" height="2.4" rx="1" fill="${hex}"/>`;
    } else {
      body = `<circle cx="8" cy="8" r="6" fill="${hex}" stroke="#000" stroke-opacity="0.35" stroke-width="1"/>`;
    }
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 16 16">${body}</svg>`;
    return "data:image/svg+xml," + encodeURIComponent(svg);
  }

  function obsidianIconDataURI() {
    const svg =
      `<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24">` +
      `<polygon points="15.5,2 6.5,6.8 4.2,16.2 10.6,22 18.8,19.2 20.2,10.2" fill="#6C31E3"/>` +
      `<polygon points="15.5,2 10.8,9.8 18.8,19.2 20.2,10.2" fill="#A882FF"/>` +
      `<polygon points="10.8,9.8 4.2,16.2 10.6,22 18.8,19.2" fill="#8B5CF6"/>` +
      `<polygon points="15.5,2 6.5,6.8 10.8,9.8" fill="#C4B5FD"/>` +
      `</svg>`;
    return "data:image/svg+xml," + encodeURIComponent(svg);
  }

  function createObsidianSVG(doc, size = 16) {
    const svg = doc.createElementNS(SVG_NS, "svg");
    svg.setAttribute("width", String(size));
    svg.setAttribute("height", String(size));
    svg.setAttribute("viewBox", "0 0 24 24");
    svg.setAttribute("aria-hidden", "true");
    svg.style.display = "block";
    svg.style.flexShrink = "0";
    const polys = [
      ["15.5,2 6.5,6.8 4.2,16.2 10.6,22 18.8,19.2 20.2,10.2", "#6C31E3"],
      ["15.5,2 10.8,9.8 18.8,19.2 20.2,10.2", "#A882FF"],
      ["10.8,9.8 4.2,16.2 10.6,22 18.8,19.2", "#8B5CF6"],
      ["15.5,2 6.5,6.8 10.8,9.8", "#C4B5FD"],
    ];
    for (const [points, fill] of polys) {
      const p = doc.createElementNS(SVG_NS, "polygon");
      p.setAttribute("points", points);
      p.setAttribute("fill", fill);
      svg.appendChild(p);
    }
    return svg;
  }

  function shortcutFor(kind, slot) {
    if (kind === "text") return slot === "soft" ? "Alt+Shift+8" : `Alt+${slot}`;
    if (kind === "bg" && BG_SHORTCUT_SLOTS.includes(slot) && getPref("shortcuts.background")) {
      return `Alt+Shift+${slot}`;
    }
    return "";
  }

  function sanitizeFontFamily(val) {
    return String(val || "")
      .replace(/[;{}<>]/g, "")
      .trim()
      .slice(0, 160);
  }

  function primaryFontName(fontSpec) {
    const first = String(fontSpec || "").split(",")[0] || "";
    return first.replace(/^["'\s]+|["'\s]+$/g, "");
  }

  // ── state ──────────────────────────────────────────────────────────────────
  const attached = new Map(); // instanceID -> { editor, refresh, cleanup }
  const popupOwner = new WeakMap(); // XUL menupopup -> latest EditorInstance
  const popupListeners = []; // [popup, handler]
  const prefObservers = [];
  const pronAudioCache = new Map(); // key -> blobUrl
  let activePronAudio = null;
  let systemFontsCache = null;
  let systemFontsLower = null;
  let _editorRegisterSubscriber = null;
  const _openDialogs = new Set();
  let alive = false;
  let lastAppliedAction = null;
  let stickyPainterAction = null;
  let sparkleTapTimes = [];
  let readerHandler = null;
  let readerToolbarHandler = null;
  let prefPaneID = null;
  const itemMenuListeners = [];
  const ITEM_MENU_CLASS = `${NS}-itemmenu`;

  // ── system fonts & per-note font map ───────────────────────────────────────
  function getSystemFonts() {
    if (systemFontsCache) return systemFontsCache;
    try {
      const fe = Cc["@mozilla.org/gfx/fontenumerator;1"].getService(Ci.nsIFontEnumerator);
      const list = fe.EnumerateAllFonts() || [];
      const uniq = [...new Set(list.map((s) => String(s || "").trim()).filter(Boolean))].sort((a, b) =>
        a.localeCompare(b)
      );
      systemFontsCache = uniq;
      systemFontsLower = new Set(uniq.map((s) => s.toLowerCase()));
    } catch (e) {
      log("font enumeration unavailable:", e);
      systemFontsCache = [];
      systemFontsLower = new Set();
    }
    return systemFontsCache;
  }

  function isFontInstalledLocally(familyName) {
    if (!familyName) return true;
    getSystemFonts();
    return !!(systemFontsLower && systemFontsLower.has(familyName.toLowerCase()));
  }

  function getPerNoteFontMap() {
    try {
      const raw = String(getPref("font.perNote") || "{}");
      const obj = JSON.parse(raw);
      return obj && typeof obj === "object" && !Array.isArray(obj) ? obj : {};
    } catch (_) {
      return {};
    }
  }

  function savePerNoteFontMap(map) {
    try {
      setPref("font.perNote", JSON.stringify(map || {}));
    } catch (e) {
      logError(e);
    }
  }

  function getPerNoteFont(itemKey) {
    if (!itemKey) return "";
    const map = getPerNoteFontMap();
    return sanitizeFontFamily(map[itemKey] || "");
  }

  function setPerNoteFont(itemKey, fontVal) {
    if (!itemKey) return;
    const map = getPerNoteFontMap();
    const clean = sanitizeFontFamily(fontVal);
    if (clean) map[itemKey] = clean;
    else delete map[itemKey];
    savePerNoteFontMap(map);
  }

  function clearAllPerNoteFonts() {
    savePerNoteFontMap({});
  }

  function effectiveFontForEditor(editor) {
    const key = editor?._item?.key || "";
    const perNote = getPerNoteFont(key);
    if (perNote) return { family: perNote, isPerNote: true };
    const globalFont = sanitizeFontFamily(getPref("font.family") || "");
    return { family: globalFont, isPerNote: false };
  }

  function ensureGoogleFont(doc, fontSpec) {
    if (isDead(doc) || !doc.head) return;
    const existing = doc.getElementById(GFONT_ID);
    if (!getPref("font.googleFontsFallback") || !fontSpec) {
      if (existing) existing.remove();
      return;
    }
    const primary = primaryFontName(fontSpec);
    if (!primary || isFontInstalledLocally(primary)) {
      if (existing) existing.remove();
      return;
    }
    const curated = CURATED_FONTS.find((f) => f.google && f.label.toLowerCase() === primary.toLowerCase());
    let query = curated ? curated.google : null;
    if (!query && /^[A-Za-z0-9 ]{2,40}$/.test(primary)) {
      const generic = new Set(["serif", "sans-serif", "monospace", "cursive", "fantasy", "system-ui", "ui-monospace"]);
      if (!generic.has(primary.toLowerCase())) {
        query = `${primary.replace(/\s+/g, "+")}:ital,wght@0,400;0,600;0,700;1,400`;
      }
    }
    if (!query) {
      if (existing) existing.remove();
      return;
    }
    const href = `https://fonts.googleapis.com/css2?family=${query}&display=swap`;
    if (existing && existing.getAttribute("href") === href) return;
    const link = existing || doc.createElement("link");
    link.id = GFONT_ID;
    link.rel = "stylesheet";
    link.href = href;
    if (!existing) doc.head.appendChild(link);
  }

  // ── ProseMirror access ─────────────────────────────────────────────────────
  function getCore(editor) {
    try {
      const w = editor._iframeWindow;
      if (isDead(w)) return null;
      const inst = w.wrappedJSObject._currentEditorInstance;
      return (inst && inst._editorCore) || null;
    } catch (_) {
      return null;
    }
  }

  function canEdit(editor) {
    return !!editor && !editor._readOnly && !!getCore(editor);
  }

  // ── Passive Bridge to Taxonomy Triage v1.8.0+ ("Zing!" AI Semantic Highlighting) ──
  function getTriageBridge() {
    try {
      const api = Zotero.TaxonomyTriage?.api;
      if (api && typeof api.autoHighlightNoteText === "function") return api;
    } catch (_) {}
    return null;
  }

  function buildActiveTaxonomyForAI() {
    return {
      slots: visibleNumericSlots().map((num) => {
        const info = slotInfo(num);
        return { num: String(num), hex: info.hex, name: info.name, label: info.label, enabled: true };
      }),
    };
  }

  function parseCssRgba(raw) {
    const s = String(raw || "").trim().toLowerCase();
    if (!s || s === "transparent" || s === "inherit" || s === "initial" || s === "none") return null;
    let m = /^#([0-9a-f]{6})([0-9a-f]{2})?$/i.exec(s);
    if (m) {
      const n = parseInt(m[1], 16);
      const a = m[2] ? parseInt(m[2], 16) / 255 : 1;
      return { r: (n >> 16) & 255, g: (n >> 8) & 255, b: n & 255, a };
    }
    m = /^rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)(?:\s*,\s*([0-9.]+))?\s*\)$/.exec(s);
    if (m) {
      return { r: Number(m[1]), g: Number(m[2]), b: Number(m[3]), a: m[4] != null ? Number(m[4]) : 1 };
    }
    return null;
  }

  /**
   * Distinguishes real semantic manual highlights/colors from pasted dark-theme/web neutral
   * prose colors (e.g. NotebookLM's color: rgb(126,131,134) + background: rgb(29,31,33)).
   */
  function isSemanticManualColor(kind, raw) {
    if (!raw) return false;
    if (kind === "underline") return true;
    const c = parseCssRgba(raw);
    if (!c || c.a < 0.05) return false;
    const chroma = Math.max(c.r, c.g, c.b) - Math.min(c.r, c.g, c.b);
    if (kind === "bg") return c.a < 0.92 || chroma >= 28;
    return chroma >= 28;
  }

  function isProtectedProseMirrorMark(mark, { permitLayering = false } = {}) {
    const name = String(mark?.type?.name || "");
    if (name === "code" || name === "link") return true;
    if (permitLayering) return false;
    if (name === "underline") return true;
    const col = String(mark?.attrs?.color || "");
    if (name === "backgroundColor") return isSemanticManualColor("bg", col);
    if (name === "textColor") return isSemanticManualColor("text", col);
    return false;
  }

  function hasSemanticManualMarkInSelection(state, selFrom, selTo) {
    let found = false;
    const docNode = state?.doc;
    if (!docNode || selTo <= selFrom) return false;
    function walk(node, pos) {
      if (!node || found) return;
      const sz = Number(node.nodeSize || 0);
      if (pos + sz <= selFrom || pos >= selTo) return;
      if (node.isText) {
        const marks = node.marks || [];
        for (let m = 0; m < marks.length; m++) {
          const nm = String(marks[m]?.type?.name || "");
          const col = String(marks[m]?.attrs?.color || "");
          if (
            nm === "underline" ||
            (nm === "backgroundColor" && isSemanticManualColor("bg", col)) ||
            (nm === "textColor" && isSemanticManualColor("text", col))
          ) {
            found = true;
            return;
          }
        }
        return;
      }
      let cp = pos + 1;
      for (let i = 0; i < Number(node.childCount || 0); i++) {
        const ch = node.child(i);
        walk(ch, cp);
        cp += Number(ch?.nodeSize || 0);
      }
    }
    let off = 0;
    for (let i = 0; i < Number(docNode.childCount || 0); i++) {
      const ch = docNode.child(i);
      walk(ch, off);
      off += Number(ch?.nodeSize || 0);
    }
    return found;
  }

  /**
   * Iteratively collects plain text + exact ProseMirror position mapping for [selFrom, selTo],
   * skipping code blocks, math, citations, links, and genuine manual highlights/colors while
   * allowing pasted neutral dark-theme/web prose (e.g. NotebookLM) to be AI-coded cleanly.
   * When permitLayering=true, records existing manual mark flags per segment so AI layers orthogonally!
   */
  function collectProseMirrorSelectionText(state, selFrom, selTo, { permitLayering = false } = {}) {
    const SKIP_NODES = new Set(["codeBlock", "math", "math_inline", "math_display", "citation", "image"]);
    const BLOCK_NODES = new Set(["paragraph", "heading", "blockquote", "listItem", "tableCell", "tableHeader"]);
    const segments = [];
    let plain = "";
    let lastBlockPos = -1;

    function walk(node, pos, currentBlockPos) {
      if (!node) return;
      const nodeSize = Number(node.nodeSize || 0);
      if (pos + nodeSize <= selFrom || pos >= selTo) return;
      const typeName = String(node.type?.name || "");
      if (SKIP_NODES.has(typeName)) return;

      if (node.isText) {
        const marks = node.marks || [];
        let hasManualBg = false;
        let hasManualText = false;
        let hasManualUl = false;
        for (let m = 0; m < marks.length; m++) {
          if (isProtectedProseMirrorMark(marks[m], { permitLayering })) return;
          if (permitLayering) {
            const nm = String(marks[m]?.type?.name || "");
            const col = String(marks[m]?.attrs?.color || "");
            if (nm === "backgroundColor" && isSemanticManualColor("bg", col)) hasManualBg = true;
            else if (nm === "textColor" && isSemanticManualColor("text", col)) hasManualText = true;
            else if (nm === "underline") hasManualUl = true;
          }
        }
        const t = String(node.text || "");
        const clipStart = Math.max(0, selFrom - pos);
        const clipEnd = Math.min(t.length, selTo - pos);
        if (clipEnd <= clipStart) return;
        if (lastBlockPos >= 0 && currentBlockPos !== lastBlockPos && plain.length > 0 && !plain.endsWith("\n")) {
          plain += "\n\n";
        }
        const slice = t.slice(clipStart, clipEnd);
        const start = plain.length;
        plain += slice;
        segments.push({
          pmFrom: pos + clipStart,
          pmTo: pos + clipEnd,
          start,
          end: plain.length,
          hasManualBg,
          hasManualText,
          hasManualUl,
        });
        lastBlockPos = currentBlockPos;
        return;
      }

      const nextBlock = BLOCK_NODES.has(typeName) ? pos : currentBlockPos;
      let childPos = pos + 1;
      const count = Number(node.childCount || 0);
      for (let i = 0; i < count; i++) {
        const ch = node.child(i);
        walk(ch, childPos, nextBlock);
        childPos += Number(ch?.nodeSize || 0);
      }
    }

    const docNode = state?.doc;
    if (!docNode) return { plain: "", segments: [] };
    let offset = 0;
    const rootCount = Number(docNode.childCount || 0);
    for (let i = 0; i < rootCount; i++) {
      const ch = docNode.child(i);
      walk(ch, offset, -1);
      offset += Number(ch?.nodeSize || 0);
    }
    return { plain, segments };
  }

  /**
   * Applies verbatim AI matches to the active ProseMirror note editor in ONE atomic transaction
   * (native Ctrl+Z undo + exact range tracking for 1-click Result Toast Undo).
   */
  function applyProseMirrorZingMatches(
    editor,
    plain,
    segments,
    matches,
    { style = "layered", layeredMode = "same-color", permitLayering = false } = {}
  ) {
    if (!canEdit(editor) || !Array.isArray(matches) || !matches.length) {
      return { appliedCount: 0, appliedRanges: [] };
    }
    const core = getCore(editor);
    const win = editor._iframeWindow;
    const view = core?.view;
    const state = view?.state;
    if (!view || !state || isDead(win)) return { appliedCount: 0, appliedRanges: [] };

    const marks = state.schema?.marks || {};
    let tr = state.tr;
    const appliedRanges = [];
    let appliedCount = 0;

    const addRangeMark = (charStart, charEnd, markName, rawHex, meta = null) => {
      if (charEnd <= charStart) return false;
      let touched = false;
      for (const seg of segments) {
        if (seg.end <= charStart || seg.start >= charEnd) continue;
        const pmFrom = seg.pmFrom + Math.max(0, charStart - seg.start);
        const pmTo = seg.pmFrom + Math.min(seg.end - seg.start, charEnd - seg.start);
        if (pmTo <= pmFrom) continue;

        let effMark = markName;
        if (permitLayering) {
          if (markName === "backgroundColor" && seg.hasManualBg) {
            effMark = seg.hasManualUl ? (seg.hasManualText ? null : "textColor") : "underline";
          } else if (markName === "textColor" && seg.hasManualText) {
            effMark = seg.hasManualUl ? (seg.hasManualBg ? null : "backgroundColor") : "underline";
          } else if (markName === "underline" && seg.hasManualUl) {
            effMark = seg.hasManualBg ? (seg.hasManualText ? null : "textColor") : "backgroundColor";
          }
          if (!effMark) continue;
        }
        const mType = marks[effMark];
        if (!mType) continue;
        const colorVal = effMark === "backgroundColor" ? bgColor(rawHex) : rawHex;
        // Only clear non-manual pasted dark-theme background/text marks — never remove an existing manual mark!
        if (!permitLayering) tr = tr.removeMark(pmFrom, pmTo, mType);
        tr = tr.addMark(pmFrom, pmTo, mType.create(Cu.cloneInto({ color: colorVal }, win)));
        appliedRanges.push({
          pmFrom,
          pmTo,
          markName: effMark,
          text: String(plain || "").slice(charStart, charEnd),
          slot: meta?.slot || null,
          hex: rawHex,
        });
        touched = true;
      }
      return touched;
    };

    for (const sp of matches) {
      const sKey = String(sp.slot || "1");
      const info = slotInfo(sKey);
      const outerMark = style === "text" ? "textColor" : style === "underline" ? "underline" : "backgroundColor";
      if (addRangeMark(sp.start, sp.end, outerMark, info.hex, { slot: sKey })) {
        appliedCount++;
        if (style === "layered") {
          const nested = Array.isArray(sp.nestedAnchors) ? sp.nestedAnchors : [];
          if (nested.length) {
            for (const n of nested) {
              const nInfo = slotInfo(String(n.slot || sKey));
              const nSec = layeredMode === "cross-code" && n.secondarySlot ? slotInfo(String(n.secondarySlot)) : null;
              const uHex = layeredMode === "cross-code" ? (nSec || nInfo).hex : info.hex;
              addRangeMark(n.start, n.end, "underline", uHex, { slot: String(n.slot || sKey) });
            }
          } else if (sp.emphasis === "anchor") {
            const sec = layeredMode === "cross-code" && sp.secondarySlot ? slotInfo(String(sp.secondarySlot)) : null;
            addRangeMark(sp.start, sp.end, "underline", sec ? sec.hex : info.hex, { slot: String(sec ? sp.secondarySlot : sKey) });
          }
        }
      }
    }

    if (appliedRanges.length) {
      view.dispatch(tr);
      view.focus();
      if (!Array.isArray(editor._tntAiRanges)) editor._tntAiRanges = [];
      editor._tntAiRanges.push(...appliedRanges);
      if (editor._tntAiRanges.length > 200) {
        editor._tntAiRanges = editor._tntAiRanges.slice(-200);
      }
    }
    return { appliedCount, appliedRanges };
  }

  function undoProseMirrorZingRanges(editor, appliedRanges) {
    if (!canEdit(editor) || !Array.isArray(appliedRanges) || !appliedRanges.length) return false;
    try {
      const core = getCore(editor);
      const view = core?.view;
      const state = view?.state;
      if (!view || !state) return false;
      const marks = state.schema?.marks || {};
      const docSize = Number(state.doc?.content?.size || 0);
      let tr = state.tr;
      for (const r of appliedRanges) {
        const mType = marks[r.markName];
        if (!mType) continue;
        const from = Math.max(0, Math.min(docSize, r.pmFrom));
        const to = Math.max(from, Math.min(docSize, r.pmTo));
        if (to > from) tr = tr.removeMark(from, to, mType);
      }
      view.dispatch(tr);
      view.focus();
      return true;
    } catch (e) {
      logError(e);
      return false;
    }
  }

  async function runAiZingOnEditor(editor, opts = {}) {
    const bridge = getTriageBridge();
    if (!bridge) throw new Error("Taxonomy Triage (>= 1.8.0) is required for AI Zing.");
    if (!canEdit(editor)) throw new Error("Note editor is not editable.");
    const core = getCore(editor);
    const state = core?.view?.state;
    if (!state) throw new Error("Editor state unavailable.");
    const selFrom = opts.selFrom != null ? opts.selFrom : state.selection.from;
    const selTo = opts.selTo != null ? opts.selTo : state.selection.to;
    if (selTo <= selFrom) return { appliedCount: 0, appliedRanges: [], elapsedMs: 0 };

    const permitLayering =
      opts.permitLayering != null ? Boolean(opts.permitLayering) : Boolean(getPref("ai.permitLayering"));
    const { plain, segments } = collectProseMirrorSelectionText(state, selFrom, selTo, { permitLayering });
    if (plain.trim().length < 10) return { appliedCount: 0, appliedRanges: [], elapsedMs: 0 };

    const style = opts.style || String(getPref("ai.style") || "layered");
    const layeredMode = opts.layeredMode || String(getPref("ai.layeredMode") || "same-color");
    const density = opts.density || String(getPref("ai.density") || "balanced");

    const res = await bridge.autoHighlightNoteText({
      text: plain,
      taxonomy: buildActiveTaxonomyForAI(),
      style,
      layeredMode,
      density,
      includeTooltips: false,
      permitLayeringOnManual: permitLayering,
      isWholeNote: false,
      isCancelled: opts.isCancelled,
      llmOverride: opts.llmOverride,
    });
    if (opts.isCancelled?.()) return { cancelled: true, appliedCount: 0, appliedRanges: [] };
    const applied = applyProseMirrorZingMatches(editor, plain, segments, res.matches || [], {
      style,
      layeredMode,
      permitLayering,
    });
    return {
      appliedCount: applied.appliedCount,
      appliedRanges: applied.appliedRanges,
      elapsedMs: res.elapsedMs || 0,
      selFrom,
      selTo,
      style,
      layeredMode,
      density,
    };
  }

  /**
   * Apply (or remove, when color is null) a textColor / backgroundColor / underline mark to the
   * current selection using the editor's native plugin; fall back to a raw ProseMirror
   * transaction if the plugin API is unavailable in this Zotero build.
   */
  function applyMark(editor, kind, color) {
    if (!canEdit(editor)) return false;
    const core = getCore(editor);
    const pluginRaw =
      kind === "text"
        ? core.pluginState?.textColor
        : kind === "bg"
        ? core.pluginState?.highlightColor
        : core.pluginState?.underlineColor;
    const plugin =
      pluginRaw && typeof pluginRaw.setColor === "function"
        ? pluginRaw
        : pluginRaw?.state && typeof pluginRaw.state.setColor === "function"
        ? pluginRaw.state
        : null;
    try {
      if (plugin && typeof plugin.setColor === "function" && typeof plugin.removeColor === "function") {
        if (color) plugin.setColor(color);
        else plugin.removeColor();
        return true;
      }
    } catch (e) {
      logError(e);
    }
    // Fallback: direct ProseMirror transaction
    try {
      const win = editor._iframeWindow;
      const view = core.view;
      const state = view.state;
      const markName = kind === "text" ? "textColor" : kind === "bg" ? "backgroundColor" : "underline";
      const type = state.schema.marks[markName];
      if (!type) return false;
      let tr = state.tr;
      const { from, to, empty } = state.selection;
      const mk = () => type.create(Cu.cloneInto({ color: color || "" }, win));
      if (empty) {
        tr = color ? tr.addStoredMark(mk()) : tr.removeStoredMark(type);
      } else {
        tr = tr.removeMark(from, to, type);
        if (color) tr = tr.addMark(from, to, mk());
      }
      view.dispatch(tr);
      view.focus();
      return true;
    } catch (e) {
      logError(e);
      return false;
    }
  }

  function runAction(editor, action) {
    if (!action) return;
    const doc = editor?._iframeWindow?.document;
    if (action.cycleMode) {
      const enabledPrefOrder = getEnabledBarModes().map((m) => (m === "bg" ? "background" : m));
      const order = enabledPrefOrder.length ? enabledPrefOrder : ["text", "background", "underline"];
      const cur = order.indexOf(getPref("bar.mode"));
      const next = order[(cur + 1) % order.length];
      setPref("bar.mode", next);
      refreshAll();
      if (doc && !isDead(doc)) {
        const lbl = next === "background" ? "🖍 Highlight" : next === "underline" ? "U Colored Underline" : "A Text Color";
        showInlineNotice(doc, `Palette mode: ${lbl}`, 1400);
      }
      return;
    }
    if (action.unlockAtelier) {
      unlockAtelierThemes({ editor });
      return;
    }
    if (action.togglePainter) {
      if (stickyPainterAction) {
        stickyPainterAction = null;
        updateAllPainterBadges();
        if (doc && !isDead(doc)) showInlineNotice(doc, "Format Painter stopped.", 1400);
        return;
      }
      if (!lastAppliedAction) {
        if (doc && !isDead(doc)) showInlineNotice(doc, "Apply a taxonomy color first, then press Alt+Shift+R to lock Format Painter.", 2200);
        return;
      }
      stickyPainterAction = Object.assign({}, lastAppliedAction);
      updateAllPainterBadges();
      return;
    }
    if (action.repeat) {
      if (!lastAppliedAction) {
        if (doc && !isDead(doc)) showInlineNotice(doc, "Apply a taxonomy color first, then press Alt+R to repeat.", 2000);
        return;
      }
      action = lastAppliedAction;
    }
    if (action.clear === "all") {
      applyMark(editor, "text", null);
      applyMark(editor, "bg", null);
      applyMark(editor, "underline", null);
    } else if (action.clear === "bg") {
      applyMark(editor, "bg", null);
    } else if (action.clear === "text") {
      applyMark(editor, "text", null);
    } else if (action.clear === "underline") {
      applyMark(editor, "underline", null);
    } else {
      const { hex } = slotInfo(action.slot);
      const val = action.kind === "bg" ? bgColor(hex) : hex;
      if (applyMark(editor, action.kind, val)) {
        lastAppliedAction = { kind: action.kind, slot: action.slot };
      }
    }
  }

  // ── Task list helper (compatible with Better Notes "[ ] " bullet convention) ──
  function getTaskItemInfo(state) {
    try {
      const { $from } = state.selection;
      for (let d = $from.depth; d >= 1; d--) {
        if ($from.node(d).type.name === "listItem") {
          const liNode = $from.node(d);
          const para = liNode.firstChild;
          if (!para || !para.isTextblock) return null;
          const paraContentStart = $from.start(d) + 1;
          const text = para.textContent || "";
          const m = /^(\[[ xX]\]\s+|[☐☑]\s+)/.exec(text);
          return { liDepth: d, paraContentStart, markerMatch: m };
        }
      }
    } catch (_) {
      /* ignore */
    }
    return null;
  }

  function toggleTaskList(editor) {
    if (!canEdit(editor)) return;
    const core = getCore(editor);
    const view = core?.view;
    if (!view) return;
    try {
      view.focus();
      const info = getTaskItemInfo(view.state);
      if (info && info.markerMatch) {
        const len = info.markerMatch[0].length;
        view.dispatch(view.state.tr.delete(info.paraContentStart, info.paraContentStart + len));
        return;
      }
      if (!info) {
        core.pluginState?.menu?.bulletList?.run?.();
      }
      const after = getTaskItemInfo(view.state);
      if (after && !after.markerMatch) {
        view.dispatch(view.state.tr.insertText("[ ] ", after.paraContentStart));
      }
    } catch (e) {
      logError(e);
    }
  }

  // ── 5-tier Studio Audio Pronunciation Engine (mirrors Obsidian companion) ──
  function cleanPronounceWord(raw) {
    return String(raw || "")
      .replace(/<[^>]+>/g, "")
      .replace(/\([^)]*\)/g, "")
      .replace(/[^\p{L}\p{N}\s'-]/gu, " ")
      .replace(/\s+/g, " ")
      .trim()
      .slice(0, 120);
  }

  async function fetchAudioBlobUrl(hostWin, url) {
    try {
      const xhr = await Zotero.HTTP.request("GET", url, {
        responseType: "arraybuffer",
        timeout: 7000,
        headers: { "User-Agent": "Mozilla/5.0" },
        successCodes: [200],
      });
      const buf = xhr && xhr.response;
      if (buf && buf.byteLength > 400) {
        const blob = new hostWin.Blob([buf], { type: "audio/mpeg" });
        return hostWin.URL.createObjectURL(blob);
      }
    } catch (_) {
      /* try next tier */
    }
    return null;
  }

  async function pronounceText(rawText, triggerEl, editorWin) {
    const clean = cleanPronounceWord(rawText);
    if (!clean) return false;
    const accent = getPref("pronunciation.accent") === "gb" ? "gb" : "us";
    const key = `${accent}:${clean.toLowerCase()}`;
    const hostWin = Zotero.getMainWindow() || editorWin;
    if (isDead(hostWin)) return false;

    if (activePronAudio) {
      try {
        activePronAudio.pause();
        activePronAudio.currentTime = 0;
      } catch (_) {
        /* ignore */
      }
      activePronAudio = null;
    }

    const markBusy = (on) => {
      try {
        if (triggerEl && !isDead(triggerEl) && triggerEl.classList) {
          triggerEl.classList.toggle(`${NS}-speaking`, on);
        }
      } catch (_) {
        /* ignore */
      }
    };
    markBusy(true);

    const playBlob = (blobUrl) =>
      new Promise((resolve, reject) => {
        try {
          const audio = new hostWin.Audio(blobUrl);
          activePronAudio = audio;
          audio.onended = () => {
            if (activePronAudio === audio) activePronAudio = null;
            markBusy(false);
            resolve(true);
          };
          audio.onerror = (e) => {
            if (activePronAudio === audio) activePronAudio = null;
            markBusy(false);
            reject(e);
          };
          const p = audio.play();
          if (p && typeof p.catch === "function") {
            p.catch((e) => {
              if (activePronAudio === audio) activePronAudio = null;
              markBusy(false);
              reject(e);
            });
          }
        } catch (e) {
          markBusy(false);
          reject(e);
        }
      });

    try {
      if (pronAudioCache.has(key)) {
        await playBlob(pronAudioCache.get(key));
        return true;
      }

      let blobUrl = null;
      const lower = clean.toLowerCase();
      const singleWord = /^[a-z]+(?:-[a-z]+)?$/.test(lower);
      if (singleWord) {
        // Tier 1 & 2: Google Dictionary & Oxford Studio MP3
        for (const u of [
          `https://ssl.gstatic.com/dictionary/static/sounds/20200429/${encodeURIComponent(lower)}--_${accent}_1.mp3`,
          `https://ssl.gstatic.com/dictionary/static/sounds/oxford/${encodeURIComponent(lower)}--_${accent}_1.mp3`,
          accent !== "us"
            ? `https://ssl.gstatic.com/dictionary/static/sounds/20200429/${encodeURIComponent(lower)}--_us_1.mp3`
            : null,
        ].filter(Boolean)) {
          blobUrl = await fetchAudioBlobUrl(hostWin, u);
          if (blobUrl) break;
        }

        // Tier 3: Free Dictionary API
        if (!blobUrl) {
          try {
            const jxhr = await Zotero.HTTP.request(
              "GET",
              `https://api.dictionaryapi.dev/api/v2/entries/en/${encodeURIComponent(lower)}`,
              { timeout: 6000, successCodes: [200] }
            );
            const entries = JSON.parse(jxhr.responseText || "[]");
            if (Array.isArray(entries)) {
              const prefRe = accent === "gb" ? /(?:uk|gb)\.mp3/i : /us\.mp3/i;
              let audioUrl = "";
              for (const entry of entries) {
                for (const ph of entry.phonetics || []) {
                  if (ph.audio && prefRe.test(ph.audio)) {
                    audioUrl = ph.audio;
                    break;
                  }
                  if (ph.audio && !audioUrl) audioUrl = ph.audio;
                }
                if (audioUrl && prefRe.test(audioUrl)) break;
              }
              if (audioUrl) blobUrl = await fetchAudioBlobUrl(hostWin, audioUrl);
            }
          } catch (_) {
            /* try next tier */
          }
        }
      }

      // Tier 4: Google Neural TTS MP3 (covers rare words & multi-word phrases)
      if (!blobUrl) {
        const tl = accent === "gb" ? "en-GB" : "en";
        blobUrl = await fetchAudioBlobUrl(
          hostWin,
          `https://translate.google.com/translate_tts?ie=UTF-8&client=tw-ob&tl=${tl}&q=${encodeURIComponent(clean)}`
        );
      }

      if (blobUrl) {
        pronAudioCache.set(key, blobUrl);
        await playBlob(blobUrl);
        return true;
      }

      // Tier 5: Offline speechSynthesis fallback
      const synthWin = hostWin.speechSynthesis ? hostWin : editorWin;
      if (synthWin && !isDead(synthWin) && synthWin.speechSynthesis && synthWin.SpeechSynthesisUtterance) {
        synthWin.speechSynthesis.cancel();
        const utt = new synthWin.SpeechSynthesisUtterance(clean);
        utt.lang = accent === "gb" ? "en-GB" : "en-US";
        utt.onend = () => markBusy(false);
        utt.onerror = () => markBusy(false);
        synthWin.speechSynthesis.speak(utt);
        return true;
      }

      markBusy(false);
      return false;
    } catch (e) {
      markBusy(false);
      log("pronunciation failed:", e);
      return false;
    }
  }

  // ── CSS injected into the note-editor iframe ───────────────────────────────
  function buildCSS(editor) {
    let prose = "";
    if (getPref("prose.enabled")) {
      const c = validHex(getPref("prose.color"), "#B0B4BC");
      const b = String(getPref("prose.boldColor") || "").trim();
      const bold = validHex(b, "");
      const rules =
        // Zotero styles p / h1-h6 with color: var(--fill-primary), so re-scope that variable too
        `.primary-editor { --fill-primary: ${c}; color: ${c}; }\n` +
        `.primary-editor p, .primary-editor li, .primary-editor h1, .primary-editor h2, .primary-editor h3,` +
        ` .primary-editor h4, .primary-editor h5, .primary-editor h6 { color: ${c}; }\n` +
        (bold
          ? `.primary-editor strong, .primary-editor b { color: ${bold}; }\n` +
            // bold text inside an explicit taxonomy color keeps that color
            `.primary-editor span[style^="color"] strong, .primary-editor span[style^="color"] b { color: inherit; }\n`
          : "");
      prose = getPref("prose.scope") === "always" ? rules : `@media (prefers-color-scheme: dark) {\n${rules}}\n`;
    }

    const effFont = effectiveFontForEditor(editor);
    const fontSize = Math.max(0, parseInt(getPref("font.size"), 10) || 0);
    let typography = "";
    if (effFont.family) {
      typography +=
        `:root { --font-family: ${effFont.family}; }\n` +
        `html body .primary-editor, .primary-editor { font-family: ${effFont.family}; }\n`;
    }
    if (fontSize >= 9 && fontSize <= 36) {
      typography += `:root { --font-size: ${fontSize}px; }\n.primary-editor { font-size: ${fontSize}px; }\n`;
    }

    const uThick = String(getPref("underline.thickness") || "2px").replace(/[^0-9.a-z%]/gi, "") || "2px";
    const underlineCSS =
      `.primary-editor u[style*="text-decoration-color"] {\n` +
      `  text-decoration-thickness: ${uThick};\n` +
      `  text-underline-offset: 2px;\n` +
      `}\n`;

    // Visual-Book-style colored summary box styling for category blockquotes
    let boxCSS =
      `.primary-editor blockquote {\n` +
      `  border-radius: 6px; padding: 8px 12px; margin: 10px 0;\n` +
      `  background: rgba(128, 128, 128, 0.06);\n` +
      `}\n` +
      `.primary-editor blockquote h2 { margin: 0 0 6px 0; padding: 2px 4px; border-radius: 4px; }\n` +
      `.primary-editor blockquote ul { margin: 4px 0 0 0; }\n`;
    for (const s of [...NUMERIC_SLOTS, "soft"]) {
      const info = slotInfo(s);
      const rgb = hexToRgbTuple(info.hex);
      if (!rgb) continue;
      const [r, g, b] = rgb;
      const rgbStr = `rgb(${r}, ${g}, ${b})`;
      const hexLower = info.hex.toLowerCase();
      boxCSS +=
        `.primary-editor blockquote[data-tnt-slot="${s}"],\n` +
        `.primary-editor blockquote:has(h2 span[style*="${hexLower}" i]),\n` +
        `.primary-editor blockquote:has(h2 span[style*="${rgbStr}" i]) {\n` +
        `  border-left: 4px solid ${info.hex};\n` +
        `  background: rgba(${r}, ${g}, ${b}, 0.08);\n` +
        `}\n`;
    }

    const uiCSS = `
/* Compact toolbar protection — keeps native buttons from wrapping on narrow panes */
html body .toolbar, .toolbar { flex-wrap: nowrap; }
.toolbar .start, .toolbar .end { flex-wrap: nowrap; align-items: center; }
@media (max-width: 440px) {
  .toolbar { gap: 1px; padding-inline: 2px; }
  .toolbar .toolbar-button { min-width: 24px; padding: 0 2px; }
}
#${BTN_ID}, #${FONT_BTN_ID} {
  display: inline-flex; align-items: center; justify-content: center;
  min-width: 26px; width: 26px; height: 26px; padding: 0; margin: 0 1px;
  gap: 4px; font-size: 12px; white-space: nowrap; color: var(--fill-primary);
  border-radius: 5px;
}
#${BTN_ID}.${NS}-with-label { width: auto; padding: 0 6px; }
#${FONT_BTN_ID} {
  font: 700 13px/1 Georgia, "Times New Roman", serif;
  position: relative;
}
#${FONT_BTN_ID}.${NS}-has-override::after {
  content: ""; position: absolute; left: 6px; right: 6px; bottom: 3px; height: 2px;
  border-radius: 1px; background: #2EA8E5;
}

/* Floating quick-swatch bar */
#${BAR_ID} {
  position: fixed; z-index: 2147483000; display: none; align-items: center; gap: 3px;
  padding: 4px 8px; border-radius: 8px; user-select: none; -moz-user-select: none;
  max-width: calc(100vw - 8px); box-sizing: border-box; overflow-x: auto; scrollbar-width: none;
  background: linear-gradient(180deg, rgba(255, 255, 255, 0.98) 0%, rgba(248, 250, 252, 0.98) 100%);
  border: 1px solid rgba(217, 119, 6, 0.34);
  border-left: 2.5px solid #d97706;
  box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.95), 0 6px 18px rgba(15, 23, 42, 0.16);
  font: 11px/1 system-ui, sans-serif;
}
#${BAR_ID}.${NS}-visible { display: inline-flex; }
#${AA_ORB_ID} {
  position: fixed; z-index: 2147483000; display: none; align-items: center; justify-content: center;
  width: 30px; height: 30px; min-width: 30px; min-height: 30px; padding: 0; margin: 0;
  border-radius: 50%; cursor: pointer; user-select: none; -moz-user-select: none;
  background: rgba(250, 250, 252, 0.97); border: 1px solid rgba(109, 40, 217, 0.45);
  box-shadow: 0 4px 16px rgba(0, 0, 0, 0.18), 0 0 10px rgba(124, 58, 237, 0.16);
  transition: transform 0.12s ease, border-color 0.12s ease, box-shadow 0.12s ease;
}
#${AA_ORB_ID}.${NS}-visible { display: inline-flex; }
#${AA_ORB_ID}:hover {
  transform: scale(1.08); border-color: #7c3aed;
  box-shadow: 0 6px 20px rgba(124, 58, 237, 0.3);
}
#${BAR_ID}.${NS}-rail-left, #${BAR_ID}.${NS}-rail-right {
  display: inline-flex; flex-direction: column; align-items: center; gap: 3px;
  top: 50%; transform: translateY(-50%); width: 38px; padding: 6px 4px;
  border-radius: 8px; max-height: calc(100vh - 76px); overflow-y: auto; overflow-x: hidden;
}
#${BAR_ID}.${NS}-rail-left { left: 4px; right: auto; }
#${BAR_ID}.${NS}-rail-right { right: 4px; left: auto; }
#${BAR_ID}.${NS}-rail-collapsed { width: 24px; padding: 4px 2px; }
html body.${NS}-body-rail-left .editor .ProseMirror,
html body.${NS}-body-rail-left .ProseMirror { padding-left: 50px; }
html body.${NS}-body-rail-right .editor .ProseMirror,
html body.${NS}-body-rail-right .ProseMirror { padding-right: 50px; }
html body.${NS}-body-rail-left.${NS}-body-rail-collapsed .editor .ProseMirror,
html body.${NS}-body-rail-left.${NS}-body-rail-collapsed .ProseMirror { padding-left: 34px; }
html body.${NS}-body-rail-right.${NS}-body-rail-collapsed .editor .ProseMirror,
html body.${NS}-body-rail-right.${NS}-body-rail-collapsed .ProseMirror { padding-right: 34px; }
#${BAR_ID}.${NS}-rail-left .${NS}-modes, #${BAR_ID}.${NS}-rail-right .${NS}-modes { flex-direction: column; border-radius: 5.5px; }
#${BAR_ID}.${NS}-rail-left .${NS}-sep, #${BAR_ID}.${NS}-rail-right .${NS}-sep { width: 22px; height: 1px; margin: 2px 0; }
#${BAR_ID} .${NS}-modes {
  display: inline-flex; align-items: center; gap: 2px; padding: 2px;
  border-radius: 5.5px; background: rgba(0, 0, 0, 0.06);
}
#${BAR_ID} .${NS}-mode-btn {
  height: 20px; min-width: 22px; padding: 0 5px; border-radius: 5.5px; border: 1px solid transparent;
  background: transparent; cursor: pointer; font: 700 11px/1 system-ui, sans-serif; color: #555;
  display: inline-flex; align-items: center; justify-content: center;
}
#${BAR_ID} .${NS}-mode-btn:hover { color: #111; }
#${BAR_ID} .${NS}-mode-btn.${NS}-active {
  background: rgba(46, 168, 229, 0.18); border-color: rgba(46, 168, 229, 0.55); color: #0c78b3;
}
#${BAR_ID} .${NS}-dot {
  width: 18px; height: 18px; border-radius: 50%; padding: 0; margin: 0; cursor: pointer;
  border: 1px solid rgba(0, 0, 0, 0.30); display: inline-flex; align-items: center; justify-content: center;
  font: 600 9px/1 system-ui, sans-serif; transition: transform 0.08s ease; box-sizing: border-box;
}
#${BAR_ID} .${NS}-dot:hover { transform: scale(1.18); }
#${BAR_ID} .${NS}-dot.${NS}-bgmode { border-width: 2px; }
#${BAR_ID} .${NS}-dot.${NS}-umode {
  background: rgba(0, 0, 0, 0.05); color: #222; border-color: rgba(0, 0, 0, 0.16);
  text-decoration: underline; text-decoration-thickness: 2.5px; text-underline-offset: 1px;
  font-weight: 700; font-size: 10px;
}
#${BAR_ID} .${NS}-sep { width: 1px; height: 16px; background: rgba(0, 0, 0, 0.15); margin: 0 2px; }
#${BAR_ID} .${NS}-tool {
  height: 20px; min-width: 22px; padding: 0 4px; border-radius: 5.5px; border: 1px solid transparent;
  background: transparent; cursor: pointer; font: 600 11px/1 system-ui, sans-serif; color: #333;
  display: inline-flex; align-items: center; justify-content: center;
}
#${BAR_ID} .${NS}-tool:hover, #${BAR_ID} .${NS}-tool.${NS}-active { background: rgba(0, 0, 0, 0.09); }
#${BAR_ID} .${NS}-tool.${NS}-speaking {
  background: rgba(46, 168, 229, 0.25); border-color: #2EA8E5; animation: ${NS}Pulse 0.8s ease-in-out infinite;
}
@keyframes ${NS}Pulse { 0%,100% { transform: scale(1); } 50% { transform: scale(1.14); } }

/* Popovers (Aa Text Formatting, 📊 Insert Taxonomy Card & F Font Picker) */
#${FMT_POP_ID}, #${CARD_POP_ID}, #${FONT_POP_ID} {
  position: fixed; z-index: 2147483001; display: none; flex-direction: column;
  background: rgba(252, 252, 254, 0.99); color: #222;
  border: 1px solid rgba(0, 0, 0, 0.16); border-radius: 10px;
  box-shadow: 0 10px 28px rgba(0, 0, 0, 0.22);
  font: 12.5px/1.3 system-ui, -apple-system, sans-serif; user-select: none; -moz-user-select: none;
}
#${FMT_POP_ID}.${NS}-visible, #${CARD_POP_ID}.${NS}-visible, #${FONT_POP_ID}.${NS}-visible { display: flex; }
#${CARD_POP_ID} { width: 296px; max-width: calc(100vw - 12px); box-sizing: border-box; overflow: hidden; padding: 8px; gap: 3px; border-color: rgba(2, 132, 199, 0.36); backdrop-filter: blur(12px); }
#${CARD_POP_ID} .${NS}-card-head {
  display: flex; align-items: center; justify-content: space-between; gap: 6px;
  padding: 2px 4px 5px; border-bottom: 1px solid rgba(0, 0, 0, 0.12); margin-bottom: 2px;
}
#${CARD_POP_ID} .${NS}-card-title { font-size: 11.5px; font-weight: 700; }
#${CARD_POP_ID} .${NS}-card-theme {
  height: 20px; padding: 0 7px; border-radius: 5.5px; border: 1px solid rgba(0, 0, 0, 0.18);
  background: rgba(0, 0, 0, 0.04); color: inherit; font-size: 10.5px; font-weight: 600; cursor: pointer;
}
#${CARD_POP_ID} .${NS}-card-theme:hover { border-color: rgba(2, 132, 199, 0.55); }
#${CARD_POP_ID} .${NS}-card-item {
  display: flex; align-items: flex-start; gap: 8px; width: 100%; box-sizing: border-box; padding: 6px 8px;
  border: 1px solid transparent; border-radius: 7px; background: transparent;
  color: inherit; cursor: pointer; text-align: left; white-space: normal;
}
#${CARD_POP_ID} .${NS}-card-item:hover { background: rgba(0, 0, 0, 0.07); border-color: rgba(2, 132, 199, 0.32); }
#${CARD_POP_ID} .${NS}-card-ic { font-size: 14px; line-height: 1.2; flex-shrink: 0; margin-top: 1px; }
#${CARD_POP_ID} .${NS}-card-copy { display: flex; flex-direction: column; gap: 1px; flex: 1 1 auto; min-width: 0; white-space: normal; overflow-wrap: break-word; }
#${CARD_POP_ID} .${NS}-card-name { font-size: 12px; font-weight: 600; line-height: 1.25; white-space: normal; }
#${CARD_POP_ID} .${NS}-card-sub { font-size: 10.5px; opacity: 0.72; line-height: 1.3; white-space: normal; overflow-wrap: break-word; }
#${CARD_POP_ID} .${NS}-fmt-sep { height: 1px; background: rgba(0, 0, 0, 0.12); margin: 3px 2px; }
#${FMT_POP_ID} { width: 192px; padding: 6px; gap: 3px; }
#${FMT_POP_ID} .${NS}-fmt-row { display: flex; justify-content: space-around; gap: 2px; }
#${FMT_POP_ID} .${NS}-fmt-btn {
  flex: 1; height: 26px; border: 1px solid transparent; border-radius: 5px;
  background: transparent; color: inherit; cursor: pointer; font-size: 13px;
  display: inline-flex; align-items: center; justify-content: center;
}
#${FMT_POP_ID} .${NS}-fmt-btn:hover { background: rgba(0, 0, 0, 0.08); }
#${FMT_POP_ID} .${NS}-fmt-btn.${NS}-active {
  background: rgba(46, 168, 229, 0.20); border-color: rgba(46, 168, 229, 0.55); color: #0c78b3;
}
#${FMT_POP_ID} .${NS}-fmt-sep, #${FONT_POP_ID} .${NS}-fmt-sep {
  height: 1px; background: rgba(0, 0, 0, 0.12); margin: 3px 2px;
}
#${FMT_POP_ID} .${NS}-fmt-item {
  display: flex; align-items: center; gap: 6px; width: 100%; padding: 4px 8px;
  border: none; border-radius: 5px; background: transparent; color: inherit;
  cursor: pointer; text-align: left; font: 12.5px/1.25 system-ui, sans-serif;
}
#${FMT_POP_ID} .${NS}-fmt-item:hover { background: rgba(0, 0, 0, 0.08); }
#${FMT_POP_ID} .${NS}-fmt-check { width: 12px; display: inline-block; font-size: 11px; opacity: 0.85; }

/* Font Picker Popover */
#${FONT_POP_ID} { width: 256px; max-height: 380px; padding: 7px; gap: 5px; }
#${FONT_POP_ID} .${NS}-f-head { display: flex; align-items: center; justify-content: space-between; gap: 4px; }
#${FONT_POP_ID} .${NS}-f-seg {
  display: inline-flex; background: rgba(0, 0, 0, 0.07); border-radius: 6px; padding: 2px; gap: 2px;
}
#${FONT_POP_ID} .${NS}-f-seg button {
  border: none; border-radius: 4px; padding: 3px 7px; font-size: 11px; font-weight: 600;
  background: transparent; color: inherit; cursor: pointer;
}
#${FONT_POP_ID} .${NS}-f-seg button.${NS}-active { background: #2EA8E5; color: #fff; }
#${FONT_POP_ID} .${NS}-f-size { display: inline-flex; align-items: center; gap: 2px; }
#${FONT_POP_ID} .${NS}-f-size button {
  min-width: 24px; height: 22px; padding: 0 4px; border-radius: 4px;
  border: 1px solid rgba(0, 0, 0, 0.16); background: transparent; color: inherit;
  font-size: 11px; font-weight: 600; cursor: pointer;
}
#${FONT_POP_ID} .${NS}-f-size button:hover { background: rgba(0, 0, 0, 0.08); }
#${FONT_POP_ID} .${NS}-f-search {
  width: 100%; box-sizing: border-box; padding: 4px 7px; border-radius: 5px;
  border: 1px solid rgba(0, 0, 0, 0.18); background: rgba(0, 0, 0, 0.03);
  color: inherit; font-size: 12px; outline: none;
}
#${FONT_POP_ID} .${NS}-f-list {
  overflow-y: auto; max-height: 220px; display: flex; flex-direction: column; gap: 1px;
}
#${FONT_POP_ID} .${NS}-f-sec {
  font-size: 10px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.05em;
  opacity: 0.55; padding: 4px 6px 2px;
}
#${FONT_POP_ID} .${NS}-f-opt {
  display: flex; align-items: center; justify-content: space-between; width: 100%;
  padding: 4px 7px; border: none; border-radius: 5px; background: transparent;
  color: inherit; cursor: pointer; text-align: left; font-size: 13px;
}
#${FONT_POP_ID} .${NS}-f-opt:hover { background: rgba(0, 0, 0, 0.08); }
#${FONT_POP_ID} .${NS}-f-opt.${NS}-active { background: rgba(46, 168, 229, 0.18); color: #0c78b3; font-weight: 600; }
#${FONT_POP_ID} .${NS}-f-foot { display: flex; gap: 4px; align-items: center; }
#${FONT_POP_ID} .${NS}-f-foot button {
  flex: 1; padding: 4px 6px; border-radius: 5px; border: 1px solid rgba(0, 0, 0, 0.16);
  background: transparent; color: inherit; font-size: 11px; cursor: pointer;
}
#${FONT_POP_ID} .${NS}-f-foot button:hover { background: rgba(0, 0, 0, 0.08); }

/* Non-blocking subtle inline notice pill (replaces giant OS ProgressWindow popup) */
#${NOTICE_ID} {
  position: fixed; right: 12px; bottom: 12px; z-index: 2147483002; pointer-events: none;
  padding: 5px 10px; border-radius: 6px; font: 600 11.5px/1.2 system-ui, sans-serif;
  background: rgba(30, 32, 38, 0.94); color: #e8eaef; border: 1px solid rgba(168, 130, 255, 0.45);
  box-shadow: 0 4px 14px rgba(0, 0, 0, 0.35); opacity: 0; transition: opacity 0.18s ease;
}
#${NOTICE_ID}.${NS}-visible { opacity: 1; }

/* Below-selection Frosted-Glass AI Semantic Highlighting ("Zing") Strip & Live Style Sample Card */
#${AI_BAR_ID} {
  position: fixed; z-index: 2147482998; display: none; align-items: center; gap: 5px;
  padding: 4px 8px; border-radius: 8px;
  background: rgba(250, 251, 253, 0.97); border: 1px solid rgba(2, 132, 199, 0.42);
  border-left: 2.5px solid #d97706;
  box-shadow: 0 8px 22px rgba(0, 0, 0, 0.2); backdrop-filter: blur(12px);
  font: 600 12px/1.2 system-ui, -apple-system, sans-serif; color: #1f2430;
  user-select: none;
}
#${AI_BAR_ID}.${NS}-visible { display: inline-flex; }
#${AI_BAR_ID}.${NS}-ai-done {
  background: rgba(16, 46, 38, 0.96); border-color: rgba(52, 211, 153, 0.65); color: #dcfce7;
}
#${AI_BAR_ID}.${NS}-ai-warn {
  background: rgba(56, 38, 12, 0.96); border-color: rgba(251, 191, 36, 0.68); color: #fef3c7;
}
#${AI_BAR_ID} button.${NS}-ai-zing {
  display: inline-flex; align-items: center; gap: 4px; padding: 3px 10px; height: 24px;
  border-radius: 5.5px; border: 1px solid rgba(125, 211, 252, 0.72);
  background: linear-gradient(135deg, #1d4ed8, #0284c7); color: #ffffff;
  text-shadow: 0 1px 1px rgba(0, 0, 0, 0.35); font: 700 12px/1 system-ui, sans-serif;
  cursor: pointer; white-space: nowrap; box-shadow: 0 2px 8px rgba(2, 132, 199, 0.35);
}
#${AI_BAR_ID} button.${NS}-ai-zing:hover {
  background: linear-gradient(135deg, #2563eb, #0ea5e9); color: #ffffff;
}
#${AI_BAR_ID} button.${NS}-ai-chip {
  display: inline-flex; align-items: center; padding: 2px 8px; height: 23px; border-radius: 5.5px;
  border: 1px solid rgba(0, 0, 0, 0.16); background: rgba(255, 255, 255, 0.9); color: #1f2430;
  font: 600 11.5px/1 system-ui, sans-serif; cursor: pointer; white-space: nowrap;
}
#${AI_BAR_ID} button.${NS}-ai-chip:hover { border-color: rgba(2, 132, 199, 0.65); background: rgba(224, 242, 254, 0.85); }
#${AI_BAR_ID} button.${NS}-ai-chip.${NS}-cross { border-color: rgba(153, 86, 190, 0.65); background: rgba(153, 86, 190, 0.14); }
#${AI_BAR_ID} button.${NS}-ai-chip.${NS}-eye-open { border-color: rgba(2, 132, 199, 0.72); background: rgba(14, 165, 233, 0.18); }
#${AI_BAR_ID} button.${NS}-ai-chip.${NS}-danger { border-color: rgba(220, 38, 38, 0.45); color: #dc2626; }
#${AI_BAR_ID}.${NS}-ai-done button.${NS}-ai-chip {
  background: rgba(255, 255, 255, 0.12); border-color: rgba(134, 239, 172, 0.5); color: #ecfdf5;
}
#${AI_BAR_ID}.${NS}-ai-done button.${NS}-ai-chip:hover { background: rgba(255, 255, 255, 0.22); }
#${AI_BAR_ID} .${NS}-ai-status { font: 600 11.5px/1.2 system-ui, sans-serif; padding: 0 4px; white-space: nowrap; }
#${AI_BAR_ID} .${NS}-ai-x, #${AI_PREVIEW_ID} .${NS}-ai-x {
  border: none; background: transparent; color: inherit; font-size: 14px; cursor: pointer;
  padding: 0 4px; height: 20px; opacity: 0.78;
}
#${AI_BAR_ID} .${NS}-ai-x:hover, #${AI_PREVIEW_ID} .${NS}-ai-x:hover { opacity: 1; }

#${AI_PREVIEW_ID} {
  position: fixed; z-index: 2147482997; display: none; flex-direction: column; gap: 5px;
  width: 368px; max-width: calc(100vw - 16px); padding: 8px 11px; border-radius: 10px;
  background: rgba(255, 255, 255, 0.97); color: #1e2330;
  border: 1px solid rgba(2, 132, 199, 0.38); box-shadow: 0 10px 28px rgba(0, 0, 0, 0.24);
  backdrop-filter: blur(14px); font: 400 12.5px/1.5 system-ui, -apple-system, sans-serif;
  user-select: none; opacity: 1; transform: translateY(0);
  transition: opacity 0.35s ease, transform 0.25s ease;
}
#${AI_PREVIEW_ID}.${NS}-visible { display: flex; }
#${AI_PREVIEW_ID}.${NS}-fading { opacity: 0; transform: translateY(-3px); pointer-events: none; }
#${AI_PREVIEW_ID} .${NS}-prev-head { display: flex; align-items: center; justify-content: space-between; gap: 8px; }
#${AI_PREVIEW_ID} .${NS}-prev-kicker {
  font: 700 9.5px/1.2 system-ui, sans-serif; letter-spacing: 0.07em; text-transform: uppercase; color: #0284c7;
}
#${AI_PREVIEW_ID} .${NS}-prev-body { font-size: 12.5px; line-height: 1.55; }
#${AI_PREVIEW_ID} .${NS}-prev-foot { display: flex; flex-wrap: wrap; gap: 8px; font-size: 10px; opacity: 0.75; }
#${AI_PREVIEW_ID} .${NS}-prev-key { display: inline-flex; align-items: center; gap: 4px; }
#${AI_PREVIEW_ID} .${NS}-prev-dot { display: inline-block; width: 7px; height: 7px; border-radius: 50%; }
#${AI_PREVIEW_ID} .${NS}-prev-hl { padding: 1px 3px; border-radius: 3px; }
#${AI_PREVIEW_ID} .${NS}-prev-ul { padding-bottom: 1px; }

@media (prefers-color-scheme: dark) {
  #${AI_BAR_ID} {
    background: rgba(17, 25, 42, 0.97); border-color: rgba(56, 189, 248, 0.45);
    border-left-color: #f59e0b;
    box-shadow: 0 8px 24px rgba(0, 0, 0, 0.55); color: #e8eef5;
  }
  #${AI_BAR_ID} button.${NS}-ai-chip {
    background: rgba(15, 20, 28, 0.9); border-color: rgba(148, 163, 184, 0.26); color: #e2e8f0;
  }
  #${AI_BAR_ID} button.${NS}-ai-chip:hover { border-color: rgba(56, 189, 248, 0.65); background: rgba(30, 41, 59, 0.95); }
  #${AI_BAR_ID} button.${NS}-ai-chip.${NS}-cross { border-color: rgba(192, 132, 252, 0.65); background: rgba(153, 86, 190, 0.22); }
  #${AI_BAR_ID} button.${NS}-ai-chip.${NS}-danger { border-color: rgba(248, 113, 113, 0.5); color: #fca5a5; }
  #${AI_PREVIEW_ID} {
    background: rgba(17, 22, 31, 0.97); color: #e8eef5;
    border-color: rgba(56, 189, 248, 0.42); box-shadow: 0 12px 30px rgba(0, 0, 0, 0.62);
  }
  #${AI_PREVIEW_ID} .${NS}-prev-kicker { color: #38bdf8; }
}

@media (prefers-color-scheme: dark) {
  #${BAR_ID} { background: linear-gradient(180deg, rgba(17, 25, 42, 0.97) 0%, rgba(10, 15, 27, 0.99) 100%); border-color: rgba(245, 158, 11, 0.38); border-left-color: #f59e0b; box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.06), 0 8px 24px rgba(2, 6, 23, 0.58); }
  #${AA_ORB_ID} { background: linear-gradient(180deg, rgba(17, 25, 42, 0.97) 0%, rgba(10, 15, 27, 0.99) 100%); border-color: rgba(139, 92, 246, 0.56); box-shadow: 0 6px 20px rgba(0, 0, 0, 0.55), 0 0 12px rgba(124, 58, 237, 0.24); }
  #${AA_ORB_ID}:hover { border-color: #8b5cf6; background: rgba(124, 58, 237, 0.24); }
  #${BAR_ID} .${NS}-modes { background: rgba(255, 255, 255, 0.07); }
  #${BAR_ID} .${NS}-mode-btn { color: #a8adb8; }
  #${BAR_ID} .${NS}-mode-btn:hover { color: #fff; }
  #${BAR_ID} .${NS}-mode-btn.${NS}-active { background: rgba(46, 168, 229, 0.25); color: #7cd4ff; }
  #${BAR_ID} .${NS}-dot { border-color: rgba(255, 255, 255, 0.28); }
  #${BAR_ID} .${NS}-dot.${NS}-umode { background: rgba(255, 255, 255, 0.08); color: #e6e8ee; border-color: rgba(255, 255, 255, 0.22); }
  #${BAR_ID} .${NS}-sep { background: rgba(255, 255, 255, 0.18); }
  #${BAR_ID} .${NS}-tool { color: #e2e4e9; }
  #${BAR_ID} .${NS}-tool:hover, #${BAR_ID} .${NS}-tool.${NS}-active { background: rgba(255, 255, 255, 0.12); }
  #${FMT_POP_ID}, #${CARD_POP_ID}, #${FONT_POP_ID} {
    background: linear-gradient(180deg, rgba(17, 25, 42, 0.98) 0%, rgba(10, 15, 27, 0.99) 100%); color: #e4e6ec;
    border-color: rgba(245, 158, 11, 0.32); box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.055), 0 12px 32px rgba(2, 6, 23, 0.65);
  }
  #${CARD_POP_ID} { border-color: rgba(56, 189, 248, 0.38); }
  #${CARD_POP_ID} .${NS}-card-head { border-bottom-color: rgba(255, 255, 255, 0.12); }
  #${CARD_POP_ID} .${NS}-card-theme { border-color: rgba(255, 255, 255, 0.18); background: rgba(255, 255, 255, 0.06); }
  #${CARD_POP_ID} .${NS}-card-item:hover { background: rgba(255, 255, 255, 0.09); border-color: rgba(56, 189, 248, 0.36); }
  #${FMT_POP_ID} .${NS}-fmt-btn:hover, #${FMT_POP_ID} .${NS}-fmt-item:hover,
  #${FONT_POP_ID} .${NS}-f-opt:hover, #${FONT_POP_ID} .${NS}-f-size button:hover,
  #${FONT_POP_ID} .${NS}-f-foot button:hover { background: rgba(255, 255, 255, 0.10); }
  #${FMT_POP_ID} .${NS}-fmt-btn.${NS}-active, #${FONT_POP_ID} .${NS}-f-opt.${NS}-active {
    background: rgba(46, 168, 229, 0.24); color: #7cd4ff;
  }
  #${FMT_POP_ID} .${NS}-fmt-sep, #${CARD_POP_ID} .${NS}-fmt-sep, #${FONT_POP_ID} .${NS}-fmt-sep { background: rgba(255, 255, 255, 0.14); }
  #${FONT_POP_ID} .${NS}-f-seg { background: rgba(255, 255, 255, 0.08); }
  #${FONT_POP_ID} .${NS}-f-search {
    border-color: rgba(255, 255, 255, 0.18); background: rgba(0, 0, 0, 0.25); color: #f0f2f6;
  }
  #${FONT_POP_ID} .${NS}-f-size button, #${FONT_POP_ID} .${NS}-f-foot button { border-color: rgba(255, 255, 255, 0.18); }
}
@keyframes ${NS}PrismaticShimmer {
  0% { box-shadow: 0 0 0 1.5px #38bdf8, 0 0 18px rgba(56, 189, 248, 0.55); border-color: #38bdf8; }
  35% { box-shadow: 0 0 0 2px #e879f9, 0 0 24px rgba(232, 121, 249, 0.65); border-color: #e879f9; }
  70% { box-shadow: 0 0 0 2px #facc15, 0 0 24px rgba(250, 204, 21, 0.6); border-color: #facc15; }
  100% { box-shadow: 0 0 0 1.5px #34d399, 0 0 14px rgba(52, 211, 153, 0.45); border-color: #34d399; }
}
html body .${NS}-prismatic-shimmer, .${NS}-prismatic-shimmer { animation: ${NS}PrismaticShimmer 1.5s cubic-bezier(0.22, 1, 0.36, 1); }
.${NS}-sparkle-glyph { display: inline-block; cursor: pointer; transition: transform 0.12s ease; }
.${NS}-sparkle-glyph:hover { transform: scale(1.2) rotate(8deg); }
`;
    return prose + typography + underlineCSS + boxCSS + uiCSS;
  }

  function injectCSS(doc, editor) {
    if (isDead(doc) || !doc.head) return;
    let style = doc.getElementById(STYLE_ID);
    if (!style) {
      style = doc.createElement("style");
      style.id = STYLE_ID;
      doc.head.appendChild(style);
    }
    style.textContent = buildCSS(editor);
    const eff = effectiveFontForEditor(editor);
    ensureGoogleFont(doc, eff.family);
    const fBtn = doc.getElementById(FONT_BTN_ID);
    if (fBtn) {
      fBtn.classList.toggle(`${NS}-has-override`, eff.isPerNote);
      fBtn.title = eff.family
        ? `Note Font: ${primaryFontName(eff.family)}${eff.isPerNote ? " (this note)" : " (default)"} — click to change`
        : "Note Font (Zotero default) — click to choose font or size";
    }
  }

  function showInlineNotice(doc, text, ms = 1800) {
    if (isDead(doc) || !doc.body) return;
    let el = doc.getElementById(NOTICE_ID);
    if (!el) {
      el = doc.createElement("div");
      el.id = NOTICE_ID;
      doc.body.appendChild(el);
    }
    el.textContent = text;
    el.classList.add(`${NS}-visible`);
    if (el._tntTimer) doc.defaultView?.clearTimeout(el._tntTimer);
    el._tntTimer = doc.defaultView?.setTimeout(() => {
      if (!isDead(el)) el.classList.remove(`${NS}-visible`);
    }, ms);
  }

  // ── floating quick-swatch bar + Aa Format Text popover ─────────────────────
  function createBar(editor, win, doc, fontPop = null) {
    const bar = doc.createElement("div");
    bar.id = BAR_ID;
    bar.setAttribute("role", "toolbar");
    bar.setAttribute("aria-label", "Taxonomy colors and formatting");

    const aaOrb = doc.createElement("button");
    aaOrb.id = AA_ORB_ID;
    aaOrb.type = "button";
    aaOrb.title =
      "Aporia Atelier — Click for L0 → L5 Suite & Active Study menu · Shift+Click for Command Center";
    aaOrb.setAttribute("aria-label", aaOrb.title);
    try {
      const darkPref = win.matchMedia && win.matchMedia("(prefers-color-scheme: dark)").matches;
      const svgMarkup = [
        `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 28 28" width="19" height="19" role="img" aria-label="Aporia Atelier">`,
        `<path d="M 19.8 4.2 A 11.4 11.4 0 1 0 23.8 8.2" fill="none" stroke="${darkPref ? "#6366F1" : "#4F46E5"}" stroke-width="1.75" stroke-linecap="round"/>`,
        `<circle cx="22.3" cy="5.7" r="1.5" fill="${darkPref ? "#A78BFA" : "#7C3AED"}"/>`,
        `<path d="M 8.6 20.4 L 14 7.0 L 19.4 20.4" fill="none" stroke="${darkPref ? "#8B5CF6" : "#6D28D9"}" stroke-width="1.95" stroke-linecap="round" stroke-linejoin="round"/>`,
        `<line x1="10.6" y1="15.8" x2="17.4" y2="15.8" stroke="${darkPref ? "#7C3AED" : "#5B21B6"}" stroke-width="1.45" stroke-linecap="round"/>`,
        `<circle cx="14" cy="15.8" r="1.75" fill="${darkPref ? "#7C3AED" : "#5B21B6"}" stroke="${darkPref ? "#C4B5FD" : "#DDD6FE"}" stroke-width="0.9"/>`,
        `</svg>`,
      ].join("");
      const parsed = new win.DOMParser().parseFromString(svgMarkup, "image/svg+xml");
      if (parsed && parsed.documentElement && parsed.documentElement.nodeName.toLowerCase() === "svg") {
        aaOrb.appendChild(doc.importNode(parsed.documentElement, true));
      }
    } catch (_) {}
    aaOrb.addEventListener("mousedown", (e) => {
      e.preventDefault();
      e.stopPropagation();
    });
    aaOrb.addEventListener("click", (e) => {
      e.preventDefault();
      e.stopPropagation();
      const hostWin = (win && win.top && win.top !== win ? win.top : null) || Zotero.getMainWindow?.() || win;
      const hostDoc = hostWin && hostWin.document;
      const pgz =
        (hostWin && hostWin.AporiaPipelineGuideZotero) ||
        Zotero.AporiaPipelineGuideZotero ||
        (typeof AporiaPipelineGuideZotero !== "undefined" ? AporiaPipelineGuideZotero : null);
      if (pgz && typeof pgz.handleZoteroAporiaOrbActivation === "function" && hostDoc) {
        if (!aaOrb.__aaHostVirtualAnchor || aaOrb.__aaHostVirtualAnchor.ownerDocument !== hostDoc) {
          aaOrb.__aaHostVirtualAnchor = {
            id: AA_ORB_ID,
            className: "tnt-aa-float-orb",
            ownerDocument: hostDoc,
            classList: aaOrb.classList,
            __aaRawElement: aaOrb,
            __aaSubWin: win,
            contains: (node) => {
              try {
                return Boolean(node && (node === aaOrb || aaOrb.contains(node)));
              } catch (_) {
                return false;
              }
            },
            getBoundingClientRect: () => {
              if (typeof pgz.translateRectToHostWindow === "function") {
                return pgz.translateRectToHostWindow(aaOrb, win, hostWin, hostDoc);
              }
              const r = aaOrb.getBoundingClientRect();
              let dx = 0;
              let dy = 0;
              let cur = win;
              let translated = false;
              for (let depth = 0; depth < 8 && cur && cur !== hostWin; depth++) {
                let fe = null;
                try {
                  fe =
                    cur.frameElement ||
                    (cur.browsingContext && cur.browsingContext.embedderElement) ||
                    (cur.docShell && cur.docShell.chromeEventHandler) ||
                    null;
                } catch (_) {
                  fe = null;
                }
                if (!fe || typeof fe.getBoundingClientRect !== "function") break;
                const fr = fe.getBoundingClientRect();
                dx += fr.left || 0;
                dy += fr.top || 0;
                translated = true;
                const nextWin = (fe.ownerDocument && fe.ownerDocument.defaultView) || (cur.parent !== cur ? cur.parent : null);
                if (!nextWin || nextWin === cur) break;
                cur = nextWin;
              }
              if (!translated && cur !== hostWin && Number.isFinite(win.mozInnerScreenX) && Number.isFinite(hostWin.mozInnerScreenX)) {
                dx = win.mozInnerScreenX - hostWin.mozInnerScreenX;
                dy = win.mozInnerScreenY - hostWin.mozInnerScreenY;
              }
              return {
                left: r.left + dx,
                right: r.right + dx,
                top: r.top + dy,
                bottom: r.bottom + dy,
                width: r.width,
                height: r.height,
              };
            },
          };
        }
        if (e.shiftKey) {
          hide();
          pgz.handleZoteroAporiaOrbActivation(hostWin, hostDoc, aaOrb.__aaHostVirtualAnchor, e, { stageId: "l1" });
          return;
        }
        if (typeof aaOrb.__tntHostCleanup === "function") {
          aaOrb.__tntHostCleanup();
        }
        pgz.handleZoteroAporiaOrbActivation(hostWin, hostDoc, aaOrb.__aaHostVirtualAnchor, e, { stageId: "l1" });
        const popEl = hostDoc.getElementById("aa-zotero-status-menu-pop");
        if (popEl && !popEl.__tntFloatHideBound) {
          popEl.__tntFloatHideBound = true;
          const cleanupHostListeners = () => {
            hostDoc.removeEventListener("mousedown", onHostDown, true);
            hostDoc.removeEventListener("click", onHostClick, false);
            aaOrb.__tntHostCleanup = null;
          };
          const onHostDown = (hev) => {
            const ht = hev && hev.target;
            const sub1 = hostDoc.getElementById("aa-zotero-status-pack-sub");
            const sub2 = hostDoc.getElementById("aa-zotero-status-obs-sub");
            const inMenu = Boolean(
              ht &&
                (popEl.contains(ht) ||
                  (sub1 && sub1.contains(ht)) ||
                  (sub2 && sub2.contains(ht)))
            );
            if (!inMenu) {
              cleanupHostListeners();
              hide();
            }
          };
          const onHostClick = () => {
            if (!popEl.isConnected) {
              cleanupHostListeners();
              hide();
            }
          };
          aaOrb.__tntHostCleanup = cleanupHostListeners;
          hostDoc.addEventListener("mousedown", onHostDown, true);
          hostDoc.addEventListener("click", onHostClick, false);
        }
        return;
      }
      hide();
      const cc = Zotero.TaxonomyTriage?.api?.openCommandCenterWindow;
      if (typeof cc === "function") {
        cc({ parentWin: Zotero.getMainWindow?.() || win, tab: "cockpit" });
      } else if (prefPaneID && Zotero.Utilities?.Internal?.openPreferences) {
        Zotero.Utilities.Internal.openPreferences(prefPaneID);
      }
    });

    const getNoteViewportW = () => {
      const cw = (doc && doc.documentElement && doc.documentElement.clientWidth) || 0;
      const iw = (win && win.innerWidth) || 0;
      return cw > 0 && iw > 0 ? Math.min(cw, iw) : (cw || iw || 360);
    };

    const positionAaOrb = (barLeft, barTop, bw, bh) => {
      const vw = getNoteViewportW();
      const orbW = aaOrb.offsetWidth || 30;
      const orbH = aaOrb.offsetHeight || 30;
      const gap = 6;
      let orbLeft = barLeft + bw + gap;
      if (orbLeft + orbW > vw - 4) {
        if (barLeft - gap - orbW >= 4) {
          orbLeft = barLeft - gap - orbW;
        } else {
          orbLeft = Math.max(4, vw - orbW - 4);
        }
      }
      let orbTop = barTop + (bh - orbH) / 2;
      if (orbLeft < barLeft + bw && orbLeft + orbW > barLeft) {
        orbTop = barTop + bh + 5 <= (win.innerHeight || 600) - orbH - 4 ? barTop + bh + 5 : Math.max(4, barTop - orbH - 5);
      }
      aaOrb.style.left = `${Math.round(orbLeft)}px`;
      aaOrb.style.top = `${Math.round(orbTop)}px`;
      aaOrb.classList.add(`${NS}-visible`);
    };

    const fmtPop = doc.createElement("div");
    fmtPop.id = FMT_POP_ID;
    fmtPop.setAttribute("role", "menu");
    fmtPop.setAttribute("aria-label", "Text formatting");

    const cardPop = doc.createElement("div");
    cardPop.id = CARD_POP_ID;
    cardPop.setAttribute("role", "menu");
    cardPop.setAttribute("aria-label", "Insert Taxonomy Card");

    const aiBar = doc.createElement("div");
    aiBar.id = AI_BAR_ID;
    aiBar.setAttribute("role", "toolbar");
    aiBar.setAttribute("aria-label", "AI Semantic Highlighting (Zing)");

    const aiPreview = doc.createElement("div");
    aiPreview.id = AI_PREVIEW_ID;
    aiPreview.setAttribute("role", "status");

    const painterBadge = doc.createElement("div");
    painterBadge.id = `${NS}-painter-badge`;
    painterBadge.style.cssText =
      "position:fixed;right:14px;bottom:14px;z-index:2147483645;display:none;align-items:center;gap:6px;padding:5px 10px;border-radius:6px;background:rgba(17,25,42,0.96);color:#e2e8f0;border:1px solid #38bdf8;border-left:2.5px solid #f59e0b;font:600 11.5px/1.2 -apple-system,sans-serif;box-shadow:0 6px 18px rgba(0,0,0,0.4);";

    const syncPainterBadge = () => {
      if (isDead(doc)) return;
      while (painterBadge.firstChild) painterBadge.firstChild.remove();
      if (!stickyPainterAction) {
        painterBadge.style.display = "none";
        return;
      }
      const info = slotInfo(stickyPainterAction.slot);
      const modeLbl =
        stickyPainterAction.kind === "bg"
          ? "Highlight"
          : stickyPainterAction.kind === "underline"
          ? "Underline"
          : "Text";
      const dot = doc.createElement("span");
      dot.style.cssText = `display:inline-block;width:9px;height:9px;border-radius:50%;background:${info.hex};border:1px solid rgba(255,255,255,0.45);`;
      painterBadge.appendChild(dot);
      const lbl = doc.createElement("span");
      lbl.textContent = `🖌️ Painter: ${info.name} (${modeLbl}) · Esc / Alt+Shift+R`;
      painterBadge.appendChild(lbl);
      const stopBtn = doc.createElement("button");
      stopBtn.type = "button";
      stopBtn.textContent = "×";
      stopBtn.style.cssText = "border:none;background:transparent;color:#94a3b8;cursor:pointer;font-size:14px;padding:0 2px;";
      stopBtn.addEventListener("click", () => {
        stickyPainterAction = null;
        updateAllPainterBadges();
      });
      painterBadge.appendChild(stopBtn);
      painterBadge.style.display = "inline-flex";
    };

    // Human-in-the-Loop Hover Promotion Pill on [data-tnt-ai="1"] / [title^="[AI]"] Zing spans
    const aiHoverPill = doc.createElement("div");
    aiHoverPill.id = `${NS}-ai-hover-pill`;
    aiHoverPill.style.cssText =
      "position:fixed;z-index:2147483646;display:none;align-items:center;gap:4px;padding:4px 8px;border-radius:8px;background:rgba(17,25,42,0.96);color:#e2e8f0;border:1px solid rgba(245,158,11,0.38);border-left:2.5px solid #f59e0b;font:600 11px/1.2 -apple-system,sans-serif;box-shadow:0 8px 22px rgba(0,0,0,0.45);";
    let aiHoverHideTimer = null;
    const hideAiHover = () => {
      if (aiHoverHideTimer) {
        win.clearTimeout(aiHoverHideTimer);
        aiHoverHideTimer = null;
      }
      aiHoverPill.style.display = "none";
    };
    const showAiHover = (targetEl) => {
      if (!targetEl || isDead(doc)) return;
      if (aiHoverHideTimer) {
        win.clearTimeout(aiHoverHideTimer);
        aiHoverHideTimer = null;
      }
      const spanText = String(targetEl.textContent || "").trim();
      if (!spanText) return;
      const r = targetEl.getBoundingClientRect();
      if (!r || (r.width === 0 && r.height === 0)) return;
      while (aiHoverPill.firstChild) aiHoverPill.firstChild.remove();
      const mkBtn = (txt, bg, border, tip, fn) => {
        const b = doc.createElement("button");
        b.type = "button";
        b.textContent = txt;
        b.title = tip;
        b.style.cssText = `padding:2px 7px;border-radius:5.5px;border:1px solid ${border};background:${bg};color:#f1f5f9;font:600 11px/1.25 -apple-system,sans-serif;cursor:pointer;`;
        b.addEventListener("click", (ev) => {
          ev.preventDefault();
          ev.stopPropagation();
          hideAiHover();
          fn();
        });
        return b;
      };
      aiHoverPill.appendChild(
        mkBtn("✓ Promote", "rgba(16,185,129,0.22)", "rgba(52,211,153,0.55)", "Promote to manual highlight (keeps color, removes [AI] tag)", () =>
          handleAiSpanAction(editor, spanText, "promote")
        )
      );
      const tray = doc.createElement("span");
      tray.style.cssText = "display:none;align-items:center;gap:3px;padding:0 3px;";
      for (const s of visibleNumericSlots()) {
        const info = slotInfo(s);
        const dot = doc.createElement("button");
        dot.type = "button";
        dot.title = `Re-slot to ${info.name}`;
        dot.style.cssText = `width:12px;height:12px;padding:0;border-radius:50%;border:1px solid rgba(255,255,255,0.45);background:${info.hex};cursor:pointer;`;
        dot.addEventListener("click", (ev) => {
          ev.preventDefault();
          ev.stopPropagation();
          hideAiHover();
          handleAiSpanAction(editor, spanText, "reslot", s);
        });
        tray.appendChild(dot);
      }
      aiHoverPill.appendChild(
        mkBtn("🎨 Re-Slot", "transparent", "rgba(148,163,184,0.4)", "Re-assign this AI span to another taxonomy slot", () => {
          tray.style.display = tray.style.display === "none" ? "inline-flex" : "none";
          aiHoverPill.style.display = "inline-flex";
        })
      );
      aiHoverPill.appendChild(tray);
      aiHoverPill.appendChild(
        mkBtn("× Dismiss", "rgba(239,68,68,0.18)", "rgba(248,113,113,0.5)", "Dismiss this AI span while preserving plain text", () =>
          handleAiSpanAction(editor, spanText, "dismiss")
        )
      );
      aiHoverPill.style.display = "inline-flex";
      const pw = aiHoverPill.offsetWidth || 200;
      const ph = aiHoverPill.offsetHeight || 26;
      const left = Math.max(6, Math.min(win.innerWidth - pw - 6, r.left + r.width / 2 - pw / 2));
      const top = r.top - ph - 6 > 6 ? r.top - ph - 6 : r.bottom + 6;
      aiHoverPill.style.left = `${Math.round(left)}px`;
      aiHoverPill.style.top = `${Math.round(top)}px`;
    };
    const stop = (e) => {
      e.preventDefault();
      e.stopPropagation();
    };
    aiHoverPill.addEventListener("mousedown", stop, true);
    aiHoverPill.addEventListener("mouseenter", () => {
      if (aiHoverHideTimer) {
        win.clearTimeout(aiHoverHideTimer);
        aiHoverHideTimer = null;
      }
    });
    aiHoverPill.addEventListener("mouseleave", () => {
      aiHoverHideTimer = win.setTimeout(hideAiHover, 200);
    });

    bar.addEventListener("mousedown", stop, true);
    bar.addEventListener("mouseup", (e) => e.stopPropagation(), true);
    fmtPop.addEventListener("mousedown", stop, true);
    fmtPop.addEventListener("mouseup", (e) => e.stopPropagation(), true);
    cardPop.addEventListener("mousedown", stop, true);
    cardPop.addEventListener("mouseup", (e) => e.stopPropagation(), true);
    aiBar.addEventListener("mousedown", stop, true);
    aiBar.addEventListener("mouseup", (e) => e.stopPropagation(), true);
    aiPreview.addEventListener("mousedown", stop, true);
    aiPreview.addEventListener("mouseup", (e) => e.stopPropagation(), true);

    const hideFmt = () => {
      fmtPop.classList.remove(`${NS}-visible`);
      bar.querySelector(`.${NS}-aa-btn`)?.classList.remove(`${NS}-active`);
    };

    const hideCardPop = () => {
      cardPop.classList.remove(`${NS}-visible`);
      bar.querySelector(`.${NS}-card-btn`)?.classList.remove(`${NS}-active`);
    };

    let cardThemeChoice = win.matchMedia?.("(prefers-color-scheme: light)")?.matches ? "light" : "dark";

    const renderCardPop = () => {
      while (cardPop.firstChild) cardPop.firstChild.remove();
      const head = doc.createElement("div");
      head.className = `${NS}-card-head`;
      const ht = doc.createElement("span");
      ht.className = `${NS}-card-title`;
      ht.textContent = "📊 Insert Taxonomy Card";
      head.appendChild(ht);

      const tBtn = doc.createElement("button");
      tBtn.type = "button";
      tBtn.className = `${NS}-card-theme`;
      tBtn.textContent = cardThemeChoice === "light" ? "☀️ Light" : "🌙 Dark";
      tBtn.title = "Toggle visual card theme (Dark / Light)";
      tBtn.addEventListener("click", (e) => {
        stop(e);
        cardThemeChoice = cardThemeChoice === "light" ? "dark" : "light";
        renderCardPop();
      });
      head.appendChild(tBtn);
      cardPop.appendChild(head);

      const specs = [
        { kind: "summary-img", icon: "🖼️", name: "Visual Summary Card (Image)", sub: "Compact rounded card image grouped by color" },
        { kind: "summary-boxes", icon: "📝", name: "Visual Summary Boxes (HTML)", sub: "Editable colored category boxes inside note" },
        { sep: true },
        { kind: "key-img", icon: "🎨", name: "Compact Color Key Card (Image)", sub: "Visual legend of your active palette" },
        { kind: "key-table", icon: "📋", name: "Color Key Table (HTML)", sub: "Editable shortcut & semantic meaning table" },
        { sep: true },
        {
          kind: "tool-recolor",
          icon: "🔄",
          name: "Batch Recolor Note Marks…",
          sub: "Swap all highlights/text/underlines from one slot to another",
          runTool: async () => {
            const noteItem = editor?._item;
            if (!noteItem || !noteItem.isNote?.() || !guardLibraryWrite(noteItem.libraryID, { doc, what: "batch recolor" })) return;
            if (!_notetakerCore?.applyBatchRecolorToText || !doc?.body) return;

            const existingDlg = doc.getElementById(`${NS}-batch-recolor-backdrop`);
            if (existingDlg) existingDlg.remove();

            const isDarkDlg = Boolean(
              doc.documentElement?.getAttribute("data-color-scheme") === "dark" ||
                win?.matchMedia?.("(prefers-color-scheme: dark)")?.matches
            );
            const slots = [];
            for (let s = 1; s <= 9; s++) {
              slots.push(slotInfo(String(s)));
            }
            let fromSlot = "1";
            let toSlot = "2";
            const targets = { highlight: true, text: true, underline: true, subcode: true };

            const backdrop = doc.createElement("div");
            backdrop.id = `${NS}-batch-recolor-backdrop`;
            backdrop.style.cssText = [
              "position:fixed",
              "inset:0",
              "z-index:2147483640",
              "display:flex",
              "align-items:center",
              "justify-content:center",
              "padding:14px",
              "background:rgba(2,6,23,0.58)",
              "backdrop-filter:blur(4px)",
            ].join(";");

            const modal = doc.createElement("div");
            modal.setAttribute("role", "dialog");
            modal.setAttribute("aria-modal", "true");
            modal.setAttribute("aria-label", "Batch Recolor Note Marks");
            modal.style.cssText = [
              "width:min(440px, 95vw)",
              "box-sizing:border-box",
              "padding:14px 15px",
              "border-radius:11px",
              `border:1px solid ${isDarkDlg ? "rgba(148,163,184,0.3)" : "#cbd5e1"}`,
              `background:${isDarkDlg ? "#0f172a" : "#ffffff"}`,
              `color:${isDarkDlg ? "#f1f5f9" : "#0f172a"}`,
              "box-shadow:0 18px 42px rgba(2,6,23,0.48)",
              "font-family:system-ui,-apple-system,Segoe UI,Roboto,sans-serif",
              "font-size:12px",
              "display:flex",
              "flex-direction:column",
              "gap:10px",
            ].join(";");

            const closeDlg = () => {
              try { win.removeEventListener("keydown", onEsc, true); } catch (_) {}
              try { backdrop.remove(); } catch (_) {}
            };
            const onEsc = (ev) => {
              if (ev.key === "Escape") {
                ev.preventDefault();
                ev.stopPropagation();
                closeDlg();
              }
            };
            win.addEventListener("keydown", onEsc, true);
            backdrop.addEventListener("click", (ev) => {
              if (ev.target === backdrop) closeDlg();
            });

            const paintModal = () => {
              while (modal.firstChild) modal.firstChild.remove();
              const topRow = doc.createElement("div");
              topRow.style.cssText = "display:flex;align-items:center;justify-content:space-between;gap:8px;";
              const ttl = doc.createElement("div");
              ttl.style.cssText = "font-size:13px;font-weight:750;";
              ttl.textContent = "🔄 Batch Recolor Note Marks";
              const topActs = doc.createElement("div");
              topActs.style.cssText = "display:inline-flex;align-items:center;gap:6px;";
              const pgzRef = (win && win.AporiaPipelineGuideZotero) || (typeof AporiaPipelineGuideZotero !== "undefined" ? AporiaPipelineGuideZotero : null);
              if (pgzRef && typeof pgzRef.openStudioGuideDialog === "function") {
                const hBtn = doc.createElement("button");
                hBtn.type = "button";
                hBtn.textContent = "?";
                hBtn.title = "Open WCAG Contrast Auditor & Batch Recolor Visual Guide";
                hBtn.setAttribute("aria-label", "Open WCAG Contrast Auditor & Batch Recolor Visual Guide");
                hBtn.style.cssText = `appearance:none;border:1px solid ${isDarkDlg ? "rgba(167,139,250,0.45)" : "#c4b5fd"};background:${isDarkDlg ? "rgba(139,92,246,0.16)" : "#f5f3ff"};color:${isDarkDlg ? "#c4b5fd" : "#6d28d9"};border-radius:6px;width:24px;height:24px;cursor:pointer;font-size:12px;font-weight:800;line-height:1;`;
                hBtn.addEventListener("click", () => {
                  pgzRef.openStudioGuideDialog(doc, "taxonomy-notetaker", { initialTab: "wcag-recolor" });
                });
                topActs.appendChild(hBtn);
              }
              const xBtn = doc.createElement("button");
              xBtn.type = "button";
              xBtn.textContent = "×";
              xBtn.style.cssText = `appearance:none;border:1px solid ${isDarkDlg ? "rgba(148,163,184,0.3)" : "#cbd5e1"};background:transparent;color:inherit;border-radius:6px;width:24px;height:24px;cursor:pointer;font-size:14px;line-height:1;`;
              xBtn.addEventListener("click", closeDlg);
              topActs.appendChild(xBtn);
              topRow.append(ttl, topActs);
              modal.appendChild(topRow);

              const makeSlotGrid = (headingText, activeVal, onPick) => {
                const sec = doc.createElement("div");
                sec.style.cssText = "display:flex;flex-direction:column;gap:5px;";
                const lbl = doc.createElement("div");
                lbl.style.cssText = "font-size:10.5px;font-weight:700;text-transform:uppercase;letter-spacing:0.05em;opacity:0.78;";
                lbl.textContent = headingText;
                sec.appendChild(lbl);
                const grid = doc.createElement("div");
                grid.style.cssText = "display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:5px;";
                for (const sl of slots) {
                  const isSel = String(sl.slot) === String(activeVal);
                  const sb = doc.createElement("button");
                  sb.type = "button";
                  sb.setAttribute("aria-pressed", isSel ? "true" : "false");
                  sb.style.cssText = [
                    "appearance:none",
                    "display:flex",
                    "align-items:center",
                    "gap:5.5px",
                    "padding:5px 7px",
                    "border-radius:6.5px",
                    `border:${isSel ? `1.5px solid ${sl.hex}` : `1px solid ${isDarkDlg ? "rgba(148,163,184,0.26)" : "#cbd5e1"}`}`,
                    `background:${isSel ? (isDarkDlg ? "rgba(56,189,248,0.14)" : "#f1f5f9") : (isDarkDlg ? "rgba(15,23,42,0.7)" : "#f8fafc")}`,
                    "color:inherit",
                    "font-size:11px",
                    "font-weight:650",
                    "cursor:pointer",
                    "min-width:0",
                    "text-align:left",
                  ].join(";");
                  const dot = doc.createElement("span");
                  dot.style.cssText = `width:10px;height:10px;border-radius:999px;flex:0 0 10px;background:${sl.hex};border:1px solid rgba(0,0,0,0.28);`;
                  const txt = doc.createElement("span");
                  txt.style.cssText = "overflow:hidden;text-overflow:ellipsis;white-space:nowrap;";
                  txt.textContent = `${sl.slot} · ${sl.name}`;
                  sb.title = `Slot ${sl.slot}: ${sl.name} (${sl.hex})`;
                  sb.append(dot, txt);
                  sb.addEventListener("click", () => {
                    onPick(String(sl.slot));
                    paintModal();
                  });
                  grid.appendChild(sb);
                }
                sec.appendChild(grid);
                return sec;
              };

              modal.appendChild(makeSlotGrid("1. Source Slot (From)", fromSlot, (v) => { fromSlot = v; }));
              modal.appendChild(makeSlotGrid("2. Target Slot (To)", toSlot, (v) => { toSlot = v; }));

              const tRow = doc.createElement("div");
              tRow.style.cssText = "display:flex;flex-wrap:wrap;gap:8px;padding-top:2px;";
              for (const [tKey, tName] of [
                ["highlight", "Highlights"],
                ["text", "Colored Text"],
                ["underline", "Underlines"],
                ["subcode", "Subcodes"],
              ]) {
                const lab = doc.createElement("label");
                lab.style.cssText = "display:inline-flex;align-items:center;gap:4px;font-size:11px;cursor:pointer;";
                const cb = doc.createElement("input");
                cb.type = "checkbox";
                cb.checked = Boolean(targets[tKey]);
                cb.addEventListener("change", () => {
                  targets[tKey] = Boolean(cb.checked);
                  paintModal();
                });
                const spn = doc.createElement("span");
                spn.textContent = tName;
                lab.append(cb, spn);
                tRow.appendChild(lab);
              }
              modal.appendChild(tRow);

              const sFrom = slotInfo(fromSlot);
              const sTo = slotInfo(toSlot);
              const anyTarget = targets.highlight || targets.text || targets.underline || targets.subcode;
              const canApply = Boolean(sFrom?.hex && sTo?.hex && sFrom.hex !== sTo.hex && anyTarget);

              const foot = doc.createElement("div");
              foot.style.cssText = "display:flex;align-items:center;justify-content:space-between;gap:8px;padding-top:4px;";
              const previewTxt = doc.createElement("span");
              previewTxt.style.cssText = "font-size:11px;opacity:0.8;";
              previewTxt.textContent = sFrom.hex === sTo.hex
                ? "Pick two different color slots."
                : `Slot ${sFrom.slot} (${sFrom.name}) → Slot ${sTo.slot} (${sTo.name})`;
              const btnBox = doc.createElement("div");
              btnBox.style.cssText = "display:inline-flex;gap:6px;";
              const cancelB = doc.createElement("button");
              cancelB.type = "button";
              cancelB.textContent = "Cancel";
              cancelB.style.cssText = `appearance:none;padding:5px 10px;border-radius:6px;border:1px solid ${isDarkDlg ? "rgba(148,163,184,0.3)" : "#cbd5e1"};background:transparent;color:inherit;font-size:11.5px;font-weight:600;cursor:pointer;`;
              cancelB.addEventListener("click", closeDlg);
              const applyB = doc.createElement("button");
              applyB.type = "button";
              applyB.textContent = "Recolor Marks";
              applyB.disabled = !canApply;
              applyB.style.cssText = `appearance:none;padding:5px 11px;border-radius:6px;border:1px solid ${canApply ? "#0ea5e9" : "rgba(148,163,184,0.3)"};background:${canApply ? "#0284c7" : "rgba(148,163,184,0.2)"};color:#ffffff;font-size:11.5px;font-weight:700;cursor:${canApply ? "pointer" : "not-allowed"};opacity:${canApply ? "1" : "0.55"};`;
              applyB.addEventListener("click", async () => {
                if (!canApply) return;
                closeDlg();
                const res = _notetakerCore.applyBatchRecolorToText(String(noteItem.getNote() || ""), {
                  mode: "recolor",
                  fromHex: sFrom.hex,
                  toHex: sTo.hex,
                  targets,
                });
                if (res && res.changed && typeof res.text === "string") {
                  noteItem.setNote(res.text);
                  await noteItem.saveTx();
                }
              });
              btnBox.append(cancelB, applyB);
              foot.append(previewTxt, btnBox);
              modal.appendChild(foot);
            };

            paintModal();
            backdrop.appendChild(modal);
            doc.body.appendChild(backdrop);
          },
        },
        {
          kind: "tool-contrast",
          icon: "♿",
          name: "WCAG Palette Contrast Audit…",
          sub: "Inspect active 9-slot palette contrast in Dark & Light themes",
          runTool: async () => {
            const audit = auditPaletteContrast();
            const sum = audit?.summary || {};
            const rows = (audit?.slots || [])
              .map((r) => {
                const dR = r.darkText && r.darkText.ratio != null ? Number(r.darkText.ratio).toFixed(2) : (r.darkRatio || "?");
                const lR = r.lightText && r.lightText.ratio != null ? Number(r.lightText.ratio).toFixed(2) : (r.lightRatio || "?");
                const dG = r.darkText && r.darkText.grade ? ` (${r.darkText.grade})` : "";
                const lG = r.lightText && r.lightText.grade ? ` (${r.lightText.grade})` : "";
                return `Slot ${r.num} (${r.name} ${r.hex}): Dark ${dR}:1${dG} · Light ${lR}:1${lG}`;
              })
              .join("\n");
            Services.prompt.alert(
              win,
              "WCAG 2.1 AA Palette Contrast Audit",
              `Enabled slots: ${sum.enabledCount || 0} · Dark AA Pass: ${sum.darkTextPassAA || 0} · Light AA Pass: ${sum.lightTextPassAA || 0}\n\n${rows}`
            );
          },
        },
      ];
      for (const sp of specs) {
        if (sp.sep) {
          const sepEl = doc.createElement("div");
          sepEl.className = `${NS}-fmt-sep`;
          cardPop.appendChild(sepEl);
          continue;
        }
        const btn = doc.createElement("button");
        btn.type = "button";
        btn.className = `${NS}-card-item`;
        const ic = doc.createElement("span");
        ic.className = `${NS}-card-ic`;
        ic.textContent = sp.icon;
        const copy = doc.createElement("span");
        copy.className = `${NS}-card-copy`;
        const nm = doc.createElement("span");
        nm.className = `${NS}-card-name`;
        nm.textContent = sp.name;
        const sb = doc.createElement("span");
        sb.className = `${NS}-card-sub`;
        sb.textContent = sp.sub;
        copy.append(nm, sb);
        btn.append(ic, copy);
        btn.addEventListener("click", async (e) => {
          stop(e);
          const pickedTheme = cardThemeChoice;
          hide();
          if (typeof sp.runTool === "function") {
            await sp.runTool();
            return;
          }
          await insertTaxonomyCardInEditor(editor, sp.kind, { theme: pickedTheme });
        });
        cardPop.appendChild(btn);
      }
    };

    const toggleCardPop = (anchorBtn) => {
      if (cardPop.classList.contains(`${NS}-visible`)) {
        hideCardPop();
        return;
      }
      hideFmt();
      renderCardPop();
      cardPop.classList.add(`${NS}-visible`);
      anchorBtn.classList.add(`${NS}-active`);
      const br = anchorBtn.getBoundingClientRect();
      const pw = cardPop.offsetWidth || 266;
      const ph = cardPop.offsetHeight || 226;
      const left = Math.min(Math.max(4, br.left + br.width / 2 - pw / 2), Math.max(4, win.innerWidth - pw - 4));
      let top = br.bottom + 6;
      if (top + ph > win.innerHeight - 4) top = Math.max(4, br.top - ph - 6);
      cardPop.style.left = `${Math.round(left)}px`;
      cardPop.style.top = `${Math.round(top)}px`;
    };

    const renderFmtMenu = () => {
      while (fmtPop.firstChild) fmtPop.firstChild.remove();
      const core = getCore(editor);
      const menu = core?.pluginState?.menu;
      if (!menu) return;

      const makeInlineRow = (specs) => {
        const row = doc.createElement("div");
        row.className = `${NS}-fmt-row`;
        for (const sp of specs) {
          const b = doc.createElement("button");
          b.type = "button";
          b.className = `${NS}-fmt-btn` + (menu[sp.key]?.isActive ? ` ${NS}-active` : "");
          b.title = sp.title;
          if (sp.style) b.style.cssText = sp.style;
          b.textContent = sp.text;
          b.addEventListener("click", (e) => {
            stop(e);
            try {
              menu[sp.key]?.run?.();
            } catch (err) {
              logError(err);
            }
            renderFmtMenu();
          });
          row.appendChild(b);
        }
        return row;
      };

      fmtPop.appendChild(
        makeInlineRow([
          { key: "strong", text: "B", title: "Bold", style: "font-weight:800" },
          { key: "em", text: "I", title: "Italic", style: "font-style:italic;font-family:Georgia,serif" },
          { key: "underline", text: "U", title: "Underline", style: "text-decoration:underline" },
          { key: "strike", text: "S", title: "Strikethrough", style: "text-decoration:line-through" },
        ])
      );
      fmtPop.appendChild(
        makeInlineRow([
          { key: "subscript", text: "X₂", title: "Subscript" },
          { key: "superscript", text: "X²", title: "Superscript" },
          { key: "code", text: "</>", title: "Inline Monospace / Code", style: "font-family:monospace;font-size:11.5px" },
        ])
      );

      const sep = doc.createElement("div");
      sep.className = `${NS}-fmt-sep`;
      fmtPop.appendChild(sep);

      const taskActive = !!(core?.view && getTaskItemInfo(core.view.state)?.markerMatch);
      const blocks = [
        { key: "heading1", label: "Heading 1", style: "font-size:15px;font-weight:700" },
        { key: "heading2", label: "Heading 2", style: "font-size:13.5px;font-weight:700" },
        { key: "heading3", label: "Heading 3", style: "font-size:12.5px;font-weight:700" },
        { key: "paragraph", label: "Paragraph" },
        { key: "codeBlock", label: "Monospaced", style: "font-family:monospace" },
        { key: "bulletList", label: "• Bulleted List" },
        { key: "__todoList", label: "☑ To-do List", active: taskActive, run: () => toggleTaskList(editor) },
        { key: "orderedList", label: "1. Numbered List" },
        { key: "blockquote", label: "│ Block Quote" },
        { key: "math_display", label: "𝑓 Math Block" },
      ];

      for (const blk of blocks) {
        const isAct = blk.key === "__todoList" ? blk.active : !!menu[blk.key]?.isActive;
        const btn = doc.createElement("button");
        btn.type = "button";
        btn.className = `${NS}-fmt-item`;
        const chk = doc.createElement("span");
        chk.className = `${NS}-fmt-check`;
        chk.textContent = isAct ? "✓" : "";
        const lbl = doc.createElement("span");
        lbl.textContent = blk.label;
        if (blk.style) lbl.style.cssText = blk.style;
        btn.append(chk, lbl);
        btn.addEventListener("click", (e) => {
          stop(e);
          try {
            if (blk.run) blk.run();
            else menu[blk.key]?.run?.();
          } catch (err) {
            logError(err);
          }
          hideFmt();
        });
        fmtPop.appendChild(btn);
      }

      if (fontPop && typeof fontPop.toggle === "function") {
        const sepFont = doc.createElement("div");
        sepFont.className = `${NS}-fmt-sep`;
        fmtPop.appendChild(sepFont);
        const fBtn = doc.createElement("button");
        fBtn.type = "button";
        fBtn.className = `${NS}-fmt-item`;
        const fChk = doc.createElement("span");
        fChk.className = `${NS}-fmt-check`;
        fChk.textContent = "🔤";
        const fLbl = doc.createElement("span");
        fLbl.textContent = "Note Font ▸";
        fBtn.append(fChk, fLbl);
        fBtn.addEventListener("click", (e) => {
          stop(e);
          const anchor = bar.querySelector(`.${NS}-aa-btn`) || bar;
          hideFmt();
          fontPop.toggle(anchor);
        });
        fmtPop.appendChild(fBtn);
      }

      if (menu.clearFormatting) {
        const sep2 = doc.createElement("div");
        sep2.className = `${NS}-fmt-sep`;
        fmtPop.appendChild(sep2);
        const clr = doc.createElement("button");
        clr.type = "button";
        clr.className = `${NS}-fmt-item`;
        const chk = doc.createElement("span");
        chk.className = `${NS}-fmt-check`;
        const lbl = doc.createElement("span");
        lbl.textContent = "Clear Formatting";
        clr.append(chk, lbl);
        clr.addEventListener("click", (e) => {
          stop(e);
          try {
            menu.clearFormatting.run();
          } catch (err) {
            logError(err);
          }
          hideFmt();
        });
        fmtPop.appendChild(clr);
      }
    };

    const toggleFmtMenu = (anchorBtn) => {
      if (fmtPop.classList.contains(`${NS}-visible`)) {
        hideFmt();
        return;
      }
      hideCardPop();
      renderFmtMenu();
      fmtPop.classList.add(`${NS}-visible`);
      anchorBtn.classList.add(`${NS}-active`);
      const br = anchorBtn.getBoundingClientRect();
      const pw = fmtPop.offsetWidth || 192;
      const ph = fmtPop.offsetHeight || 280;
      let left = Math.min(Math.max(4, br.left), Math.max(4, win.innerWidth - pw - 4));
      let top = br.bottom + 6;
      if (top + ph > win.innerHeight - 4) top = Math.max(4, br.top - ph - 6);
      fmtPop.style.left = `${Math.round(left)}px`;
      fmtPop.style.top = `${Math.round(top)}px`;
    };

    const getMode = () => {
      const m = getPref("bar.mode");
      return m === "background" ? "bg" : m === "underline" ? "underline" : "text";
    };

    const render = () => {
      while (bar.firstChild) bar.firstChild.remove();
      const enabledModes = getEnabledBarModes();
      const rawMode = getMode();
      const mode = enabledModes.length === 0 ? null : enabledModes.includes(rawMode) ? rawMode : enabledModes[0];
      if (mode && mode !== rawMode) {
        setPref("bar.mode", mode === "bg" ? "background" : mode);
      }
      const showDigits = !!getPref("bar.showDigits");
      let hasLeftContent = false;

      // Segmented mode switcher: shown ONLY when >= 2 modes are enabled!
      if (enabledModes.length >= 2) {
        const modesWrap = doc.createElement("span");
        modesWrap.className = `${NS}-modes`;
        const modeSpecs = [
          { id: "text", pref: "text", label: "A", title: "Mode: Text Color" },
          { id: "bg", pref: "background", label: "🖍", title: "Mode: Background Highlight" },
          { id: "underline", pref: "underline", label: "U", title: "Mode: Colored Underline", underline: true },
        ];
        for (const ms of modeSpecs) {
          if (!enabledModes.includes(ms.id)) continue;
          const mb = doc.createElement("button");
          mb.type = "button";
          mb.className = `${NS}-mode-btn` + (mode === ms.id ? ` ${NS}-active` : "");
          mb.textContent = ms.label;
          if (ms.underline) mb.style.textDecoration = "underline";
          mb.title = ms.title;
          mb.setAttribute("data-mode", ms.pref);
          mb.addEventListener("click", (e) => {
            stop(e);
            setPref("bar.mode", ms.pref);
            render();
          });
          modesWrap.appendChild(mb);
        }
        bar.appendChild(modesWrap);
        hasLeftContent = true;
      }

      if (mode) {
        const visNum = visibleNumericSlots();
        const showSoft = mode === "text" && isSlotEnabled("soft");
        const slots = showSoft ? [...visNum, "soft"] : visNum;
        for (const s of slots) {
          if (s === "soft" && visNum.length > 0) {
            const sep = doc.createElement("span");
            sep.className = `${NS}-sep`;
            bar.appendChild(sep);
          }
          const info = slotInfo(s);
          const dot = doc.createElement("button");
          dot.type = "button";
          dot.className =
            `${NS}-dot` +
            (mode === "bg" ? ` ${NS}-bgmode` : mode === "underline" ? ` ${NS}-umode` : "");
          if (mode === "bg") {
            dot.style.background = bgColor(info.hex);
            dot.style.borderColor = info.hex;
          } else if (mode === "underline") {
            dot.style.textDecorationColor = info.hex;
            dot.style.borderBottom = `2.5px solid ${info.hex}`;
            dot.textContent = showDigits ? s : "A";
          } else {
            dot.style.background = info.hex;
          }
          if (mode !== "underline" && showDigits && s !== "soft") {
            dot.textContent = s;
            dot.style.color = luminance(info.hex) > 0.45 ? "#1b1b1b" : "#ffffff";
          }
          const sc = shortcutFor(mode, s);
          const modeTag = mode === "bg" ? " [Highlight]" : mode === "underline" ? " [Underline]" : "";
          dot.title = `${info.name}${modeTag} — ${info.label}${sc ? `  (${sc})` : ""}`;
          dot.setAttribute("aria-label", dot.title);
          dot.setAttribute("data-slot", String(s));
          dot.addEventListener("click", (e) => {
            stop(e);
            runAction(editor, { kind: mode, slot: s });
            scheduleUpdate();
          });
          bar.appendChild(dot);
          hasLeftContent = true;
        }
      }

      const showFmt = getPref("bar.showFormatMenu") !== false;
      const showSub = getPref("bar.showSubcodeButton") !== false;
      const showClr = getPref("bar.showClearButton") !== false;
      const showCard = getPref("bar.showCardButton") !== false;
      const showPron = getPref("bar.showPronounce") !== false;
      const dockMode = _notetakerCore?.normalizeDockMode ? _notetakerCore.normalizeDockMode(getPref("bar.dockMode")) : "floating";
      const isDocked = dockMode !== "floating";
      const railCollapsed = isDocked && getPref("bar.railCollapsed") === true;
      bar.classList.toggle(`${NS}-rail-left`, dockMode === "rail-left");
      bar.classList.toggle(`${NS}-rail-right`, dockMode === "rail-right");
      bar.classList.toggle(`${NS}-rail-collapsed`, railCollapsed);
      if (doc.body) {
        doc.body.classList.toggle(`${NS}-body-rail-left`, dockMode === "rail-left");
        doc.body.classList.toggle(`${NS}-body-rail-right`, dockMode === "rail-right");
        doc.body.classList.toggle(`${NS}-body-rail-collapsed`, railCollapsed);
      }
      if (isDocked) {
        const colBtn = doc.createElement("button");
        colBtn.type = "button";
        colBtn.className = `${NS}-tool ${NS}-collapse-btn`;
        colBtn.textContent = dockMode === "rail-left" ? (railCollapsed ? "▸" : "◂") : (railCollapsed ? "◂" : "▸");
        colBtn.title = railCollapsed ? "Expand vertical edge rail" : "Collapse vertical edge rail";
        colBtn.addEventListener("click", (e) => {
          stop(e);
          setPref("bar.railCollapsed", !railCollapsed);
          render();
          applyDockPosition();
        });
        bar.appendChild(colBtn);
        if (railCollapsed) return true;
      }
      const hasTools = showFmt || showSub || showClr || showCard || showPron;

      if (hasTools && hasLeftContent) {
        const sep2 = doc.createElement("span");
        sep2.className = `${NS}-sep`;
        bar.appendChild(sep2);
      }

      // Aa Text Formatting dropdown button
      if (showFmt) {
        const aaBtn = doc.createElement("button");
        aaBtn.type = "button";
        aaBtn.className = `${NS}-tool ${NS}-aa-btn`;
        aaBtn.textContent = "Aa";
        aaBtn.title = "Format Text (Bold, Italic, Headings, Lists, Math…)";
        aaBtn.addEventListener("click", (e) => {
          stop(e);
          toggleFmtMenu(aaBtn);
        });
        bar.appendChild(aaBtn);
      }

      // Hierarchical #subcode chip button
      if (showSub) {
        const subBtn = doc.createElement("button");
        subBtn.type = "button";
        subBtn.className = `${NS}-tool ${NS}-subcode-btn`;
        subBtn.textContent = "#";
        subBtn.title = "Insert Hierarchical #subcode Chip";
        subBtn.addEventListener("click", async (e) => {
          stop(e);
          const input = { value: "" };
          const ok = Services.prompt.prompt(
            win,
            "Insert Hierarchical #subcode Chip",
            "Enter nested code path (e.g. theory/authenticity/adjuvant):",
            input,
            null,
            {}
          );
          if (!ok || !String(input.value || "").trim()) return;
          const activeSlot = slotInfo(visibleNumericSlots()[0] || "1");
          await insertSubcodeChip(editor, input.value, activeSlot, win);
          scheduleUpdate();
        });
        bar.appendChild(subBtn);
      }

      // Clear color / highlight / underline
      if (showClr) {
        const clear = doc.createElement("button");
        clear.type = "button";
        clear.className = `${NS}-tool ${NS}-clear-btn`;
        clear.textContent = "🧹";
        clear.title = "Clear text color, highlight & colored underline  (Alt+0)";
        clear.addEventListener("click", (e) => {
          stop(e);
          runAction(editor, { clear: "all" });
          scheduleUpdate();
        });
        bar.appendChild(clear);
      }

      // Insert Taxonomy Card popover button
      if (showCard) {
        const cardBtn = doc.createElement("button");
        cardBtn.type = "button";
        cardBtn.className = `${NS}-tool ${NS}-card-btn`;
        cardBtn.textContent = "📊";
        cardBtn.title = "Insert Taxonomy Card (Compact Visual Summary / Color Key Image or Boxes)";
        cardBtn.addEventListener("click", (e) => {
          stop(e);
          toggleCardPop(cardBtn);
        });
        bar.appendChild(cardBtn);
      }

      // Studio Audio Pronunciation button
      if (showPron) {
        const pron = doc.createElement("button");
        pron.type = "button";
        pron.className = `${NS}-tool ${NS}-pron-btn`;
        pron.textContent = "🔊";
        pron.title = "Pronounce selected word or phrase (Studio Audio)";
        pron.addEventListener("click", (e) => {
          stop(e);
          const selText = win.getSelection()?.toString()?.trim() || "";
          if (selText) pronounceText(selText, pron, win);
        });
        bar.appendChild(pron);
      }

      // Organon Workflow Capture Cart button (1-click redacted screenshot capture inside Zotero Reader / Note Editor)
      const mainWinRef = Zotero.getMainWindow?.() || win;
      const editorChromeWin = win?.browsingContext?.topChromeWindow || win?.top || mainWinRef;
      const pgzBar =
        Zotero?.AporiaPipelineGuideZotero ||
        editorChromeWin?.AporiaPipelineGuideZotero ||
        mainWinRef?.AporiaPipelineGuideZotero ||
        win?.AporiaPipelineGuideZotero ||
        null;
      if (pgzBar && typeof pgzBar.openZoteroCaptureCartDrawer === "function") {
        const hostDoc = editorChromeWin?.document || mainWinRef?.document || doc;
        if (typeof pgzBar.bindF4DoctorShortcut === "function") {
          pgzBar.bindF4DoctorShortcut(win, hostDoc, {
            cssUri: rootURI + "content/pipeline-guide-zotero.css",
            stageId: "l1",
            sourcePluginId: "zotero-taxonomy-notetaker@asstrole",
            sourcePluginName: "Taxonomy Note-Taker (Zotero)",
          });
        }
        const cartTool = doc.createElement("button");
        cartTool.type = "button";
        cartTool.className = `${NS}-tool ${NS}-cart-btn`;
        const st = typeof pgzBar.getZoteroCaptureCartStore === "function" ? pgzBar.getZoteroCaptureCartStore(mainWinRef) : null;
        const cnt = st && Array.isArray(st.items) ? st.items.length : 0;
        cartTool.textContent = cnt > 0 ? `🛒${cnt}` : "🛒";
        cartTool.title = `Organon Capture Cart (${cnt}/12) — Capture & redact Zotero Reader / Note screenshots`;
        cartTool.addEventListener("click", (e) => {
          stop(e);
          pgzBar.openZoteroCaptureCartDrawer(hostDoc, {
            toggle: true,
            cssUri: rootURI + "content/pipeline-guide-zotero.css",
            stageId: "l1",
            sourcePluginId: "zotero-taxonomy-notetaker@asstrole",
            sourcePluginName: "Taxonomy Note-Taker (Zotero)",
          });
        });
        bar.appendChild(cartTool);
      }

      // Dock mode cycle toggle (Floating / Left Edge Rail / Right Edge Rail)
      const dockBtn = doc.createElement("button");
      dockBtn.type = "button";
      dockBtn.className = `${NS}-tool ${NS}-dock-btn`;
      dockBtn.textContent = dockMode === "rail-left" ? "⫥" : dockMode === "rail-right" ? "⊡" : "⫤";
      dockBtn.title =
        dockMode === "rail-left"
          ? "Move to Right Vertical Edge Rail"
          : dockMode === "rail-right"
          ? "Return to Floating Palette"
          : "Dock as Vertical Edge Rail";
      dockBtn.addEventListener("click", (e) => {
        stop(e);
        cycleDockMode();
      });
      bar.appendChild(dockBtn);

      return bar.childNodes.length > 0;
    };

    const applyDockPosition = () => {
      const dm = _notetakerCore?.normalizeDockMode ? _notetakerCore.normalizeDockMode(getPref("bar.dockMode")) : "floating";
      if (dm === "floating") {
        if (doc.body) {
          doc.body.classList.remove(`${NS}-body-rail-left`, `${NS}-body-rail-right`, `${NS}-body-rail-collapsed`);
        }
        return false;
      }
      if (!rendered) {
        rendered = true;
        if (!render()) return false;
      }
      const isCol = getPref("bar.railCollapsed") === true;
      bar.style.top = "";
      bar.style.left = "";
      bar.style.right = "";
      bar.classList.add(`${NS}-visible`);
      bar.classList.toggle(`${NS}-rail-left`, dm === "rail-left");
      bar.classList.toggle(`${NS}-rail-right`, dm === "rail-right");
      bar.classList.toggle(`${NS}-rail-collapsed`, isCol);
      if (doc.body) {
        doc.body.classList.toggle(`${NS}-body-rail-left`, dm === "rail-left");
        doc.body.classList.toggle(`${NS}-body-rail-right`, dm === "rail-right");
        doc.body.classList.toggle(`${NS}-body-rail-collapsed`, isCol);
      }
      aaOrb.classList.remove(`${NS}-visible`);
      return true;
    };

    let mouseDown = false;
    let raf = 0;
    let rendered = false;
    let aiBusy = false;
    let aiExpanded = false;
    let aiToastActive = false;
    let aiToastTimer = 0;
    let aiPreviewFadeTimer = 0;
    let aiPreviewHideTimer = 0;
    let lastAnchorRect = null;

    const clearAiPreviewTimers = () => {
      if (aiPreviewFadeTimer) { win.clearTimeout(aiPreviewFadeTimer); aiPreviewFadeTimer = 0; }
      if (aiPreviewHideTimer) { win.clearTimeout(aiPreviewHideTimer); aiPreviewHideTimer = 0; }
    };

    const hideAiPreview = () => {
      clearAiPreviewTimers();
      aiPreview.classList.remove(`${NS}-visible`, `${NS}-fading`);
      aiBar.querySelector(`.${NS}-ai-eye`)?.classList.remove(`${NS}-eye-open`);
    };

    const scheduleAiPreviewFade = (ms = 7000) => {
      clearAiPreviewTimers();
      if (!ms || ms <= 0 || !aiPreview.classList.contains(`${NS}-visible`)) return;
      aiPreviewFadeTimer = win.setTimeout(() => {
        if (isDead(win)) return;
        aiPreview.classList.add(`${NS}-fading`);
        aiPreviewHideTimer = win.setTimeout(() => {
          if (!isDead(win)) hideAiPreview();
        }, 360);
      }, ms);
    };

    const pauseAiPreviewFade = () => {
      clearAiPreviewTimers();
      aiPreview.classList.remove(`${NS}-fading`);
    };

    aiPreview.addEventListener("mouseenter", pauseAiPreviewFade);
    aiPreview.addEventListener("mouseleave", () => scheduleAiPreviewFade(3500));
    aiBar.addEventListener("mouseenter", pauseAiPreviewFade);
    aiBar.addEventListener("mouseleave", () => {
      if (aiPreview.classList.contains(`${NS}-visible`)) scheduleAiPreviewFade(4000);
    });

    const hideAiBar = ({ force = false } = {}) => {
      if ((aiBusy || aiToastActive) && !force) return;
      if (aiToastTimer) { win.clearTimeout(aiToastTimer); aiToastTimer = 0; }
      aiToastActive = false;
      aiBar.classList.remove(`${NS}-visible`, `${NS}-ai-done`, `${NS}-ai-warn`);
      hideAiPreview();
    };

    const getEditorMinTop = () => {
      const core = doc.querySelector(".editor-core");
      return core ? Math.max(4, core.getBoundingClientRect().top + 4) : 4;
    };

    const positionAiBar = (anchorRect) => {
      const r = anchorRect || lastAnchorRect;
      const bw = aiBar.offsetWidth || 300;
      const bh = aiBar.offsetHeight || 34;
      const minTop = getEditorMinTop();
      const maxBottom = win.innerHeight - 10;
      const isTallOrAll =
        r &&
        r.top < minTop + 34 &&
        (r.bottom > maxBottom - 44 || r.height > (maxBottom - minTop) * 0.65);

      const cx = !r || isTallOrAll ? win.innerWidth / 2 - bw / 2 : r.left + r.width / 2 - bw / 2;
      const left = Math.max(4, Math.min(win.innerWidth - bw - 4, cx));
      let top = !r || isTallOrAll ? maxBottom - bh - 4 : r.bottom + 8;
      if (top + bh > maxBottom) top = maxBottom - bh - 4;
      if (top < minTop) top = minTop + 4;

      // Hard zero-overlap invariant against the manual floating palette bar
      if (bar.classList.contains(`${NS}-visible`)) {
        const mr = bar.getBoundingClientRect();
        if (top < mr.bottom + 6 && top + bh > mr.top - 6) {
          if (mr.bottom + 8 + bh <= maxBottom) top = mr.bottom + 8;
          else top = Math.max(minTop, mr.top - bh - 8);
        }
      }
      aiBar.style.left = `${Math.round(left)}px`;
      aiBar.style.top = `${Math.round(top)}px`;
    };

    const showAiStatusPill = (message, { warn = true, ms = 4800 } = {}) => {
      hideAiBar({ force: true });
      aiToastActive = true;
      aiBar.classList.add(`${NS}-visible`, warn ? `${NS}-ai-warn` : `${NS}-ai-done`);
      while (aiBar.firstChild) aiBar.firstChild.remove();
      const lbl = doc.createElement("span");
      lbl.className = `${NS}-ai-status`;
      lbl.textContent = message;
      aiBar.appendChild(lbl);
      const xBtn = doc.createElement("button");
      xBtn.type = "button";
      xBtn.className = `${NS}-ai-x`;
      xBtn.textContent = "×";
      xBtn.addEventListener("click", (e) => { stop(e); hideAiBar({ force: true }); });
      aiBar.appendChild(xBtn);
      positionAiBar(lastAnchorRect);
      aiToastTimer = win.setTimeout(() => {
        if (!isDead(win)) hideAiBar({ force: true });
      }, ms);
    };

    const positionAiPreview = () => {
      if (!aiPreview.classList.contains(`${NS}-visible`)) return;
      const br = aiBar.getBoundingClientRect();
      const pw = aiPreview.offsetWidth || 368;
      const ph = aiPreview.offsetHeight || 96;
      const left = Math.max(4, Math.min(win.innerWidth - pw - 4, br.left + br.width / 2 - pw / 2));
      let top = br.bottom + 6;
      if (top + ph > win.innerHeight - 4) top = Math.max(4, br.top - ph - 6);
      aiPreview.style.left = `${Math.round(left)}px`;
      aiPreview.style.top = `${Math.round(top)}px`;
    };

    const showAiStylePreview = ({ autoFadeMs = 7000 } = {}) => {
      clearAiPreviewTimers();
      while (aiPreview.firstChild) aiPreview.firstChild.remove();
      const style = String(getPref("ai.style") || "layered");
      const layeredMode = String(getPref("ai.layeredMode") || "same-color");
      const density = String(getPref("ai.density") || "balanced");
      const vis = visibleNumericSlots().map((n) => Object.assign({ num: n }, slotInfo(n)));
      const slotA = vis[0] || Object.assign({ num: "1" }, slotInfo("1"));
      const slotB = vis[3] || vis[1] || Object.assign({ num: "5" }, slotInfo("5"));
      const slotC = vis[2] || vis[1] || Object.assign({ num: "3" }, slotInfo("3"));
      const hexRgba = (hex, a) => {
        const rgb = hexToRgbTuple(hex) || [255, 212, 0];
        return `rgba(${rgb[0]}, ${rgb[1]}, ${rgb[2]}, ${a})`;
      };

      const head = doc.createElement("div");
      head.className = `${NS}-prev-head`;
      const kicker = doc.createElement("span");
      kicker.className = `${NS}-prev-kicker`;
      const modeDesc =
        style === "layered"
          ? layeredMode === "cross-code"
            ? `✨ Layered · ⇄ Cross-Code · ${density}`
            : `✨ Layered · == Same-Color · ${density}`
          : `${style === "highlight" ? "🖍️ Highlight" : style === "text" ? "🎨 Text Color" : "🖊️ Underline"} · ${density}`;
      kicker.textContent = `Style Sample — ${modeDesc}`;
      head.appendChild(kicker);
      const xBtn = doc.createElement("button");
      xBtn.type = "button";
      xBtn.className = `${NS}-ai-x`;
      xBtn.textContent = "×";
      xBtn.title = "Hide sample preview";
      xBtn.addEventListener("click", (e) => { stop(e); hideAiPreview(); });
      head.appendChild(xBtn);
      aiPreview.appendChild(head);

      const body = doc.createElement("div");
      body.className = `${NS}-prev-body`;
      const mkSpan = (parent, txt, slot, role) => {
        const sp = doc.createElement("span");
        sp.textContent = txt;
        if (role === "hl" || role === "layered-base") {
          sp.className = `${NS}-prev-hl`;
          sp.style.backgroundColor = hexRgba(slot.hex, 0.28);
        } else if (role === "text") {
          sp.style.color = slot.hex;
          sp.style.fontWeight = "500";
        } else if (role === "ul") {
          sp.className = `${NS}-prev-ul`;
          sp.style.borderBottom = `2px solid ${slot.hex}`;
        }
        sp.title = `${slot.name} — ${slot.label}`;
        parent.appendChild(sp);
        return sp;
      };

      body.appendChild(doc.createTextNode("In this study, "));
      if (style === "layered") {
        const outer = mkSpan(body, "", slotA, "layered-base");
        outer.appendChild(doc.createTextNode("provenance cues "));
        mkSpan(
          outer,
          layeredMode === "cross-code" ? "shape empirical trust" : "shape authenticity judgments",
          layeredMode === "cross-code" ? slotB : slotA,
          "ul"
        );
        outer.appendChild(doc.createTextNode(" across observers"));
      } else {
        mkSpan(body, "provenance cues shape authenticity judgments", slotA, style === "highlight" ? "hl" : style === "text" ? "text" : "ul");
      }

      if (density === "sparse") {
        body.appendChild(doc.createTextNode(", while qualitative field studies remain under-explored."));
      } else if (density === "balanced") {
        body.appendChild(doc.createTextNode(", while "));
        mkSpan(body, "qualitative field studies remain scarce", slotC, style === "highlight" || style === "layered" ? "hl" : style === "text" ? "text" : "ul");
        body.appendChild(doc.createTextNode(" across domains."));
      } else {
        body.appendChild(doc.createTextNode(" ("));
        mkSpan(body, "N = 240, p < .01", slotB, style === "text" ? "text" : style === "underline" ? "ul" : "hl");
        body.appendChild(doc.createTextNode("), yet "));
        mkSpan(body, "longitudinal replication remains absent", slotC, style === "highlight" || style === "layered" ? "hl" : style === "text" ? "text" : "ul");
        body.appendChild(doc.createTextNode("."));
      }
      aiPreview.appendChild(body);

      const foot = doc.createElement("div");
      foot.className = `${NS}-prev-foot`;
      const keys =
        density === "sparse" && !(style === "layered" && layeredMode === "cross-code")
          ? [slotA]
          : style === "layered" && layeredMode === "cross-code"
          ? density === "sparse" ? [slotA, slotB] : [slotA, slotB, slotC]
          : density === "thorough" ? [slotA, slotB, slotC] : [slotA, slotC];
      const seenK = new Set();
      for (const s of keys) {
        if (!s || seenK.has(s.num)) continue;
        seenK.add(s.num);
        const kEl = doc.createElement("span");
        kEl.className = `${NS}-prev-key`;
        const dEl = doc.createElement("span");
        dEl.className = `${NS}-prev-dot`;
        dEl.style.backgroundColor = s.hex;
        kEl.append(dEl, doc.createTextNode(s.name));
        foot.appendChild(kEl);
      }
      aiPreview.appendChild(foot);

      aiPreview.classList.remove(`${NS}-fading`);
      aiPreview.classList.add(`${NS}-visible`);
      aiBar.querySelector(`.${NS}-ai-eye`)?.classList.add(`${NS}-eye-open`);
      positionAiPreview();
      scheduleAiPreviewFade(autoFadeMs);
    };

    const showAiResultToast = (info) => {
      hideAiBar({ force: true });
      aiToastActive = true;
      aiBar.classList.add(`${NS}-visible`, `${NS}-ai-done`);
      while (aiBar.firstChild) aiBar.firstChild.remove();

      const sec = ((info.elapsedMs || 0) / 1000).toFixed(1);
      const lbl = doc.createElement("span");
      lbl.className = `${NS}-ai-status`;
      lbl.textContent = `✅ ${info.appliedCount} span${info.appliedCount === 1 ? "" : "s"} (${sec}s)`;
      aiBar.appendChild(lbl);

      if (info.appliedRanges?.length) {
        const undoBtn = doc.createElement("button");
        undoBtn.type = "button";
        undoBtn.className = `${NS}-ai-chip`;
        undoBtn.textContent = "↩ Undo";
        undoBtn.title = "Undo all AI highlights from this Zing (Ctrl+Z also works)";
        undoBtn.addEventListener("click", (e) => {
          stop(e);
          undoProseMirrorZingRanges(editor, info.appliedRanges);
          hideAiBar({ force: true });
        });
        aiBar.appendChild(undoBtn);

        if (info.density !== "sparse") {
          const spBtn = doc.createElement("button");
          spBtn.type = "button";
          spBtn.className = `${NS}-ai-chip`;
          spBtn.textContent = "Try Sparse";
          spBtn.title = "Undo and re-run with Sparse density (~15–25% high-signal snippets)";
          spBtn.addEventListener("click", (e) => {
            stop(e);
            undoProseMirrorZingRanges(editor, info.appliedRanges);
            setPref("ai.density", "sparse");
            executeBarZing({ selFrom: info.selFrom, selTo: info.selTo, style: info.style, layeredMode: info.layeredMode, density: "sparse" });
          });
          aiBar.appendChild(spBtn);
        }

        if (info.style === "layered") {
          const altLayer = info.layeredMode === "cross-code" ? "same-color" : "cross-code";
          const flipBtn = doc.createElement("button");
          flipBtn.type = "button";
          flipBtn.className = `${NS}-ai-chip`;
          flipBtn.textContent = altLayer === "cross-code" ? "⇄ Cross-Code" : "== Same-Color";
          flipBtn.title = `Undo and re-run Layered style with ${altLayer === "cross-code" ? "Cross-Category Dual-Coding" : "Same-Color Emphasis"}`;
          flipBtn.addEventListener("click", (e) => {
            stop(e);
            undoProseMirrorZingRanges(editor, info.appliedRanges);
            setPref("ai.layeredMode", altLayer);
            executeBarZing({ selFrom: info.selFrom, selTo: info.selTo, style: "layered", layeredMode: altLayer, density: info.density });
          });
          aiBar.appendChild(flipBtn);
        }
      }

      const xBtn = doc.createElement("button");
      xBtn.type = "button";
      xBtn.className = `${NS}-ai-x`;
      xBtn.textContent = "×";
      xBtn.addEventListener("click", (e) => { stop(e); hideAiBar({ force: true }); });
      aiBar.appendChild(xBtn);

      positionAiBar(lastAnchorRect);
      aiToastTimer = win.setTimeout(() => {
        if (!isDead(win)) hideAiBar({ force: true });
      }, 9000);
    };

    const executeBarZing = async (overrides = null) => {
      if (aiBusy) return;
      const bridge = getTriageBridge();
      if (!bridge) return;
      const core = getCore(editor);
      const state = core?.view?.state;
      if (!state) return;
      const selFrom = overrides?.selFrom != null ? overrides.selFrom : state.selection.from;
      const selTo = overrides?.selTo != null ? overrides.selTo : state.selection.to;
      const selWords = Math.max(1, (win.getSelection()?.toString()?.trim() || "").split(/\s+/).length);

      bar.classList.remove(`${NS}-visible`);
      aaOrb.classList.remove(`${NS}-visible`);
      hideFmt();
      hideAiBar({ force: true });

      let cancelled = false;
      aiBusy = true;
      aiBar.classList.add(`${NS}-visible`);
      while (aiBar.firstChild) aiBar.firstChild.remove();
      const status = bridge.getNoteCodingStatus?.();
      const txt = doc.createElement("span");
      txt.className = `${NS}-ai-status`;
      txt.textContent = `✨ Coding ${selWords} words${status?.model ? ` (${status.model})` : ""}…`;
      aiBar.appendChild(txt);
      const cancelBtn = doc.createElement("button");
      cancelBtn.type = "button";
      cancelBtn.className = `${NS}-ai-chip ${NS}-danger`;
      cancelBtn.textContent = "Cancel";
      cancelBtn.addEventListener("click", (e) => {
        stop(e);
        cancelled = true;
        aiBusy = false;
        hideAiBar({ force: true });
        showInlineNotice(doc, "AI Zing cancelled.", 1600);
      });
      aiBar.appendChild(cancelBtn);
      positionAiBar(lastAnchorRect);

      try {
        const res = await runAiZingOnEditor(editor, Object.assign({}, overrides || {}, {
          selFrom,
          selTo,
          isCancelled: () => cancelled,
        }));
        aiBusy = false;
        if (cancelled) return;
        if (!res || !res.appliedCount) {
          showAiStatusPill("⚠️ AI found 0 verifiable spans (existing manual highlights & citations untouched)", { warn: true, ms: 5000 });
          return;
        }
        showAiResultToast(res);
      } catch (err) {
        aiBusy = false;
        if (!cancelled && !/cancelled/i.test(String(err?.message || ""))) {
          showAiStatusPill(`⚠️ AI Zing failed: ${err?.message || err}`, { warn: true, ms: 5500 });
          logError(err);
        } else {
          hideAiBar({ force: true });
        }
      }
    };

    const renderAiBar = () => {
      while (aiBar.firstChild) aiBar.firstChild.remove();
      const bridge = getTriageBridge();
      if (!bridge) return false;

      if (!aiExpanded) {
        const pill = doc.createElement("button");
        pill.type = "button";
        pill.className = `${NS}-ai-zing`;
        const sp = doc.createElement("span");
        sp.className = `${NS}-sparkle-glyph`;
        sp.textContent = "✨";
        sp.addEventListener("click", (ev) => {
          if (recordSparkleClick({ editor, targetEl: aiBar })) {
            stop(ev);
          }
        });
        pill.append(sp, doc.createTextNode(" AI Zing ▾"));
        pill.title = "Open AI Semantic Highlighting controls (or rapid-click ✨ 5× for Atelier themes)";
        const expand = (e) => {
          if (e) stop(e);
          aiExpanded = true;
          renderAiBar();
          positionAiBar(lastAnchorRect);
          if (getPref("ai.showStylePreview") !== false) showAiStylePreview({ autoFadeMs: 7000 });
        };
        pill.addEventListener("click", expand);
        pill.addEventListener("mouseenter", () => expand(null));
        aiBar.appendChild(pill);
        return true;
      }

      const STYLE_CYCLE = [
        { id: "layered", label: "✨ Layered", title: "Layered Study Style: soft highlight + bright colored anchor underline" },
        { id: "highlight", label: "🖍️ Highlight", title: "Background highlight marks only" },
        { id: "text", label: "🎨 Text", title: "Semantic colored text only" },
        { id: "underline", label: "🖊️ Underline", title: "Subtle colored underlines only" },
      ];
      const DENSITY_CYCLE = [
        { id: "sparse", label: "Sparse", title: "Sparse (~15–25% · high-signal claims & terms)" },
        { id: "balanced", label: "Balanced", title: "Balanced (~30–45% · crisp visual hierarchy)" },
        { id: "thorough", label: "Thorough", title: "Thorough (~50–65% · dense qualitative coding)" },
      ];
      const curStyle = STYLE_CYCLE.find((x) => x.id === String(getPref("ai.style") || "layered")) || STYLE_CYCLE[0];
      const curDensity = DENSITY_CYCLE.find((x) => x.id === String(getPref("ai.density") || "balanced")) || DENSITY_CYCLE[1];
      const isCross = String(getPref("ai.layeredMode") || "same-color") === "cross-code";
      const st = bridge.getNoteCodingStatus?.();

      const zingBtn = doc.createElement("button");
      zingBtn.type = "button";
      zingBtn.className = `${NS}-ai-zing`;
      const zSp = doc.createElement("span");
      zSp.className = `${NS}-sparkle-glyph`;
      zSp.textContent = "✨";
      zSp.addEventListener("click", (ev) => {
        stop(ev);
        const unlockedNow = recordSparkleClick({ editor, targetEl: aiBar });
        if (!unlockedNow && sparkleTapTimes.length === 1) {
          win.setTimeout(() => {
            if (sparkleTapTimes.length === 1 && !isDead(win)) {
              sparkleTapTimes = [];
              executeBarZing();
            }
          }, 340);
        }
      });
      zingBtn.append(zSp, doc.createTextNode(" Zing"));
      zingBtn.title = `AI semantic-highlight selection verbatim (${curStyle.label} · ${curDensity.label}${st?.model ? ` · ${st.model}` : ""})`;
      zingBtn.addEventListener("click", (e) => { stop(e); executeBarZing(); });
      aiBar.appendChild(zingBtn);

      const styleBtn = doc.createElement("button");
      styleBtn.type = "button";
      styleBtn.className = `${NS}-ai-chip`;
      styleBtn.textContent = curStyle.label;
      styleBtn.title = `${curStyle.title} — click to cycle`;
      styleBtn.addEventListener("click", (e) => {
        stop(e);
        const idx = STYLE_CYCLE.findIndex((x) => x.id === curStyle.id);
        setPref("ai.style", STYLE_CYCLE[(idx + 1) % STYLE_CYCLE.length].id);
        renderAiBar();
        positionAiBar(lastAnchorRect);
        showAiStylePreview({ autoFadeMs: 7000 });
      });
      aiBar.appendChild(styleBtn);

      if (curStyle.id === "layered") {
        const layBtn = doc.createElement("button");
        layBtn.type = "button";
        layBtn.className = `${NS}-ai-chip` + (isCross ? ` ${NS}-cross` : "");
        layBtn.textContent = isCross ? "⇄ Cross-Code" : "== Same-Color";
        layBtn.title = isCross
          ? "Cross-Category Dual-Coding — click for Same-Color Emphasis"
          : "Same-Color Emphasis — click for Cross-Category Dual-Coding";
        layBtn.addEventListener("click", (e) => {
          stop(e);
          setPref("ai.layeredMode", isCross ? "same-color" : "cross-code");
          renderAiBar();
          positionAiBar(lastAnchorRect);
          showAiStylePreview({ autoFadeMs: 7000 });
        });
        aiBar.appendChild(layBtn);
      }

      const denBtn = doc.createElement("button");
      denBtn.type = "button";
      denBtn.className = `${NS}-ai-chip`;
      denBtn.textContent = curDensity.label;
      denBtn.title = `${curDensity.title} — click to cycle`;
      denBtn.addEventListener("click", (e) => {
        stop(e);
        const idx = DENSITY_CYCLE.findIndex((x) => x.id === curDensity.id);
        setPref("ai.density", DENSITY_CYCLE[(idx + 1) % DENSITY_CYCLE.length].id);
        renderAiBar();
        positionAiBar(lastAnchorRect);
        showAiStylePreview({ autoFadeMs: 7000 });
      });
      aiBar.appendChild(denBtn);

      const eyeBtn = doc.createElement("button");
      eyeBtn.type = "button";
      eyeBtn.className = `${NS}-ai-chip ${NS}-ai-eye` + (aiPreview.classList.contains(`${NS}-visible`) ? ` ${NS}-eye-open` : "");
      eyeBtn.textContent = "👁";
      eyeBtn.title = "Show or hide live style sample preview card";
      eyeBtn.addEventListener("click", (e) => {
        stop(e);
        if (aiPreview.classList.contains(`${NS}-visible`)) hideAiPreview();
        else showAiStylePreview({ autoFadeMs: 9000 });
      });
      aiBar.appendChild(eyeBtn);

      const coreForManual = getCore(editor);
      const stForManual = coreForManual?.view?.state;
      if (stForManual && hasSemanticManualMarkInSelection(stForManual, stForManual.selection.from, stForManual.selection.to)) {
        const isPerm = Boolean(getPref("ai.permitLayering"));
        const layManBtn = doc.createElement("button");
        layManBtn.type = "button";
        layManBtn.className = `${NS}-ai-chip` + (isPerm ? ` ${NS}-cross` : "");
        layManBtn.textContent = isPerm ? "🔀 Layer: On" : "🔀 Layer: Off";
        layManBtn.title = isPerm
          ? "Permit Layering ON — AI layers orthogonally over existing manual highlights without altering them (click to skip manual highlights)"
          : "Manual highlights are currently skipped — click to enable orthogonal AI layering over existing manual highlights";
        layManBtn.addEventListener("click", (e) => {
          stop(e);
          setPref("ai.permitLayering", !isPerm);
          renderAiBar();
          positionAiBar(lastAnchorRect);
        });
        aiBar.appendChild(layManBtn);
      }

      return true;
    };

    let pinnedAtCursor = false;

    const hide = () => {
      pinnedAtCursor = false;
      bar.classList.remove(`${NS}-visible`);
      aaOrb.classList.remove(`${NS}-visible`);
      hideFmt();
      hideCardPop();
      hideAiBar({ force: false });
    };

    const showAtCursor = (pt = null) => {
      if (isDead(win) || !canEdit(editor)) return false;
      if (!rendered) {
        const hasAny = render();
        rendered = true;
        if (!hasAny) return false;
      } else if (!bar.childNodes.length) {
        return false;
      }
      let anchor = null;
      try {
        const core = getCore(editor);
        const view = core?.view;
        if (view && typeof view.coordsAtPos === "function") {
          const c = view.coordsAtPos(view.state.selection.head);
          if (c) anchor = { left: c.left, right: c.right, top: c.top, bottom: c.bottom, width: Math.max(2, c.right - c.left) };
        }
      } catch (_) {}
      if (!anchor && pt && Number.isFinite(pt.x) && Number.isFinite(pt.y)) {
        anchor = { left: pt.x, right: pt.x + 2, top: pt.y - 8, bottom: pt.y + 10, width: 2 };
      }
      if (!anchor) return false;
      pinnedAtCursor = true;
      bar.style.left = "0px";
      bar.classList.add(`${NS}-visible`);
      const vw = getNoteViewportW();
      const bw = Math.min(vw - 8, Math.ceil(bar.getBoundingClientRect().width || bar.offsetWidth || 300));
      const bh = bar.offsetHeight || 30;
      const orbReserve = bw + 36 + 8 <= vw ? 36 : 0;
      const minTop = getEditorMinTop();
      let top = anchor.top - bh - 8;
      if (top < minTop) top = Math.min(win.innerHeight - bh - 8, anchor.bottom + 8);
      const left = Math.min(Math.max(4, anchor.left + anchor.width / 2 - bw / 2), Math.max(4, vw - bw - 4 - orbReserve));
      bar.style.top = `${Math.round(top)}px`;
      bar.style.left = `${Math.round(left)}px`;
      positionAaOrb(left, top, bw, bh);
      return true;
    };

    const update = () => {
      raf = 0;
      try {
        if (isDead(win) || !getPref("bar.enabled") || !canEdit(editor)) return hide();
        if (mouseDown) return;
        const dm = _notetakerCore?.normalizeDockMode ? _notetakerCore.normalizeDockMode(getPref("bar.dockMode")) : "floating";
        if (dm !== "floating") {
          applyDockPosition();
          return;
        }
        bar.classList.remove(`${NS}-rail-left`, `${NS}-rail-right`, `${NS}-rail-collapsed`);
        const sel = win.getSelection();
        if (!sel || sel.isCollapsed || !sel.rangeCount) {
          if (pinnedAtCursor) return;
          return hide();
        }
        pinnedAtCursor = false;
        const pm = doc.querySelector(".primary-editor");
        if (!pm || !pm.contains(sel.anchorNode) || !pm.contains(sel.focusNode)) return hide();
        const rawSelText = sel.toString().trim();
        const minChars = Math.max(1, parseInt(getPref("bar.minChars"), 10) || 2);
        if (rawSelText.length < minChars) return hide();

        if (!rendered) {
          const hasAny = render();
          rendered = true;
          if (!hasAny) return hide();
        } else if (!bar.childNodes.length) {
          return hide();
        }
        const range = sel.getRangeAt(0);
        const rects = range.getClientRects();
        const whole = range.getBoundingClientRect();
        const first = rects.length ? rects[0] : whole;
        lastAnchorRect = whole;

        const aiMode = String(getPref("ai.barMode") || "full");
        const aiMin = Math.max(15, parseInt(getPref("ai.minChars"), 10) || 60);
        const willShowAi =
          !aiBusy && !aiToastActive && aiMode !== "off" && Boolean(getTriageBridge()) && rawSelText.length >= aiMin;

        bar.style.left = "0px";
        bar.classList.add(`${NS}-visible`);
        const vw = getNoteViewportW();
        const bw = Math.min(vw - 8, Math.ceil(bar.getBoundingClientRect().width || bar.offsetWidth || 300));
        const bh = bar.offsetHeight;
        const orbReserve = bw + 36 + 8 <= vw ? 36 : 0;
        const minTop = getEditorMinTop();
        const maxBottom = win.innerHeight - 10;
        const isTallOrAll =
          whole.top < minTop + 34 &&
          (whole.bottom > maxBottom - 44 || whole.height > (maxBottom - minTop) * 0.65);

        let top = first.top - bh - 8;
        if (top < minTop) {
          // On Ctrl+A or tall selections when AI Zing bar is active, dock Manual Bar cleanly at top
          // so it never falls below the text and collides with the Zing strip!
          top = willShowAi || isTallOrAll ? minTop + 4 : whole.bottom + 8;
        }
        if (top + bh > maxBottom) top = Math.max(minTop, maxBottom - bh);
        const cx = isTallOrAll
          ? vw / 2
          : rects.length > 1
          ? first.left + Math.min(first.width, 240) / 2
          : whole.left + whole.width / 2;
        const left = Math.min(Math.max(4, cx - bw / 2), Math.max(4, vw - bw - 4 - orbReserve));
        bar.style.top = `${Math.round(top)}px`;
        bar.style.left = `${Math.round(left)}px`;
        positionAaOrb(left, top, bw, bh);

        // Below-selection AI Semantic Highlighting ("Zing") Strip
        if (willShowAi) {
          const wasVisible = aiBar.classList.contains(`${NS}-visible`);
          if (!wasVisible) aiExpanded = aiMode !== "pill";
          if (renderAiBar()) {
            aiBar.classList.add(`${NS}-visible`);
            positionAiBar(whole);
            if (!wasVisible && aiExpanded && getPref("ai.showStylePreview") !== false) {
              showAiStylePreview({ autoFadeMs: 7000 });
            } else if (aiPreview.classList.contains(`${NS}-visible`)) {
              positionAiPreview();
            }
          }
        } else if (!aiBusy && !aiToastActive) {
          hideAiBar({ force: true });
        }
      } catch (e) {
        hide();
      }
    };
    const scheduleUpdate = () => {
      if (!raf && !isDead(win)) raf = win.requestAnimationFrame(update);
    };

    const listeners = [
      [doc, "selectionchange", scheduleUpdate, false],
      [
        doc,
        "mousedown",
        (e) => {
          if (!bar.contains(e.target) && !aaOrb.contains(e.target) && !fmtPop.contains(e.target) && !cardPop.contains(e.target) && !aiBar.contains(e.target) && !aiPreview.contains(e.target)) {
            mouseDown = true;
            hide();
          }
        },
        true,
      ],
      [
        doc,
        "mouseup",
        (e) => {
          mouseDown = false;
          const pm = doc.querySelector(".primary-editor");
          if (
            e.button === 0 &&
            e.ctrlKey &&
            e.shiftKey &&
            !e.altKey &&
            !e.metaKey &&
            getPref("bar.ctrlShiftClick") !== false &&
            pm &&
            pm.contains(e.target)
          ) {
            showAtCursor({ x: e.clientX, y: e.clientY });
            return;
          }
          if (
            e.button === 0 &&
            stickyPainterAction &&
            pm &&
            pm.contains(e.target) &&
            !e.ctrlKey &&
            !e.altKey &&
            !e.metaKey
          ) {
            const selStr = win.getSelection?.()?.toString?.() || "";
            if (selStr.trim().length >= 1) {
              runAction(editor, stickyPainterAction);
              hide();
              return;
            }
          }
          scheduleUpdate();
        },
        true,
      ],
      [
        doc,
        "mouseover",
        (e) => {
          const t = e.target?.closest?.('[data-tnt-ai="1"], [title^="[AI]"]');
          if (t && doc.querySelector(".primary-editor")?.contains(t)) {
            showAiHover(t);
          }
        },
        true,
      ],
      [
        doc,
        "mouseout",
        (e) => {
          if (aiHoverPill.style.display === "none") return;
          const rel = e.relatedTarget;
          if (rel && (aiHoverPill.contains(rel) || rel.closest?.('[data-tnt-ai="1"], [title^="[AI]"]'))) return;
          if (aiHoverHideTimer) win.clearTimeout(aiHoverHideTimer);
          aiHoverHideTimer = win.setTimeout(hideAiHover, 240);
        },
        true,
      ],
      [
        doc,
        "keydown",
        (e) => {
          if (e.key === "Escape") {
            hide();
            hideAiBar({ force: true });
            hideAiHover();
            if (stickyPainterAction) {
              stickyPainterAction = null;
              updateAllPainterBadges();
            }
          }
        },
        true,
      ],
      [doc, "scroll", scheduleUpdate, true],
      [win, "resize", scheduleUpdate, false],
      [win, "blur", hide, false],
    ];
    for (const [t, type, fn, cap] of listeners) t.addEventListener(type, fn, cap);

    const prefObs = Zotero.Prefs.registerObserver(
      PREF + "bar.mode",
      () => {
        rendered = false;
        if (bar.classList.contains(`${NS}-visible`)) {
          render();
          rendered = true;
        }
      },
      true
    );

    doc.body.appendChild(bar);
    doc.body.appendChild(aaOrb);
    doc.body.appendChild(fmtPop);
    doc.body.appendChild(cardPop);
    doc.body.appendChild(aiBar);
    doc.body.appendChild(aiPreview);
    doc.body.appendChild(painterBadge);
    doc.body.appendChild(aiHoverPill);
    syncPainterBadge();
    applyDockPosition();
    return {
      showAtCursor,
      syncPainterBadge,
      invalidate() {
        rendered = false;
        const dm = _notetakerCore?.normalizeDockMode ? _notetakerCore.normalizeDockMode(getPref("bar.dockMode")) : "floating";
        if (dm !== "floating") {
          applyDockPosition();
        } else {
          bar.classList.remove(`${NS}-rail-left`, `${NS}-rail-right`, `${NS}-rail-collapsed`);
          if (doc.body) {
            doc.body.classList.remove(`${NS}-body-rail-left`, `${NS}-body-rail-right`, `${NS}-body-rail-collapsed`);
          }
          hide();
        }
      },
      destroy() {
        clearAiPreviewTimers();
        hideAiHover();
        painterBadge.remove();
        aiHoverPill.remove();
        if (aiToastTimer) win.clearTimeout(aiToastTimer);
        try {
          Zotero.Prefs.unregisterObserver(prefObs);
        } catch (_) {
          /* ignore */
        }
        if (isDead(win)) return;
        for (const [t, type, fn, cap] of listeners) {
          try {
            t.removeEventListener(type, fn, cap);
          } catch (_) {
            /* ignore */
          }
        }
        bar.remove();
        aaOrb.remove();
        fmtPop.remove();
        cardPop.remove();
        aiBar.remove();
        aiPreview.remove();
      },
    };
  }

  // ── toolbar "F" Font Picker popover ────────────────────────────────────────
  function createFontPopover(editor, win, doc) {
    const pop = doc.createElement("div");
    pop.id = FONT_POP_ID;
    pop.setAttribute("role", "dialog");
    pop.setAttribute("aria-label", "Choose note font");

    let scope = "note"; // "note" | "all"
    let filterText = "";

    const hide = () => pop.classList.remove(`${NS}-visible`);

    const applyChoice = (fontVal) => {
      const clean = sanitizeFontFamily(fontVal);
      if (scope === "all") {
        setPref("font.family", clean);
        // If current note had a per-note override, clear it so the new default shows immediately
        if (editor?._item?.key) setPerNoteFont(editor._item.key, "");
        refreshAll();
      } else {
        const key = editor?._item?.key;
        if (key) {
          setPerNoteFont(key, clean);
          injectCSS(doc, editor);
        } else {
          setPref("font.family", clean);
          refreshAll();
        }
      }
      render();
    };

    const render = () => {
      while (pop.firstChild) pop.firstChild.remove();
      const eff = effectiveFontForEditor(editor);
      const curSize = Math.max(0, parseInt(getPref("font.size"), 10) || 0);
      const activeFamily = scope === "all" ? sanitizeFontFamily(getPref("font.family") || "") : eff.family;

      // Header: Scope switcher (This Note / All Notes) + Size steppers
      const head = doc.createElement("div");
      head.className = `${NS}-f-head`;

      const seg = doc.createElement("div");
      seg.className = `${NS}-f-seg`;
      for (const [id, lbl] of [
        ["note", "This note"],
        ["all", "All notes"],
      ]) {
        const b = doc.createElement("button");
        b.type = "button";
        b.textContent = lbl;
        if (scope === id) b.className = `${NS}-active`;
        b.addEventListener("click", (e) => {
          e.preventDefault();
          e.stopPropagation();
          scope = id;
          render();
        });
        seg.appendChild(b);
      }

      const sz = doc.createElement("div");
      sz.className = `${NS}-f-size`;
      const btnDec = doc.createElement("button");
      btnDec.type = "button";
      btnDec.textContent = "A−";
      btnDec.title = "Decrease note font size";
      btnDec.addEventListener("click", (e) => {
        e.preventDefault();
        e.stopPropagation();
        const base = curSize || 14;
        setPref("font.size", Math.max(10, base - 1));
        refreshAll();
        render();
      });
      const btnSz = doc.createElement("button");
      btnSz.type = "button";
      btnSz.textContent = curSize ? `${curSize}px` : "Auto";
      btnSz.title = "Reset note font size to Zotero default";
      btnSz.addEventListener("click", (e) => {
        e.preventDefault();
        e.stopPropagation();
        setPref("font.size", 0);
        refreshAll();
        render();
      });
      const btnInc = doc.createElement("button");
      btnInc.type = "button";
      btnInc.textContent = "A+";
      btnInc.title = "Increase note font size";
      btnInc.addEventListener("click", (e) => {
        e.preventDefault();
        e.stopPropagation();
        const base = curSize || 14;
        setPref("font.size", Math.min(28, base + 1));
        refreshAll();
        render();
      });
      sz.append(btnDec, btnSz, btnInc);
      head.append(seg, sz);
      pop.appendChild(head);

      // Filter input
      const search = doc.createElement("input");
      search.type = "text";
      search.className = `${NS}-f-search`;
      search.placeholder = "Filter or enter custom font (Enter)…";
      search.value = filterText;
      search.addEventListener("input", () => {
        filterText = search.value;
        populateList();
      });
      search.addEventListener("keydown", (e) => {
        e.stopPropagation();
        if (e.key === "Enter" && search.value.trim()) {
          e.preventDefault();
          const v = search.value.trim();
          const val = v.includes(",") || v.includes('"') ? v : `"${v}", sans-serif`;
          applyChoice(val);
        } else if (e.key === "Escape") {
          hide();
        }
      });
      pop.appendChild(search);

      const list = doc.createElement("div");
      list.className = `${NS}-f-list`;
      pop.appendChild(list);

      const populateList = () => {
        while (list.firstChild) list.firstChild.remove();
        const q = filterText.trim().toLowerCase();
        const activePrimary = primaryFontName(activeFamily).toLowerCase();

        const addSection = (title, items) => {
          if (!items.length) return;
          const sec = doc.createElement("div");
          sec.className = `${NS}-f-sec`;
          sec.textContent = title;
          list.appendChild(sec);
          for (const it of items) {
            const btn = doc.createElement("button");
            btn.type = "button";
            const itemPrimary = primaryFontName(it.value).toLowerCase();
            const isAct = (!it.value && !activeFamily) || (itemPrimary && itemPrimary === activePrimary);
            btn.className = `${NS}-f-opt` + (isAct ? ` ${NS}-active` : "");
            const nameSpan = doc.createElement("span");
            nameSpan.textContent = it.label;
            if (it.value) nameSpan.style.fontFamily = it.value;
            const markSpan = doc.createElement("span");
            markSpan.textContent = isAct ? "✓" : "";
            btn.append(nameSpan, markSpan);
            btn.addEventListener("click", (e) => {
              e.preventDefault();
              e.stopPropagation();
              applyChoice(it.value);
            });
            list.appendChild(btn);
          }
        };

        const curatedFiltered = CURATED_FONTS.filter((f) => !q || f.label.toLowerCase().includes(q));
        addSection("Recommended", curatedFiltered);

        const curatedNames = new Set(CURATED_FONTS.map((f) => f.label.toLowerCase()));
        const sys = getSystemFonts()
          .filter((name) => !curatedNames.has(name.toLowerCase()))
          .filter((name) => !q || name.toLowerCase().includes(q))
          .slice(0, q ? 80 : 40)
          .map((name) => ({ label: name, value: `"${name}", sans-serif` }));
        addSection(q ? "Installed System Fonts" : "Installed System Fonts (type to search all)", sys);
      };
      populateList();

      // Footer actions
      const foot = doc.createElement("div");
      foot.className = `${NS}-f-foot`;
      const defBtn = doc.createElement("button");
      defBtn.type = "button";
      defBtn.textContent = "Use Default Font";
      defBtn.title = "Clear this note's override and follow the global Default Note Font";
      defBtn.addEventListener("click", (e) => {
        e.preventDefault();
        e.stopPropagation();
        if (editor?._item?.key) setPerNoteFont(editor._item.key, "");
        injectCSS(doc, editor);
        render();
      });
      const closeBtn = doc.createElement("button");
      closeBtn.type = "button";
      closeBtn.textContent = "Done";
      closeBtn.addEventListener("click", (e) => {
        e.preventDefault();
        e.stopPropagation();
        hide();
      });
      foot.append(defBtn, closeBtn);
      pop.appendChild(foot);
    };

    const toggle = (anchorBtn) => {
      if (pop.classList.contains(`${NS}-visible`)) {
        hide();
        return;
      }
      render();
      pop.classList.add(`${NS}-visible`);
      const br = anchorBtn.getBoundingClientRect();
      const pw = pop.offsetWidth || 256;
      const ph = pop.offsetHeight || 340;
      const left = Math.min(Math.max(4, br.right - pw), Math.max(4, win.innerWidth - pw - 4));
      let top = br.bottom + 6;
      if (top + ph > win.innerHeight - 4) top = Math.max(4, br.top - ph - 6);
      pop.style.left = `${Math.round(left)}px`;
      pop.style.top = `${Math.round(top)}px`;
      const inp = pop.querySelector(`.${NS}-f-search`);
      if (inp) inp.focus();
    };

    const onDocDown = (e) => {
      if (
        pop.classList.contains(`${NS}-visible`) &&
        !pop.contains(e.target) &&
        e.target?.id !== FONT_BTN_ID &&
        !e.target?.closest?.(`#${FONT_BTN_ID}`)
      ) {
        hide();
      }
    };
    const onBlur = () => hide();
    doc.addEventListener("mousedown", onDocDown, true);
    win.addEventListener("blur", onBlur, false);
    doc.body.appendChild(pop);

    return {
      toggle,
      hide,
      destroy() {
        if (isDead(win)) return;
        try {
          doc.removeEventListener("mousedown", onDocDown, true);
          win.removeEventListener("blur", onBlur, false);
        } catch (_) {
          /* ignore */
        }
        pop.remove();
      },
    };
  }

  // ── keyboard shortcuts ─────────────────────────────────────────────────────
  function shortcutAction(e) {
    if (!e.altKey || e.ctrlKey || e.metaKey) return null;
    if (!e.shiftKey && e.code === "KeyP") return { openPalette: true };
    if (!e.shiftKey && e.code === "KeyR") return { repeat: true };
    if (e.shiftKey && e.code === "KeyR") return { togglePainter: true };
    if (e.shiftKey && e.code === "KeyE") return { unlockAtelier: true };
    if (!e.shiftKey && e.code === "KeyM") return { cycleMode: true };
    const m = /^(?:Digit|Numpad)([0-9])$/.exec(e.code || "");
    if (!m) return null;
    const d = m[1];
    if (!e.shiftKey) return d === "0" ? { clear: "all" } : { kind: "text", slot: d };
    if (d === "8") return { kind: "text", slot: "soft" };
    if (!getPref("shortcuts.background")) return null;
    if (d === "0") return { clear: "bg" };
    if (BG_SHORTCUT_SLOTS.includes(d)) return { kind: "bg", slot: d };
    return null;
  }

  function updateAllPainterBadges() {
    for (const rec of attached.values()) {
      try {
        rec.bar?.syncPainterBadge?.();
      } catch (_) {}
    }
  }

  async function handleAiSpanAction(editor, spanText, action, slotKey = null) {
    const doc = editor?._iframeWindow?.document;
    try {
      await flushEditor(editor);
      const item = editor?._item;
      if (!item || typeof item.getNote !== "function") return false;
      if (!guardLibraryWrite(item.libraryID, { doc })) return false;
      const needle = String(spanText || "").replace(/\s+/g, " ").trim().toLowerCase();
      if (!needle) return false;

      // Prefer atomic ProseMirror transaction when active tracked AI Zing ranges match
      const tracked = Array.isArray(editor?._tntAiRanges) ? editor._tntAiRanges : [];
      const matchingIdx = [];
      for (let i = 0; i < tracked.length; i++) {
        const rText = String(tracked[i]?.text || "").replace(/\s+/g, " ").trim().toLowerCase();
        if (rText && (rText === needle || (needle.length >= 10 && rText.includes(needle)))) {
          matchingIdx.push(i);
        }
      }
      const core = getCore(editor);
      const view = core?.view;
      const state = view?.state;
      const win = editor?._iframeWindow;
      if (matchingIdx.length && view && state && !isDead(win)) {
        const marks = state.schema?.marks || {};
        const docSize = Number(state.doc?.content?.size || 0);
        if (action === "promote") {
          const dropSet = new Set(matchingIdx);
          editor._tntAiRanges = tracked.filter((_, idx) => !dropSet.has(idx));
        } else if (action === "reslot" && slotKey) {
          const info = slotInfo(slotKey);
          let tr = state.tr;
          let changed = false;
          for (const idx of matchingIdx) {
            const r = tracked[idx];
            const mType = marks[r.markName];
            const from = Math.max(0, Math.min(docSize, r.pmFrom));
            const to = Math.max(from, Math.min(docSize, r.pmTo));
            if (!mType || to <= from) continue;
            const colorVal = r.markName === "backgroundColor" ? bgColor(info.hex) : info.hex;
            tr = tr.removeMark(from, to, mType);
            tr = tr.addMark(from, to, mType.create(Cu.cloneInto({ color: colorVal }, win)));
            r.slot = String(slotKey);
            r.hex = info.hex;
            changed = true;
          }
          if (changed) view.dispatch(tr);
        } else if (action === "dismiss") {
          let tr = state.tr;
          let changed = false;
          for (const idx of matchingIdx) {
            const r = tracked[idx];
            const mType = marks[r.markName];
            const from = Math.max(0, Math.min(docSize, r.pmFrom));
            const to = Math.max(from, Math.min(docSize, r.pmTo));
            if (!mType || to <= from) continue;
            tr = tr.removeMark(from, to, mType);
            changed = true;
          }
          if (changed) view.dispatch(tr);
          const dropSet = new Set(matchingIdx);
          editor._tntAiRanges = tracked.filter((_, idx) => !dropSet.has(idx));
        }
        if (doc && !isDead(doc)) {
          const msg =
            action === "promote"
              ? "✓ Promoted AI Zing span to manual highlight."
              : action === "reslot"
              ? `🎨 Re-slotted AI span to ${slotInfo(slotKey).name}.`
              : "Dismissed AI Zing span.";
          showInlineNotice(doc, msg, 2400);
        }
        return true;
      }

      const rawHtml = String(item.getNote() || "");
      const hostWin = Zotero.getMainWindow();
      const parser = new hostWin.DOMParser();
      const parsed = parser.parseFromString(`<div id="__tnt_hitl">${rawHtml}</div>`, "text/html");
      const root = parsed.getElementById("__tnt_hitl") || parsed.body;
      let matchedEl = null;
      for (const el of root.querySelectorAll('[data-tnt-ai="1"], [title^="[AI]"]')) {
        const txt = String(el.textContent || "").replace(/\s+/g, " ").trim().toLowerCase();
        if (txt === needle || (needle.length >= 10 && txt.includes(needle))) {
          matchedEl = el;
          break;
        }
      }
      if (!matchedEl) return false;
      if (action === "promote") {
        matchedEl.removeAttribute("data-tnt-ai");
        const curTitle = String(matchedEl.getAttribute("title") || "");
        if (/^\[AI\]/i.test(curTitle)) matchedEl.removeAttribute("title");
      } else if (action === "reslot" && slotKey) {
        const info = slotInfo(slotKey);
        const tag = matchedEl.tagName.toLowerCase();
        if (tag === "u") {
          matchedEl.style.textDecorationColor = info.hex;
        } else if (matchedEl.style.backgroundColor) {
          matchedEl.style.backgroundColor = bgColor(info.hex);
        } else {
          matchedEl.style.color = info.hex;
        }
      } else if (action === "dismiss") {
        const frag = parsed.createDocumentFragment();
        while (matchedEl.firstChild) frag.appendChild(matchedEl.firstChild);
        matchedEl.parentNode?.replaceChild(frag, matchedEl);
      }
      item.setNote(root.innerHTML);
      await item.saveTx();
      if (doc && !isDead(doc)) {
        const msg =
          action === "promote"
            ? "✓ Promoted AI Zing span to manual highlight."
            : action === "reslot"
            ? `🎨 Re-slotted AI span to ${slotInfo(slotKey).name}.`
            : "Dismissed AI Zing span.";
        showInlineNotice(doc, msg, 2400);
      }
      return true;
    } catch (e) {
      logError(e);
      return false;
    }
  }

  // ── Obsidian bridge ────────────────────────────────────────────────────────
  /** Library ID as ZotFlow (Zotero Web API) expects it: zotero.org user ID or group ID. */
  function webLibraryID(libraryID) {
    try {
      const lib = Zotero.Libraries.get(libraryID);
      if (!lib) return null;
      if (lib.libraryType === "group") return String(Zotero.Groups.getGroupIDFromLibraryID(libraryID));
      if (libraryID === Zotero.Libraries.userLibraryID) {
        const override = String(getPref("obsidian.libraryIDOverride") || "").trim();
        if (/^\d+$/.test(override)) return override;
        const uid = Zotero.Users.getCurrentUserID();
        return uid ? String(uid) : null;
      }
    } catch (e) {
      logError(e);
    }
    return null;
  }

  function getVault(win) {
    let vault = String(getPref("obsidian.vault") || "").trim();
    if (!vault && !getPref("obsidian.vaultPrompted")) {
      setPref("obsidian.vaultPrompted", true);
      try {
        const input = { value: "" };
        const ok = Services.prompt.prompt(
          win || null,
          "Taxonomy Note-Taker — Obsidian vault",
          "Name of the Obsidian vault to open (exactly as shown in Obsidian's vault switcher).\n" +
            "Leave empty to use whichever vault Obsidian focused last.\n" +
            "You can change this later in Settings → Taxonomy Note-Taker.",
          input,
          null,
          {}
        );
        if (ok) {
          vault = String(input.value || "").trim();
          setPref("obsidian.vault", vault);
        }
      } catch (e) {
        logError(e);
      }
    }
    return vault;
  }

  function obsidianURL(action, params, vault) {
    const parts = [];
    if (vault) parts.push(`vault=${encodeURIComponent(vault)}`);
    for (const [k, v] of Object.entries(params)) {
      if (v !== undefined && v !== null && v !== "") parts.push(`${k}=${encodeURIComponent(v)}`);
    }
    return `obsidian://${action}?${parts.join("&")}`;
  }

  function isZoteroLaunchMocked() {
    try {
      const fn = Zotero.launchURL;
      return typeof fn === "function" && !/getProtocolHandlerInfoFromOS|launchWithURI/.test(Function.prototype.toString.call(fn));
    } catch (_) {
      return false;
    }
  }

  function launch(url, win) {
    log("launch", url);
    // Allow test harnesses that stub Zotero.launchURL to intercept cleanly
    if (Zotero.TaxonomyNotetaker?.api?._launchInterceptor) {
      Zotero.TaxonomyNotetaker.api._launchInterceptor(url);
      return true;
    }
    if (isZoteroLaunchMocked()) {
      Zotero.launchURL(url);
      return true;
    }

    // One-time confirmation with a real "Always open" checkbox (unlike Gecko's system-principal dialog)
    if (/^obsidian:/i.test(url) && !getPref("obsidian.alwaysOpen")) {
      try {
        const check = { value: true };
        const ok = Services.prompt.confirmCheck(
          win || Zotero.getMainWindow() || null,
          "Open in Obsidian",
          "Open this link in Obsidian?",
          "Always open obsidian:// links without asking",
          check
        );
        if (!ok) return false;
        if (check.value) setPref("obsidian.alwaysOpen", true);
      } catch (e) {
        logError(e);
      }
    }

    // Direct OS protocol launch via nsIHandlerInfo.launchWithURI (same path Zotero uses for http://),
    // which avoids Gecko's checkbox-less "Open the obsidian link with System Handler?" dialog.
    try {
      if (!Zotero.isWin && Zotero.Utilities?.Internal?.Environment?.clearMozillaVariables) {
        Zotero.Utilities.Internal.Environment.clearMozillaVariables();
      }
      const uri = Services.io.newURI(url);
      const svc = Cc["@mozilla.org/uriloader/external-protocol-service;1"].getService(Ci.nsIExternalProtocolService);
      const handler = svc.getProtocolHandlerInfo(uri.scheme);
      handler.preferredAction = Ci.nsIHandlerInfo.useSystemDefault;
      handler.alwaysAskBeforeHandling = false;
      if (getPref("obsidian.alwaysOpen")) {
        try {
          Cc["@mozilla.org/uriloader/handler-service;1"].getService(Ci.nsIHandlerService).store(handler);
        } catch (_) {
          /* ignore */
        }
      }
      handler.launchWithURI(uri, null);
      return true;
    } catch (e) {
      log("direct launchWithURI failed, falling back to Zotero.launchURL:", e);
    }
    try {
      Zotero.launchURL(url);
      return true;
    } catch (e) {
      log("Zotero.launchURL failed, retrying via external protocol service:", e);
    }
    Cc["@mozilla.org/uriloader/external-protocol-service;1"]
      .getService(Ci.nsIExternalProtocolService)
      .loadURI(Services.io.newURI(url), Services.scriptSecurityManager.getSystemPrincipal());
    return true;
  }

  function toastError(win, headline, body, ms = 5500) {
    try {
      const pw = new Zotero.ProgressWindow({ window: win || undefined, closeOnClick: true });
      pw.changeHeadline(headline);
      if (body) pw.addDescription(body);
      pw.show();
      pw.startCloseTimer(ms);
    } catch (e) {
      log(headline, body || "");
    }
  }

  function missingLibraryIDMessage(win, editorDoc) {
    const msg = "ZotFlow needs your zotero.org user ID (sign in to Sync or set it in Settings).";
    if (editorDoc && !isDead(editorDoc)) {
      showInlineNotice(editorDoc, `Taxonomy Note-Taker: ${msg}`, 5000);
    } else {
      toastError(win, "Taxonomy Note-Taker: library ID unknown", msg, 7000);
    }
  }

  async function quickSync(libraryID) {
    if (!getPref("obsidian.syncBeforeOpen")) return;
    try {
      if (!Zotero.Sync?.Runner || !Zotero.Users.getCurrentUserID()) return;
      const timeout = Math.max(0, parseInt(getPref("obsidian.syncTimeoutMs"), 10) || 6000);
      if (Zotero.Sync.Runner.syncInProgress) {
        const t0 = Date.now();
        while (Zotero.Sync.Runner.syncInProgress && Date.now() - t0 < timeout) await Zotero.Promise.delay(150);
        return;
      }
      await Promise.race([
        Zotero.Sync.Runner.sync({
          libraries: [libraryID],
          fileLibraries: [],
          fullTextLibraries: [],
          background: true,
        }),
        Zotero.Promise.delay(timeout),
      ]);
    } catch (e) {
      logError(e);
    }
  }

  /** Flush pending keystrokes from the editor into the DB before handing off to Obsidian. */
  async function flushEditor(editor) {
    try {
      const w = editor._iframeWindow;
      if (!editor._readOnly && !isDead(w)) {
        let data = w.wrappedJSObject.getDataSync(true);
        if (data) {
          data = JSON.parse(JSON.stringify(data));
          await editor._save(data);
        }
      }
    } catch (e) {
      try {
        editor.saveSync();
      } catch (_) {
        /* ignore */
      }
    }
    const item = editor._item;
    if (item && item.hasChanged()) await item.saveTx();
  }

  async function openNoteInObsidian(editor) {
    const win = editor._iframeWindow?.browsingContext?.topChromeWindow || Zotero.getMainWindow();
    const doc = editor._iframeWindow?.document;
    try {
      await flushEditor(editor);
      const item = editor._item;
      if (!item || !item.id || !item.key) {
        if (doc && !isDead(doc)) showInlineNotice(doc, "Type something first so the note is saved.", 3000);
        else toastError(win, "Taxonomy Note-Taker", "Type something first so the note is saved.");
        return;
      }
      const lib = webLibraryID(item.libraryID);
      if (!lib) return missingLibraryIDMessage(win, doc);
      const vault = getVault(win);
      if (getPref("obsidian.showLaunchNotice") && doc && !isDead(doc)) {
        showInlineNotice(doc, vault ? `Opening in Obsidian (${vault})…` : "Opening in Obsidian…", 1800);
      }
      await quickSync(item.libraryID);
      const fresh = Zotero.Items.get(item.id) || item;
      const params = { type: "open-item-note", libraryID: lib, key: item.key };
      if (fresh.version > 0) params.v = String(fresh.version);
      else params.sync = "1";
      launch(obsidianURL("zotflow", params, vault), win);
    } catch (e) {
      logError(e);
      if (doc && !isDead(doc)) showInlineNotice(doc, `Could not open Obsidian: ${e.message || e}`, 5000);
      else toastError(win, "Taxonomy Note-Taker", `Could not open Obsidian: ${e.message || e}`, 6000);
    }
  }

  function getCitekey(item) {
    if (!item) return "";
    try {
      const k = item.getField("citationKey");
      if (k) return k;
    } catch (_) {
      /* field not present in older schemas */
    }
    try {
      const k = Zotero.BetterBibTeX?.KeyManager?.get?.(item.id)?.citationKey;
      if (k) return k;
    } catch (_) {
      /* BBT not installed */
    }
    try {
      const m = /^\s*Citation Key:\s*(\S+)/im.exec(item.getField("extra") || "");
      if (m) return m[1];
    } catch (_) {
      /* ignore */
    }
    return "";
  }

  async function openReaderTarget(reader, annotationKey, mode) {
    const win = Zotero.getMainWindow();
    try {
      const att = Zotero.Items.get(reader.itemID);
      if (!att) return;
      const lib = webLibraryID(att.libraryID);
      const vault = getVault(win);
      const parent = att.parentItem || null;
      const urls = [];

      if (mode === "both" || mode === "region") {
        if (!lib) return missingLibraryIDMessage(win);
      }
      const needZotFlowSync =
        mode === "both" ||
        mode === "region" ||
        (mode === "note" && (getPref("reader.noteTarget") === "zotflow" || !getCitekey(parent)));
      if (needZotFlowSync) await quickSync(att.libraryID);
      const freshAtt = Zotero.Items.get(att.id) || att;
      const freshParent = parent ? Zotero.Items.get(parent.id) || parent : null;

      if (mode === "both" || mode === "note") {
        let noteURL = null;
        const citekey = getCitekey(freshParent);
        if (getPref("reader.noteTarget") !== "zotflow" && citekey) {
          const file = String(getPref("reader.notePathTemplate") || "@{citekey}").replace(/\{citekey\}/g, citekey);
          noteURL = obsidianURL("open", { file }, vault);
        } else if (freshParent && lib) {
          const pParams = { type: "open-note", libraryID: lib, key: freshParent.key };
          if (freshParent.version > 0) pParams.v = String(freshParent.version);
          else pParams.sync = "1";
          noteURL = obsidianURL("zotflow", pParams, vault);
        }
        if (noteURL) urls.push(noteURL);
        else if (mode === "note") {
          toastError(win, "Taxonomy Note-Taker", "No citation key or parent item found for this PDF.");
          return;
        }
      }
      if (mode === "both" || mode === "region") {
        const navigation = annotationKey ? JSON.stringify({ annotationID: annotationKey }) : undefined;
        const aParams = { type: "open-attachment", libraryID: lib, key: freshAtt.key, navigation };
        if (freshAtt.version > 0) aParams.v = String(freshAtt.version);
        else aParams.sync = "1";
        urls.push(obsidianURL("zotflow", aParams, vault));
      }
      if (!urls.length) return;
      const delay = Math.max(0, parseInt(getPref("reader.secondLaunchDelayMs"), 10) || 900);
      for (let i = 0; i < urls.length; i++) {
        if (i) await Zotero.Promise.delay(delay);
        const cont = launch(urls[i], win);
        if (cont === false) break;
      }
    } catch (e) {
      logError(e);
      toastError(win, "Taxonomy Note-Taker", `Could not open Obsidian: ${e.message || e}`, 6000);
    }
  }

  function registerReaderMenu() {
    if (!Zotero.Reader?.registerEventListener) return;
    readerHandler = (event) => {
      try {
        const { reader, params, append } = event;
        const key = params?.currentID || params?.ids?.[0];
        if (getPref("reader.enabled")) {
          append({
            label: "💎 Open in Obsidian (Note + PDF Region)",
            onCommand: () => openReaderTarget(reader, key, "both"),
          });
          if (getPref("reader.extraItems")) {
            append({ label: "📄 Open PDF Region in Obsidian", onCommand: () => openReaderTarget(reader, key, "region") });
            append({ label: "📝 Open Literature Note in Obsidian", onCommand: () => openReaderTarget(reader, key, "note") });
          }
        }
        append({
          label: "📊 Build Taxonomy Summary Note from PDF Annotations",
          onCommand: () => {
            const att = Zotero.Items.get(reader.itemID);
            if (att) buildPDFTaxonomySummaryNote([att], { win: Zotero.getMainWindow() });
          },
        });
        if (getPref("reader.pronounceItem") && key) {
          try {
            const att = Zotero.Items.get(reader.itemID);
            const ann = att ? Zotero.Items.getByLibraryAndKey(att.libraryID, key) : null;
            const rawAnn = String(ann?.annotationText || "").replace(/\s+/g, " ").trim();
            if (rawAnn) {
              const preview = rawAnn.length > 28 ? rawAnn.slice(0, 28) + "…" : rawAnn;
              append({
                label: rawAnn.length <= 80 ? `🔊 Pronounce "${preview}"` : `🔊 Read Highlight Aloud ("${preview}")`,
                onCommand: () => readPassageAloud(rawAnn, Zotero.getMainWindow()),
              });
            }
          } catch (_) {
            /* ignore */
          }
        }
        if (key) {
          try {
            const att = Zotero.Items.get(reader.itemID);
            const ann = att ? Zotero.Items.getByLibraryAndKey(att.libraryID, key) : null;
            if (att && ann && String(ann.annotationText || "").trim()) {
              append({
                label: "📋 Copy Cite (Pandoc [@key, p. X])",
                onCommand: () => copyReaderAnnotationCite(att, ann, "pandoc"),
              });
              append({
                label: "📋 Copy Cite (Quote + APA Z-Link)",
                onCommand: () => copyReaderAnnotationCite(att, ann, "apa-zlink"),
              });
            }
          } catch (_) {}
        }
        // Cross-PDF Annotation-to-Annotation Deep Linking (plain string labels ONLY for Zotero 10 React safety)
        if (key && _tagTreeCore) {
          append({
            label: "🔗 Copy Highlight Anchor (for Cross-PDF Link)",
            onCommand: () => copyAnnotationAnchor(reader, key),
          });
          if (_copiedAnnotationAnchor && _copiedAnnotationAnchor.annKey !== key) {
            append({
              label: `🔗 Link to Copied Highlight (${_copiedAnnotationAnchor.label})…`,
              onCommand: () => linkAnnotationToCopied(reader, key),
            });
          }
          try {
            const att = Zotero.Items.get(reader.itemID);
            const ann = att ? Zotero.Items.getByLibraryAndKey(att.libraryID, key) : null;
            const existingLinks = _tagTreeCore.parseAnnotationLinks(ann?.annotationComment || "");
            if (existingLinks.length > 0) {
              append({
                label: `🔗 Jump to Linked Highlight (${existingLinks[0].relation}: ${existingLinks[0].label.slice(0, 28)})`,
                onCommand: () => jumpToLinkedAnnotation(existingLinks[0], att?.libraryID),
              });
            }
          } catch (_) {
            /* ignore */
          }
        }
      } catch (e) {
        logError(e);
      }
    };
    Zotero.Reader.registerEventListener("createAnnotationContextMenu", readerHandler, addonID);

    readerViewHandler = (event) => {
      try {
        const { reader, append } = event;
        if (!reader?.itemID || typeof append !== "function") return;
        append({
          label: "📖 Open Reflowed Single-Column Reading & Read-Aloud Drawer",
          onCommand: () => openReaderReflowDrawer(reader),
        });
        append({
          label: "🎨 Normalize External / E-Ink Highlight Colors on This PDF…",
          onCommand: () => {
            const att = Zotero.Items.get(reader.itemID);
            if (att) openExternalHighlightNormalizerDialog([att], Zotero.getMainWindow());
          },
        });
      } catch (e) {
        logError(e);
      }
    };
    Zotero.Reader.registerEventListener("createViewContextMenu", readerViewHandler, addonID);

    readerToolbarHandler = (event) => {
      try {
        const { reader, doc, append } = event;
        if (!reader || !doc || typeof append !== "function") return;
        const btn = doc.createElement("button");
        btn.type = "button";
        btn.className = `toolbar-button ${NS}-reader-summary-btn`;
        btn.textContent = "📊";
        btn.title = "Build / Re-Sync Taxonomy Summary Note from PDF Annotations (preserves Synthesis prose)";
        btn.setAttribute("aria-label", btn.title);
        btn.addEventListener("click", (e) => {
          e.preventDefault();
          e.stopPropagation();
          const att = Zotero.Items.get(reader.itemID);
          if (att) buildPDFTaxonomySummaryNote([att], { win: Zotero.getMainWindow() });
        });
        append(btn);

        const reflowBtn = doc.createElement("button");
        reflowBtn.type = "button";
        reflowBtn.className = `toolbar-button ${NS}-reader-reflow-btn`;
        reflowBtn.textContent = "📖";
        reflowBtn.title = "Toggle Reflowed Single-Column Reading & Continuous Paragraph Read-Aloud Drawer";
        reflowBtn.setAttribute("aria-label", reflowBtn.title);
        reflowBtn.addEventListener("click", (e) => {
          e.preventDefault();
          e.stopPropagation();
          openReaderReflowDrawer(reader);
        });
        append(reflowBtn);
      } catch (e) {
        logError(e);
      }
    };
    Zotero.Reader.registerEventListener("renderToolbar", readerToolbarHandler, addonID);
  }

  // ── note editor toolbar buttons (F Font Picker + Obsidian Gem Icon) ────────
  function syncToolbarButtons(editor, doc, fontPopover) {
    if (isDead(doc)) return;
    const end = doc.querySelector(".toolbar .end");

    // 1. Font ("F") button
    const existingFont = doc.getElementById(FONT_BTN_ID);
    if (!getPref("font.toolbarButton") || editor._disableUI) {
      if (existingFont) existingFont.remove();
    } else if (!existingFont && end) {
      const fBtn = doc.createElement("button");
      fBtn.type = "button";
      fBtn.id = FONT_BTN_ID;
      fBtn.className = "toolbar-button";
      fBtn.textContent = "F";
      const eff = effectiveFontForEditor(editor);
      fBtn.classList.toggle(`${NS}-has-override`, eff.isPerNote);
      fBtn.title = eff.family
        ? `Note Font: ${primaryFontName(eff.family)} — click to change`
        : "Note Font — click to choose font or size";
      fBtn.setAttribute("aria-label", "Choose note font");
      fBtn.addEventListener("mousedown", (e) => e.preventDefault());
      fBtn.addEventListener("click", (e) => {
        e.preventDefault();
        e.stopPropagation();
        fontPopover.toggle(fBtn);
      });
      end.insertBefore(fBtn, end.firstChild);
    }

    // 2. Obsidian gem icon button
    const existingObs = doc.getElementById(BTN_ID);
    if (!getPref("obsidian.toolbarButton") || editor._disableUI) {
      if (existingObs) existingObs.remove();
      return;
    }
    const withLabel = !!getPref("obsidian.toolbarButtonLabel");
    if (existingObs) {
      const hasLabel = !!existingObs.querySelector(`.${NS}-obs-lbl`);
      if (hasLabel !== withLabel) {
        while (existingObs.firstChild) existingObs.firstChild.remove();
        existingObs.appendChild(createObsidianSVG(doc, 16));
        if (withLabel) {
          const sp = doc.createElement("span");
          sp.className = `${NS}-obs-lbl`;
          sp.textContent = "Obsidian";
          existingObs.appendChild(sp);
        }
        existingObs.classList.toggle(`${NS}-with-label`, withLabel);
      }
      return;
    }
    if (!end) return;
    const btn = doc.createElement("button");
    btn.type = "button";
    btn.id = BTN_ID;
    btn.className = "toolbar-button" + (withLabel ? ` ${NS}-with-label` : "");
    btn.appendChild(createObsidianSVG(doc, 16));
    if (withLabel) {
      const sp = doc.createElement("span");
      sp.className = `${NS}-obs-lbl`;
      sp.textContent = "Obsidian";
      btn.appendChild(sp);
    }
    btn.title = "Open in Obsidian (saves the note, then opens it via ZotFlow)";
    btn.setAttribute("aria-label", "Open in Obsidian");
    btn.addEventListener("mousedown", (e) => e.preventDefault());
    btn.addEventListener("click", (e) => {
      e.preventDefault();
      e.stopPropagation();
      openNoteInObsidian(editor);
    });
    const fRef = doc.getElementById(FONT_BTN_ID);
    if (fRef && fRef.parentNode === end) {
      end.insertBefore(btn, fRef.nextSibling);
    } else {
      end.insertBefore(btn, end.firstChild);
    }
  }

  // ── right-click context menu ───────────────────────────────────────────────
  function buildContextMenu(popup) {
    const editor = popupOwner.get(popup);
    popup.querySelectorAll(`.${MENU_CLASS}`).forEach((n) => n.remove());
    if (!editor || !alive || !getPref("contextMenu.enabled")) return;
    const doc = popup.ownerDocument;
    const first = popup.firstElementChild;
    const add = (node) => {
      node.classList.add(MENU_CLASS);
      popup.insertBefore(node, first);
      return node;
    };
    const item = (label, accel, image, onCommand, disabled) => {
      const mi = doc.createXULElement("menuitem");
      mi.setAttribute("label", label);
      if (accel) mi.setAttribute("acceltext", accel);
      if (image) {
        mi.setAttribute("class", "menuitem-iconic");
        mi.setAttribute("image", image);
      }
      if (disabled) mi.setAttribute("disabled", "true");
      mi.addEventListener("command", onCommand);
      return mi;
    };
    const editable = canEdit(editor);
    const win = editor._iframeWindow;
    const selText = !isDead(win) ? cleanPronounceWord(win.getSelection()?.toString() || "") : "";

    if (editable) {
      const visNum = visibleNumericSlots();
      const showSoft = isSlotEnabled("soft");
      const kinds = [
        ["text", "🎨 Taxonomy Text Color"],
        ["bg", "🖍️ Taxonomy Background"],
        ["underline", "🖊️ Taxonomy Underline"],
      ];
      for (const [kind, menuLabel] of kinds) {
        const slots = kind === "text" && showSoft ? [...visNum, "soft"] : visNum;
        if (!slots.length) continue;
        const menu = doc.createXULElement("menu");
        menu.setAttribute("label", menuLabel);
        const mp = doc.createXULElement("menupopup");
        for (const s of slots) {
          const info = slotInfo(s);
          if (s === "soft" && visNum.length > 0) mp.appendChild(doc.createXULElement("menuseparator"));
          mp.appendChild(
            item(
              `${info.name} — ${info.label}`,
              shortcutFor(kind, s),
              dotDataURI(info.hex, kind),
              () => runAction(editor, { kind, slot: s })
            )
          );
        }
        mp.appendChild(doc.createXULElement("menuseparator"));
        mp.appendChild(
          item(
            kind === "text" ? "🧹 Clear Text Color" : kind === "bg" ? "🧹 Clear Background" : "🧹 Clear Underline",
            kind === "bg" && getPref("shortcuts.background") ? "Alt+Shift+0" : "",
            null,
            () => runAction(editor, { clear: kind })
          )
        );
        menu.appendChild(mp);
        add(menu);
      }
      add(item("🧹 Clear Color, Highlight & Underline", "Alt+0", null, () => runAction(editor, { clear: "all" })));

      // Note Font quick submenu
      const fontMenu = doc.createXULElement("menu");
      fontMenu.setAttribute("label", "🔤 Note Font");
      const fmp = doc.createXULElement("menupopup");
      fmp.appendChild(
        item("Apply Default Note Font to This Note", "", null, () => {
          if (editor?._item?.key) setPerNoteFont(editor._item.key, "");
          if (!isDead(win)) injectCSS(win.document, editor);
        })
      );
      fmp.appendChild(doc.createXULElement("menuseparator"));
      for (const cf of CURATED_FONTS.slice(0, 10)) {
        fmp.appendChild(
          item(cf.label, "", null, () => {
            if (editor?._item?.key) {
              setPerNoteFont(editor._item.key, cf.value);
              if (!isDead(win)) injectCSS(win.document, editor);
            }
          })
        );
      }
      fontMenu.appendChild(fmp);
      add(fontMenu);
    }

    if (getPref("bar.showPronounce") && selText && selText.length <= 60) {
      const preview = selText.length > 28 ? selText.slice(0, 28) + "…" : selText;
      add(item(`🔊 Pronounce "${preview}"`, "", null, () => pronounceText(selText, null, win)));
    }

    const rawSelFull = !isDead(win) ? (win.getSelection()?.toString() || "").trim() : "";
    if (editable && getTriageBridge() && rawSelFull.length >= 15) {
      const st = String(getPref("ai.style") || "layered");
      const stLbl = st === "highlight" ? "Highlights" : st === "text" ? "Text Color" : st === "underline" ? "Underlines" : "Layered";
      add(
        item(`✨ AI Zing Selection (${stLbl})`, "", null, async () => {
          try {
            if (!isDead(win)) showInlineNotice(win.document, "✨ Running AI Zing on selection…", 3000);
            const res = await runAiZingOnEditor(editor);
            if (!isDead(win)) {
              showInlineNotice(
                win.document,
                res.appliedCount > 0
                  ? `✅ AI Zing applied ${res.appliedCount} span(s) (Ctrl+Z to undo)`
                  : "AI found 0 verbatim-verifiable spans.",
                3200
              );
            }
          } catch (e) {
            logError(e);
            if (!isDead(win)) showInlineNotice(win.document, `AI Zing failed: ${e.message || e}`, 4500);
          }
        })
      );
    }

    add(
      item(
        rawSelFull ? "📋 Copy Selection for Obsidian (Keep Colors)" : "📋 Copy Note for Obsidian (Keep Colors)",
        "",
        null,
        () => copyEditorAsObsidianMarkdown(editor)
      )
    );

    // Human-in-the-Loop AI Zing Span Controls (Promote / Re-Slot / Dismiss) if cursor/selection touches an AI span
    if (editable) {
      try {
        const winSel = win.getSelection?.();
        const anchorNode = winSel?.anchorNode;
        const anchorEl = anchorNode && (anchorNode.nodeType === 1 ? anchorNode : anchorNode.parentElement);
        const aiEl = anchorEl?.closest?.('[data-tnt-ai="1"], [title^="[AI]"]');
        const aiText = String(aiEl?.textContent || "").trim();
        if (aiEl && aiText) {
          const hitlMenu = doc.createXULElement("menu");
          hitlMenu.setAttribute("label", "✨ AI Zing Span Controls");
          const hmp = doc.createXULElement("menupopup");
          hmp.appendChild(
            item("✓ Promote to Manual (Keep Color, Remove [AI])", "", null, () =>
              handleAiSpanAction(editor, aiText, "promote")
            )
          );
          hmp.appendChild(doc.createXULElement("menuseparator"));
          for (const s of visibleNumericSlots()) {
            const info = slotInfo(s);
            hmp.appendChild(
              item(`🎨 Re-Slot → ${info.name}`, "", dotDataURI(info.hex, "text"), () =>
                handleAiSpanAction(editor, aiText, "reslot", s)
              )
            );
          }
          hmp.appendChild(doc.createXULElement("menuseparator"));
          hmp.appendChild(
            item("× Dismiss AI Span (Keep Plain Text)", "", null, () =>
              handleAiSpanAction(editor, aiText, "dismiss")
            )
          );
          hitlMenu.appendChild(hmp);
          add(hitlMenu);
        }
      } catch (_) {}
    }

    // Insert Taxonomy Card submenu (available with or without selection)
    if (editable) {
      const cardMenu = doc.createXULElement("menu");
      cardMenu.setAttribute("label", "📊 Insert Taxonomy Card");
      const cmp = doc.createXULElement("menupopup");
      cmp.appendChild(
        item("🖼️ Visual Summary Card (Compact Image)", "", null, () => insertTaxonomyCardInEditor(editor, "summary-img"))
      );
      cmp.appendChild(
        item("📝 Visual Summary Boxes (HTML)", "", null, () => insertTaxonomyCardInEditor(editor, "summary-boxes"))
      );
      cmp.appendChild(doc.createXULElement("menuseparator"));
      cmp.appendChild(
        item("🎨 Compact Color Key Card (Image)", "", null, () => insertTaxonomyCardInEditor(editor, "key-img"))
      );
      cmp.appendChild(
        item("📋 Color Key Table (HTML)", "", null, () => insertTaxonomyCardInEditor(editor, "key-table"))
      );
      cardMenu.appendChild(cmp);
      add(cardMenu);
      add(item("🖼️ Pin Comparison Image / Diagram Reference…", "", null, () => insertPinnedDiagramRef(editor)));
    }

    // Extract Taxonomy Digest submenu (available with or without selection)
    const digestMenu = doc.createXULElement("menu");
    digestMenu.setAttribute("label", "📊 Extract Taxonomy Digest");
    const dmp = doc.createXULElement("menupopup");
    dmp.appendChild(
      item("🔍 Open Interactive Taxonomy Digest…", "", null, () => openDigestFromEditor(editor))
    );
    dmp.appendChild(doc.createXULElement("menuseparator"));
    dmp.appendChild(
      item("📋 Copy Digest as Markdown (Grouped by Color)", "", null, () => copyDigestFromEditor(editor))
    );
    dmp.appendChild(
      item("📝 Create Summary Note (Grouped by Color)", "", null, () => createDigestNoteFromEditor(editor))
    );
    digestMenu.appendChild(dmp);
    add(digestMenu);

    if (getPref("obsidian.toolbarButton") || !editable) {
      add(item("Open in Obsidian", "", obsidianIconDataURI(), () => openNoteInObsidian(editor)));
    }
    add(doc.createXULElement("menuseparator"));
  }

  function hookPopup(editor) {
    const popup = editor._popup;
    if (isDead(popup)) return;
    popupOwner.set(popup, editor);
    if (popupListeners.some(([p]) => p === popup)) return;
    const handler = (ev) => {
      if (ev.target !== popup) return;
      try {
        buildContextMenu(popup);
      } catch (e) {
        logError(e);
      }
    };
    popup.addEventListener("popupshowing", handler);
    popupListeners.push([popup, handler]);
  }

  // ── Multi-Profile Palette Presets (Portable via Codebook .md) ──────────────
  const BUILTIN_PALETTE_PRESETS = {
    "full-9": {
      id: "full-9",
      name: "Full 9-Slot (Scholarly Default)",
      builtin: true,
      slots: {
        1: { hex: "#FFD400", name: "Yellow", label: "Noteworthy, Emphasis, Important, Directives", enabled: true },
        2: { hex: "#F19837", name: "Orange", label: "Questions, Ethics, Conflict, Doubt, Ambiguity, Speculation", enabled: true },
        3: { hex: "#FF6666", name: "Red", label: "Reserved, Consequential Emphasis, Imperatives", enabled: true },
        4: { hex: "#5FB236", name: "Green", label: "Results, Findings, Assertions, Outcomes, Effects", enabled: true },
        5: { hex: "#2EA8E5", name: "Blue", label: "Framework, Theories, Concepts, Variables, Terms", enabled: true },
        6: { hex: "#9956BE", name: "Deep Violet", label: "Purpose, Methods, Procedures, Research Questions, Hypotheses", enabled: true },
        7: { hex: "#E56EEE", name: "Bright Magenta", label: "Knowledge Gaps, Further Research", enabled: true },
        8: { hex: "#7E8386", name: "Slate Gray", label: "Manavelins, Literature Abstracts, Archival Context", enabled: true },
        9: { hex: "#FFFFFF", name: "Pure White", label: "Crisp White Standout Emphasis", enabled: true },
        soft: { hex: "#B0B4BC", name: "Default Soft Gray", label: "Explicit Soft Gray", enabled: true },
      },
    },
    "minimal-4": {
      id: "minimal-4",
      name: "Minimal 4-Slot (Fast Reading)",
      builtin: true,
      slots: {
        1: { hex: "#FFD400", name: "Key Claims", label: "Central thesis, core claims, and directives", enabled: true },
        2: { hex: "#F19837", name: "Orange", label: "Questions, Ethics, Conflict, Doubt", enabled: false },
        3: { hex: "#FF6666", name: "Red", label: "Imperatives", enabled: false },
        4: { hex: "#5FB236", name: "Findings", label: "Empirical results, evidence, and outcomes", enabled: true },
        5: { hex: "#2EA8E5", name: "Concepts", label: "Theoretical frameworks, variables, and definitions", enabled: true },
        6: { hex: "#9956BE", name: "Methods", label: "Design, sample, and analytical procedures", enabled: false },
        7: { hex: "#E56EEE", name: "Open Gaps", label: "Knowledge gaps, limitations, and further research", enabled: true },
        8: { hex: "#7E8386", name: "Slate Gray", label: "Archival Context", enabled: false },
        9: { hex: "#FFFFFF", name: "Pure White", label: "Standout Emphasis", enabled: false },
        soft: { hex: "#B0B4BC", name: "Default Soft Gray", label: "Explicit Soft Gray", enabled: false },
      },
    },
    "qualitative": {
      id: "qualitative",
      name: "Qualitative Coding",
      builtin: true,
      slots: {
        1: { hex: "#FFD400", name: "In Vivo Quote", label: "Participant voice, vivid phrasing, lived language", enabled: true },
        2: { hex: "#F19837", name: "Tension & Friction", label: "Contradictions, ambivalence, moral dilemmas", enabled: true },
        3: { hex: "#FF6666", name: "Affect & Power", label: "Strong emotion, boundary policing, institutional power", enabled: true },
        4: { hex: "#5FB236", name: "Recurring Theme", label: "Convergent patterns and emergent empirical themes", enabled: true },
        5: { hex: "#2EA8E5", name: "Conceptual Code", label: "Sensitizing constructs, theoretical links, definitions", enabled: true },
        6: { hex: "#9956BE", name: "Context & Arc", label: "Setting, chronology, procedural background, turning points", enabled: true },
        7: { hex: "#E56EEE", name: "Analytic Memo", label: "Open questions, negative cases, follow-up probes", enabled: true },
        8: { hex: "#7E8386", name: "Metadata", label: "Speaker context, archival provenance, logistics", enabled: true },
        9: { hex: "#FFFFFF", name: "Exemplar", label: "Headline quote for manuscript vignette", enabled: true },
        soft: { hex: "#B0B4BC", name: "Default Soft Gray", label: "Explicit Soft Gray", enabled: true },
      },
    },
    "peer-review": {
      id: "peer-review",
      name: "Peer Review (Referee)",
      builtin: true,
      slots: {
        1: { hex: "#FFD400", name: "Strengths", label: "Original contributions, clear writing, strong framing", enabled: true },
        2: { hex: "#F19837", name: "Minor Revisions", label: "Clarity fixes, citation additions, phrasing suggestions", enabled: true },
        3: { hex: "#FF6666", name: "Major Concern", label: "Substantive flaw, overclaim, or must-fix validity issue", enabled: true },
        4: { hex: "#5FB236", name: "Rigorous Evidence", label: "Well-supported empirical claims and transparent reporting", enabled: true },
        5: { hex: "#2EA8E5", name: "Theory & Literature", label: "Conceptual definitions, missing literature, construct alignment", enabled: true },
        6: { hex: "#9956BE", name: "Methods & Stats", label: "Design, sampling, analytic assumptions, reproducibility", enabled: true },
        7: { hex: "#E56EEE", name: "Future Scope", label: "Out-of-scope extensions or limitation acknowledgments", enabled: false },
        8: { hex: "#7E8386", name: "Formatting", label: "Tables, figures, typos, style checks", enabled: false },
        9: { hex: "#FFFFFF", name: "Summary Note", label: "Key decision point for referee letter", enabled: false },
        soft: { hex: "#B0B4BC", name: "Default Soft Gray", label: "Explicit Soft Gray", enabled: false },
      },
    },
  };

  function getCustomPalettePresets() {
    try {
      const parsed = JSON.parse(String(getPref("palette.presets") || "{}"));
      return parsed && typeof parsed === "object" ? parsed : {};
    } catch (_) {
      return {};
    }
  }

  function getAllPalettePresets() {
    const out = Object.assign({}, BUILTIN_PALETTE_PRESETS);
    for (const [k, v] of Object.entries(getCustomPalettePresets())) {
      if (v && typeof v === "object" && v.slots && !BUILTIN_PALETTE_PRESETS[k]) {
        out[k] = Object.assign({ id: k, builtin: false }, v);
      }
    }
    return out;
  }

  function loadPalettePreset(presetId) {
    const all = getAllPalettePresets();
    const preset = all[presetId];
    if (!preset || !preset.slots) return false;
    importPaletteJSON({ version: 1, slots: preset.slots });
    setPref("palette.activePreset", String(presetId));
    return true;
  }

  function saveCurrentAsPalettePreset(name) {
    const clean = String(name || "").trim();
    if (!clean) throw new Error("Preset name is required");
    const slug =
      "custom_" + clean.toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_|_$/g, "").slice(0, 32) ||
      `custom_${Date.now().toString(36)}`;
    const custom = getCustomPalettePresets();
    const exported = exportPaletteJSON();
    custom[slug] = { id: slug, name: clean, builtin: false, slots: exported.slots };
    setPref("palette.presets", JSON.stringify(custom));
    setPref("palette.activePreset", slug);
    return custom[slug];
  }

  function deletePalettePreset(presetId) {
    if (!presetId || BUILTIN_PALETTE_PRESETS[presetId]) return false;
    const custom = getCustomPalettePresets();
    if (!custom[presetId]) return false;
    delete custom[presetId];
    setPref("palette.presets", JSON.stringify(custom));
    if (String(getPref("palette.activePreset") || "") === presetId) {
      setPref("palette.activePreset", "full-9");
    }
    return true;
  }

  // ── Palette JSON Export / Import (100% compatible with Obsidian companion) ─
  function exportPaletteJSON() {
    const slots = {};
    for (const s of [...NUMERIC_SLOTS, "soft"]) {
      const info = slotInfo(s);
      slots[s] = { hex: info.hex, name: info.name, label: info.label, enabled: info.enabled };
    }
    const out = {
      version: 1,
      prose: {
        enabled: !!getPref("prose.enabled"),
        color: validHex(getPref("prose.color"), "#B0B4BC"),
        boldColor: String(getPref("prose.boldColor") || "").trim(),
      },
      backgroundAlpha: String(getPref("background.alpha") || "80").trim(),
      underlineThickness: String(getPref("underline.thickness") || "2px").trim(),
      slots,
    };
    const actPreset = String(getPref("palette.activePreset") || "").trim();
    if (actPreset) out.activePreset = actPreset;
    const customPresets = getCustomPalettePresets();
    if (Object.keys(customPresets).length) out.presets = customPresets;
    return out;
  }

  function importPaletteJSON(obj) {
    if (!obj || typeof obj !== "object") throw new Error("Expected a JSON object");
    if (obj.prose && typeof obj.prose === "object") {
      if (typeof obj.prose.enabled === "boolean") setPref("prose.enabled", obj.prose.enabled);
      if (obj.prose.color) setPref("prose.color", validHex(obj.prose.color, validHex(getPref("prose.color"), "#B0B4BC")));
      if (typeof obj.prose.boldColor === "string") setPref("prose.boldColor", obj.prose.boldColor.trim());
    }
    if (typeof obj.backgroundAlpha === "string" && /^[0-9a-f]{2}$/i.test(obj.backgroundAlpha.trim())) {
      setPref("background.alpha", obj.backgroundAlpha.trim().toLowerCase());
    }
    if (typeof obj.underlineThickness === "string" && obj.underlineThickness.trim()) {
      setPref("underline.thickness", obj.underlineThickness.trim());
    }
    if (obj.slots && typeof obj.slots === "object") {
      for (const s of [...NUMERIC_SLOTS, "soft"]) {
        const inc = obj.slots[s];
        if (inc && typeof inc === "object") {
          const cur = slotInfo(s);
          if (inc.hex) setPref(`color.${s}.hex`, validHex(inc.hex, cur.hex));
          if (typeof inc.name === "string" && inc.name.trim()) setPref(`color.${s}.name`, inc.name.trim());
          if (typeof inc.label === "string") setPref(`color.${s}.label`, inc.label.trim());
          if (typeof inc.enabled === "boolean") setPref(`color.${s}.enabled`, inc.enabled);
        }
      }
    }
    if (obj.presets && typeof obj.presets === "object") {
      const custom = getCustomPalettePresets();
      for (const [k, v] of Object.entries(obj.presets)) {
        if (v && typeof v === "object" && v.slots && !BUILTIN_PALETTE_PRESETS[k]) {
          custom[k] = Object.assign({ id: k, name: v.name || k, builtin: false }, v);
        }
      }
      setPref("palette.presets", JSON.stringify(custom));
    }
    if (typeof obj.activePreset === "string" && obj.activePreset.trim()) {
      setPref("palette.activePreset", obj.activePreset.trim());
    }
    refreshAll();
    return exportPaletteJSON();
  }

  function decodeBasicHtmlEntities(s) {
    return String(s || "")
      .replace(/&quot;/g, '"')
      .replace(/&#39;/g, "'")
      .replace(/&amp;/g, "&")
      .replace(/&lt;/g, "<")
      .replace(/&gt;/g, ">");
  }

  function escHtmlCodebook(s) {
    return String(s || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function exportTaxonomyCodebookMD(title = "Semantic Highlighting Taxonomy Codebook") {
    const payload = exportPaletteJSON();
    const dateISO = new Date().toISOString().slice(0, 10);
    const escCell = (s) => String(s || "").replace(/\|/g, "\\|").replace(/\r?\n/g, " ").trim();
    const lines = [
      "---",
      "tpt_schema: tnt-palette-v1",
      `exported: ${dateISO}`,
      "---",
      `# 🎨 ${title}`,
      "",
      "> Share this codebook with colleagues or import it directly into **Taxonomy Note-Taker** or **Taxonomy Triage** (Zotero & Obsidian).",
      "",
      "| Slot | Shortcut | Swatch | Color | Name | Semantic Meaning | Shown |",
      "|---|---|---|---|---|---|---|",
    ];
    for (const s of [...NUMERIC_SLOTS, "soft"]) {
      const info = slotInfo(s);
      const sc = s === "soft" ? "Alt+Shift+8" : `Alt+${s}`;
      lines.push(
        `| ${s} | \`${sc}\` | ${formatSlotDotHTML(info.hex)} <span style="color: ${info.hex}">**${escCell(info.name)}**</span> | \`${info.hex}\` | ${escCell(info.name)} | ${escCell(info.label)} | ${info.enabled ? "Yes" : "Hidden"} |`
      );
    }
    lines.push(
      "",
      "<details>",
      "<summary>📦 Machine-Readable Taxonomy Palette (tnt-palette-v1 — click to inspect)</summary>",
      "",
      "```json tnt-palette-v1",
      JSON.stringify(payload, null, 2),
      "```",
      "",
      "</details>",
      ""
    );
    return lines.join("\n");
  }

  function exportTaxonomyCodebookHTML(title = "Semantic Highlighting Taxonomy Codebook") {
    const payload = exportPaletteJSON();
    const dateISO = new Date().toISOString().slice(0, 10);
    const rows = [...NUMERIC_SLOTS, "soft"].map((s) => {
      const info = slotInfo(s);
      const sc = s === "soft" ? "Alt+Shift+8" : `Alt+${s}`;
      return `<tr><td><code>${escHtmlCodebook(s)}</code></td><td><code>${escHtmlCodebook(sc)}</code></td><td>${formatSlotDotHTML(info.hex, { includeClass: false })} <span style="color: ${info.hex}; font-weight: 700;">${escHtmlCodebook(info.name)}</span></td><td><code>${info.hex}</code></td><td>${escHtmlCodebook(info.label)}</td><td>${info.enabled ? "Yes" : "Hidden"}</td></tr>`;
    });
    return [
      `<div data-schema-version="9">`,
      `<h1>🎨 ${escHtmlCodebook(title)}</h1>`,
      `<p><em>Exported ${escHtmlCodebook(dateISO)} · Importable in Taxonomy Note-Taker &amp; Taxonomy Triage (Zotero &amp; Obsidian)</em></p>`,
      `<table><thead><tr><th>Slot</th><th>Shortcut</th><th>Category</th><th>Hex</th><th>Semantic Meaning</th><th>Shown</th></tr></thead><tbody>${rows.join("")}</tbody></table>`,
      `<p><strong>Reloadable Machine-Readable Payload (tnt-palette-v1):</strong></p>`,
      `<pre><code>${escHtmlCodebook(JSON.stringify(payload, null, 2))}</code></pre>`,
      `</div>`,
    ].join("\n");
  }

  function parseSharedTaxonomyInput(rawText) {
    const raw = String(rawText || "").trim();
    if (!raw) throw new Error("Input is empty.");

    const tryParseJson = (txt) => {
      try {
        return JSON.parse(String(txt || "").trim());
      } catch (_) {
        return null;
      }
    };

    const finalize = (obj, sourceKind) => {
      if (!obj || typeof obj !== "object") return null;
      const palObj = obj.palette && typeof obj.palette === "object" && obj.palette.slots ? obj.palette : obj;
      if (!palObj || typeof palObj.slots !== "object") return null;
      const previewLines = [];
      let slotCount = 0;
      for (const k of [...NUMERIC_SLOTS, "soft"]) {
        const s = palObj.slots[k];
        if (s && typeof s === "object") {
          slotCount++;
          const hex = validHex(s.hex, "#FFD400");
          const shown = s.enabled === false ? " [hidden]" : "";
          previewLines.push(`Slot ${k}: ${hex} · ${s.name || "(unnamed)"} — ${s.label || "(no meaning)"}${shown}`);
        }
      }
      if (!slotCount) return null;
      return { sourceKind, payload: palObj, slotCount, previewLines };
    };

    if (raw.startsWith("{")) {
      const direct = finalize(tryParseJson(raw), "json");
      if (direct) return direct;
    }

    const fenceRe = /```(?:json)?\s*([a-z0-9_-]*)\s*\r?\n([\s\S]*?)```/gi;
    let fm;
    while ((fm = fenceRe.exec(raw)) !== null) {
      const tag = String(fm[1] || "").toLowerCase();
      const parsed = tryParseJson(fm[2]);
      if (!parsed) continue;
      const res = finalize(parsed, tag === "tpt-methodology-pack-v1" ? "methodology-pack" : "codebook-md");
      if (res) return res;
    }

    const htmlCodeRe = /<code[^>]*>([\s\S]*?)<\/code>/gi;
    let hm;
    while ((hm = htmlCodeRe.exec(raw)) !== null) {
      const inner = decodeBasicHtmlEntities(hm[1].replace(/<[^>]+>/g, ""));
      if (!inner.includes("{")) continue;
      const parsed = tryParseJson(inner);
      if (!parsed) continue;
      const res = finalize(parsed, parsed.palette ? "methodology-pack-html" : "codebook-html");
      if (res) return res;
    }

    // REFI-QDA Codebook (.qdc XML): <Code ... name="..." color="#HEX">
    if (/<Code\b[^>]*>/i.test(raw)) {
      const qdcSlots = {};
      const codeTagRe = /<Code\b([^>]*?)\/?\s*>/gi;
      let qIdx = 1;
      let cm;
      while ((cm = codeTagRe.exec(raw)) !== null && qIdx <= 9) {
        const attrs = cm[1] || "";
        const nameM = /\bname\s*=\s*"([^"]+)"/i.exec(attrs) || /\bname\s*=\s*'([^']+)'/i.exec(attrs);
        const colorM = /\bcolor\s*=\s*"(#[0-9a-f]{6})"/i.exec(attrs) || /\bcolor\s*=\s*'(#[0-9a-f]{6})'/i.exec(attrs);
        if (!nameM || !colorM) continue;
        const codeName = decodeBasicHtmlEntities(nameM[1].trim());
        const hex = colorM[1].toUpperCase();
        qdcSlots[String(qIdx++)] = { hex, name: codeName, label: codeName, enabled: true };
      }
      const qdcRes = finalize({ version: 1, slots: qdcSlots }, "refi-qda-qdc");
      if (qdcRes) return qdcRes;
    }

    const slots = {};
    const lines = raw.split(/\r?\n/);
    let autoIdx = 1;
    for (const line of lines) {
      if (!/^\s*\|/.test(line) || /^\s*\|\s*[-:]+/.test(line)) continue;
      const cells = line
        .replace(/^\s*\|/, "")
        .replace(/\|\s*$/, "")
        .split("|")
        .map((c) => c.trim());
      if (cells.length < 3) continue;
      const hexMatch = line.match(/#[0-9a-f]{6}/i);
      if (!hexMatch) continue;
      const hex = hexMatch[0].toUpperCase();
      const joinedFirst = cells.slice(0, 2).join(" ");
      let slotKey = "";
      if (/alt\+shift\+8|\bsoft\b/i.test(joinedFirst)) slotKey = "soft";
      else {
        const mNum = /(?:^|\bAlt\+)([1-9])\b/i.exec(cells[0]) || /(?:^|\bAlt\+)([1-9])\b/i.exec(cells[1]);
        if (mNum) slotKey = mNum[1];
      }
      if (!slotKey) {
        if (autoIdx <= 9) slotKey = String(autoIdx++);
        else continue;
      }
      const cleanCell = (c) =>
        String(c || "")
          .replace(/<[^>]+>/g, "")
          .replace(/[*`]/g, "")
          .replace(/^[\u{1F300}-\u{1FAFF}\u2600-\u27BF\u25CF\u25CB\u25AA\u25AB\u2022\uFE0F\s]+/u, "")
          .trim();
      let name = "";
      let label = "";
      let enabled = true;
      if (cells.length >= 6) {
        name = cleanCell(cells[4]) || cleanCell(cells[2]);
        label = cleanCell(cells[5]);
        if (cells[6] && /hidden|no|false/i.test(cells[6])) enabled = false;
      } else if (cells.length >= 4) {
        name = cleanCell(cells[1]);
        label = cleanCell(cells[3]);
      } else {
        name = cleanCell(cells[1]);
        label = cleanCell(cells[2]);
      }
      slots[slotKey] = {
        hex,
        name: name || (slotKey === "soft" ? "Default Soft Gray" : `Slot ${slotKey}`),
        label,
        enabled,
      };
    }
    const tableRes = finalize({ version: 1, slots }, "markdown-table");
    if (tableRes) return tableRes;

    throw new Error("Could not find a valid Taxonomy Palette JSON, Codebook Markdown, Methodology Pack, or Legend Table.");
  }

  function importSharedTaxonomyText(rawText) {
    const parsed = parseSharedTaxonomyInput(rawText);
    importPaletteJSON(parsed.payload);
    return parsed;
  }

  async function saveTaxonomyCodebookNote(title = "Semantic Highlighting Taxonomy Codebook", libraryID = null) {
    if (!guardLibraryWrite(libraryID || Zotero.Libraries.userLibraryID, { what: "codebook notes" })) return { noteID: null, noteKey: null, readOnly: true };
    const note = new Zotero.Item("note");
    note.libraryID = libraryID || Zotero.Libraries.userLibraryID;
    note.setNote(exportTaxonomyCodebookHTML(title));
    note.addTag("#taxonomy-codebook");
    note.addTag("#taxonomy-notetaker");
    await note.saveTx();
    return { noteID: note.id, noteKey: note.key };
  }

  async function listSavedCodebookNotes(libraryID = null) {
    const libID = libraryID || Zotero.Libraries.userLibraryID;
    const out = [];
    const seen = new Set();
    for (const tag of ["#taxonomy-codebook", "#methodology-pack", "#triage-report"]) {
      try {
        const s = new Zotero.Search();
        s.libraryID = libID;
        s.addCondition("itemType", "is", "note");
        s.addCondition("tag", "is", tag);
        const ids = await s.search();
        for (const id of ids.slice(0, 30)) {
          const item = await Zotero.Items.getAsync(id);
          if (!item || seen.has(item.key)) continue;
          seen.add(item.key);
          const first = String(item.getNote() || "")
            .replace(/<[^>]+>/g, " ")
            .replace(/\s+/g, " ")
            .trim()
            .slice(0, 80);
          out.push({ key: item.key, id: item.id, tag, label: `[${tag}] ${first || item.key}`, html: item.getNote() || "" });
        }
      } catch (_) {}
    }
    return out;
  }

  function initFilePickerSafe(fp, w, title, mode) {
    try {
      fp.init((w && w.browsingContext) || w, title, mode);
    } catch (_) {
      fp.init(w, title, mode);
    }
  }

  async function saveTextFileViaPicker(win, defaultName, content, { title = "Save Taxonomy Codebook (.md)" } = {}) {
    const w = win || Zotero.getMainWindow?.();
    if (!w) return null;
    const fp = Components.classes["@mozilla.org/filepicker;1"].createInstance(Components.interfaces.nsIFilePicker);
    initFilePickerSafe(fp, w, title, fp.modeSave);
    fp.defaultString = String(defaultName || "Taxonomy Codebook.md").replace(/[\\/:*?"<>|]+/g, "_");
    fp.appendFilter("Markdown Files (*.md)", "*.md");
    fp.appendFilters(fp.filterAll);
    const rv = await new Promise((resolve) => fp.open(resolve));
    if (rv !== fp.returnOK && rv !== fp.returnReplace) return null;
    if (!fp.file || !fp.file.path) return null;
    await IOUtils.writeUTF8(fp.file.path, String(content || ""));
    return fp.file.path;
  }

  async function loadTextFileViaPicker(win, { title = "Import Shared Taxonomy Codebook, Methodology Pack, or JSON" } = {}) {
    const w = win || Zotero.getMainWindow?.();
    if (!w) return null;
    const fp = Components.classes["@mozilla.org/filepicker;1"].createInstance(Components.interfaces.nsIFilePicker);
    initFilePickerSafe(fp, w, title, fp.modeOpen);
    fp.appendFilter("Markdown & JSON (*.md; *.json; *.txt)", "*.md; *.json; *.txt");
    fp.appendFilters(fp.filterAll);
    const rv = await new Promise((resolve) => fp.open(resolve));
    if (rv !== fp.returnOK) return null;
    if (!fp.file || !fp.file.path) return null;
    const text = await IOUtils.readUTF8(fp.file.path);
    return { path: fp.file.path, text };
  }

  // ── Taxonomy Digest Extractor (Grouped by Semantic Color Category) ─────────
  const SLOT_EMOJI = {
    1: "●",
    2: "●",
    3: "●",
    4: "●",
    5: "●",
    6: "●",
    7: "●",
    8: "●",
    9: "●",
    soft: "●",
  };

  function rgbDistance(hexA, hexB) {
    const a = hexToRgbTuple(hexA);
    const b = hexToRgbTuple(hexB);
    if (!a || !b) return 999;
    const dr = a[0] - b[0];
    const dg = a[1] - b[1];
    const db = a[2] - b[2];
    return Math.sqrt(dr * dr + dg * dg + db * db);
  }

  function matchHexToSlotKey(hex) {
    const norm = normalizeColorToHex(hex);
    if (!norm) return null;
    const keys = [...NUMERIC_SLOTS, "soft"];
    for (const k of keys) {
      if (slotInfo(k).hex === norm) return k;
    }
    let best = null;
    let bestDist = Infinity;
    for (const k of keys) {
      const d = rgbDistance(norm, slotInfo(k).hex);
      if (d <= 72 && d < bestDist) {
        bestDist = d;
        best = k;
      }
    }
    return best;
  }

  function escapeHTMLText(s) {
    return String(s || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function formatTaxonomySummary(groups, opts = {}) {
    const list = Array.isArray(groups) ? groups : [];
    const totalItems = list.reduce((acc, g) => acc + (g.items ? g.items.length : 0), 0);
    const prefix = opts.headingPrefix || "Taxonomy Summary";
    const title = opts.title ? String(opts.title).trim() : "";
    const headingTitle = title ? `${prefix} — ${title}` : prefix;

    const mdLines = [`## 📊 ${headingTitle}`, ""];
    const htmlParts = [`<h1>📊 ${escapeHTMLText(headingTitle)}</h1>`];
    if (list.length) {
      const catWord = list.length === 1 ? "category" : "categories";
      const subText =
        `${totalItems} coded passage${totalItems === 1 ? "" : "s"} across ${list.length} ${catWord}` +
        (opts.subtitle ? ` · ${opts.subtitle}` : "");
      htmlParts.push(`<p><em>${escapeHTMLText(subText)}</em></p>`);
    }

    for (const g of list) {
      const normHex = validHex(g.hex, "#888888");
      const headText = `${g.name}${g.label ? ` — ${g.label}` : ""} (${g.items.length})`;
      const hexLower = normHex.toLowerCase();
      const bannerBg = (hexLower === "#ffffff" ? "#999999" : hexLower) + "30";
      mdLines.push(`### ${formatSlotDotHTML(normHex)} ${headText}`);
      const slotKey = String(g.slot || g.num || "").replace(/[^a-z0-9_-]/gi, "");
      htmlParts.push(
        `<blockquote${slotKey ? ` data-tnt-slot="${slotKey}"` : ""}><h2><span style="background-color: ${bannerBg}">${formatSlotDotHTML(normHex, { includeClass: false })} <span style="color: ${normHex}">${escapeHTMLText(headText)}</span></span></h2><ul>`
      );
      for (const it of g.items) {
        const mdSuffix =
          it.kind === "highlight"
            ? " *(highlight)*"
            : it.kind === "underline"
            ? " *(underline)*"
            : it.kind === "note"
            ? " *(note)*"
            : it.kind === "image"
            ? " *(image)*"
            : "";
        const mdLink = it.linkUrl ? ` ([p. ${it.pageDisplay || "PDF"}](${it.linkUrl}))` : "";
        mdLines.push(`- ${it.text}${mdSuffix}${mdLink}`);
        if (it.comment) mdLines.push(`  - *Note:* ${it.comment}`);

        const htmlSuffix =
          it.kind === "highlight"
            ? " <em>(highlight)</em>"
            : it.kind === "underline"
            ? " <em>(underline)</em>"
            : it.kind === "note"
            ? " <em>(note)</em>"
            : it.kind === "image"
            ? " <em>(image)</em>"
            : "";
        const htmlLink = it.linkUrl
          ? ` (<a href="${escapeHTMLText(it.linkUrl)}">p. ${escapeHTMLText(it.pageDisplay || "PDF")}</a>)`
          : "";
        const commentBlock = it.comment
          ? `<ul><li><p><em>Note:</em> ${escapeHTMLText(it.comment)}</p></li></ul>`
          : "";
        htmlParts.push(`<li><p>${escapeHTMLText(it.text)}${htmlSuffix}${htmlLink}</p>${commentBlock}</li>`);
      }
      mdLines.push("");
      htmlParts.push("</ul></blockquote>");
    }

    return {
      markdown: mdLines.join("\n").trimEnd(),
      html: `<div data-schema-version="9">${htmlParts.join("")}</div>`,
    };
  }

  function extractTaxonomyDigest(html, noteTitle = "") {
    const hostWin = Zotero.getMainWindow();
    const domParser = hostWin ? new hostWin.DOMParser() : null;
    const items = [];
    if (!domParser || !html) return { items, groups: [], markdown: "", html: "" };

    const doc = domParser.parseFromString(`<div>${html}</div>`, "text/html");
    const root = doc.body.firstElementChild || doc.body;
    const seen = new Set();

    const record = (rawColor, kind, text, comment = "") => {
      const cleanText = String(text || "").replace(/\s+/g, " ").trim();
      const hex = normalizeColorToHex(rawColor);
      if (!cleanText || /^[\u25CF\u25CB\u25AA\u25AB\u2022]+$/.test(cleanText) || !hex) return;
      const slotKey = matchHexToSlotKey(hex);
      const info = slotKey ? slotInfo(slotKey) : null;
      const groupId = slotKey || `other:${hex}`;
      const dedup = `${groupId}|${kind}|${cleanText}`;
      if (seen.has(dedup)) return;
      seen.add(dedup);
      items.push({
        groupId,
        slotKey: slotKey || "",
        kind,
        text: cleanText,
        comment: String(comment || "").trim(),
        linkUrl: "",
        pageDisplay: "",
        hex: info ? info.hex : hex,
        emoji: slotKey ? SLOT_EMOJI[slotKey] || "●" : "●",
        name: info ? info.name : hex,
        label: info ? info.label : "Custom Color",
      });
    };

    const parseAiRationale = (el) => {
      const rawTitle = String(el?.getAttribute?.("title") || "").trim();
      if (!rawTitle || !/^\[AI\]/i.test(rawTitle)) return "";
      const m = /^\[AI\]\s*[^:—]+(?:\s*[—:]\s*)(.+)$/i.exec(rawTitle);
      return m ? m[1].trim() : rawTitle.replace(/^\[AI\]\s*/i, "").trim();
    };

    for (const el of root.querySelectorAll("span, font, u")) {
      const tag = el.tagName.toLowerCase();
      const text = el.textContent || "";
      const rationale = parseAiRationale(el);
      if (tag === "font" && el.getAttribute("color")) {
        record(el.getAttribute("color"), "text", text, rationale);
      } else if (tag === "u") {
        const uCol = el.style?.textDecorationColor || "";
        if (uCol) {
          // Smart Layered Deduplication: if enclosed in a background highlight of the SAME taxonomy slot,
          // skip duplicate entry; keep Cross-Category Dual-Coded underlines under their contrasting slot!
          const uHex = normalizeColorToHex(uCol);
          const uSlot = uHex ? matchHexToSlotKey(uHex) : "";
          let sameColorParentHl = false;
          let anc = el.parentElement;
          while (anc && anc !== root) {
            if (anc.tagName.toLowerCase() === "span" && anc.style?.backgroundColor) {
              const pHex = normalizeColorToHex(anc.style.backgroundColor);
              const pSlot = pHex ? matchHexToSlotKey(pHex) : "";
              if ((uSlot && pSlot && uSlot === pSlot) || (uHex && pHex && uHex === pHex)) {
                sameColorParentHl = true;
                break;
              }
            }
            anc = anc.parentElement;
          }
          if (!sameColorParentHl) record(uCol, "underline", text, rationale);
        }
      } else if (tag === "span") {
        if (el.style?.color && isSemanticManualColor("text", el.style.color)) record(el.style.color, "text", text, rationale);
        if (el.style?.backgroundColor && isSemanticManualColor("bg", el.style.backgroundColor)) record(el.style.backgroundColor, "highlight", text, rationale);
      }
    }

    const orderKeys = [...NUMERIC_SLOTS, "soft"];
    const map = new Map();
    for (const it of items) {
      if (!map.has(it.groupId)) {
        map.set(it.groupId, {
          groupId: it.groupId,
          slotKey: it.slotKey,
          emoji: it.emoji,
          name: it.name,
          label: it.label,
          hex: it.hex,
          items: [],
        });
      }
      map.get(it.groupId).items.push(it);
    }
    const groups = [...map.values()].sort((a, b) => {
      const ia = orderKeys.indexOf(a.groupId);
      const ib = orderKeys.indexOf(b.groupId);
      if (ia !== -1 && ib !== -1) return ia - ib;
      if (ia !== -1) return -1;
      if (ib !== -1) return 1;
      return a.name.localeCompare(b.name);
    });

    const formatted = formatTaxonomySummary(groups, { title: noteTitle, headingPrefix: "Taxonomy Digest" });
    return {
      items,
      groups,
      markdown: formatted.markdown,
      html: formatted.html,
    };
  }

  // ── PDF Annotation → Colored Visual Summary Boxes (Layer 1) ───────────────
  function zoteroOpenPdfURL(att, pdfPage, annKey) {
    if (!att || !att.key) return "";
    let libSeg = "library";
    try {
      const lib = Zotero.Libraries.get(att.libraryID);
      if (lib && lib.libraryType === "group") {
        const gid = Zotero.Groups.getGroupIDFromLibraryID(att.libraryID);
        if (gid) libSeg = `groups/${gid}`;
      }
    } catch (_) {
      /* default personal library */
    }
    const pageInt = Number.isInteger(pdfPage) && pdfPage > 0 ? pdfPage : 1;
    const base = `zotero://open-pdf/${libSeg}/items/${att.key}?page=${pageInt}`;
    return annKey ? `${base}&annotation=${encodeURIComponent(String(annKey))}` : base;
  }

  function isPDFAttachmentItem(it) {
    if (!it || it.deleted || !it.isAttachment || !it.isAttachment()) return false;
    try {
      if (typeof it.isFileAttachment === "function" && !it.isFileAttachment()) return false;
      const linkedUrlMode = typeof Zotero !== "undefined" && Zotero.Attachments ? Zotero.Attachments.LINK_MODE_LINKED_URL : undefined;
      if (linkedUrlMode !== undefined && it.attachmentLinkMode === linkedUrlMode) return false;
      if (typeof it.isPDFAttachment === "function" && it.isPDFAttachment()) return true;
      if (it.attachmentContentType === "application/pdf") return true;
      if (typeof it.getField === "function" && /\.pdf$/i.test(String(it.getField("title") || ""))) return true;
    } catch (_) {
      /* ignore */
    }
    return false;
  }

  async function resolvePDFAttachmentsFromItems(items) {
    const out = [];
    const seen = new Set();
    const pushAtt = (att) => {
      if (att && !seen.has(att.id) && isPDFAttachmentItem(att)) {
        seen.add(att.id);
        out.push(att);
      }
    };
    for (const it of items || []) {
      if (!it || it.deleted) continue;
      if (it.isAttachment && it.isAttachment()) {
        pushAtt(it);
      } else if (it.isRegularItem && it.isRegularItem()) {
        try {
          if (typeof it.loadDataType === "function" && (!it.isLoaded || !it.isLoaded("childItems"))) {
            await it.loadDataType("childItems");
          }
          const attIDs = it.getAttachments ? it.getAttachments() : [];
          for (const id of attIDs) {
            const att = Zotero.Items.get(id) || (await Zotero.Items.getAsync(id));
            pushAtt(att);
          }
        } catch (e) {
          logError(e);
        }
      }
    }
    return out;
  }

  async function extractPDFAnnotationDigest(attachments, opts = {}) {
    const items = [];
    for (const att of attachments || []) {
      if (!att || att.deleted || typeof att.getAnnotations !== "function") continue;
      try {
        if (typeof att.loadDataType === "function" && (!att.isLoaded || !att.isLoaded("childItems"))) {
          await att.loadDataType("childItems");
        }
      } catch (e) {
        logError(e);
      }
      let rawAnns = [];
      try {
        rawAnns = att.getAnnotations() || [];
      } catch (e) {
        logError(e);
        continue;
      }
      const anns = rawAnns
        .filter((a) => a && !a.deleted)
        .sort((a, b) => String(a.annotationSortIndex || "").localeCompare(String(b.annotationSortIndex || "")));

      const parentObj = att.parentID && typeof Zotero !== "undefined" && Zotero.Items ? Zotero.Items.get(att.parentID) : null;
      const metaSource = extractParentCiteMeta(parentObj || att);

      for (const a of anns) {
        const type = String(a.annotationType || "highlight").toLowerCase();
        const rawText = String(a.annotationText || "").replace(/\s+/g, " ").trim();
        const rawComment = String(a.annotationComment || "").replace(/\s+/g, " ").trim();
        let text = "";
        let comment = "";
        let kind = type;
        if (rawText) {
          text = rawText;
          comment = rawComment;
        } else if (rawComment) {
          text = type === "image" ? `[Image] ${rawComment}` : rawComment;
          comment = "";
          kind = type || "note";
        } else {
          continue;
        }

        let pageIndex = null;
        try {
          const pos = typeof a.annotationPosition === "string" ? JSON.parse(a.annotationPosition) : a.annotationPosition;
          if (pos && Number.isInteger(pos.pageIndex) && pos.pageIndex >= 0) pageIndex = pos.pageIndex;
        } catch (_) {
          /* ignore */
        }
        const pageLabel = String(a.annotationPageLabel || "").trim();
        const pdfPage = pageIndex !== null ? pageIndex + 1 : /^\d+$/.test(pageLabel) ? parseInt(pageLabel, 10) : 1;
        const pageDisplay = pageLabel || String(pdfPage);

        const normHex = normalizeColorToHex(a.annotationColor || "");
        const slotKey = normHex ? matchHexToSlotKey(normHex) : null;
        const info = slotKey ? slotInfo(slotKey) : null;
        const groupId = slotKey || (normHex ? `other:${normHex}` : "other:uncolored");
        const hex = info ? info.hex : normHex || "#888888";
        const emoji = slotKey ? SLOT_EMOJI[slotKey] || "●" : "●";
        const name = info ? info.name : normHex || "Uncategorized";
        const label = info ? info.label : normHex ? "Custom Color" : "Uncolored Annotation";

        items.push({
          groupId,
          slotKey: slotKey || "",
          kind,
          text,
          comment,
          isAi: /^\[AI\]/i.test(comment),
          citekey: metaSource.citekey,
          sourceAuthorYear: metaSource.authorYear,
          sourceTitle: metaSource.title,
          linkUrl: zoteroOpenPdfURL(att, pdfPage, a.key),
          pageDisplay,
          hex,
          emoji,
          name,
          label,
        });
      }
    }

    const orderKeys = [...NUMERIC_SLOTS, "soft"];
    const map = new Map();
    for (const it of items) {
      if (!map.has(it.groupId)) {
        map.set(it.groupId, {
          groupId: it.groupId,
          slotKey: it.slotKey,
          emoji: it.emoji,
          name: it.name,
          label: it.label,
          hex: it.hex,
          items: [],
        });
      }
      map.get(it.groupId).items.push(it);
    }
    const groups = [...map.values()].sort((a, b) => {
      const ia = orderKeys.indexOf(a.groupId);
      const ib = orderKeys.indexOf(b.groupId);
      if (ia !== -1 && ib !== -1) return ia - ib;
      if (ia !== -1) return -1;
      if (ib !== -1) return 1;
      return a.name.localeCompare(b.name);
    });

    const formatted = formatTaxonomySummary(groups, {
      title: opts.title || "",
      headingPrefix: "Taxonomy Summary",
      subtitle: opts.subtitle || "PDF Annotations",
    });
    return {
      items,
      groups,
      markdown: formatted.markdown,
      html: formatted.html,
    };
  }

  async function buildPDFTaxonomySummaryNote(itemsOrAttachments, opts = {}) {
    const win = opts.win || Zotero.getMainWindow();
    const arr = Array.isArray(itemsOrAttachments) ? itemsOrAttachments : itemsOrAttachments ? [itemsOrAttachments] : [];
    const atts = await resolvePDFAttachmentsFromItems(arr);
    if (!atts.length) {
      if (!opts.silent) toastError(win, "Taxonomy Note-Taker", "No PDF attachment found in the current selection.");
      return { note: null, digest: { items: [], groups: [], markdown: "", html: "" } };
    }

    const parentIDs = [...new Set(atts.map((a) => a.parentID).filter(Boolean))];
    const sharedParent =
      parentIDs.length === 1 ? Zotero.Items.get(parentIDs[0]) || (await Zotero.Items.getAsync(parentIDs[0])) : null;
    const title =
      opts.title ||
      (sharedParent && typeof sharedParent.getField === "function" ? sharedParent.getField("title") : "") ||
      (typeof atts[0].getField === "function" ? atts[0].getField("title") : "") ||
      "PDF";

    const digest = await extractPDFAnnotationDigest(atts, { title });
    if (!digest.items.length) {
      if (!opts.silent) toastError(win, "Taxonomy Note-Taker", "No color-coded PDF annotations found to summarize.");
      return { note: null, digest };
    }

    if (opts.copyMarkdownOnly) {
      Cc["@mozilla.org/widget/clipboardhelper;1"].getService(Ci.nsIClipboardHelper).copyString(digest.markdown);
      if (!opts.silent) {
        toastError(
          win,
          "Taxonomy Note-Taker",
          `Copied ${digest.items.length} PDF annotation(s) across ${digest.groups.length} categor${digest.groups.length === 1 ? "y" : "ies"} as Markdown.`,
          3000
        );
      }
      return { note: null, digest };
    }

    if (!guardLibraryWrite(sharedParent ? sharedParent.libraryID : atts[0].libraryID, { what: "digest notes" })) return { note: null, digest, readOnly: true };
    const presetId = String(getPref("summary.templatePreset") || "preset_asstrole_suite");
    const includeSynthesis = getPref("summary.includeSynthesisZone") !== false;
    const surgicalResync = opts.resyncExisting !== false && getPref("summary.surgicalResync") !== false;

    // Check for existing child note carrying <div data-tnt-sync-zone="1"> to perform non-destructive surgical re-sync
    if (sharedParent && surgicalResync && typeof sharedParent.getNotes === "function") {
      try {
        const childNoteIds = sharedParent.getNotes() || [];
        for (const nid of childNoteIds) {
          const existingNote = Zotero.Items.get(nid);
          if (!existingNote || existingNote.deleted || typeof existingNote.getNote !== "function") continue;
          const curHtml = existingNote.getNote() || "";
          if (/data-tnt-sync-zone=["']1["']/i.test(curHtml)) {
            const merged = mergeSyncZoneHtml(curHtml, digest.html, { presetId, includeSynthesis });
            existingNote.setNote(merged.html);
            await existingNote.saveTx();
            if (!opts.silent) {
              toastError(
                win,
                "Taxonomy Note-Taker",
                `Surgically re-synced ${digest.items.length} PDF annotation(s) (preserved your Synthesis prose).`,
                3200
              );
            }
            return { note: existingNote, digest, resynced: true };
          }
        }
      } catch (e) {
        logError(e);
      }
    }

    const note = new Zotero.Item("note");
    note.libraryID = sharedParent ? sharedParent.libraryID : atts[0].libraryID;
    if (sharedParent) {
      note.parentID = sharedParent.id;
    } else {
      const colls = atts[0].getCollections ? atts[0].getCollections() : [];
      if (colls && colls.length) note.setCollections(colls);
    }
    const wrappedInit = mergeSyncZoneHtml("", digest.html, { presetId, includeSynthesis });
    note.setNote(wrappedInit.html);
    await note.saveTx();

    if (!opts.silent) {
      toastError(
        win,
        "Taxonomy Note-Taker",
        `Created Visual Summary Note (${digest.items.length} annotation${digest.items.length === 1 ? "" : "s"}, ${digest.groups.length} categor${digest.groups.length === 1 ? "y" : "ies"}).`,
        3200
      );
    }
    return { note, digest };
  }

  function groupDigestItems(items) {
    const orderKeys = [...NUMERIC_SLOTS, "soft"];
    const map = new Map();
    for (const it of Array.isArray(items) ? items : []) {
      if (!it) continue;
      if (!map.has(it.groupId)) {
        map.set(it.groupId, {
          groupId: it.groupId,
          slotKey: it.slotKey,
          emoji: it.emoji || "●",
          name: it.name,
          label: it.label,
          hex: it.hex,
          items: [],
        });
      }
      map.get(it.groupId).items.push(it);
    }
    return [...map.values()].sort((a, b) => {
      const ia = orderKeys.indexOf(a.groupId);
      const ib = orderKeys.indexOf(b.groupId);
      if (ia !== -1 && ib !== -1) return ia - ib;
      if (ia !== -1) return -1;
      if (ib !== -1) return 1;
      return String(a.name || "").localeCompare(String(b.name || ""));
    });
  }

  function scrollEditorToText(editor, needleText) {
    try {
      const core = getCore(editor);
      const view = core?.view;
      const needle = String(needleText || "").replace(/\s+/g, " ").trim().slice(0, 80).toLowerCase();
      if (!view || !needle) return false;
      const state = view.state;
      let foundPos = -1;
      state.doc.descendants((node, pos) => {
        if (foundPos >= 0) return false;
        if (node.isText && node.text) {
          const idx = node.text.toLowerCase().indexOf(needle.slice(0, 32));
          if (idx >= 0) {
            foundPos = pos + idx;
            return false;
          }
        }
        return true;
      });
      if (foundPos < 0) return false;
      const TS = state.selection.constructor;
      const toPos = Math.min(state.doc.content.size, foundPos + Math.min(needle.length, 48));
      const tr = state.tr.setSelection(TS.create(state.doc, foundPos, toPos)).scrollIntoView();
      view.dispatch(tr);
      view.focus();
      return true;
    } catch (_) {
      return false;
    }
  }

  function openDigestDialog({
    win = null,
    title = "",
    noteItems = [],
    pdfItems = [],
    initialSource = "",
    editor = null,
    sourceItem = null,
    pdfAttachments = [],
    modal = false,
  } = {}) {
    const parentWin = win || Zotero.getMainWindow();
    const copyStr = (s) => {
      try {
        Cc["@mozilla.org/widget/clipboardhelper;1"].getService(Ci.nsIClipboardHelper).copyString(String(s || ""));
      } catch (e) {
        logError(e);
      }
    };
    const io = {
      title: String(title || "Taxonomy Digest"),
      noteItems: Array.isArray(noteItems) ? noteItems : [],
      pdfItems: Array.isArray(pdfItems) ? pdfItems : [],
      initialSource: initialSource || (noteItems.length ? "note" : "pdf"),
      onCopyText: (txt) => copyStr(txt),
      onCopyMarkdown: (filtered, srcMode) => {
        const groups = groupDigestItems(filtered);
        const formatted = formatTaxonomySummary(groups, {
          title,
          headingPrefix: srcMode === "pdf" ? "Taxonomy Summary" : "Taxonomy Digest",
          subtitle: srcMode === "pdf" ? "PDF Annotations" : "",
        });
        copyStr(formatted.markdown);
      },
      onStageShareKit: async (filtered, srcMode, dlgWin) => {
        const targetWin = dlgWin || parentWin || (typeof Zotero !== "undefined" && Zotero.getMainWindow && Zotero.getMainWindow());
        const pgz =
          (targetWin && targetWin.AporiaPipelineGuideZotero) ||
          (typeof AporiaPipelineGuideZotero !== "undefined" && AporiaPipelineGuideZotero) ||
          (typeof Zotero !== "undefined" && Zotero.AporiaPipelineGuideZotero);
        const bridge = getTriageBridge();
        if ((!pgz || typeof pgz.stageZoteroShareKitAssets !== "function") && (!bridge || typeof bridge.stageAssetsInShareKit !== "function")) {
          throw new Error("Share Kit Cart runtime unavailable.");
        }
        const groups = groupDigestItems(filtered);
        const formatted = formatTaxonomySummary(groups, {
          title,
          headingPrefix: srcMode === "pdf" ? "Taxonomy Summary" : "Taxonomy Digest",
          subtitle: srcMode === "pdf" ? "PDF Annotations" : "",
        });
        const dateISO = new Date().toISOString().slice(0, 10);
        const slug = String(title || "Taxonomy_Digest").replace(/[^a-zA-Z0-9_-]+/g, "_").slice(0, 48);
        const payload = [
          {
            id: `ext_digest_${slug}_${dateISO}`,
            title: `Taxonomy Digest — ${title || "Coded Passages"}`,
            fileName: `Taxonomy_Digest_${slug}_${dateISO}.md`,
            ext: ".md",
            stageId: "l1",
            sourceLabel: "Taxonomy Note-Taker",
            content: formatted.markdown,
            tags: ["#taxonomy-digest", "#coded-passages"],
          },
        ];
        if (pgz && typeof pgz.stageZoteroShareKitAssets === "function") {
          await pgz.stageZoteroShareKitAssets(targetWin, payload, {
            stageId: "l1",
            sourceLabel: "Taxonomy Note-Taker",
            openShareTab: false,
          });
        } else {
          await bridge.stageAssetsInShareKit(payload, { parentWin: targetWin, openShareTab: false });
        }
        return `🎁 Staged ${filtered.length} coded passage(s) into 🛒 Colleague Share Kit.`;
      },
      onCreateSummaryNote: async (filtered, srcMode) => {
        const groups = groupDigestItems(filtered);
        const formatted = formatTaxonomySummary(groups, {
          title,
          headingPrefix: srcMode === "pdf" ? "Taxonomy Summary" : "Taxonomy Digest",
          subtitle: srcMode === "pdf" ? "PDF Annotations" : "",
        });
        const baseItem = sourceItem || pdfAttachments[0] || null;
        if (!guardLibraryWrite(baseItem?.libraryID || Zotero.Libraries.userLibraryID, { what: "summary notes" })) return "Read-Only Zotero Group: summary note not saved.";
        const note = new Zotero.Item("note");
        note.libraryID = baseItem?.libraryID || Zotero.Libraries.userLibraryID;
        if (baseItem?.parentID) {
          note.parentID = baseItem.parentID;
        } else if (baseItem?.isRegularItem?.()) {
          note.parentID = baseItem.id;
        } else if (baseItem?.getCollections) {
          const colls = baseItem.getCollections();
          if (colls && colls.length) note.setCollections(colls);
        }
        note.setNote(formatted.html);
        await note.saveTx();
        return note;
      },
      onExportVisualBoard: async (filtered, srcMode) => {
        const bridge = getTriageBridge();
        if (srcMode === "pdf" && pdfAttachments.length === 1 && pdfAttachments[0] && bridge?.buildOfflineVisualBoard) {
          const res = await bridge.buildOfflineVisualBoard(pdfAttachments[0], {
            attachPdf: true,
            attachSvg: true,
          });
          return `Built Offline Visual Board (${res?.passages || filtered.length} passages).`;
        }
        if (editor) {
          const groups = groupDigestItems(filtered);
          const editorLight = Boolean(
            editor._iframeWindow &&
            typeof editor._iframeWindow.matchMedia === "function" &&
            editor._iframeWindow.matchMedia("(prefers-color-scheme: light)").matches
          );
          const rendered = renderVisualSummaryCardSVG({
            title: title || "Taxonomy Summary",
            groups,
            theme: editorLight ? "light" : "dark",
          });
          await insertSvgCardAsEmbeddedImage(editor, rendered, `Taxonomy Summary Card — ${title || "Digest"}`);
          return `Embedded Offline Visual Summary Card (${filtered.length} passages) into note.`;
        }
        const groups = groupDigestItems(filtered);
        const hostWin = Zotero.getMainWindow?.() || parentWin;
        const pgZot = (typeof AporiaPipelineGuideZotero !== "undefined" && AporiaPipelineGuideZotero) || Zotero.AporiaPipelineGuideZotero || null;
        const preferLight = pgZot && typeof pgZot.detectTheme === "function" && hostWin?.document
          ? pgZot.detectTheme(hostWin.document) === "light"
          : Boolean(hostWin?.matchMedia?.("(prefers-color-scheme: light)")?.matches);
        const rendered = renderVisualSummaryCardSVG({
          title: title || "Taxonomy Summary",
          groups,
          theme: preferLight ? "light" : "dark",
        });
        const baseItem = sourceItem || (pdfAttachments.length === 1 ? pdfAttachments[0] : null);
        const targetLibID = baseItem?.libraryID || pdfAttachments[0]?.libraryID || Zotero.Libraries.userLibraryID;
        if (!guardLibraryWrite(targetLibID, { what: "visual summary notes" })) return "Read-Only Zotero Group: visual summary note not saved.";
        const note = new Zotero.Item("note");
        note.libraryID = targetLibID;
        if (baseItem?.parentID) note.parentID = baseItem.parentID;
        else if (baseItem?.isRegularItem?.()) note.parentID = baseItem.id;
        else if (baseItem?.getCollections) {
          const colls = baseItem.getCollections();
          if (colls && colls.length) note.setCollections(colls);
        }
        note.setNote(`<div data-schema-version="9"><h1>🎨 Visual Summary Board — ${escapeHTMLText(title || "Digest")}</h1><p>Rendering visual summary card…</p></div>`);
        await note.saveTx();
        const raster = await rasterizeSvgCardToPng(hostWin, rendered.svg, rendered.width, rendered.height, 2);
        let attachmentKey = "";
        if (raster.blob && typeof Zotero.Attachments?.importEmbeddedImage === "function") {
          try {
            const imgAtt = await Zotero.Attachments.importEmbeddedImage({
              blob: raster.blob,
              parentItemID: note.id,
            });
            if (imgAtt && imgAtt.key) attachmentKey = imgAtt.key;
          } catch (e) {
            logError(e);
          }
        }
        const imgAttr = attachmentKey
          ? `data-attachment-key="${escapeHTMLText(attachmentKey)}"`
          : `src="${raster.dataUrl}"`;
        note.setNote(
          `<div data-schema-version="9"><h1>🎨 Visual Summary Board — ${escapeHTMLText(title || "Digest")}</h1>` +
          `<p><img ${imgAttr} width="${rendered.width}" height="${rendered.height}" alt="Visual Taxonomy Summary Card" /></p>` +
          `<p><em>${filtered.length} coded passage${filtered.length === 1 ? "" : "s"} aggregated across ${groups.length} active slot${groups.length === 1 ? "" : "s"}.</em></p></div>`
        );
        await note.saveTx();
        return `Saved Visual Summary Board note (${filtered.length} passages).`;
      },
      onJumpToItem: (it, srcMode, jumpOpts = {}) => {
        const openInWin = Boolean(jumpOpts && jumpOpts.openInWindow);
        const pgz = Zotero.AporiaPipelineGuideZotero || null;
        const openInternalZoteroUri = async (rawUri) => {
          const uri = String(rawUri || "").trim();
          if (!/^zotero:\/\//i.test(uri)) return false;
          try {
            const m = uri.match(/^zotero:\/\/(open-pdf|select)\/(library|groups\/(\d+))\/items\/([A-Z0-9]+)(?:\?([^#]*))?/i);
            if (!m) return false;
            const mode = m[1].toLowerCase();
            const groupID = m[3] ? Number(m[3]) : null;
            const itemKey = m[4];
            const qs = m[5] || "";
            let libID = Zotero.Libraries.userLibraryID;
            if (groupID && Zotero.Groups?.getLibraryIDFromGroupID) {
              const gLib = Zotero.Groups.getLibraryIDFromGroupID(groupID);
              if (gLib) libID = gLib;
            }
            const target = await Zotero.Items.getByLibraryAndKeyAsync(libID, itemKey);
            if (!target || target.deleted) return false;
            if (mode === "open-pdf" && Zotero.Reader && typeof Zotero.Reader.open === "function") {
              const params = new URLSearchParams(qs);
              const annKey = params.get("annotation") || "";
              const pageNum = Number(params.get("page"));
              if (openInWin && pgz && typeof pgz.openZoteroPdfTarget === "function") {
                return await pgz.openZoteroPdfTarget(target.id, {
                  openInWindow: true,
                  annotationKey: annKey || undefined,
                  pageIndex: Number.isFinite(pageNum) && pageNum >= 1 ? Math.max(0, Math.floor(pageNum) - 1) : undefined,
                });
              }
              const location = annKey
                ? { annotationKey: annKey }
                : Number.isFinite(pageNum) && pageNum >= 1
                ? { pageIndex: Math.max(0, Math.floor(pageNum) - 1) }
                : undefined;
              const reader = await Zotero.Reader.open(
                target.id,
                location,
                openInWin ? { openInWindow: true, openInBackground: false } : { openInBackground: false }
              );
              if (reader && typeof reader.navigate === "function" && location) {
                try { await reader.navigate(location); } catch (_) {}
              }
              if (!openInWin) Zotero.getMainWindow()?.focus?.();
              return true;
            }
            if (openInWin && target.isNote && target.isNote() && pgz && typeof pgz.openZoteroNoteTarget === "function") {
              return await pgz.openZoteroNoteTarget(target.id, { openInWindow: true });
            }
            const zp = Zotero.getActiveZoteroPane?.() || Zotero.getMainWindow()?.ZoteroPane;
            if (zp && typeof zp.selectItem === "function") {
              await zp.selectItem(target.id);
              (zp.document?.defaultView || Zotero.getMainWindow?.())?.focus?.();
              return true;
            }
          } catch (e) {
            logError(e);
          }
          return false;
        };
        const launchSafeExternalUrl = (raw) => {
          const u = String(raw || "").trim();
          if (!/^https?:\/\//i.test(u)) return;
          try { Zotero.launchURL(u); } catch (e) { logError(e); }
        };
        if (srcMode === "pdf" && it.linkUrl) {
          if (/^zotero:\/\//i.test(String(it.linkUrl).trim())) {
            void openInternalZoteroUri(it.linkUrl);
          } else {
            launchSafeExternalUrl(it.linkUrl);
          }
          return;
        }
        if (openInWin && sourceItem && sourceItem.isNote && sourceItem.isNote()) {
          if (pgz && typeof pgz.openZoteroNoteTarget === "function") {
            void pgz.openZoteroNoteTarget(sourceItem.id, { openInWindow: true });
            return;
          }
          const zp = Zotero.getActiveZoteroPane?.() || Zotero.getMainWindow()?.ZoteroPane;
          if (zp && typeof zp.openNoteWindow === "function") {
            zp.openNoteWindow(sourceItem.id);
            return;
          }
        }
        if (editor && it.text) {
          scrollEditorToText(editor, it.text);
        } else if (it.linkUrl) {
          if (/^zotero:\/\//i.test(String(it.linkUrl).trim())) {
            void openInternalZoteroUri(it.linkUrl);
          } else {
            launchSafeExternalUrl(it.linkUrl);
          }
        }
      },
      onFormatCitation: (it, fmt) => formatAnnotationCitation(it, it?.pageDisplay || "", it?.linkUrl || "", fmt),
      onOpenAporia: (dlgWin, anchorEl, ev) => {
        const targetWin = dlgWin || parentWin;
        const targetDoc = targetWin && targetWin.document;
        const pgz =
          (targetWin && targetWin.AporiaPipelineGuideZotero) ||
          Zotero.AporiaPipelineGuideZotero ||
          null;
        if (pgz && typeof pgz.handleZoteroAporiaOrbActivation === "function" && targetDoc && anchorEl) {
          pgz.handleZoteroAporiaOrbActivation(targetWin, targetDoc, anchorEl, ev, { stageId: "l1" });
          return;
        }
        const cc = Zotero.TaxonomyTriage?.api?.openCommandCenterWindow;
        if (typeof cc === "function") cc({ parentWin: targetWin, tab: "cockpit" });
        else if (prefPaneID && Zotero.Utilities?.Internal?.openPreferences) Zotero.Utilities.Internal.openPreferences(prefPaneID);
      },
    };
    const features = "chrome,dialog,dependent,centerscreen,resizable,width=760,height=640" + (modal ? ",modal" : "");
    const dlg = parentWin.openDialog(
      "chrome://taxonomy-notetaker/content/digest.xhtml",
      "tnt-digest",
      features,
      io
    );
    if (dlg) {
      _openDialogs.add(dlg);
      try { dlg.addEventListener?.("unload", () => _openDialogs.delete(dlg), { once: true }); } catch (_) {}
    }
    try {
      dlg?.focus?.();
    } catch (_) {}
    return { io, window: dlg };
  }

  async function openDigestFromEditor(editor, opts = {}) {
    const doc = editor?._iframeWindow?.document;
    try {
      await flushEditor(editor);
      const src = editor?._item;
      const html = src?.getNote ? src.getNote() : "";
      const title = src?.getNoteTitle ? src.getNoteTitle() : "Note";
      const noteDigest = extractTaxonomyDigest(html, title);
      let pdfItems = [];
      let pdfAttachments = [];
      if (src?.parentID) {
        try {
          const parent = await Zotero.Items.getAsync(src.parentID);
          if (parent) {
            pdfAttachments = await resolvePDFAttachmentsFromItems([parent]);
            if (pdfAttachments.length) {
              const pdfDig = await extractPDFAnnotationDigest(pdfAttachments, { title });
              pdfItems = pdfDig.items || [];
            }
          }
        } catch (_) {}
      }
      if (!noteDigest.items.length && !pdfItems.length) {
        if (doc && !isDead(doc)) showInlineNotice(doc, "No color-coded passages or PDF annotations found yet.", 2600);
        return null;
      }
      return openDigestDialog({
        win: editor?._iframeWindow?.browsingContext?.topChromeWindow || Zotero.getMainWindow(),
        title,
        noteItems: noteDigest.items,
        pdfItems,
        editor,
        sourceItem: src,
        pdfAttachments,
        modal: Boolean(opts.modal),
      });
    } catch (e) {
      logError(e);
      if (doc && !isDead(doc)) showInlineNotice(doc, `Interactive Digest failed: ${e.message || e}`, 3600);
      return null;
    }
  }

  async function openDigestFromItems(items, opts = {}) {
    const win = opts.win || Zotero.getMainWindow();
    const arr = Array.isArray(items) ? items : items ? [items] : [];
    const atts = await resolvePDFAttachmentsFromItems(arr);
    const notes = arr.filter((it) => it && !it.deleted && it.isNote && it.isNote());
    let noteItems = [];
    let title = "";
    for (const n of notes) {
      const t = n.getNoteTitle ? n.getNoteTitle() : "Note";
      if (!title) title = t;
      const dig = extractTaxonomyDigest(n.getNote ? n.getNote() : "", t);
      noteItems.push(...dig.items);
    }
    let pdfItems = [];
    if (atts.length) {
      const parent = atts[0].parentID ? await Zotero.Items.getAsync(atts[0].parentID) : null;
      if (!title) title = parent?.getField?.("title") || atts[0].getField?.("title") || "PDF Annotations";
      const pdfDig = await extractPDFAnnotationDigest(atts, { title });
      pdfItems = pdfDig.items || [];
    }
    if (!noteItems.length && !pdfItems.length) {
      if (!opts.silent) toastError(win, "Taxonomy Note-Taker", "No color-coded passages or PDF annotations found in selection.");
      return null;
    }
    return openDigestDialog({
      win,
      title: title || "Taxonomy Digest",
      noteItems,
      pdfItems,
      initialSource: noteItems.length ? "note" : "pdf",
      sourceItem: notes[0] || atts[0] || null,
      pdfAttachments: atts,
      modal: Boolean(opts.modal),
    });
  }

  async function copyDigestFromEditor(editor) {
    const doc = editor?._iframeWindow?.document;
    try {
      await flushEditor(editor);
      const item = editor?._item;
      const html = item?.getNote ? item.getNote() : "";
      const title = item?.getNoteTitle ? item.getNoteTitle() : "";
      const digest = extractTaxonomyDigest(html, title);
      if (!digest.items.length) {
        if (doc && !isDead(doc)) showInlineNotice(doc, "No color-coded passages found in this note yet.", 2600);
        return digest;
      }
      Cc["@mozilla.org/widget/clipboardhelper;1"].getService(Ci.nsIClipboardHelper).copyString(digest.markdown);
      if (doc && !isDead(doc)) {
        showInlineNotice(
          doc,
          `Copied ${digest.items.length} coded passage(s) across ${digest.groups.length} categor${digest.groups.length === 1 ? "y" : "ies"}.`,
          2800
        );
      }
      return digest;
    } catch (e) {
      logError(e);
      if (doc && !isDead(doc)) showInlineNotice(doc, `Digest error: ${e.message || e}`, 3500);
      return null;
    }
  }

  /**
   * Converts Zotero Note HTML into clean Obsidian Markdown while preserving every semantic
   * highlight (<span style="background-color: #hex80">), text color (<span style="color: #HEX">),
   * and colored underline (<u style="text-decoration-color: #HEX">), stripping pasted dark-mode junk.
   */
  function noteHtmlToObsidianMarkdown(html) {
    const hostWin =
      typeof Zotero !== "undefined" && Zotero.getMainWindow
        ? Zotero.getMainWindow()
        : typeof globalThis !== "undefined"
        ? globalThis
        : null;
    if (!hostWin || typeof hostWin.DOMParser !== "function" || !html) return "";
    const parser = new hostWin.DOMParser();
    const doc = parser.parseFromString(`<div id="__tnt_md">${html}</div>`, "text/html");
    const root = doc.getElementById("__tnt_md") || doc.body;
    const alpha = /^[0-9a-f]{2}$/i.test(String(getPref("background.alpha") || ""))
      ? String(getPref("background.alpha")).toLowerCase()
      : "80";

    const walk = (node, listDepth = 0) => {
      if (!node) return "";
      if (node.nodeType === 3) return node.nodeValue || "";
      if (node.nodeType !== 1) return "";
      const tag = node.tagName.toLowerCase();
      if (tag === "script" || tag === "style") return "";
      if (tag === "br") return "\n";
      if (tag === "hr") return "\n---\n\n";

      if (tag === "ul" || tag === "ol") {
        let idx = 1;
        const lines = [];
        for (const ch of node.children) {
          if (ch.tagName.toLowerCase() !== "li") continue;
          const indent = "  ".repeat(listDepth);
          const prefix = tag === "ol" ? `${idx++}. ` : "- ";
          const body = walkChildren(ch, listDepth + 1).trim();
          if (body) lines.push(`${indent}${prefix}${body}`);
        }
        return (listDepth === 0 ? "\n" : "\n") + lines.join("\n") + (listDepth === 0 ? "\n\n" : "");
      }

      const inner = walkChildren(node, listDepth);
      if (/^h[1-6]$/.test(tag)) {
        const lvl = Number(tag[1]);
        const clean = inner.trim();
        return clean ? `${"#".repeat(lvl)} ${clean}\n\n` : "";
      }
      if (tag === "p" || tag === "div") {
        const clean = inner.replace(/\n{3,}/g, "\n\n").trim();
        return clean ? `${clean}\n\n` : "";
      }
      if (tag === "blockquote") {
        const clean = inner.trim();
        if (!clean) return "";
        return clean.split("\n").map((l) => `> ${l}`).join("\n") + "\n\n";
      }
      if (tag === "pre") {
        return `\n\`\`\`\n${node.textContent || ""}\n\`\`\`\n\n`;
      }
      if (tag === "code") {
        return `\`${node.textContent || ""}\``;
      }
      if (tag === "a") {
        const href = node.getAttribute("href") || "";
        const txt = inner.trim() || href;
        return href ? `[${txt}](${href})` : txt;
      }
      if (tag === "strong" || tag === "b") {
        return inner.trim() ? `**${inner}**` : inner;
      }
      if (tag === "em" || tag === "i") {
        return inner.trim() ? `*${inner}*` : inner;
      }
      if (tag === "s" || tag === "del" || tag === "strike") {
        return inner.trim() ? `~~${inner}~~` : inner;
      }
      if (tag === "u") {
        const uCol = node.style?.textDecorationColor || "";
        const hex = uCol ? normalizeColorToHex(uCol) : "";
        if (hex) {
          const tip = node.getAttribute("title");
          const aiAttr = node.getAttribute("data-tnt-ai") === "1" ? ' data-tnt-ai="1"' : "";
          const tipAttr = tip ? ` title="${escapeHTMLText(tip)}"` : "";
          return `<u style="text-decoration-color: ${hex}"${aiAttr}${tipAttr}>${inner}</u>`;
        }
        return `<u>${inner}</u>`;
      }
      if (tag === "span") {
        if (node.classList?.contains("math")) return node.textContent || inner;
        let out = inner;
        const bg = node.style?.backgroundColor || "";
        const fg = node.style?.color || "";
        const aiAttr = node.getAttribute("data-tnt-ai") === "1" ? ' data-tnt-ai="1"' : "";
        const tip = node.getAttribute("title");
        const tipAttr = tip ? ` title="${escapeHTMLText(tip)}"` : "";
        if (bg && isSemanticManualColor("bg", bg)) {
          const hex = normalizeColorToHex(bg);
          if (hex) out = `<span style="background-color: ${hex.toLowerCase()}${alpha}"${aiAttr}${tipAttr}>${out}</span>`;
        }
        if (fg && isSemanticManualColor("text", fg)) {
          const hex = normalizeColorToHex(fg);
          if (hex) out = `<span style="color: ${hex}"${aiAttr}${tipAttr}>${out}</span>`;
        }
        return out;
      }
      return inner;
    };

    const walkChildren = (el, listDepth) => {
      let s = "";
      for (const ch of el.childNodes) s += walk(ch, listDepth);
      return s;
    };

    return walk(root, 0).replace(/\n{3,}/g, "\n\n").trim();
  }

  async function copyEditorAsObsidianMarkdown(editor) {
    const win = editor?._iframeWindow;
    const doc = win?.document;
    try {
      let rawHtml = "";
      let isSel = false;
      if (win && !isDead(win)) {
        const sel = win.getSelection();
        if (sel && !sel.isCollapsed && sel.rangeCount > 0) {
          const tmp = doc.createElement("div");
          tmp.appendChild(sel.getRangeAt(0).cloneContents());
          rawHtml = tmp.innerHTML;
          isSel = true;
        }
      }
      if (!rawHtml) {
        await flushEditor(editor);
        rawHtml = editor?._item?.getNote ? editor._item.getNote() : "";
      }
      const md = noteHtmlToObsidianMarkdown(rawHtml);
      if (!md) {
        if (doc && !isDead(doc)) showInlineNotice(doc, "Nothing to copy.", 2000);
        return "";
      }
      Cc["@mozilla.org/widget/clipboardhelper;1"].getService(Ci.nsIClipboardHelper).copyString(md);
      if (doc && !isDead(doc)) {
        showInlineNotice(
          doc,
          `📋 Copied ${isSel ? "selection" : "note"} as Obsidian Markdown (all highlights & colors preserved!)`,
          2800
        );
      }
      return md;
    } catch (e) {
      logError(e);
      if (doc && !isDead(doc)) showInlineNotice(doc, `Copy failed: ${e.message || e}`, 3500);
      return "";
    }
  }

  // ── On-the-Fly Compact Visual Taxonomy Cards (SVG -> 2x Retina PNG & HTML) ──
  function escapeSvgXml(str) {
    return String(str || "")
      .replace(/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/g, "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function stripLeadingCardEmoji(str) {
    return String(str || "")
      .replace(/<span[^>]*>\s*[\u25CF\u25CB\u25AA\u25AB\u2022]?\s*<\/span>/gi, "")
      .replace(/^[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}\u25CF\u25CB\u25AA\u25AB\u2022\uFE0F\s]+/u, "")
      .trim();
  }

  function mixHexColor(hexA, hexB, weightA) {
    const a = hexToRgbTuple(hexA) || [100, 116, 139];
    const b = hexToRgbTuple(hexB) || [100, 116, 139];
    const w = Math.max(0, Math.min(1, Number(weightA)));
    const toH = (n) => Math.max(0, Math.min(255, Math.round(n))).toString(16).padStart(2, "0");
    return "#" + toH(a[0] * w + b[0] * (1 - w)) + toH(a[1] * w + b[1] * (1 - w)) + toH(a[2] * w + b[2] * (1 - w));
  }

  function resolveCardColors(rawHex, isLight) {
    const hex = validHex(rawHex, "#64748B");
    const isNearWhite = luminance(hex) > 0.85;
    const stroke = isLight && isNearWhite ? "#64748B" : hex;
    const fill = isLight && isNearWhite ? "#64748B" : hex;
    const accentText = isLight
      ? isNearWhite
        ? "#334155"
        : mixHexColor(hex, "#0f172a", 0.56)
      : isNearWhite
      ? "#f1f5f9"
      : mixHexColor(hex, "#ffffff", 0.62);
    return { hex, stroke, fill, accentText };
  }

  function wrapSvgCardLines(text, maxChars, maxLines = 3) {
    const clean = String(text || "").replace(/\s+/g, " ").trim();
    if (!clean) return [];
    const cap = Math.max(12, Math.floor(maxChars));
    const words = clean.split(" ");
    const lines = [];
    let cur = "";
    for (let i = 0; i < words.length; i++) {
      let w = words[i];
      if (w.length > cap) {
        if (cur) {
          lines.push(cur);
          cur = "";
        }
        while (w.length > cap) {
          lines.push(w.slice(0, cap - 1) + "-");
          w = w.slice(cap - 1);
        }
        cur = w;
      } else if (!cur) {
        cur = w;
      } else if (cur.length + 1 + w.length <= cap) {
        cur += " " + w;
      } else {
        lines.push(cur);
        cur = w;
      }
      if (lines.length >= maxLines) break;
    }
    if (cur && lines.length < maxLines) lines.push(cur);
    if (lines.length === maxLines) {
      const joined = lines.join(" ");
      if (joined.length < clean.length - 1) {
        const last = lines[maxLines - 1];
        lines[maxLines - 1] =
          (last.length >= cap - 1 ? last.slice(0, cap - 2) : last).replace(/[\s.,;:!?-]+$/, "") + "…";
      }
    }
    return lines;
  }

  function renderVisualSummaryCardSVG({
    title = "Visual Taxonomy Summary",
    groups = [],
    theme = "dark",
    subtitle = "",
    footerText = "",
    maxItemsPerGroup = 4,
  } = {}) {
    const isLight = String(theme || "dark").toLowerCase() === "light";
    const W = 760;
    const PAD_X = 28;
    const INNER_W = W - PAD_X * 2;
    const COL_GAP = 16;
    const COL_W = Math.floor((INNER_W - COL_GAP) / 2);
    const ROW_GAP = 14;

    const pal = isLight
      ? {
          bg: "#f8fafc",
          border: "#cbd5e1",
          chrome: "#eef2f6",
          chromeLine: "#cbd5e1",
          chromeText: "#334155",
          pillBg: "#e2e8f0",
          pillBorder: "#cbd5e1",
          pillText: "#0369a1",
          title: "#0f172a",
          sub: "#475569",
          body: "#1e293b",
          comment: "#475569",
          page: "#0284c7",
          footer: "#64748b",
        }
      : {
          bg: "#1f2128",
          border: "#363945",
          chrome: "#2a2d35",
          chromeLine: "#383c48",
          chromeText: "#c4c8d4",
          pillBg: "#333642",
          pillBorder: "#484d5c",
          pillText: "#9ae0ff",
          title: "#e6e9f0",
          sub: "#8b909c",
          body: "#d4d8e0",
          comment: "#9da3b0",
          page: "#58b8ff",
          footer: "#7E8386",
        };

    const normGroups = (Array.isArray(groups) ? groups : [])
      .map((g) => {
        const rawItems = Array.isArray(g?.items) ? g.items : [];
        const hex = validHex(g?.hex, "#64748B");
        const name = stripLeadingCardEmoji(g?.name || "Category");
        const label = String(g?.label || "").trim();
        return {
          hex,
          name: name || "Category",
          label,
          items: rawItems
            .filter((it) => it && String(it.text || "").trim())
            .map((it) => ({
              text: String(it.text || "").replace(/\s+/g, " ").trim(),
              comment: String(it.comment || "").replace(/\s+/g, " ").trim(),
              pageLabel: String(it.pageDisplay || it.pageLabel || "").trim(),
            })),
        };
      })
      .filter((g) => g.items.length > 0);

    const totalItems = normGroups.reduce((a, g) => a + g.items.length, 0);
    const dotColors = [
      normGroups[0]?.hex || "#FF6666",
      normGroups[1]?.hex || "#FFD400",
      normGroups[2]?.hex || "#5FB236",
    ];

    const cleanTitle = stripLeadingCardEmoji(title) || "Taxonomy Summary";
    const titleLines = wrapSvgCardLines(cleanTitle, 64, 2);
    const badgeStr =
      normGroups.length > 0
        ? `${totalItems} passage${totalItems === 1 ? "" : "s"} · ${normGroups.length} categor${normGroups.length === 1 ? "y" : "ies"}`
        : "Taxonomy Card";
    const subStr =
      subtitle ||
      (normGroups.length > 0
        ? `${totalItems} coded passage${totalItems === 1 ? "" : "s"} across ${normGroups.length} taxonomy categor${normGroups.length === 1 ? "y" : "ies"} · Live custom palette colors`
        : "Highlight or AI Zing passages, then insert a Visual Taxonomy Summary Card");

    const measureBox = (g, boxW) => {
      const c = resolveCardColors(g.hex, isLight);
      const countStr = ` (${g.items.length})`;
      const maxHeadChars = Math.floor((boxW - 60) / 6.7);
      const availLabel = maxHeadChars - g.name.length - countStr.length - 3;
      let shortLabel = "";
      if (g.label && availLabel >= 8) {
        shortLabel =
          g.label.length > availLabel
            ? g.label.slice(0, availLabel - 1).replace(/[\s,;:.-]+$/, "") + "…"
            : g.label;
      }
      let headText = `${g.name}${shortLabel ? ` — ${shortLabel}` : ""}${countStr}`;
      if (headText.length > maxHeadChars) {
        const availName = Math.max(8, maxHeadChars - countStr.length - 1);
        headText = `${g.name.slice(0, availName).replace(/[\s,;:.-]+$/, "")}…${countStr}`;
      }
      const bannerW = Math.min(boxW - 28, Math.max(132, Math.round(headText.length * 6.9 + 42)));

      const bodyMaxChars = Math.floor((boxW - 50) / 6.65);
      const maxLinesPerItem = boxW > 500 ? 2 : 3;
      const capItems = Math.max(1, Number(maxItemsPerGroup) || 4);
      const shown = g.items.slice(0, capItems);
      const overflow = Math.max(0, g.items.length - shown.length);

      const renderedItems = [];
      let y = 50;
      for (const it of shown) {
        const pTag = it.pageLabel ? ` (${/^p\./i.test(it.pageLabel) ? it.pageLabel : `p. ${it.pageLabel}`})` : "";
        const quoteBody = it.text.length > 185 ? it.text.slice(0, 184).trim() + "…" : it.text;
        const lines = wrapSvgCardLines(`“${quoteBody}”`, bodyMaxChars, maxLinesPerItem);
        const itemStartY = y;
        y += lines.length * 16.5;
        let commentLines = [];
        let commentStartY = 0;
        if (it.comment) {
          y += 2;
          commentStartY = y;
          commentLines = wrapSvgCardLines(`Note: ${it.comment}`, Math.floor((boxW - 66) / 6.1), 2);
          y += commentLines.length * 14.5;
        }
        y += 7;
        renderedItems.push({ lines, itemStartY, pTag, commentLines, commentStartY });
      }
      if (overflow > 0) y += 14;
      const h = Math.max(82, Math.ceil(y + 8));
      return { g, c, boxW, h, headText, bannerW, renderedItems, overflow };
    };

    const rows = [];
    if (normGroups.length === 0) {
      rows.push({ kind: "empty", h: 74 });
    } else if (normGroups.length === 1) {
      rows.push({ kind: "full", box: measureBox(normGroups[0], INNER_W) });
    } else {
      let rest = normGroups.slice();
      if (rest.length % 2 === 1) {
        let bestIdx = 0;
        for (let i = 1; i < rest.length; i++) {
          if (rest[i].items.length > rest[bestIdx].items.length) bestIdx = i;
        }
        const [hero] = rest.splice(bestIdx, 1);
        rows.push({ kind: "full", box: measureBox(hero, INNER_W) });
      }
      for (let i = 0; i < rest.length; i += 2) {
        const left = measureBox(rest[i], COL_W);
        const right = measureBox(rest[i + 1], COL_W);
        const rowH = Math.max(left.h, right.h);
        left.h = rowH;
        right.h = rowH;
        rows.push({ kind: "pair", left, right, h: rowH });
      }
    }

    const headerEndY = 66 + (titleLines.length - 1) * 21 + 22;
    let curY = headerEndY + 12;
    const placed = [];
    for (const r of rows) {
      placed.push(Object.assign({ y: curY }, r));
      curY += (r.kind === "full" ? r.box.h : r.h) + ROW_GAP;
    }
    const totalH = Math.ceil(curY + 26);

    const renderBoxSvg = (b, x, y) => {
      const parts = [
        `  <g transform="translate(${x}, ${y})">`,
        `    <rect width="${b.boxW}" height="${b.h}" rx="8" fill="${b.c.fill}" fill-opacity="${isLight ? "0.09" : "0.11"}" stroke="${b.c.stroke}" stroke-opacity="${isLight ? "0.42" : "0.38"}" stroke-width="1"/>`,
        `    <rect x="0" y="0" width="4" height="${b.h}" rx="2" fill="${b.c.stroke}"/>`,
        `    <rect x="14" y="10" width="${b.bannerW}" height="24" rx="5" fill="${b.c.fill}" fill-opacity="${isLight ? "0.18" : "0.22"}"/>`,
        `    <circle cx="28" cy="22" r="5" fill="${b.c.stroke}"/>`,
        `    <text x="40" y="26.5" font-size="12" font-weight="700" fill="${b.c.accentText}">${escapeSvgXml(b.headText)}</text>`,
      ];
      for (const item of b.renderedItems) {
        parts.push(`    <circle cx="22" cy="${Math.round(item.itemStartY - 4)}" r="2.5" fill="${b.c.accentText}"/>`);
        for (let li = 0; li < item.lines.length; li++) {
          const ly = Math.round(item.itemStartY + li * 16.5);
          const isLast = li === item.lines.length - 1;
          const pSpan =
            isLast && item.pTag
              ? ` <tspan fill="${pal.page}" font-size="11" font-weight="600">${escapeSvgXml(item.pTag.trim())}</tspan>`
              : "";
          parts.push(`    <text x="32" y="${ly}" font-size="11.8" fill="${pal.body}">${escapeSvgXml(item.lines[li])}${pSpan}</text>`);
        }
        if (item.commentLines.length) {
          parts.push(`    <circle cx="38" cy="${Math.round(item.commentStartY - 3)}" r="2" fill="${pal.footer}"/>`);
          for (let ci = 0; ci < item.commentLines.length; ci++) {
            const cy = Math.round(item.commentStartY + ci * 14.5);
            parts.push(
              `    <text x="47" y="${cy}" font-size="11" font-style="italic" fill="${pal.comment}">${escapeSvgXml(item.commentLines[ci])}</text>`
            );
          }
        }
      }
      if (b.overflow > 0) {
        parts.push(
          `    <text x="32" y="${b.h - 12}" font-size="10.8" font-style="italic" fill="${pal.comment}">+${b.overflow} more coded passage${b.overflow === 1 ? "" : "s"} in note</text>`
        );
      }
      parts.push("  </g>");
      return parts.join("\n");
    };

    const pillW = Math.min(240, Math.max(128, Math.round(badgeStr.length * 6.4 + 26)));
    const pillX = W - 16 - pillW;
    const footer = footerText || "Generated on the fly by Taxonomy Note-Taker · Colored dynamically from your active palette";

    const svg = [
      `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${totalH}" viewBox="0 0 ${W} ${totalH}" font-family="system-ui, -apple-system, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif">`,
      `  <rect width="${W}" height="${totalH}" rx="12" fill="${pal.bg}" stroke="${pal.border}" stroke-width="1"/>`,
      `  <path d="M 12 0 H ${W - 12} A 12 12 0 0 1 ${W} 12 V 40 H 0 V 12 A 12 12 0 0 1 12 0 Z" fill="${pal.chrome}"/>`,
      `  <line x1="0" y1="40" x2="${W}" y2="40" stroke="${pal.chromeLine}" stroke-width="1"/>`,
      `  <circle cx="22" cy="20" r="6" fill="${dotColors[0]}"/>`,
      `  <circle cx="40" cy="20" r="6" fill="${dotColors[1]}"/>`,
      `  <circle cx="58" cy="20" r="6" fill="${dotColors[2]}"/>`,
      `  <text x="78" y="25" font-size="13" font-weight="600" fill="${pal.chromeText}">Visual Taxonomy Summary</text>`,
      `  <rect x="${pillX}" y="9" width="${pillW}" height="22" rx="11" fill="${pal.pillBg}" stroke="${pal.pillBorder}" stroke-width="1"/>`,
      `  <text x="${Math.round(pillX + pillW / 2)}" y="24" text-anchor="middle" font-size="11" font-weight="600" fill="${pal.pillText}">${escapeSvgXml(badgeStr)}</text>`,
      ...titleLines.map(
        (ln, idx) =>
          `  <text x="${PAD_X}" y="${66 + idx * 21}" font-size="16.5" font-weight="700" fill="${pal.title}">${escapeSvgXml(ln)}</text>`
      ),
      `  <text x="${PAD_X}" y="${headerEndY}" font-size="11.5" fill="${pal.sub}">${escapeSvgXml(subStr)}</text>`,
    ];

    for (const r of placed) {
      if (r.kind === "empty") {
        svg.push(`  <g transform="translate(${PAD_X}, ${r.y})">`);
        svg.push(`    <rect width="${INNER_W}" height="${r.h}" rx="8" fill="${pal.chrome}" stroke="${pal.border}" stroke-dasharray="4 4"/>`);
        svg.push(`    <text x="${INNER_W / 2}" y="42" text-anchor="middle" font-size="12.5" fill="${pal.sub}">No color-coded passages yet — highlight or AI Zing text, then insert this card again.</text>`);
        svg.push("  </g>");
      } else if (r.kind === "full") {
        svg.push(renderBoxSvg(r.box, PAD_X, r.y));
      } else {
        svg.push(renderBoxSvg(r.left, PAD_X, r.y));
        svg.push(renderBoxSvg(r.right, PAD_X + COL_W + COL_GAP, r.y));
      }
    }
    svg.push(`  <text x="${PAD_X}" y="${totalH - 12}" font-size="10.5" fill="${pal.footer}">${escapeSvgXml(footer)}</text>`);
    svg.push("</svg>");
    return { svg: svg.join("\n"), width: W, height: totalH };
  }

  function renderTaxonomyKeyCardSVG({ title = "Semantic Taxonomy Color Key", theme = "dark", footerText = "" } = {}) {
    const isLight = String(theme || "dark").toLowerCase() === "light";
    const W = 760;
    const PAD_X = 28;
    const INNER_W = W - PAD_X * 2;
    const COL_GAP = 14;
    const COL_W = Math.floor((INNER_W - COL_GAP) / 2);
    const ROW_GAP = 12;

    const pal = isLight
      ? {
          bg: "#f8fafc",
          border: "#cbd5e1",
          chrome: "#eef2f6",
          chromeLine: "#cbd5e1",
          chromeText: "#334155",
          pillBg: "#e2e8f0",
          pillBorder: "#cbd5e1",
          pillText: "#0369a1",
          title: "#0f172a",
          sub: "#475569",
          body: "#334155",
          kbdBg: "#e2e8f0",
          kbdText: "#334155",
          footer: "#64748b",
        }
      : {
          bg: "#1f2128",
          border: "#363945",
          chrome: "#2a2d35",
          chromeLine: "#383c48",
          chromeText: "#c4c8d4",
          pillBg: "#333642",
          pillBorder: "#484d5c",
          pillText: "#9ae0ff",
          title: "#e6e9f0",
          sub: "#8b909c",
          body: "#cfd4de",
          kbdBg: "#2e323d",
          kbdText: "#b8c0d0",
          footer: "#7E8386",
        };

    const active = visibleNumericSlots().map((s) => {
      const info = slotInfo(s);
      return {
        num: String(s),
        shortcut: `Alt+${s}`,
        hex: validHex(info.hex, "#FFD400"),
        name: stripLeadingCardEmoji(info.name) || `Color ${s}`,
        label: String(info.label || "").trim(),
      };
    });
    if (isSlotEnabled("soft")) {
      const soft = slotInfo("soft");
      active.push({
        num: "S",
        shortcut: "Alt+Shift+8",
        hex: validHex(soft.hex, "#B0B4BC"),
        name: stripLeadingCardEmoji(soft.name) || "Soft Gray",
        label: String(soft.label || "Explicit Soft Gray").trim(),
      });
    }

    const dotColors = [
      active[2]?.hex || active[0]?.hex || "#FF6666",
      active[0]?.hex || "#FFD400",
      active[3]?.hex || active[1]?.hex || "#5FB236",
    ];

    const measureSlot = (sl, boxW) => {
      const c = resolveCardColors(sl.hex, isLight);
      const labelLines = wrapSvgCardLines(sl.label || sl.hex, Math.floor((boxW - 60) / 6.3), 2);
      const h = Math.max(58, 36 + labelLines.length * 15 + 10);
      return { sl, c, boxW, h, labelLines };
    };

    const rows = [];
    for (let i = 0; i < active.length; i += 2) {
      if (i + 1 < active.length) {
        const left = measureSlot(active[i], COL_W);
        const right = measureSlot(active[i + 1], COL_W);
        const rowH = Math.max(left.h, right.h);
        left.h = rowH;
        right.h = rowH;
        rows.push({ kind: "pair", left, right, h: rowH });
      } else {
        const full = measureSlot(active[i], INNER_W);
        rows.push({ kind: "full", box: full, h: full.h });
      }
    }

    let curY = 100;
    const placed = [];
    for (const r of rows) {
      placed.push(Object.assign({ y: curY }, r));
      curY += r.h + ROW_GAP;
    }
    const totalH = Math.ceil(Math.max(180, curY + 26));

    const renderSlotSvg = (b, x, y) => {
      const numInk = luminance(b.sl.hex) > 0.45 ? "#1b1b1b" : "#ffffff";
      const kbdW = Math.max(44, b.sl.shortcut.length * 6.4 + 14);
      const kbdX = b.boxW - 12 - kbdW;
      const parts = [
        `  <g transform="translate(${x}, ${y})">`,
        `    <rect width="${b.boxW}" height="${b.h}" rx="8" fill="${b.c.fill}" fill-opacity="${isLight ? "0.09" : "0.11"}" stroke="${b.c.stroke}" stroke-opacity="${isLight ? "0.42" : "0.38"}" stroke-width="1"/>`,
        `    <rect x="0" y="0" width="4" height="${b.h}" rx="2" fill="${b.c.stroke}"/>`,
        `    <circle cx="24" cy="23" r="9.5" fill="${b.sl.hex}" stroke="${b.c.stroke}" stroke-width="1"/>`,
        `    <text x="24" y="26.5" text-anchor="middle" font-size="10" font-weight="700" fill="${numInk}">${escapeSvgXml(b.sl.num)}</text>`,
        `    <text x="42" y="27" font-size="13" font-weight="700" fill="${b.c.accentText}">${escapeSvgXml(b.sl.name)}</text>`,
        `    <rect x="${kbdX}" y="13" width="${kbdW}" height="18" rx="5" fill="${pal.kbdBg}"/>`,
        `    <text x="${Math.round(kbdX + kbdW / 2)}" y="25.5" text-anchor="middle" font-size="10" font-weight="600" fill="${pal.kbdText}">${escapeSvgXml(b.sl.shortcut)}</text>`,
      ];
      for (let li = 0; li < b.labelLines.length; li++) {
        parts.push(
          `    <text x="42" y="${45 + li * 15}" font-size="11.4" fill="${pal.body}">${escapeSvgXml(b.labelLines[li])}</text>`
        );
      }
      parts.push("  </g>");
      return parts.join("\n");
    };

    const badgeStr = `${active.length} Active Categor${active.length === 1 ? "y" : "ies"}`;
    const pillW = Math.max(128, Math.round(badgeStr.length * 6.5 + 24));
    const pillX = W - 16 - pillW;
    const footer = footerText || "Taxonomy Note-Taker · Dynamic Color Key Card (Alt+1..9 text · Alt+Shift+1..7 highlight · U underline)";

    const svg = [
      `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${totalH}" viewBox="0 0 ${W} ${totalH}" font-family="system-ui, -apple-system, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif">`,
      `  <rect width="${W}" height="${totalH}" rx="12" fill="${pal.bg}" stroke="${pal.border}" stroke-width="1"/>`,
      `  <path d="M 12 0 H ${W - 12} A 12 12 0 0 1 ${W} 12 V 40 H 0 V 12 A 12 12 0 0 1 12 0 Z" fill="${pal.chrome}"/>`,
      `  <line x1="0" y1="40" x2="${W}" y2="40" stroke="${pal.chromeLine}" stroke-width="1"/>`,
      `  <circle cx="22" cy="20" r="6" fill="${dotColors[0]}"/>`,
      `  <circle cx="40" cy="20" r="6" fill="${dotColors[1]}"/>`,
      `  <circle cx="58" cy="20" r="6" fill="${dotColors[2]}"/>`,
      `  <text x="78" y="25" font-size="13" font-weight="600" fill="${pal.chromeText}">Visual Taxonomy Key</text>`,
      `  <rect x="${pillX}" y="9" width="${pillW}" height="22" rx="11" fill="${pal.pillBg}" stroke="${pal.pillBorder}" stroke-width="1"/>`,
      `  <text x="${Math.round(pillX + pillW / 2)}" y="24" text-anchor="middle" font-size="11" font-weight="600" fill="${pal.pillText}">${escapeSvgXml(badgeStr)}</text>`,
      `  <text x="${PAD_X}" y="68" font-size="16.5" font-weight="700" fill="${pal.title}">${escapeSvgXml(stripLeadingCardEmoji(title) || "Semantic Taxonomy Color Key")}</text>`,
      `  <text x="${PAD_X}" y="86" font-size="11.5" fill="${pal.sub}">Active semantic coding palette · Live colors, keyboard shortcuts &amp; analytical meanings</text>`,
    ];
    for (const r of placed) {
      if (r.kind === "full") svg.push(renderSlotSvg(r.box, PAD_X, r.y));
      else {
        svg.push(renderSlotSvg(r.left, PAD_X, r.y));
        svg.push(renderSlotSvg(r.right, PAD_X + COL_W + COL_GAP, r.y));
      }
    }
    svg.push(`  <text x="${PAD_X}" y="${totalH - 12}" font-size="10.5" fill="${pal.footer}">${escapeSvgXml(footer)}</text>`);
    svg.push("</svg>");
    return { svg: svg.join("\n"), width: W, height: totalH };
  }

  async function rasterizeSvgCardToPng(hostWin, svgMarkup, width, height, scale = 2) {
    const svgDataUrl = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svgMarkup)}`;
    const w = Math.max(64, Math.round(Number(width) || 680));
    const h = Math.max(64, Math.round(Number(height) || 240));
    const dpr = Math.max(1, Math.min(3, Number(scale) || 2));
    try {
      const doc = hostWin && hostWin.document;
      const ImgCtor = (hostWin && hostWin.Image) || (typeof Image === "function" ? Image : null);
      if (!doc || !ImgCtor) {
        return { blob: hostWin?.Blob ? new hostWin.Blob([svgMarkup], { type: "image/svg+xml" }) : null, dataUrl: svgDataUrl, isPng: false };
      }
      const canvas = typeof doc.createElementNS === "function"
        ? doc.createElementNS("http://www.w3.org/1999/xhtml", "canvas")
        : doc.createElement("canvas");
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      const ctx = canvas.getContext && canvas.getContext("2d");
      if (!ctx) {
        return { blob: hostWin?.Blob ? new hostWin.Blob([svgMarkup], { type: "image/svg+xml" }) : null, dataUrl: svgDataUrl, isPng: false };
      }
      const img = new ImgCtor();
      await new Promise((resolve, reject) => {
        const timer = hostWin && typeof hostWin.setTimeout === "function"
          ? hostWin.setTimeout(() => reject(new Error("SVG rasterize timeout")), 2000)
          : null;
        img.onload = () => {
          if (timer && hostWin.clearTimeout) hostWin.clearTimeout(timer);
          resolve();
        };
        img.onerror = (err) => {
          if (timer && hostWin.clearTimeout) hostWin.clearTimeout(timer);
          reject(err || new Error("SVG image load error"));
        };
        img.src = svgDataUrl;
      });
      ctx.scale(dpr, dpr);
      ctx.drawImage(img, 0, 0, w, h);
      const pngDataUrl = canvas.toDataURL("image/png");
      const pngBlob = await new Promise((resolve) => {
        if (typeof canvas.toBlob === "function") {
          canvas.toBlob((b) => resolve(b), "image/png");
        } else {
          resolve(null);
        }
      });
      if (pngBlob) {
        return { blob: pngBlob, dataUrl: pngDataUrl, isPng: true };
      }
    } catch (err) {
      logError(err);
    }
    return {
      blob: hostWin?.Blob ? new hostWin.Blob([svgMarkup], { type: "image/svg+xml" }) : null,
      dataUrl: svgDataUrl,
      isPng: false,
    };
  }

  async function insertSvgCardAsEmbeddedImage(editor, rendered, altText) {
    const win = editor?._iframeWindow;
    const hostWin = Zotero.getMainWindow() || win;
    const noteItem = editor?._item;
    if (!noteItem || !rendered?.svg) return false;

    const raster = await rasterizeSvgCardToPng(hostWin, rendered.svg, rendered.width, rendered.height, 2);
    let attachmentKey = "";
    if (raster.blob && typeof Zotero.Attachments?.importEmbeddedImage === "function") {
      try {
        const imgAtt = await Zotero.Attachments.importEmbeddedImage({
          blob: raster.blob,
          parentItemID: noteItem.id,
          saveOptions: editor.instanceID ? { notifierData: { noteEditorID: editor.instanceID } } : undefined,
        });
        if (imgAtt && imgAtt.key) attachmentKey = imgAtt.key;
      } catch (err) {
        logError(err);
      }
    }

    const previewSrc = raster.dataUrl;
    const core = getCore(editor);
    const view = core?.view;
    if (view && win && !isDead(win)) {
      try {
        const state = view.state;
        const imgType = state.schema.nodes.image;
        const paraType = state.schema.nodes.paragraph;
        if (imgType && paraType) {
          const attrs = Cu.cloneInto(
            {
              src: previewSrc,
              alt: String(altText || "Visual Taxonomy Card"),
              title: String(altText || "Visual Taxonomy Card"),
              width: rendered.width,
              height: rendered.height,
              attachmentKey: attachmentKey || null,
            },
            win
          );
          const imgNode = imgType.create(attrs);
          const paraNode = paraType.create(null, imgNode);
          const $to = state.doc.resolve(Math.min(state.selection.to, state.doc.content.size));
          const insertPos = $to.depth >= 1 ? $to.after(1) : state.doc.content.size;
          const tr = state.tr.insert(Math.min(insertPos, state.doc.content.size), paraNode);
          view.dispatch(tr);
          view.focus();
          return true;
        }
      } catch (err) {
        logError(err);
      }
    }

    // Fallback: write directly to note HTML if ProseMirror image node was unavailable
    const imgAttr = attachmentKey
      ? `data-attachment-key="${escapeHTMLText(attachmentKey)}"`
      : `src="${previewSrc}"`;
    return await appendHtmlBlockToNoteEditor(
      editor,
      `<p><img ${imgAttr} width="${rendered.width}" height="${rendered.height}" alt="${escapeHTMLText(altText || "Visual Taxonomy Card")}" /></p>`
    );
  }

  function buildColorKeyTableHTML() {
    const rows = [];
    for (const s of visibleNumericSlots()) {
      const info = slotInfo(s);
      const hex = validHex(info.hex, "#FFD400");
      rows.push(
        `<tr><td><code>Alt+${s}</code></td><td>${formatSlotDotHTML(hex, { includeClass: false })} <span style="color: ${hex}"><strong>${escapeHTMLText(info.name)}</strong></span></td><td>${escapeHTMLText(info.label)}</td></tr>`
      );
    }
    if (isSlotEnabled("soft")) {
      const soft = slotInfo("soft");
      const softHex = validHex(soft.hex, "#B0B4BC");
      rows.push(
        `<tr><td><code>Alt+Shift+8</code></td><td>${formatSlotDotHTML(softHex, { includeClass: false })} <span style="color: ${softHex}"><strong>${escapeHTMLText(soft.name)}</strong></span></td><td>${escapeHTMLText(soft.label)}</td></tr>`
      );
    }
    return (
      `<h2>🎨 Semantic Taxonomy Color Key</h2>` +
      `<table><thead><tr><th>Shortcut</th><th>Category</th><th>Semantic Meaning</th></tr></thead><tbody>${rows.join("")}</tbody></table>`
    );
  }

  async function appendHtmlBlockToNoteEditor(editor, htmlFragment) {
    const win = editor?._iframeWindow;
    const core = getCore(editor);
    const view = core?.view;
    // Try live ProseMirror pasteHTML after collapsing to selection end so Ctrl+Z works natively
    if (view && typeof view.pasteHTML === "function") {
      try {
        const state = view.state;
        const pos = state.selection.to;
        const TextSelection = state.selection.constructor;
        if (TextSelection && typeof TextSelection.near === "function") {
          const selEnd = TextSelection.near(state.doc.resolve(Math.min(pos, state.doc.content.size)));
          view.dispatch(state.tr.setSelection(selEnd));
        }
        view.focus();
        view.pasteHTML(`<p></p>${htmlFragment}`);
        return true;
      } catch (err) {
        logError(err);
      }
    }
    // Fallback: flush editor, append inside Zotero note schema wrapper, and saveTx
    await flushEditor(editor);
    const item = editor?._item;
    if (!item || typeof item.getNote !== "function") return false;
    if (!guardLibraryWrite(item.libraryID)) return false;
    const cur = item.getNote() || '<div data-schema-version="9"></div>';
    let next;
    if (/<\/div>\s*$/i.test(cur)) {
      next = cur.replace(/<\/div>\s*$/i, `${htmlFragment}</div>`);
    } else {
      next = `<div data-schema-version="9">${cur}${htmlFragment}</div>`;
    }
    item.setNote(next);
    await item.saveTx();
    return true;
  }

  async function insertTaxonomyCardInEditor(editor, kind = "summary-img", { theme = null } = {}) {
    const win = editor?._iframeWindow;
    const doc = win?.document;
    try {
      if (!canEdit(editor)) return null;
      const cardTheme =
        theme === "light" || theme === "dark"
          ? theme
          : win?.matchMedia?.("(prefers-color-scheme: light)")?.matches
          ? "light"
          : "dark";

      if (kind === "key-table") {
        await appendHtmlBlockToNoteEditor(editor, buildColorKeyTableHTML());
        if (doc && !isDead(doc)) showInlineNotice(doc, "📋 Inserted Taxonomy Color Key Table.", 2600);
        return true;
      }

      if (kind === "key-img") {
        const rendered = renderTaxonomyKeyCardSVG({ title: "Semantic Taxonomy Color Key", theme: cardTheme });
        let insertedImg = false;
        try {
          insertedImg = await insertSvgCardAsEmbeddedImage(editor, rendered, "Semantic Taxonomy Color Key");
        } catch (imgErr) {
          logError(imgErr);
        }
        if (!insertedImg) {
          await appendHtmlBlockToNoteEditor(editor, buildColorKeyTableHTML());
          if (doc && !isDead(doc)) showInlineNotice(doc, "📋 Inserted Color Key Table (fallback).", 3000);
        } else if (doc && !isDead(doc)) {
          showInlineNotice(doc, "🎨 Inserted Compact Vector Color Key Card.", 2800);
        }
        return rendered;
      }

      // Summary Card (Image or HTML Boxes): prefer coded passages in selection if any, else entire note
      let selHtml = "";
      if (win && !isDead(win)) {
        const sel = win.getSelection();
        if (sel && !sel.isCollapsed && sel.rangeCount > 0) {
          const tmp = doc.createElement("div");
          tmp.appendChild(sel.getRangeAt(0).cloneContents());
          selHtml = tmp.innerHTML;
        }
      }
      await flushEditor(editor);
      const item = editor?._item;
      const title = item?.getNoteTitle ? item.getNoteTitle() : "Note";
      const selDigest = selHtml ? extractTaxonomyDigest(selHtml, title) : { items: [], groups: [] };
      const fullHtml = item?.getNote ? item.getNote() : "";
      const useSel = selDigest.items.length > 0;
      const digest = useSel ? selDigest : extractTaxonomyDigest(fullHtml, title);
      if (!digest.items.length) {
        if (doc && !isDead(doc)) {
          showInlineNotice(doc, "No color-coded passages yet — highlight or AI Zing text first, or insert a Color Key Card.", 3800);
        }
        return null;
      }

      if (kind === "summary-boxes") {
        const inner = String(digest.html || "")
          .replace(/^<div[^>]*>/i, "")
          .replace(/<\/div>\s*$/i, "");
        await appendHtmlBlockToNoteEditor(editor, inner);
        if (doc && !isDead(doc)) {
          showInlineNotice(doc, `📝 Inserted Visual Summary Boxes (${digest.items.length} coded passage${digest.items.length === 1 ? "" : "s"}).`, 2800);
        }
        return digest;
      }

      // Default: "summary-img"
      const rendered = renderVisualSummaryCardSVG({
        title,
        groups: digest.groups,
        theme: cardTheme,
        subtitle: `${digest.items.length} coded passage${digest.items.length === 1 ? "" : "s"} across ${digest.groups.length} categor${digest.groups.length === 1 ? "y" : "ies"} · ${useSel ? "Selected passages" : "Active note"}`,
      });
      let insertedImg = false;
      try {
        insertedImg = await insertSvgCardAsEmbeddedImage(editor, rendered, `Visual Taxonomy Summary — ${title}`);
      } catch (imgErr) {
        logError(imgErr);
      }
      if (!insertedImg) {
        const inner = String(digest.html || "")
          .replace(/^<div[^>]*>/i, "")
          .replace(/<\/div>\s*$/i, "");
        await appendHtmlBlockToNoteEditor(editor, inner);
        if (doc && !isDead(doc)) showInlineNotice(doc, "📝 Inserted Visual Summary Boxes (fallback).", 3200);
      } else if (doc && !isDead(doc)) {
        showInlineNotice(doc, `🖼️ Inserted Visual Taxonomy Summary Card (${digest.items.length} coded passages).`, 3000);
      }
      return rendered;
    } catch (e) {
      logError(e);
      if (doc && !isDead(doc)) showInlineNotice(doc, `Insert Taxonomy Card failed: ${e.message || e}`, 4000);
      return null;
    }
  }

  async function createDigestNoteFromEditor(editor) {
    const doc = editor?._iframeWindow?.document;
    try {
      await flushEditor(editor);
      const src = editor?._item;
      if (!src) return null;
      const html = src.getNote ? src.getNote() : "";
      const title = src.getNoteTitle ? src.getNoteTitle() : "Note";
      const digest = extractTaxonomyDigest(html, title);
      if (!digest.items.length) {
        if (doc && !isDead(doc)) showInlineNotice(doc, "No color-coded passages found in this note yet.", 2600);
        return null;
      }
      if (!guardLibraryWrite(src.libraryID, { doc, what: "digest notes" })) return null;
      const note = new Zotero.Item("note");
      note.libraryID = src.libraryID;
      if (src.parentID) {
        note.parentID = src.parentID;
      } else if (src.getCollections) {
        const colls = src.getCollections();
        if (colls && colls.length) note.setCollections(colls);
      }
      note.setNote(digest.html);
      await note.saveTx();
      if (doc && !isDead(doc)) {
        showInlineNotice(
          doc,
          `Created summary note with ${digest.items.length} passage(s) across ${digest.groups.length} categor${digest.groups.length === 1 ? "y" : "ies"}.`,
          3200
        );
      }
      return note;
    } catch (e) {
      logError(e);
      if (doc && !isDead(doc)) showInlineNotice(doc, `Could not create summary note: ${e.message || e}`, 4000);
      return null;
    }
  }

  // ── Batch Update Library Notes (Preview & Apply for Colors & Fonts) ────────
  async function resolveBatchNotes(scope) {
    const seen = new Set();
    const notes = [];
    const pushNote = (it) => {
      if (it && it.isNote && it.isNote() && !it.deleted && !seen.has(it.id)) {
        seen.add(it.id);
        notes.push(it);
      }
    };

    const zp = Zotero.getActiveZoteroPane?.() || Zotero.getMainWindow()?.ZoteroPane;

    if (scope === "selected" && zp) {
      const selected = zp.getSelectedItems() || [];
      for (const it of selected) {
        if (it.isNote()) {
          pushNote(it);
        } else if (it.isRegularItem && it.isRegularItem()) {
          const childIds = it.getNotes ? it.getNotes() : [];
          for (const id of childIds) pushNote(Zotero.Items.get(id));
        }
      }
    } else if (scope === "collection" && zp) {
      const coll =
        typeof zp.getSelectedCollections === "function"
          ? zp.getSelectedCollections()?.[0] || null
          : zp.getSelectedCollection && zp.getSelectedCollection();
      if (coll) {
        const items = coll.getChildItems(false, false) || [];
        for (const it of items) {
          if (it.isNote()) pushNote(it);
          else if (it.isRegularItem && it.isRegularItem()) {
            const childIds = it.getNotes ? it.getNotes() : [];
            for (const id of childIds) pushNote(Zotero.Items.get(id));
          }
        }
      }
    } else {
      const libIDs = zp && typeof zp.getSelectedLibraryIDs === "function" ? zp.getSelectedLibraryIDs() : null;
      const libID = (libIDs && libIDs.length ? libIDs[0] : null) || Zotero.Libraries.userLibraryID;
      const s = new Zotero.Search();
      s.libraryID = libID;
      s.addCondition("itemType", "is", "note");
      const ids = await s.search();
      const loaded = await Zotero.Items.getAsync(ids);
      for (const it of loaded) pushNote(it);
    }
    return notes;
  }

  function transformNoteHTML(html, opts, domParser) {
    let changes = 0;

    const colorAction = opts.colorAction || "none";
    const fromHex = validHex(opts.fromColor, "");
    const toHex = validHex(opts.toColor, "");
    const stripInlineFonts = !!opts.stripInlineFonts;

    if (opts.colorAction === "recolor_all_marks" && _notetakerCore?.applyBatchRecolorToText && fromHex && toHex) {
      const reRes = _notetakerCore.applyBatchRecolorToText(html, {
        mode: "recolor",
        fromHex,
        toHex,
        backgroundAlpha: getPref("background.alpha") || "80",
        isHtmlOnly: true,
        targets: { text: true, highlight: true, underline: true, subcode: true },
        includeAi: true,
      });
      if (!stripInlineFonts) {
        return { changed: reRes.changed, changes: reRes.changes, html: reRes.text, byTarget: reRes.byTarget };
      }
      html = reRes.text;
      changes += reRes.changes;
    }

    const doc = domParser.parseFromString(`<!doctype html><html><body>${html}</body></html>`, "text/html");
    const root = doc.body;

    const allEls = [...root.querySelectorAll("*")];
    for (const el of allEls) {
      const tag = el.tagName.toLowerCase();
      const style = el.style;
      if (!style) continue;

      if (stripInlineFonts && style.fontFamily) {
        style.removeProperty("font-family");
        changes++;
      }

      if (colorAction === "replace" && fromHex && toHex) {
        if (style.color && normalizeColorToHex(style.color) === fromHex) {
          style.setProperty("color", toHex);
          changes++;
        }
      } else if (colorAction === "strip_specific" && fromHex) {
        if (style.color && normalizeColorToHex(style.color) === fromHex) {
          style.removeProperty("color");
          changes++;
        }
      } else if (colorAction === "strip_all_text") {
        if (style.color) {
          style.removeProperty("color");
          changes++;
        }
      } else if (colorAction === "strip_all_marks") {
        if (style.color) {
          style.removeProperty("color");
          changes++;
        }
        if (style.backgroundColor && !el.classList.contains("highlight")) {
          style.removeProperty("background-color");
          changes++;
        }
        if (tag === "u" && style.textDecorationColor) {
          style.removeProperty("text-decoration-color");
          changes++;
        }
      }

      if (el.hasAttribute("style") && !el.getAttribute("style").trim()) {
        el.removeAttribute("style");
      }
      // Unwrap empty bare <span> elements that had all styling removed
      if (tag === "span" && el.attributes.length === 0 && el.parentNode) {
        while (el.firstChild) el.parentNode.insertBefore(el.firstChild, el);
        el.remove();
      }
    }

    return { changed: changes > 0, changes, html: root.innerHTML };
  }

  async function batchPreviewNotes(opts = {}) {
    const notes = await resolveBatchNotes(opts.scope || "library");
    const hostWin = Zotero.getMainWindow();
    const domParser = new hostWin.DOMParser();
    const perNoteMap = getPerNoteFontMap();
    let matchedNotes = 0;
    let matchedChanges = 0;
    let perNoteCleared = 0;
    const sampleTitles = [];

    for (const note of notes) {
      const html = note.getNote() || "";
      const res = transformNoteHTML(html, opts, domParser);
      const hasPerNoteFont = !!(opts.clearPerNoteFonts && perNoteMap[note.key]);
      if (hasPerNoteFont) perNoteCleared++;
      if (res.changed || hasPerNoteFont) {
        matchedNotes++;
        matchedChanges += res.changes + (hasPerNoteFont ? 1 : 0);
        if (sampleTitles.length < 5) {
          sampleTitles.push(note.getNoteTitle ? note.getNoteTitle().slice(0, 60) : note.key);
        }
      }
    }
    return {
      scannedNotes: notes.length,
      matchedNotes,
      matchedChanges,
      perNoteCleared,
      sampleTitles,
    };
  }

  async function batchApplyNotes(opts = {}) {
    const notes = await resolveBatchNotes(opts.scope || "library");
    const hostWin = Zotero.getMainWindow();
    const domParser = new hostWin.DOMParser();
    const perNoteMap = getPerNoteFontMap();
    let updatedNotes = 0;
    let totalChanges = 0;
    let perNoteChanged = false;

    for (const note of notes) {
      if (!inspectLibraryWriteCaps(note.libraryID).editable) continue;
      const html = note.getNote() || "";
      const res = transformNoteHTML(html, opts, domParser);
      if (res.changed) {
        note.setNote(res.html);
        await note.saveTx();
        updatedNotes++;
        totalChanges += res.changes;
      }
      if (opts.clearPerNoteFonts && perNoteMap[note.key]) {
        delete perNoteMap[note.key];
        perNoteChanged = true;
      }
    }
    if (perNoteChanged) savePerNoteFontMap(perNoteMap);
    refreshAll();
    return { scannedNotes: notes.length, updatedNotes, totalChanges, perNoteCleared: perNoteChanged };
  }

  // ── v1.10.0 Suite Health, Atelier Unlock Shimmer & 60-Second Live Playground ──
  function isAtelierUnlocked() {
    try {
      if (getPref("atelier.unlocked") === true) return true;
      if (Zotero.Prefs.get("extensions.taxonomy-triage.atelier.unlocked", true) === true) return true;
    } catch (_) {}
    return false;
  }

  function unlockAtelierThemes({ editor = null, targetEl = null, silent = false } = {}) {
    const wasUnlocked = isAtelierUnlocked();
    setPref("atelier.unlocked", true);
    setPref("atelier.showThemes", true);
    try {
      Zotero.Prefs.set("extensions.taxonomy-triage.atelier.unlocked", true, true);
      Zotero.Prefs.set("extensions.taxonomy-triage.atelier.showThemes", true, true);
      Zotero.TaxonomyTriage?.api?.unlockAtelierThemes?.({ silent: true });
    } catch (_) {}

    const doc = editor?._iframeWindow?.document;
    const barEl = targetEl || (doc && !isDead(doc) ? (doc.getElementById(AI_BAR_ID)?.classList.contains(`${NS}-visible`) ? doc.getElementById(AI_BAR_ID) : doc.getElementById(BAR_ID)) : null);
    if (barEl && barEl.classList) {
      barEl.classList.add(`${NS}-visible`);
      barEl.classList.remove(`${NS}-prismatic-shimmer`);
      void barEl.offsetWidth;
      barEl.classList.add(`${NS}-prismatic-shimmer`);
      editor?._iframeWindow?.setTimeout?.(() => {
        if (!isDead(barEl)) barEl.classList.remove(`${NS}-prismatic-shimmer`);
      }, 1550);
    }
    if (!silent && doc && !isDead(doc)) {
      showInlineNotice(
        doc,
        wasUnlocked
          ? "✨ Epoché! 4 Atelier Collector Themes active (Cyanotype · Parchment · Bauhaus · Synthwave)."
          : "✨ Epoché! Unlocked 4 Atelier Collector Visual Book Themes across Aporia Atelier!",
        3600
      );
    }
    return true;
  }

  function recordSparkleClick(opts = {}) {
    const now = Date.now();
    sparkleTapTimes = sparkleTapTimes.filter((t) => now - t <= 2200);
    sparkleTapTimes.push(now);
    if (sparkleTapTimes.length >= 5) {
      sparkleTapTimes = [];
      unlockAtelierThemes(opts);
      return true;
    }
    return false;
  }

  function getSuiteHealthStatus() {
    const bridge = getTriageBridge();
    const st = bridge?.getNoteCodingStatus?.() || null;
    const vault = String(getPref("obsidian.vault") || Zotero.Prefs.get("extensions.taxonomy-triage.obsidian.vault", true) || "").trim();
    const companions = [
      {
        id: "bridge",
        label: "Obsidian Bridge",
        active: Boolean(vault),
        version: "",
        tooltip: vault ? `Configured Obsidian vault: "${vault}"` : "Optional: configure your Obsidian vault name below for 1-click Zotero ⇄ Obsidian launch",
      },
      {
        id: "notetaker",
        label: "Note-Taker",
        active: true,
        version: addonVersion || "1.16.11",
        tooltip: "Taxonomy Note-Taker active (canonical 9-slot semantic palette)",
      },
      {
        id: "qualitative-studio",
        label: "Qualitative Studio",
        active: Boolean(Zotero.QualitativeStudio),
        version: Zotero.QualitativeStudio?.version || "",
        tooltip: Zotero.QualitativeStudio
          ? "Qualitative Studio Layer 1.5 active (6-tab CAQDAS codebook, media transcripts, triangulation & REFI-QDA)"
          : "Optional: install Qualitative Studio for Zotero CAQDAS coding, transcripts & REFI-QDA (.qdpx)",
      },
      {
        id: "triage",
        label: "Taxonomy Triage",
        active: Boolean(Zotero.TaxonomyTriage?.api),
        version: Zotero.TaxonomyTriage?.version || st?.version || "",
        tooltip: Zotero.TaxonomyTriage?.api
          ? "Taxonomy Triage active (AI Zing, multi-modality Triage & SVG/PDF Visual Books ready)"
          : "Optional: install Taxonomy Triage for verbatim PDF auto-highlighting, ✨ Zing & SVG/PDF Visual Books",
      },
      {
        id: "constellation",
        label: "Taxonomy Constellation",
        active: Boolean(Zotero.TaxonomyConstellation),
        version: Zotero.TaxonomyConstellation?.version || "",
        tooltip: Zotero.TaxonomyConstellation
          ? "Taxonomy Constellation active (cross-corpus synthesis, Toulmin map & Snowballing)"
          : "Optional: install Taxonomy Constellation for cross-corpus visual synthesis",
      },
      {
        id: "evidence-loom",
        label: "Evidence Loom",
        active: Boolean(Zotero.EvidenceLoom),
        version: Zotero.EvidenceLoom?.version || "",
        tooltip: Zotero.EvidenceLoom
          ? "Evidence Loom Layer 3.5 active (zero-CLI manuscript outliner, N_eff gauge & R&R Rebuttal Studio)"
          : "Optional: install Evidence Loom for zero-CLI Zotero manuscript weaving & .docx/.tex/.qmd/.typ compilation",
      },
      {
        id: "citation-provenance",
        label: "Citation Provenance",
        active: Boolean(Zotero.CitationProvenance),
        version: Zotero.CitationProvenance?.version || "",
        tooltip: Zotero.CitationProvenance
          ? "Citation Provenance Layer 4 active (verbatim quote verification & retraction shield)"
          : "Optional: install Citation Provenance for Zotero quote & retraction checks",
      },
      {
        id: "library-sentinel",
        label: "Library Sentinel",
        active: Boolean(Zotero.LibrarySentinel),
        version: Zotero.LibrarySentinel?.version || "",
        tooltip: Zotero.LibrarySentinel
          ? "Library Sentinel Layer 0 active (APA 7 case linter, preprint upgrades & duplicate audit)"
          : "Optional: install Library Sentinel for offline Zotero library hygiene",
      },
      {
        id: "atelier-organon",
        label: "Atelier Organon",
        active: Boolean(Zotero.AtelierOrganon),
        version: Zotero.AtelierOrganon?.version || "",
        tooltip: Zotero.AtelierOrganon
          ? "Atelier Organon Layer 5 active (multi-model AI workbench, Blueprint Studio & F4 Suite Doctor)"
          : "Optional: install Atelier Organon for Zotero multi-model AI synthesis & Visual Blueprints",
      },
    ];
    const providerSummary = st
      ? `${st.provider} (${st.model})`
      : "Offline / Manual Mode (install Taxonomy Triage for BYOK / Local Ollama AI)";
    return {
      companions,
      providerSummary,
      atelierUnlocked: isAtelierUnlocked(),
    };
  }


  // ── Shared Group Libraries: write preflight & Pinned Lab Standard (v1.11.0) ──

  const GROUP_PIN_TAG = "#group-methodology-pin";

  /** Live library permissions (personal libraries are always editable). Never throws. */
  function inspectLibraryWriteCaps(libraryID = null) {
    try {
      const libID = libraryID || Zotero.Libraries.userLibraryID;
      const lib = Zotero.Libraries.get(libID);
      if (!lib) return { libraryID: libID, isGroup: false, editable: true, filesEditable: true, name: "My Library" };
      const isGroup = lib.libraryType === "group";
      const editable = lib.editable !== false;
      return {
        libraryID: libID,
        isGroup,
        groupID: isGroup ? lib.groupID || lib.id : null,
        editable,
        filesEditable: editable && lib.filesEditable !== false,
        name: String(lib.name || (isGroup ? "Group Library" : "My Library")),
        badgeLabel: !isGroup ? "Personal RW" : !editable ? "Read-Only" : lib.filesEditable === false ? "Notes-Only" : "Group Editable",
      };
    } catch (_) {
      return { libraryID, isGroup: false, editable: true, filesEditable: true, name: "My Library", badgeLabel: "Personal RW" };
    }
  }

  /** Returns false (with a clean notice) when the target library is a Read-Only Zotero Group. */
  function guardLibraryWrite(libraryID, { doc = null, what = "notes and highlights" } = {}) {
    const caps = inspectLibraryWriteCaps(libraryID);
    if (caps.editable) return true;
    const msg = `Read-Only Zotero Group: "${caps.name}" does not allow saving ${what}. Nothing was changed.`;
    try {
      if (doc && !isDead(doc) && typeof showInlineNotice === "function") showInlineNotice(doc, msg, 3600);
      else {
        const pw = new Zotero.ProgressWindow({ closeOnClick: true });
        pw.changeHeadline("Read-Only Zotero Group");
        pw.addDescription(msg);
        pw.show();
        pw.startCloseTimer(4500);
      }
    } catch (_) {}
    return false;
  }

  function decodePinEntities(str) {
    return String(str || "")
      .replace(/&lt;/g, "<")
      .replace(/&gt;/g, ">")
      .replace(/&quot;/g, '"')
      .replace(/&#39;/g, "'")
      .replace(/&nbsp;/g, " ")
      .replace(/&amp;/g, "&");
  }

  function parseGroupStandardPin(noteContent) {
    const text = String(noteContent || "");
    const candidates = [];
    const pfx = "<!-- TPT_GROUP_STANDARD_V1 ";
    const mi = text.indexOf(pfx);
    if (mi >= 0) {
      const end = text.indexOf(" -->", mi + pfx.length);
      if (end > mi) candidates.push(text.slice(mi + pfx.length, end));
    }
    const pre = /<pre[^>]*class="[^"]*tpt-group-standard-json[^"]*"[^>]*>([\s\S]*?)<\/pre>/i.exec(text);
    if (pre) candidates.push(decodePinEntities(pre[1].replace(/<br\s*\/?>/gi, "\n").replace(/<[^>]+>/g, "")));
    for (const c of candidates) {
      try {
        const obj = JSON.parse(c);
        if (obj && obj.schema === "tpt-group-standard-v1" && Array.isArray(obj.slots)) return obj;
      } catch (_) {}
    }
    return null;
  }

  function getActiveSelectedLibraryID(win = null) {
    try {
      const zp = (win && win.ZoteroPane) || Zotero.getActiveZoteroPane?.() || Zotero.getMainWindow()?.ZoteroPane;
      const id =
        zp && typeof zp.getSelectedLibraryIDs === "function"
          ? zp.getSelectedLibraryIDs()?.[0]
          : zp && typeof zp.getSelectedLibraryID === "function"
          ? zp.getSelectedLibraryID()
          : null;
      return id || Zotero.Libraries.userLibraryID;
    } catch (_) {
      return Zotero.Libraries.userLibraryID;
    }
  }

  async function getGroupStandardStatus(libraryID = null) {
    const libID = libraryID || getActiveSelectedLibraryID();
    const caps = inspectLibraryWriteCaps(libID);
    let pinned = null;
    try {
      const srch = new Zotero.Search();
      srch.libraryID = libID;
      srch.addCondition("itemType", "is", "note");
      srch.addCondition("tag", "is", GROUP_PIN_TAG);
      const ids = await srch.search();
      let best = null;
      for (const id of ids || []) {
        const n = await Zotero.Items.getAsync(id);
        if (n && !n.deleted && (!best || String(n.dateModified || "") > String(best.dateModified || ""))) best = n;
      }
      pinned = best ? parseGroupStandardPin(best.getNote()) : null;
    } catch (e) {
      logError(e);
    }
    if (!pinned) return { caps, hasStandard: false, inSync: true, paletteDriftCount: 0, bannerLabel: "" };
    let drift = 0;
    for (const p of pinned.slots) {
      const cur = slotInfo(String(p.num));
      if (!cur || String(cur.hex || "").toUpperCase() !== String(p.hex || "").toUpperCase() || String(cur.label || "").trim() !== String(p.label || "").trim()) drift++;
    }
    return {
      caps,
      pinned,
      hasStandard: true,
      inSync: drift === 0,
      paletteDriftCount: drift,
      version: String(pinned.version || "1.0"),
      packName: String(pinned.packName || "Lab Methodology Standard"),
      bannerLabel: drift ? `📌 Lab Standard v${pinned.version || "1.0"} available` : "",
    };
  }

  /** 1-click team codebook sync: applies the pinned palette to Note-Taker and the suite. */
  async function syncPaletteFromGroupStandard(libraryID = null) {
    const st = await getGroupStandardStatus(libraryID);
    if (!st.pinned) return { synced: false, reason: "No pinned lab standard in this library." };

    const slots = {};
    for (const p of st.pinned.slots) {
      if (!/^[1-9]$/.test(String(p.num))) continue;
      slots[String(p.num)] = { hex: p.hex, name: p.name, label: p.label, enabled: p.enabled !== false };
    }
    importPaletteJSON({ slots });
    try {
      syncPaletteAcrossSuite();
    } catch (e) {
      logError(e);
    }
    return { synced: true, version: st.version, packName: st.packName };
  }

  // Items-pane banner (only when Taxonomy Triage is absent, which shows its own banner)
  const TNT_BANNER_ID = "tnt-group-standard-banner";
  const tntBannerListeners = [];

  async function refreshGroupStandardBanner(win) {
    if (isDead(win) || !win.document) return;
    const doc = win.document;
    doc.getElementById(TNT_BANNER_ID)?.remove();
    if (Zotero.TaxonomyTriage?.api?.refreshGroupStandardBanner) return;
    const libID = getActiveSelectedLibraryID(win);
    if (!libID || !inspectLibraryWriteCaps(libID).isGroup) return;
    const st = await getGroupStandardStatus(libID);
    if (!st.hasStandard || st.inSync) return;
    const anchor =
      doc.getElementById("zotero-toolbar-item-tree") ||
      doc.getElementById("zotero-items-toolbar") ||
      doc.getElementById("zotero-items-pane-content");
    if (!anchor || !anchor.parentNode) return;
    const HTML_NS = "http://www.w3.org/1999/xhtml";
    const bar = doc.createElementNS(HTML_NS, "div");
    bar.id = TNT_BANNER_ID;
    bar.setAttribute("role", "status");
    bar.style.cssText = "display:flex;align-items:center;gap:8px;padding:5px 10px;font-size:12px;background:rgba(139,92,246,0.14);border-bottom:1px solid rgba(139,92,246,0.45);";
    const label = doc.createElementNS(HTML_NS, "span");
    label.style.cssText = "flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;";
    label.textContent = `${st.bannerLabel} · ${st.paletteDriftCount} palette slot(s) differ from the team codebook (${st.packName})`;
    const btn = doc.createElementNS(HTML_NS, "button");
    btn.textContent = "Sync";
    btn.addEventListener("click", async () => {
      const res = await syncPaletteFromGroupStandard(libID);
      try {
        const pw = new Zotero.ProgressWindow({ closeOnClick: true });
        pw.changeHeadline("📌 Lab Standard");
        pw.addDescription(res.synced ? `Synced Note-Taker palette to Lab Standard v${res.version}.` : res.reason);
        pw.show();
        pw.startCloseTimer(3500);
      } catch (_) {}
      refreshGroupStandardBanner(win).catch(logError);
    });
    const close = doc.createElementNS(HTML_NS, "button");
    close.textContent = "✕";
    close.addEventListener("click", () => bar.remove());
    bar.append(label, btn, close);
    anchor.parentNode.insertBefore(bar, anchor.nextSibling);
  }

  const tntBannerPendingWins = new Set();

  function attachGroupStandardBanner(win) {
    if (isDead(win) || win._tntBannerBound) return;
    win._tntBannerBound = true;
    tntBannerPendingWins.add(win);
    const bindNow = () => {
      if (isDead(win) || !tntBannerPendingWins.has(win)) return false;
      const cv = win?.ZoteroPane?.collectionsView;
      if (!cv || !cv.onSelect || typeof cv.onSelect.addListener !== "function") return false;
      tntBannerPendingWins.delete(win);
      if (tntBannerListeners.some((l) => l.win === win)) return true;
      const fn = () => refreshGroupStandardBanner(win).catch(logError);
      cv.onSelect.addListener(fn);
      tntBannerListeners.push({ win, fn });
      refreshGroupStandardBanner(win).catch(logError);
      return true;
    };
    try {
      if (bindNow()) return;
      Promise.resolve(Zotero.uiReadyPromise)
        .then(() => {
          if (!bindNow() && tntBannerPendingWins.has(win) && !isDead(win)) {
            win.setTimeout?.(() => {
              bindNow();
              tntBannerPendingWins.delete(win);
            }, 300);
          }
        })
        .catch(logError);
    } catch (e) {
      logError(e);
    }
  }

  function detachGroupStandardBanner(win) {
    if (win) {
      tntBannerPendingWins.delete(win);
      try {
        win.document?.getElementById(TNT_BANNER_ID)?.remove();
        delete win._tntBannerBound;
      } catch (_) {}
    } else {
      for (const pw of tntBannerPendingWins) {
        try {
          pw.document?.getElementById(TNT_BANNER_ID)?.remove();
          delete pw._tntBannerBound;
        } catch (_) {}
      }
      tntBannerPendingWins.clear();
    }
    for (let i = tntBannerListeners.length - 1; i >= 0; i--) {
      const l = tntBannerListeners[i];
      if (win && l.win !== win) continue;
      try {
        l.win?.ZoteroPane?.collectionsView?.onSelect?.removeListener?.(l.fn);
        l.win?.document?.getElementById(TNT_BANNER_ID)?.remove();
        delete l.win._tntBannerBound;
      } catch (_) {}
      tntBannerListeners.splice(i, 1);
    }
  }

  function syncPaletteAcrossSuite() {
    const tApi = Zotero.TaxonomyTriage?.api;
    if (tApi?.syncPaletteFromNoteTaker) {
      tApi.syncPaletteFromNoteTaker();
      return true;
    }
    return false;
  }

  function buildPlaygroundNoteHTML() {
    const h4 = slotInfo("4").hex.toLowerCase();
    const h5 = slotInfo("5").hex.toLowerCase();
    const h2 = slotInfo("2").hex.toLowerCase();
    const h7 = slotInfo("7").hex.toLowerCase();
    return [
      "<h1>🧪 60-Second Aporia Atelier Playground (CC-BY 4.0 Sandbox)</h1>",
      "<blockquote>",
      "<p><strong>Try Every Feature Right Here in 60 Seconds (Zero Downloads Required):</strong></p>",
      "<ol>",
      "<li><p><strong>10s — Manual Palette (Alt+1..9):</strong> Select any sentence in <em>Section 1</em> below to pop up the floating 9-color palette (or press <code>Alt+6</code> for Methods, <code>Alt+4</code> for Findings, <code>Alt+7</code> for Gaps).</p></li>",
      "<li><p><strong>25s — AI Semantic Zing (✨ Zing):</strong> Select <em>Section 2</em> (60+ chars) to surface the frosted-glass <strong>✨ Zing</strong> strip below your selection (when Taxonomy Triage is installed).</p></li>",
      "<li><p><strong>40s — Summary Card (📊):</strong> Click the <strong>📊</strong> button on the floating palette to compile Section 3's pre-coded highlights into a structured summary block immediately!</p></li>",
      "<li><p><strong>55s — Atelier Easter Egg (Epoché!):</strong> Press <strong>Alt+Shift+E</strong> (or rapid-click the <strong>✨</strong> sparkle icon 5×) to shimmer-unlock the 4 museum-grade <strong>Atelier Visual Book Themes</strong>.</p></li>",
      "</ol>",
      "</blockquote>",
      "<h2>1. Methods &amp; Deployment Scope (Select text here to test Alt+1..9)</h2>",
      "<p>Across fourteen consecutive months, eighteen solar-powered microclimate sensor nodes were co-deployed with public branch libraries and neighborhood cooling coalitions across three dense transit corridors (N = 18 stations, 5-minute sampling intervals) [p. 14]. Calibration audits paired low-cost aspirated thermistors against reference meteorological stations while resident stewards logged canopy shade, pavement albedo, and evening plaza occupancy in shared field ledgers [p. 15].</p>",
      "<h2>2. Empirical Cooling &amp; Governance Dynamics (Select this paragraph to test ✨ Zing)</h2>",
      "<p>Block-level street-tree corridors combined with permeable courtyard surfacing reduced nocturnal ambient temperatures by a mean of 2.4 °C compared with adjacent unshaded arterial blocks during four July heat-advisory waves (95% CI: 1.9–2.8 °C) [p. 19]. Crucially, sensor stations co-maintained by library youth fellows and tenant associations achieved 96.4% continuous data uptime, outperforming contractor-only municipal kiosks by twenty-two percentage points [p. 21].</p>",
      "<h2>3. Pre-Coded Synthesis Paragraph (Ready for 📊 Summary Card &amp; 🔍 Digest!)</h2>",
      `<p><span style="background-color: ${h5}80">Civic microclimate commons treat environmental sensing not merely as passive telemetry, but as accountable public infrastructure linking neighborhood observation to municipal adaptation budgets</span> [p. 22]. <span style="background-color: ${h4}80">Neighborhoods that paired open telemetry dashboards with quarterly cooling-charter hearings secured three times as many shade-corridor retrofits within a single budget cycle</span> [p. 23]. <span style="background-color: ${h2}80">However, short-term grant horizons and fragmented liability rules around sidewalk hardware repeatedly delayed sensor mounting on privately owned commercial facades</span> [p. 24]. <span style="background-color: ${h7}80">Future longitudinal studies should examine whether participatory thermal mapping sustains municipal maintenance funding across multi-year administrative transitions</span> [p. 26].</p>`,
    ].join("");
  }

  async function launchLivePlaygroundNote(parentWin = null) {
    const zp = Zotero.getActiveZoteroPane?.() || Zotero.getMainWindow()?.ZoteroPane || null;
    const libID =
      (zp && typeof zp.getSelectedLibraryIDs === "function"
        ? zp.getSelectedLibraryIDs()?.[0]
        : zp?.getSelectedLibraryID?.()) || Zotero.Libraries.userLibraryID;
    const col =
      (zp && typeof zp.getSelectedCollections === "function"
        ? zp.getSelectedCollections()?.[0]
        : zp?.getSelectedCollection?.()) || null;
    if (!guardLibraryWrite(libID, { what: "the playground note" })) return null;
    const note = new Zotero.Item("note");
    note.libraryID = libID;
    note.setNote(buildPlaygroundNoteHTML());
    note.addTag("#taxonomy-playground");
    if (col && col.libraryID === libID) {
      note.setCollections([col.id]);
    }
    await note.saveTx();
    try {
      await zp?.selectItem?.(note.id);
    } catch (_) {}
    return { id: note.id, key: note.key, title: "🧪 60-Second Aporia Atelier Playground" };
  }

  // ── Tools menu shortcut on main Zotero window ──────────────────────────────
  function addToolsMenuItem(win) {
    if (isDead(win) || !win.document) return;
    const doc = win.document;
    if (doc.getElementById(TOOLS_ITEM_ID)) return;
    const popup = doc.getElementById("menu_ToolsPopup");
    if (!popup) return;
    const mi = doc.createXULElement("menuitem");
    mi.id = TOOLS_ITEM_ID;
    mi.setAttribute("label", "Taxonomy Note-Taker: Batch Update Notes & Settings…");
    mi.addEventListener("command", () => {
      try {
        if (prefPaneID && Zotero.Utilities?.Internal?.openPreferences) {
          Zotero.Utilities.Internal.openPreferences(prefPaneID);
        }
      } catch (e) {
        logError(e);
      }
    });
    popup.appendChild(mi);

    const miPlay = doc.createXULElement("menuitem");
    miPlay.id = TOOLS_PLAYGROUND_ID;
    miPlay.setAttribute("label", "🧪 Taxonomy Note-Taker: Try 60-Second Live Playground Note");
    miPlay.addEventListener("command", () => {
      launchLivePlaygroundNote(win).catch(logError);
    });
    popup.appendChild(miPlay);

    const miTree = doc.createXULElement("menuitem");
    miTree.id = TOOLS_TAG_TREE_ID;
    miTree.setAttribute("label", "🌳 Taxonomy Note-Taker: Nested Tag Tree Explorer…");
    miTree.addEventListener("command", () => openTagTreeWindow(win));
    popup.appendChild(miTree);

    const miGuide = doc.createXULElement("menuitem");
    miGuide.id = "tnt-tools-visual-guide";
    miGuide.setAttribute("label", "📖 Taxonomy Note-Taker: Visual Studio Guide…");
    miGuide.addEventListener("command", () => openNoteTakerStudioGuide(win));
    popup.appendChild(miGuide);
  }

  function openNoteTakerStudioGuide(parentWin, initialTab = "bench") {
    const w = (!isDead(parentWin) && parentWin) || Zotero.getMainWindow();
    const d = w && w.document;
    const pgz = (typeof AporiaPipelineGuideZotero !== "undefined" && AporiaPipelineGuideZotero) || (w && w.AporiaPipelineGuideZotero);
    if (d && pgz && typeof pgz.openStudioGuideDialog === "function") {
      return pgz.openStudioGuideDialog(d, "taxonomy-notetaker", {
        cssUri: rootURI + "content/pipeline-guide-zotero.css",
        initialTab: initialTab || "bench",
        sourcePluginId: "zotero-taxonomy-notetaker@asstrole",
        sourcePluginName: "Taxonomy Note-Taker (Zotero)",
        actions: [
          {
            label: "🧪 Try 60-Second Live Playground",
            accent: true,
            closeOnClick: true,
            onClick: () => { launchLivePlaygroundNote(w).catch(logError); },
          },
          {
            label: "🌳 Nested Tag Tree",
            closeOnClick: true,
            onClick: () => openTagTreeWindow(w),
          },
        ],
      });
    }
    if (prefPaneID && Zotero.Utilities?.Internal?.openPreferences) {
      Zotero.Utilities.Internal.openPreferences(prefPaneID);
    }
    return null;
  }

  function removeToolsMenuItem(win) {
    if (isDead(win) || !win.document) return;
    win.document.getElementById(TOOLS_ITEM_ID)?.remove();
    win.document.getElementById(TOOLS_PLAYGROUND_ID)?.remove();
    win.document.getElementById(TOOLS_TAG_TREE_ID)?.remove();
    win.document.getElementById("tnt-tools-visual-guide")?.remove();
  }

  // ── Nested Tag Tree, Cross-PDF Annotation Links & Pinned Diagram Refs (v1.13.0) ──

  function resolveLibraryPath(libraryID) {
    try {
      const userLibID = Zotero.Libraries && Zotero.Libraries.userLibraryID;
      if (!libraryID || libraryID === userLibID) return "library";
      if (Zotero.Libraries && typeof Zotero.Libraries.get === "function") {
        const lib = Zotero.Libraries.get(libraryID);
        if (lib && lib.libraryType === "group" && lib.groupID) {
          return `groups/${lib.groupID}`;
        }
      }
    } catch (_) {}
    return "library";
  }

  function makeCompactItemLabel(item, pageLabel) {
    let who = "";
    try {
      const creators = item && typeof item.getCreators === "function" ? item.getCreators() : [];
      if (creators && creators.length) {
        who = creators[0].lastName || creators[0].name || "";
      }
    } catch (_) {}
    let year = "";
    try {
      const rawDate = item && typeof item.getField === "function" ? String(item.getField("date") || "") : "";
      const ym = /\b(1[89]\d{2}|20\d{2})\b/.exec(rawDate);
      if (ym) year = ym[1];
    } catch (_) {}
    let title = "";
    try {
      title = item && typeof item.getField === "function" ? String(item.getField("title") || "") : "";
    } catch (_) {}
    const head = [who, year].filter(Boolean).join(" ") || title.slice(0, 28) || (item && item.key) || "Highlight";
    return pageLabel ? `${head} p. ${pageLabel}` : head;
  }

  function copyAnnotationAnchor(reader, annKey) {
    try {
      const att = reader && reader.itemID ? Zotero.Items.get(reader.itemID) : null;
      if (!att || !annKey) return null;
      const ann = Zotero.Items.getByLibraryAndKey(att.libraryID, annKey);
      if (!ann) return null;
      const parent = att.parentID ? Zotero.Items.get(att.parentID) : att;
      const pageLabel = String(ann.annotationPageLabel || "").trim();
      const libPath = resolveLibraryPath(att.libraryID);
      const anchor = {
        attID: att.id,
        attKey: att.key,
        annKey: ann.key,
        pageLabel,
        parentID: parent ? parent.id : att.id,
        parentKey: parent ? parent.key : att.key,
        libraryID: att.libraryID,
        libraryPath: libPath,
        label: makeCompactItemLabel(parent, pageLabel),
        excerpt: String(ann.annotationText || "").replace(/\s+/g, " ").trim().slice(0, 120),
      };
      _copiedAnnotationAnchor = anchor;
      const qs = [];
      if (pageLabel) qs.push(`page=${encodeURIComponent(pageLabel)}`);
      qs.push(`annotation=${encodeURIComponent(ann.key)}`);
      const uri = `zotero://open-pdf/${libPath}/items/${att.key}?${qs.join("&")}`;
      try {
        const clip = Cc?.["@mozilla.org/widget/clipboardhelper;1"]?.getService?.(Ci.nsIClipboardHelper);
        if (clip && typeof clip.copyString === "function") clip.copyString(uri);
      } catch (_) {}
      return anchor;
    } catch (e) {
      logError(e);
      return null;
    }
  }

  function isLibraryEditable(libraryID) {
    if (typeof Zotero === "undefined" || !Zotero?.Libraries) return true;
    const lid = libraryID || Zotero.Libraries.userLibraryID;
    if (!lid) return true;
    try {
      const lib = typeof Zotero.Libraries.get === "function" ? Zotero.Libraries.get(lid) : null;
      if (!lib) return true;
      if (lib.libraryType === "feed") return false;
      if (lib.editable === false) return false;
    } catch (_) {}
    return true;
  }

  async function getItemByLibraryAndKeySafe(libraryID, key) {
    if (!Zotero?.Items || !key) return null;
    if (typeof Zotero.Items.getByLibraryAndKeyAsync === "function") {
      return await Zotero.Items.getByLibraryAndKeyAsync(libraryID, key);
    }
    if (typeof Zotero.Items.getByLibraryAndKey === "function") {
      return Zotero.Items.getByLibraryAndKey(libraryID, key);
    }
    return null;
  }

  async function linkAnnotationToCopied(reader, currentAnnKey, explicitRelation = null) {
    try {
      if (!_tagTreeCore || !_copiedAnnotationAnchor || !currentAnnKey) {
        return { ok: false, error: "No copied highlight anchor." };
      }
      const attB = reader && reader.itemID
        ? (typeof Zotero.Items.getAsync === "function" ? await Zotero.Items.getAsync(reader.itemID) : Zotero.Items.get(reader.itemID))
        : null;
      if (!attB || attB.deleted) return { ok: false, error: "Attachment unavailable." };
      const annB = await getItemByLibraryAndKeySafe(attB.libraryID, currentAnnKey);
      const annA = await getItemByLibraryAndKeySafe(_copiedAnnotationAnchor.libraryID, _copiedAnnotationAnchor.annKey);
      if (!annB || !annA || annA.deleted || annB.deleted) {
        return { ok: false, error: "Source or target annotation not found." };
      }
      if ((typeof annA.isAnnotation === "function" && !annA.isAnnotation()) || (typeof annB.isAnnotation === "function" && !annB.isAnnotation())) {
        return { ok: false, error: "Both endpoints must be valid annotations." };
      }
      if (!isLibraryEditable(annA.libraryID) || !isLibraryEditable(annB.libraryID)) {
        return { ok: false, error: "Cannot link annotations across read-only or feed libraries." };
      }
      if (annA.key === annB.key && annA.libraryID === annB.libraryID) {
        return { ok: false, error: "Cannot link an annotation to itself." };
      }

      let relation = explicitRelation;
      if (!relation) {
        const rels = _tagTreeCore.ANNOTATION_LINK_RELATIONS;
        const selected = { value: 0 };
        const win = Zotero.getMainWindow?.() || null;
        if (Services?.prompt?.select) {
          const picked = Services.prompt.select(
            win,
            "Link Cross-PDF Highlights",
            `Choose relationship between this highlight and "${_copiedAnnotationAnchor.label}":`,
            rels,
            selected
          );
          if (!picked) return { ok: false, cancelled: true };
          relation = rels[selected.value] || "Related";
        } else {
          relation = "Related";
        }
      }

      const parentB = attB.parentID
        ? (typeof Zotero.Items.getAsync === "function" ? await Zotero.Items.getAsync(attB.parentID) : Zotero.Items.get(attB.parentID))
        : attB;
      const parentA = _copiedAnnotationAnchor.parentID
        ? (typeof Zotero.Items.getAsync === "function" ? await Zotero.Items.getAsync(_copiedAnnotationAnchor.parentID) : Zotero.Items.get(_copiedAnnotationAnchor.parentID))
        : null;
      const pageB = String(annB.annotationPageLabel || "").trim();
      const libPathB = resolveLibraryPath(attB.libraryID);
      const labelB = makeCompactItemLabel(parentB, pageB);

      const mdToA = _tagTreeCore.buildAnnotationLinkMarkdown({
        relation,
        targetLabel: _copiedAnnotationAnchor.label,
        libraryPath: _copiedAnnotationAnchor.libraryPath,
        attachmentKey: _copiedAnnotationAnchor.attKey,
        pageLabel: _copiedAnnotationAnchor.pageLabel,
        annotationKey: _copiedAnnotationAnchor.annKey,
        excerpt: _copiedAnnotationAnchor.excerpt,
      });
      const mdToB = _tagTreeCore.buildAnnotationLinkMarkdown({
        relation,
        targetLabel: labelB,
        libraryPath: libPathB,
        attachmentKey: attB.key,
        pageLabel: pageB,
        annotationKey: annB.key,
        excerpt: String(annB.annotationText || "").replace(/\s+/g, " ").trim().slice(0, 120),
      });

      const appendLine = (cur, line) => {
        const base = String(cur || "").trim();
        if (base.indexOf(line) !== -1) return base;
        return base ? `${base}\n${line}` : line;
      };
      annB.annotationComment = appendLine(annB.annotationComment, mdToA);
      if (typeof annB.saveTx === "function") await annB.saveTx();
      annA.annotationComment = appendLine(annA.annotationComment, mdToB);
      if (typeof annA.saveTx === "function") await annA.saveTx();

      let dcLinked = false;
      if (
        parentA &&
        parentB &&
        parentA.id !== parentB.id &&
        isLibraryEditable(parentA.libraryID) &&
        isLibraryEditable(parentB.libraryID)
      ) {
        try {
          if (typeof parentA.addRelatedItem === "function" && typeof parentB.addRelatedItem === "function") {
            parentA.addRelatedItem(parentB);
            parentB.addRelatedItem(parentA);
            if (typeof parentA.saveTx === "function") await parentA.saveTx();
            if (typeof parentB.saveTx === "function") await parentB.saveTx();
            dcLinked = true;
          }
        } catch (_) {}
      }
      return { ok: true, relation, linkToA: mdToA, linkToB: mdToB, dcLinked };
    } catch (e) {
      logError(e);
      return { ok: false, error: String(e && e.message || e) };
    }
  }

  async function jumpToLinkedAnnotation(linkObj, fallbackLibraryID) {
    try {
      if (!linkObj || !linkObj.attachmentKey) return false;
      let libID = fallbackLibraryID || Zotero.Libraries?.userLibraryID || 1;
      if (linkObj.libraryPath && /^groups\/(\d+)$/i.test(linkObj.libraryPath) && Zotero.Groups?.getLibraryIDFromGroupID) {
        const gid = Number(RegExp.$1);
        const mapped = Zotero.Groups.getLibraryIDFromGroupID(gid);
        if (mapped) libID = mapped;
      }
      const targetAtt =
        typeof Zotero.Items.getByLibraryAndKeyAsync === "function"
          ? await Zotero.Items.getByLibraryAndKeyAsync(libID, linkObj.attachmentKey)
          : Zotero.Items.getByLibraryAndKey(libID, linkObj.attachmentKey);
      if (!targetAtt || targetAtt.deleted || !Zotero.Reader || typeof Zotero.Reader.open !== "function") return false;
      const pageNum = parseInt(String(linkObj.pageLabel || ""), 10);
      const location = linkObj.annotationKey
        ? { annotationKey: linkObj.annotationKey }
        : Number.isFinite(pageNum) && pageNum > 0
        ? { pageIndex: Math.max(0, pageNum - 1) }
        : undefined;
      const reader = await Zotero.Reader.open(targetAtt.id, location, { openInBackground: false });
      if (reader && typeof reader.navigate === "function" && location) {
        try {
          if (reader._initPromise) await reader._initPromise;
          await reader.navigate(location);
        } catch (_) {}
      }
      return true;
    } catch (e) {
      logError(e);
      return false;
    }
  }

  async function collectLibraryTagSnapshot(opts = {}) {
    const tagCounts = new Map();
    const items = [];
    try {
      const libIDs = [];
      if (opts && opts.libraryID) {
        libIDs.push(opts.libraryID);
      } else {
        const userLibID = Zotero.Libraries?.userLibraryID || 1;
        libIDs.push(userLibID);
        if (typeof Zotero.Libraries?.getAll === "function") {
          for (const lib of Zotero.Libraries.getAll() || []) {
            if (lib && lib.libraryID && !libIDs.includes(lib.libraryID)) libIDs.push(lib.libraryID);
          }
        }
      }
      for (const libID of libIDs) {
        const rawAll = typeof Zotero.Items?.getAll === "function" ? await Zotero.Items.getAll(libID, true, false) : [];
        const all = Array.isArray(rawAll) ? rawAll : [];
        for (const it of all) {
          if (!it || it.deleted) continue;
          if (typeof it.isRegularItem === "function" && !it.isRegularItem()) continue;
          if (typeof it.isDataLoaded === "function" && !it.isDataLoaded("tags") && typeof it.loadDataType === "function") {
            try { await it.loadDataType("tags"); } catch (_) {}
          }
          const rawTags = typeof it.getTags === "function" && (typeof it.isDataLoaded !== "function" || it.isDataLoaded("tags")) ? it.getTags() : [];
          const tags = (rawTags || []).map((t) => String(typeof t === "string" ? t : (t && t.tag) || "").trim()).filter(Boolean);
          if (!tags.length) continue;
          for (const t of tags) tagCounts.set(t, (tagCounts.get(t) || 0) + 1);
          let title = "";
          let year = "";
          let creators = "";
          try { title = typeof it.getField === "function" ? String(it.getField("title") || "") : ""; } catch (_) {}
          try {
            const ym = /\b(1[89]\d{2}|20\d{2})\b/.exec(typeof it.getField === "function" ? String(it.getField("date") || "") : "");
            if (ym) year = ym[1];
          } catch (_) {}
          try {
            const cs = typeof it.getCreators === "function" ? it.getCreators() : [];
            creators = (cs || []).slice(0, 2).map((c) => c.lastName || c.name || "").filter(Boolean).join(", ");
          } catch (_) {}
          let itemType = "";
          try {
            itemType =
              (typeof Zotero.ItemTypes?.getName === "function" && it.itemTypeID
                ? Zotero.ItemTypes.getName(it.itemTypeID)
                : it.itemType) || "";
          } catch (_) {}
          items.push({ key: it.key || String(it.id), itemID: it.id, libraryID: libID, itemType, title, year, creators, tags });
        }
      }
    } catch (e) {
      logError(e);
    }
    const tree = _tagTreeCore ? _tagTreeCore.buildNestedTagTree(items) : [];
    return { items, tagCounts, tree };
  }

  async function renameTagSubtree(oldPrefix, newPrefix, opts = {}) {
    if (!_tagTreeCore) return { ok: false, error: "Tag tree core unavailable." };
    const snap = await collectLibraryTagSnapshot(opts);
    const plan = _tagTreeCore.planSubtreeTagRename(snap.tagCounts, oldPrefix, newPrefix);
    if (!plan.valid) return { ok: false, error: plan.error, plan };
    const changeMap = new Map(plan.changes.map((c) => [c.oldTag, c.newTag]));
    let updatedItems = 0;
    try {
      const libIDs = [];
      if (opts && opts.libraryID) {
        if (!isLibraryEditable(opts.libraryID)) {
          return { ok: false, error: "Selected library is read-only or a feed and cannot be edited.", plan };
        }
        libIDs.push(opts.libraryID);
      } else {
        const userLibID = Zotero.Libraries?.userLibraryID || 1;
        if (isLibraryEditable(userLibID)) libIDs.push(userLibID);
        if (typeof Zotero.Libraries?.getAll === "function") {
          for (const lib of Zotero.Libraries.getAll() || []) {
            if (!lib || !lib.libraryID) continue;
            if (lib.editable === false || lib.libraryType === "feed") continue;
            if (!libIDs.includes(lib.libraryID)) libIDs.push(lib.libraryID);
          }
        }
      }
      for (const libID of libIDs) {
        if (!isLibraryEditable(libID)) continue;
        const rawAll = typeof Zotero.Items?.getAll === "function" ? await Zotero.Items.getAll(libID, false, false) : [];
        const all = Array.isArray(rawAll) ? rawAll : [];
        for (const it of all) {
          if (!it || it.deleted || typeof it.getTags !== "function") continue;
          if (!isLibraryEditable(it.libraryID || libID)) continue;
          if (typeof it.isDataLoaded === "function" && !it.isDataLoaded("tags") && typeof it.loadDataType === "function") {
            try { await it.loadDataType("tags"); } catch (_) {}
          }
          if (typeof it.isDataLoaded === "function" && !it.isDataLoaded("tags")) continue;
          const tags = (it.getTags() || []).map((t) => String(typeof t === "string" ? t : (t && t.tag) || "").trim()).filter(Boolean);
          let touched = false;
          for (const oldTag of tags) {
            if (changeMap.has(oldTag)) {
              if (typeof it.removeTag === "function") it.removeTag(oldTag);
              if (typeof it.addTag === "function") it.addTag(changeMap.get(oldTag));
              touched = true;
            }
          }
          if (touched) {
            if (typeof it.saveTx === "function") await it.saveTx();
            updatedItems += 1;
          }
        }
      }
      return { ok: true, updatedTags: plan.totalTags, updatedItems, plan };
    } catch (e) {
      logError(e);
      return { ok: false, error: String(e && e.message || e), plan };
    }
  }

  function getActiveZoteroCollection(zp) {
    if (!zp) return null;
    if (typeof zp.getSelectedCollections === "function") {
      return zp.getSelectedCollections()?.[0] || null;
    }
    return typeof zp.getSelectedCollection === "function" ? zp.getSelectedCollection() : null;
  }

  function openTagTreeWindow(parentWin) {
    const win = parentWin || Zotero.getMainWindow?.() || null;
    if (!win || typeof win.openDialog !== "function") return null;
    const dlg = win.openDialog(
      "chrome://taxonomy-notetaker/content/tag-tree-window.xhtml",
      "tnt-tag-tree-window",
      "chrome,dialog=no,resizable=yes,centerscreen,width=980,height=680"
    );
    if (dlg) {
      _openDialogs.add(dlg);
      try { dlg.addEventListener?.("unload", () => _openDialogs.delete(dlg), { once: true }); } catch (_) {}
    }
    return dlg;
  }

  async function insertPinnedDiagramRef(editor, explicitSpec = null) {
    if (!_tagTreeCore || !canEdit(editor)) return null;
    let spec = explicitSpec;
    if (!spec) {
      const win = Zotero.getMainWindow?.() || null;
      const titleBox = { value: "Comparison Figure" };
      const locBox = { value: "" };
      const srcBox = { value: "" };
      const capBox = { value: "" };
      if (!Services?.prompt?.prompt) return null;
      if (!Services.prompt.prompt(win, "Pin Comparison Diagram / Image", "Figure or plate title:", titleBox, null, {})) return null;
      if (!Services.prompt.prompt(win, "Pin Comparison Diagram / Image", "Source locator (e.g., Plate IV, Fig. 2, p. 44):", locBox, null, {})) return null;
      Services.prompt.prompt(win, "Pin Comparison Diagram / Image", "Optional URL, zotero://, obsidian://, or vault path:", srcBox, null, {});
      Services.prompt.prompt(win, "Pin Comparison Diagram / Image", "Optional analytical caption:", capBox, null, {});
      spec = { title: titleBox.value, locator: locBox.value, sourceRef: srcBox.value, caption: capBox.value };
    }
    const html = _tagTreeCore.buildPinnedDiagramHtml(spec);
    await appendHtmlBlockToNoteEditor(editor, html);
    return html;
  }

  // ── Library Item Tree Context Menu (zotero-itemmenu) ───────────────────────
  function selectionHasPDFSync(items) {
    for (const it of items || []) {
      try {
        if (!it || it.deleted) continue;
        if (isPDFAttachmentItem(it)) return true;
        if (it.isRegularItem && it.isRegularItem()) {
          const attIDs = it.getAttachments ? it.getAttachments() : [];
          if (attIDs.length) {
            for (const id of attIDs) {
              const att = Zotero.Items.get(id);
              if (!att || isPDFAttachmentItem(att)) return true;
            }
          }
        }
      } catch (_) {
        /* ignore */
      }
    }
    return false;
  }

  function attachItemMenu(win) {
    if (isDead(win) || !win.document) return;
    const doc = win.document;
    const popup = doc.getElementById("zotero-itemmenu");
    if (!popup || itemMenuListeners.some((r) => r.popup === popup)) return;

    const clear = () => {
      try {
        popup.querySelectorAll(`.${ITEM_MENU_CLASS}`).forEach((n) => n.remove());
      } catch (_) {
        /* ignore */
      }
    };

    const onShowing = (ev) => {
      if (ev.target !== popup) return;
      clear();
      if (!alive) return;
      if (Zotero.ResearcherSuiteRegistry?.isMenuConsolidated?.()) return;
      try {
        const selected = win.ZoteroPane?.getSelectedItems?.() || [];
        const hasPdf = selectionHasPDFSync(selected);
        const hasNote = selected.some((it) => it && !it.deleted && it.isNote && it.isNote());
        if (!hasPdf && !hasNote) return;

        const sep = doc.createXULElement("menuseparator");
        sep.className = ITEM_MENU_CLASS;

        const miDigest = doc.createXULElement("menuitem");
        miDigest.id = `${NS}-itemmenu-digest-modal`;
        miDigest.className = ITEM_MENU_CLASS;
        miDigest.setAttribute("label", "🔍 Interactive Taxonomy Digest…");
        miDigest.addEventListener("command", () => {
          const sel = win.ZoteroPane?.getSelectedItems?.() || selected;
          openDigestFromItems(sel, { win }).catch(logError);
        });

        popup.appendChild(sep);
        popup.appendChild(miDigest);

        if (hasPdf) {
          const miNote = doc.createXULElement("menuitem");
          miNote.id = `${NS}-itemmenu-pdf-summary`;
          miNote.className = ITEM_MENU_CLASS;
          miNote.setAttribute("label", "📊 Build Taxonomy Summary Note from PDF Annotations");
          miNote.addEventListener("command", () => {
            const sel = win.ZoteroPane?.getSelectedItems?.() || selected;
            buildPDFTaxonomySummaryNote(sel, { win }).catch(logError);
          });

          const miCopy = doc.createXULElement("menuitem");
          miCopy.id = `${NS}-itemmenu-pdf-copy`;
          miCopy.className = ITEM_MENU_CLASS;
          miCopy.setAttribute("label", "📋 Copy PDF Taxonomy Summary as Markdown");
          miCopy.addEventListener("command", () => {
            const sel = win.ZoteroPane?.getSelectedItems?.() || selected;
            buildPDFTaxonomySummaryNote(sel, { win, copyMarkdownOnly: true }).catch(logError);
          });

          const miSnap = doc.createXULElement("menuitem");
          miSnap.id = `${NS}-itemmenu-color-snap`;
          miSnap.className = ITEM_MENU_CLASS;
          miSnap.setAttribute("label", "🎨 Normalize External / E-Ink PDF Highlight Colors…");
          miSnap.addEventListener("command", () => {
            const sel = win.ZoteroPane?.getSelectedItems?.() || selected;
            openExternalHighlightNormalizerDialog(sel, win).catch(logError);
          });

          popup.appendChild(miNote);
          popup.appendChild(miCopy);
          popup.appendChild(miSnap);
        }
      } catch (e) {
        logError(e);
      }
    };

    const onHidden = (ev) => {
      if (ev.target === popup) clear();
    };

    popup.addEventListener("popupshowing", onShowing);
    popup.addEventListener("popuphidden", onHidden);
    itemMenuListeners.push({ popup, onShowing, onHidden });
  }

  function detachItemMenu(win) {
    if (isDead(win) || !win.document) return;
    const popup = win.document.getElementById("zotero-itemmenu");
    for (let i = itemMenuListeners.length - 1; i >= 0; i--) {
      const rec = itemMenuListeners[i];
      if (!popup || rec.popup === popup) {
        if (!isDead(rec.popup)) {
          try {
            rec.popup.removeEventListener("popupshowing", rec.onShowing);
            rec.popup.removeEventListener("popuphidden", rec.onHidden);
            rec.popup.querySelectorAll(`.${ITEM_MENU_CLASS}`).forEach((n) => n.remove());
          } catch (_) {
            /* ignore */
          }
        }
        itemMenuListeners.splice(i, 1);
      }
    }
  }

  // ── attach to an EditorInstance ────────────────────────────────────────────
  async function waitForCore(editor, ms = 8000) {
    const t0 = Date.now();
    while (Date.now() - t0 < ms) {
      if (!alive || isDead(editor._iframeWindow)) return false;
      const core = getCore(editor);
      if (core && core.view) return true;
      await Zotero.Promise.delay(100);
    }
    return false;
  }

  async function attachEditor(editor) {
    if (!alive || !editor || attached.has(editor.instanceID)) return;
    // Zotero calls registerEditorInstance() at the very start of EditorInstance.init(), before
    // _iframeWindow / _initPromise are assigned, so yield until they exist.
    const t0 = Date.now();
    while (alive && (!editor._iframeWindow || !editor._initPromise) && Date.now() - t0 < 10000) {
      await Zotero.Promise.delay(50);
    }
    if (!editor._iframeWindow) return;
    try {
      if (editor._initPromise) await Promise.race([editor._initPromise, Zotero.Promise.delay(8000)]);
    } catch (_) {
      /* ignore */
    }
    if (!(await waitForCore(editor))) {
      log("attach: ProseMirror core not reachable", editor.instanceID);
      return;
    }
    if (!alive || attached.has(editor.instanceID)) return;

    const win = editor._iframeWindow;
    const doc = win.document;
    const cleanups = [];
    let lastItemKey = editor._item?.key || "";

    injectCSS(doc, editor);
    cleanups.push(() => {
      doc.getElementById(STYLE_ID)?.remove();
      doc.getElementById(GFONT_ID)?.remove();
      doc.getElementById(NOTICE_ID)?.remove();
    });

    // toolbar F font picker popover + buttons
    const fontPop = createFontPopover(editor, win, doc);
    cleanups.push(() => fontPop.destroy());

    // floating bar + Aa format popover (wired to fontPop for Note Font flyout)
    const bar = createBar(editor, win, doc, fontPop);
    cleanups.push(() => bar.destroy());

    // keyboard
    const onKeyDown = (e) => {
      if (!getPref("shortcuts.enabled")) return;
      const action = shortcutAction(e);
      if (!action) return;
      const pm = doc.querySelector(".primary-editor");
      if (!pm || !(pm === e.target || pm.contains(e.target))) return;
      e.preventDefault();
      e.stopPropagation();
      if (!canEdit(editor)) return;
      if (action.openPalette) {
        bar.showAtCursor();
        return;
      }
      runAction(editor, action);
    };
    win.addEventListener("keydown", onKeyDown, true);
    cleanups.push(() => win.removeEventListener("keydown", onKeyDown, true));

    syncToolbarButtons(editor, doc, fontPop);
    const mo = new win.MutationObserver(() => {
      if (isDead(win) || isDead(doc)) return;
      const curKey = editor._item?.key || "";
      if (curKey !== lastItemKey) {
        lastItemKey = curKey;
        injectCSS(doc, editor);
      }
      if (
        (!doc.getElementById(BTN_ID) && getPref("obsidian.toolbarButton")) ||
        (!doc.getElementById(FONT_BTN_ID) && getPref("font.toolbarButton"))
      ) {
        syncToolbarButtons(editor, doc, fontPop);
      }
    });
    mo.observe(doc.body, { childList: true, subtree: true });
    cleanups.push(() => {
      mo.disconnect();
      doc.getElementById(BTN_ID)?.remove();
      doc.getElementById(FONT_BTN_ID)?.remove();
    });

    hookPopup(editor);

    attached.set(editor.instanceID, {
      editor,
      refresh() {
        injectCSS(doc, editor);
        syncToolbarButtons(editor, doc, fontPop);
        bar.invalidate();
      },
      cleanup() {
        if (isDead(win)) return;
        for (const fn of cleanups.reverse()) {
          try {
            fn();
          } catch (_) {
            /* ignore */
          }
        }
      },
    });
    log("attached to note editor", editor.instanceID);
  }

  function sweepDead() {
    const live = new Set((Zotero.Notes?._editorInstances || []).map((e) => e.instanceID));
    for (const [id, rec] of attached) {
      if (!live.has(id) || isDead(rec.editor._iframeWindow)) attached.delete(id);
    }
  }

  function refreshAll() {
    for (const rec of attached.values()) {
      try {
        rec.refresh();
      } catch (_) {
        /* ignore */
      }
    }
  }

  function patchRegister() {
    if (!Zotero.Notes || typeof Zotero.Notes.registerEditorInstance !== "function") return;
    if (_editorRegisterSubscriber) return;
    if (
      !Zotero.Notes._aporiaEditorSubscribers ||
      typeof Zotero.Notes._aporiaEditorSubscribers.add !== "function" ||
      typeof Zotero.Notes._aporiaEditorSubscribers.delete !== "function"
    ) {
      Zotero.Notes._aporiaEditorSubscribers = new Set();
    }
    const subs = Zotero.Notes._aporiaEditorSubscribers;
    _editorRegisterSubscriber = (instance) => {
      if (!alive) return;
      try {
        sweepDead();
        attachEditor(instance).catch(logError);
      } catch (e) {
        logError(e);
      }
    };
    subs.add(_editorRegisterSubscriber);
    if (!Zotero.Notes._aporiaEditorDispatcher) {
      const orig = Zotero.Notes.registerEditorInstance;
      const dispatcher = function (instance) {
        const ret = orig.apply(this, arguments);
        for (const fn of Array.from(subs)) {
          try {
            fn(instance);
          } catch (_) {}
        }
        return ret;
      };
      Zotero.Notes._aporiaEditorOrigRegister = orig;
      Zotero.Notes._aporiaEditorDispatcher = dispatcher;
      Zotero.Notes.registerEditorInstance = dispatcher;
    }
  }

  function unpatchRegister() {
    const notes = typeof Zotero !== "undefined" ? Zotero?.Notes : null;
    if (!notes) {
      _editorRegisterSubscriber = null;
      return;
    }
    const subs = notes._aporiaEditorSubscribers;
    if (_editorRegisterSubscriber && subs && typeof subs.delete === "function") {
      subs.delete(_editorRegisterSubscriber);
    }
    _editorRegisterSubscriber = null;
    if (subs && typeof subs.size === "number" && subs.size === 0 && notes._aporiaEditorDispatcher) {
      if (notes.registerEditorInstance === notes._aporiaEditorDispatcher && notes._aporiaEditorOrigRegister) {
        notes.registerEditorInstance = notes._aporiaEditorOrigRegister;
        delete notes._aporiaEditorDispatcher;
        delete notes._aporiaEditorOrigRegister;
        delete notes._aporiaEditorSubscribers;
      }
    }
  }

  // ── preferences ────────────────────────────────────────────────────────────
  async function registerPrefPane() {
    try {
      prefPaneID = await Zotero.PreferencePanes.register({
        pluginID: addonID,
        src: rootURI + "content/preferences.xhtml",
        scripts: [
          rootURI + "content/pipeline-guide-core.js",
          rootURI + "content/pipeline-guide-zotero.js",
          rootURI + "content/preferences.js",
        ],
        stylesheets: [rootURI + "content/pipeline-guide-zotero.css"],
        label: "Taxonomy Note-Taker",
        image: rootURI + "content/icons/icon.svg",
      });
    } catch (e) {
      logError(e);
    }
  }

  function observePrefs() {
    const keys = [
      "prose.enabled",
      "prose.scope",
      "prose.color",
      "prose.boldColor",
      "font.family",
      "font.size",
      "font.googleFontsFallback",
      "font.toolbarButton",
      "font.perNote",
      "background.alpha",
      "underline.thickness",
      "obsidian.toolbarButton",
      "obsidian.toolbarButtonLabel",
      "bar.showDigits",
      "bar.showModeText",
      "bar.showModeHighlight",
      "bar.showModeUnderline",
      "bar.showFormatMenu",
      "bar.showClearButton",
      "bar.showCardButton",
      "bar.showSubcodeButton",
      "bar.dockMode",
      "bar.railCollapsed",
      "bar.showPronounce",
    ];
    for (const s of [...NUMERIC_SLOTS, "soft"]) {
      keys.push(`color.${s}.enabled`, `color.${s}.hex`, `color.${s}.name`, `color.${s}.label`);
    }
    for (const k of keys) prefObservers.push(Zotero.Prefs.registerObserver(PREF + k, refreshAll, true));
  }

  // ── ResearcherSuiteRegistry bootstrap (Layer 1) ─────────────────────────────
  function ensureZoteroSuiteRegistry(hostObj, propName = "ResearcherSuiteRegistry") {
    const host = hostObj && (typeof hostObj === "object" || typeof hostObj === "function")
      ? hostObj
      : (typeof Zotero !== "undefined" ? Zotero : null);
    if (!host) return null;
    if (host[propName] && typeof host[propName].registerPlugin === "function") {
      const existing = host[propName];
      const extraListeners = new Set();
      const notifyExtra = (event, detail) => {
        for (const fn of [...extraListeners]) {
          try { fn(event, detail); } catch (_) {}
        }
      };
      if (typeof existing.subscribe !== "function" && typeof existing.onChange !== "function") {
        const polyListeners = new Set();
        const notifyPoly = (event, detail) => {
          for (const fn of [...polyListeners]) {
            try { fn(event, detail); } catch (_) {}
          }
        };
        existing.subscribe = function (listener) {
          if (typeof listener !== "function") return () => {};
          polyListeners.add(listener);
          extraListeners.add(listener);
          return () => {
            polyListeners.delete(listener);
            extraListeners.delete(listener);
          };
        };
        existing.onChange = existing.subscribe;
        if (!existing._aporiaNotifyingWrapped && !existing._ccNotifyingWrapped) {
          existing._aporiaNotifyingWrapped = true;
          const rawReg = existing.registerPlugin;
          const origRegister = rawReg.bind(existing);
          existing.registerPlugin = function (descriptor) {
            const res = origRegister(descriptor);
            if (res && typeof res === "object" && descriptor && typeof descriptor === "object") {
              try {
                for (const k of Object.keys(descriptor)) {
                  if (!(k in res)) res[k] = descriptor[k];
                }
              } catch (_) {}
            }
            notifyPoly("register", res || descriptor);
            return res;
          };
          if (existing.register === rawReg) existing.register = existing.registerPlugin;
          if (typeof existing.unregisterPlugin === "function") {
            const rawUnreg = existing.unregisterPlugin;
            const origUnregister = rawUnreg.bind(existing);
            existing.unregisterPlugin = function (id) {
              const res = origUnregister(id);
              notifyPoly("unregister", { id: String(id || "").trim() });
              return res;
            };
            if (existing.unregister === rawUnreg) existing.unregister = existing.unregisterPlugin;
          }
        }
      } else {
        if (typeof existing.subscribe !== "function" && typeof existing.onChange === "function") {
          existing.subscribe = existing.onChange;
        }
        if (typeof existing.onChange !== "function" && typeof existing.subscribe === "function") {
          existing.onChange = existing.subscribe;
        }
        if (!existing._aporiaExtraSubWrapped && !existing._ccExtraSubWrapped && typeof existing.subscribe === "function") {
          existing._aporiaExtraSubWrapped = true;
          const origSub = existing.subscribe.bind(existing);
          const wrappedSub = function (listener) {
            if (typeof listener !== "function") return () => {};
            extraListeners.add(listener);
            const unsubOrig = origSub(listener);
            return () => {
              extraListeners.delete(listener);
              if (typeof unsubOrig === "function") unsubOrig();
            };
          };
          existing.subscribe = wrappedSub;
          existing.onChange = wrappedSub;
        }
        if (!existing._aporiaCapPreservedWrapped && !existing._ccCapPreservedWrapped) {
          existing._aporiaCapPreservedWrapped = true;
          const rawReg = existing.registerPlugin;
          const origRegister = rawReg.bind(existing);
          existing.registerPlugin = function (descriptor) {
            const res = origRegister(descriptor);
            if (res && typeof res === "object" && descriptor && typeof descriptor === "object") {
              try {
                for (const k of Object.keys(descriptor)) {
                  if (!(k in res)) res[k] = descriptor[k];
                }
              } catch (_) {}
            }
            return res;
          };
          if (existing.register === rawReg) existing.register = existing.registerPlugin;
        }
      }
      if (typeof existing.getPlugin !== "function") {
        existing.getPlugin = function (id) {
          const cleanId = String(id || "").trim();
          const list = typeof existing.listPlugins === "function" ? existing.listPlugins() : [];
          return list.find((p) => p && String(p.id || "").trim() === cleanId) || null;
        };
      }
      if (typeof existing.registerAssetFolder !== "function" || typeof existing.listAssetFolders !== "function") {
        const extraFolders = new Map();
        if (typeof existing.registerAssetFolder !== "function") {
          existing.registerAssetFolder = function (folderPath, meta = {}) {
            const clean = String(folderPath || "").replace(/\\/g, "/").replace(/^\/+|\/+$/g, "").trim();
            if (!clean) return false;
            extraFolders.set(clean.toLowerCase(), Object.assign({ path: clean }, meta || {}));
            notifyExtra("registerAssetFolder", { path: clean });
            return true;
          };
        }
        if (typeof existing.listAssetFolders !== "function") {
          existing.listAssetFolders = function () {
            const out = new Map();
            for (const [k, v] of extraFolders.entries()) out.set(k, v);
            for (const p of typeof existing.listPlugins === "function" ? existing.listPlugins() : []) {
              const folders = [];
              if (Array.isArray(p.assetFolders)) folders.push(...p.assetFolders);
              if (typeof p.getAssetFolders === "function") {
                try {
                  const dyn = p.getAssetFolders();
                  if (Array.isArray(dyn)) folders.push(...dyn);
                } catch (_) {}
              }
              for (const f of folders) {
                const rawPath = typeof f === "string" ? f : f && f.path;
                const clean = String(rawPath || "").replace(/\\/g, "/").replace(/^\/+|\/+$/g, "").trim();
                if (!clean) continue;
                const key = clean.toLowerCase();
                if (!out.has(key)) {
                  out.set(key, {
                    path: clean,
                    pluginId: p.id,
                    category: typeof f === "object" && f ? String(f.category || "") : "",
                  });
                }
              }
            }
            return [...out.values()];
          };
        }
      }
      if (typeof existing.getEgoNeighbors !== "function") {
        existing.getEgoNeighbors = function (keyOrPath, opts = {}) {
          const list = typeof existing.listPlugins === "function" ? existing.listPlugins() : [];
          for (const p of list) {
            if (p && typeof p.getEgoNeighbors === "function") {
              try {
                const res = p.getEgoNeighbors(keyOrPath, opts);
                if (Array.isArray(res) && res.length) return res;
              } catch (_) {}
            }
          }
          return [];
        };
      }
      if (typeof existing.focusPaper !== "function") {
        existing.focusPaper = function (keyOrPath, opts = {}) {
          const list = typeof existing.listPlugins === "function" ? existing.listPlugins() : [];
          for (const p of list) {
            if (p && typeof p.focusPaper === "function") {
              try {
                return p.focusPaper(keyOrPath, opts);
              } catch (_) {}
            }
          }
          return false;
        };
      }
      return existing;
    }

    const plugins = new Map();
    const extraAssetFolders = new Map();
    const listeners = new Set();
    const notify = (event, detail) => {
      for (const fn of [...listeners]) {
        try { fn(event, detail); } catch (_) {}
      }
    };
    const registerPlugin = (descriptor) => {
      if (!descriptor || typeof descriptor !== "object" || !descriptor.id) {
        throw new Error("Suite plugin descriptor requires a non-empty id");
      }
      const id = String(descriptor.id).trim();
      const entry = Object.assign({}, descriptor, {
        id,
        name: String(descriptor.name || id).trim(),
        layer: Number.isFinite(Number(descriptor.layer)) ? Number(descriptor.layer) : 99,
        version: String(descriptor.version || "").trim(),
        assetFolders: Array.isArray(descriptor.assetFolders) ? descriptor.assetFolders.slice() : [],
        registeredAt: new Date().toISOString(),
      });
      plugins.set(id, entry);
      notify("register", entry);
      return entry;
    };
    const unregisterPlugin = (id) => {
      const key = String(id || "").trim();
      if (!plugins.has(key)) return false;
      const prev = plugins.get(key);
      plugins.delete(key);
      notify("unregister", prev);
      return true;
    };
    const getPlugin = (id) => plugins.get(String(id || "").trim()) || null;
    const listPlugins = () => [...plugins.values()].sort((a, b) => a.layer - b.layer || a.name.localeCompare(b.name));
    const subscribe = (fn) => {
      if (typeof fn !== "function") return () => {};
      listeners.add(fn);
      return () => listeners.delete(fn);
    };
    host[propName] = {
      version: "1.3",
      plugins,
      registerPlugin,
      unregisterPlugin,
      getPlugin,
      listPlugins,
      register: registerPlugin,
      unregister: unregisterPlugin,
      list: listPlugins,
      subscribe,
      onChange: subscribe,
      registerAssetFolder(folderPath, meta = {}) {
        const clean = String(folderPath || "").replace(/\\/g, "/").replace(/^\/+|\/+$/g, "").trim();
        if (!clean) return false;
        extraAssetFolders.set(clean.toLowerCase(), Object.assign({ path: clean }, meta || {}));
        notify("registerAssetFolder", { path: clean });
        return true;
      },
      listAssetFolders() {
        const out = new Map();
        for (const [k, v] of extraAssetFolders.entries()) out.set(k, v);
        for (const p of plugins.values()) {
          const folders = [];
          if (Array.isArray(p.assetFolders)) folders.push(...p.assetFolders);
          if (typeof p.getAssetFolders === "function") {
            try {
              const dyn = p.getAssetFolders();
              if (Array.isArray(dyn)) folders.push(...dyn);
            } catch (_) {}
          }
          for (const f of folders) {
            const rawPath = typeof f === "string" ? f : f && f.path;
            const clean = String(rawPath || "").replace(/\\/g, "/").replace(/^\/+|\/+$/g, "").trim();
            if (!clean) continue;
            const k = clean.toLowerCase();
            if (!out.has(k)) {
              out.set(k, {
                path: clean,
                pluginId: p.id,
                category: typeof f === "object" && f ? String(f.category || "") : "",
              });
            }
          }
        }
        return [...out.values()];
      },
      getEgoNeighbors(keyOrPath, opts = {}) {
        for (const p of listPlugins()) {
          if (p && typeof p.getEgoNeighbors === "function") {
            try {
              const res = p.getEgoNeighbors(keyOrPath, opts);
              if (Array.isArray(res) && res.length) return res;
            } catch (_) {}
          }
        }
        return [];
      },
      focusPaper(keyOrPath, opts = {}) {
        for (const p of listPlugins()) {
          if (p && typeof p.focusPaper === "function") {
            try {
              return p.focusPaper(keyOrPath, opts);
            } catch (_) {}
          }
        }
        return false;
      },
    };
    return host[propName];
  }

  function registerWithZoteroSuiteRegistry() {
    const reg = ensureZoteroSuiteRegistry();
    if (!reg) return;
    const registerFn = reg.registerPlugin || reg.register;
    if (typeof registerFn !== "function") return;
    registerFn.call(reg, {
      id: "zotero-taxonomy-notetaker",
      name: "Taxonomy Note-Taker",
      layer: 1,
      version: (typeof addonVersion !== "undefined" && addonVersion) || "1.16.11",
      getHealth: getSuiteHealthStatus,
      getPalette: exportPaletteJSON,
      applyPalette: importPaletteJSON,
      getActions: () => [
        { label: "📖 Open 5-Tab Visual Studio Guide…", run: (w) => openNoteTakerStudioGuide(w) },
        { label: "🔍 Collection / Library Faceted Taxonomy Digest…", run: (w) => openDigestForCollectionOrLibrary(null, { win: w }) },
        { label: "🎨 Normalize External / E-Ink Highlight Colors…", run: (w) => openExternalHighlightNormalizerDialog(null, w) },
        { label: "🌳 Nested Tag Tree Explorer…", run: (w) => openTagTreeWindow(w) },
        { label: "🧪 Launch 60-Second Live Playground", run: (w) => launchLivePlaygroundNote(w) },
        { label: "🔄 Sync Palette Across Suite", run: () => syncPaletteAcrossSuite() },
      ],
    });
  }

  function getCurrentSlotsList() {
    const out = [];
    for (const s of NUMERIC_SLOTS) {
      const info = slotInfo(s);
      out.push({ num: String(s), hex: info.hex, name: info.name, label: info.label, enabled: isSlotEnabled(s) });
    }
    const soft = slotInfo("soft");
    out.push({ num: "soft", hex: soft.hex, name: soft.name, label: soft.label, enabled: isSlotEnabled("soft") });
    return out;
  }

  function auditPaletteContrast(opts = {}) {
    if (!_notetakerCore?.auditPaletteContrast) return { slots: [], summary: { enabledCount: 0, darkTextPassAA: 0, lightTextPassAA: 0 } };
    const merged = Object.assign({ backgroundAlpha: getPref("background.alpha") || "80" }, opts);
    return _notetakerCore.auditPaletteContrast(getCurrentSlotsList(), merged);
  }

  function suggestAccessibleHex(hex, bgHex = "#1E1E1E", targetRatio = 4.5) {
    if (!_notetakerCore?.suggestAccessibleHex) return validHex(hex, "#FFFFFF");
    return _notetakerCore.suggestAccessibleHex(hex, bgHex, targetRatio);
  }

  function setDockMode(mode) {
    const norm = _notetakerCore?.normalizeDockMode ? _notetakerCore.normalizeDockMode(mode) : "floating";
    setPref("bar.dockMode", norm);
    refreshAll();
    return norm;
  }

  function cycleDockMode() {
    const order = ["floating", "rail-left", "rail-right"];
    const cur = _notetakerCore?.normalizeDockMode ? _notetakerCore.normalizeDockMode(getPref("bar.dockMode")) : "floating";
    return setDockMode(order[(order.indexOf(cur) + 1) % order.length]);
  }

  async function insertSubcodeChip(editor, rawPath, slot = null, win = null) {
    const norm = _notetakerCore?.normalizeSubcodePath ? _notetakerCore.normalizeSubcodePath(rawPath) : "";
    if (!norm) return false;
    const iframeWin = win || editor?._iframeWindow;
    const doc = iframeWin?.document;
    if (editor?._readOnly || (editor?._item && !guardLibraryWrite(editor._item.libraryID, { doc, what: "subcode chips" }))) {
      return false;
    }
    const selText = iframeWin?.getSelection?.()?.toString?.() || "";
    const html = _notetakerCore.formatSubcodeChipHtml(norm, {
      slot,
      selection: selText,
      backgroundAlpha: "26",
      highlightAlpha: getPref("background.alpha") || "80",
    });
    if (doc && typeof doc.execCommand === "function") {
      try {
        doc.execCommand("insertHTML", false, html);
      } catch (_) {
        const view = editor?._core?.view || editor?.view;
        if (view) view.dispatch(view.state.tr.insertText(`#${norm} `));
      }
    }
    try {
      const recRaw = String(getPref("subcode.recent") || "[]");
      const rec = JSON.parse(recRaw);
      const next = [norm, ...(Array.isArray(rec) ? rec : []).filter((p) => p !== norm)].slice(0, 40);
      setPref("subcode.recent", JSON.stringify(next));
    } catch (_) {}
    if (getPref("subcode.syncToItemTags") !== false && editor?._item?.addTag) {
      try {
        editor._item.addTag(norm);
        if (typeof editor._item.saveTx === "function") await editor._item.saveTx();
      } catch (_) {}
    }
    return true;
  }

  // ── Wave B: CIE76 Color-Snap, Surgical Sync-Zone, 1-Click Citations & Reflow Drawer ──

  function srgbToLab(hex) {
    const rgb = hexToRgbTuple(hex);
    if (!rgb) return null;
    const lin = rgb.map((c) => {
      const v = c / 255;
      return v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
    });
    const x = (lin[0] * 0.4124564 + lin[1] * 0.3575761 + lin[2] * 0.1804375) / 0.95047;
    const y = (lin[0] * 0.2126729 + lin[1] * 0.7151522 + lin[2] * 0.0721750) / 1.00000;
    const z = (lin[0] * 0.0193339 + lin[1] * 0.1191920 + lin[2] * 0.9503041) / 1.08883;
    const f = (t) => (t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116);
    const fx = f(x);
    const fy = f(y);
    const fz = f(z);
    return [116 * fy - 16, 500 * (fx - fy), 200 * (fy - fz)];
  }

  function cie76DeltaE(hexA, hexB) {
    const a = srgbToLab(hexA);
    const b = srgbToLab(hexB);
    if (!a || !b) return Infinity;
    const dL = a[0] - b[0];
    const da = a[1] - b[1];
    const db = a[2] - b[2];
    return Math.sqrt(dL * dL + da * da + db * db);
  }

  function snapHexToNearestPaletteSlot(rawHex, slotsList) {
    const h = normalizeColorToHex(rawHex);
    if (!h) return null;
    const list = Array.isArray(slotsList) && slotsList.length ? slotsList : getCurrentSlotsList().filter((s) => s.enabled && s.num !== "soft");
    let best = null;
    let bestDe = Infinity;
    for (const sl of list) {
      const sh = normalizeColorToHex(sl.hex);
      if (!sh) continue;
      if (sh === h) return { slot: sl, targetHex: sh, deltaE: 0, exact: true };
      const de = cie76DeltaE(h, sh);
      if (de < bestDe) {
        bestDe = de;
        best = { slot: sl, targetHex: sh, deltaE: Math.round(de * 10) / 10, exact: false };
      }
    }
    return best;
  }

  function mergeSyncZoneHtml(existingHtml, newSyncInnerHtml, opts = {}) {
    const rawPresetId = String(opts.presetId || "preset_asstrole_suite").trim();
    const resolvedTpl =
      _templateCore && typeof _templateCore.getTemplateById === "function"
        ? _templateCore.getTemplateById(null, rawPresetId)
        : null;
    const presetId = escapeHTMLText(resolvedTpl && resolvedTpl.id ? resolvedTpl.id : rawPresetId);
    const presetLabel = resolvedTpl && resolvedTpl.name ? escapeHTMLText(resolvedTpl.name) : "";
    const includeSynthesis = opts.includeSynthesis !== false;
    const isCompact = resolvedTpl && (resolvedTpl.highlightMode === "bullets" || /compact|minimal/i.test(presetId));
    const tplBanner = presetLabel && presetId !== "preset_asstrole_suite"
      ? `<p data-tnt-template-badge="1" style="font-size: 0.85em; color: #64748b; margin: 0 0 6px 0;"><em>Template: ${presetLabel}</em></p>`
      : "";
    const bodyHtml = isCompact
      ? String(newSyncInnerHtml || "").replace(/<blockquote\b/gi, '<div style="margin-left: 10px; border-left: 2px solid #94a3b8; padding-left: 8px;"').replace(/<\/blockquote>/gi, "</div>")
      : String(newSyncInnerHtml || "");
    const cur = String(existingHtml || "").trim();
    // Depth-balanced <div ... data-tnt-sync-zone="1" ...>...</div> surgical replacement
    const openM = cur ? /<div\b[^>]*\bdata-tnt-sync-zone=["']1["'][^>]*>/i.exec(cur) : null;
    let obsidianPathAttr = "";
    if (opts.obsidianPath) {
      obsidianPathAttr = ` data-obsidian-path="${escapeHTMLText(String(opts.obsidianPath))}"`;
    } else if (openM) {
      const obsM = /\bdata-obsidian-path=(?:"([^"]*)"|'([^']*)')/i.exec(openM[0]);
      if (obsM) {
        const preservedVal = obsM[1] != null ? obsM[1] : String(obsM[2] || "").replace(/"/g, "&quot;");
        obsidianPathAttr = ` data-obsidian-path="${preservedVal}"`;
      }
    }
    const syncBlock = `<div data-tnt-sync-zone="1"${obsidianPathAttr} data-tnt-template="${presetId}"${presetLabel ? ` data-tnt-template-name="${presetLabel}"` : ""}>${tplBanner}${bodyHtml}</div>`;
    if (!cur) {
      const synth = includeSynthesis ? `<h2>Synthesis &amp; Notes</h2><p></p><hr/>` : "";
      return { html: `<div data-schema-version="9">${synth}${syncBlock}</div>`, resynced: false };
    }
    if (!openM) {
      return { html: `${cur}\n<hr/>${syncBlock}`, resynced: false };
    }
    const startIdx = openM.index;
    const divTokenRe = /<div\b[^>]*>|<\/div>/gi;
    divTokenRe.lastIndex = startIdx + openM[0].length;
    let depth = 1;
    let closeEnd = -1;
    let tm;
    while ((tm = divTokenRe.exec(cur)) !== null) {
      if (tm[0].startsWith("</")) {
        depth--;
        if (depth === 0) {
          closeEnd = tm.index + tm[0].length;
          break;
        }
      } else {
        depth++;
      }
    }
    if (closeEnd < 0) {
      return { html: `${cur}\n<hr/>${syncBlock}`, resynced: false };
    }
    const updated = cur.slice(0, startIdx) + syncBlock + cur.slice(closeEnd);
    return { html: updated, resynced: true };
  }

  function extractParentCiteMeta(item) {
    if (!item) return { citekey: "", authorYear: "", title: "" };
    let title = "";
    let extra = "";
    let rawDate = "";
    let explicitCk = "";
    try {
      if (typeof item.getField === "function") {
        title = String(item.getField("title") || "");
        extra = String(item.getField("extra") || "");
        rawDate = String(item.getField("date") || "");
        try { explicitCk = String(item.getField("citationKey") || ""); } catch (_) {}
      }
    } catch (_) {}
    const ckM = /^\s*(?:Citation Key|tex\.ids)\s*:\s*([^\s,;]+)/im.exec(extra);
    const yrM = /\b(1[5-9]\d{2}|20\d{2})\b/.exec(rawDate);
    const year = yrM ? yrM[1] : "";
    let firstAuthor = "";
    try {
      const cs = typeof item.getCreators === "function" ? item.getCreators() : [];
      if (cs && cs.length) firstAuthor = String(cs[0].lastName || cs[0].name || "").trim();
    } catch (_) {}
    const citekey = explicitCk || (ckM ? ckM[1] : "") || (firstAuthor && year ? firstAuthor.toLowerCase().replace(/[^a-z0-9]+/g, "") + year : "");
    const authorYear = [firstAuthor, year].filter(Boolean).join(", ");
    return { citekey, authorYear, title, firstAuthor, year };
  }

  function formatAnnotationCitation(itemMeta, pageDisplay, linkUrl, fmt = "apa-zlink") {
    const m = itemMeta || {};
    const ck = String(m.citekey || "").replace(/^@/, "").trim();
    const pg = String(pageDisplay || m.pageDisplay || "").trim();
    const url = String(linkUrl || m.linkUrl || "").trim();
    const text = String(m.text || "").trim();
    const ay = String(m.sourceAuthorYear || m.authorYear || "").trim();
    if (fmt === "pandoc") {
      if (ck) return `[@${ck}${pg ? `, p. ${pg}` : ""}]`;
      return text ? `"${text}"${pg ? ` (p. ${pg})` : ""}` : `(${ay || "Source"}${pg ? `, p. ${pg}` : ""})`;
    }
    if (fmt === "latex") {
      if (ck) return `\\cite${pg ? `[p.~${pg}]` : ""}{${ck}}`;
      return text ? `"${text}"` : "";
    }
    const locLabel = ay ? `${ay}${pg ? `, p. ${pg}` : ""}` : (pg ? `p. ${pg}` : "PDF");
    const linkPart = url ? ` ([${locLabel}](${url}))` : ` (${locLabel})`;
    return text ? `"${text}"${linkPart}` : `[${locLabel}](${url})`;
  }

  function copyReaderAnnotationCite(att, ann, fmt = "pandoc") {
    const parent = att?.parentID ? Zotero.Items.get(att.parentID) : att;
    const meta = extractParentCiteMeta(parent);
    const pageLabel = String(ann?.annotationPageLabel || "").trim();
    let pdfPage = 1;
    try {
      const pos = typeof ann.annotationPosition === "string" ? JSON.parse(ann.annotationPosition) : ann.annotationPosition;
      if (pos && Number.isInteger(pos.pageIndex)) pdfPage = pos.pageIndex + 1;
    } catch (_) {}
    const pageDisplay = pageLabel || String(pdfPage);
    const linkUrl = zoteroOpenPdfURL(att, pdfPage, ann.key);
    const formatted = formatAnnotationCitation(
      { text: String(ann.annotationText || "").replace(/\s+/g, " ").trim(), citekey: meta.citekey, sourceAuthorYear: meta.authorYear },
      pageDisplay,
      linkUrl,
      fmt
    );
    Cc["@mozilla.org/widget/clipboardhelper;1"].getService(Ci.nsIClipboardHelper).copyString(formatted);
    toastError(Zotero.getMainWindow(), "Taxonomy Note-Taker", `Copied ${fmt === "pandoc" ? "Pandoc citation" : "Quote + Z-Link"}: ${formatted.slice(0, 64)}`, 2600);
    return formatted;
  }

  async function previewExternalHighlightSnap(itemsOrScope) {
    let arr = [];
    if (Array.isArray(itemsOrScope) && itemsOrScope.length) arr = itemsOrScope;
    else {
      const zp = Zotero.getActiveZoteroPane?.() || Zotero.getMainWindow()?.ZoteroPane;
      const sel = zp?.getSelectedItems?.() || [];
      if (sel.length) arr = sel;
      else {
        const col = getActiveZoteroCollection(zp);
        if (col && typeof col.getChildItems === "function") arr = col.getChildItems() || [];
      }
    }
    const atts = await resolvePDFAttachmentsFromItems(arr);
    const activeSlots = getCurrentSlotsList().filter((s) => s.enabled && s.num !== "soft");
    const colorBuckets = new Map();
    const targets = [];

    for (const att of atts) {
      if (!att || att.deleted || typeof att.getAnnotations !== "function") continue;
      if (typeof att.isFileAttachment === "function" && !att.isFileAttachment()) continue;
      let attAnns = [];
      try {
        attAnns = att.getAnnotations() || [];
      } catch (e) {
        logError(e);
        continue;
      }
      for (const ann of attAnns) {
        if (!ann || ann.deleted) continue;
        const curHex = normalizeColorToHex(ann.annotationColor || "");
        if (!curHex) continue;
        const snap = snapHexToNearestPaletteSlot(curHex, activeSlots);
        if (!snap || snap.exact) continue;
        targets.push({ ann, curHex, targetHex: snap.targetHex, slot: snap.slot, deltaE: snap.deltaE });
        if (!colorBuckets.has(curHex)) {
          colorBuckets.set(curHex, {
            sourceHex: curHex,
            targetHex: snap.targetHex,
            slotNum: snap.slot.num,
            slotName: snap.slot.name,
            deltaE: snap.deltaE,
            count: 0,
          });
        }
        colorBuckets.get(curHex).count++;
      }
    }
    return {
      attachmentCount: atts.length,
      offPaletteCount: targets.length,
      buckets: [...colorBuckets.values()].sort((a, b) => b.count - a.count),
      targets,
    };
  }

  async function applyExternalHighlightSnap(previewResult) {
    const targets = (previewResult && Array.isArray(previewResult.targets)) ? previewResult.targets : [];
    let updated = 0;
    let skippedReadOnly = 0;
    const readOnlyLibsWarned = new Set();
    for (const t of targets) {
      if (!t.ann || t.ann.deleted) continue;
      const libKey = t.ann.libraryID || Zotero.Libraries?.userLibraryID || 1;
      if (readOnlyLibsWarned.has(libKey)) {
        skippedReadOnly++;
        continue;
      }
      if (!guardLibraryWrite(libKey, { what: "highlight normalization" })) {
        readOnlyLibsWarned.add(libKey);
        skippedReadOnly++;
        continue;
      }
      // Zotero 7-11 item.js strictly validates annotationColor against /#[a-f0-9]{6}/ (lowercase only)
      t.ann.annotationColor = String(t.targetHex || "#ffd400").toLowerCase();
      await t.ann.saveTx();
      updated++;
    }
    return { updated, skippedReadOnly };
  }

  async function openExternalHighlightNormalizerDialog(itemsOrScope, hostWin) {
    const win = hostWin || Zotero.getMainWindow();
    const preview = await previewExternalHighlightSnap(itemsOrScope);
    if (!preview.attachmentCount) {
      toastError(win, "Taxonomy Note-Taker", "Select PDF items or a collection first to normalize external / E-Ink highlight colors.");
      return preview;
    }
    if (!preview.offPaletteCount) {
      toastError(win, "Taxonomy Note-Taker", `All PDF highlights across ${preview.attachmentCount} PDF(s) already match your active 9-slot palette!`);
      return preview;
    }
    const lines = preview.buckets.map(
      (b) => `• ${b.sourceHex} → Slot ${b.slotNum} ${b.slotName} (${b.targetHex}, ΔE*=${b.deltaE}) — ${b.count} highlight(s)`
    );
    const msg = [
      `Found ${preview.offPaletteCount} off-palette / external E-Ink PDF highlight(s) across ${preview.attachmentCount} PDF(s):`,
      "",
      ...lines.slice(0, 12),
      "",
      "Snap these external highlights to their nearest perceptual CIE76 Lab Taxonomy slots?",
    ].join("\n");
    const ok = Services.prompt.confirm(win, "Taxonomy Note-Taker — External / E-Ink Highlight Color-Snap Preview", msg);
    if (!ok) return Object.assign({}, preview, { applied: false, updated: 0 });
    const res = await applyExternalHighlightSnap(preview);
    toastError(win, "Taxonomy Note-Taker", `Normalized ${res.updated} external PDF highlight(s) to your active 9-slot palette.`, 3200);
    return Object.assign({}, preview, { applied: true, updated: res.updated });
  }

  async function openDigestForCollectionOrLibrary(collectionOrNull, opts = {}) {
    const zp = (opts.win && opts.win.ZoteroPane) || Zotero.getActiveZoteroPane?.() || Zotero.getMainWindow()?.ZoteroPane;
    const win = opts.win || zp?.document?.defaultView || Zotero.getMainWindow();
    const col = collectionOrNull || getActiveZoteroCollection(zp) || null;
    let items = [];
    let scopeTitle = "Library Digest";
    if (col && typeof col.getChildItems === "function") {
      items = col.getChildItems() || [];
      scopeTitle = col.name || "Collection";
    } else {
      const sel = zp?.getSelectedItems?.() || [];
      if (sel.length) {
        items = sel;
        scopeTitle = sel.length === 1 ? (sel[0].getField?.("title") || "Selected Item") : `Selected (${sel.length} items)`;
      } else {
        items = (await Zotero.Items.getAll(Zotero.Libraries.userLibraryID, true, false)).slice(0, 120);
        scopeTitle = "My Library (Recent 120)";
      }
    }
    return openDigestFromItems(items, { win, modal: Boolean(opts.modal), titleOverride: scopeTitle });
  }

  async function readPassageAloud(rawText, hostWin) {
    const win = hostWin || Zotero.getMainWindow();
    const clean = String(rawText || "").replace(/\s+/g, " ").trim();
    if (!clean) return false;
    if (clean.split(/\s+/).length <= 3 && clean.length <= 40) {
      return pronounceText(clean, null, win);
    }
    if (win && win.speechSynthesis && typeof win.SpeechSynthesisUtterance === "function") {
      try {
        win.speechSynthesis.cancel();
        const sentences = clean.match(/[^.!?]+[.!?]+|[^.!?]+$/g) || [clean];
        for (const s of sentences) {
          const trimmed = s.trim();
          if (!trimmed) continue;
          const utt = new win.SpeechSynthesisUtterance(trimmed);
          utt.lang = getPref("pronunciation.accent") === "gb" ? "en-GB" : "en-US";
          win.speechSynthesis.speak(utt);
        }
        return true;
      } catch (_) {}
    }
    return pronounceText(clean.slice(0, 80), null, win);
  }

  async function extractReflowParagraphsForReader(reader, zoteroOverride = null) {
    const z = zoteroOverride || (typeof Zotero !== "undefined" ? Zotero : null);
    if (!reader?.itemID) return { pageNum: 1, paragraphs: [] };
    const pageIndex = Number.isInteger(reader._state?.pageIndex) && reader._state.pageIndex >= 0 ? reader._state.pageIndex : 0;
    const pageNum = pageIndex + 1;
    let rawPageText = "";
    try {
      const pdfDoc =
        reader._internalReader?._pdfDocument ||
        reader._internalReader?._primaryView?._pdfDocument ||
        reader._iframeWindow?.PDFViewerApplication?.pdfDocument ||
        reader.pdfDocument ||
        null;
      if (pdfDoc && typeof pdfDoc.getPage === "function") {
        const page = await pdfDoc.getPage(pageNum);
        const tc = page && typeof page.getTextContent === "function" ? await page.getTextContent() : null;
        if (tc && Array.isArray(tc.items)) {
          let buf = "";
          for (const it of tc.items) {
            if (!it || typeof it.str !== "string") continue;
            buf += it.str + (it.hasEOL ? "\n" : " ");
          }
          rawPageText = buf.trim();
        }
      }
    } catch (_) {}
    if (!rawPageText) {
      try {
        if (z?.PDFWorker && typeof z.PDFWorker.getFullText === "function") {
          const ft = await z.PDFWorker.getFullText(reader.itemID, pageNum);
          if (ft && Array.isArray(ft.pages) && ft.pages[pageIndex]) {
            rawPageText = String(ft.pages[pageIndex].text || ft.pages[pageIndex] || "");
          } else if (ft && typeof ft.text === "string") {
            const splitPages = ft.text.split("\f");
            if (splitPages.length > pageIndex) {
              rawPageText = String(splitPages[pageIndex] || "").trim().slice(0, 12000);
            } else if (pageIndex === 0) {
              rawPageText = String(splitPages[0] || ft.text).trim().slice(0, 6000);
            }
          }
        }
      } catch (_) {}
    }
    if (!rawPageText && z?.Items) {
      try {
        const att = typeof z.Items.getAsync === "function" ? await z.Items.getAsync(reader.itemID) : z.Items.get(reader.itemID);
        const allAnns = (att?.getAnnotations?.() || []).filter((a) => !a.deleted && a.annotationText);
        const pageAnns = allAnns.filter((a) => {
          try {
            const pos = typeof a.annotationPosition === "string" ? JSON.parse(a.annotationPosition) : a.annotationPosition;
            if (pos && Number.isInteger(pos.pageIndex)) return pos.pageIndex === pageIndex;
          } catch (_) {}
          return pageIndex === 0;
        });
        rawPageText = pageAnns.map((a) => a.annotationText).join("\n\n");
      } catch (_) {}
    }
    const rejoined = String(rawPageText || "")
      .replace(/(\w)-\r?\n(\w)/g, "$1$2")
      .replace(/[ \t]+/g, " ");
    const paragraphs = rejoined
      .replace(/([.!?])\s*\n/g, "$1\n\n")
      .split(/\n{2,}/)
      .map((p) => p.replace(/\s+/g, " ").trim())
      .filter((p) => p.length >= 18);
    return { pageNum, paragraphs: paragraphs.length ? paragraphs : [`No extractable text layer found on PDF page ${pageNum}.`] };
  }

  async function openReaderReflowDrawer(reader) {
    const doc = reader?._iframeWindow?.document;
    const win = reader?._iframeWindow || Zotero.getMainWindow();
    if (!doc || !doc.body) return false;
    const existing = doc.getElementById("tnt-reflow-drawer");
    if (existing) {
      try { win.speechSynthesis?.cancel?.(); } catch (_) {}
      existing.remove();
      return false;
    }
    const { pageNum, paragraphs } = await extractReflowParagraphsForReader(reader);
    let activeIdx = 0;

    const drawer = doc.createElement("div");
    drawer.id = "tnt-reflow-drawer";
    drawer.style.cssText = "position:fixed;top:42px;right:12px;bottom:12px;width:min(420px,46vw);z-index:9999;display:flex;flex-direction:column;background:#0f172a;color:#f1f5f9;border:1px solid rgba(52,211,153,0.45);border-radius:10px;box-shadow:0 16px 38px rgba(0,0,0,0.45);font-family:Georgia,serif;overflow:hidden;";

    const head = doc.createElement("div");
    head.style.cssText = "display:flex;align-items:center;justify-content:space-between;gap:8px;padding:8px 10px;background:#1e293b;border-bottom:1px solid rgba(148,163,184,0.25);font-family:system-ui,sans-serif;font-size:12px;";
    const titleSpan = doc.createElement("strong");
    titleSpan.textContent = `Reflow Reader · Page ${pageNum} (${paragraphs.length} para)`;
    head.appendChild(titleSpan);

    const ctrls = doc.createElement("div");
    ctrls.style.cssText = "display:flex;align-items:center;gap:4px;";
    const mkBtn = (lbl, tip, fn) => {
      const b = doc.createElement("button");
      b.type = "button";
      b.textContent = lbl;
      b.title = tip;
      b.style.cssText = "padding:3px 7px;border-radius:5px;border:1px solid rgba(148,163,184,0.35);background:rgba(148,163,184,0.12);color:#f1f5f9;font-size:11px;cursor:pointer;";
      b.addEventListener("click", fn);
      return b;
    };

    const body = doc.createElement("div");
    body.style.cssText = "flex:1;overflow-y:auto;padding:12px 14px;display:flex;flex-direction:column;gap:10px;font-size:14px;line-height:1.6;";

    const highlightActive = () => {
      const nodes = body.querySelectorAll(".tnt-reflow-para");
      nodes.forEach((n, idx) => {
        n.style.background = idx === activeIdx ? "rgba(52,211,153,0.16)" : "transparent";
        n.style.borderLeft = idx === activeIdx ? "3px solid #34d399" : "3px solid transparent";
        if (idx === activeIdx) {
          try { n.scrollIntoView({ block: "nearest" }); } catch (_) {}
        }
      });
    };

    const speakCurrent = () => {
      highlightActive();
      void readPassageAloud(paragraphs[activeIdx] || "", Zotero.getMainWindow());
    };

    ctrls.appendChild(mkBtn("⏮", "Previous paragraph", () => { activeIdx = Math.max(0, activeIdx - 1); speakCurrent(); }));
    ctrls.appendChild(mkBtn("▶ Read", "Read active paragraph aloud", () => speakCurrent()));
    ctrls.appendChild(mkBtn("⏹", "Stop audio", () => { try { Zotero.getMainWindow()?.speechSynthesis?.cancel?.(); } catch (_) {} }));
    ctrls.appendChild(mkBtn("⏭", "Next paragraph", () => { activeIdx = Math.min(paragraphs.length - 1, activeIdx + 1); speakCurrent(); }));
    ctrls.appendChild(mkBtn("✕", "Close Reflow Drawer", () => { try { Zotero.getMainWindow()?.speechSynthesis?.cancel?.(); } catch (_) {} drawer.remove(); }));
    head.appendChild(ctrls);
    drawer.appendChild(head);

    paragraphs.forEach((pTxt, idx) => {
      const pEl = doc.createElement("div");
      pEl.className = "tnt-reflow-para";
      pEl.style.cssText = "padding:6px 8px;border-radius:6px;cursor:pointer;";
      pEl.textContent = pTxt;
      pEl.addEventListener("click", () => {
        activeIdx = idx;
        speakCurrent();
      });
      body.appendChild(pEl);
    });
    drawer.appendChild(body);
    doc.body.appendChild(drawer);
    highlightActive();
    return true;
  }

  function attachCollectionMenu(win) {
    if (isDead(win) || !win.document) return;
    const doc = win.document;
    const popup = doc.getElementById("zotero-collectionmenu");
    if (!popup || colMenuListeners.some((r) => r.popup === popup)) return;
    const COL_CLS = `${NS}-col-menu`;
    const clear = () => {
      try { popup.querySelectorAll(`.${COL_CLS}`).forEach((n) => n.remove()); } catch (_) {}
    };
    const onShowing = (ev) => {
      if (ev.target !== popup) return;
      clear();
      if (!alive) return;
      if (Zotero.ResearcherSuiteRegistry?.isMenuConsolidated?.()) return;
      const col = getActiveZoteroCollection(win.ZoteroPane);
      if (!col) return;
      const sep = doc.createXULElement("menuseparator");
      sep.className = COL_CLS;
      const miDig = doc.createXULElement("menuitem");
      miDig.id = `${NS}-colmenu-digest`;
      miDig.className = COL_CLS;
      miDig.setAttribute("label", "🔍 Collection Taxonomy Digest (All · Manual · [AI])…");
      miDig.addEventListener("command", () => openDigestForCollectionOrLibrary(col, { win }).catch(logError));
      const miSnap = doc.createXULElement("menuitem");
      miSnap.id = `${NS}-colmenu-color-snap`;
      miSnap.className = COL_CLS;
      miSnap.setAttribute("label", "🎨 Normalize External / E-Ink Highlight Colors in Collection…");
      miSnap.addEventListener("command", () => {
        const items = typeof col.getChildItems === "function" ? col.getChildItems() : [];
        openExternalHighlightNormalizerDialog(items, win).catch(logError);
      });
      popup.append(sep, miDig, miSnap);
    };
    const onHidden = (ev) => { if (ev.target === popup) clear(); };
    popup.addEventListener("popupshowing", onShowing);
    popup.addEventListener("popuphidden", onHidden);
    colMenuListeners.push({ popup, onShowing, onHidden, cls: COL_CLS });
  }

  function detachCollectionMenu(win) {
    if (isDead(win) || !win.document) return;
    const popup = win.document.getElementById("zotero-collectionmenu");
    for (let i = colMenuListeners.length - 1; i >= 0; i--) {
      const rec = colMenuListeners[i];
      if (!popup || rec.popup === popup) {
        if (!isDead(rec.popup)) {
          try {
            rec.popup.removeEventListener("popupshowing", rec.onShowing);
            rec.popup.removeEventListener("popuphidden", rec.onHidden);
            rec.popup.querySelectorAll(`.${rec.cls}`).forEach((n) => n.remove());
          } catch (_) {}
        }
        colMenuListeners.splice(i, 1);
      }
    }
  }

  function convertObsidianMarkdownToZoteroHtmlSafe(mdText, opts = {}) {
    if (_notetakerCore && typeof _notetakerCore.convertObsidianMarkdownToZoteroHtml === "function") {
      const slotColors = {};
      try {
        const pal = NUMERIC_SLOTS.map((s) => Object.assign({ num: s }, slotInfo(s)));
        for (const sl of pal || []) {
          if (sl && sl.num && sl.hex) slotColors[String(sl.num)] = sl.hex;
        }
      } catch (_) {}
      return _notetakerCore.convertObsidianMarkdownToZoteroHtml(mdText, Object.assign({ slotColors }, opts || {}));
    }
    return `<p>${escapeHTMLText(String(mdText || ""))}</p>`;
  }

  // ── public API / hooks ─────────────────────────────────────────────────────
  if (typeof Zotero !== "undefined") Zotero.TaxonomyNotetaker = {
    version: typeof addonVersion !== "undefined" ? addonVersion : "1.16.11",
    // Exposed for Settings pane & scripting / debugging (e.g. Run JavaScript)
    api: {
      NotetakerCore: _notetakerCore,
      TemplateCore: _templateCore,
      convertObsidianMarkdownToZoteroHtml: convertObsidianMarkdownToZoteroHtmlSafe,
      srgbToLab,
      cie76DeltaE,
      snapHexToNearestPaletteSlot,
      mergeSyncZoneHtml,
      formatAnnotationCitation,
      previewExternalHighlightSnap,
      applyExternalHighlightSnap,
      openExternalHighlightNormalizerDialog,
      openDigestForCollectionOrLibrary,
      readPassageAloud,
      openReaderReflowDrawer,
      auditPaletteContrast,
      suggestAccessibleHex,
      setDockMode,
      cycleDockMode,
      insertSubcodeChip,
      CURATED_FONTS,
      slotInfo,
      inspectLibraryWriteCaps,
      guardLibraryWrite,
      parseGroupStandardPin,
      getGroupStandardStatus,
      syncPaletteFromGroupStandard,
      refreshGroupStandardBanner,
      webLibraryID,
      getSystemFonts,
      getPerNoteFont,
      setPerNoteFont,
      clearAllPerNoteFonts,
      pronounceText,
      exportPaletteJSON,
      importPaletteJSON,
      getAllPalettePresets,
      loadPalettePreset,
      saveCurrentAsPalettePreset,
      deletePalettePreset,
      exportTaxonomyCodebookMD,
      exportTaxonomyCodebookHTML,
      parseSharedTaxonomyInput,
      importSharedTaxonomyText,
      saveTaxonomyCodebookNote,
      listSavedCodebookNotes,
      saveTextFileViaPicker,
      loadTextFileViaPicker,
      formatTaxonomySummary,
      extractTaxonomyDigest,
      resolvePDFAttachmentsFromItems,
      extractPDFAnnotationDigest,
      buildPDFTaxonomySummaryNote,
      copyDigestFromEditor,
      createDigestNoteFromEditor,
      openDigestDialog,
      openDigestFromEditor,
      openDigestFromItems,
      formatSlotDotHTML,
      renderVisualSummaryCardSVG,
      renderTaxonomyKeyCardSVG,
      insertTaxonomyCardInEditor,
      TagTreeCore: _tagTreeCore,
      openTagTreeWindow,
      collectLibraryTagSnapshot,
      renameTagSubtree,
      copyAnnotationAnchor,
      linkAnnotationToCopied,
      jumpToLinkedAnnotation,
      insertPinnedDiagramRef,
      noteHtmlToObsidianMarkdown,
      copyEditorAsObsidianMarkdown,
      batchPreviewNotes,
      batchApplyNotes,
      getTriageBridge,
      collectProseMirrorSelectionText,
      applyProseMirrorZingMatches,
      undoProseMirrorZingRanges,
      runAiZingOnEditor,
      handleAiSpanAction,
      isAtelierUnlocked,
      unlockAtelierThemes,
      recordSparkleClick,
      getSuiteHealthStatus,
      syncPaletteAcrossSuite,
      buildPlaygroundNoteHTML,
      launchLivePlaygroundNote,
      toggleStickyPainter(editor) {
        runAction(editor, { togglePainter: true });
        return Boolean(stickyPainterAction);
      },
      isStickyPainterActive: () => Boolean(stickyPainterAction),
      applyToActiveEditor(kind, slot) {
        const ed = [...attached.values()].map((r) => r.editor).find((e) => e._iframeWindow?.document?.hasFocus?.());
        if (ed) runAction(ed, slot === null ? { clear: kind } : { kind, slot });
        return !!ed;
      },
      attachedCount: () => attached.size,
      _launchInterceptor: null,
    },
    hooks: {
      async onStartup() {
        alive = true;
        patchRegister();
        observePrefs();
        registerReaderMenu();
        registerWithZoteroSuiteRegistry();
        try { ((typeof AporiaPipelineGuideZotero !== "undefined" && AporiaPipelineGuideZotero) || Zotero.AporiaPipelineGuideZotero)?.registerAporiaLocalBridgeOwner?.(Zotero, { ownerId: addonID || "zotero-taxonomy-notetaker@asstrole", addonVersion }); } catch (_) {}
        await registerPrefPane();
        for (const win of Zotero.getMainWindows()) {
          addToolsMenuItem(win);
          attachItemMenu(win);
          attachCollectionMenu(win);
          attachGroupStandardBanner(win);
        }
        for (const ed of Zotero.Notes?._editorInstances || []) attachEditor(ed).catch(logError);
        log(`v${addonVersion} started`);
      },
      async onMainWindowLoad(win) {
        addToolsMenuItem(win);
        attachItemMenu(win);
        attachCollectionMenu(win);
        attachGroupStandardBanner(win);
        for (const ed of Zotero.Notes?._editorInstances || []) attachEditor(ed).catch(logError);
      },
      async onMainWindowUnload(win) {
        try {
          const pg = win?.AporiaPipelineGuideZotero || (typeof AporiaPipelineGuideZotero !== "undefined" ? AporiaPipelineGuideZotero : null);
          pg?.teardownZoteroWindowOverlays?.(win);
        } catch (_) {}
        removeToolsMenuItem(win);
        detachItemMenu(win);
        detachCollectionMenu(win);
        detachGroupStandardBanner(win);
        sweepDead();
      },
      async onShutdown() {
        alive = false;
        try { ((typeof AporiaPipelineGuideZotero !== "undefined" && AporiaPipelineGuideZotero) || Zotero.AporiaPipelineGuideZotero)?.unregisterAporiaLocalBridgeOwner?.(Zotero, addonID || "zotero-taxonomy-notetaker@asstrole"); } catch (_) {}
        try {
          const reg = Zotero.ResearcherSuiteRegistry;
          const unregisterFn = reg && (reg.unregisterPlugin || reg.unregister);
          if (typeof unregisterFn === "function") unregisterFn.call(reg, "zotero-taxonomy-notetaker");
        } catch (_) {}
        unpatchRegister();
        for (const win of Zotero.getMainWindows()) {
          try {
            const pg = win?.AporiaPipelineGuideZotero || (typeof AporiaPipelineGuideZotero !== "undefined" ? AporiaPipelineGuideZotero : null);
            pg?.teardownZoteroWindowOverlays?.(win);
          } catch (_) {}
          removeToolsMenuItem(win);
          detachItemMenu(win);
          detachCollectionMenu(win);
          try { win?.speechSynthesis?.cancel?.(); } catch (_) {}
        }
        for (const rdr of Zotero.Reader?._readers || []) {
          try { rdr?._iframeWindow?.speechSynthesis?.cancel?.(); } catch (_) {}
          try { rdr?._iframeWindow?.document?.getElementById?.("tnt-reflow-drawer")?.remove?.(); } catch (_) {}
        }
        for (const dlg of [..._openDialogs]) {
          try { if (dlg && !isDead(dlg) && !dlg.closed) dlg.close(); } catch (_) {}
        }
        _openDialogs.clear();
        try {
          if (typeof Services !== "undefined" && Services.wm && typeof Services.wm.getEnumerator === "function") {
            const en = Services.wm.getEnumerator(null);
            while (en && en.hasMoreElements()) {
              const w = en.getNext();
              const docId = w?.document?.documentElement?.id || "";
              const wName = String(w?.name || "");
              if (
                docId === "tnt-digest-window" ||
                docId === "tnt-tag-tree-window" ||
                wName === "tnt-digest" ||
                wName === "tnt-tag-tree-window"
              ) {
                try { if (!w.closed) w.close(); } catch (_) {}
              }
            }
          }
        } catch (_) {}
        detachGroupStandardBanner(null);
        for (const id of prefObservers.splice(0)) {
          try {
            Zotero.Prefs.unregisterObserver(id);
          } catch (_) {
            /* ignore */
          }
        }
        if (readerHandler) {
          try {
            Zotero.Reader.unregisterEventListener("createAnnotationContextMenu", readerHandler);
          } catch (_) {
            /* ignore */
          }
          readerHandler = null;
        }
        if (readerViewHandler) {
          try {
            Zotero.Reader.unregisterEventListener("createViewContextMenu", readerViewHandler);
          } catch (_) {}
          readerViewHandler = null;
        }
        if (readerToolbarHandler) {
          try {
            Zotero.Reader.unregisterEventListener("renderToolbar", readerToolbarHandler);
          } catch (_) {
            /* ignore */
          }
          readerToolbarHandler = null;
        }
        for (const [popup, handler] of popupListeners.splice(0)) {
          if (isDead(popup)) continue;
          try {
            popup.removeEventListener("popupshowing", handler);
            popup.querySelectorAll(`.${MENU_CLASS}`).forEach((n) => n.remove());
          } catch (_) {
            /* ignore */
          }
        }
        for (const rec of attached.values()) {
          try {
            rec.cleanup();
          } catch (_) {
            /* ignore */
          }
        }
        attached.clear();
        if (activePronAudio) {
          try {
            activePronAudio.pause();
          } catch (_) {
            /* ignore */
          }
          activePronAudio = null;
        }
        const hostWin = Zotero.getMainWindow();
        for (const u of pronAudioCache.values()) {
          try {
            hostWin?.URL?.revokeObjectURL?.(u);
          } catch (_) {
            /* ignore */
          }
        }
        pronAudioCache.clear();
        if (prefPaneID && Zotero.PreferencePanes.unregister) {
          try {
            Zotero.PreferencePanes.unregister(prefPaneID);
          } catch (_) {
            /* ignore */
          }
        }
      },
    },
  };

  if (typeof module === "object" && module && module.exports) {
    module.exports = {
      noteHtmlToObsidianMarkdown,
      parseSharedTaxonomyInput,
      rgbDistance,
      colorDistance: rgbDistance,
      formatSlotDotHTML,
      srgbToLab,
      cie76DeltaE,
      snapHexToNearestPaletteSlot,
      mergeSyncZoneHtml,
      formatAnnotationCitation,
      convertObsidianMarkdownToZoteroHtml: convertObsidianMarkdownToZoteroHtmlSafe,
      ensureZoteroSuiteRegistry,
      extractReflowParagraphsForReader,
      isLibraryEditable,
    };
  }
})();
