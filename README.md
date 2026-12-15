# Osoitevahti

Firefoxin ja Chromium-selainten Manifest V3 -selainlaajennus. Osoitteet tarkistetaan laitteella ilman ulkoisia palveluja.

## Asennus kehityskäyttöön

- Firefoxissa avaa `about:debugging#/runtime/this-firefox`, valitse väliaikaisen lisäosan lataus ja osoita extension-kansion manifestiin.
- Chromessa avaa `chrome://extensions`, ota kehittäjätila käyttöön ja lataa pakkaamaton extension-kansio. Edgessä vastaava näkymä on `edge://extensions`.
- Kiinnitä Osoitevahti työkalupalkkiin, jos haluat nähdä tilamerkin joka välilehdellä.

## Mitä merkki kertoo

- **Vihreä ✓** – nykyinen HTTPS-alkuperä on ylläpidetyllä asiointiosoitteiden listalla.
- **Harmaanvihreä ✓** – osoite kuuluu listatun organisaation omaan verkkotunnukseen (esim. `asiointi.kela.fi`), mutta sitä ei ole erikseen listattu asiointipalveluksi.
- **Punainen !** – osoite muistuttaa listattua palvelua mutta ei kuulu sille, tai organisaation osoitteessa on salaamaton yhteys, poikkeava portti tai piilotettu käyttäjätunnus.
- **Ei merkkiä** – osoitetta ei voitu varmentaa.

Jäljitelmien tunnistus vertaa osoitetta organisaatioiden verkkotunnuksiin ja brändinimiin. Se tunnistaa mm. kansainvälistetyt (punycode) homoglyfiosoitteet, numeroilla korvatut kirjaimet (`0p.fi`), yhden merkin kirjoitusvirheet (`nordae.fi`), verkkotunnuksen toisen domainin sisällä (`op.fi.example.com`, `nordea-fi.com`) sekä lyhyet nimet yhdessä kirjautumiseen viittaavan sanan kanssa (`op-verkkopankki.com`). Tunnistus on vihje eikä takuu: tuntematon osoite ilman merkkiä ei ole turvallinen. Vihreä merkki ei arvioi sivun sisältöä, kirjautumispyynnön aitoutta tai TLS-varoituksen ohittamista.

`services.json`-tiedoston kentät: `origins` on varmennetut asiointiosoitteet, `domains` organisaation omat verkkotunnukset, `brands` vähintään viiden merkin tunnusomaiset nimet, joita etsitään osoitteesta, ja `tokens` lyhyet nimet, jotka varoittavat vain kirjautumiseen viittaavan sanan kanssa.

Nopeat asiointilinkit johtavat organisaatioiden omille aloitussivuille. Ensimmäisen listan lähteet

