/* Taxonomy Note-Taker — Interactive Taxonomy Digest Window */
/* global window, document, Zotero, Services, Components, DOMParser, AporiaPipelineGuideZotero */
"use strict";

window.TaxonomyNotetakerDigest = (function () {
  const NS = "http://www.w3.org/1999/xhtml";

  let io = null;
  let sourceMode = "note";
  let activeGroupId = "all";
  let originFilter = "all"; // "all" | "manual" | "ai"
  let query = "";
  let focusedIdx = -1;
  let currentFiltered = [];
  let statusTimer = null;
  let showGuide = false;

  function isAiDigestItem(it) {
    if (!it) return false;
    if (it.isAi) return true;
    return /^\[AI\]/i.test(String(it.comment || "").trim());
  }

  function el(id) {
    return document.getElementById(id);
  }

  function showStatus(msg, isError = false) {
    const node = el("tnt-dig-status");
    if (!node) return;
    if (statusTimer) window.clearTimeout(statusTimer);
    if (!msg) {
      node.hidden = true;
      node.textContent = "";
      return;
    }
    node.hidden = false;
    node.className = "tnt-dig-status" + (isError ? " is-error" : "");
    node.textContent = String(msg);
    statusTimer = window.setTimeout(() => {
      node.hidden = true;
    }, 3600);
  }

  function activeItems() {
    if (!io) return [];
    if (sourceMode === "pdf") return Array.isArray(io.pdfItems) ? io.pdfItems : [];
    return Array.isArray(io.noteItems) ? io.noteItems : [];
  }

  function getFiltered() {
    const q = query.trim().toLowerCase();
    return activeItems().filter((it) => {
      if (activeGroupId !== "all" && it.groupId !== activeGroupId) return false;
      if (originFilter === "ai" && !isAiDigestItem(it)) return false;
      if (originFilter === "manual" && isAiDigestItem(it)) return false;
      if (
        q &&
        !String(it.text || "").toLowerCase().includes(q) &&
        !String(it.comment || "").toLowerCase().includes(q) &&
        !String(it.name || "").toLowerCase().includes(q) &&
        !String(it.label || "").toLowerCase().includes(q) &&
        !String(it.sourceAuthorYear || "").toLowerCase().includes(q) &&
        !String(it.citekey || "").toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }

  function buildCounts() {
    const counts = new Map();
    for (const it of activeItems()) {
      if (!counts.has(it.groupId)) {
        counts.set(it.groupId, {
          groupId: it.groupId,
          slotKey: it.slotKey || "",
          name: it.name || "Category",
          label: it.label || "",
          hex: it.hex || "#888888",
          count: 0,
        });
      }
      counts.get(it.groupId).count++;
    }
    return counts;
  }

  function renderOrigins() {
    const wrap = el("tnt-dig-origins");
    if (!wrap) return;
    while (wrap.firstChild) wrap.removeChild(wrap.firstChild);
    const all = activeItems();
    const aiCount = all.filter((it) => isAiDigestItem(it)).length;
    const manualCount = all.length - aiCount;
    const mk = (id, label, tip) => {
      const isActive = originFilter === id;
      const b = document.createElementNS(NS, "button");
      b.type = "button";
      b.className = "tnt-dig-pill" + (isActive ? " is-active" : "");
      b.setAttribute("aria-pressed", isActive ? "true" : "false");
      b.textContent = label;
      b.title = tip;
      b.addEventListener("click", () => {
        originFilter = id;
        focusedIdx = -1;
        renderOrigins();
        renderList();
      });
      wrap.appendChild(b);
    };
    mk("all", `Origin: All (${all.length})`, "Show both manual and [AI] first-pass passages");
    mk("manual", `Manual (${manualCount})`, "Show human-verified / manual passages only");
    mk("ai", `[AI] (${aiCount})`, "Show [AI] first-pass triage highlights only");
  }

  function renderSources() {
    const wrap = el("tnt-dig-sources");
    if (!wrap) return;
    const noteCount = Array.isArray(io?.noteItems) ? io.noteItems.length : 0;
    const pdfCount = Array.isArray(io?.pdfItems) ? io.pdfItems.length : 0;
    if (!noteCount || !pdfCount) {
      wrap.hidden = true;
      return;
    }
    wrap.hidden = false;
    while (wrap.firstChild) wrap.removeChild(wrap.firstChild);

    const mkSrc = (mode, label) => {
      const isActive = sourceMode === mode;
      const b = document.createElementNS(NS, "button");
      b.type = "button";
      b.className = "tnt-dig-pill" + (isActive ? " is-active" : "");
      b.setAttribute("aria-pressed", isActive ? "true" : "false");
      b.textContent = label;
      b.addEventListener("click", () => {
        sourceMode = mode;
        activeGroupId = "all";
        focusedIdx = -1;
        renderSources();
        renderOrigins();
        renderPills();
        renderList();
      });
      wrap.appendChild(b);
    };
    mkSrc("note", `📝 Note Passages (${noteCount})`);
    mkSrc("pdf", `📄 PDF Annotations (${pdfCount})`);
  }

  function renderPills() {
    const wrap = el("tnt-dig-pills");
    if (!wrap) return;
    while (wrap.firstChild) wrap.removeChild(wrap.firstChild);
    const all = activeItems();
    const counts = buildCounts();

    const mkPill = (id, label, title, hex, slotKey) => {
      const isActive = activeGroupId === id;
      const b = document.createElementNS(NS, "button");
      b.type = "button";
      b.className = "tnt-dig-pill" + (isActive ? " is-active" : "");
      b.setAttribute("aria-pressed", isActive ? "true" : "false");
      if (slotKey) b.dataset.slotKey = slotKey;
      if (hex) {
        const dot = document.createElementNS(NS, "span");
        dot.className = "tnt-dig-dot";
        dot.style.backgroundColor = hex;
        b.appendChild(dot);
        b.style.borderLeftColor = hex;
      }
      const span = document.createElementNS(NS, "span");
      span.textContent = label;
      b.appendChild(span);
      if (title) b.title = title;
      b.addEventListener("click", () => {
        activeGroupId = activeGroupId === id && id !== "all" ? "all" : id;
        focusedIdx = -1;
        renderPills();
        renderList();
      });
      wrap.appendChild(b);
    };

    mkPill("all", `All (${all.length})`, "Show all coded passages (Key: 0)", "", "0");
    for (const b of counts.values()) {
      const keyHint = b.slotKey && /^[1-9]$/.test(b.slotKey) ? ` (Key: ${b.slotKey})` : "";
      mkPill(b.groupId, `${b.name} (${b.count})`, `${b.label || b.name}${keyHint}`, b.hex, b.slotKey);
    }
  }

  function focusRowAt(idx) {
    if (!currentFiltered.length) {
      focusedIdx = -1;
      return;
    }
    focusedIdx = Math.max(0, Math.min(currentFiltered.length - 1, idx));
    const listWrap = el("tnt-dig-list");
    if (!listWrap) return;
    const nodes = listWrap.querySelectorAll(".tnt-dig-item");
    nodes.forEach((n, i) => {
      n.classList.toggle("is-focused", i === focusedIdx);
      if (i === focusedIdx) {
        try {
          n.scrollIntoView({ block: "nearest" });
        } catch (_) {}
      }
    });
  }

  function jumpToItem(it, openInWindow = false) {
    if (!it || !io) return;
    if (typeof io.onJumpToItem === "function") {
      try {
        io.onJumpToItem(it, sourceMode, { openInWindow: Boolean(openInWindow) });
      } catch (e) {
        showStatus(`Jump failed: ${e.message || e}`, true);
      }
    }
  }

  function formatItemCite(it, fmt) {
    if (!it) return "";
    if (io && typeof io.onFormatCitation === "function") {
      try {
        return io.onFormatCitation(it, fmt);
      } catch (_) {}
    }
    const ck = String(it.citekey || "").replace(/^@/, "").trim();
    const pg = it.pageDisplay ? String(it.pageDisplay).trim() : "";
    if (fmt === "pandoc") {
      return ck ? `[@${ck}${pg ? `, p. ${pg}` : ""}]` : `"${it.text}"${pg ? ` (p. ${pg})` : ""}`;
    }
    if (fmt === "latex") {
      return ck ? `\\cite${pg ? `[p.~${pg}]` : ""}{${ck}}` : `"${it.text}"`;
    }
    const ay = it.sourceAuthorYear ? `${it.sourceAuthorYear}${pg ? `, p. ${pg}` : ""}` : (pg ? `p. ${pg}` : "PDF");
    const linkPart = it.linkUrl ? ` ([${ay}](${it.linkUrl}))` : (ay ? ` (${ay})` : "");
    return `"${it.text}"${linkPart}`;
  }

  function copySingleItem(it, fmt = "apa-zlink") {
    if (!it || !io) return;
    const out = formatItemCite(it, fmt);
    if (typeof io.onCopyText === "function") {
      io.onCopyText(out);
      const lbl = fmt === "pandoc" ? "Pandoc [@key, p. X]" : fmt === "latex" ? "LaTeX \\cite" : "Quote + Z-Link";
      showStatus(`Copied ${lbl} to clipboard.`);
    }
  }

  function showHoverContextPreview(it) {
    const prev = el("tnt-dig-preview");
    if (!prev) return;
    if (!it) {
      prev.hidden = true;
      prev.textContent = "";
      return;
    }
    const headParts = [];
    if (it.sourceAuthorYear) headParts.push(it.sourceAuthorYear);
    if (it.citekey) headParts.push("@" + String(it.citekey).replace(/^@/, ""));
    if (it.pageDisplay) headParts.push("Page " + it.pageDisplay);
    if (isAiDigestItem(it)) headParts.push("[AI] First-Pass");
    const snippet = it.pageContextText || it.text || "";
    prev.hidden = false;
    prev.textContent = (headParts.length ? headParts.join(" · ") + " — " : "") + String(snippet).slice(0, 260);
  }

  function renderList() {
    const wrap = el("tnt-dig-list");
    const countEl = el("tnt-dig-count");
    if (!wrap) return;
    while (wrap.firstChild) wrap.removeChild(wrap.firstChild);

    currentFiltered = getFiltered();
    if (countEl) {
      countEl.textContent = `${currentFiltered.length} of ${activeItems().length} passage${activeItems().length === 1 ? "" : "s"}`;
    }

    if (!currentFiltered.length) {
      const empty = document.createElementNS(NS, "div");
      empty.className = "tnt-dig-empty";
      empty.textContent = "No color-coded passages match the current filter.";
      wrap.appendChild(empty);
      focusedIdx = -1;
      return;
    }

    currentFiltered.forEach((it, idx) => {
      const row = document.createElementNS(NS, "div");
      row.className = "tnt-dig-item" + (idx === focusedIdx ? " is-focused" : "");
      row.style.borderLeftColor = it.hex || "#888888";
      row.setAttribute("role", "option");

      const meta = document.createElementNS(NS, "div");
      meta.className = "tnt-dig-meta";

      const cat = document.createElementNS(NS, "span");
      cat.className = "tnt-dig-cat";
      const dot = document.createElementNS(NS, "span");
      dot.className = "tnt-dig-dot";
      dot.style.backgroundColor = it.hex || "#888888";
      cat.appendChild(dot);
      const nameSpan = document.createElementNS(NS, "span");
      nameSpan.textContent = it.name || "Category";
      cat.appendChild(nameSpan);
      meta.appendChild(cat);

      const modeLbl =
        it.kind === "highlight"
          ? "Highlight"
          : it.kind === "underline"
          ? "Underline"
          : it.kind === "note"
          ? "Note"
          : it.kind === "image"
          ? "Image"
          : "Text";
      const locLbl = it.pageDisplay ? `p. ${it.pageDisplay}` : sourceMode === "pdf" ? "PDF" : "Note";
      const srcPrefix = it.sourceAuthorYear ? `${it.sourceAuthorYear} · ` : "";
      const originTag = isAiDigestItem(it) ? " · [AI]" : "";
      const badge = document.createElementNS(NS, "span");
      badge.className = "tnt-dig-badge";
      badge.textContent = `${srcPrefix}${modeLbl} · ${locLbl}${originTag}`;
      meta.appendChild(badge);
      row.appendChild(meta);

      const txt = document.createElementNS(NS, "div");
      txt.className = "tnt-dig-text";
      txt.textContent = it.text || "";
      row.appendChild(txt);

      if (it.comment) {
        const cm = document.createElementNS(NS, "div");
        cm.className = "tnt-dig-comment";
        cm.textContent = `Note: ${it.comment}`;
        row.appendChild(cm);
      }

      const citeRow = document.createElementNS(NS, "div");
      citeRow.className = "tnt-dig-cite-row";
      if (it.citekey) {
        const ckLcd = document.createElementNS(NS, "span");
        ckLcd.className = "tnt-dig-cite-pill is-lcd-readonly";
        ckLcd.textContent = "@" + String(it.citekey).replace(/^@/, "");
        citeRow.appendChild(ckLcd);
      }
      for (const [fmtId, fmtLbl, fmtTip] of [
        ["apa-zlink", "Z-Link", "Copy quote + clickable zotero://open-pdf/ link (Key: c)"],
        ["pandoc", "[@key]", "Copy Pandoc citation [@citekey, p. X] (Key: p)"],
        ["latex", "\\cite", "Copy LaTeX citation \\cite[p.~X]{citekey}"],
      ]) {
        const cb = document.createElementNS(NS, "button");
        cb.type = "button";
        cb.className = "tnt-dig-cite-pill";
        cb.textContent = fmtLbl;
        cb.title = fmtTip;
        cb.addEventListener("click", (ev) => {
          ev.stopPropagation();
          copySingleItem(it, fmtId);
        });
        citeRow.appendChild(cb);
      }
      const openLbl = sourceMode === "pdf" ? (it.pageDisplay ? `Open PDF p. ${it.pageDisplay}` : "Open PDF") : "Open Note";
      const openBtn = document.createElementNS(NS, "button");
      openBtn.type = "button";
      openBtn.className = "tnt-dig-open-btn";
      openBtn.textContent = openLbl;
      openBtn.title = sourceMode === "pdf" ? "Open annotation in Zotero Reader" : "Focus passage in Zotero Note";
      openBtn.addEventListener("click", (ev) => {
        ev.stopPropagation();
        jumpToItem(it, false);
      });
      citeRow.appendChild(openBtn);
      const pgz = window.AporiaPipelineGuideZotero || null;
      if (pgz && typeof pgz.pairZoteroButtonWithPopout === "function") {
        const cluster = pgz.pairZoteroButtonWithPopout(document, openBtn, () => jumpToItem(it, true), {
          title: sourceMode === "pdf"
            ? "Open annotation in a standalone Zotero Reader window"
            : "Open note in a standalone Zotero Note Editor window",
        });
        if (cluster) cluster.addEventListener("click", (ev) => ev.stopPropagation());
      }
      row.appendChild(citeRow);

      row.addEventListener("mouseenter", () => showHoverContextPreview(it));
      row.addEventListener("mouseleave", () => showHoverContextPreview(null));

      row.addEventListener("click", () => {
        focusedIdx = idx;
        focusRowAt(idx);
        jumpToItem(it);
      });

      wrap.appendChild(row);
    });
  }

  function init() {
    io = window.arguments && window.arguments[0] ? window.arguments[0] : {};
    const pgzInit =
      window.AporiaPipelineGuideZotero ||
      (window.opener && window.opener.AporiaPipelineGuideZotero) ||
      (typeof AporiaPipelineGuideZotero !== "undefined" ? AporiaPipelineGuideZotero : null);
    const applyDigestTheme = (forcedTheme) => {
      if (!document.documentElement) return;
      let th = forcedTheme === "light" || forcedTheme === "dark" ? forcedTheme : "dark";
      if (forcedTheme !== "light" && forcedTheme !== "dark") {
        try {
          if (pgzInit && typeof pgzInit.detectTheme === "function") {
            th = pgzInit.detectTheme(document);
          } else if (window.matchMedia && window.matchMedia("(prefers-color-scheme: light)").matches) {
            th = "light";
          }
        } catch (_) {}
      }
      document.documentElement.setAttribute("data-theme", th);
      document.documentElement.style.colorScheme = th;
    };
    applyDigestTheme();
    if (pgzInit && typeof pgzInit.bindZoteroThemeWatcher === "function") {
      const cleanupTheme = pgzInit.bindZoteroThemeWatcher(
        document,
        (nextTh) => applyDigestTheme(nextTh),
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
    const noteCount = Array.isArray(io.noteItems) ? io.noteItems.length : 0;
    const pdfCount = Array.isArray(io.pdfItems) ? io.pdfItems.length : 0;
    sourceMode = io.initialSource || (noteCount ? "note" : pdfCount ? "pdf" : "note");

    const heading = el("tnt-dig-heading");
    if (heading) {
      heading.textContent = "Taxonomy Digest";
      let stackEl = null;
      if (window.AporiaPipelineGuideZotero) {
        const pgz = window.AporiaPipelineGuideZotero;
        if (typeof pgz.recordZoteroWorkspaceNav === "function") {
          pgz.recordZoteroWorkspaceNav(document, "digest", () => {
            try {
              const z = window.opener && window.opener.Zotero ? window.opener.Zotero : null;
              z?.TaxonomyNotetaker?.api?.openDigestForCollectionOrLibrary?.(null, { win: window.opener || window });
            } catch (_) {}
          });
        }
        if (typeof pgz.stackWorkspaceTitleAndStagePill === "function") {
          stackEl = pgz.stackWorkspaceTitleAndStagePill(document, heading, "l1", {
            tone: "notetaker",
            selfTarget: "taxonomy-notetaker",
            showWorkspaceRow: true,
          });
        } else if (heading.parentNode && !heading.parentNode.querySelector(".aa-stage-pill")) {
          pgz.appendStagePill(document, heading.parentNode, "l1");
        }
      }
      if (io.title) {
        const subHost = stackEl || heading.parentNode;
        if (subHost) {
          let subEl = subHost.querySelector(".tnt-dig-scope-sub");
          if (!subEl) {
            subEl = document.createElementNS(NS, "div");
            subEl.className = "tnt-dig-scope-sub aa-uhead-byline";
            subHost.appendChild(subEl);
          }
          subEl.textContent = String(io.title);
          subEl.title = String(io.title);
        }
      }
    }

    const openAporiaFromDigest = () => {
      if (io && typeof io.onOpenAporia === "function") io.onOpenAporia(window);
    };
    el("tnt-dig-aa-btn")?.addEventListener("click", openAporiaFromDigest);
    el("tnt-dig-aa-seal")?.addEventListener("click", openAporiaFromDigest);

    const headRight = el("tnt-dig-head-right");
    const aaBtn = el("tnt-dig-aa-btn") || el("tnt-dig-aa-seal");
    const guideBox = el("tnt-dig-guide");
    const renderGuidePanel = () => {
      if (!guideBox) return;
      guideBox.hidden = !showGuide;
      while (guideBox.firstChild) guideBox.removeChild(guideBox.firstChild);
      if (!showGuide) return;
      const tips = [
        ["1 · SLOT & ORIGIN FILTERS", "Keys 1–9, 0 & Manual/[AI]", "Press 1–9 to isolate any color slot (0 resets), or toggle Origin pills to separate human-verified passages from [AI] triage highlights."],
        ["2 · KEYBOARD CITATIONS", "j/k Move · Enter Jump · c/p Cite", "Navigate rows with j/k, press Enter to open the exact PDF page or note in Zotero, c for APA Z-Link, or p for Pandoc [@citekey, p. X]."],
        ["3 · SYNTHESIS & BOARDS", "Markdown, Notes & Visual Board", "Export your filtered slice to clipboard Markdown, a grouped Zotero Summary Note, or an offline SVG Visual Summary Board."],
      ];
      for (const [k, t, b] of tips) {
        const card = document.createElementNS(NS, "div");
        card.className = "tnt-dig-help-card";
        const kicker = document.createElementNS(NS, "div");
        kicker.className = "tnt-dig-help-kicker";
        kicker.textContent = k;
        const strong = document.createElementNS(NS, "strong");
        strong.textContent = t;
        const body = document.createElementNS(NS, "div");
        body.className = "tnt-dig-help-body";
        body.textContent = b;
        card.appendChild(kicker);
        card.appendChild(strong);
        card.appendChild(body);
        guideBox.appendChild(card);
      }
    };

    if (headRight && window.AporiaPipelineGuideZotero) {
      const pgz = window.AporiaPipelineGuideZotero;
      const anchor = aaBtn && aaBtn.parentNode === headRight ? aaBtn : headRight.firstChild;
      const docOpts = {
        stageId: "l1",
        sourcePluginId: "zotero-taxonomy-notetaker@asstrole",
        sourcePluginName: "Taxonomy Note-Taker (Zotero)",
        activeTab: "digest",
      };
      if (typeof pgz.createBetaBadge === "function" && !headRight.querySelector(".aa-beta-badge")) {
        headRight.insertBefore(pgz.createBetaBadge(document, docOpts), anchor);
      }
      if (typeof pgz.createDoctorIconButton === "function" && !headRight.querySelector(".aa-doctor-icon-btn")) {
        headRight.insertBefore(pgz.createDoctorIconButton(document, docOpts), anchor);
      }
      if (typeof pgz.createGuideIconButton === "function" && !headRight.querySelector(".aa-guide-icon-btn")) {
        const guideBtn = pgz.createGuideIconButton(document, {
          active: showGuide,
          title: "Open Interactive Taxonomy Digest — 4-Tab Visual Guide",
          onClick: () => {
            if (typeof pgz.openStudioGuideDialog === "function") {
              pgz.openStudioGuideDialog(document, "taxonomy-digest");
              return;
            }
            showGuide = !showGuide;
            guideBtn.classList.toggle("is-active", showGuide);
            renderGuidePanel();
          },
        });
        headRight.insertBefore(guideBtn, anchor);
      }
      if (typeof pgz.bindF4DoctorShortcut === "function") {
        pgz.bindF4DoctorShortcut(document, docOpts);
      }
    }

    const searchInp = el("tnt-dig-search");
    if (searchInp) {
      searchInp.addEventListener("input", () => {
        query = searchInp.value || "";
        focusedIdx = -1;
        renderList();
      });
    }
    el("tnt-dig-clear-q")?.addEventListener("click", () => {
      query = "";
      if (searchInp) {
        searchInp.value = "";
        searchInp.focus();
      }
      focusedIdx = -1;
      renderList();
    });

    el("tnt-dig-copy-md")?.addEventListener("click", () => {
      if (!currentFiltered.length) return showStatus("No passages to copy.", true);
      if (typeof io.onCopyMarkdown === "function") {
        io.onCopyMarkdown(currentFiltered, sourceMode);
        showStatus(`Copied ${currentFiltered.length} filtered passage(s) as Markdown.`);
      }
    });

    el("tnt-dig-create-note")?.addEventListener("click", async () => {
      if (!currentFiltered.length) return showStatus("No passages to save.", true);
      if (typeof io.onCreateSummaryNote === "function") {
        try {
          const ok = await io.onCreateSummaryNote(currentFiltered, sourceMode);
          if (ok) showStatus(`Created Summary Note with ${currentFiltered.length} passage(s).`);
        } catch (e) {
          showStatus(`Failed creating note: ${e.message || e}`, true);
        }
      }
    });

    el("tnt-dig-visual-board")?.addEventListener("click", async () => {
      if (!currentFiltered.length) return showStatus("No passages for Visual Board.", true);
      if (typeof io.onExportVisualBoard === "function") {
        try {
          const msg = await io.onExportVisualBoard(currentFiltered, sourceMode);
          showStatus(msg || "Generated Offline Visual Board.");
        } catch (e) {
          showStatus(`Visual Board failed: ${e.message || e}`, true);
        }
      }
    });

    const shareBtn = el("tnt-dig-share-kit");
    const pgzShare =
      (typeof AporiaPipelineGuideZotero !== "undefined" && AporiaPipelineGuideZotero) ||
      window.AporiaPipelineGuideZotero ||
      (window.opener && window.opener.AporiaPipelineGuideZotero) ||
      null;
    if (shareBtn && pgzShare && typeof pgzShare.bindZoteroShareKitToggle === "function") {
      const rawSlug = String((io && io.title) || "Selection")
        .replace(/[^a-zA-Z0-9._-]+/g, "_")
        .replace(/^_+|_+$/g, "")
        .slice(0, 56) || "Selection";
      const shareId = `tnt_digest_${rawSlug}`;
      const shareFileName = `NoteTaker_Digest_${rawSlug}.md`;
      pgzShare.bindZoteroShareKitToggle(document, shareBtn, {
        itemKey: shareId,
        fileName: shareFileName,
        sourcePluginId: "zotero-taxonomy-notetaker@asstrole",
        sourcePluginName: "Taxonomy Note-Taker (Zotero)",
        stageId: "l1",
        buildAssets: () => {
          const list = currentFiltered.length ? currentFiltered : activeItems();
          if (!list.length) {
            showStatus("No passages to stage into Share Kit.", true);
            return [];
          }
          const mdLines = [
            `# Taxonomy Note-Taker Digest — ${(io && io.title) || sourceMode || "Selection"}`,
            "",
            ...list.map(
              (p) =>
                `- **[${p.name || p.slotKey || p.slot || "Category"}]** ${p.text || ""}${
                  p.citekey ? ` (\`@${String(p.citekey).replace(/^@/, "")}\`)` : ""
                }${p.pageDisplay ? ` (p. ${p.pageDisplay})` : ""}`
            ),
            "",
          ];
          return [
            {
              id: shareId,
              title: `Taxonomy Note-Taker Digest (${list.length} passages)`,
              fileName: shareFileName,
              ext: ".md",
              stageId: "l1",
              sourceLabel: "Taxonomy Note-Taker",
              content: mdLines.join("\n"),
            },
          ];
        },
        onToggled: (loaded) => {
          if (loaded) {
            const cnt = currentFiltered.length || activeItems().length;
            showStatus(`Staged ${cnt} passage(s) into Colleague Share Kit Cart.`);
          } else {
            showStatus("Unstaged Taxonomy Digest from Colleague Share Kit Cart.");
          }
        },
      });
    } else if (shareBtn) {
      shareBtn.addEventListener("click", async () => {
        if (!currentFiltered.length) return showStatus("No passages to stage into Share Kit.", true);
        if (typeof io.onStageShareKit === "function") {
          try {
            const msg = await io.onStageShareKit(currentFiltered, sourceMode, window);
            showStatus(msg || `Staged ${currentFiltered.length} passage(s) into Colleague Share Kit Cart.`);
          } catch (e) {
            showStatus(`Share Kit staging failed: ${e.message || e}`, true);
          }
        }
      });
    }

    el("tnt-dig-close")?.addEventListener("click", () => window.close());

    // Keyboard-only digest navigation: j/k navigate, 1..9 toggle slot, 0 reset all, Enter jump, c copy, Esc close
    window.addEventListener("keydown", (ev) => {
      if (ev.key === "Escape") {
        ev.preventDefault();
        window.close();
        return;
      }
      const inInput =
        document.activeElement &&
        (document.activeElement.tagName === "INPUT" || document.activeElement.tagName === "TEXTAREA");
      if (inInput) {
        if (ev.key === "ArrowDown" || (ev.key === "Enter" && currentFiltered.length)) {
          ev.preventDefault();
          searchInp?.blur();
          focusRowAt(focusedIdx < 0 ? 0 : focusedIdx);
        }
        return;
      }
      if (ev.ctrlKey || ev.metaKey || ev.altKey) return;

      if (ev.key === "j" || ev.key === "ArrowDown") {
        ev.preventDefault();
        focusRowAt(focusedIdx < 0 ? 0 : focusedIdx + 1);
      } else if (ev.key === "k" || ev.key === "ArrowUp") {
        ev.preventDefault();
        focusRowAt(focusedIdx <= 0 ? 0 : focusedIdx - 1);
      } else if (ev.key === "Enter" && focusedIdx >= 0 && currentFiltered[focusedIdx]) {
        ev.preventDefault();
        jumpToItem(currentFiltered[focusedIdx]);
      } else if (ev.key === "c" && focusedIdx >= 0 && currentFiltered[focusedIdx]) {
        ev.preventDefault();
        copySingleItem(currentFiltered[focusedIdx], "apa-zlink");
      } else if (ev.key === "p" && focusedIdx >= 0 && currentFiltered[focusedIdx]) {
        ev.preventDefault();
        copySingleItem(currentFiltered[focusedIdx], "pandoc");
      } else if (ev.key === "/") {
        ev.preventDefault();
        searchInp?.focus();
      } else if (ev.key === "0") {
        ev.preventDefault();
        activeGroupId = "all";
        focusedIdx = -1;
        renderPills();
        renderList();
      } else if (/^[1-9]$/.test(ev.key)) {
        const counts = buildCounts();
        for (const b of counts.values()) {
          if (b.slotKey === ev.key) {
            ev.preventDefault();
            activeGroupId = activeGroupId === b.groupId ? "all" : b.groupId;
            focusedIdx = -1;
            renderPills();
            renderList();
            break;
          }
        }
      }
    });

    renderSources();
    renderOrigins();
    renderPills();
    renderList();
  }

  return {
    init,
    getState: () => ({
      sourceMode,
      activeGroupId,
      originFilter,
      query,
      total: activeItems().length,
      filtered: currentFiltered.length,
      focusedIdx,
    }),
  };
})();
