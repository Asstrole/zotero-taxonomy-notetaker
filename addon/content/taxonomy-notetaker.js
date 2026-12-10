/* Taxonomy Note-Taker for Zotero 7+
 *
 * - Softer default prose color inside every note editor (item pane, context pane, separate windows)
 * - Alt+1..9 / Alt+Shift+1..7 / Alt+Shift+8 / Alt+0 semantic text colors & highlights
 * - Floating quick-swatch bar above text selections
 * - Taxonomy section in the note editor right-click menu
 * - "Open in Obsidian" toolbar button (ZotFlow) and PDF reader annotation menu items
 *
 * Colors are applied through the note editor's own ProseMirror text-color / highlight-color plugins
 * (the same code path as the toolbar "A" button), so undo/redo, saving and sync work natively.
 *
 * License: MIT
 */
/* global Zotero, Services, Components, rootURI, addonID, addonVersion */
"use strict";

(function () {
  const { classes: Cc, interfaces: Ci, utils: Cu } = Components;

  const PREF = "extensions.taxonomy-notetaker.";
  const NS = "tnt"; // CSS / DOM id namespace
  const STYLE_ID = `${NS}-style`;
  const BAR_ID = `${NS}-bar`;
  const BTN_ID = `${NS}-obsidian-btn`;
  const MENU_CLASS = `${NS}-menu`;
  const HEX_RE = /^#[0-9a-f]{6}$/i;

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

  function slotInfo(slot) {
    const d = SLOT_DEFAULTS[slot];
    return {
      slot,
      hex: validHex(getPref(`color.${slot}.hex`), d[0]),
      name: String(getPref(`color.${slot}.name`) || d[1]),
      label: String(getPref(`color.${slot}.label`) || d[2]),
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

  function dotDataURI(hex, ring) {
    const svg =
      `<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 16 16">` +
      (ring
        ? `<circle cx="8" cy="8" r="5.5" fill="${hex}" fill-opacity="0.5" stroke="${hex}" stroke-width="1.5"/>`
        : `<circle cx="8" cy="8" r="6" fill="${hex}" stroke="#000" stroke-opacity="0.35" stroke-width="1"/>`) +
      `</svg>`;
    return "data:image/svg+xml," + encodeURIComponent(svg);
  }

  function shortcutFor(kind, slot) {
    if (kind === "text") return slot === "soft" ? "Alt+Shift+8" : `Alt+${slot}`;
    if (kind === "bg" && BG_SHORTCUT_SLOTS.includes(slot) && getPref("shortcuts.background")) {
      return `Alt+Shift+${slot}`;
    }
    return "";
  }

  // ── state ──────────────────────────────────────────────────────────────────
  const attached = new Map(); // instanceID -> { editor, cleanup }
  const popupOwner = new WeakMap(); // XUL menupopup -> latest EditorInstance
  const popupListeners = []; // [popup, handler]
  const prefObservers = [];
  let origRegister = null;
  let patchedRegister = null;
  let alive = false;
  let readerHandler = null;
  let prefPaneID = null;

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

  /**
   * Apply (or remove, when color is null) a text-color / background-color mark to the
   * current selection using the editor's native plugin; fall back to a raw ProseMirror
   * transaction if the plugin API is unavailable in this Zotero build.
   */
  function applyMark(editor, kind, color) {
    if (!canEdit(editor)) return false;
    const core = getCore(editor);
    const plugin = kind === "text" ? core.pluginState?.textColor : core.pluginState?.highlightColor;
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
      const type = state.schema.marks[kind === "text" ? "textColor" : "backgroundColor"];
      if (!type) return false;
      let tr = state.tr;
      const { from, to, empty } = state.selection;
      const mk = () => type.create(Cu.cloneInto({ color }, win));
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
    if (action.clear === "all") {
      applyMark(editor, "text", null);
      applyMark(editor, "bg", null);
    } else if (action.clear === "bg") {
      applyMark(editor, "bg", null);
    } else if (action.clear === "text") {
      applyMark(editor, "text", null);
    } else {
      const { hex } = slotInfo(action.slot);
      applyMark(editor, action.kind, action.kind === "bg" ? bgColor(hex) : hex);
    }
  }

  // ── CSS injected into the note-editor iframe ───────────────────────────────
  function buildCSS() {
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
    const bar = `
#${BAR_ID} {
  position: fixed; z-index: 2147483000; display: none; align-items: center; gap: 4px;
  padding: 4px 7px; border-radius: 999px; user-select: none; -moz-user-select: none;
  background: rgba(250, 250, 252, 0.97); border: 1px solid rgba(0, 0, 0, 0.14);
  box-shadow: 0 4px 16px rgba(0, 0, 0, 0.18); font: 11px/1 system-ui, sans-serif;
}
#${BAR_ID}.${NS}-visible { display: inline-flex; }
#${BAR_ID} .${NS}-dot {
  width: 18px; height: 18px; border-radius: 50%; padding: 0; margin: 0; cursor: pointer;
  border: 1px solid rgba(0, 0, 0, 0.30); display: inline-flex; align-items: center; justify-content: center;
  font: 600 9px/1 system-ui, sans-serif; transition: transform 0.08s ease;
}
#${BAR_ID} .${NS}-dot:hover { transform: scale(1.18); }
#${BAR_ID} .${NS}-dot.${NS}-bgmode { border-width: 2px; }
#${BAR_ID} .${NS}-sep { width: 1px; height: 16px; background: rgba(0, 0, 0, 0.15); margin: 0 2px; }
#${BAR_ID} .${NS}-tool {
  height: 20px; min-width: 20px; padding: 0 4px; border-radius: 10px; border: 1px solid transparent;
  background: transparent; cursor: pointer; font: 600 11px/1 system-ui, sans-serif; color: #333;
}
#${BAR_ID} .${NS}-tool:hover { background: rgba(0, 0, 0, 0.08); }
@media (prefers-color-scheme: dark) {
  #${BAR_ID} { background: rgba(30, 32, 38, 0.97); border-color: #484c58; box-shadow: 0 6px 20px rgba(0, 0, 0, 0.55); }
  #${BAR_ID} .${NS}-dot { border-color: rgba(255, 255, 255, 0.28); }
  #${BAR_ID} .${NS}-sep { background: rgba(255, 255, 255, 0.18); }
  #${BAR_ID} .${NS}-tool { color: #e2e4e9; }
  #${BAR_ID} .${NS}-tool:hover { background: rgba(255, 255, 255, 0.10); }
}
#${BTN_ID} { width: auto; min-width: 28px; padding: 0 6px; gap: 4px; font-size: 12px; white-space: nowrap; color: var(--fill-primary); }
#${BTN_ID}.${NS}-icon-only { padding: 0; width: 28px; }
`;
    return prose + bar;
  }

  function injectCSS(doc) {
    if (isDead(doc) || !doc.head) return;
    let style = doc.getElementById(STYLE_ID);
    if (!style) {
      style = doc.createElement("style");
      style.id = STYLE_ID;
      doc.head.appendChild(style);
    }
    style.textContent = buildCSS();
  }

  // ── floating quick-swatch bar ──────────────────────────────────────────────
  function createBar(editor, win, doc) {
    const bar = doc.createElement("div");
    bar.id = BAR_ID;
    bar.setAttribute("role", "toolbar");
    bar.setAttribute("aria-label", "Taxonomy colors");

    const stop = (e) => {
      e.preventDefault();
      e.stopPropagation();
    };
    bar.addEventListener("mousedown", stop, true);
    bar.addEventListener("mouseup", (e) => e.stopPropagation(), true);

    const render = () => {
      while (bar.firstChild) bar.firstChild.remove();
      const mode = getPref("bar.mode") === "background" ? "bg" : "text";
      const showDigits = !!getPref("bar.showDigits");

      const toggle = doc.createElement("button");
      toggle.className = `${NS}-tool`;
      toggle.textContent = mode === "bg" ? "🖍" : "A";
      toggle.title =
        mode === "bg"
          ? "Mode: background highlight (click to switch to text color)"
          : "Mode: text color (click to switch to background highlight)";
      toggle.addEventListener("click", (e) => {
        stop(e);
        setPref("bar.mode", mode === "bg" ? "text" : "background");
        render();
      });
      bar.appendChild(toggle);

      const slots = mode === "text" ? [...NUMERIC_SLOTS, "soft"] : NUMERIC_SLOTS;
      for (const s of slots) {
        if (s === "soft") {
          const sep = doc.createElement("span");
          sep.className = `${NS}-sep`;
          bar.appendChild(sep);
        }
        const info = slotInfo(s);
        const dot = doc.createElement("button");
        dot.className = `${NS}-dot` + (mode === "bg" ? ` ${NS}-bgmode` : "");
        if (mode === "bg") {
          dot.style.background = bgColor(info.hex);
          dot.style.borderColor = info.hex;
        } else {
          dot.style.background = info.hex;
        }
        if (showDigits && s !== "soft") {
          dot.textContent = s;
          dot.style.color = luminance(info.hex) > 0.45 ? "#1b1b1b" : "#ffffff";
        }
        const sc = shortcutFor(mode, s);
        dot.title = `${info.name} — ${info.label}${sc ? `  (${sc})` : ""}`;
        dot.setAttribute("aria-label", dot.title);
        dot.addEventListener("click", (e) => {
          stop(e);
          runAction(editor, { kind: mode, slot: s });
          scheduleUpdate();
        });
        bar.appendChild(dot);
      }

      const sep2 = doc.createElement("span");
      sep2.className = `${NS}-sep`;
      bar.appendChild(sep2);
      const clear = doc.createElement("button");
      clear.className = `${NS}-tool`;
      clear.textContent = "🧹";
      clear.title = "Clear text color and highlight  (Alt+0)";
      clear.addEventListener("click", (e) => {
        stop(e);
        runAction(editor, { clear: "all" });
        scheduleUpdate();
      });
      bar.appendChild(clear);
    };

    let mouseDown = false;
    let raf = 0;
    let rendered = false;
    const hide = () => bar.classList.remove(`${NS}-visible`);

    const update = () => {
      raf = 0;
      try {
        if (isDead(win) || !getPref("bar.enabled") || !canEdit(editor)) return hide();
        if (mouseDown) return;
        const sel = win.getSelection();
        if (!sel || sel.isCollapsed || !sel.rangeCount) return hide();
        const pm = doc.querySelector(".primary-editor");
        if (!pm || !pm.contains(sel.anchorNode) || !pm.contains(sel.focusNode)) return hide();
        const minChars = Math.max(1, parseInt(getPref("bar.minChars"), 10) || 2);
        if (sel.toString().trim().length < minChars) return hide();

        if (!rendered) {
          render();
          rendered = true;
        }
        const range = sel.getRangeAt(0);
        const rects = range.getClientRects();
        const whole = range.getBoundingClientRect();
        const first = rects.length ? rects[0] : whole;
        bar.classList.add(`${NS}-visible`);
        const bw = bar.offsetWidth;
        const bh = bar.offsetHeight;
        const core = doc.querySelector(".editor-core");
        const minTop = core ? core.getBoundingClientRect().top + 2 : 2;
        let top = first.top - bh - 8;
        if (top < minTop) top = whole.bottom + 8;
        if (top + bh > win.innerHeight - 2) top = Math.max(minTop, win.innerHeight - bh - 2);
        const cx = rects.length > 1 ? first.left + Math.min(first.width, 240) / 2 : whole.left + whole.width / 2;
        const left = Math.min(Math.max(4, cx - bw / 2), Math.max(4, win.innerWidth - bw - 4));
        bar.style.top = `${Math.round(top)}px`;
        bar.style.left = `${Math.round(left)}px`;
      } catch (e) {
        hide();
      }
    };
    const scheduleUpdate = () => {
      if (!raf && !isDead(win)) raf = win.requestAnimationFrame(update);
    };

    const listeners = [
      [doc, "selectionchange", scheduleUpdate, false],
      [doc, "mousedown", (e) => {
        if (!bar.contains(e.target)) {
          mouseDown = true;
          hide();
        }
      }, true],
      [doc, "mouseup", () => {
        mouseDown = false;
        scheduleUpdate();
      }, true],
      [doc, "scroll", scheduleUpdate, true],
      [win, "resize", scheduleUpdate, false],
      [win, "blur", hide, false],
    ];
    for (const [t, type, fn, cap] of listeners) t.addEventListener(type, fn, cap);

    const prefObs = Zotero.Prefs.registerObserver(PREF + "bar.mode", () => {
      rendered = false;
      if (bar.classList.contains(`${NS}-visible`)) {
        render();
        rendered = true;
      }
    }, true);

    doc.body.appendChild(bar);
    return {
      invalidate() {
        rendered = false;
        hide();
      },
      destroy() {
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
      },
    };
  }

  // ── keyboard shortcuts ─────────────────────────────────────────────────────
  function shortcutAction(e) {
    if (!e.altKey || e.ctrlKey || e.metaKey) return null;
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

  function launch(url) {
    log("launch", url);
    try {
      Zotero.launchURL(url);
      return;
    } catch (e) {
      log("Zotero.launchURL failed, retrying via external protocol service:", e);
    }
    Cc["@mozilla.org/uriloader/external-protocol-service;1"]
      .getService(Ci.nsIExternalProtocolService)
      .loadURI(Services.io.newURI(url), Services.scriptSecurityManager.getSystemPrincipal());
  }

  function toast(win, headline, body, ms = 3500) {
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

  function missingLibraryIDMessage(win) {
    toast(
      win,
      "Taxonomy Note-Taker: library ID unknown",
      "ZotFlow needs your zotero.org user ID. Sign in to Zotero sync, or enter the ID in Settings → Taxonomy Note-Taker.",
      7000
    );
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
        Zotero.Sync.Runner.sync({ libraries: [libraryID], background: true }),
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
    try {
      await flushEditor(editor);
      const item = editor._item;
      if (!item || !item.id || !item.key) {
        toast(win, "Taxonomy Note-Taker", "Type something first so the note is saved.");
        return;
      }
      const lib = webLibraryID(item.libraryID);
      if (!lib) return missingLibraryIDMessage(win);
      const vault = getVault(win);
      toast(win, "🚀 Opening note in Obsidian", vault ? `Vault: ${vault}` : "", 2500);
      await quickSync(item.libraryID);
      launch(obsidianURL("zotflow", { type: "open-item-note", libraryID: lib, key: item.key }, vault));
    } catch (e) {
      logError(e);
      toast(win, "Taxonomy Note-Taker", `Could not open Obsidian: ${e.message || e}`, 6000);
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

      if (mode === "both" || mode === "note") {
        let noteURL = null;
        const citekey = getCitekey(parent);
        if (getPref("reader.noteTarget") !== "zotflow" && citekey) {
          const file = String(getPref("reader.notePathTemplate") || "@{citekey}").replace(/\{citekey\}/g, citekey);
          noteURL = obsidianURL("open", { file }, vault);
        } else if (parent && lib) {
          noteURL = obsidianURL("zotflow", { type: "open-note", libraryID: lib, key: parent.key }, vault);
        }
        if (noteURL) urls.push(noteURL);
        else if (mode === "note") {
          toast(win, "Taxonomy Note-Taker", "No citation key or parent item found for this PDF.");
          return;
        }
      }
      if (mode === "both" || mode === "region") {
        if (!lib) return missingLibraryIDMessage(win);
        const navigation = annotationKey ? JSON.stringify({ annotationID: annotationKey }) : undefined;
        urls.push(obsidianURL("zotflow", { type: "open-attachment", libraryID: lib, key: att.key, navigation }, vault));
      }
      if (!urls.length) return;
      await quickSync(att.libraryID);
      const delay = Math.max(0, parseInt(getPref("reader.secondLaunchDelayMs"), 10) || 900);
      for (let i = 0; i < urls.length; i++) {
        if (i) await Zotero.Promise.delay(delay);
        launch(urls[i]);
      }
    } catch (e) {
      logError(e);
      toast(win, "Taxonomy Note-Taker", `Could not open Obsidian: ${e.message || e}`, 6000);
    }
  }

  function registerReaderMenu() {
    if (!Zotero.Reader?.registerEventListener) return;
    readerHandler = (event) => {
      try {
        if (!getPref("reader.enabled")) return;
        const { reader, params, append } = event;
        const key = params?.currentID || params?.ids?.[0];
        append({
          label: "🚀 Open in Obsidian (Note + PDF Region)",
          onCommand: () => openReaderTarget(reader, key, "both"),
        });
        if (getPref("reader.extraItems")) {
          append({ label: "📄 Open PDF Region in Obsidian", onCommand: () => openReaderTarget(reader, key, "region") });
          append({ label: "📝 Open Literature Note in Obsidian", onCommand: () => openReaderTarget(reader, key, "note") });
        }
      } catch (e) {
        logError(e);
      }
    };
    Zotero.Reader.registerEventListener("createAnnotationContextMenu", readerHandler, addonID);
  }

  // ── note editor toolbar button ─────────────────────────────────────────────
  function syncToolbarButton(editor, doc) {
    if (isDead(doc)) return;
    const existing = doc.getElementById(BTN_ID);
    if (!getPref("obsidian.toolbarButton") || editor._disableUI) {
      if (existing) existing.remove();
      return;
    }
    const withLabel = !!getPref("obsidian.toolbarButtonLabel");
    if (existing) {
      const wantText = withLabel ? "🚀 Obsidian" : "🚀";
      if (existing.textContent !== wantText) {
        existing.textContent = wantText;
        existing.classList.toggle(`${NS}-icon-only`, !withLabel);
      }
      return;
    }
    const end = doc.querySelector(".toolbar .end");
    if (!end) return;
    const btn = doc.createElement("button");
    btn.id = BTN_ID;
    btn.className = "toolbar-button" + (withLabel ? "" : ` ${NS}-icon-only`);
    btn.textContent = withLabel ? "🚀 Obsidian" : "🚀";
    btn.title = "Open in Obsidian (saves the note, then opens it via ZotFlow)";
    btn.setAttribute("aria-label", "Open in Obsidian");
    btn.addEventListener("mousedown", (e) => e.preventDefault());
    btn.addEventListener("click", (e) => {
      e.preventDefault();
      e.stopPropagation();
      openNoteInObsidian(editor);
    });
    end.insertBefore(btn, end.firstChild);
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

    if (editable) {
      for (const kind of ["text", "bg"]) {
        const menu = doc.createXULElement("menu");
        menu.setAttribute("label", kind === "text" ? "🎨 Taxonomy Text Color" : "🖍️ Taxonomy Background");
        const mp = doc.createXULElement("menupopup");
        const slots = kind === "text" ? [...NUMERIC_SLOTS, "soft"] : NUMERIC_SLOTS;
        for (const s of slots) {
          const info = slotInfo(s);
          if (s === "soft") mp.appendChild(doc.createXULElement("menuseparator"));
          mp.appendChild(
            item(
              `${info.name} — ${info.label}`,
              shortcutFor(kind, s),
              dotDataURI(info.hex, kind === "bg"),
              () => runAction(editor, { kind, slot: s })
            )
          );
        }
        mp.appendChild(doc.createXULElement("menuseparator"));
        mp.appendChild(
          item(
            kind === "text" ? "🧹 Clear Text Color" : "🧹 Clear Background",
            kind === "bg" && getPref("shortcuts.background") ? "Alt+Shift+0" : "",
            null,
            () => runAction(editor, { clear: kind })
          )
        );
        menu.appendChild(mp);
        add(menu);
      }
      add(item("🧹 Clear Color & Highlight", "Alt+0", null, () => runAction(editor, { clear: "all" })));
    }
    if (getPref("obsidian.toolbarButton") || !editable) {
      add(item("🚀 Open in Obsidian", "", null, () => openNoteInObsidian(editor)));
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

    injectCSS(doc);
    cleanups.push(() => doc.getElementById(STYLE_ID)?.remove());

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
      runAction(editor, action);
    };
    win.addEventListener("keydown", onKeyDown, true);
    cleanups.push(() => win.removeEventListener("keydown", onKeyDown, true));

    // floating bar
    const bar = createBar(editor, win, doc);
    cleanups.push(() => bar.destroy());

    // toolbar button (+ keep it alive across React re-renders)
    syncToolbarButton(editor, doc);
    const mo = new win.MutationObserver(() => {
      if (!doc.getElementById(BTN_ID) && getPref("obsidian.toolbarButton")) syncToolbarButton(editor, doc);
    });
    mo.observe(doc.body, { childList: true, subtree: true });
    cleanups.push(() => {
      mo.disconnect();
      doc.getElementById(BTN_ID)?.remove();
    });

    hookPopup(editor);

    attached.set(editor.instanceID, {
      editor,
      refresh() {
        injectCSS(doc);
        syncToolbarButton(editor, doc);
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
    const live = new Set((Zotero.Notes._editorInstances || []).map((e) => e.instanceID));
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
    origRegister = Zotero.Notes.registerEditorInstance;
    const orig = origRegister;
    patchedRegister = function (instance) {
      const ret = orig.apply(this, arguments);
      if (alive) {
        try {
          sweepDead();
          attachEditor(instance).catch(logError);
        } catch (e) {
          logError(e);
        }
      }
      return ret;
    };
    Zotero.Notes.registerEditorInstance = patchedRegister;
  }

  function unpatchRegister() {
    // Only restore if nobody wrapped us afterwards; otherwise `alive = false` makes our wrapper a pass-through.
    if (Zotero.Notes.registerEditorInstance === patchedRegister && origRegister) {
      Zotero.Notes.registerEditorInstance = origRegister;
    }
  }

  // ── preferences ────────────────────────────────────────────────────────────
  async function registerPrefPane() {
    try {
      prefPaneID = await Zotero.PreferencePanes.register({
        pluginID: addonID,
        src: rootURI + "content/preferences.xhtml",
        scripts: [rootURI + "content/preferences.js"],
        label: "Taxonomy Note-Taker",
        image: rootURI + "content/icons/icon.svg",
      });
    } catch (e) {
      logError(e);
    }
  }

  function observePrefs() {
    const keys = ["prose.enabled", "prose.scope", "prose.color", "prose.boldColor", "background.alpha",
      "obsidian.toolbarButton", "obsidian.toolbarButtonLabel", "bar.showDigits"];
    for (const s of [...NUMERIC_SLOTS, "soft"]) keys.push(`color.${s}.hex`, `color.${s}.name`, `color.${s}.label`);
    for (const k of keys) prefObservers.push(Zotero.Prefs.registerObserver(PREF + k, refreshAll, true));
  }

  // ── public API / hooks ─────────────────────────────────────────────────────
  Zotero.TaxonomyNotetaker = {
    version: addonVersion,
    // Exposed for scripting / debugging (e.g. Run JavaScript)
    api: {
      slotInfo,
      webLibraryID,
      applyToActiveEditor(kind, slot) {
        const ed = [...attached.values()].map((r) => r.editor).find((e) => e._iframeWindow?.document?.hasFocus?.());
        if (ed) runAction(ed, slot === null ? { clear: kind } : { kind, slot });
        return !!ed;
      },
      attachedCount: () => attached.size,
    },
    hooks: {
      async onStartup() {
        alive = true;
        patchRegister();
        observePrefs();
        registerReaderMenu();
        await registerPrefPane();
        for (const ed of Zotero.Notes._editorInstances || []) attachEditor(ed).catch(logError);
        log(`v${addonVersion} started`);
      },
      async onMainWindowLoad(_win) {
        for (const ed of Zotero.Notes._editorInstances || []) attachEditor(ed).catch(logError);
      },
      async onMainWindowUnload(_win) {
        sweepDead();
      },
      async onShutdown() {
        alive = false;
        unpatchRegister();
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
})();
