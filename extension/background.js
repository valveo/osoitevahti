if (typeof importScripts === "function") {
  importScripts("integrity.js", "addresses.js");
}

const api = globalThis.browser ?? chrome;
const badges = {
  broken: { text: "ERR", color: "#a52822" },
  verified: { text: "✓", color: "#176343" },
  related: { text: "✓", color: "#4b6b5d" },
  warning: { text: "!", color: "#a52822" },
  unknown: { text: "", color: "#52525b" },
};

function setBadge(tabId, status) {
  const { text, color } = badges[status];
  api.action.setBadgeText({ tabId, text }).catch(() => {});
  api.action.setBadgeBackgroundColor({ tabId, color }).catch(() => {});
}


const pending = new Map();

function clearBadge({ frameId, tabId }) {
  if (frameId !== 0) return;
  pending.delete(tabId);
  setBadge(tabId, "unknown");
}

async function refreshBadge(tabId) {
  const request = Symbol();
  pending.set(tabId, request);
  setBadge(tabId, "unknown");
  try {
    const services = await loadVerifiedServices();
    const tab = await api.tabs.get(tabId);
    if (pending.get(tabId) !== request) return;
    const result = checkAddress(tab.pendingUrl ? undefined : tab.url, services);
    setBadge(tabId, result.status);
  } catch {
    if (pending.get(tabId) === request) setBadge(tabId, "broken");
  } finally {
    if (pending.get(tabId) === request) pending.delete(tabId);
  }
}

api.webNavigation.onBeforeNavigate.addListener(clearBadge);
api.webNavigation.onErrorOccurred.addListener(clearBadge);
api.webNavigation.onCommitted.addListener(({ frameId, tabId }) => {
  if (frameId === 0) refreshBadge(tabId);
});
api.tabs.onRemoved.addListener(tabId => pending.delete(tabId));
api.tabs.onActivated.addListener(({ tabId }) => refreshBadge(tabId));
async function refreshActiveTabs() {
  for (const tab of await api.tabs.query({ active: true })) refreshBadge(tab.id);
}
api.runtime.onInstalled.addListener(refreshActiveTabs);
api.runtime.onStartup.addListener(refreshActiveTabs);
