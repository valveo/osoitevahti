const test = require("node:test");
const assert = require("node:assert/strict");
require("./extension/addresses.js");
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
  ["https://www.SUOMI.fi:443/etusivu", "verified"],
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
  ["https://tuntematon.nordea.fi/", "warning"],
]) {
  test(`${url} → ${status}`, () => {
    assert.equal(checkAddress(url, services).status, status);
  });
}
