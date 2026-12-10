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

  const ctx = { rootURI, addonID: id, addonVersion: version };
  Services.scriptloader.loadSubScript(
    `${rootURI}content/taxonomy-notetaker.js`,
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
  await Zotero.TaxonomyNotetaker?.hooks?.onShutdown();
  delete Zotero.TaxonomyNotetaker;

  if (chromeHandle) {
    chromeHandle.destruct();
    chromeHandle = null;
  }
}

function uninstall(data, reason) {}
