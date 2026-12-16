/* Taxonomy Note-Taker — Interactive Taxonomy Digest Window */
/* global window, document */
"use strict";

window.TaxonomyNotetakerDigest = (function () {
  const NS = "http://www.w3.org/1999/xhtml";

  let io = null;
  let sourceMode = "note";
  let activeGroupId = "all";
  let query = "";
  let focusedIdx = -1;
  let currentFiltered = [];
  let statusTimer = null;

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
      if (
        q &&
        !String(it.text || "").toLowerCase().includes(q) &&
        !String(it.comment || "").toLowerCase().includes(q) &&
        !String(it.name || "").toLowerCase().includes(q) &&
        !String(it.label || "").toLowerCase().includes(q)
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
      const b = document.createElementNS(NS, "button");
      b.type = "button";
      b.className = "tnt-dig-pill" + (sourceMode === mode ? " is-active" : "");
      b.textContent = label;
      b.addEventListener("click", () => {
        sourceMode = mode;
        activeGroupId = "all";
        focusedIdx = -1;
        renderSources();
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
      const b = document.createElementNS(NS, "button");
      b.type = "button";
      b.className = "tnt-dig-pill" + (activeGroupId === id ? " is-active" : "");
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

  function jumpToItem(it) {
    if (!it || !io) return;
    if (typeof io.onJumpToItem === "function") {
      try {
        io.onJumpToItem(it, sourceMode);
      } catch (e) {
        showStatus(`Jump failed: ${e.message || e}`, true);
      }
    }
  }

  function copySingleItem(it) {
    if (!it || !io) return;
    const linkPart = it.linkUrl ? ` ([p. ${it.pageDisplay || "PDF"}](${it.linkUrl}))` : "";
    const quoteText = `"${it.text}"${linkPart}`;
    if (typeof io.onCopyText === "function") {
      io.onCopyText(quoteText);
      showStatus("Copied quote + link to clipboard.");
    }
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
      const badge = document.createElementNS(NS, "span");
      badge.className = "tnt-dig-badge";
      badge.textContent = `${modeLbl} · ${locLbl}`;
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
    const noteCount = Array.isArray(io.noteItems) ? io.noteItems.length : 0;
    const pdfCount = Array.isArray(io.pdfItems) ? io.pdfItems.length : 0;
    sourceMode = io.initialSource || (noteCount ? "note" : pdfCount ? "pdf" : "note");

    const heading = el("tnt-dig-heading");
    if (heading) {
      heading.textContent = io.title ? `📊 Taxonomy Digest — ${io.title}` : "📊 Interactive Taxonomy Digest";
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
        copySingleItem(currentFiltered[focusedIdx]);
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
    renderPills();
    renderList();
  }

  return {
    init,
    getState: () => ({
      sourceMode,
      activeGroupId,
      query,
      total: activeItems().length,
      filtered: currentFiltered.length,
      focusedIdx,
    }),
  };
})();
