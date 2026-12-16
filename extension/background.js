if (typeof importScripts === "function") {
  importScripts("integrity.js", "addresses.js", "blocklist.js", "phishing.js");
}

const api = globalThis.browser ?? chrome;
const badges = {
  broken: { text: "ERR", color: "#a52822" },
  verified: { text: "✓", color: "#176343" },
  related: { text: "✓", color: "#f2c230", textColor: "#1f1f1f" },
  warning: { text: "!", color: "#a52822" },
  unknown: { text: "", color: "#52525b" },
};

function setBadge(tabId, status) {
  const { text, color, textColor = "#ffffff" } = badges[status];
  api.action.setBadgeText({ tabId, text }).catch(() => {});
  api.action.setBadgeBackgroundColor({ tabId, color }).catch(() => {});
  api.action.setBadgeTextColor?.({ tabId, color: textColor })?.catch(() => {});
}

// The signed package is verified once per background lifetime instead of on
// every navigation. A failure is not cached, so the next check tries again and
// stays closed until the files are intact.
let verified;
function loadData() {
  verified ??= loadVerifiedData().then(data => ({ ...data, blocked: parseBlocklist(data.blocklist) }));
  return verified.catch(error => {
    verified = undefined;
    throw error;
  });
}

const pending = new Map();
// Tabs whose page the content script found suspicious, by address. Kept in memory only.
const flagged = new Map();

function clearBadge({ frameId, tabId }) {
  if (frameId !== 0) return;
  pending.delete(tabId);
  flagged.delete(tabId);
  setBadge(tabId, "unknown");
}

function badgeStatus(address, data) {
  if (address && isBlocked(new URL(address).hostname, data.blocked)) return "warning";
  return checkAddress(address, data.services).status;
}

async function refreshBadge(tabId) {
  const request = Symbol();
  pending.set(tabId, request);
  setBadge(tabId, "unknown");
  try {
    const data = await loadData();
    const tab = await api.tabs.get(tabId);
    if (pending.get(tabId) !== request) return;
    const address = tab.pendingUrl ? undefined : tab.url;
    setBadge(tabId, flagged.get(tabId) === address ? "warning" : badgeStatus(address, data));
  } catch {
    if (pending.get(tabId) === request) setBadge(tabId, "broken");
  } finally {
    if (pending.get(tabId) === request) pending.delete(tabId);
  }
}

// The content script sends page snippets; they are scored here and dropped.
// The address comes from the browser, not from the page.
async function assess(message, sender) {
  const tabId = sender.tab?.id;
  const url = sender.url ?? sender.tab?.url;
  if (sender.id !== api.runtime.id || sender.frameId !== 0 || !url) return null;
  const data = await loadData();
  const page = { ...(message.page ?? {}), url };
  const result = assessPage(page, data.services, data.blocked);
  if (tabId !== undefined && (result.level === "suspicious" || result.level === "blocked")) {
    // The tab may have moved on while the page was being judged.
    const tab = await api.tabs.get(tabId).catch(() => null);
    if (tab && tab.url === sender.tab?.url) {
      flagged.set(tabId, tab.url);
      setBadge(tabId, "warning");
    }
  }
  const service = result.service && { name: result.service.name, home: result.service.home };
  return { level: result.level, score: result.score, reasons: result.reasons, service };
}

api.runtime.onMessage.addListener((message, sender, respond) => {
  if (message?.type !== "assess") return false;
  assess(message, sender).then(respond, () => respond(null));
  return true;
});

api.webNavigation.onBeforeNavigate.addListener(clearBadge);
api.webNavigation.onErrorOccurred.addListener(clearBadge);
api.webNavigation.onCommitted.addListener(({ frameId, tabId }) => {
  if (frameId === 0) refreshBadge(tabId);
});
api.tabs.onRemoved.addListener(tabId => {
  pending.delete(tabId);
  flagged.delete(tabId);
});
api.tabs.onActivated.addListener(({ tabId }) => refreshBadge(tabId));
async function refreshActiveTabs() {
  for (const tab of await api.tabs.query({ active: true })) refreshBadge(tab.id);
}
api.runtime.onInstalled.addListener(refreshActiveTabs);
api.runtime.onStartup.addListener(refreshActiveTabs);
