const test = require("node:test");
const assert = require("node:assert/strict");
require("./extension/addresses.js");
const { domainToASCII } = require("node:url");
const services = require("./extension/services.json");

for (const [url, status] of [
  ["https://www.poppankki.fi/", "verified"],
  ["https://verkkopankki.poppankki.fi/set-language?fromPage=%2Fset-login-type", "verified"],
  ["https://verkkopankki.poppankki.fi.example.org/", "warning"],
  ["http://verkkopankki.poppankki.fi/", "warning"],
  ["https://online.alandsbanken.fi/ebank/auth/initLogin.do?language=1", "verified"],
  ["https://online.alandsbanken.fi.example.org/", "warning"],
  ["http://online.alandsbanken.fi/", "warning"],
  ["https://www.saastopankki.fi/", "verified"],
  ["https://verkkopankki.saastopankki.fi/pankki/kirjautuminen?0", "verified"],
  ["https://www.omasp.fi/", "verified"],
  ["https://www4.omasp.fi/pankki/kirjautuminen", "verified"],
  ["https://verkkopankki.omasp.fi/pankki/kirjautuminen?0", "verified"],
  ["https://online.s-pankki.fi/", "verified"],
  ["https://online.s-pankki.fi.example.org/", "warning"],
  ["https://verkkopankki.omasp.fi@example.org/", "warning"],
  ["http://verkkopankki.saastopankki.fi/", "warning"],
  ["https://www.aktia.fi/fi", "verified"],
  ["https://verkkopankki.aktia.fi/", "verified"],
  ["https://verkkopankki.aktia.fi/provider/", "verified"],
  ["https://verkkopankki.aktia.fi.example.org/", "warning"],
  ["https://danskebank.fi/sinulle", "verified"],
  ["https://ebank.danskebank.fi/fi/login", "verified"],
  ["https://shared-logon.danskebank.com/logon/default/index.html?clientId=Channels-FI#eSafeID", "verified"],
  ["https://shared-logon.danskebank.com.example.org/", "warning"],
  ["http://shared-logon.danskebank.com/", "warning"],
  ["https://www.op.fi/", "verified"],
  ["https://saml-idp.op.fi/", "verified"],
  ["https://kirjaudu.aktia.fi/", "verified"],
  ["https://oidc.auth.poppankki.fi/", "verified"],
  ["https://tunnistus.saastopankki.fi/", "verified"],
  ["https://tunnistus.omasp.fi/", "verified"],
  ["https://tunnistus.telia.fi/", "verified"],
  ["https://auth-prod.megical.com/", "verified"],
  ["https://www.telia.com/", "unknown"],
  ["https://www.telia.fi/", "unknown"],
  ["https://other.megical.com/", "unknown"],
  ["https://www.alandsbanken.ax/", "related"],
  ["https://www.SUOMI.fi:443/etusivu", "verified"],
  ["https://tunnistautuminen.suomi.fi/idp/profile/SAML2/Redirect/SSO", "verified"],
  ["https://kortti.tunnistautuminen.suomi.fi/", "verified"],
  ["https://oidc-adapter.tunnistaminen.suomi.fi/oidcidp", "verified"],
  ["https://tunnistautuminen.suomi.fi.example.com/idp", "warning"],
  ["https://www.op.fi.huijaus.example/", "warning"],
  ["https://www.op.fi@huijaus.example/", "warning"],
  ["https://user@www.op.fi/", "warning"],
  ["http://www.op.fi/", "warning"],
  ["https://www.op.fi:8080/", "warning"],
  ["https://example.com/?next=https://www.op.fi", "unknown"],
  ["about:blank", "unknown"],
  [undefined, "unknown"],
  ["https://www.nordea.fi/", "verified"],
  ["https://netbank.nordea.fi/login/", "verified"],
  ["https://identify.nordea.com/", "verified"],
  ["https://www.nordea.com/fi", "related"],
  ["https://identify.nordea.com.example.net/", "warning"],
  ["https://corporate.nordea.fi/login/", "verified"],
  ["https://netbank.nordea.fi.example.com/login/", "warning"],
  ["http://corporate.nordea.fi/login/", "warning"],
  ["https://www.s-pankki.fi/", "verified"],
  ["https://www.traficom.fi/", "verified"],
  ["https://asiointi.traficom.fi/", "verified"],
  ["https://poliisi.fi/", "verified"],
  ["https://asiointi.poliisi.fi/fi", "verified"],
  ["https://asiointi.poliisi.fi.example.com/fi", "warning"],
  ["https://www.nordea.fi@example.com/", "warning"],
  ["https://tuntematon.nordea.fi/", "related"],
  // Organisaation omat verkkotunnukset, joita ei ole erikseen listattu
  ["https://asiointi.kela.fi/", "related"],
  ["https://tunnistus.suomi.fi/", "related"],
  ["https://nordea.fi/", "related"],
  ["https://www.danskebank.fi/", "related"],
  ["https://vero.fi/", "related"],
  ["http://asiointi.kela.fi/", "warning"],
  // Tavallisia sivustoja, jotka eivät saa aiheuttaa varoitusta
  ["https://www.shop.fi/", "unknown"],
  ["https://www.laptop.fi/", "unknown"],
  ["https://op.gg/", "unknown"],
  ["https://www.suomi24.fi/", "unknown"],
  ["https://www.suomenpankki.fi/", "unknown"],
  ["https://www.handelsbanken.fi/", "unknown"],
  ["https://www.norden.org/", "unknown"],
  ["https://www.opetus.fi/", "unknown"],
  ["https://veroilmoitus-ohje.fi/", "unknown"],
  ["https://www.kelaus.fi/", "unknown"],
  ["https://www.veronica.fi/", "unknown"],
  ["https://www.popmusic.fi/", "unknown"],
  ["https://www.kanta.fi/", "unknown"],
  // Tyypillisiä kalasteluosoitteita
  ["https://nordea-fi.com/", "warning"],
  ["https://op-verkkopankki.com/", "warning"],
  ["https://www.0p.fi/", "warning"],
  ["https://verkkopankki.0p.fi/", "warning"],
  [`https://${domainToASCII("nоrdеа.fi")}/`, "warning"],
  [`https://${domainToASCII("säästöpankki.com")}/`, "warning"],
  ["https://nordae.fi/", "warning"],
  ["https://nordeaa.com/", "warning"],
  ["https://danskebnak.com/", "warning"],
  ["https://s-pankki-login.com/", "warning"],
  ["https://kela-fi.net/", "warning"],
  ["https://omakela-tunnistus.com/", "warning"],
  ["https://suomifi-tunnistus.com/", "warning"],
  ["https://vero-palautus.com/", "warning"],
  ["https://op.fi.evil.com/", "warning"],
  ["https://po1iisi.fi/", "warning"],
  ["https://traficon.fi/", "warning"],
  ["https://alandsbanken.com/", "warning"],
  ["https://alandsbanken-fi.com/", "warning"],
  ["https://aktia-pankki.com/", "warning"],
  ["https://aktia-login.com/", "warning"],
  ["https://omasp-tunnistus.com/", "warning"],
  ["https://pop-pankki.com/", "warning"],
  ["https://kirjaudu@nordea-tunnistus.example/", "warning"],
  ["https://nordea%2Efi@example.com/", "warning"],
]) {
  test(`${url} → ${status}`, () => {
    assert.equal(checkAddress(url, services).status, status);
  });
}

for (const [url, reason] of [
  ["http://www.op.fi/", "insecure"],
  ["https://www.op.fi:8080/", "port"],
  ["https://user@www.op.fi/", "credentials"],
  ["https://nordea-fi.com/", "lookalike"],
]) {
  test(`${url} → ${reason}`, () => {
    assert.equal(checkAddress(url, services).reason, reason);
  });
}

test("Identification brokers are not lookalike targets", () => {
  for (const service of services.filter(item => item.showInList === false)) {
    assert.ok(!service.brands?.length && !service.tokens?.length, service.name);
  }
});

test("Every service owns the hosts of its origins", () => {
  for (const service of services) {
    for (const origin of service.origins) {
      const { hostname } = new URL(origin);
      assert.ok(service.domains.some(domain => hostname === domain || hostname.endsWith("." + domain)), origin);
    }
  }
});
