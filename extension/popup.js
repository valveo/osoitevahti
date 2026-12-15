const api = globalThis.browser ?? chrome;
const heading = document.querySelector("#status");
const host = document.querySelector("#host");
const list = document.querySelector("#services");

let revision = 0;

async function updateStatus() {
  const current = ++revision;
  list.replaceChildren();
  document.querySelector("h2").hidden = true;
  host.hidden = true;
  heading.textContent = "Tarkistetaan eheyttä…";
  heading.dataset.status = "unknown";
  const services = await loadVerifiedServices().catch(() => null);
  if (current !== revision) return;
  if (!services) {
    heading.textContent = "Laajennuksen eheyttä ei voitu varmistaa. Osoitteiden tarkistus on poistettu käytöstä.";
    heading.dataset.status = "warning";
    return;
  }
  const [tab] = await api.tabs.query({ active: true, currentWindow: true });
  if (current !== revision) return;
  document.querySelector("h2").hidden = false;
  for (const service of services) {
    const item = document.createElement("li");
    const link = document.createElement("a");
    link.textContent = service.name;
    link.href = service.home;
    link.target = "_blank";
    link.rel = "noopener noreferrer";
    item.append(link);
    list.append(item);
  }
  const result = checkAddress(tab?.pendingUrl ? undefined : tab?.url, services);
  const labels = {
    verified: result.service && `Varmennettu osoite · ${result.service.name}`,
    warning: result.service && `Tarkista osoite · muistuttaa palvelua ${result.service.name}`,
    unknown: "Osoitetta ei ole varmennettu",
  };
  heading.textContent = labels[result.status];
  heading.dataset.status = result.status;
  host.textContent = result.host ?? "";
  host.hidden = !result.host;
}

api.tabs.onUpdated.addListener((_id, change) => {
  if (change.url || change.status) updateStatus().catch(showUnavailable);
});
api.tabs.onActivated.addListener(() => updateStatus().catch(showUnavailable));
updateStatus().catch(showUnavailable);

function showUnavailable() {
  heading.textContent = "Osoitetta ei voitu tarkistaa";
  heading.dataset.status = "unknown";
  host.hidden = true;
}
