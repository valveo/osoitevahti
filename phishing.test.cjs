const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
require("./extension/addresses.js");
require("./extension/blocklist.js");
require("./extension/phishing.js");
const services = require("./extension/services.json");

const blocked = parseBlocklist({ domains: ["huijaus.example", "https://Tunnettu-Huijaus.test/kirjaudu"] });
const assess = page => assessPage(page, services, blocked);

// Typical Finnish phishing pages, described by what the content script collects.
const nordeaKit = {
  url: "https://secure-login-29.pages.dev/fi/",
  title: "Nordea - Verkkopankki",
  headings: "Kirjaudu verkkopankkiin nordea-logo.svg",
  formText: "Käyttäjätunnus Tunnusluku Kirjaudu sisään Nordea Tunnistaudu",
  bodyText: "Tilisi on lukittu turvallisuussyistä. Vahvista tietosi jatkaaksesi.",
  hasPassword: true,
  formActions: ["https://collector.example/post.php"],
};
const bankSelector = {
  url: "https://tunnistus-suomifi.com/valitse",
  title: "Tunnistautuminen",
  headings: "Valitse tunnistustapa",
  formText: "",
  bodyText: "Suomi.fi Valitse pankki Nordea OP Danske Bank Aktia POP Pankki S-Pankki Säästöpankki OmaSp Ålandsbanken Mobiilivarmenne",
  hasPassword: false,
};

for (const [name, page, level] of [
  ["Nordea kit on free hosting", nordeaKit, "suspicious"],
  ["Same kit on a plain .com", { ...nordeaKit, url: "https://kirjautuminen-asiakas.com/", formActions: [] }, "suspicious"],
  ["OP login on an IP address", {
    url: "http://203.0.113.7/op/", title: "OP", formText: "OP-tunnukset Käyttäjätunnus Salasana Kirjaudu",
    hasPassword: true }, "suspicious"],
  ["Lookalike address with any password field", {
    url: "https://nordea-fi.com/", title: "Kirjaudu", formText: "Salasana", hasPassword: true }, "suspicious"],
  ["Fake Suomi.fi bank selector", bankSelector, "suspicious"],
  ["Vero refund lure", {
    url: "https://palautus-portaali.net/", title: "OmaVero", formText: "Henkilötunnus Tunnistaudu pankkitunnuksilla",
    bodyText: "Sinulle on veronpalautus odottamassa. Vahvista tietosi 24 tunnin kuluessa.", hasPassword: false }, "suspicious"],
  ["Blocked domain", { url: "https://www.huijaus.example/" }, "blocked"],
  ["Blocked domain written as a URL", { url: "https://tunnettu-huijaus.test/" }, "blocked"],
  // Pages that must stay quiet
  ["Real Nordea netbank", { ...nordeaKit, url: "https://netbank.nordea.fi/login/" }, "trusted"],
  // Other hosts of an organisation get the full check, its own name included.
  ["Kela login form on an unlisted Kela host", {
    url: "https://asiointi.kela.fi/", title: "OmaKela", formText: "Kela Tunnistaudu Henkilötunnus Kirjaudu",
    bodyText: "Kela asiointi.", hasPassword: false }, "suspicious"],
  ["Nordea group page on nordea.com without a login form", {
    url: "https://www.nordea.com/en/about-us", title: "About Nordea", headings: "Nordea in brief",
    bodyText: "Nordea is a leading Nordic bank.", hasPassword: false }, "unknown"],
  ["Nordea kit on nordea.com posting to Nordea", {
    ...nordeaKit, url: "https://kampanja.nordea.com/", formActions: ["https://identify.nordea.com/login"] }, "suspicious"],
  ["Nordea kit on a taken-over nordea.com subdomain posting to itself", {
    ...nordeaKit, url: "https://test.nordea.com/", formActions: ["/login"] }, "suspicious"],
  ["Nordea kit on a taken-over nordea.com subdomain", { ...nordeaKit, url: "https://test.nordea.com/" }, "suspicious"],
  ["Nordea kit on nordea.com over http", { ...nordeaKit, url: "http://test.nordea.com/", formActions: [] }, "suspicious"],
  ["Ålandsbanken kit on alandsbanken.ax posting away", {
    url: "https://test.alandsbanken.ax/", title: "Ålandsbanken", formText: "Ålandsbanken Käyttäjätunnus Tunnusluku",
    hasPassword: true, formActions: ["https://collector.example/p"] }, "suspicious"],
  ["OP kit on a subdomain of a listed organisation", {
    url: "https://userpages.nordea.com/op/", title: "OP", formText: "OP-tunnukset Käyttäjätunnus Salasana Tunnistaudu",
    hasPassword: true }, "suspicious"],
  ["Nordea kit on an unlisted telia.fi host", { ...nordeaKit, url: "https://sivut.telia.fi/nordea/" }, "suspicious"],
  ["Generic login page", {
    url: "https://forum.example.com/login", title: "Keskustelupalsta", formText: "Käyttäjätunnus Salasana Kirjaudu",
    bodyText: "Tervetuloa keskustelemaan", hasPassword: true }, "unknown"],
  ["News article about bank phishing with a site login", {
    url: "https://uutiset.example.fi/talous/123", title: "Nordea varoittaa huijausviesteistä",
    headings: "Nordea varoittaa: huijarit kalastelevat verkkopankkitunnuksia",
    formText: "Sähköposti Salasana Kirjaudu", hasPassword: true,
    bodyText: "Nordea ja OP kertovat, että huijarit pyytävät verkkopankkitunnuksia. Tunnistaudu vain pankin sivulla." },
  "unknown"],
  ["Online shop checkout with bank buttons and card fields", {
    url: "https://kauppa.example.fi/kassa", title: "Kassa – Kauppa", headings: "Valitse maksutapa",
    formText: "Kortin numero Voimassa CVC Maksa", hasPassword: false,
    bodyText: "Verkkopankki: Nordea OP Danske Bank Aktia S-Pankki Säästöpankki POP Pankki OmaSp Ålandsbanken" },
  "unknown"],
  ["Shop with an unrelated login", {
    url: "https://www.shop.fi/login", title: "Shop.fi", formText: "Sähköposti Salasana", hasPassword: true }, "unknown"],
  ["Not a web page", { url: "about:blank" }, "unknown"],
]) {
  test(`${name} → ${level}`, () => {
    assert.equal(assess(page).level, level);
  });
}

