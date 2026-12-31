/* Nested Tag Tree Explorer Window UI — Pure DOM Builders */
/* global window, document, navigator, Components, DOMParser, TagTreeCore, AporiaPipelineGuideZotero */
(function () {
  "use strict";

  const XHTML_NS = "http://www.w3.org/1999/xhtml";

  function el(doc, tag, cls, text) {
    const node = doc.createElementNS(XHTML_NS, tag);
    if (cls) node.setAttribute("class", cls);
    if (text !== undefined && text !== null) node.textContent = String(text);
    return node;
  }

  function getZotero() {
    try {
      return window.opener && window.opener.Zotero ? window.opener.Zotero : null;
    } catch (_) {
      return null;
    }
  }

  function getCore() {
    return (typeof TagTreeCore !== "undefined" && TagTreeCore) || (getZotero()?.TaxonomyNotetaker?.api?.TagTreeCore) || null;
  }

  function detectInitialTagTreeTheme() {
    try {
      if (typeof AporiaPipelineGuideZotero !== "undefined" && typeof AporiaPipelineGuideZotero.detectTheme === "function" && typeof document !== "undefined") {
        return AporiaPipelineGuideZotero.detectTheme(document);
      }
      if (typeof window !== "undefined" && window.matchMedia && window.matchMedia("(prefers-color-scheme: light)").matches) {
        return "light";
      }
    } catch (_) {}
    return "dark";
  }

  const state = {
    theme: detectInitialTagTreeTheme(),
    userToggledTheme: false,
    query: "",
    filterMode: "OR",
    nestedOnly: false,
    typeFilter: "all",
    splitPct: 44,
    maxSubtreeCount: 1,
    nestedBranchCount: 0,
    totalTagNodes: 0,
    selectedIds: new Set(),
    expandedIds: new Set(),
    tree: [],
    items: [],
    itemsByKey: new Map(),
    tagCounts: new Map(),
    showRename: false,
    showHelp: false,
    oldPrefix: "",
    newPrefix: "",
    renamePlan: null,
    statusMsg: "",
    statusTone: "",
    f4Bound: false,
  };

  function classifyZoteroItemType(it) {
    const raw = String((it && it.itemType) || "").trim();
    if (/^(?:journalArticle|preprint|conferencePaper|magazineArticle|newspaperArticle)$/i.test(raw)) return "article";
    if (/^(?:book|bookSection|thesis|dictionaryEntry|encyclopediaArticle)$/i.test(raw)) return "book";
    if (/^(?:report|manuscript|document|webpage|blogPost|forumPost|presentation)$/i.test(raw)) return "report";
    if (!raw && (it && (it.creators || it.year))) return "article";
    return "other";
  }

  function recomputeTreeStats() {
    let maxC = 1;
    let nested = 0;
    let total = 0;
    const walk = (nodes) => {
      for (const n of nodes || []) {
        total++;
        if ((n.subtreeCount || 0) > maxC) maxC = n.subtreeCount;
        if (n.hasChildren) {
          nested++;
          walk(n.children);
        }
      }
    };
    walk(state.tree);
    state.maxSubtreeCount = maxC;
    state.nestedBranchCount = nested;
    state.totalTagNodes = total;
  }

  async function refreshFromLibrary() {
    const z = getZotero();
    const api = z && z.TaxonomyNotetaker && z.TaxonomyNotetaker.api;
    if (!api || typeof api.collectLibraryTagSnapshot !== "function") {
      // Fallback to window.arguments items if supplied standalone
      const arg = window.arguments && window.arguments[0] ? window.arguments[0] : null;
      if (arg && Array.isArray(arg.items)) {
        const core = getCore();
        state.items = arg.items;
        state.itemsByKey = new Map(state.items.map((it) => [it.key, it]));
        state.tagCounts = new Map();
        for (const it of state.items) {
          for (const t of it.tags || []) state.tagCounts.set(t, (state.tagCounts.get(t) || 0) + 1);
        }
        state.tree = core ? core.buildNestedTagTree(state.items) : [];
        recomputeTreeStats();
        state.statusMsg = "Indexed " + state.items.length + " passed item(s) across " + state.tagCounts.size + " unique tag(s).";
        state.statusTone = "";
        render();
        return;
      }
      state.statusMsg = "Taxonomy Note-Taker API unavailable.";
      state.statusTone = "is-err";
      render();
      return;
    }
    try {
      const snap = await api.collectLibraryTagSnapshot();
      state.items = (snap && snap.items) || [];
      state.itemsByKey = new Map();
      for (const it of state.items) state.itemsByKey.set(it.key, it);
      state.tagCounts = (snap && snap.tagCounts) || new Map();
      state.tree = (snap && snap.tree) || [];
      recomputeTreeStats();
      if (!state.expandedIds.size) {
        for (const n of state.tree) {
          if (n.hasChildren) state.expandedIds.add(n.id);
        }
      }
      state.statusMsg = "Indexed " + state.items.length + " item(s) across " + state.tagCounts.size + " unique tag(s).";
      state.statusTone = "";
    } catch (err) {
      state.statusMsg = "Failed to load library tags: " + (err && err.message ? err.message : String(err));
      state.statusTone = "is-err";
    }
    render();
  }

  function collectAllExpandableIds(nodes, out) {
    for (const n of nodes || []) {
      if (n.hasChildren) {
        out.add(n.id);
        collectAllExpandableIds(n.children, out);
      }
    }
  }

  function previewRename() {
    const core = getCore();
    if (!core) return;
    state.renamePlan = core.planSubtreeTagRename(state.tagCounts, state.oldPrefix, state.newPrefix);
    render();
  }

  async function applyRename() {
    if (!state.renamePlan || !state.renamePlan.valid) return;
    const z = getZotero();
    const api = z && z.TaxonomyNotetaker && z.TaxonomyNotetaker.api;
    if (!api || typeof api.renameTagSubtree !== "function") return;
    const res = await api.renameTagSubtree(state.oldPrefix, state.newPrefix);
    if (res && res.ok) {
      state.statusMsg = "Renamed " + res.updatedTags + " tag(s) across " + res.updatedItems + " item(s).";
      state.statusTone = "is-ok";
      state.oldPrefix = "";
      state.newPrefix = "";
      state.renamePlan = null;
      state.showRename = false;
      state.selectedIds.clear();
      refreshFromLibrary();
    } else {
      state.statusMsg = (res && res.error) || "Subtree rename cancelled.";
      state.statusTone = "is-err";
      render();
    }
  }

  function findNodeById(nodes, id) {
    for (const n of nodes || []) {
      if (n.id === id) return n;
      if (n.children && n.children.length) {
        const hit = findNodeById(n.children, id);
        if (hit) return hit;
      }
    }
    return null;
  }

  function getTagMatchedItemsList() {
    const core = getCore();
    if (!state.selectedIds.size) return state.items.slice();
    if (!core) return [];
    const keys = core.collectMatchingItemKeys(state.tree, Array.from(state.selectedIds), { mode: state.filterMode });
    return keys.map((k) => state.itemsByKey.get(k)).filter(Boolean);
  }

  function getSelectedItemsList() {
    const base = getTagMatchedItemsList();
    if (state.typeFilter === "all") return base;
    return base.filter((it) => classifyZoteroItemType(it) === state.typeFilter);
  }

  function buildMarkdownOutline(visibleTree) {
    const lines = ["# Zotero Tag Hierarchy Outline (" + state.items.length + " items · " + state.totalTagNodes + " tags)"];
    const walk = (nodes, depth) => {
      for (const n of nodes || []) {
        let indent = "";
        for (let i = 0; i < depth; i++) indent += "  ";
        const detail = n.hasChildren && n.directCount !== n.subtreeCount
          ? n.subtreeCount + " total, " + n.directCount + " direct"
          : String(n.subtreeCount);
        lines.push(indent + "- `#" + n.fullPath + "` (" + detail + ")");
        if (n.children && n.children.length) walk(n.children, depth + 1);
      }
    };
    walk(visibleTree, 0);
    return lines.join("\n");
  }

  async function copyTextToClipboard(txt) {
    try {
      if (navigator && navigator.clipboard && typeof navigator.clipboard.writeText === "function") {
        await navigator.clipboard.writeText(txt);
        return true;
      }
    } catch (_) {}
    try {
      if (typeof Components !== "undefined" && Components.classes) {
        const ch = Components.classes["@mozilla.org/widget/clipboardhelper;1"].getService(Components.interfaces.nsIClipboardHelper);
        ch.copyString(txt);
        return true;
      }
    } catch (_) {}
    return false;
  }

  async function openZoteroItemInNewWindow(it) {
    const z = getZotero();
    if (!z || !it || !it.itemID) return;
    try {
      const zotItem = typeof z.Items?.getAsync === "function" ? await z.Items.getAsync(it.itemID) : z.Items?.get?.(it.itemID);
      if (zotItem && typeof zotItem.getBestAttachment === "function") {
        const bestAtt = await zotItem.getBestAttachment();
        if (bestAtt && z.Reader && typeof z.Reader.open === "function") {
          await z.Reader.open(bestAtt.id, undefined, { openInWindow: true });
          return;
        }
      }
      z.getActiveZoteroPane?.()?.selectItem?.(it.itemID);
    } catch (_) {
      try { z.getActiveZoteroPane?.()?.selectItem?.(it.itemID); } catch (_2) {}
    }
  }

  function renderTreeNodes(doc, container, nodes, depth) {
    const d = Number(depth) || 0;
    const depthColors = ["#818cf8", "#38bdf8", "#34d399", "#fbbf24", "#f472b6"];
    for (const node of nodes || []) {
      const branch = el(doc, "div", "tnt-tt-branch" + (d > 0 ? " is-child-branch" : ""));
      const row = el(doc, "div", "tnt-tt-node" + (state.selectedIds.has(node.id) ? " is-selected" : ""));
      const pct = Math.max(4, Math.min(100, Math.round(((node.subtreeCount || 0) / Math.max(1, state.maxSubtreeCount)) * 100)));
      const bar = el(doc, "div", "tnt-tt-density-bar");
      bar.style.width = pct + "%";
      row.appendChild(bar);

      const left = el(doc, "div", "tnt-tt-node-left");
      if (d > 0) {
        left.appendChild(el(doc, "span", "tnt-tt-branch-elbow"));
      }
      const expanded = Boolean(node._autoExpand || state.expandedIds.has(node.id));
      const twirl = el(doc, "span", "tnt-tt-twirl", node.hasChildren ? (expanded ? "▾" : "▸") : "·");
      if (node.hasChildren) {
        twirl.addEventListener("click", (ev) => {
          ev.stopPropagation();
          if (state.expandedIds.has(node.id)) state.expandedIds.delete(node.id);
          else state.expandedIds.add(node.id);
          render();
        });
      }
      left.appendChild(twirl);
      const dot = el(doc, "span", "tnt-tt-depth-dot");
      dot.style.backgroundColor = depthColors[Math.min(d, depthColors.length - 1)];
      left.appendChild(dot);
      left.appendChild(el(doc, "span", "tnt-tt-label", (d === 0 ? "#" : "/") + node.label));
      row.appendChild(left);

      const countText = node.hasChildren && node.directCount !== node.subtreeCount
        ? node.directCount + " / " + node.subtreeCount
        : String(node.subtreeCount);
      row.appendChild(el(doc, "span", "tnt-tt-count", countText));
      row.setAttribute(
        "title",
        node.hasChildren
          ? "#" + node.fullPath + " — " + node.directCount + " direct · " + node.subtreeCount + " total"
          : "#" + node.fullPath + " — " + node.subtreeCount + " item(s)"
      );
      row.addEventListener("click", (ev) => {
        if (ev.shiftKey || ev.ctrlKey || ev.metaKey) {
          if (state.selectedIds.has(node.id)) state.selectedIds.delete(node.id);
          else state.selectedIds.add(node.id);
        } else if (state.selectedIds.size === 1 && state.selectedIds.has(node.id)) {
          state.selectedIds.clear();
        } else {
          state.selectedIds.clear();
          state.selectedIds.add(node.id);
        }
        state.oldPrefix = node.fullPath;
        render();
      });
      branch.appendChild(row);
      if (node.hasChildren && expanded) {
        const kids = el(doc, "div", "tnt-tt-children");
        renderTreeNodes(doc, kids, node.children, d + 1);
        branch.appendChild(kids);
      }
      container.appendChild(branch);
    }
  }

  function renderNotetakerLogoBentoSvg(theme) {
    const isLight = theme === "light";
    const bg = isLight ? "#f8fafc" : "#0b101b";
    const stroke = isLight ? "#cbd5e1" : "#24324a";
    const cell = isLight ? "#ffffff" : "#111827";
    const muted = isLight ? "#64748b" : "#94a3b8";
    const gid = "tnt-tt-logo-hub-" + (isLight ? "light" : "dark");
    return [
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 76 46" width="76" height="46" role="img" aria-label="Taxonomy Note-Taker logo">',
      '<defs><linearGradient id="' + gid + '" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f59e0b"/><stop offset="1" stop-color="#b45309"/></linearGradient></defs>',
      '<rect x="0.5" y="0.5" width="75" height="45" rx="10" fill="' + bg + '" stroke="' + stroke + '" stroke-width="1"/>',
      '<rect x="5" y="5" width="28" height="36" rx="7" fill="url(#' + gid + ')"/>',
      '<path d="M22.5 12.5 L26.5 16.5 L16.2 26.8 L11.5 27.5 L12.2 22.8 Z" fill="#ffffff" opacity="0.95"/>',
      '<path d="M20.2 14.8 L24.2 18.8" stroke="#b45309" stroke-width="1.4" stroke-linecap="round"/>',
      '<rect x="11" y="30.5" width="16" height="2.8" rx="1.4" fill="#ffffff" opacity="0.82"/>',
      '<path d="M33 17 C36.5 17 36.5 14.5 40 14.5 M33 29 C36.5 29 36.5 34.5 40 34.5" fill="none" stroke="#f59e0b" stroke-width="1.25" stroke-linecap="round" opacity="0.82"/>',
      '<circle cx="36.2" cy="23" r="1.4" fill="#f59e0b"/>',
      '<rect x="40" y="5" width="31" height="21" rx="4.5" fill="' + cell + '" stroke="#f59e0b" stroke-opacity="0.5"/>',
      '<rect x="44" y="9.5" width="6" height="5.2" rx="1.6" fill="#fbbf24"/>',
      '<rect x="52.5" y="9.5" width="6" height="5.2" rx="1.6" fill="#34d399"/>',
      '<rect x="61" y="9.5" width="6" height="5.2" rx="1.6" fill="#38bdf8"/>',
      '<rect x="44" y="17.5" width="6" height="5.2" rx="1.6" fill="#fb7185"/>',
      '<rect x="52.5" y="17.5" width="6" height="5.2" rx="1.6" fill="#a78bfa"/>',
      '<rect x="61" y="17.5" width="6" height="5.2" rx="1.6" fill="#fb923c"/>',
      '<rect x="40" y="29" width="31" height="12" rx="4" fill="' + cell + '" stroke="' + stroke + '"/>',
      '<rect x="43.5" y="32.4" width="18" height="3.2" rx="1.6" fill="#f59e0b" opacity="0.3"/>',
      '<rect x="43.5" y="36.4" width="18" height="1.8" rx="0.9" fill="#f59e0b"/>',
      '<rect x="63.5" y="32.8" width="4" height="4" rx="1.2" fill="' + muted + '" opacity="0.65"/>',
      "</svg>",
    ].join("");
  }

  function mountNotetakerLogoBento(doc, host, theme) {
    if (typeof DOMParser === "function") {
      try {
        const parsed = new DOMParser().parseFromString(renderNotetakerLogoBentoSvg(theme), "image/svg+xml");
        const svgRoot = parsed && parsed.documentElement;
        if (svgRoot && String(svgRoot.nodeName || "").toLowerCase() === "svg") {
          host.appendChild(doc.importNode(svgRoot, true));
          return;
        }
      } catch (_) {}
    }
    const bentoImg = doc.createElementNS(XHTML_NS, "img");
    bentoImg.setAttribute("src", "chrome://taxonomy-notetaker/content/icons/logo-bento.svg");
    bentoImg.setAttribute("width", "76");
    bentoImg.setAttribute("height", "46");
    bentoImg.setAttribute("alt", "Taxonomy Note-Taker");
    host.appendChild(bentoImg);
  }

  function render() {
    const doc = document;
    const root = doc.getElementById("tnt-tt-root");
    if (!root) return;
    root.setAttribute("data-theme", state.theme);
    if (doc.documentElement) {
      doc.documentElement.setAttribute("data-theme", state.theme);
      doc.documentElement.style.background = state.theme === "light" ? "#f8fafc" : "#05070a";
      doc.documentElement.style.colorScheme = state.theme;
    }
    root.textContent = "";

    const core = getCore();
    const pgz = typeof AporiaPipelineGuideZotero !== "undefined" ? AporiaPipelineGuideZotero : null;
    if (pgz && typeof pgz.recordZoteroWorkspaceNav === "function") {
      pgz.recordZoteroWorkspaceNav(doc, "tag-tree", () => {
        const z = getZotero();
        z?.TaxonomyNotetaker?.api?.openTagTreeWindow?.(window);
      });
    }
    if (!state.f4Bound && pgz && typeof pgz.bindF4DoctorShortcut === "function") {
      state.f4Bound = true;
      pgz.bindF4DoctorShortcut(doc, {
        stageId: "l1",
        sourcePluginId: "zotero-taxonomy-notetaker@asstrole",
        sourcePluginName: "Nested Tag Tree Explorer (Zotero)",
      });
    }

    const header = el(doc, "div", "tnt-tt-header");
    const brand = el(doc, "div", "tnt-tt-brand aa-uhead is-workspace");
    brand.setAttribute("data-aa-tone", "notetaker");
    const bentoHost = el(doc, "span", "tnt-tt-bento-logo");
    mountNotetakerLogoBento(doc, bentoHost, state.theme);
    brand.appendChild(bentoHost);

    const titleEl = el(doc, "h2", "tnt-tt-title aa-zws-title", "Nested Tag Tree Explorer");
    brand.appendChild(titleEl);
    let stackEl = null;
    if (pgz && typeof pgz.stackWorkspaceTitleAndStagePill === "function") {
      stackEl = pgz.stackWorkspaceTitleAndStagePill(doc, titleEl, "l1", {
        tone: "notetaker",
        selfTarget: "taxonomy-notetaker",
        showWorkspaceRow: true,
      });
    } else if (pgz && typeof pgz.appendStagePill === "function") {
      pgz.appendStagePill(doc, brand, "l1");
    }
    (stackEl || brand).appendChild(
      el(
        doc,
        "div",
        "tnt-tt-sub aa-uhead-byline",
        state.items.length + " items · " + state.totalTagNodes + " tags · " + state.nestedBranchCount + " nested branches"
      )
    );
    header.appendChild(brand);

    const hRight = el(doc, "div", "tnt-tt-brand-right");
    hRight.style.display = "inline-flex";
    hRight.style.flexWrap = "nowrap";
    hRight.style.alignItems = "center";
    hRight.style.gap = "6px";
    hRight.style.marginLeft = "auto";
    hRight.style.flexShrink = "0";
    const refBtn = el(doc, "button", "tnt-tt-btn", "↻ Refresh");
    refBtn.setAttribute("title", "Reload tags and items from Zotero libraries");
    refBtn.addEventListener("click", refreshFromLibrary);

    if (pgz && typeof pgz.createBetaBadge === "function") {
      hRight.appendChild(pgz.createBetaBadge(doc, {
        stageId: "l1",
        sourcePluginId: "zotero-taxonomy-notetaker@asstrole",
        sourcePluginName: "Nested Tag Tree Explorer (Zotero)",
      }));
    }
    if (pgz && typeof pgz.createCaptureCartButton === "function") {
      hRight.appendChild(pgz.createCaptureCartButton(doc));
    }
    if (pgz && pgz.createDoctorIconButton) {
      hRight.appendChild(pgz.createDoctorIconButton(doc, {
        compact: true,
        stageId: "l1",
        sourcePluginId: "zotero-taxonomy-notetaker@asstrole",
        sourcePluginName: "Nested Tag Tree Explorer (Zotero)",
      }));
    }
    const openTagTreeStudioGuide = () => {
      if (pgz && typeof pgz.openStudioGuideDialog === "function") {
        pgz.openStudioGuideDialog(doc, "nested-tag-tree");
        return;
      }
      state.showHelp = !state.showHelp;
      render();
    };
    const guideBtn = (pgz && pgz.createGuideIconButton)
      ? pgz.createGuideIconButton(doc, {
          active: Boolean(state.showHelp),
          title: "Open Nested Tag Tree Explorer — 4-Tab Visual Guide",
          onClick: openTagTreeStudioGuide,
        })
      : el(doc, "button", "aa-guide-icon-btn" + (state.showHelp ? " is-active" : ""), "?");
    if (!pgz || !pgz.createGuideIconButton) {
      guideBtn.setAttribute("title", "Open Nested Tag Tree Visual Guide");
      guideBtn.addEventListener("click", openTagTreeStudioGuide);
    }
    hRight.appendChild(guideBtn);

    const aaSeal = el(doc, "button", "tnt-tt-aa-seal");
    aaSeal.setAttribute("type", "button");
    const aaTip =
      "Aporia Atelier — Click for L0 → L5 Suite & Active Study menu · Shift+Click for Command Center";
    aaSeal.setAttribute("title", aaTip);
    aaSeal.setAttribute("aria-label", aaTip);
    const aaSealImg = doc.createElementNS(XHTML_NS, "img");
    aaSealImg.setAttribute("src", "chrome://taxonomy-notetaker/content/icons/aporia-atelier.svg");
    aaSealImg.setAttribute("width", "22");
    aaSealImg.setAttribute("height", "22");
    aaSealImg.setAttribute("alt", "");
    aaSeal.appendChild(aaSealImg);
    aaSeal.addEventListener("click", (ev) => {
      const z = getZotero();
      const pgz =
        (typeof window !== "undefined" && window.AporiaPipelineGuideZotero) ||
        (z && z.AporiaPipelineGuideZotero) ||
        null;
      if (pgz && typeof pgz.handleZoteroAporiaOrbActivation === "function") {
        ev.preventDefault();
        ev.stopPropagation();
        pgz.handleZoteroAporiaOrbActivation(window, doc, aaSeal, ev, { stageId: "l1" });
        return;
      }
      const cc = z && z.TaxonomyTriage && z.TaxonomyTriage.api && z.TaxonomyTriage.api.openCommandCenterWindow;
      if (typeof cc === "function") cc({ parentWin: window, tab: "objectives" });
    });
    hRight.appendChild(aaSeal);
    header.appendChild(hRight);
    root.appendChild(header);

    if (state.showHelp) {
      const helpBox = el(doc, "div", "tnt-tt-help-grid");
      const tips = [
        ["1 · HIERARCHICAL TREE", "Slash & Colon Taxonomies", "Tags like theory/authenticity or methods::phenomenology roll up into expandable parent branches with live subtree counts."],
        ["2 · SUBTREE & TYPE TRACKS", "OR/AND + Item Type Filter", "Combine branches with OR or AND, then isolate Articles, Books & Theses, Reports & Web, or Other items on the Item Types track."],
        ["3 · SAFE RENAME & DUAL-OPEN", "Dry-Run Refactor & Reader Window", "Preview bulk prefix renames, copy the Markdown tag outline, select in Zotero, or pop PDFs open in a separate Reader window (⧉)."],
      ];
      for (const [k, t, b] of tips) {
        const card = el(doc, "div", "tnt-tt-help-card");
        card.appendChild(el(doc, "div", "tnt-tt-help-kicker", k));
        card.appendChild(el(doc, "strong", "", t));
        card.appendChild(el(doc, "div", "tnt-tt-help-body", b));
        helpBox.appendChild(card);
      }
      root.appendChild(helpBox);
    }

    let visibleTree = core ? core.filterTagTree(state.tree, state.query) : state.tree;
    if (state.nestedOnly) {
      visibleTree = visibleTree.filter((n) => n.hasChildren);
    }
    const tagMatched = getTagMatchedItemsList();
    const matched = getSelectedItemsList();

    // Constellation-Style 3px Left-Edge-Accented Tracks
    const trackStack = el(doc, "div", "tnt-tt-tracks");

    // Track 1: Violet HIERARCHY & MATCH Track
    const hierTrack = el(doc, "div", "aa-edge-track is-violet tnt-tt-track");
    const hierItems = el(doc, "div", "aa-edge-track-items");

    const search = el(doc, "input", "tnt-tt-input");
    search.setAttribute("placeholder", "Filter tags (e.g., methods/qualitative)…");
    search.value = state.query;
    search.addEventListener("input", () => {
      state.query = search.value;
      render();
    });
    hierItems.appendChild(search);

    const nestedRoots = state.tree.filter((n) => n.hasChildren).length;
    const allBtn = el(doc, "button", "tnt-tt-btn" + (!state.nestedOnly ? " is-active" : ""), "All (" + state.tree.length + ")");
    allBtn.setAttribute("aria-pressed", !state.nestedOnly ? "true" : "false");
    allBtn.setAttribute("title", "Show all root tags (hierarchical + flat)");
    allBtn.addEventListener("click", () => {
      state.nestedOnly = false;
      render();
    });
    const nestBtn = el(doc, "button", "tnt-tt-btn" + (state.nestedOnly ? " is-active" : ""), "Nested (" + nestedRoots + ")");
    nestBtn.setAttribute("aria-pressed", state.nestedOnly ? "true" : "false");
    nestBtn.setAttribute("title", "Show only hierarchical parent/child branches (/ or ::)");
    nestBtn.addEventListener("click", () => {
      state.nestedOnly = true;
      render();
    });
    hierItems.appendChild(allBtn);
    hierItems.appendChild(nestBtn);

    for (const m of ["OR", "AND"]) {
      const isAct = state.filterMode === m;
      const mb = el(doc, "button", "tnt-tt-btn" + (isAct ? " is-active" : ""), m);
      mb.setAttribute("aria-pressed", isAct ? "true" : "false");
      mb.setAttribute("title", m === "OR" ? "Match items in ANY selected tag branch" : "Match items bridging ALL selected tag branches");
      mb.addEventListener("click", () => {
        state.filterMode = m;
        render();
      });
      hierItems.appendChild(mb);
    }

    const expBtn = el(doc, "button", "tnt-tt-btn", "Expand");
    expBtn.setAttribute("title", "Expand all nested tag branches");
    expBtn.addEventListener("click", () => {
      collectAllExpandableIds(state.tree, state.expandedIds);
      render();
    });
    const colBtn = el(doc, "button", "tnt-tt-btn", "Collapse");
    colBtn.setAttribute("title", "Collapse all nested tag branches");
    colBtn.addEventListener("click", () => {
      state.expandedIds.clear();
      render();
    });
    hierItems.appendChild(expBtn);
    hierItems.appendChild(colBtn);

    const copyOutBtn = el(doc, "button", "tnt-tt-btn", "📋 Copy Outline");
    copyOutBtn.setAttribute("title", "Copy visible hierarchical tag tree with counts as a Markdown bullet outline");
    copyOutBtn.addEventListener("click", async () => {
      const ok = await copyTextToClipboard(buildMarkdownOutline(visibleTree));
      state.statusMsg = ok ? "Copied Markdown tag hierarchy outline to clipboard." : "Clipboard unavailable.";
      state.statusTone = ok ? "is-ok" : "is-err";
      render();
    });
    hierItems.appendChild(copyOutBtn);

    const renameToggle = el(doc, "button", "tnt-tt-btn" + (state.showRename ? " is-active" : ""), "Rename Subtree…");
    renameToggle.setAttribute("aria-pressed", state.showRename ? "true" : "false");
    renameToggle.setAttribute("title", "Dry-run preview and bulk rename a tag prefix across Zotero items");
    renameToggle.addEventListener("click", () => {
      state.showRename = !state.showRename;
      state.renamePlan = null;
      render();
    });
    hierItems.appendChild(renameToggle);

    const shareBtn = el(doc, "button", "tnt-tt-btn", "🎁 + Share Kit");
    shareBtn.setAttribute("type", "button");
    if (pgz && typeof pgz.bindZoteroShareKitToggle === "function") {
      pgz.bindZoteroShareKitToggle(doc, shareBtn, {
        itemKey: "tnt_tag_hierarchy_outline",
        fileName: "Tag_Hierarchy_Outline.md",
        sourcePluginId: "zotero-taxonomy-notetaker@asstrole",
        sourcePluginName: "Nested Tag Tree Explorer (Zotero)",
        stageId: "l1",
        buildAssets: () => {
          const outlineMd = buildMarkdownOutline(visibleTree);
          const itemLines = matched.slice(0, 80).map(
            (it) => `- **${it.title || it.key}**${it.creators ? ` (${it.creators}${it.year ? ", " + it.year : ""})` : ""}`
          );
          const fullMd = [
            outlineMd,
            "",
            `## Matching Items (${matched.length})`,
            ...(itemLines.length ? itemLines : ["_No matching items._"]),
            "",
          ].join("\n");
          return [
            {
              id: "tnt_tag_hierarchy_outline",
              title: `Nested Tag Hierarchy (${state.totalTagNodes} tags · ${matched.length} items)`,
              fileName: "Tag_Hierarchy_Outline.md",
              ext: ".md",
              stageId: "l1",
              sourceLabel: "Nested Tag Tree Explorer",
              content: fullMd,
            },
          ];
        },
        onToggled: (loaded) => {
          state.statusMsg = loaded
            ? "Staged Tag_Hierarchy_Outline.md into Colleague Share Kit Cart."
            : "Unstaged Tag_Hierarchy_Outline.md from Colleague Share Kit Cart.";
          state.statusTone = "is-ok";
        },
      });
    }
    hierItems.appendChild(shareBtn);

    const constBtn = el(doc, "button", "tnt-tt-btn is-primary", "✨ Constellation (" + matched.length + ")");
    constBtn.setAttribute("title", "Launch Taxonomy Constellation focused on these filtered items");
    constBtn.disabled = matched.length === 0;
    constBtn.addEventListener("click", () => {
      const z = getZotero();
      const openC = z && z.TaxonomyConstellation && z.TaxonomyConstellation.api && z.TaxonomyConstellation.api.openConstellationWindow;
      if (typeof openC !== "function") {
        state.statusMsg = "Install Taxonomy Constellation to explore selected subtree items.";
        state.statusTone = "is-err";
        render();
        return;
      }
      const rawItems = matched.map((m) => z.Items.get(m.itemID)).filter(Boolean);
      openC({ scope: { kind: "items", items: rawItems, label: "Tag Subtree (" + rawItems.length + ")" }, parentWin: window });
    });
    hierItems.appendChild(constBtn);
    hierItems.appendChild(refBtn);

    hierTrack.appendChild(hierItems);
    hierTrack.appendChild(el(doc, "span", "aa-edge-track-kicker", "HIERARCHY & MATCH"));
    trackStack.appendChild(hierTrack);

    // Track 2: Cyan ITEM TYPES Filter Track
    const typeCounts = { all: tagMatched.length, article: 0, book: 0, report: 0, other: 0 };
    for (const it of tagMatched) {
      const k = classifyZoteroItemType(it);
      typeCounts[k] = (typeCounts[k] || 0) + 1;
    }
    const typeTrack = el(doc, "div", "aa-edge-track is-cyan tnt-tt-track");
    const typeItems = el(doc, "div", "aa-edge-track-items");
    const typeDefs = [
      ["all", "All (" + typeCounts.all + ")", "Show all item types matching the active tag selection"],
      ["article", "Articles & Papers (" + typeCounts.article + ")", "Journal articles, preprints, and conference papers"],
      ["book", "Books & Theses (" + typeCounts.book + ")", "Books, book chapters, dissertations, and reference entries"],
      ["report", "Reports & Web (" + typeCounts.report + ")", "Reports, manuscripts, documents, presentations, and web pages"],
      ["other", "Other (" + typeCounts.other + ")", "Audio/video, artwork, datasets, and other Zotero item types"],
    ];
    for (const [tid, tLabel, tTip] of typeDefs) {
      const isAct = state.typeFilter === tid;
      const tb = el(doc, "button", "tnt-tt-btn tnt-tt-type-btn" + (isAct ? " is-active" : ""), tLabel);
      tb.setAttribute("aria-pressed", isAct ? "true" : "false");
      tb.setAttribute("title", tTip);
      tb.addEventListener("click", () => {
        state.typeFilter = state.typeFilter === tid && tid !== "all" ? "all" : tid;
        render();
      });
      typeItems.appendChild(tb);
    }
    if (state.selectedIds.size > 0 || state.typeFilter !== "all") {
      const clr = el(doc, "button", "tnt-tt-btn", "Clear Filters");
      clr.addEventListener("click", () => {
        state.selectedIds.clear();
        state.typeFilter = "all";
        render();
      });
      typeItems.appendChild(clr);
    }
    typeTrack.appendChild(typeItems);
    typeTrack.appendChild(el(doc, "span", "aa-edge-track-kicker", "ITEM TYPES"));
    trackStack.appendChild(typeTrack);
    root.appendChild(trackStack);

    if (state.selectedIds.size > 0 || state.typeFilter !== "all") {
      const crumbs = el(doc, "div", "tnt-tt-crumbs");
      crumbs.appendChild(el(doc, "span", "tnt-tt-crumb-label", state.filterMode === "AND" ? "Filtering ALL:" : "Filtering ANY:"));
      for (const id of state.selectedIds) {
        const nd = findNodeById(state.tree, id);
        const lbl = "#" + (nd ? nd.fullPath : id);
        const chip = el(doc, "button", "tnt-tt-crumb-chip", lbl + " ×");
        chip.setAttribute("title", "Click to remove " + lbl);
        chip.addEventListener("click", () => {
          state.selectedIds.delete(id);
          render();
        });
        crumbs.appendChild(chip);
      }
      if (state.typeFilter !== "all") {
        const tChip = el(doc, "button", "tnt-tt-crumb-chip is-type", "Type: " + state.typeFilter + " ×");
        tChip.addEventListener("click", () => {
          state.typeFilter = "all";
          render();
        });
        crumbs.appendChild(tChip);
      }
      root.appendChild(crumbs);
    }

    const body = el(doc, "div", "tnt-tt-body");
    const applySplitCols = () => {
      const pct = Math.max(28, Math.min(70, Number(state.splitPct) || 44));
      body.style.gridTemplateColumns = "minmax(250px, " + pct + "fr) 7px minmax(260px, " + (100 - pct) + "fr)";
    };
    applySplitCols();

    const treePane = el(doc, "div", "tnt-tt-pane");
    const treeHead = el(doc, "div", "tnt-tt-pane-head");
    const treeHeadTop = el(doc, "div", "tnt-tt-pane-head-top");
    treeHeadTop.appendChild(el(doc, "span", "aa-engraved-section-head", "TAG HIERARCHY"));
    treeHeadTop.appendChild(el(doc, "span", "aa-lcd-readout tnt-tt-pane-lcd", visibleTree.length + " ROOTS"));
    treeHead.appendChild(treeHeadTop);
    treeHead.appendChild(el(doc, "div", "tnt-tt-pane-subkicker", "CLICK TO FILTER · SHIFT+CLICK MULTI-SELECT"));
    treePane.appendChild(treeHead);
    const treeScroll = el(doc, "div", "tnt-tt-scroll");
    if (!visibleTree.length) {
      treeScroll.appendChild(
        el(
          doc,
          "div",
          "tnt-tt-card",
          state.nestedOnly
            ? "No nested tags using '/' or '::' found yet. Switch to All (" + state.tree.length + ") or add hierarchical tags."
            : "No matching hierarchical tags found. Add tags like methods/qualitative or theory::phenomenology to items."
        )
      );
    } else {
      renderTreeNodes(doc, treeScroll, visibleTree, 0);
    }
    treePane.appendChild(treeScroll);
    body.appendChild(treePane);

    const resizer = el(doc, "div", "tnt-tt-resizer");
    resizer.setAttribute("title", "Drag to resize panes (double-click to reset)");
    resizer.addEventListener("dblclick", () => {
      state.splitPct = 44;
      applySplitCols();
    });
    resizer.addEventListener("mousedown", (ev) => {
      ev.preventDefault();
      const rect = body.getBoundingClientRect();
      if (!rect || rect.width < 200) return;
      resizer.classList.add("is-dragging");
      const onMove = (me) => {
        const rel = ((me.clientX - rect.left) / rect.width) * 100;
        state.splitPct = Math.max(28, Math.min(70, Math.round(rel)));
        applySplitCols();
      };
      const onUp = () => {
        resizer.classList.remove("is-dragging");
        doc.removeEventListener("mousemove", onMove);
        doc.removeEventListener("mouseup", onUp);
        doc.removeEventListener("pointercancel", onUp);
        window.removeEventListener("blur", onUp);
      };
      doc.addEventListener("mousemove", onMove);
      doc.addEventListener("mouseup", onUp);
      doc.addEventListener("pointercancel", onUp);
      window.addEventListener("blur", onUp);
    });
    body.appendChild(resizer);

    const itemPane = el(doc, "div", "tnt-tt-pane");
    const itemHead = el(doc, "div", "tnt-tt-pane-head");
    const itemHeadTop = el(doc, "div", "tnt-tt-pane-head-top");
    itemHeadTop.appendChild(el(doc, "span", "aa-engraved-section-head", "MATCHING ITEMS"));
    itemHeadTop.appendChild(el(doc, "span", "aa-lcd-readout tnt-tt-pane-lcd", String(matched.length)));
    itemHead.appendChild(itemHeadTop);
    itemHead.appendChild(el(doc, "div", "tnt-tt-pane-subkicker", state.selectedIds.size ? "FILTERED SUBTREE SLICE" : "SHOWING LIBRARY ITEMS"));
    itemPane.appendChild(itemHead);
    const itemScroll = el(doc, "div", "tnt-tt-scroll");
    if (!matched.length) {
      itemScroll.appendChild(el(doc, "div", "tnt-tt-card", "No items match the active " + state.filterMode + " tag and item-type selection."));
    } else {
      const badgeMap = {
        article: ["ARTICLE", "is-article"],
        book: ["BOOK / THESIS", "is-book"],
        report: ["REPORT / WEB", "is-report"],
        other: ["ITEM", "is-other"],
      };
      for (const it of matched.slice(0, 120)) {
        const tKind = classifyZoteroItemType(it);
        const [bLbl, bCls] = badgeMap[tKind] || badgeMap.other;
        const row = el(doc, "div", "tnt-tt-item-row is-type-" + tKind);
        const meta = el(doc, "div", "tnt-tt-item-main");
        const top = el(doc, "div", "tnt-tt-item-top");
        top.appendChild(el(doc, "div", "tnt-tt-card-title", it.title || it.key));
        const rightMeta = el(doc, "div", "tnt-tt-item-badges");
        rightMeta.appendChild(el(doc, "span", "tnt-tt-kind-badge " + bCls, bLbl));
        if (it.year) rightMeta.appendChild(el(doc, "span", "tnt-tt-year", String(it.year)));
        top.appendChild(rightMeta);
        meta.appendChild(top);
        if (it.creators) {
          meta.appendChild(el(doc, "div", "tnt-tt-sub", it.creators));
        }
        const tagLine = el(doc, "div", "tnt-tt-item-tags");
        for (const t of (it.tags || []).slice(0, 6)) {
          const parsed = core && core.parseTagPath ? core.parseTagPath(t) : { normalized: t };
          const tid = String(parsed.normalized || t).toLowerCase();
          const chip = el(doc, "button", "tnt-tt-tag-chip" + (state.selectedIds.has(tid) ? " is-selected" : ""), "#" + t);
          chip.addEventListener("click", (ev) => {
            ev.stopPropagation();
            if (state.selectedIds.has(tid)) state.selectedIds.delete(tid);
            else state.selectedIds.add(tid);
            render();
          });
          tagLine.appendChild(chip);
        }
        meta.appendChild(tagLine);
        row.appendChild(meta);

        const acts = el(doc, "div", "tnt-tt-item-acts");
        const revBtn = el(doc, "button", "tnt-tt-btn tnt-tt-btn-xs", "Select");
        revBtn.setAttribute("title", "Select this item in the active Zotero library pane");
        revBtn.addEventListener("click", (ev) => {
          ev.stopPropagation();
          const z = getZotero();
          try { z?.getActiveZoteroPane?.()?.selectItem?.(it.itemID); } catch (_) {}
        });
        const winBtn = el(doc, "button", "tnt-tt-btn tnt-tt-btn-xs", "⧉");
        winBtn.setAttribute("title", "Open primary PDF in a separate Zotero Reader window (keeps Tag Tree Explorer in view)");
        winBtn.addEventListener("click", (ev) => {
          ev.stopPropagation();
          openZoteroItemInNewWindow(it);
        });
        acts.appendChild(revBtn);
        acts.appendChild(winBtn);
        row.appendChild(acts);

        row.addEventListener("click", () => {
          const z = getZotero();
          try { z?.getActiveZoteroPane?.()?.selectItem?.(it.itemID); } catch (_) {}
        });
        itemScroll.appendChild(row);
      }
      if (matched.length > 120) {
        itemScroll.appendChild(el(doc, "div", "tnt-tt-sub", "Showing first 120 of " + matched.length + " matching items."));
      }
    }
    itemPane.appendChild(itemScroll);
    body.appendChild(itemPane);
    root.appendChild(body);

    if (state.showRename) {
      const ren = el(doc, "div", "tnt-tt-rename");
      const rRow = el(doc, "div", "tnt-tt-row");
      const oldIn = el(doc, "input", "tnt-tt-input");
      oldIn.setAttribute("placeholder", "Old prefix (e.g., methods/qual)");
      oldIn.value = state.oldPrefix;
      oldIn.addEventListener("input", () => { state.oldPrefix = oldIn.value; });
      const newIn = el(doc, "input", "tnt-tt-input");
      newIn.setAttribute("placeholder", "New prefix (e.g., methodology/qualitative)");
      newIn.value = state.newPrefix;
      newIn.addEventListener("input", () => { state.newPrefix = newIn.value; });
      const prevBtn = el(doc, "button", "tnt-tt-btn", "Preview Diff");
      prevBtn.addEventListener("click", previewRename);
      const applyBtn = el(doc, "button", "tnt-tt-btn is-primary", "Apply Rename");
      applyBtn.disabled = !(state.renamePlan && state.renamePlan.valid);
      applyBtn.addEventListener("click", applyRename);
      rRow.appendChild(oldIn);
      rRow.appendChild(el(doc, "span", "tnt-tt-sub", "→"));
      rRow.appendChild(newIn);
      rRow.appendChild(prevBtn);
      rRow.appendChild(applyBtn);
      ren.appendChild(rRow);
      if (state.renamePlan) {
        if (!state.renamePlan.valid) {
          ren.appendChild(el(doc, "div", "tnt-tt-status is-err", state.renamePlan.error));
        } else {
          ren.appendChild(el(
            doc,
            "div",
            "tnt-tt-status is-ok",
            "Ready: " + state.renamePlan.totalTags + " tag(s) across " + state.renamePlan.totalItems + " item assignment(s) — " +
              state.renamePlan.changes.slice(0, 4).map((c) => c.oldTag + " → " + c.newTag).join(" · ")
          ));
        }
      }
      root.appendChild(ren);
    }

    if (state.statusMsg) {
      const foot = el(doc, "div", "tnt-tt-toolbar");
      foot.appendChild(el(doc, "div", "tnt-tt-status " + state.statusTone, state.statusMsg));
      root.appendChild(foot);
    }
  }

  window.addEventListener("DOMContentLoaded", () => {
    state.theme = detectInitialTagTreeTheme();
    const pgz =
      (typeof AporiaPipelineGuideZotero !== "undefined" && AporiaPipelineGuideZotero) ||
      (getZotero() && getZotero().AporiaPipelineGuideZotero) ||
      null;
    if (pgz && typeof pgz.bindZoteroThemeWatcher === "function") {
      const cleanupTheme = pgz.bindZoteroThemeWatcher(
        document,
        (nextTh) => {
          const th = nextTh === "light" || nextTh === "dark" ? nextTh : detectInitialTagTreeTheme();
          if (th !== state.theme) {
            state.theme = th;
            render();
          }
        },
        null,
        { persistent: true }
      );
      window.addEventListener(
        "unload",
        () => {
          if (typeof cleanupTheme === "function") cleanupTheme();
        },
        { once: true }
      );
    }
    refreshFromLibrary();
  });
})();
