/* Taxonomy Note-Taker for Zotero 7+ — bootstrap entry point */
/* eslint-disable no-unused-vars */
var chromeHandle;

function install(data, reason) {}

async function startup({ id, version, rootURI }, reason) {
  await Zotero.initializationPromise;

  const aomStartup = Components.classes[
    "@mozilla.org/addons/addon-manager-startup;1"
  ].getService(Components.interfaces.amIAddonManagerStartup);
  const manifestURI = Services.io.newURI(rootURI + "manifest.json");
  chromeHandle = aomStartup.registerChrome(manifestURI, [
    ["content", "taxonomy-notetaker", rootURI + "content/"],
  ]);

  try {
    Services.obs.notifyObservers(null, "startupcache-invalidate");
  } catch (_) {}

  const ctx = { rootURI, addonID: id, addonVersion: version };
  Services.scriptloader.loadSubScript(
    `${rootURI}content/taxonomy-notetaker.js?v=${encodeURIComponent(version || "1.12.0")}`,
    ctx
  );
  await Zotero.TaxonomyNotetaker?.hooks?.onStartup();
}

async function onMainWindowLoad({ window }, reason) {
  await Zotero.TaxonomyNotetaker?.hooks?.onMainWindowLoad(window);
}

async function onMainWindowUnload({ window }, reason) {
  await Zotero.TaxonomyNotetaker?.hooks?.onMainWindowUnload(window);
}

async function shutdown({ id, version, rootURI }, reason) {
  if (reason === APP_SHUTDOWN) {
    return;
  }
  try {
    await Zotero.TaxonomyNotetaker?.hooks?.onShutdown();
  } catch (e) {
    if (typeof Zotero !== "undefined" && Zotero.logError) Zotero.logError(e);
  } finally {
    if (typeof Zotero !== "undefined") delete Zotero.TaxonomyNotetaker;
    if (chromeHandle) {
      try {
        chromeHandle.destruct();
      } catch (_) {}
      chromeHandle = null;
    }
  }
}

function uninstall(data, reason) {}