test("Suspicious pages name the imitated service and the reasons", () => {
  const result = assess(nordeaKit);
  assert.equal(result.service.name, "Nordea");
  for (const reason of ["brand", "auth", "lure", "hosting", "crossSite"]) assert.ok(result.reasons.includes(reason), reason);
  assert.equal(assess(bankSelector).service.name, "Suomi.fi");
});

test("Block list accepts plain text feeds and matches subdomains only", () => {
  const list = parseBlocklist("# feed\nhuijaus.example\n*.wild.test  extra\n\nnot a url ^^\n");
  assert.deepEqual([...list], ["huijaus.example", "wild.test"]);
  assert.ok(isBlocked("a.b.huijaus.example", list));
  assert.ok(isBlocked("HUIJAUS.EXAMPLE.", list));
  assert.ok(!isBlocked("nothuijaus.example", list));
  assert.ok(!isBlocked("example", list));
  assert.ok(!isBlocked("huijaus.example", new Set()));
});

test("Every script the manifest loads is in the package", () => {
  const manifest = JSON.parse(fs.readFileSync(path.join(__dirname, "extension", "manifest.json"), "utf8"));
  const scripts = [...manifest.background.scripts, manifest.background.service_worker,
    ...manifest.content_scripts.flatMap(entry => entry.js)];
  for (const script of scripts) assert.ok(fs.existsSync(path.join(__dirname, "extension", script)), script);
  const worker = fs.readFileSync(path.join(__dirname, "extension", "background.js"), "utf8");
  for (const script of manifest.background.scripts.slice(0, -1)) assert.ok(worker.includes(`"${script}"`), script);
});
