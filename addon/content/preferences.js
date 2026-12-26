/* Taxonomy Note-Taker — Settings pane script (runs in the pane's sandbox; window is the Settings window) */
/* global Zotero, Services, Components, window, document */
"use strict";

window.TaxonomyNotetakerPrefs = {
  PREF: "extensions.taxonomy-notetaker.",
  SLOTS: ["1", "2", "3", "4", "5", "6", "7", "8", "9", "soft"],

  init() {
    try {
      const pgz =
        window.AporiaPipelineGuideZotero ||
        (typeof AporiaPipelineGuideZotero !== "undefined" ? AporiaPipelineGuideZotero : null) ||
        (typeof Zotero !== "undefined" && Zotero ? Zotero.AporiaPipelineGuideZotero : null);
      if (pgz && typeof pgz.enhancePreferenceBrandRow === "function") {
        pgz.enhancePreferenceBrandRow(document, {
          rowSelector: ".tnt-brand-row",
          textMarkId: "tnt-pref-aa-btn",
          sealId: "tnt-pref-aa-seal",
          stageId: "l1",
          sourcePluginId: "zotero-taxonomy-notetaker@asstrole",
          sourcePluginName: "Taxonomy Note-Taker Preferences (Zotero)",
        });
      }
      this.initSuiteStrip();
      this.showDetectedLibraryID();
      this.showAiBridgeStatus();
      this.initFontSelector();
      this.initPalettePresets();
      this.initWcagAuditor();
      this.initBatchTools();

      const aaBtn = document.getElementById("tnt-pref-aa-btn");
      if (aaBtn && !aaBtn._tntBound) {
        aaBtn._tntBound = true;
        aaBtn.addEventListener("click", () => {
          const cc = Zotero.TaxonomyTriage?.api?.openCommandCenterWindow;
          if (typeof cc === "function") cc({ parentWin: window, tab: "cockpit" });
          else document.getElementById("tnt-quick-start")?.click?.();
        });
      }

      const reset = document.getElementById("tnt-reset-palette");
      if (reset && !reset._tntBound) {
        reset._tntBound = true;
        reset.addEventListener("command", () => this.resetPalette());
      }
      const cbBtn = document.getElementById("tnt-export-codebook");
      if (cbBtn && !cbBtn._tntBound) {
        cbBtn._tntBound = true;
        cbBtn.addEventListener("command", () => this.exportCodebook());
      }
      const expBtn = document.getElementById("tnt-export-palette");
      if (expBtn && !expBtn._tntBound) {
        expBtn._tntBound = true;
        expBtn.addEventListener("command", () => this.exportPalette());
      }
      const impBtn = document.getElementById("tnt-import-palette");
      if (impBtn && !impBtn._tntBound) {
        impBtn._tntBound = true;
        impBtn.addEventListener("command", () => this.importPalette());
      }
      const clearPerNote = document.getElementById("tnt-clear-per-note-fonts");
      if (clearPerNote && !clearPerNote._tntBound) {
        clearPerNote._tntBound = true;
        clearPerNote.addEventListener("command", () => {
          Zotero.TaxonomyNotetaker?.api?.clearAllPerNoteFonts?.();
          this.setBatchStatus("Cleared all per-note font overrides. All notes now follow the global Default Note Font.");
        });
      }
    } catch (e) {
      Zotero.logError(e);
    }
  },

  initPalettePresets() {
    const sel = document.getElementById("tnt-preset-select");
    const loadBtn = document.getElementById("tnt-preset-load");
    const saveBtn = document.getElementById("tnt-preset-save");
    const delBtn = document.getElementById("tnt-preset-delete");
    if (!sel || sel._tntBound) return;
    sel._tntBound = true;

    const refreshSelect = () => {
      const api = Zotero.TaxonomyNotetaker?.api;
      const presets = api?.getAllPalettePresets ? api.getAllPalettePresets() : {};
      const active = String(Zotero.Prefs.get(this.PREF + "palette.activePreset", true) || "full-9");
      while (sel.firstChild) sel.removeChild(sel.firstChild);
      for (const p of Object.values(presets)) {
        const opt = document.createElementNS("http://www.w3.org/1999/xhtml", "option");
        opt.value = p.id;
        opt.textContent = p.builtin ? p.name : `★ ${p.name}`;
        sel.appendChild(opt);
      }
      if (presets[active]) sel.value = active;
    };
    refreshSelect();

    if (loadBtn) {
      loadBtn.addEventListener("command", () => {
        const api = Zotero.TaxonomyNotetaker?.api;
        const id = sel.value;
        if (api?.loadPalettePreset?.(id)) {
          this.refreshColorInputsFromPrefs?.();
          this.setPaletteStatus?.(`Loaded palette preset "${sel.options[sel.selectedIndex]?.textContent || id}".`);
        }
      });
    }
    if (saveBtn) {
      saveBtn.addEventListener("command", () => {
        const api = Zotero.TaxonomyNotetaker?.api;
        if (!api?.saveCurrentAsPalettePreset) return;
        const input = { value: "" };
        const ok = Services.prompt.prompt(window, "Save Palette Preset", "Enter a name for this palette preset:", input, null, {});
        if (!ok || !String(input.value || "").trim()) return;
        const saved = api.saveCurrentAsPalettePreset(input.value.trim());
        refreshSelect();
        sel.value = saved.id;
        this.setPaletteStatus?.(`Saved custom palette preset "${saved.name}".`);
      });
    }
    if (delBtn) {
      delBtn.addEventListener("command", () => {
        const api = Zotero.TaxonomyNotetaker?.api;
        const id = sel.value;
        if (api?.deletePalettePreset?.(id)) {
          refreshSelect();
          this.setPaletteStatus?.("Deleted custom palette preset.");
        } else {
          this.setPaletteStatus?.("Built-in presets cannot be deleted.");
        }
      });
    }
  },

  initFontSelector() {
    const sel = document.getElementById("tnt-font-preset");
    const custom = document.getElementById("tnt-font-custom");
    if (!sel || sel._tntBound) return;
    sel._tntBound = true;

    const api = Zotero.TaxonomyNotetaker?.api;
    const curated = api?.CURATED_FONTS || [
      { label: "Zotero Default", value: "" },
      { label: "Roboto Slab", value: '"Roboto Slab", Georgia, serif' },
      { label: "Georgia", value: 'Georgia, "Liberation Serif", serif' },
    ];
    const sysFonts = api?.getSystemFonts ? api.getSystemFonts() : [];

    const addGroup = (label, items) => {
      if (!items.length) return;
      const og = document.createElementNS("http://www.w3.org/1999/xhtml", "optgroup");
      og.setAttribute("label", label);
      for (const it of items) {
        const opt = document.createElementNS("http://www.w3.org/1999/xhtml", "option");
        opt.value = it.value;
        opt.textContent = it.label;
        og.appendChild(opt);
      }
      sel.appendChild(og);
    };

    addGroup("Recommended Fonts", curated);
    const curatedLower = new Set(curated.map((c) => c.label.toLowerCase()));
    const sysItems = sysFonts
      .filter((name) => !curatedLower.has(name.toLowerCase()))
      .map((name) => ({ label: name, value: `"${name}", sans-serif` }));
    addGroup("Installed System Fonts", sysItems);

    const syncDropdownFromPref = () => {
      const val = String(Zotero.Prefs.get(this.PREF + "font.family", true) || "").trim();
      const match = [...sel.options].find((o) => o.value === val);
      if (match) {
        sel.value = val;
      } else if (!val) {
        sel.value = "";
      } else {
        let customOpt = sel.querySelector('option[data-custom="1"]');
        if (!customOpt) {
          customOpt = document.createElementNS("http://www.w3.org/1999/xhtml", "option");
          customOpt.setAttribute("data-custom", "1");
          sel.insertBefore(customOpt, sel.firstChild);
        }
        customOpt.value = val;
        customOpt.textContent = `Custom: ${val.slice(0, 32)}`;
        sel.value = val;
      }
    };
    syncDropdownFromPref();

    sel.addEventListener("change", () => {
      Zotero.Prefs.set(this.PREF + "font.family", sel.value, true);
      if (custom) custom.value = sel.value;
    });
    if (custom) {
      custom.addEventListener("change", () => syncDropdownFromPref());
    }
  },

  initBatchTools() {
    const previewBtn = document.getElementById("tnt-batch-preview");
    const applyBtn = document.getElementById("tnt-batch-apply");
    const actionSel = document.getElementById("tnt-batch-action");
    const fromPick = document.getElementById("tnt-batch-from-pick");
    const fromHex = document.getElementById("tnt-batch-from-hex");
    const toPick = document.getElementById("tnt-batch-to-pick");
    const toHex = document.getElementById("tnt-batch-to-hex");
    const colorsRow = document.getElementById("tnt-batch-colors-row");
    if (!previewBtn || previewBtn._tntBound) return;
    previewBtn._tntBound = true;

    const bindColorPair = (pick, hex) => {
      if (!pick || !hex) return;
      pick.addEventListener("input", () => {
        hex.value = pick.value.toUpperCase();
      });
      hex.addEventListener("input", () => {
        const v = hex.value.trim();
        if (/^#[0-9a-f]{6}$/i.test(v)) pick.value = v.toLowerCase();
      });
    };
    bindColorPair(fromPick, fromHex);
    bindColorPair(toPick, toHex);

    const updateColorRowVisibility = () => {
      if (!colorsRow || !actionSel) return;
      const act = actionSel.value;
      colorsRow.style.display = act === "replace" || act === "recolor_all_marks" || act === "strip_specific" ? "flex" : "none";
    };
    if (actionSel) {
      actionSel.addEventListener("change", updateColorRowVisibility);
      updateColorRowVisibility();
    }

    const collectOpts = () => ({
      scope: document.getElementById("tnt-batch-scope")?.value || "selected",
      colorAction: actionSel?.value || "none",
      fromColor: fromHex?.value || "",
      toColor: toHex?.value || "",
      stripInlineFonts: !!document.getElementById("tnt-batch-strip-fonts")?.checked,
      clearPerNoteFonts: !!document.getElementById("tnt-batch-clear-pernote")?.checked,
    });

    previewBtn.addEventListener("command", async () => {
      try {
        const api = Zotero.TaxonomyNotetaker?.api;
        if (!api?.batchPreviewNotes) return;
        const opts = collectOpts();
        if (opts.colorAction === "none" && !opts.stripInlineFonts && !opts.clearPerNoteFonts) {
          this.setBatchStatus("Choose a color action or font option above before previewing.");
          return;
        }
        this.setBatchStatus("Scanning notes…");
        const res = await api.batchPreviewNotes(opts);
        const samples = res.sampleTitles.length ? ` Sample: ${res.sampleTitles.join(" · ")}` : "";
        this.setBatchStatus(
          `Preview: scanned ${res.scannedNotes} note(s). ${res.matchedNotes} note(s) would be updated (${res.matchedChanges} style change(s)).${samples}`
        );
      } catch (e) {
        Zotero.logError(e);
        this.setBatchStatus(`Preview failed: ${e.message || e}`);
      }
    });

    if (applyBtn) {
      applyBtn.addEventListener("command", async () => {
        try {
          const api = Zotero.TaxonomyNotetaker?.api;
          if (!api?.batchPreviewNotes || !api?.batchApplyNotes) return;
          const opts = collectOpts();
          if (opts.colorAction === "none" && !opts.stripInlineFonts && !opts.clearPerNoteFonts) {
            this.setBatchStatus("Choose a color action or font option above first.");
            return;
          }
          const pre = await api.batchPreviewNotes(opts);
          if (!pre.matchedNotes) {
            this.setBatchStatus(`No matching notes found (scanned ${pre.scannedNotes} note(s)). Nothing changed.`);
            return;
          }
          const ok = Services.prompt.confirm(
            window,
            "Batch Update Library Notes",
            `Update ${pre.matchedNotes} of ${pre.scannedNotes} scanned note(s) (${pre.matchedChanges} style change(s))?\n\n` +
              "Note HTML changes will sync to your Zotero library. Continue?"
          );
          if (!ok) return;
          this.setBatchStatus("Updating notes…");
          const res = await api.batchApplyNotes(opts);
          this.setBatchStatus(
            `Done: updated ${res.updatedNotes} note(s) (${res.totalChanges} HTML change(s))` +
              (res.perNoteCleared ? " and cleared per-note font overrides." : ".")
          );
        } catch (e) {
          Zotero.logError(e);
          this.setBatchStatus(`Batch update failed: ${e.message || e}`);
        }
      });
    }
  },

  setBatchStatus(msg) {
    const el = document.getElementById("tnt-batch-status");
    if (!el) return;
    el.textContent = msg;
    el.style.display = "block";
  },

  showDetectedLibraryID() {
    const label = document.getElementById("tnt-detected-lib");
    if (!label) return;
    let text;
    try {
      const api = Zotero.TaxonomyNotetaker && Zotero.TaxonomyNotetaker.api;
      const id = api ? api.webLibraryID(Zotero.Libraries.userLibraryID) : Zotero.Users.getCurrentUserID();
      text = id ? `Detected for My Library: ${id}` : "Not detected: sign in under Settings → Sync, or enter the ID";
    } catch (e) {
      text = "Not detected";
    }
    label.setAttribute("value", text);
  },

  showAiBridgeStatus() {
    const el = document.getElementById("tnt-ai-bridge-status");
    if (!el) return;
    try {
      const bridge = Zotero.TaxonomyNotetaker?.api?.getTriageBridge?.();
      const st = bridge?.getNoteCodingStatus?.();
      if (st) {
        el.textContent = `✅ Connected to Taxonomy Triage v${st.version || "1.8.0"} (${st.provider} · ${st.model}). Selecting a paragraph in any Zotero note surfaces a frosted-glass AI Zing strip below the text without crowding your manual palette.`;
      }
    } catch (_) {}
  },

  setPaletteStatus(msg) {
    const el = document.getElementById("tnt-palette-status");
    if (!el) return;
    el.textContent = msg;
    el.style.display = "block";
  },

  async exportCodebook() {
    try {
      const api = Zotero.TaxonomyNotetaker?.api;
      if (!api?.exportTaxonomyCodebookMD) return;
      const picked = { value: 0 };
      const ok = Services.prompt.select(
        window,
        "Export Shareable Taxonomy Codebook",
        "Choose how to export your Taxonomy Codebook (human-readable table + reloadable tnt-palette-v1 block):",
        [
          "📄 Save Codebook (.md) File to Disk…",
          "📋 Copy Codebook Markdown to Clipboard",
          "📝 Save as Standalone Zotero Note (#taxonomy-codebook)",
        ],
        picked
      );
      if (!ok) return;
      const md = api.exportTaxonomyCodebookMD();
      if (picked.value === 0) {
        const path = await api.saveTextFileViaPicker(window, "Taxonomy Codebook.md", md);
        if (path) this.setPaletteStatus(`Exported Taxonomy Codebook (.md) to ${path}`);
      } else if (picked.value === 1) {
        Components.classes["@mozilla.org/widget/clipboardhelper;1"]
          .getService(Components.interfaces.nsIClipboardHelper)
          .copyString(md);
        this.setPaletteStatus("Copied Taxonomy Codebook Markdown to clipboard.");
      } else {
        const saved = await api.saveTaxonomyCodebookNote();
        this.setPaletteStatus(`Saved Taxonomy Codebook as Zotero Note (${saved.noteKey}, tagged #taxonomy-codebook).`);
      }
    } catch (e) {
      Zotero.logError(e);
      this.setPaletteStatus(`Export Codebook failed: ${e.message || e}`);
    }
  },

  exportPalette() {
    try {
      const api = Zotero.TaxonomyNotetaker?.api;
      if (!api?.exportPaletteJSON) return;
      const json = JSON.stringify(api.exportPaletteJSON(), null, 2);
      Components.classes["@mozilla.org/widget/clipboardhelper;1"]
        .getService(Components.interfaces.nsIClipboardHelper)
        .copyString(json);
      this.setPaletteStatus("Copied Taxonomy Palette JSON to clipboard — paste it into Obsidian Taxonomy Note-Taker → Import…");
    } catch (e) {
      Zotero.logError(e);
      this.setPaletteStatus(`Export failed: ${e.message || e}`);
    }
  },

  async importPalette() {
    try {
      const api = Zotero.TaxonomyNotetaker?.api;
      if (!api?.parseSharedTaxonomyInput || !api?.importPaletteJSON) return;
      const picked = { value: 0 };
      const ok = Services.prompt.select(
        window,
        "Import Shared Taxonomy (.md / Note / Pack / JSON)",
        "Choose import source (accepts Taxonomy Codebook .md, Full Methodology Pack, Batch Triage Report, Legend Table, or Palette JSON):",
        [
          "📄 Load .md or .json File from Disk…",
          "📝 Load Saved Zotero Note (#taxonomy-codebook / #triage-report / #methodology-pack)…",
          "📋 Paste Markdown or JSON Text…",
        ],
        picked
      );
      if (!ok) return;

      let rawText = "";
      if (picked.value === 0) {
        const fileRes = await api.loadTextFileViaPicker(window);
        if (!fileRes) return;
        rawText = fileRes.text;
      } else if (picked.value === 1) {
        const notes = await api.listSavedCodebookNotes();
        if (!notes.length) {
          this.setPaletteStatus("No saved Zotero notes tagged #taxonomy-codebook, #methodology-pack, or #triage-report found.");
          return;
        }
        const nPick = { value: 0 };
        const nOk = Services.prompt.select(
          window,
          "Load Saved Taxonomy Note",
          "Choose a saved Zotero Note to import palette slots from:",
          notes.map((n) => n.label),
          nPick
        );
        if (!nOk || !notes[nPick.value]) return;
        rawText = notes[nPick.value].html;
      } else {
        const input = { value: "" };
        const pOk = Services.prompt.prompt(
          window,
          "Import Shared Taxonomy (.md / Pack / JSON)",
          "Paste Taxonomy Codebook Markdown, Full Methodology Pack, Legend Table, or Palette JSON:",
          input,
          null,
          {}
        );
        if (!pOk || !input.value.trim()) return;
        rawText = input.value.trim();
      }

      const parsed = api.parseSharedTaxonomyInput(rawText);
      const confirmed = Services.prompt.confirm(
        window,
        "Confirm Shared Taxonomy Import",
        `Parsed ${parsed.slotCount} color slot(s) from ${parsed.sourceKind}:\n\n${parsed.previewLines.join("\n")}\n\nOverwrite your active palette slots with these definitions?`
      );
      if (!confirmed) return;
      api.importPaletteJSON(parsed.payload);
      this.setPaletteStatus(`Imported ${parsed.slotCount} taxonomy color slot(s) from ${parsed.sourceKind}. Re-open Settings if color inputs do not refresh immediately.`);
    } catch (e) {
      Zotero.logError(e);
      this.setPaletteStatus(`Import failed: ${e.message || e}`);
    }
  },

  initWcagAuditor() {
    const fixDarkBtn = document.getElementById("tnt-wcag-fix-dark");
    const fixLightBtn = document.getElementById("tnt-wcag-fix-light");
    if (!fixDarkBtn || fixDarkBtn._tntBound) return;
    fixDarkBtn._tntBound = true;

    for (const s of this.SLOTS) {
      const col = document.getElementById(`tnt-color-${s}`);
      if (col && !col._tntWcagBound) {
        col._tntWcagBound = true;
        col.addEventListener("input", () => this.refreshWcagBadges(s, col.value));
        col.addEventListener("change", () => this.refreshWcagBadges());
      }
      const cb = document.getElementById(`tnt-show-${s}`);
      if (cb && !cb._tntWcagBound) {
        cb._tntWcagBound = true;
        cb.addEventListener("command", () => setTimeout(() => this.refreshWcagBadges(), 20));
      }
    }

    const applyAutoFix = (bgHex, label) => {
      const api = Zotero.TaxonomyNotetaker?.api;
      if (!api?.suggestAccessibleHex) return;
      let fixed = 0;
      for (const s of this.SLOTS) {
        if (Zotero.Prefs.get(`${this.PREF}color.${s}.enabled`, true) === false) continue;
        const cur = String(Zotero.Prefs.get(`${this.PREF}color.${s}.hex`, true) || "");
        const next = api.suggestAccessibleHex(cur, bgHex, 4.5);
        if (next && next.toUpperCase() !== cur.toUpperCase()) {
          Zotero.Prefs.set(`${this.PREF}color.${s}.hex`, next, true);
          fixed++;
        }
      }
      this.refreshColorInputsFromPrefs();
      this.refreshWcagBadges();
      this.setPaletteStatus(
        fixed > 0
          ? `Adjusted ${fixed} active slot(s) to meet WCAG 2.1 AA (≥ 4.5:1) on ${label} background.`
          : `All active slots already pass WCAG 2.1 AA (≥ 4.5:1) on ${label} background.`
      );
    };

    fixDarkBtn.addEventListener("command", () => applyAutoFix("#1E1E1E", "Dark"));
    if (fixLightBtn) fixLightBtn.addEventListener("command", () => applyAutoFix("#FFFFFF", "Light"));
    this.refreshWcagBadges();
  },

  refreshWcagBadges(overrideSlot = null, overrideHex = null) {
    const api = Zotero.TaxonomyNotetaker?.api;
    const core = api?.NotetakerCore;
    if (!core?.auditSlotContrast) return;
    const NS = "http://www.w3.org/1999/xhtml";
    const bgAlpha = String(Zotero.Prefs.get(`${this.PREF}background.alpha`, true) || "80");
    let enabled = 0;
    let dPass = 0;
    let lPass = 0;
    for (const s of this.SLOTS) {
      const cell = document.getElementById(`tnt-wcag-${s}`);
      const isOn = Zotero.Prefs.get(`${this.PREF}color.${s}.enabled`, true) !== false;
      const hex = overrideSlot === s && overrideHex
        ? overrideHex
        : String(Zotero.Prefs.get(`${this.PREF}color.${s}.hex`, true) || "#FFD400");
      const res = core.auditSlotContrast({ num: s, hex, enabled: isOn }, { backgroundAlpha: bgAlpha });
      if (isOn) {
        enabled++;
        if (res.darkText.passAA) dPass++;
        if (res.lightText.passAA) lPass++;
      }
      if (!cell) continue;
      while (cell.firstChild) cell.removeChild(cell.firstChild);
      const mkPill = (icon, info) => {
        const sp = document.createElementNS(NS, "span");
        const cls = info.passAA ? "is-pass" : info.ratio >= 3.0 ? "is-warn" : "is-fail";
        sp.className = `tnt-wcag-pill ${cls}`;
        sp.textContent = `${icon} ${info.ratio.toFixed(1)} ${info.grade}`;
        sp.title = `${icon === "🌙" ? "Dark" : "Light"} text ${info.ratio.toFixed(2)}:1 (${info.grade})`;
        return sp;
      };
      cell.appendChild(mkPill("🌙", res.darkText));
      cell.appendChild(mkPill("☀", res.lightText));
    }
    const sum = document.getElementById("tnt-wcag-summary");
    if (sum) {
      sum.textContent = `WCAG 2.1 AA (${enabled} active): Dark text ${dPass}/${enabled} · Light text ${lPass}/${enabled}`;
    }
  },

  refreshColorInputsFromPrefs() {
    for (const s of this.SLOTS) {
      const cb = document.getElementById(`tnt-show-${s}`);
      if (cb) cb.checked = Zotero.Prefs.get(`${this.PREF}color.${s}.enabled`, true) !== false;
      const col = document.getElementById(`tnt-color-${s}`);
      const hex = String(Zotero.Prefs.get(`${this.PREF}color.${s}.hex`, true) || "");
      if (col && /^#[0-9a-f]{6}$/i.test(hex)) col.value = hex.toLowerCase();
      for (const el of document.querySelectorAll(`[preference="${this.PREF}color.${s}.name"]`)) {
        el.value = String(Zotero.Prefs.get(`${this.PREF}color.${s}.name`, true) || "");
      }
      for (const el of document.querySelectorAll(`[preference="${this.PREF}color.${s}.label"]`)) {
        el.value = String(Zotero.Prefs.get(`${this.PREF}color.${s}.label`, true) || "");
      }
    }
    this.refreshWcagBadges?.();
  },

  resetPalette() {
    for (const s of this.SLOTS) {
      for (const f of ["enabled", "hex", "name", "label"]) {
        Zotero.Prefs.clear(`${this.PREF}color.${s}.${f}`, true);
      }
    }
    Zotero.Prefs.clear(`${this.PREF}background.alpha`, true);
    Zotero.Prefs.clear(`${this.PREF}underline.thickness`, true);
    this.refreshWcagBadges?.();
    this.setPaletteStatus("Palette reset to defaults.");
  },

  initSuiteStrip() {
    const NS = "http://www.w3.org/1999/xhtml";
    const api = Zotero.TaxonomyNotetaker?.api;
    const strip = document.getElementById("tnt-suite-strip");
    const badgesEl = document.getElementById("tnt-suite-badges");
    const byokEl = document.getElementById("tnt-suite-byok");
    const atelierRow = document.getElementById("tnt-atelier-pref-row");
    const statusEl = document.getElementById("tnt-suite-status");

    const setSuiteMsg = (msg) => {
      if (!statusEl) return;
      statusEl.textContent = msg;
      statusEl.style.display = msg ? "block" : "none";
    };

    const refreshSuiteUI = () => {
      const st = api?.getSuiteHealthStatus ? api.getSuiteHealthStatus() : null;
      if (badgesEl && st) {
        while (badgesEl.firstChild) badgesEl.removeChild(badgesEl.firstChild);
        for (const c of st.companions) {
          const sp = document.createElementNS(NS, "span");
          sp.className = "tnt-suite-pill" + (c.active ? " is-on" : "");
          sp.textContent = `${c.active ? "🟢" : "⚪"} ${c.label}${c.version ? ` v${c.version}` : ""}`;
          sp.title = c.tooltip || "";
          badgesEl.appendChild(sp);
        }
      }
      if (byokEl && st) {
        byokEl.textContent = `🔑 Shared AI Provider: ${st.providerSummary}${st.atelierUnlocked ? " · 🎨 4 Atelier Collector Themes Unlocked" : ""}`;
      }
      if (atelierRow) {
        atelierRow.hidden = !(st && st.atelierUnlocked);
      }
    };
    refreshSuiteUI();

    const sparkle = document.getElementById("tnt-suite-sparkle");
    if (sparkle && !sparkle._tntBound) {
      sparkle._tntBound = true;
      sparkle.addEventListener("click", () => {
        if (api?.recordSparkleClick?.()) {
          if (strip) {
            strip.classList.remove("is-shimmer");
            void strip.offsetWidth;
            strip.classList.add("is-shimmer");
            setTimeout(() => strip.classList.remove("is-shimmer"), 1550);
          }
          refreshSuiteUI();
          setSuiteMsg("✨ Epoché! Unlocked all 4 Atelier Collector Visual Book Themes across Zotero Note-Taker & Taxonomy Triage.");
        }
      });
    }

    const playBtn = document.getElementById("tnt-launch-playground");
    if (playBtn && !playBtn._tntBound) {
      playBtn._tntBound = true;
      playBtn.addEventListener("command", async () => {
        try {
          const res = await api?.launchLivePlaygroundNote?.(window);
          if (res) {
            setSuiteMsg(`🧪 Created & selected "${res.title}" (${res.key}) in Zotero — select text inside it to test Alt+1..9, ✨ Zing, or 📊 Summary Card!`);
          }
        } catch (e) {
          Zotero.logError(e);
          setSuiteMsg(`Playground creation failed: ${e.message || e}`);
        }
      });
    }

    const qsBtn = document.getElementById("tnt-quick-start");
    if (qsBtn && !qsBtn._tntBound) {
      qsBtn._tntBound = true;
      qsBtn.addEventListener("command", () => {
        const pgz = window.AporiaPipelineGuideZotero;
        if (pgz && typeof pgz.openStudioGuideDialog === "function") {
          pgz.openStudioGuideDialog(document, "taxonomy-notetaker", {
            actions: [
              {
                label: "🧪 Try 60-Second Live Playground",
                accent: true,
                closeOnClick: true,
                onClick: () => {
                  api?.launchLivePlaygroundNote?.(window).then((res) => {
                    if (res) setSuiteMsg(`🧪 Opened 60-Second Live Playground Note (${res.key}).`);
                  });
                },
              },
            ],
          });
          return;
        }
        const launchNow = Services.prompt.confirm(
          window,
          "Taxonomy Note-Taker — 60-Second Quick Start (v1.16.0)",
          "Create and open the interactive CC-BY 60-Second Live Playground Note right now?"
        );
        if (launchNow) {
          api?.launchLivePlaygroundNote?.(window).then((res) => {
            if (res) setSuiteMsg(`🧪 Opened 60-Second Live Playground Note (${res.key}).`);
          });
        }
      });
    }

    const syncBtn = document.getElementById("tnt-sync-suite-palette");
    if (syncBtn && !syncBtn._tntBound) {
      syncBtn._tntBound = true;
      syncBtn.addEventListener("command", () => {
        const ok = api?.syncPaletteAcrossSuite?.();
        refreshSuiteUI();
        setSuiteMsg(
          ok
            ? "✅ Synced live 9-slot Note-Taker palette immediately to Taxonomy Triage."
            : "Saved Note-Taker palette. Install/enable Taxonomy Triage to share your live palette across AI PDF & Note Triage."
        );
      });
    }

    const showAtelierCb = document.getElementById("tnt-show-atelier");
    if (showAtelierCb && !showAtelierCb._tntBound) {
      showAtelierCb._tntBound = true;
      showAtelierCb.addEventListener("command", () => {
        setTimeout(() => {
          const val = Zotero.Prefs.get(this.PREF + "atelier.showThemes", true) !== false;
          try {
            Zotero.Prefs.set("extensions.taxonomy-triage.atelier.showThemes", val, true);
          } catch (_) {}
        }, 20);
      });
    }

    // Visual Child-Note Template Studio controls (v1.16.0)
    const presetSel = document.getElementById("tnt-summary-template-preset");
    const synthCb = document.getElementById("tnt-summary-include-synthesis");
    const resyncCb = document.getElementById("tnt-summary-surgical-resync");
    const prevBox = document.getElementById("tnt-template-preview-box");
    const updateTemplatePreview = () => {
      if (!prevBox) return;
      const pid = String((presetSel && presetSel.value) || Zotero.Prefs.get(this.PREF + "summary.templatePreset", true) || "preset_asstrole_suite");
      const incSynth = synthCb ? Boolean(synthCb.checked) : Zotero.Prefs.get(this.PREF + "summary.includeSynthesisZone", true) !== false;
      const doResync = resyncCb ? Boolean(resyncCb.checked) : Zotero.Prefs.get(this.PREF + "summary.surgicalResync", true) !== false;
      const tpl = api?.TemplateCore?.getTemplateById ? api.TemplateCore.getTemplateById(null, pid) : null;
      const name = (tpl && tpl.name) || pid;
      prevBox.textContent =
        `Active Preset: ${name} (${pid})\n` +
        `Synthesis Prose Zone: ${incSynth ? "Enabled (## Synthesis & Notes preserved above sync block)" : "Disabled"}\n` +
        `Surgical Re-Sync: ${doResync ? "Armed (<div data-tnt-sync-zone=\"1\"> only)" : "Create new note each time"}`;
    };
    if (presetSel && !presetSel._tntBound) {
      presetSel._tntBound = true;
      const curPreset = String(Zotero.Prefs.get(this.PREF + "summary.templatePreset", true) || "preset_asstrole_suite");
      if (api?.TemplateCore?.BUILTIN_IMPORT_PRESETS && Array.isArray(api.TemplateCore.BUILTIN_IMPORT_PRESETS)) {
        while (presetSel.firstChild) presetSel.removeChild(presetSel.firstChild);
        for (const p of api.TemplateCore.BUILTIN_IMPORT_PRESETS) {
          const opt = document.createElementNS("http://www.w3.org/1999/xhtml", "option");
          opt.value = p.id;
          opt.textContent = p.name || p.id;
          presetSel.appendChild(opt);
        }
      }
      presetSel.value = curPreset;
      presetSel.addEventListener("change", () => {
        Zotero.Prefs.set(this.PREF + "summary.templatePreset", presetSel.value, true);
        updateTemplatePreview();
      });
    }
    if (synthCb && !synthCb._tntBound) {
      synthCb._tntBound = true;
      synthCb.checked = Zotero.Prefs.get(this.PREF + "summary.includeSynthesisZone", true) !== false;
      synthCb.addEventListener("change", () => {
        Zotero.Prefs.set(this.PREF + "summary.includeSynthesisZone", Boolean(synthCb.checked), true);
        updateTemplatePreview();
      });
    }
    if (resyncCb && !resyncCb._tntBound) {
      resyncCb._tntBound = true;
      resyncCb.checked = Zotero.Prefs.get(this.PREF + "summary.surgicalResync", true) !== false;
      resyncCb.addEventListener("change", () => {
        Zotero.Prefs.set(this.PREF + "summary.surgicalResync", Boolean(resyncCb.checked), true);
        updateTemplatePreview();
      });
    }
    updateTemplatePreview();
  },
};
