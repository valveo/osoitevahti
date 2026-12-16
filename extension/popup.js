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
  const data = await loadVerifiedData().catch(() => null);
  if (current !== revision) return;
  if (!data) {
    heading.textContent = "Laajennuksen eheyttä ei voitu varmistaa. Osoitteiden tarkistus on poistettu käytöstä.";
    heading.dataset.status = "warning";
    return;
  }
  const { services } = data;
  const [tab] = await api.tabs.query({ active: true, currentWindow: true });
  // The page assessment lives in the tab's content script; nothing is stored.
  const page = tab?.id === undefined ? null
    : await api.tabs.sendMessage(tab.id, { type: "verdict" }).catch(() => null);
  if (current !== revision) return;
  document.querySelector("h2").hidden = false;
  for (const service of services.filter(item => item.showInList !== false)) {
    const item = document.createElement("li");
    const link = document.createElement("a");
    link.textContent = service.name;
    link.href = service.home;
    link.target = "_blank";
    link.rel = "noopener noreferrer";
    item.append(link);
    list.append(item);
  }
  const address = tab?.pendingUrl ? undefined : tab?.url;
  let result = checkAddress(address, services);
  const verdict = page?.verdict;
  let hostname = "";
  try {
    hostname = new URL(address).hostname;
  } catch {}
  if (isBlocked(hostname, parseBlocklist(data.blocklist))) {
    result = { status: "warning", reason: "blocklist", host: result.host };
  } else if ((result.status === "unknown" || result.status === "related") && verdict?.level === "suspicious") {
    result = { status: "warning", reason: "page", service: verdict.service, host: result.host };
  }
  const name = result.service?.name;
  const labels = {
    verified: `Varmennettu asiointiosoite · ${name}`,
    related: `Organisaation muu osoite · ${name}`,
    unknown: "Osoitetta ei ole varmennettu",
  };
  const warnings = {
    lookalike: `Varoitus: osoite muistuttaa palvelua ${name}, mutta ei kuulu sille`,
    insecure: `Varoitus: salaamaton yhteys palveluun ${name}`,
    port: `Varoitus: epätavallinen portti palvelun ${name} osoitteessa`,
    credentials: "Varoitus: osoitteeseen on piilotettu käyttäjätunnus",
    blocklist: "Varoitus: osoite on estolistalla huijaussivuna",
    page: name ? `Varoitus: sivu jäljittelee palvelua ${name}` : "Varoitus: sivu jäljittelee kirjautumissivua",
  };
  labels.warning = warnings[result.reason] ?? "Varoitus: tarkista osoite";
  const notes = {
    related: "Osoite kuuluu organisaation verkkotunnukseen, mutta se ei ole varmennettu asiointiosoite. Syötä tunnuksia vain osoitteissa, joissa merkki on vihreä.",
    warning: "Älä kirjaudu tai anna tietojasi. Avaa palvelu alla olevista linkeistä.",
  };
  const reasonNotes = {
    insecure: "Osoite kuuluu palvelulle, mutta yhteys on salaamaton (http), joten tiedot voi lukea tai muuttaa matkalla. Älä kirjaudu. Avaa palvelu alla olevasta linkistä, joka käyttää salattua yhteyttä.",
    port: "Osoite kuuluu palvelulle, mutta siinä on poikkeava portti. Palvelut eivät käytä sellaisia asiointiin. Avaa palvelu alla olevista linkeistä.",
    page: "Sivu käyttää tunnetun palvelun nimeä tai ulkoasua, mutta osoite ei kuulu sille. Älä syötä tunnuksia tai tunnuslukuja. Avaa palvelu alla olevista linkeistä.",
  };
  const text = (result.status === "warning" && reasonNotes[result.reason]) || notes[result.status] || "";
  note.textContent = text;
  note.hidden = !text;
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
