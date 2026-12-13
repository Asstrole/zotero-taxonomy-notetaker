/* Taxonomy Note-Taker — Settings pane script (runs in the pane's sandbox; window is the Settings window) */
/* global Zotero, Services, Components, window, document */
"use strict";

window.TaxonomyNotetakerPrefs = {
  PREF: "extensions.taxonomy-notetaker.",
  SLOTS: ["1", "2", "3", "4", "5", "6", "7", "8", "9", "soft"],

  init() {
    try {
      this.showDetectedLibraryID();
      this.initFontSelector();
      this.initBatchTools();

      const reset = document.getElementById("tnt-reset-palette");
      if (reset && !reset._tntBound) {
        reset._tntBound = true;
        reset.addEventListener("command", () => this.resetPalette());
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
      colorsRow.style.display = act === "replace" || act === "strip_specific" ? "flex" : "none";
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

  setPaletteStatus(msg) {
    const el = document.getElementById("tnt-palette-status");
    if (!el) return;
    el.textContent = msg;
    el.style.display = "block";
  },

  exportPalette() {
    try {
      const api = Zotero.TaxonomyNotetaker?.api;
      if (!api?.exportPaletteJSON) return;
      const json = JSON.stringify(api.exportPaletteJSON(), null, 2);
      Components.classes["@mozilla.org/widget/clipboardhelper;1"]
        .getService(Components.interfaces.nsIClipboardHelper)
        .copyString(json);
      this.setPaletteStatus("Copied Taxonomy Palette JSON to clipboard — paste it into Obsidian Taxonomy Note-Taker → Import JSON…");
    } catch (e) {
      Zotero.logError(e);
      this.setPaletteStatus(`Export failed: ${e.message || e}`);
    }
  },

  importPalette() {
    try {
      const api = Zotero.TaxonomyNotetaker?.api;
      if (!api?.importPaletteJSON) return;
      const input = { value: "" };
      const ok = Services.prompt.prompt(
        window,
        "Import Taxonomy Palette JSON",
        "Paste a Taxonomy Note-Taker palette JSON exported from Obsidian or Zotero:",
        input,
        null,
        {}
      );
      if (!ok || !input.value.trim()) return;
      const parsed = JSON.parse(input.value.trim());
      api.importPaletteJSON(parsed);
      this.setPaletteStatus("Imported Taxonomy Palette JSON. Re-open Settings if color inputs do not refresh immediately.");
    } catch (e) {
      Zotero.logError(e);
      this.setPaletteStatus(`Import failed (invalid JSON): ${e.message || e}`);
    }
  },

  resetPalette() {
    for (const s of this.SLOTS) {
      for (const f of ["enabled", "hex", "name", "label"]) {
        Zotero.Prefs.clear(`${this.PREF}color.${s}.${f}`, true);
      }
    }
    Zotero.Prefs.clear(`${this.PREF}background.alpha`, true);
    Zotero.Prefs.clear(`${this.PREF}underline.thickness`, true);
    this.setPaletteStatus("Palette reset to defaults.");
  },
};
