/* Zotero Desk — Pure-JS Visual Import Template Engine (v1.18.3)
 * Zero DOM, zero Node fs, zero network globals, zero regex lookbehinds.
 * Exports module.exports (for node --test / bundling) and globalThis.TaxonomyZoteroTemplateCore.
 */
(function (root, factory) {
  let coreRef = null;
  if (typeof require === "function") {
    try {
      coreRef = require("./zotero-sync-core.js");
    } catch (_err) {
      coreRef = null;
    }
  }
  if (!coreRef && root && root.TaxonomyZoteroSyncCore) {
    coreRef = root.TaxonomyZoteroSyncCore;
  }
  const api = factory(coreRef);
  if (typeof module === "object" && module && module.exports) {
    module.exports = api;
  }
  if (root) {
    root.TaxonomyZoteroTemplateCore = api;
  }
})(typeof globalThis !== "undefined" ? globalThis : typeof window !== "undefined" ? window : this, function (coreInput) {
  "use strict";

  const FALLBACK_SLOTS = [
    { num: "1", id: "yellow",  hex: "#FFD400", name: "Yellow",         label: "Noteworthy, Emphasis, Important, Directives",                mark: "hl-yellow",  enabled: true },
    { num: "2", id: "orange",  hex: "#F19837", name: "Orange",         label: "Questions, Ethics, Conflict, Doubt, Ambiguity, Speculation", mark: "hl-orange",  enabled: true },
    { num: "3", id: "red",     hex: "#FF6666", name: "Red",            label: "Reserved, Consequential Emphasis, Imperatives",              mark: "hl-red",     enabled: true },
    { num: "4", id: "green",   hex: "#5FB236", name: "Green",          label: "Results, Findings, Assertions, Outcomes, Effects",           mark: "hl-green",   enabled: true },
    { num: "5", id: "blue",    hex: "#2EA8E5", name: "Blue",           label: "Framework, Theories, Concepts, Variables, Terms",            mark: "hl-blue",    enabled: true },
    { num: "6", id: "violet",  hex: "#9956BE", name: "Deep Violet",    label: "Purpose, Methods, Procedures, Research Questions, Hypotheses", mark: "hl-violet", enabled: true },
    { num: "7", id: "magenta", hex: "#E56EEE", name: "Bright Magenta", label: "Knowledge Gaps, Further Research",                           mark: "hl-magenta", enabled: true },
    { num: "8", id: "gray",    hex: "#7E8386", name: "Slate Gray",     label: "Literature Abstracts, Archival Context, Notes",              mark: "hl-gray",    enabled: true },
    { num: "9", id: "white",   hex: "#FFFFFF", name: "Pure White",     label: "Crisp White Standout Emphasis",                              mark: "hl-white",   enabled: true },
  ];

  function fallbackNormalizeHex(raw, fb) {
    const s = String(raw || "").trim();
    if (/^#[0-9a-f]{6}$/i.test(s)) return s.toUpperCase();
    if (/^#[0-9a-f]{8}$/i.test(s)) return s.slice(0, 7).toUpperCase();
    if (/^#[0-9a-f]{3}$/i.test(s)) return ("#" + s[1] + s[1] + s[2] + s[2] + s[3] + s[3]).toUpperCase();
    return fb || "#FFD400";
  }

  function fallbackYamlQuote(val) {
    const s = String(val == null ? "" : val).replace(/\r?\n/g, " ").trim();
    if (!s) return '""';
    return '"' + s.replace(/\\/g, "\\\\").replace(/"/g, '\\"') + '"';
  }

  const FALLBACK_CORE = {
    PLUGIN_VERSION: "1.18.3",
    META_START: "<!-- TNT_META_START -->",
    META_END: "<!-- TNT_META_END -->",
    SYNC_START: "<!-- TNT_SYNC_START -->",
    SYNC_END: "<!-- TNT_SYNC_END -->",
    NOTES_START: "<!-- TNT_NOTES_START -->",
    NOTES_END: "<!-- TNT_NOTES_END -->",
    AI_SUMMARY_START: "<!-- TNT_AI_SUMMARY_START -->",
    AI_SUMMARY_END: "<!-- TNT_AI_SUMMARY_END -->",
    unwrapItemData: (item) => (item && item.data) || item || {},
    cleanAnnotationText: (str) => String(str == null ? "" : str).replace(/\u0000/g, "").trim(),
    extractYear: (dateStr) => {
      const raw = String(dateStr || "").trim();
      if (!raw) return "";
      const qm = /^([\"“'])([\s\S]+?)([\"”'])$/.exec(raw);
      if (qm && ((qm[1] === qm[3]) || (qm[1] === "“" && qm[3] === "”"))) return qm[2].replace(/\s+/g, " ").trim();
      const bceM = /^\s*(ca?\.?|circa|~)?\s*(\d{1,4})(?:\s*[–\-/]\s*(\d{1,4}))?\s*(b\.?\s*c\.?\s*e?\.?)\s*$/i.exec(raw);
      if (bceM) {
        const pref = bceM[1] ? (bceM[1].trim() === "~" ? "~" : "ca. ") : "";
        return pref + parseInt(bceM[2], 10) + (bceM[3] ? ("–" + parseInt(bceM[3], 10)) : "") + " " + (/e/i.test(bceM[4]) ? "BCE" : "BC");
      }
      const rngM = /^\s*(ca?\.?|circa|~)?\s*(\d{3,4})\s*([–\-/])\s*(\d{2,4})\s*$/i.exec(raw);
      if (rngM) {
        const y1 = parseInt(rngM[2], 10);
        if (rngM[4].length === rngM[2].length && parseInt(rngM[4], 10) >= y1) {
          return (rngM[1] ? (rngM[1].trim() === "~" ? "~" : "ca. ") : "") + y1 + "–" + parseInt(rngM[4], 10);
        }
        if (rngM[2].length === 4 && rngM[4].length === 2 && (rngM[3] === "–" || parseInt(rngM[4], 10) > 12)) {
          const y2 = parseInt(rngM[2].slice(0, 2) + rngM[4], 10);
          if (y2 >= y1) return (rngM[1] ? (rngM[1].trim() === "~" ? "~" : "ca. ") : "") + y1 + "–" + (rngM[3] === "–" ? rngM[4] : y2);
        }
      }
      const approxM = /^\s*(ca?\.?|circa|~)\s*(\d{3,4})(\?)?\s*$/i.exec(raw);
      if (approxM) return (approxM[1].trim() === "~" ? "~" : "ca. ") + parseInt(approxM[2], 10) + (approxM[3] || "");
      const m4 = /(?:^|\D)(\d{4})(?=\D|$)/.exec(raw);
      if (m4) return m4[1];
      const m3 = /^\s*(\d{3})\s*$/.exec(raw);
      return m3 ? m3[1] : "";
    },
    extractOriginalDate: (d) => {
      const obj = (d && d.data) || d || {};
      const direct = String(obj.originalDate || "").trim();
      if (direct) return FALLBACK_CORE.extractYear(direct) || direct;
      if (obj.extra) {
        const em = /(?:^|\n)\s*(?:Original Date|orig-date)\s*:\s*([^\r\n]+)/i.exec(String(obj.extra));
        if (em && em[1].trim()) {
          const rawOrig = em[1].trim();
          return FALLBACK_CORE.extractYear(rawOrig) || rawOrig;
        }
      }
      return "";
    },
    extractDoi: (d) => {
      const obj = (d && d.data) || d || {};
      let raw = String(obj.DOI || obj.doi || "").trim();
      if (!raw && obj.extra) {
        const em = /(?:^|\n)DOI:\s*([^\s\r\n]+)/i.exec(String(obj.extra));
        if (em) raw = em[1].trim();
      }
      return raw.replace(/^https?:\/\/(?:dx\.)?doi\.org\//i, "").replace(/^doi:\s*/i, "").trim();
    },
    formatCreatorsList: (creators) => {
      const list = Array.isArray(creators) ? creators : [];
      const out = [];
      for (let i = 0; i < list.length; i++) {
        const c = list[i];
        if (!c) continue;
        if (c.lastName) {
          const fn = String(c.firstName || "").trim();
          out.push(fn ? (String(c.lastName).trim() + ", " + fn) : String(c.lastName).trim());
        } else if (c.name) {
          out.push(String(c.name).trim());
        }
      }
      return out;
    },
    formatAuthorYear: (d) => {
      const obj = (d && d.data) || d || {};
      const creators = Array.isArray(obj.creators) ? obj.creators : [];
      const lasts = [];
      for (let i = 0; i < creators.length; i++) {
        const c = creators[i];
        if (!c) continue;
        if (c.lastName) lasts.push(String(c.lastName).trim());
        else if (c.name) lasts.push(String(c.name).trim());
      }
      const authorPart = !lasts.length
        ? "Unknown"
        : lasts.length === 1
          ? lasts[0]
          : lasts.length === 2
            ? lasts[0] + " & " + lasts[1]
            : lasts[0] + " et al.";
      const pubYr = FALLBACK_CORE.extractYear(obj.date) || "";
      const origYr = FALLBACK_CORE.extractOriginalDate(obj) || "";
      const yr = (origYr && pubYr && origYr !== pubYr) ? (origYr + "/" + pubYr) : (pubYr || origYr || "n.d.");
      return authorPart + " (" + yr + ")";
    },
    resolveCitationKey: (d) => {
      const obj = (d && d.data) || d || {};
      const direct = String(obj.citationKey || obj.citekey || "").trim();
      if (direct) return direct.replace(/^@/, "");
      if (obj.extra) {
        const m = /(?:^|\n)Citation Key:\s*([^\s\r\n]+)/i.exec(String(obj.extra));
        if (m) return m[1].trim();
      }
      const rawYr = FALLBACK_CORE.extractYear(obj.date) || "";
      const yrTok = (/^\d+\s*bc/i.test(rawYr) ? rawYr.toLowerCase().replace(/[^a-z0-9]/g, "") : (/\b(\d{3,4})\b/.exec(rawYr)?.[1] || rawYr.toLowerCase().replace(/[^a-z0-9]/g, "").slice(0, 12)));
      const creators = Array.isArray(obj.creators) ? obj.creators : [];
      const firstLast = creators.length && (creators[0].lastName || creators[0].name)
        ? String(creators[0].lastName || creators[0].name).toLowerCase().replace(/[^a-z0-9]/g, "")
        : "";
      return (firstLast ? firstLast + yrTok : "") || String(obj.key || "source").toLowerCase();
    },
    sanitizeFilename: (name, maxLen) => {
      const lim = Number(maxLen) > 20 ? Number(maxLen) : 110;
      const cleaned = String(name || "Untitled")
        .replace(/[\u0000-\u001f\u007f\\/:*?"<>|#^\[\]]+/g, " ")
        .replace(/\s+/g, " ")
        .trim()
        .replace(/\.+$/, "");
      if (!cleaned || cleaned === "." || cleaned === "..") return "Untitled";
      return cleaned.length > lim ? cleaned.slice(0, lim).trim() : cleaned;
    },
    sanitizeObsidianTag: (tag) =>
      String(tag || "")
        .trim()
        .replace(/^#+/, "")
        .replace(/\s+/g, "-")
        .replace(/[^\p{L}\p{N}_/-]+/gu, "")
        .replace(/\/+/g, "/")
        .replace(/^\/|\/$/g, ""),
    getLibraryScope: (lib) => {
      const raw = String(lib || "users/0").trim();
      const gm = /^groups\/(\d+)$/i.exec(raw);
      if (gm) return { type: "group", id: gm[1], apiPath: "groups/" + gm[1], name: "Group " + gm[1] };
      return { type: "user", id: "0", apiPath: "users/0", name: "My Library" };
    },
    buildZoteroUri: (action, scope, key, params) => {
      const sc = scope && scope.type === "group" ? "groups/" + scope.id : "library";
      const act = action === "open-pdf" ? "open-pdf" : "select";
      let uri = "zotero://" + act + "/" + sc + "/items/" + String(key || "").toUpperCase();
      if (params && typeof params === "object") {
        const qs = [];
        if (params.page) qs.push("page=" + encodeURIComponent(String(params.page)));
        if (params.annotation) qs.push("annotation=" + encodeURIComponent(String(params.annotation)));
        if (qs.length) uri += "?" + qs.join("&");
      }
      return uri;
    },
    normalizePaletteSlots: (slots) => {
      const raw = Array.isArray(slots)
        ? slots
        : slots && Array.isArray(slots.slots)
          ? slots.slots
          : null;
      if (!raw || !raw.length) return FALLBACK_SLOTS.map((s) => Object.assign({}, s));
      return FALLBACK_SLOTS.map((def, idx) => {
        const match = raw.find((item) => item && (String(item.num || "") === def.num || String(item.id || "").toLowerCase() === def.id)) || raw[idx];
        if (!match || typeof match !== "object") return Object.assign({}, def);
        return {
          num: String(match.num || def.num),
          id: String(match.id || def.id).toLowerCase(),
          hex: fallbackNormalizeHex(match.hex, def.hex),
          name: String(match.name || def.name).trim() || def.name,
          label: String(match.label || def.label).trim() || def.label,
          mark: String(match.mark || def.mark),
          enabled: match.enabled !== false,
        };
      });
    },
    snapColorToSlot: (rawColor, slots) => {
      const list = Array.isArray(slots) && slots.length ? slots : FALLBACK_SLOTS;
      const sourceHex = fallbackNormalizeHex(rawColor, "#FFD400");
      const exact = list.find((s) => s && fallbackNormalizeHex(s.hex) === sourceHex);
      const chosen = exact || list[0] || FALLBACK_SLOTS[0];
      return { slot: chosen, hex: fallbackNormalizeHex(chosen.hex, "#FFD400"), sourceHex, distance: exact ? 0 : 1, exact: Boolean(exact) };
    },
    formatSlotDotHtml: (hex) => '<span class="tzs-dot" style="color: ' + fallbackNormalizeHex(hex, "#7E8386") + ';">●</span>',
    extractNoteTitleSnippet: (html, maxLen) => {
      const text = String(html || "").replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
      const lim = Number(maxLen) > 10 ? Number(maxLen) : 80;
      return text.slice(0, lim);
    },
    convertNoteHtmlToMarkdown: (rawHtml) =>
      String(rawHtml || "")
        .replace(/<(script|style)[^>]*>[\s\S]*?<\/\1>/gi, "")
        .replace(/<br\s*\/?>/gi, "\n")
        .replace(/<\/(?:p|div|li|h[1-6]|blockquote)>/gi, "\n")
        .replace(/<[^>]+>/g, "")
        .replace(/&amp;/g, "&")
        .replace(/&lt;/g, "<")
        .replace(/&gt;/g, ">")
        .replace(/&quot;/g, '"')
        .replace(/&#39;/g, "'")
        .replace(/\n{3,}/g, "\n\n")
        .trim(),
    parseFrontmatterSplit: (markdown) => {
      const raw = String(markdown || "");
      const emptyM = /^\uFEFF?---[ \t]*\r?\n---[ \t]*(?:\r?\n|$)/.exec(raw);
      if (emptyM) return { hasFm: true, fmText: "", body: raw.slice(emptyM[0].length) };
      const m = /^\uFEFF?---[ \t]*\r?\n([\s\S]*?)\r?\n---[ \t]*(?:\r?\n|$)/.exec(raw);
      if (!m) return { hasFm: false, fmText: "", body: raw };
      return { hasFm: true, fmText: m[1], body: raw.slice(m[0].length) };
    },
    mergeFrontmatterNonDestructive: (existingFmText, managedMap) => {
      const lines = [];
      const seen = new Set();
      const existing = String(existingFmText || "").trim();
      if (existing) {
        const rawLines = existing.split(/\r?\n/);
        for (let i = 0; i < rawLines.length; i++) {
          const km = /^([A-Za-z0-9_-]+)\s*:/.exec(rawLines[i]);
          if (km && managedMap && Object.prototype.hasOwnProperty.call(managedMap, km[1])) {
            continue;
          }
          lines.push(rawLines[i]);
        }
      }
      const keys = Object.keys(managedMap || {});
      for (let i = 0; i < keys.length; i++) {
        const k = keys[i];
        if (seen.has(k)) continue;
        seen.add(k);
        const v = managedMap[k];
        if (Array.isArray(v)) {
          if (!v.length) lines.push(k + ": []");
          else {
            lines.push(k + ":");
            for (let j = 0; j < v.length; j++) lines.push("  - " + fallbackYamlQuote(v[j]));
          }
        } else if (typeof v === "number" || typeof v === "boolean") {
          lines.push(k + ": " + String(v));
        } else {
          lines.push(k + ": " + fallbackYamlQuote(v));
        }
      }
      return ["---", ...lines, "---"].join("\n");
    },
    extractExistingBlockIds: (body) => {
      const map = new Map();
      const re = /\^(ann-([a-z0-9]+))\b/gi;
      let m;
      while ((m = re.exec(String(body || ""))) !== null) {
        map.set(m[2].toUpperCase(), m[1]);
      }
      return map;
    },
  };

  const core = Object.assign({}, FALLBACK_CORE, coreInput && typeof coreInput === "object" ? coreInput : {});

  const BUNDLE_FORMAT = "tzs-import-templates-v1";
  const DEFAULT_FRONTMATTER_FIELDS = [
    "title",
    "citationKey",
    "zotero-key",
    "zotero-library",
    "zotero-uri",
    "itemType",
    "year",
    "authors",
    "publication",
    "doi",
    "collections",
    "tzs_synced_at",
    "tzs_version",
  ];
  const ALL_FRONTMATTER_FIELDS = [
    { id: "title", label: "title" },
    { id: "citationKey", label: "citationKey" },
    { id: "zotero-key", label: "zotero-key (locked)", locked: true },
    { id: "zotero-library", label: "zotero-library" },
    { id: "zotero-uri", label: "zotero-uri" },
    { id: "itemType", label: "itemType" },
    { id: "year", label: "year" },
    { id: "authors", label: "authors" },
    { id: "publication", label: "publication" },
    { id: "doi", label: "doi" },
    { id: "url", label: "url" },
    { id: "collections", label: "collections" },
    { id: "tags", label: "tags" },
    { id: "tzs_synced_at", label: "tzs_synced_at" },
    { id: "tzs_version", label: "tzs_version" },
  ];
  const ITEM_TYPE_CHIPS = [
    { id: "journalArticle", label: "Article" },
    { id: "book", label: "Book" },
    { id: "bookSection", label: "Chapter" },
    { id: "preprint", label: "Preprint" },
    { id: "conferencePaper", label: "Conf" },
    { id: "thesis", label: "Thesis" },
    { id: "webpage", label: "Webpage" },
  ];
  const FILENAME_TOKENS = [
    "{{authorYear}}",
    "{{citekey}}",
    "{{year}}",
    "{{firstAuthor}}",
    "{{title}}",
    "{{itemKey}}",
  ];
  const CUSTOM_TEMPLATE_TOKENS = [
    "{{title}}",
    "{{citekey}}",
    "{{authorYear}}",
    "{{authors}}",
    "{{year}}",
    "{{publication}}",
    "{{doi}}",
    "{{url}}",
    "{{abstract}}",
    "{{apaCitation}}",
    "{{chicagoCitation}}",
    "{{mlaCitation}}",
    "{{ieeeCitation}}",
    "{{zoteroUri}}",
    "{{pdfLink}}",
    "{{collections}}",
    "{{tags}}",
    "{{metaBlock}}",
    "{{annotations}}",
    "{{zoteroNotes}}",
  ];

  function cloneDeep(obj) {
    return JSON.parse(JSON.stringify(obj));
  }

  function makeDefaultBlocks() {
    return [
      { id: "header", type: "header", label: "Header / Citation", enabled: true, style: "callout", citationStyle: "apa7", showLinks: true, showTags: false },
      { id: "abstract", type: "abstract", label: "Abstract", enabled: false, style: "collapsible" },
      { id: "freeform", type: "freeform", label: "Synthesis & Notes", enabled: true, heading: "Synthesis & Notes" },
      { id: "ai_summary", type: "ai_summary", label: "AI Triage Summary", enabled: false, heading: "AI Triage Summary" },
      { id: "annotations", type: "annotations", label: "Annotations", enabled: true, heading: "Zotero Annotations", groupBy: "none", format: "bullet", showSemanticLabels: true, showHighlightColor: true, preserveBlockIds: true },
      { id: "zotero_notes", type: "zotero_notes", label: "Zotero Child Notes", enabled: true, heading: "Zotero Notes", mode: "inline" },
    ];
  }

  const BUILTIN_IMPORT_PRESETS = [
    {
      id: "preset_asstrole_suite",
      name: "Aporia Atelier Suite",
      description: "Anti-overwrite metadata callout, Synthesis zone, color-coded annotations with ^block-id, and highlight-preserving child notes.",
      isBuiltin: true,
      highlightMode: "notetaker",
      filenamePattern: "{{authorYear}} - {{title}}",
      folderRule: "inherit",
      customFolder: "",
      matchItemTypes: [],
      frontmatter: {
        fields: DEFAULT_FRONTMATTER_FIELDS.slice(),
        customFields: [],
      },
      blocks: [
        { id: "header", type: "header", label: "Header / Citation", enabled: true, style: "callout", citationStyle: "apa7", showLinks: true, showTags: false },
        { id: "abstract", type: "abstract", label: "Abstract", enabled: false, style: "collapsible" },
        { id: "freeform", type: "freeform", label: "Synthesis & Notes", enabled: true, heading: "Synthesis & Notes" },
        { id: "ai_summary", type: "ai_summary", label: "AI Triage Summary", enabled: false, heading: "AI Triage Summary" },
        { id: "annotations", type: "annotations", label: "Annotations", enabled: true, heading: "Zotero Annotations", groupBy: "none", format: "bullet", showSemanticLabels: true, showHighlightColor: true, preserveBlockIds: true },
        { id: "zotero_notes", type: "zotero_notes", label: "Zotero Child Notes", enabled: true, heading: "Zotero Notes", mode: "inline" },
      ],
      customTemplateMode: false,
      customTemplateFile: "",
    },
    {
      id: "preset_clean_minimal",
      name: "Clean Minimal Markdown",
      description: "Lean YAML, plain ==highlight== Markdown (zero inline HTML), collapsible Abstract, and clean blockquote annotations.",
      isBuiltin: true,
      highlightMode: "markdown",
      filenamePattern: "{{authorYear}} - {{title}}",
      folderRule: "inherit",
      customFolder: "",
      matchItemTypes: [],
      frontmatter: {
        fields: ["title", "citationKey", "zotero-key", "year", "authors", "doi"],
        customFields: [],
      },
      blocks: [
        { id: "header", type: "header", label: "Header / Citation", enabled: true, style: "heading", citationStyle: "apa7", showLinks: true, showTags: false },
        { id: "abstract", type: "abstract", label: "Abstract", enabled: true, style: "collapsible" },
        { id: "freeform", type: "freeform", label: "Synthesis & Notes", enabled: true, heading: "Notes" },
        { id: "ai_summary", type: "ai_summary", label: "AI Triage Summary", enabled: false, heading: "AI Triage Summary" },
        { id: "annotations", type: "annotations", label: "Annotations", enabled: true, heading: "Highlights", groupBy: "none", format: "blockquote", showSemanticLabels: false, showHighlightColor: false, preserveBlockIds: true },
        { id: "zotero_notes", type: "zotero_notes", label: "Zotero Child Notes", enabled: true, heading: "Zotero Notes", mode: "inline" },
      ],
      customTemplateMode: false,
      customTemplateFile: "",
    },
    {
      id: "preset_structured_reading",
      name: "Structured Reading Notes",
      description: "Research workflow template with reading_tier/status YAML keys, open Abstract, AI Triage zone, and callout annotations grouped by 9-Slot Category.",
      isBuiltin: true,
      highlightMode: "notetaker",
      filenamePattern: "{{authorYear}} - {{title}}",
      folderRule: "inherit",
      customFolder: "",
      matchItemTypes: [],
      frontmatter: {
        fields: ["title", "citationKey", "zotero-key", "zotero-library", "zotero-uri", "itemType", "year", "authors", "publication", "doi", "collections", "tags"],
        customFields: [
          { key: "reading_tier", value: "skim" },
          { key: "status", value: "unread" },
        ],
      },
      blocks: [
        { id: "header", type: "header", label: "Header / Citation", enabled: true, style: "callout", citationStyle: "apa7", showLinks: true, showTags: true },
        { id: "abstract", type: "abstract", label: "Abstract", enabled: true, style: "open" },
        { id: "freeform", type: "freeform", label: "Synthesis & Notes", enabled: true, heading: "Synthesis & Notes" },
        { id: "ai_summary", type: "ai_summary", label: "AI Triage Summary", enabled: true, heading: "AI Triage Summary" },
        { id: "annotations", type: "annotations", label: "Annotations", enabled: true, heading: "Coded Annotations", groupBy: "slot", format: "callout", showSemanticLabels: true, showHighlightColor: true, preserveBlockIds: true },
        { id: "zotero_notes", type: "zotero_notes", label: "Zotero Child Notes", enabled: true, heading: "Zotero Notes", mode: "inline" },
      ],
      customTemplateMode: false,
      customTemplateFile: "",
    },
    {
      id: "preset_zotlit_familiar",
      name: "ZotLit-Style Familiar",
      description: "{{citekey}} filenames, full YAML + tags, compact header, exact Zotero HTML highlight colors, annotations grouped by page, and linked child notes.",
      isBuiltin: true,
      highlightMode: "zotero-html",
      filenamePattern: "{{citekey}}",
      folderRule: "inherit",
      customFolder: "",
      matchItemTypes: [],
      frontmatter: {
        fields: ["title", "citationKey", "zotero-key", "zotero-library", "zotero-uri", "itemType", "year", "authors", "publication", "doi", "url", "collections", "tags", "tzs_synced_at"],
        customFields: [],
      },
      blocks: [
        { id: "header", type: "header", label: "Header / Citation", enabled: true, style: "minimal", citationStyle: "compact", showLinks: true, showTags: true },
        { id: "abstract", type: "abstract", label: "Abstract", enabled: true, style: "collapsible" },
        { id: "annotations", type: "annotations", label: "Annotations", enabled: true, heading: "Annotations", groupBy: "page", format: "bullet", showSemanticLabels: true, showHighlightColor: true, preserveBlockIds: true },
        { id: "zotero_notes", type: "zotero_notes", label: "Zotero Child Notes", enabled: true, heading: "Child Notes", mode: "linked" },
        { id: "freeform", type: "freeform", label: "Synthesis & Notes", enabled: true, heading: "My Notes" },
        { id: "ai_summary", type: "ai_summary", label: "AI Triage Summary", enabled: false, heading: "AI Triage Summary" },
      ],
      customTemplateMode: false,
      customTemplateFile: "",
    },
  ];

  function normalizeHighlightMode(raw) {
    const s = String(raw || "notetaker").toLowerCase();
    if (s === "zotero-html" || s === "html" || s === "zotero") return "zotero-html";
    if (s === "markdown" || s === "plain" || s === "obsidian") return "markdown";
    return "notetaker";
  }

  function normalizeFolderRule(raw) {
    const s = String(raw || "inherit").toLowerCase();
    if (s === "flat" || s === "mirror-collections" || s === "custom") return s;
    return "inherit";
  }

  function normalizeBlock(raw, fallback) {
    const b = raw && typeof raw === "object" ? raw : {};
    const fb = fallback || {};
    const type = String(b.type || fb.type || "freeform");
    const out = {
      id: String(b.id || fb.id || type),
      type,
      label: String(b.label || fb.label || type),
      enabled: b.enabled !== undefined ? Boolean(b.enabled) : Boolean(fb.enabled !== false),
    };
    if (type === "header") {
      out.style = ["callout", "heading", "minimal"].includes(b.style) ? b.style : (fb.style || "callout");
      out.citationStyle = ["apa7", "chicago", "mla9", "ieee", "compact"].includes(b.citationStyle) ? b.citationStyle : (fb.citationStyle || "apa7");
      out.showLinks = b.showLinks !== undefined ? Boolean(b.showLinks) : (fb.showLinks !== false);
      out.showTags = b.showTags !== undefined ? Boolean(b.showTags) : Boolean(fb.showTags);
    } else if (type === "abstract") {
      out.style = ["collapsible", "open", "plain"].includes(b.style) ? b.style : (fb.style || "collapsible");
    } else if (type === "annotations") {
      out.heading = String(b.heading || fb.heading || "Zotero Annotations").trim();
      out.groupBy = ["none", "page", "slot", "tag", "pdf"].includes(b.groupBy) ? b.groupBy : (fb.groupBy || "none");
      out.format = ["bullet", "callout", "blockquote", "table"].includes(b.format) ? b.format : (fb.format || "bullet");
      out.showSemanticLabels = b.showSemanticLabels !== undefined ? Boolean(b.showSemanticLabels) : (fb.showSemanticLabels !== false);
      out.showHighlightColor = b.showHighlightColor !== undefined ? Boolean(b.showHighlightColor) : (fb.showHighlightColor !== false);
      out.preserveBlockIds = b.preserveBlockIds !== undefined ? Boolean(b.preserveBlockIds) : (fb.preserveBlockIds !== false);
    } else if (type === "zotero_notes") {
      out.heading = String(b.heading || fb.heading || "Zotero Notes").trim();
      out.mode = ["inline", "linked", "excluded"].includes(b.mode) ? b.mode : (fb.mode || "inline");
    } else if (type === "ai_summary") {
      out.heading = String(b.heading || fb.heading || "AI Triage Summary").trim();
    } else {
      out.heading = String(b.heading || fb.heading || "Synthesis & Notes").trim();
    }
    return out;
  }

  function normalizeImportTemplate(raw, fallback) {
    const src = raw && typeof raw === "object" ? raw : {};
    const fb = fallback && typeof fallback === "object" ? fallback : BUILTIN_IMPORT_PRESETS[0];
    const id = String(src.id || fb.id || ("tpl_" + Date.now())).replace(/[^A-Za-z0-9_-]/g, "_");
    const fieldsRaw = src.frontmatter && Array.isArray(src.frontmatter.fields)
      ? src.frontmatter.fields
      : (fb.frontmatter && Array.isArray(fb.frontmatter.fields) ? fb.frontmatter.fields : DEFAULT_FRONTMATTER_FIELDS);
    const fieldSet = new Set();
    const fields = [];
    for (let i = 0; i < fieldsRaw.length; i++) {
      const f = String(fieldsRaw[i] || "").trim();
      if (f && !fieldSet.has(f)) {
        fieldSet.add(f);
        fields.push(f);
      }
    }
    if (!fieldSet.has("zotero-key")) fields.push("zotero-key");

    const customFieldsRaw = src.frontmatter && Array.isArray(src.frontmatter.customFields)
      ? src.frontmatter.customFields
      : (fb.frontmatter && Array.isArray(fb.frontmatter.customFields) ? fb.frontmatter.customFields : []);
    const customFields = [];
    for (let i = 0; i < customFieldsRaw.length; i++) {
      const cf = customFieldsRaw[i];
      if (!cf || typeof cf !== "object") continue;
      const k = String(cf.key || "").trim();
      if (!k) continue;
      customFields.push({ key: k, value: cf.value === undefined || cf.value === null ? "" : String(cf.value) });
    }

    const defaultBlocks = makeDefaultBlocks();
    const defaultByType = Object.create(null);
    for (let i = 0; i < defaultBlocks.length; i++) defaultByType[defaultBlocks[i].type] = defaultBlocks[i];
    const rawBlocks = Array.isArray(src.blocks) && src.blocks.length ? src.blocks : (Array.isArray(fb.blocks) ? fb.blocks : defaultBlocks);
    const seenTypes = new Set();
    const blocks = [];
    for (let i = 0; i < rawBlocks.length; i++) {
      const rb = rawBlocks[i];
      if (!rb || typeof rb !== "object") continue;
      const bt = String(rb.type || "");
      if (!defaultByType[bt] || seenTypes.has(bt)) continue;
      seenTypes.add(bt);
      blocks.push(normalizeBlock(rb, defaultByType[bt]));
    }
    for (let i = 0; i < defaultBlocks.length; i++) {
      if (!seenTypes.has(defaultBlocks[i].type)) {
        blocks.push(cloneDeep(defaultBlocks[i]));
      }
    }

    const rawMatch = Array.isArray(src.matchItemTypes) ? src.matchItemTypes : [];
    const matchItemTypes = [];
    const matchSeen = new Set();
    for (let i = 0; i < rawMatch.length; i++) {
      const t = String(rawMatch[i] || "").trim();
      if (t && !matchSeen.has(t)) {
        matchSeen.add(t);
        matchItemTypes.push(t);
      }
    }

    return {
      id,
      name: String(src.name || fb.name || "Untitled Template").trim() || "Untitled Template",
      description: String(src.description !== undefined ? src.description : (fb.description || "")).trim(),
      isBuiltin: Boolean(src.isBuiltin !== undefined ? src.isBuiltin : fb.isBuiltin),
      highlightMode: normalizeHighlightMode(src.highlightMode || fb.highlightMode),
      filenamePattern: String(src.filenamePattern || fb.filenamePattern || "{{authorYear}} - {{title}}").trim() || "{{authorYear}} - {{title}}",
      folderRule: normalizeFolderRule(src.folderRule || fb.folderRule),
      customFolder: String(src.customFolder !== undefined ? src.customFolder : (fb.customFolder || "")).trim(),
      matchItemTypes,
      frontmatter: { fields, customFields },
      blocks,
      customTemplateMode: Boolean(src.customTemplateMode),
      customTemplateFile: String(src.customTemplateFile || "").trim(),
    };
  }

  function normalizeImportTemplatesConfig(raw) {
    const src = raw && typeof raw === "object" ? raw : {};
    const customTemplates = [];
    const seenIds = new Set(BUILTIN_IMPORT_PRESETS.map((p) => p.id));
    if (Array.isArray(src.customTemplates)) {
      for (let i = 0; i < src.customTemplates.length; i++) {
        const rawTpl = src.customTemplates[i];
        if (!rawTpl || typeof rawTpl !== "object") continue;
        const norm = normalizeImportTemplate(Object.assign({}, rawTpl, { isBuiltin: false }), BUILTIN_IMPORT_PRESETS[0]);
        if (seenIds.has(norm.id)) {
          norm.id = "custom_" + norm.id + "_" + i;
        }
        seenIds.add(norm.id);
        customTemplates.push(norm);
      }
    }
    const presetOverrides = {};
    if (src.presetOverrides && typeof src.presetOverrides === "object") {
      for (let i = 0; i < BUILTIN_IMPORT_PRESETS.length; i++) {
        const p = BUILTIN_IMPORT_PRESETS[i];
        if (src.presetOverrides[p.id] && typeof src.presetOverrides[p.id] === "object") {
          presetOverrides[p.id] = normalizeImportTemplate(
            Object.assign({}, src.presetOverrides[p.id], { id: p.id, isBuiltin: true }),
            p
          );
        }
      }
    }
    const allIds = new Set([
      ...BUILTIN_IMPORT_PRESETS.map((p) => p.id),
      ...customTemplates.map((t) => t.id),
    ]);
    const requestedActive = String(src.activeTemplateId || "").trim();
    const activeTemplateId = allIds.has(requestedActive) ? requestedActive : BUILTIN_IMPORT_PRESETS[0].id;
    return {
      activeTemplateId,
      globalHighlightMode: normalizeHighlightMode(src.globalHighlightMode || "notetaker"),
      customTemplates,
      presetOverrides,
    };
  }

  function getAllTemplates(config) {
    const cfg = normalizeImportTemplatesConfig(config);
    const builtins = BUILTIN_IMPORT_PRESETS.map((p) =>
      cfg.presetOverrides[p.id]
        ? normalizeImportTemplate(cfg.presetOverrides[p.id], p)
        : normalizeImportTemplate(p, p)
    );
    return builtins.concat(cfg.customTemplates.map((t) => normalizeImportTemplate(t, BUILTIN_IMPORT_PRESETS[0])));
  }

  function getTemplateById(config, templateId) {
    const all = getAllTemplates(config);
    const target = String(templateId || "");
    return all.find((t) => t.id === target) || all[0];
  }

  function resolveTemplateForItem(item, config) {
    const cfg = normalizeImportTemplatesConfig(config);
    const d = core.unwrapItemData ? core.unwrapItemData(item) : ((item && item.data) || item || {});
    const itemType = String(d.itemType || "").trim().toLowerCase();
    const all = getAllTemplates(cfg);
    if (itemType) {
      // Custom templates take priority over presets when both match itemType
      const customMatch = all.find(
        (t) => !t.isBuiltin && Array.isArray(t.matchItemTypes) && t.matchItemTypes.some((m) => String(m).toLowerCase() === itemType)
      );
      if (customMatch) return customMatch;
      const presetMatch = all.find(
        (t) => t.isBuiltin && Array.isArray(t.matchItemTypes) && t.matchItemTypes.some((m) => String(m).toLowerCase() === itemType)
      );
      if (presetMatch) return presetMatch;
    }
    return getTemplateById(cfg, cfg.activeTemplateId);
  }

  function formatCreatorsApa(creators) {
    const list = Array.isArray(creators) ? creators : [];
    const parts = [];
    for (let i = 0; i < list.length; i++) {
      const c = list[i];
      if (!c) continue;
      if (c.lastName) {
        const initials = String(c.firstName || "")
          .trim()
          .split(/[\s-]+/)
          .filter(Boolean)
          .map((w) => w[0].toUpperCase() + ".")
          .join(" ");
        parts.push(initials ? (String(c.lastName).trim() + ", " + initials) : String(c.lastName).trim());
      } else if (c.name) {
        parts.push(String(c.name).trim());
      }
    }
    if (!parts.length) return "Unknown";
    if (parts.length === 1) return parts[0];
    if (parts.length === 2) return parts[0] + ", & " + parts[1];
    if (parts.length <= 20) return parts.slice(0, -1).join(", ") + ", & " + parts[parts.length - 1];
    return parts.slice(0, 19).join(", ") + ", … " + parts[parts.length - 1];
  }

  function formatCreatorsFullNames(creators) {
    const list = Array.isArray(creators) ? creators : [];
    const parts = [];
    for (let i = 0; i < list.length; i++) {
      const c = list[i];
      if (!c) continue;
      if (c.lastName) {
        const fn = String(c.firstName || "").trim();
        parts.push({ last: String(c.lastName).trim(), first: fn, full: fn ? (fn + " " + String(c.lastName).trim()) : String(c.lastName).trim() });
      } else if (c.name) {
        parts.push({ last: String(c.name).trim(), first: "", full: String(c.name).trim() });
      }
    }
    return parts;
  }

  function formatCitation(item, style) {
    const d = (item && item.data) || item || {};
    const s = String(style || "apa7").toLowerCase();
    const title = core.cleanAnnotationText(d.title || "Untitled Source") || "Untitled Source";
    const year = core.extractYear(d.date) || "n.d.";
    const origYear = typeof core.extractOriginalDate === "function" ? core.extractOriginalDate(d) : "";
    const pub = core.cleanAnnotationText(d.publicationTitle || d.bookTitle || d.proceedingsTitle || d.websiteTitle || "");
    const vol = String(d.volume || "").trim();
    const issue = String(d.issue || "").trim();
    const pages = String(d.pages || "").trim();
    const doi = core.extractDoi(d);
    const url = String(d.url || "").trim();

    if (s === "compact") {
      return core.formatAuthorYear(d) + " — " + title + (pub ? " (*" + pub + "*)" : "");
    }
    if (s === "chicago") {
      const names = formatCreatorsFullNames(d.creators);
      const authorStr = !names.length
        ? "Unknown"
        : names.length === 1
          ? (names[0].first ? names[0].last + ", " + names[0].first : names[0].last)
          : (names[0].first ? names[0].last + ", " + names[0].first : names[0].last) + ", and " + names.slice(1).map((n) => n.full).join(", ");
      const venue = pub ? (" *" + pub + "*") : "";
      const volIss = vol ? (" " + vol + (issue ? ", no. " + issue : "")) : "";
      const pg = pages ? (": " + pages) : "";
      const ref = doi ? (" https://doi.org/" + doi + ".") : (url ? (" " + url + ".") : ".");
      return authorStr + ". " + year + ". “" + title + ".”" + venue + volIss + pg + ref;
    }
    if (s === "mla9") {
      const names = formatCreatorsFullNames(d.creators);
      const authorStr = !names.length
        ? "Unknown"
        : names.length === 1
          ? (names[0].first ? names[0].last + ", " + names[0].first : names[0].last)
          : names.length === 2
            ? (names[0].first ? names[0].last + ", " + names[0].first : names[0].last) + ", and " + names[1].full
            : (names[0].first ? names[0].last + ", " + names[0].first : names[0].last) + ", et al.";
      const parts = [authorStr + ".", "“" + title + ".”"];
      if (pub) parts.push("*" + pub + "*,");
      if (vol) parts.push("vol. " + vol + ",");
      if (issue) parts.push("no. " + issue + ",");
      parts.push(year + (pages ? (", pp. " + pages + ".") : "."));
      if (doi) parts.push("https://doi.org/" + doi + ".");
      return parts.join(" ");
    }
    if (s === "ieee") {
      const names = formatCreatorsFullNames(d.creators);
      const authorStr = !names.length
        ? "Unknown"
        : names.map((n) => (n.first ? n.first.split(/\s+/).filter(Boolean).map((w) => w[0].toUpperCase() + ".").join(" ") + " " + n.last : n.last)).join(", ");
      const parts = [authorStr + ",", "“" + title + ",”"];
      if (pub) parts.push("*" + pub + "*,");
      if (vol) parts.push("vol. " + vol + ",");
      if (issue) parts.push("no. " + issue + ",");
      if (pages) parts.push("pp. " + pages + ",");
      parts.push(year + (doi ? (", doi: " + doi + ".") : "."));
      return parts.join(" ");
    }
    // Default APA 7
    const apaAuthors = formatCreatorsApa(d.creators);
    let out = apaAuthors + " (" + year + "). " + title + (/[.!?]$/.test(title) ? "" : ".");
    if (pub) {
      out += " *" + pub + "*";
      if (vol) {
        out += ", *" + vol + "*";
        if (issue) out += "(" + issue + ")";
      }
      if (pages) out += ", " + pages;
      out += ".";
    }
    if (doi) out += " https://doi.org/" + doi;
    else if (url) out += " " + url;
    if (origYear && origYear !== year) out += " (Original work published " + origYear + ")";
    return out;
  }

  const BLOCKED_PATH_SEGMENTS = new Set([".obsidian", "_irb_key_local_only", "pseudonyms.json"]);

  function cleanPathSegment(seg) {
    const raw = String(seg == null ? "" : seg);
    if (!raw.trim()) return "";
    if (raw.indexOf("\u0000") !== -1) return "";
    const trimmed = raw.trim();
    if (/^[A-Za-z]:/.test(trimmed)) return "";
    const parts = trimmed.replace(/\\/g, "/").split("/");
    const safe = [];
    for (let i = 0; i < parts.length; i++) {
      let part = parts[i].trim();
      if (!part || part === ".") continue;
      if (part === ".." || /^[A-Za-z]:/.test(part)) return "";
      if (BLOCKED_PATH_SEGMENTS.has(part.toLowerCase())) return "";
      part = part.replace(/[:*?"<>|\u0000-\u001f\u007f]+/g, "").trim();
      if (!part || part === "." || part === ".." || /^\.+$/.test(part)) continue;
      if (BLOCKED_PATH_SEGMENTS.has(part.toLowerCase())) return "";
      safe.push(part);
    }
    return safe.join("/");
  }

  function getFirstCreatorLast(d) {
    const creators = Array.isArray(d.creators) ? d.creators : [];
    for (let i = 0; i < creators.length; i++) {
      const c = creators[i];
      if (!c) continue;
      if (c.lastName) return String(c.lastName).trim();
      if (c.name) return String(c.name).trim();
    }
    return "Unknown";
  }

  function resolveImportTargetPath(item, template, ctx) {
    const d = (item && item.data) || item || {};
    const tpl = normalizeImportTemplate(template, BUILTIN_IMPORT_PRESETS[0]);
    const c = ctx && typeof ctx === "object" ? ctx : {};
    const baseFolder = cleanPathSegment(c.baseFolder || "_Literature_Notes") || "_Literature_Notes";
    const colNames = Array.isArray(c.collectionNames) ? c.collectionNames.filter(Boolean) : [];
    const safeCol = colNames.length ? cleanPathSegment(colNames[0]) : "";
    const mirrorDefault = Boolean(c.mirrorCollectionTree);

    let folder = baseFolder;
    if (tpl.folderRule === "flat") {
      folder = baseFolder;
    } else if (tpl.folderRule === "mirror-collections") {
      folder = safeCol ? (cleanPathSegment(baseFolder + "/" + safeCol) || baseFolder) : baseFolder;
    } else if (tpl.folderRule === "custom" && tpl.customFolder) {
      folder = cleanPathSegment(tpl.customFolder) || baseFolder;
    } else if (mirrorDefault && safeCol) {
      folder = cleanPathSegment(baseFolder + "/" + safeCol) || baseFolder;
    }

    const tokens = {
      authorYear: core.formatAuthorYear(d),
      citekey: core.resolveCitationKey(d),
      year: core.extractYear(d.date) || "n.d.",
      firstAuthor: getFirstCreatorLast(d),
      title: String(d.title || d.key || "Untitled"),
      itemKey: String(d.key || "").toUpperCase(),
    };
    const expanded = String(tpl.filenamePattern || "{{authorYear}} - {{title}}").replace(
      /\{\{\s*(authorYear|citekey|year|firstAuthor|title|itemKey)\s*\}\}/g,
      (_m, key) => tokens[key] || ""
    );
    const sanitizedName = core.sanitizeFilename(expanded, 95);
    const filename = (sanitizedName && sanitizedName !== "." && sanitizedName !== ".." ? sanitizedName : "Untitled") + ".md";
    return {
      folder,
      filename,
      fullPath: folder + "/" + filename,
    };
  }

  function validateCustomTemplateText(templateText) {
    const text = String(templateText || "");
    const hasSyncStart = text.indexOf(core.SYNC_START) !== -1;
    const hasSyncEnd = text.indexOf(core.SYNC_END) !== -1;
    const hasSyncFences = hasSyncStart && hasSyncEnd && text.indexOf(core.SYNC_START) < text.indexOf(core.SYNC_END);
    const hasMetaStart = text.indexOf(core.META_START) !== -1;
    const hasMetaEnd = text.indexOf(core.META_END) !== -1;
    const hasMetaFences = hasMetaStart && hasMetaEnd && text.indexOf(core.META_START) < text.indexOf(core.META_END);
    const hasAnnotationsToken = /\{\{\s*annotations\s*\}\}/.test(text);
    const warnings = [];
    if (!hasSyncFences) {
      warnings.push("Missing <!-- TNT_SYNC_START --> / <!-- TNT_SYNC_END --> protection fences — re-syncs cannot safely update annotations in place without overwriting prose.");
    }
    if (!hasAnnotationsToken && !hasSyncFences) {
      warnings.push("No {{annotations}} token found — Zotero PDF annotations will not appear in imported notes.");
    }
    if (!hasMetaFences) {
      warnings.push("Optional <!-- TNT_META_START --> / <!-- TNT_META_END --> fences not found — metadata updates will rely on YAML frontmatter only.");
    }
    return {
      hasSyncFences,
      hasMetaFences,
      hasAnnotationsToken,
      warnings,
    };
  }

  function buildTemplateFrontmatter(item, template, ctx) {
    const d = (item && item.data) || item || {};
    const tpl = normalizeImportTemplate(template, BUILTIN_IMPORT_PRESETS[0]);
    const c = ctx && typeof ctx === "object" ? ctx : {};
    const scope = core.getLibraryScope(c.library || "users/0");
    const isStandaloneEink = Boolean(c.isStandaloneEink);
    const itemKey = String(d.key || "").toUpperCase();
    const rawTags = Array.isArray(d.tags)
      ? d.tags.map((t) => (typeof t === "string" ? t : (t && t.tag) || "")).map((t) => core.sanitizeObsidianTag(t)).filter(Boolean)
      : [];
    const seenTags = new Set();
    const cleanTags = [];
    for (let i = 0; i < rawTags.length; i++) {
      const k = rawTags[i].toLowerCase();
      if (!seenTags.has(k)) {
        seenTags.add(k);
        cleanTags.push(rawTags[i]);
      }
    }

    const available = {
      title: String(d.title || "Untitled Source"),
      citationKey: core.resolveCitationKey(d),
      "zotero-key": isStandaloneEink ? "" : itemKey,
      "zotero-library": isStandaloneEink ? "" : scope.apiPath,
      "zotero-uri": isStandaloneEink ? "" : core.buildZoteroUri("select", scope, itemKey),
      itemType: String(d.itemType || "journalArticle"),
      year: core.extractYear(d.date) || "",
      authors: core.formatCreatorsList(d.creators),
      publication: String(d.publicationTitle || d.bookTitle || d.proceedingsTitle || d.websiteTitle || ""),
      doi: core.extractDoi(d) || "",
      url: String(d.url || ""),
      collections: Array.isArray(c.collectionNames) ? c.collectionNames : [],
      tags: cleanTags,
      tzs_synced_at: c.syncedAtIso || new Date().toISOString(),
      tzs_version: core.PLUGIN_VERSION || "1.18.3",
    };

    const result = {};
    const selected = tpl.frontmatter && Array.isArray(tpl.frontmatter.fields) ? tpl.frontmatter.fields : DEFAULT_FRONTMATTER_FIELDS;
    for (let i = 0; i < selected.length; i++) {
      const field = selected[i];
      if (!Object.prototype.hasOwnProperty.call(available, field)) continue;
      if (isStandaloneEink && (field === "zotero-key" || field === "zotero-library" || field === "zotero-uri")) continue;
      result[field] = available[field];
    }
    if (!isStandaloneEink) {
      const g = typeof globalThis !== "undefined" ? globalThis : null;
      const customZotKey =
        (g && g.AporiaPipelineGuideCore && g.AporiaPipelineGuideCore.resolveFrontmatterKey && g.AporiaPipelineGuideCore.resolveFrontmatterKey("zoteroKey")) ||
        (g && g.__aporiaFrontmatterPropertyMap && g.__aporiaFrontmatterPropertyMap.keys && g.__aporiaFrontmatterPropertyMap.keys.zoteroKey) ||
        "zotero-key";
      if (customZotKey && customZotKey !== "zotero-key") {
        delete result["zotero-key"];
        result[customZotKey] = itemKey;
      } else if (!Object.prototype.hasOwnProperty.call(result, "zotero-key")) {
        result["zotero-key"] = itemKey;
      }
      if (scope.type === "group") result["zotero-group-id"] = scope.id;
    } else {
      result["eink_source_pdf"] = String(c.vaultPdfPath || "");
      result["eink_device"] = String(c.device || "auto");
    }
    const customFields = tpl.frontmatter && Array.isArray(tpl.frontmatter.customFields) ? tpl.frontmatter.customFields : [];
    for (let i = 0; i < customFields.length; i++) {
      const cf = customFields[i];
      if (cf && cf.key) {
        result[cf.key] = cf.value;
      }
    }
    return result;
  }

  function renderHeaderSection(item, block, ctx) {
    const d = (item && item.data) || item || {};
    const c = ctx && typeof ctx === "object" ? ctx : {};
    const scope = core.getLibraryScope(c.library || "users/0");
    const citekey = core.resolveCitationKey(d);
    const itemKey = String(d.key || "").toUpperCase();
    const authorYear = core.formatAuthorYear(d);
    const cleanTitle = core.cleanAnnotationText(d.title || "Untitled Source") || "Untitled Source";
    const citation = formatCitation(d, block.citationStyle || "apa7");
    const links = [];
    if (!c.isStandaloneEink && itemKey) {
      links.push("[Open in Zotero](" + core.buildZoteroUri("select", scope, itemKey) + ")");
    }
    if (c.attachmentKey) {
      links.push("[Open PDF](" + core.buildZoteroUri("open-pdf", scope, c.attachmentKey, { page: 1 }) + ")");
    } else if (c.vaultPdfPath) {
      links.push("[[" + c.vaultPdfPath + "|Open PDF]]");
    }
    const tags = Array.isArray(d.tags)
      ? d.tags.map((t) => core.sanitizeObsidianTag(typeof t === "string" ? t : (t && t.tag) || "")).filter(Boolean)
      : [];

    if (block.style === "minimal") {
      const parts = ["# " + cleanTitle, citation];
      if (block.showLinks && links.length) parts.push(links.join(" · "));
      if (block.showTags && tags.length) parts.push(tags.map((t) => "#" + t).join(" "));
      return parts.join("\n\n");
    }
    if (block.style === "heading") {
      const lines = ["# " + authorYear + " — " + cleanTitle, "", citation];
      if (block.showLinks && links.length) lines.push("", "**Links:** " + links.join(" · "));
      if (block.showTags && tags.length) lines.push("**Tags:** " + tags.map((t) => "#" + t).join(" "));
      return lines.join("\n");
    }
    // Default: callout (compatible with TNT_META)
    const authors = core.formatCreatorsList(d.creators).join("; ") || "Unknown";
    const doi = core.extractDoi(d);
    const pub = core.cleanAnnotationText(d.publicationTitle || d.bookTitle || d.proceedingsTitle || "");
    const lines = [
      "> [!info] " + authorYear + " — " + cleanTitle,
      "> - **Citekey:** `" + citekey + "` · **Library:** `" + scope.name + "` (`" + scope.apiPath + "`)",
      "> - **Authors:** " + authors,
      "> - **Citation:** " + citation,
    ];
    if (pub && block.citationStyle === "compact") lines.push("> - **Publication:** " + pub);
    if (doi && block.citationStyle === "compact") lines.push("> - **DOI:** `" + doi + "`");
    if (block.showLinks && links.length) lines.push("> - **Links:** " + links.join(" · "));
    if (block.showTags && tags.length) lines.push("> - **Tags:** " + tags.map((t) => "#" + t).join(" "));
    return lines.join("\n");
  }

  function renderAbstractSection(item, block) {
    const d = (item && item.data) || item || {};
    const abs = core.cleanAnnotationText(d.abstractNote || "");
    if (!abs) return "";
    if (block.style === "plain") {
      return "## Abstract\n\n" + abs;
    }
    if (block.style === "open") {
      return "> [!abstract] Abstract\n> " + abs.replace(/\n+/g, "\n> ");
    }
    return "> [!abstract]- Abstract\n> " + abs.replace(/\n+/g, "\n> ");
  }

  function formatSingleAnnotationEntry(d, ctx, slots, blockMap, opts) {
    const scope = core.getLibraryScope((ctx && ctx.library) || "users/0");
    const annKey = String(d.key || d.annotationKey || "ANN").toUpperCase();
    const attKey = String(d.parentItem || (ctx && ctx.attachmentKey) || "").toUpperCase();
    const pageLabel = String(d.annotationPageLabel || d.pageLabel || "").trim();
    const rawColor = d.annotationColor || d.color || "#FFD400";
    const snap = core.snapColorToSlot(rawColor, slots);
    const annType = String(d.annotationType || d.type || "highlight").toLowerCase();
    const bodyText = core.cleanAnnotationText(d.annotationText || d.text || "").replace(/\r?\n+/g, " ").trim();
    const comment = core.cleanAnnotationText(d.annotationComment || d.comment || "").replace(/\r?\n+/g, " ").trim();
    const blockId = opts.preserveBlockIds
      ? (blockMap.get(annKey) || ("ann-" + annKey.toLowerCase().replace(/[^a-z0-9]/g, "")))
      : "";
    const blockSuffix = blockId ? (" ^" + blockId) : "";
    const linkUri = attKey ? core.buildZoteroUri("open-pdf", scope, attKey, { page: pageLabel || "1", annotation: annKey }) : "";
    const pageAnchor = linkUri
      ? "[p. " + (pageLabel || "?") + "](" + linkUri + ")"
      : (ctx && ctx.vaultPdfPath
        ? "[[" + ctx.vaultPdfPath + "#page=" + (pageLabel || "1") + "|p. " + (pageLabel || "1") + "]]"
        : ("p. " + (pageLabel || "?")));

    const mode = opts.highlightMode || "notetaker";
    const useColorDot = opts.showHighlightColor && mode !== "markdown";
    const dot = useColorDot ? (core.formatSlotDotHtml(snap.hex) + " ") : "";
    const slotTag = opts.showSemanticLabels ? ("**" + snap.slot.name + "** ") : "";

    const styleQuote = (txt) => {
      if (!txt) return "";
      const q = "“" + txt + "”";
      if (!opts.showHighlightColor) return q;
      if (mode === "notetaker") return '<mark class="' + snap.slot.mark + '">' + q + "</mark>";
      if (mode === "zotero-html") return '<span style="background-color: ' + snap.hex.toLowerCase() + '80">' + q + "</span>";
      return "==" + q + "==";
    };

    const fmt = opts.format || "bullet";
    if (fmt === "table") {
      const catCell = ((opts.showHighlightColor && mode !== "markdown" ? core.formatSlotDotHtml(snap.hex) + " " : "") + (opts.showSemanticLabels ? snap.slot.name : "")).trim() || "Note";
      const excerpt = annType === "note"
        ? (comment || bodyText || "[Sticky Note]")
        : (annType === "image" || annType === "ink" ? (comment || "[Area Crop]") : styleQuote(bodyText || "[Highlight]"));
      const noteCol = annType === "note" ? "" : comment;
      const escCell = (v) => String(v || "").replace(/\|/g, "\\|").replace(/\n+/g, " ");
      return "| " + escCell(pageAnchor) + " | " + escCell(catCell) + " | " + escCell(excerpt) + " | " + escCell(noteCol) + " |";
    }
    if (fmt === "callout") {
      const header = "> [!quote] " + (useColorDot ? core.formatSlotDotHtml(snap.hex) + " " : "") + (opts.showSemanticLabels ? snap.slot.name + " · " : "") + pageAnchor + blockSuffix;
      const quoteLine = annType === "note"
        ? ("> 📝 " + (comment || bodyText || "[Sticky Note]"))
        : (annType === "image" || annType === "ink"
          ? ("> " + (d.resolvedImagePath ? "![[" + d.resolvedImagePath + "]] " : "") + (comment || "[Area Crop]"))
          : ("> " + styleQuote(bodyText || "[Highlight]")));
      const lines = [header, quoteLine];
      if (comment && annType !== "note" && annType !== "image" && annType !== "ink") {
        lines.push("> *Note:* " + comment);
      }
      return lines.join("\n");
    }
    if (fmt === "blockquote") {
      const coreText = annType === "note"
        ? ("📝 " + (comment || bodyText || "[Sticky Note]"))
        : (annType === "image" || annType === "ink"
          ? ((d.resolvedImagePath ? "![[" + d.resolvedImagePath + "]] " : "") + (comment || "[Area Crop]"))
          : styleQuote(bodyText || "[Highlight]"));
      const tail = (comment && annType !== "note" && annType !== "image" && annType !== "ink") ? ("\n> *" + comment + "*") : "";
      return "> " + dot + slotTag + coreText + " (" + pageAnchor + ")" + tail + blockSuffix;
    }
    // Default bullet
    if (annType === "image" || annType === "ink") {
      const imgPath = d.resolvedImagePath || "";
      const desc = imgPath ? "![[" + imgPath + "]] " : "";
      const cap = comment ? comment : (annType === "ink" ? "[Ink Annotation]" : "[Area Crop]");
      return "- " + dot + slotTag + desc + cap + " — " + pageAnchor + blockSuffix;
    }
    if (annType === "note") {
      return "- " + dot + slotTag + "📝 " + (comment || bodyText || "[Sticky Note]") + " — " + pageAnchor + blockSuffix;
    }
    const tail = comment ? (" — *" + comment + "*") : "";
    return "- " + dot + slotTag + styleQuote(bodyText || "[Highlight]") + " (" + pageAnchor + ")" + tail + blockSuffix;
  }

  function renderAnnotationsSection(annotations, ctx, slots, existingBlockIds, block, highlightMode) {
    const list = Array.isArray(annotations) ? annotations : [];
    if (!list.length) return "*(No Zotero annotations synced yet.)*";
    const blockMap = existingBlockIds && typeof existingBlockIds.get === "function" ? existingBlockIds : new Map();
    const palette = core.normalizePaletteSlots(slots);
    const groupBy = block.groupBy || "none";
    const fmt = block.format || "bullet";
    const entryOpts = {
      format: fmt,
      highlightMode: highlightMode || "notetaker",
      showSemanticLabels: block.showSemanticLabels !== false,
      showHighlightColor: block.showHighlightColor !== false,
      preserveBlockIds: block.preserveBlockIds !== false,
    };

    const renderGroupLines = (items) => {
      const rendered = items.map((ann) => {
        const d = (ann && ann.data) || ann || {};
        return formatSingleAnnotationEntry(d, ctx, palette, blockMap, entryOpts);
      });
      if (fmt === "table") {
        return ["| Page | Category | Excerpt | Note |", "| --- | --- | --- | --- |", ...rendered].join("\n");
      }
      if (fmt === "callout" || fmt === "blockquote") {
        return rendered.join("\n\n");
      }
      return rendered.join("\n");
    };

    if (groupBy === "none") {
      return renderGroupLines(list);
    }

    const groups = new Map();
    for (let i = 0; i < list.length; i++) {
      const d = (list[i] && list[i].data) || list[i] || {};
      let gKey = "General";
      if (groupBy === "page") {
        gKey = "Page " + (String(d.annotationPageLabel || d.pageLabel || "?").trim() || "?");
      } else if (groupBy === "slot") {
        const snap = core.snapColorToSlot(d.annotationColor || d.color || "#FFD400", palette);
        gKey = (entryOpts.highlightMode !== "markdown" ? core.formatSlotDotHtml(snap.hex) + " " : "") + snap.slot.name + (snap.slot.label ? (" — " + snap.slot.label.split(",")[0]) : "");
      } else if (groupBy === "tag") {
        const tags = Array.isArray(d.tags) ? d.tags : [];
        const firstTag = tags.length ? (typeof tags[0] === "string" ? tags[0] : (tags[0] && tags[0].tag) || "") : "";
        gKey = firstTag ? ("#" + core.sanitizeObsidianTag(firstTag)) : "Untagged";
      } else if (groupBy === "pdf") {
        gKey = String(d.attachmentTitle || d.parentItem || (ctx && ctx.attachmentTitle) || "Primary PDF");
      }
      if (!groups.has(gKey)) groups.set(gKey, []);
      groups.get(gKey).push(list[i]);
    }

    const out = [];
    groups.forEach((items, title) => {
      out.push("### " + title + "\n\n" + renderGroupLines(items));
    });
    return out.join("\n\n");
  }

  function renderChildNotesSection(childNotes, block, ctx, slots, highlightMode) {
    const mode = block.mode || "inline";
    if (mode === "excluded") return "";
    const list = Array.isArray(childNotes) ? childNotes : [];
    if (!list.length) return "*(No Zotero child notes synced yet.)*";
    const scope = core.getLibraryScope((ctx && ctx.library) || "users/0");

    if (mode === "linked") {
      return list.map((n, idx) => {
        const d = (n && n.data) || n || {};
        const key = String(d.key || n.key || ("NOTE" + idx)).toUpperCase();
        const title = core.extractNoteTitleSnippet(d.note || n.rawHtml || n.fullText || "", 80) || ("Zotero Note " + key);
        const uri = n.selectUri || core.buildZoteroUri("select", scope, key);
        return "- 📝 [" + title + "](" + uri + ")";
      }).join("\n");
    }

    const rendered = [];
    for (let i = 0; i < list.length; i++) {
      const n = list[i];
      const d = (n && n.data) || n || {};
      const key = String(d.key || n.key || "").toUpperCase();
      const rawHtml = d.note || n.rawHtml || n.fullText || "";
      const md = core.convertNoteHtmlToMarkdown(rawHtml, {
        highlightMode: highlightMode || "notetaker",
        paletteSlots: slots,
        preserveAnnotationLinks: true,
      });
      if (!md) continue;
      if (list.length > 1) {
        const head = core.extractNoteTitleSnippet(rawHtml, 64) || ("Note " + (key || (i + 1)));
        rendered.push("### " + head + "\n\n" + md);
      } else {
        rendered.push(md);
      }
    }
    return rendered.length ? rendered.join("\n\n---\n\n") : "*(Empty Zotero child note.)*";
  }

  function replaceSection(body, startMarker, endMarker, innerContent, insertAt) {
    const text = String(body || "");
    const startIdx = text.indexOf(startMarker);
    const endIdx = text.indexOf(endMarker);
    const block = startMarker + "\n" + innerContent + "\n" + endMarker;
    if (startIdx !== -1 && endIdx !== -1 && endIdx > startIdx) {
      return text.slice(0, startIdx) + block + text.slice(endIdx + endMarker.length);
    }
    if (insertAt === "top") {
      return block + (text.trim() ? "\n\n" + text.replace(/^\r?\n+/, "") : "\n");
    }
    return (text.trim() ? text.replace(/\s+$/, "") + "\n\n" : "") + block + "\n";
  }

  function renderLiteratureNoteWithTemplate(existingContent, item, annotations, childNotes, ctx, slots, opts) {
    const o = opts && typeof opts === "object" ? opts : {};
    const tpl = normalizeImportTemplate(o.template, BUILTIN_IMPORT_PRESETS[0]);
    const highlightMode = normalizeHighlightMode(o.highlightMode || tpl.highlightMode || "notetaker");
    const d = (item && item.data) || item || {};
    const palette = core.normalizePaletteSlots(slots);
    const mergedCtx = Object.assign({}, ctx || {}, {
      collectionNames: o.collectionNames || (ctx && ctx.collectionNames) || [],
      syncedAtIso: o.syncedAtIso,
      isStandaloneEink: Boolean(o.isStandaloneEink),
      vaultPdfPath: o.vaultPdfPath || (ctx && ctx.vaultPdfPath) || "",
      device: o.device || "auto",
    });

    const managedFm = buildTemplateFrontmatter(d, tpl, mergedCtx);
    const headerBlock = tpl.blocks.find((b) => b.type === "header") || makeDefaultBlocks()[0];
    const annBlock = tpl.blocks.find((b) => b.type === "annotations") || makeDefaultBlocks()[4];
    const noteBlock = tpl.blocks.find((b) => b.type === "zotero_notes") || makeDefaultBlocks()[5];
    const metaContent = headerBlock.enabled ? renderHeaderSection(d, headerBlock, mergedCtx) : "";

    if (!existingContent || !String(existingContent).trim()) {
      const fm = core.mergeFrontmatterNonDestructive("", managedFm);
      const parts = [fm];
      for (let i = 0; i < tpl.blocks.length; i++) {
        const b = tpl.blocks[i];
        if (!b.enabled) continue;
        if (b.type === "header") {
          parts.push([core.META_START, metaContent, core.META_END].join("\n"));
        } else if (b.type === "abstract") {
          const abs = renderAbstractSection(d, b);
          if (abs) parts.push(abs);
        } else if (b.type === "freeform") {
          parts.push("## " + (b.heading || "Synthesis & Notes") + "\n");
        } else if (b.type === "ai_summary") {
          parts.push("## " + (b.heading || "AI Triage Summary") + "\n\n" + core.AI_SUMMARY_START + "\n*(Optional AI summary slot — protected across re-syncs.)*\n" + core.AI_SUMMARY_END);
        } else if (b.type === "annotations") {
          const syncInner = renderAnnotationsSection(annotations, mergedCtx, palette, new Map(), b, highlightMode);
          parts.push("## " + (b.heading || "Zotero Annotations") + "\n\n" + core.SYNC_START + "\n" + syncInner + "\n" + core.SYNC_END);
        } else if (b.type === "zotero_notes" && b.mode !== "excluded") {
          const notesInner = renderChildNotesSection(childNotes, b, mergedCtx, palette, highlightMode);
          parts.push("## " + (b.heading || "Zotero Notes") + "\n\n" + core.NOTES_START + "\n" + notesInner + "\n" + core.NOTES_END);
        }
      }
      return parts.join("\n\n") + "\n";
    }

    // Surgical anti-overwrite re-sync for existing note
    const split = core.parseFrontmatterSplit(existingContent);
    const mergedFm = core.mergeFrontmatterNonDestructive(split.fmText, managedFm);
    const existingBlockIds = core.extractExistingBlockIds(split.body);
    let nextBody = split.body;
    if (headerBlock.enabled) {
      nextBody = replaceSection(nextBody, core.META_START, core.META_END, metaContent, "top");
    }
    if (annBlock.enabled) {
      const syncInner = renderAnnotationsSection(annotations, mergedCtx, palette, existingBlockIds, annBlock, highlightMode);
      nextBody = replaceSection(nextBody, core.SYNC_START, core.SYNC_END, syncInner, "bottom");
    }
    const hasNotesFences = nextBody.indexOf(core.NOTES_START) !== -1 && nextBody.indexOf(core.NOTES_END) !== -1;
    if (hasNotesFences || (noteBlock.enabled && noteBlock.mode !== "excluded" && Array.isArray(childNotes) && childNotes.length > 0)) {
      const notesInner = renderChildNotesSection(childNotes, noteBlock, mergedCtx, palette, highlightMode);
      nextBody = replaceSection(nextBody, core.NOTES_START, core.NOTES_END, notesInner, "bottom");
    }
    return mergedFm + "\n" + nextBody.replace(/^\r?\n/, "");
  }

  function renderCustomMarkdownTemplate(existingContent, templateText, item, annotations, childNotes, ctx, slots, opts) {
    const o = opts && typeof opts === "object" ? opts : {};
    const tpl = normalizeImportTemplate(o.template, BUILTIN_IMPORT_PRESETS[0]);
    const highlightMode = normalizeHighlightMode(o.highlightMode || tpl.highlightMode || "notetaker");
    const d = (item && item.data) || item || {};
    const palette = core.normalizePaletteSlots(slots);
    const mergedCtx = Object.assign({}, ctx || {}, {
      collectionNames: o.collectionNames || (ctx && ctx.collectionNames) || [],
      syncedAtIso: o.syncedAtIso,
    });
    const scope = core.getLibraryScope(mergedCtx.library || "users/0");
    const itemKey = String(d.key || "").toUpperCase();
    const annBlock = tpl.blocks.find((b) => b.type === "annotations") || makeDefaultBlocks()[4];
    const noteBlock = tpl.blocks.find((b) => b.type === "zotero_notes") || makeDefaultBlocks()[5];
    const headerBlock = tpl.blocks.find((b) => b.type === "header") || makeDefaultBlocks()[0];
    const existingBlockIds = existingContent ? core.extractExistingBlockIds(existingContent) : new Map();

    const metaBlock = renderHeaderSection(d, headerBlock, mergedCtx);
    const annInner = renderAnnotationsSection(annotations, mergedCtx, palette, existingBlockIds, annBlock, highlightMode);
    const notesInner = renderChildNotesSection(childNotes, noteBlock, mergedCtx, palette, highlightMode);

    if (existingContent && String(existingContent).trim()) {
      // On re-sync, surgically preserve user prose outside fenced blocks
      const split = core.parseFrontmatterSplit(existingContent);
      const managedFm = buildTemplateFrontmatter(d, tpl, mergedCtx);
      const mergedFm = core.mergeFrontmatterNonDestructive(split.fmText, managedFm);
      let nextBody = split.body;
      if (nextBody.indexOf(core.META_START) !== -1 && nextBody.indexOf(core.META_END) !== -1) {
        nextBody = replaceSection(nextBody, core.META_START, core.META_END, metaBlock, "top");
      }
      nextBody = replaceSection(nextBody, core.SYNC_START, core.SYNC_END, annInner, "bottom");
      if (nextBody.indexOf(core.NOTES_START) !== -1 && nextBody.indexOf(core.NOTES_END) !== -1) {
        nextBody = replaceSection(nextBody, core.NOTES_START, core.NOTES_END, notesInner, "bottom");
      }
      return mergedFm + "\n" + nextBody.replace(/^\r?\n/, "");
    }

    const tags = Array.isArray(d.tags)
      ? d.tags.map((t) => core.sanitizeObsidianTag(typeof t === "string" ? t : (t && t.tag) || "")).filter(Boolean)
      : [];
    const pdfLink = mergedCtx.attachmentKey
      ? ("[Open PDF](" + core.buildZoteroUri("open-pdf", scope, mergedCtx.attachmentKey, { page: 1 }) + ")")
      : (mergedCtx.vaultPdfPath ? ("[[" + mergedCtx.vaultPdfPath + "|Open PDF]]") : "");
    const rawTpl = String(templateText || "");
    const hasSyncFences = rawTpl.indexOf(core.SYNC_START) !== -1 && rawTpl.indexOf(core.SYNC_END) !== -1;

    const tokenMap = {
      title: String(d.title || "Untitled Source"),
      citekey: core.resolveCitationKey(d),
      authorYear: core.formatAuthorYear(d),
      authors: core.formatCreatorsList(d.creators).join("; ") || "Unknown",
      year: core.extractYear(d.date) || "n.d.",
      publication: String(d.publicationTitle || d.bookTitle || d.proceedingsTitle || d.websiteTitle || ""),
      doi: core.extractDoi(d) || "",
      url: String(d.url || ""),
      abstract: core.cleanAnnotationText(d.abstractNote || ""),
      apaCitation: formatCitation(d, "apa7"),
      chicagoCitation: formatCitation(d, "chicago"),
      mlaCitation: formatCitation(d, "mla9"),
      ieeeCitation: formatCitation(d, "ieee"),
      zoteroUri: itemKey ? core.buildZoteroUri("select", scope, itemKey) : "",
      pdfLink,
      collections: (mergedCtx.collectionNames || []).join(", "),
      tags: tags.map((t) => "#" + t).join(" "),
      metaBlock,
      annotations: hasSyncFences ? annInner : (core.SYNC_START + "\n" + annInner + "\n" + core.SYNC_END),
      zoteroNotes: (rawTpl.indexOf(core.NOTES_START) !== -1 && rawTpl.indexOf(core.NOTES_END) !== -1)
        ? notesInner
        : (core.NOTES_START + "\n" + notesInner + "\n" + core.NOTES_END),
    };

    const rendered = rawTpl.replace(/\{\{\s*([A-Za-z0-9_]+)\s*\}\}/g, (full, k) =>
      Object.prototype.hasOwnProperty.call(tokenMap, k) ? tokenMap[k] : full
    );
    const split = core.parseFrontmatterSplit(rendered);
    const managedFm = buildTemplateFrontmatter(d, tpl, mergedCtx);
    const mergedFm = core.mergeFrontmatterNonDestructive(split.fmText, managedFm);
    return mergedFm + "\n" + split.body.replace(/^\r?\n/, "");
  }

  const CHILD_NOTE_PRESETS = [
    {
      id: "blank",
      name: "Blank Item Note",
      description: "Clean empty subordinate Zotero child note.",
    },
    {
      id: "reading_memo",
      name: "Reading & Synthesis Memo",
      description: "Structured memo headings (Core Claim, Methodology & Evidence, Critique & Relevance) with formatted citation.",
    },
    {
      id: "critique_matrix",
      name: "Methodological & Theoretical Critique",
      description: "Structured critique headings (Theoretical Framing, Design & Sample, Strengths & Limitations, Open Questions).",
    },
    {
      id: "annotations_digest",
      name: "Highlighted Annotations Digest",
      description: "Embeds the paper's Zotero PDF highlights with 9-slot color coding and clickable zotero://open-pdf page links.",
    },
    {
      id: "active_studio_template",
      name: "Active Template Studio Layout",
      description: "Renders your active Visual Import Template Studio layout (citation, abstract, sections, and colored highlights) as a subordinate Zotero child note.",
    },
  ];

  function escapeChildNoteHtml(str) {
    return String(str == null ? "" : str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function renderChildNoteAnnotationsHtml(annotations, ctx, slots, opts) {
    const list = Array.isArray(annotations) ? annotations : [];
    if (!list.length) {
      return "<p><em>No PDF annotations indexed on this item yet.</em></p>";
    }
    const o = opts && typeof opts === "object" ? opts : {};
    const palette = core.normalizePaletteSlots(slots);
    const scope = core.getLibraryScope((ctx && ctx.library) || "users/0");
    const showLabels = o.showSemanticLabels !== false;
    const showColors = o.showHighlightColor !== false;
    const items = [];
    for (let i = 0; i < list.length; i++) {
      const d = (list[i] && list[i].data) || list[i] || {};
      const annKey = String(d.key || d.annotationKey || "ANN").toUpperCase();
      const attKey = String(d.parentItem || (ctx && ctx.attachmentKey) || "").toUpperCase();
      const pageLabel = String(d.annotationPageLabel || d.pageLabel || "").trim() || "1";
      const snap = core.snapColorToSlot(d.annotationColor || d.color || "#FFD400", palette);
      const annType = String(d.annotationType || d.type || "highlight").toLowerCase();
      const bodyText = core.cleanAnnotationText(d.annotationText || d.text || "").replace(/\r?\n+/g, " ").trim();
      const comment = core.cleanAnnotationText(d.annotationComment || d.comment || "").replace(/\r?\n+/g, " ").trim();
      const pdfUri = attKey ? core.buildZoteroUri("open-pdf", scope, attKey, { page: pageLabel, annotation: annKey }) : "";
      const pgHtml = pdfUri
        ? ('<a href="' + escapeChildNoteHtml(pdfUri) + '">p. ' + escapeChildNoteHtml(pageLabel) + "</a>")
        : ("p. " + escapeChildNoteHtml(pageLabel));
      const catHtml = showLabels ? ("<strong>" + escapeChildNoteHtml(snap.slot.name) + ":</strong> ") : "";
      let mainHtml = "";
      if (annType === "note") {
        mainHtml = escapeChildNoteHtml(comment || bodyText || "[Sticky Note]");
      } else if (annType === "image" || annType === "ink") {
        mainHtml = escapeChildNoteHtml(comment || "[Area Crop]");
      } else {
        const quoted = "“" + escapeChildNoteHtml(bodyText || "[Highlight]") + "”";
        mainHtml = showColors
          ? ('<span style="background-color: ' + snap.hex.toLowerCase() + '80">' + quoted + "</span>")
          : quoted;
      }
      const cmtTail = (comment && annType !== "note" && annType !== "image" && annType !== "ink")
        ? (" — <em>" + escapeChildNoteHtml(comment) + "</em>")
        : "";
      items.push("<li>" + catHtml + mainHtml + " (" + pgHtml + ")" + cmtTail + "</li>");
    }
    return "<ul>" + items.join("") + "</ul>";
  }

  function renderChildNoteHtmlFromTemplate(presetOrTemplate, item, annotations, ctx, slots, opts) {
    const o = opts && typeof opts === "object" ? opts : {};
    const d = (item && item.data) || item || {};
    const authorYear = core.formatAuthorYear(d);
    const cleanTitle = core.cleanAnnotationText(d.title || d.shortTitle || "Untitled Source") || "Untitled Source";
    const activeTpl = o.activeTemplate
      ? normalizeImportTemplate(o.activeTemplate, BUILTIN_IMPORT_PRESETS[0])
      : BUILTIN_IMPORT_PRESETS[0];
    const citeBlock = activeTpl.blocks.find((b) => b.type === "header") || makeDefaultBlocks()[0];
    const citationStr = formatCitation(d, citeBlock.citationStyle || "apa7");

    let presetId = "blank";
    let studioTpl = null;
    if (presetOrTemplate && typeof presetOrTemplate === "object") {
      studioTpl = normalizeImportTemplate(presetOrTemplate, activeTpl);
      presetId = "studio_object";
    } else if (typeof presetOrTemplate === "string" && presetOrTemplate.trim()) {
      presetId = presetOrTemplate.trim();
      if (presetId === "active_studio_template") {
        studioTpl = activeTpl;
      }
    }

    if (presetId === "blank") {
      return "<p></p>";
    }
    if (presetId === "reading_memo") {
      const escapedMemoCite = escapeChildNoteHtml(citationStr).replace(/\*([^*<\r\n]+)\*/g, "<em>$1</em>");
      return [
        "<h1>Reading Memo — " + escapeChildNoteHtml(authorYear) + "</h1>",
        "<blockquote><p>" + escapedMemoCite + "</p></blockquote>",
        "<h2>Core Argument &amp; Claim</h2>",
        "<p></p>",
        "<h2>Methodology &amp; Evidence</h2>",
        "<p></p>",
        "<h2>Critique &amp; Synthesis</h2>",
        "<p></p>",
      ].join("");
    }
    if (presetId === "critique_matrix") {
      return [
        "<h1>Critique — " + escapeChildNoteHtml(authorYear) + "</h1>",
        "<p><strong>Source:</strong> " + escapeChildNoteHtml(cleanTitle) + "</p>",
        "<h2>Theoretical Framing</h2>",
        "<p></p>",
        "<h2>Design &amp; Sample</h2>",
        "<p></p>",
        "<h2>Strengths &amp; Limitations</h2>",
        "<p></p>",
        "<h2>Open Questions &amp; Next Steps</h2>",
        "<p></p>",
      ].join("");
    }
    if (presetId === "annotations_digest") {
      const annBlock = activeTpl.blocks.find((b) => b.type === "annotations") || makeDefaultBlocks()[4];
      return [
        "<h1>Annotations Digest — " + escapeChildNoteHtml(authorYear) + "</h1>",
        "<p><em>" + escapeChildNoteHtml(cleanTitle) + "</em></p>",
        renderChildNoteAnnotationsHtml(annotations, ctx, slots, {
          showSemanticLabels: annBlock.showSemanticLabels !== false,
          showHighlightColor: annBlock.showHighlightColor !== false,
        }),
        "<h2>Synthesis Notes</h2>",
        "<p></p>",
      ].join("");
    }
    if (studioTpl) {
      const htmlParts = [];
      for (let i = 0; i < studioTpl.blocks.length; i++) {
        const b = studioTpl.blocks[i];
        if (!b.enabled) continue;
        if (b.type === "header") {
          htmlParts.push("<h1>" + escapeChildNoteHtml(authorYear + " — " + cleanTitle) + "</h1>");
          const escapedCite = escapeChildNoteHtml(formatCitation(d, b.citationStyle || "apa7")).replace(
            /\*([^*<\r\n]+)\*/g,
            "<em>$1</em>"
          );
          htmlParts.push("<blockquote><p>" + escapedCite + "</p></blockquote>");
        } else if (b.type === "abstract") {
          const abs = core.cleanAnnotationText(d.abstractNote || "");
          if (abs) {
            htmlParts.push("<h2>Abstract</h2><p>" + escapeChildNoteHtml(abs) + "</p>");
          }
        } else if (b.type === "freeform") {
          htmlParts.push("<h2>" + escapeChildNoteHtml(b.heading || "Synthesis & Notes") + "</h2><p></p>");
        } else if (b.type === "annotations") {
          htmlParts.push("<h2>" + escapeChildNoteHtml(b.heading || "Zotero Annotations") + "</h2>");
          htmlParts.push(
            renderChildNoteAnnotationsHtml(annotations, ctx, slots, {
              showSemanticLabels: b.showSemanticLabels !== false,
              showHighlightColor: b.showHighlightColor !== false,
            })
          );
        }
      }
      return htmlParts.length ? htmlParts.join("") : ("<h1>" + escapeChildNoteHtml(authorYear) + "</h1><p></p>");
    }
    return "<p></p>";
  }

  function exportTemplatesBundle(config) {
    const cfg = normalizeImportTemplatesConfig(config);
    return JSON.stringify(
      {
        format: BUNDLE_FORMAT,
        exportedAt: new Date().toISOString(),
        config: cfg,
      },
      null,
      2
    );
  }

  function importTemplatesBundle(jsonStr) {
    let parsed = null;
    try {
      parsed = JSON.parse(String(jsonStr || ""));
    } catch (err) {
      throw new Error("Invalid JSON in template bundle: " + err.message);
    }
    if (!parsed || typeof parsed !== "object") {
      throw new Error("Template bundle must be a JSON object.");
    }
    const rawCfg = parsed.config && typeof parsed.config === "object" ? parsed.config : parsed;
    return normalizeImportTemplatesConfig(rawCfg);
  }

  function createSyntheticPreviewSample() {
    const item = {
      key: "SYNTH001",
      itemType: "journalArticle",
      title: "Verisimilitude and Provenance in Digital Art Authentication",
      creators: [
        { firstName: "Kenji", lastName: "Sato" },
        { firstName: "David", lastName: "Okonkwo" },
      ],
      date: "2024",
      publicationTitle: "Journal of Aesthetic Psychology",
      volume: "18",
      issue: "3",
      pages: "112-134",
      doi: "10.1000/jap.2024.0183",
      url: "https://example.org/verisimilitude-provenance",
      citationKey: "satoVerisimilitudeProvenance2024",
      abstractNote: "This qualitative inquiry examines how collectors construct authenticity judgments when verifiable archival provenance competes with perceptual verisimilitude.",
      tags: [{ tag: "Authenticity" }, { tag: "Provenance" }],
    };
    const annotations = [
      {
        key: "ANN1001",
        parentItem: "ATT9001",
        annotationType: "highlight",
        annotationColor: "#2EA8E5",
        annotationPageLabel: "115",
        annotationText: "Participants treated provenance records as an authenticating adjuvant rather than standalone proof of artistic merit.",
        annotationComment: "Strong conceptual framing link for Chapter 2.",
      },
      {
        key: "ANN1002",
        parentItem: "ATT9001",
        annotationType: "highlight",
        annotationColor: "#5FB236",
        annotationPageLabel: "124",
        annotationText: "Collectors shifted quickly from perceptual inspection to narrative trust once studio records were confirmed.",
        annotationComment: "",
      },
    ];
    const encodedAnn = encodeURIComponent(
      JSON.stringify({
        attachmentURI: "http://zotero.org/users/0/items/ATT9001",
        annotationKey: "ANN1001",
        color: "#FFD400",
        pageLabel: "115",
      })
    );
    const childNotes = [
      {
        key: "NOTE1001",
        title: "Reading Synthesis",
        rawHtml:
          '<h2>Key Passages</h2>' +
          '<p><span class="highlight" data-annotation="' + encodedAnn + '">Verifiable provenance anchors interpretive trust across digital editions</span>.</p>' +
          '<p><span style="background-color: rgba(46, 168, 229, 0.5);">Authenticity depends on </span><strong><span style="background-color: rgba(46, 168, 229, 0.5);">community witness</span></strong><span style="background-color: rgba(46, 168, 229, 0.5);"> as much as cryptography.</span></p>' +
          '<p>Follow up on <u data-tzs-ul-color="#E56EEE" style="border-bottom: 2px solid #E56EEE">longitudinal collector trust</u> in secondary markets.</p>',
      },
    ];
    return {
      item,
      annotations,
      childNotes,
      collectionNames: ["_01_Dissertation/Authenticity"],
      library: "users/0",
      attachmentKey: "ATT9001",
    };
  }

  return {
    BUNDLE_FORMAT,
    BUILTIN_IMPORT_PRESETS,
    CHILD_NOTE_PRESETS,
    ALL_FRONTMATTER_FIELDS,
    ITEM_TYPE_CHIPS,
    FILENAME_TOKENS,
    CUSTOM_TEMPLATE_TOKENS,
    normalizeHighlightMode,
    normalizeImportTemplate,
    normalizeImportTemplatesConfig,
    getAllTemplates,
    getTemplateById,
    resolveTemplateForItem,
    formatCitation,
    resolveImportTargetPath,
    validateCustomTemplateText,
    buildTemplateFrontmatter,
    renderLiteratureNoteWithTemplate,
    renderCustomMarkdownTemplate,
    renderChildNoteHtmlFromTemplate,
    exportTemplatesBundle,
    importTemplatesBundle,
    createSyntheticPreviewSample,
  };
});