- [Danske Bankin henkilöasiakkaiden sivu](https://danskebank.fi/sinulle) ohjaa [verkkopankin](https://ebank.danskebank.fi/fi/login) kautta osoitteeseen `shared-logon.danskebank.com`.
- [Ålandsbankenin Internetkonttori](https://online.alandsbanken.fi/ebank/auth/initLogin.do?language=1)
- [Aktian etusivu](https://www.aktia.fi/fi) ja [verkkopankki](https://verkkopankki.aktia.fi/)
- [Säästöpankin tieto verkkopankin osoitteesta](https://www.saastopankki.fi/fi-fi/saastopankkiryhma/saastopankkikeskus/saastopankkiliitto/ajankohtaista/saastopankin-verkkopankin-osoite-muuttuu)
- [OmaSp:n etusivun](https://www.omasp.fi/) verkkopankkilinkki ohjaa osoitteesta `www4.omasp.fi` osoitteeseen `verkkopankki.omasp.fi`.
- [S-Pankin evästeohjeessa mainittu verkkopankin osoite](https://www.s-pankki.fi/sv/cookies/)
- [POP Pankin etusivun](https://www.poppankki.fi/) verkkopankkilinkki johtaa osoitteeseen `verkkopankki.poppankki.fi`.
- [OP:n turvallisen asioinnin ohje](https://www.op.fi/turvallinen-asiointi/huolehdi-tietoturvastasi)
- [Suomi.fi:n etusivu](https://www.suomi.fi/etusivu)
- [Verohallinnon OmaVero-ohje](https://www.vero.fi/tietoaomaverosta)
- [Kelan OmaKela-ohje](https://www.kela.fi/omakela)
- [Nordean verkkopankin osoite](https://www.nordea.fi/henkiloasiakkaat/tuki/saavutettavuusseloste-nordea-private-netbank.html) ja [Nordean evästeluettelossa mainitut verkkotunnukset](https://www.nordea.fi/sv/privat/evasteet-cloudflare.html)
- [Nordean verkkopankkiohje](https://www.nordea.fi/henkiloasiakkaat/palvelumme/verkko-mobiilipalvelut/verkkopankki.html)
- [S-Pankin kirjautumisohje](https://www.s-pankki.fi/fi/asiakaspalvelu/ukk/miten-kirjaudun-verkkopankkiin/)
- [Traficomin Oma asiointi -ohje](https://www.traficom.fi/fi/asioi-kanssamme/oma-asiointi-palvelu)
- [Poliisin neuvontapalvelu](https://poliisi.fi/neuvontapalvelu)

Osoitelista on tiedostossa `extension/services.json`. Julkaisua ennen on tarkistettava selaimissa tilamerkin päivittyminen uudelleenohjauksissa ja selaimen TLS-virhesivuilla sekä käytävä läpi tuettujen palveluiden kirjautumispolut.

## Eheyden tarkistus

Käytä Node.js 24:ää tai uudempaa. Aja luotettavassa projektikopiossa `node release.cjs` ennen asennusta. Se vertaa extension-kansion tiedostoja allekirjoitettuun luetteloon ja tarkistaa Ed25519-allekirjoituksen avaimella `release.pub`. Myös uusi ylimääräinen tiedosto keskeyttää tarkistuksen. Säilytä julkinen avain ja tarkistin erikseen luotettavassa paikassa. Tarkista lataamasi ZIP-paketin SHA-256 luotettavasta lähteestä ennen sen sisältämien komentojen ajamista.

Laajennus tarkistaa luettelon allekirjoituksen ja lueteltujen tiedostojen SHA-256-tiivisteet osoitteen tarkistamisen ja ponnahdusikkunan avaamisen yhteydessä. Virheestä kertoo ERR-merkki tai ponnahdusikkunan virheilmoitus. Myös selaimen puuttuva Ed25519-tuki estää varmennuksen, joten manifest vaatii Chrome 137:n tai Firefox 129:n. Lataa laajennus uudelleen, kun olet palauttanut ehjän kopion.

Pakkaamattoman laajennuksen oma tarkistus voidaan poistaa muuttamalla suoritettavaa koodia. Tarkistus ei myöskään estä aiemman allekirjoitetun version palauttamista. Selaimen valvoma jakelu tarvitsee erikseen allekirjoitetun selainpaketin.

## Muutosten allekirjoittaminen

Tarkasta muutokset sekä allekirjoitusskriptit ennen avaimen käyttöä. Aja projektin juuressa PowerShell 7:llä samalla Windows-käyttäjätilillä, jolla avain suojattiin. Ota suojatusta avaimesta ja Windows-profiilista varmuuskopio. Pidä avain projektin ulkopuolella. Samalla tilillä toimiva ohjelma voi käyttää avainta.

```powershell
./sign.ps1 -KeyPath ../Osoitevahti-signing.dpapi
node release.cjs
node --test
```

Allekirjoitus kattaa kaikki extension-kansion tiedostot paitsi allekirjoitusluettelon itsensä. Kansion ulkopuoliset kehitystyökalut ja ohjeet jäävät sen ulkopuolelle.

## Testit

Aja `node --test` projektin juuresta. Testit kattavat osoitevertailun, tunnetut kalasteluosoitemallit, tavallisten sivustojen väärät hälytykset ja eheystarkistuksen ilman selainta. GitHub Actions ajaa testit ja `node release.cjs` -tarkistuksen jokaisesta pushista, joten allekirjoittamaton muutos näkyy punaisena.
