/* Taxonomy Note-Taker — Settings pane script (runs in the pane's sandbox; window is the Settings window) */
/* global Zotero, window, document */
"use strict";

window.TaxonomyNotetakerPrefs = {
  PREF: "extensions.taxonomy-notetaker.",
  SLOTS: ["1", "2", "3", "4", "5", "6", "7", "8", "9", "soft"],

  init() {
    try {
      this.showDetectedLibraryID();
      const reset = document.getElementById("tnt-reset-palette");
      if (reset && !reset._tntBound) {
        reset._tntBound = true;
        reset.addEventListener("command", () => this.resetPalette());
      }
    } catch (e) {
      Zotero.logError(e);
    }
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

  resetPalette() {
    for (const s of this.SLOTS) {
      for (const f of ["hex", "name", "label"]) {
        Zotero.Prefs.clear(`${this.PREF}color.${s}.${f}`, true);
      }
    }
    Zotero.Prefs.clear(`${this.PREF}background.alpha`, true);
  },
};
