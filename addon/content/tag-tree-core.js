/* Taxonomy Tag Tree, Annotation-to-Annotation Linking & Pinned Diagram Core (Pure JS, MIT)
 * Zero DOM, zero Node built-ins, zero network globals, zero regex lookbehinds (iOS Safari < 16.4 safe).
 * Exports module.exports (Node tests) and globalThis.TagTreeCore (Zotero / Obsidian).
 */
(function (root, factory) {
  const api = factory();
  if (typeof module === "object" && module && module.exports) {
    module.exports = api;
  }
  if (root) {
    root.TagTreeCore = api;
  }
})(typeof globalThis !== "undefined" ? globalThis : typeof window !== "undefined" ? window : this, function () {
  "use strict";

  const CORE_VERSION = "1.0.0";
  const ANNOTATION_LINK_RELATIONS = ["Supports", "Contrasts", "Extends", "Method", "Related"];

  function escapeHtml(raw) {
    return String(raw == null ? "" : raw)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function decodeHtml(raw) {
    return String(raw == null ? "" : raw)
      .replace(/&#39;/g, "'")
      .replace(/&quot;/g, '"')
      .replace(/&gt;/g, ">")
      .replace(/&lt;/g, "<")
      .replace(/&amp;/g, "&");
  }

  const _splitReCache = new Map();

  function parseTagPath(rawTag, opts) {
    const rawDelims = (opts && Array.isArray(opts.delimiters))
      ? opts.delimiters.filter((d) => typeof d === "string" && d.length > 0)
      : [];
    const delimiters = rawDelims.length ? rawDelims : ["/", "::"];
    const raw = String(rawTag == null ? "" : rawTag).trim();
    const stripped = raw.replace(/^#+/, "").trim();
    if (!stripped) {
      return { raw, normalized: "", segments: [], depth: 0, delimiter: delimiters[0] || "/" };
    }
    let detected = delimiters[0] || "/";
    let firstIdx = Infinity;
    for (let i = 0; i < delimiters.length; i++) {
      const d = delimiters[i];
      const idx = stripped.indexOf(d);
      if (idx !== -1 && idx < firstIdx) {
        firstIdx = idx;
        detected = d;
      }
    }
    // Split on any configured delimiter without lookbehinds (cached RegExp)
    const cacheKey = delimiters.join("\u0000");
    let splitRe = _splitReCache.get(cacheKey);
    if (!splitRe) {
      const escaped = delimiters.map((d) => d.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"));
      splitRe = new RegExp(escaped.join("|"), "g");
      if (_splitReCache.size > 32) _splitReCache.clear();
      _splitReCache.set(cacheKey, splitRe);
    }
    splitRe.lastIndex = 0;
    const segments = stripped
      .split(splitRe)
      .map((s) => s.trim())
      .filter(Boolean);
    return {
      raw,
      normalized: segments.join("/"),
      segments,
      depth: segments.length,
      delimiter: detected,
    };
  }

  function _normalizeTagMap(itemsOrTagEntries, opts) {
    // Returns Map<exactTag, Set<itemKey>>
    const tagToItems = new Map();
    const list = Array.isArray(itemsOrTagEntries) ? itemsOrTagEntries : [];
    for (let i = 0; i < list.length; i++) {
      const entry = list[i];
      if (!entry || typeof entry !== "object") continue;
      if (Array.isArray(entry.tags) || entry.itemID !== undefined || entry.key !== undefined) {
        // Item shape: { key, itemID, title, year, tags: [string | { tag }] }
        const itemKey = String(entry.key || (entry.itemID != null ? "id:" + entry.itemID : "idx:" + i));
        const tags = Array.isArray(entry.tags) ? entry.tags : [];
        for (let j = 0; j < tags.length; j++) {
          const tObj = tags[j];
          const rawTag = typeof tObj === "string" ? tObj : (tObj && typeof tObj.tag === "string" ? tObj.tag : "");
          const clean = rawTag.trim();
          if (!clean) continue;
          const parsed = parseTagPath(clean, opts);
          if (!parsed.segments.length) continue;
          if (!tagToItems.has(clean)) tagToItems.set(clean, new Set());
          tagToItems.get(clean).add(itemKey);
        }
      } else if (typeof entry.tag === "string") {
        // Tag-entry shape: { tag, itemKeys: [...] }
        const clean = entry.tag.trim();
        if (!clean) continue;
        const parsed = parseTagPath(clean, opts);
        if (!parsed.segments.length) continue;
        if (!tagToItems.has(clean)) tagToItems.set(clean, new Set());
        const keys = Array.isArray(entry.itemKeys) ? entry.itemKeys : [];
        const bucket = tagToItems.get(clean);
        for (let k = 0; k < keys.length; k++) {
          const ik = String(keys[k] || "").trim();
          if (ik) bucket.add(ik);
        }
      }
    }
    return tagToItems;
  }

  function buildNestedTagTree(itemsOrTagEntries, opts) {
    const tagToItems = _normalizeTagMap(itemsOrTagEntries, opts);
    const rootChildren = new Map();
    const nodeIndex = new Map();

    const getOrCreate = (parentMap, seg, fullPath, depth) => {
      const id = fullPath.toLowerCase();
      let node = parentMap.get(id);
      if (!node) {
        node = {
          id,
          label: seg,
          fullPath,
          depth,
          directItemSet: new Set(),
          subtreeItemSet: new Set(),
          exactTagsSet: new Set(),
          childrenMap: new Map(),
        };
        parentMap.set(id, node);
        nodeIndex.set(id, node);
      }
      return node;
    };

    for (const [exactTag, itemSet] of tagToItems.entries()) {
      const parsed = parseTagPath(exactTag, opts);
      if (!parsed.segments.length) continue;
      let curMap = rootChildren;
      let acc = [];
      for (let i = 0; i < parsed.segments.length; i++) {
        const seg = parsed.segments[i];
        acc.push(seg);
        const fullPath = acc.join("/");
        const node = getOrCreate(curMap, seg, fullPath, i + 1);
        for (const ik of itemSet) node.subtreeItemSet.add(ik);
        if (i === parsed.segments.length - 1) {
          for (const ik of itemSet) node.directItemSet.add(ik);
          node.exactTagsSet.add(exactTag);
        }
        curMap = node.childrenMap;
      }
    }

    const finalize = (map) => {
      const arr = [];
      for (const node of map.values()) {
        const children = finalize(node.childrenMap);
        arr.push({
          id: node.id,
          label: node.label,
          fullPath: node.fullPath,
          depth: node.depth,
          directCount: node.directItemSet.size,
          subtreeCount: node.subtreeItemSet.size,
          directItemKeys: Array.from(node.directItemSet).sort(),
          subtreeItemKeys: Array.from(node.subtreeItemSet).sort(),
          exactTags: Array.from(node.exactTagsSet).sort(),
          children,
          hasChildren: children.length > 0,
        });
      }
      arr.sort((a, b) => a.label.toLowerCase().localeCompare(b.label.toLowerCase()) || a.fullPath.localeCompare(b.fullPath));
      return arr;
    };

    return finalize(rootChildren);
  }

  function filterTagTree(nodes, query) {
    const q = String(query == null ? "" : query).trim().toLowerCase();
    if (!q) {
      return (Array.isArray(nodes) ? nodes : []).map((n) => Object.assign({}, n, {
        _autoExpand: false,
        children: filterTagTree(n.children || [], ""),
      }));
    }
    const out = [];
    const list = Array.isArray(nodes) ? nodes : [];
    for (let i = 0; i < list.length; i++) {
      const n = list[i];
      const selfHit =
        String(n.label || "").toLowerCase().indexOf(q) !== -1 ||
        String(n.fullPath || "").toLowerCase().indexOf(q) !== -1;
      const filteredChildren = filterTagTree(n.children || [], q);
      if (selfHit || filteredChildren.length > 0) {
        out.push(Object.assign({}, n, {
          _autoExpand: filteredChildren.length > 0,
          children: selfHit && filteredChildren.length === 0 ? filterTagTree(n.children || [], "") : filteredChildren,
        }));
      }
    }
    return out;
  }

  function _indexTreeNodes(nodes, outMap) {
    const list = Array.isArray(nodes) ? nodes : [];
    for (let i = 0; i < list.length; i++) {
      const n = list[i];
      if (!n || !n.id) continue;
      outMap.set(String(n.id).toLowerCase(), n);
      if (Array.isArray(n.children) && n.children.length) {
        _indexTreeNodes(n.children, outMap);
      }
    }
  }

  function collectMatchingItemKeys(nodes, selectedIds, opts) {
    const mode = opts && String(opts.mode || "OR").toUpperCase() === "AND" ? "AND" : "OR";
    const sel = Array.isArray(selectedIds)
      ? selectedIds.map((x) => String(x || "").trim().toLowerCase()).filter(Boolean)
      : [];
    if (!sel.length) return [];
    const map = new Map();
    _indexTreeNodes(nodes, map);
    const sets = [];
    for (let i = 0; i < sel.length; i++) {
      const node = map.get(sel[i]);
      if (!node) {
        if (mode === "AND") return [];
        continue;
      }
      sets.push(new Set(Array.isArray(node.subtreeItemKeys) ? node.subtreeItemKeys : []));
    }
    if (!sets.length) return [];
    if (mode === "OR") {
      const union = new Set();
      for (const s of sets) for (const k of s) union.add(k);
      return Array.from(union).sort();
    }
    const base = new Set(sets[0]);
    for (let i = 1; i < sets.length; i++) {
      for (const k of Array.from(base)) {
        if (!sets[i].has(k)) base.delete(k);
      }
    }
    return Array.from(base).sort();
  }

  function planSubtreeTagRename(allTagCounts, oldPrefix, newPrefix, opts) {
    const delimiter = (opts && typeof opts.delimiter === "string" && opts.delimiter) ? opts.delimiter : "/";
    const oldNorm = parseTagPath(oldPrefix, opts).normalized;
    const newNorm = parseTagPath(newPrefix, opts).normalized;
    if (!oldNorm) {
      return { valid: false, error: "Old tag prefix cannot be empty.", changes: [], collisions: [], totalTags: 0, totalItems: 0 };
    }
    if (!newNorm) {
      return { valid: false, error: "New tag prefix cannot be empty.", changes: [], collisions: [], totalTags: 0, totalItems: 0 };
    }
    if (oldNorm.toLowerCase() === newNorm.toLowerCase() && oldNorm === newNorm) {
      return { valid: false, error: "New tag prefix must differ from the old prefix.", changes: [], collisions: [], totalTags: 0, totalItems: 0 };
    }

    const entries = (allTagCounts && typeof allTagCounts.entries === "function" && typeof allTagCounts.get === "function")
      ? Array.from(allTagCounts.entries())
      : (allTagCounts && typeof allTagCounts === "object" ? Object.entries(allTagCounts) : []);
    const existingByLower = new Map();
    for (let i = 0; i < entries.length; i++) {
      const rawT = String(entries[i][0] || "").trim();
      if (!rawT) continue;
      const pNorm = parseTagPath(rawT, opts).normalized.toLowerCase();
      if (!pNorm) continue;
      if (!existingByLower.has(pNorm)) existingByLower.set(pNorm, new Set());
      existingByLower.get(pNorm).add(rawT);
    }
    const oldPrefixLower = oldNorm.toLowerCase();
    const seenTargets = new Map(); // lower(normalized(newTag)) -> first oldTag claiming it
    const changes = [];
    const collisions = [];
    let totalItems = 0;

    for (let i = 0; i < entries.length; i++) {
      const oldTag = String(entries[i][0] || "").trim();
      const count = Math.max(0, Number(entries[i][1]) || 0);
      if (!oldTag) continue;
      const parsed = parseTagPath(oldTag, opts);
      const normLower = parsed.normalized.toLowerCase();
      if (normLower === oldPrefixLower || normLower.indexOf(oldPrefixLower + "/") === 0) {
        const suffix = parsed.normalized.slice(oldNorm.length);
        const sep = oldTag.indexOf("::") !== -1 ? "::" : delimiter;
        const suffixWithSep = suffix ? suffix.replace(/\//g, sep) : "";
        const hashPrefixMatch = /^#+/.exec(oldTag);
        const hashPrefix = hashPrefixMatch ? hashPrefixMatch[0] : "";
        const newTag = hashPrefix + newNorm.replace(/\//g, sep) + suffixWithSep;
        if (newTag !== oldTag) {
          const targetKey = parseTagPath(newTag, opts).normalized.toLowerCase();
          const existingPeers = existingByLower.get(targetKey);
          const hasOtherExisting = Boolean(
            existingPeers &&
              (targetKey !== normLower || existingPeers.size > 1 || !existingPeers.has(oldTag))
          );
          if (hasOtherExisting) {
            collisions.push({ oldTag, newTag, itemCount: count, reason: "target-exists" });
          } else if (seenTargets.has(targetKey)) {
            collisions.push({ oldTag, newTag, itemCount: count, reason: "intra-batch-collision", conflictsWith: seenTargets.get(targetKey) });
          } else {
            seenTargets.set(targetKey, oldTag);
          }
          changes.push({ oldTag, newTag, itemCount: count });
          totalItems += count;
        }
      }
    }

    if (!changes.length) {
      return { valid: false, error: "No tags match prefix \"" + oldNorm + "\".", changes: [], collisions: [], totalTags: 0, totalItems: 0 };
    }
    changes.sort((a, b) => a.oldTag.localeCompare(b.oldTag));
    if (collisions.length > 0) {
      return {
        valid: false,
        error: "Rename blocked: " + collisions.length + " target tag(s) already exist (" + collisions[0].newTag + ").",
        changes,
        collisions,
        totalTags: changes.length,
        totalItems,
      };
    }
    return {
      valid: true,
      error: "",
      changes,
      collisions: [],
      totalTags: changes.length,
      totalItems,
    };
  }

  function _cleanRelation(raw) {
    const clean = String(raw == null ? "" : raw).trim();
    const match = ANNOTATION_LINK_RELATIONS.find((r) => r.toLowerCase() === clean.toLowerCase());
    return match || "Related";
  }

  function _sanitizeLabel(raw) {
    return String(raw == null ? "" : raw)
      .replace(/[\r\n\[\]()]+/g, " ")
      .replace(/\s+/g, " ")
      .trim()
      .slice(0, 120) || "Linked Highlight";
  }

  function buildAnnotationLinkMarkdown(spec) {
    const s = spec && typeof spec === "object" ? spec : {};
    const relation = _cleanRelation(s.relation);
    const label = _sanitizeLabel(s.targetLabel || s.label);
    const libPathRaw = String(s.libraryPath || "library").trim().replace(/^\/+|\/+$/g, "");
    const libPath = /^(?:library|groups\/\d+)$/i.test(libPathRaw) ? libPathRaw : "library";
    const attKey = String(s.attachmentKey || "").trim().replace(/[^A-Za-z0-9]/g, "");
    if (!attKey) return "";
    const qs = [];
    const page = String(s.pageLabel == null ? "" : s.pageLabel).trim();
    if (page) qs.push("page=" + encodeURIComponent(page));
    const annKey = String(s.annotationKey || "").trim().replace(/[^A-Za-z0-9]/g, "");
    if (annKey) qs.push("annotation=" + encodeURIComponent(annKey));
    const uri = "zotero://open-pdf/" + libPath + "/items/" + attKey + (qs.length ? "?" + qs.join("&") : "");
    const excerpt = String(s.excerpt || "").replace(/[\r\n]+/g, " ").replace(/\s+/g, " ").trim().slice(0, 140);
    let md = "[Link: " + relation + " → " + label + "](" + uri + ")";
    if (excerpt) md += ' — "' + excerpt + '"';
    return md;
  }

  function parseAnnotationLinks(text) {
    const src = String(text == null ? "" : text);
    const out = [];
    if (!src || src.indexOf("zotero://open-pdf/") === -1) return out;
    const re = /\[Link:\s*([A-Za-z]+)\s*(?:→|->)\s*([^\]]+)\]\((zotero:\/\/open-pdf\/(library|groups\/\d+)\/items\/([A-Za-z0-9]+)(?:\?([^)\s]*))?)\)/gi;
    let m;
    while ((m = re.exec(src)) !== null) {
      const relation = _cleanRelation(m[1]);
      const label = String(m[2] || "").trim();
      const uri = m[3];
      const libraryPath = m[4];
      const attachmentKey = m[5];
      const query = m[6] || "";
      let pageLabel = "";
      let annotationKey = "";
      if (query) {
        const parts = query.split("&");
        for (let i = 0; i < parts.length; i++) {
          const kv = parts[i].split("=");
          const k = decodeURIComponent(kv[0] || "").toLowerCase();
          const v = kv.length > 1 ? decodeURIComponent(kv.slice(1).join("=")) : "";
          if (k === "page") pageLabel = v;
          else if (k === "annotation") annotationKey = v;
        }
      }
      out.push({
        relation,
        label,
        uri,
        libraryPath,
        attachmentKey,
        pageLabel,
        annotationKey,
        raw: m[0],
      });
    }
    return out;
  }

  function _sanitizeRefUrl(raw) {
    const rawStr = String(raw == null ? "" : raw);
    if (/[\u0000-\u001F\u007F]/.test(rawStr)) return "";
    const s = rawStr.trim();
    if (!s) return "";
    if (/^(?:https?:\/\/|zotero:\/\/|obsidian:\/\/)/i.test(s)) return s;
    if (/^\/\//.test(s)) return "";
    // Reject any colon before the first '/', '?', or '#' (blocks javascript:, vbscript:, data:, file:, custom schemes)
    const colonIdx = s.indexOf(":");
    const sepM = /[/?#]/.exec(s);
    const sepIdx = sepM ? sepM.index : -1;
    if (colonIdx !== -1 && (sepIdx === -1 || colonIdx < sepIdx)) return "";
    return s;
  }

  function _sanitizeImageDataUri(raw) {
    const s = String(raw == null ? "" : raw).trim();
    if (!s) return "";
    if (!/^data:image\/(?:png|jpeg|jpg|gif|webp);base64,[A-Za-z0-9+/=]+$/i.test(s)) {
      return "";
    }
    // Enforce ~250 KB decoded ceiling (~350 KB base64)
    if (s.length > 360000) return "";
    return s;
  }

  function buildPinnedDiagramHtml(spec) {
    const s = spec && typeof spec === "object" ? spec : {};
    const title = String(s.title || "Comparison Figure").trim().slice(0, 140);
    const locator = String(s.locator || "").trim().slice(0, 120);
    const caption = String(s.caption || "").trim().slice(0, 500);
    const safeSource = _sanitizeRefUrl(s.sourceRef);
    const safeDataUri = _sanitizeImageDataUri(s.dataUri);
    const accent = /^#[0-9A-Fa-f]{6}$/.test(String(s.accentHex || "")) ? String(s.accentHex) : "#7C3AED";
    const metaAttrs = [
      'data-tnt-pinned-ref="1"',
      'data-tnt-title="' + escapeHtml(title) + '"',
      'data-tnt-locator="' + escapeHtml(locator) + '"',
      'data-tnt-source="' + escapeHtml(safeSource) + '"',
      'style="border-left: 3px solid ' + accent + '; padding: 8px 12px; margin: 8px 0;"',
    ].join(" ");
    const parts = ["<blockquote " + metaAttrs + ">"];
    parts.push('<p><strong>🖼️ ' + escapeHtml(title) + "</strong>" + (locator ? " · <em>" + escapeHtml(locator) + "</em>" : "") + "</p>");
    if (safeDataUri) {
      parts.push('<p><img src="' + safeDataUri + '" alt="' + escapeHtml(title) + '" style="max-width: 100%; max-height: 240px; border-radius: 4px;" /></p>');
    }
    if (caption) {
      parts.push("<p>" + escapeHtml(caption) + "</p>");
    }
    if (safeSource) {
      parts.push('<p><a href="' + escapeHtml(safeSource) + '">' + escapeHtml(safeSource) + "</a></p>");
    }
    parts.push("</blockquote>");
    return parts.join("\n");
  }

  const _pinnedAttrReCache = new Map();
  function _getPinnedAttrRe(name) {
    let rx = _pinnedAttrReCache.get(name);
    if (!rx) {
      rx = new RegExp("\\b" + name + '=["\']([^"\']*)["\']', "i");
      _pinnedAttrReCache.set(name, rx);
    }
    return rx;
  }

  function parsePinnedDiagramRefs(html) {
    const src = String(html == null ? "" : html);
    const out = [];
    if (!src || src.indexOf("data-tnt-pinned-ref") === -1) return out;
    const re = /<blockquote\b[^>]*\bdata-tnt-pinned-ref=["']1["'][^>]*>([\s\S]*?)<\/blockquote>/gi;
    let m;
    while ((m = re.exec(src)) !== null) {
      const fullTag = m[0].slice(0, m[0].indexOf(">") + 1);
      const inner = m[1] || "";
      const attr = (name) => {
        const am = _getPinnedAttrRe(name).exec(fullTag);
        return am ? decodeHtml(am[1]) : "";
      };
      const imgM = /<img\b[^>]*\bsrc=["'](data:image\/[^"']+)["']/i.exec(inner);
      const safeSource = _sanitizeRefUrl(attr("data-tnt-source"));
      out.push({
        title: attr("data-tnt-title") || "Comparison Figure",
        locator: attr("data-tnt-locator"),
        sourceRef: safeSource,
        hasImage: Boolean(imgM),
        dataUri: imgM ? _sanitizeImageDataUri(imgM[1]) : "",
      });
    }
    return out;
  }

  return {
    CORE_VERSION,
    ANNOTATION_LINK_RELATIONS,
    parseTagPath,
    buildNestedTagTree,
    filterTagTree,
    collectMatchingItemKeys,
    planSubtreeTagRename,
    buildAnnotationLinkMarkdown,
    parseAnnotationLinks,
    buildPinnedDiagramHtml,
    parsePinnedDiagramRefs,
  };
});
