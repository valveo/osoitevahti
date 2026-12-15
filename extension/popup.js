const api = globalThis.browser ?? chrome;
const heading = document.querySelector("#status");
const host = document.querySelector("#host");
const list = document.querySelector("#services");
const note = document.querySelector("#note");

let revision = 0;

async function updateStatus() {
  const current = ++revision;
  list.replaceChildren();
  document.querySelector("h2").hidden = true;
  host.hidden = true;
  note.hidden = true;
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
  const name = result.service?.name;
  const labels = {
    verified: `Varmennettu asiointiosoite · ${name}`,
    related: `Organisaation oma verkkotunnus · ${name}`,
    unknown: "Osoitetta ei ole varmennettu",
  };
  const warnings = {
    lookalike: `Varoitus: osoite muistuttaa palvelua ${name}, mutta ei kuulu sille`,
    insecure: `Varoitus: salaamaton yhteys palveluun ${name}`,
    port: `Varoitus: epätavallinen portti palvelun ${name} osoitteessa`,
    credentials: "Varoitus: osoitteeseen on piilotettu käyttäjätunnus",
  };
  labels.warning = warnings[result.reason] ?? "Varoitus: tarkista osoite";
  const notes = {
    related: "Osoite kuuluu organisaation verkkotunnukseen, mutta sitä ei ole listattu asiointipalveluksi.",
    warning: "Älä kirjaudu tai anna tietojasi. Avaa palvelu alla olevista linkeistä.",
  };
  note.textContent = notes[result.status] ?? "";
  note.hidden = !notes[result.status];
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
  note.hidden = true;
}
