# Osoitevahti

Firefoxin ja Chromium-selainten Manifest V3 -selainlaajennus, joka tunnistaa suomalaisten pankkien ja viranomaisten aidot asiointiosoitteet ja varoittaa, ennen kuin käyttäjä syöttää tunnuksia huijaussivulle. Kaikki tarkistetaan laitteella ilman ulkoisia palveluja.

## Asennus kehityskäyttöön

- Firefoxissa avaa `about:debugging#/runtime/this-firefox`, valitse väliaikaisen lisäosan lataus ja osoita extension-kansion manifestiin.
- Chromessa avaa `chrome://extensions`, ota kehittäjätila käyttöön ja lataa pakkaamaton extension-kansio. Edgessä vastaava näkymä on `edge://extensions`.
- Kiinnitä Osoitevahti työkalupalkkiin, jos haluat nähdä tilamerkin joka välilehdellä.

## Mitä merkki kertoo

- **Vihreä ✓** – nykyinen HTTPS-alkuperä on ylläpidetyllä asiointiosoitteiden listalla.
- **Keltainen ✓** – osoite kuuluu listatun organisaation verkkotunnukseen (esim. `asiointi.kela.fi`), mutta se ei ole varmennettu asiointiosoite. Sivulle tehdään täysi sisältötarkistus, ja organisaation oma nimi otetaan siinä huomioon.
- **Punainen !** – osoite muistuttaa listattua palvelua mutta ei kuulu sille, tai organisaation osoitteessa on salaamaton yhteys, poikkeava portti tai piilotettu käyttäjätunnus.
- **Ei merkkiä** – osoitetta ei voitu varmentaa.

Jäljitelmien tunnistus vertaa osoitetta organisaatioiden verkkotunnuksiin ja brändinimiin. Se tunnistaa mm. kansainvälistetyt (punycode) homoglyfiosoitteet, numeroilla korvatut kirjaimet (`0p.fi`), yhden merkin kirjoitusvirheet (`nordae.fi`), verkkotunnuksen toisen domainin sisällä (`op.fi.example.com`, `nordea-fi.com`) sekä lyhyet nimet yhdessä kirjautumiseen viittaavan sanan kanssa (`op-verkkopankki.com`). Tunnistus on vihje eikä takuu: tuntematon osoite ilman merkkiä ei ole turvallinen. Vihreä merkki ei arvioi sivun sisältöä, kirjautumispyynnön aitoutta tai TLS-varoituksen ohittamista.

`services.json`-tiedoston kentät: `origins` on varmennetut asiointiosoitteet, `domains` organisaation omat verkkotunnukset, `brands` vähintään viiden merkin tunnusomaiset nimet, joita etsitään osoitteesta, ja `tokens` lyhyet nimet, jotka varoittavat vain kirjautumiseen viittaavan sanan kanssa. `showInList: false` merkitsee tunnistusvälittäjän (esim. Telia, Megical), jonka osoite varmennetaan mutta jota ei näytetä ponnahdusikkunan linkkilistassa. Niille ei anneta `brands`- tai `tokens`-kenttiä, koska niiden nimiä käytetään laajasti muuallakin (esim. `telia.com`).

Nopeat asiointilinkit johtavat organisaatioiden omille aloitussivuille. Ensimmäisen listan lähteet

- [Danske Bankin henkilöasiakkaiden sivu](https://danskebank.fi/sinulle) ohjaa [verkkopankin](https://ebank.danskebank.fi/fi/login) kautta osoitteeseen `shared-logon.danskebank.com`.
- [Ålandsbankenin Internetkonttori](https://online.alandsbanken.fi/ebank/auth/initLogin.do?language=1)
- Tunnistussivut `saml-idp.op.fi` ([OP:n tunnistusvälityspalvelun kuvaus](https://www.op.fi/documents/20556/29157067/Service-description-of-op-identity-service-broker/98e7ff3f-c2bc-4c99-94d0-8498d6cedbe3)) `kirjaudu.aktia.fi`, `oidc.auth.poppankki.fi`, `tunnistus.saastopankki.fi`, `tunnistus.omasp.fi`, `tunnistus.telia.fi` ja `auth-prod.megical.com` lisättiin käyttäjän havaitsemina kirjautumispolun osoitteina. `alandsbanken.ax` on Ålandsbankenin verkkotunnus.
- [Aktian etusivu](https://www.aktia.fi/fi) ja [verkkopankki](https://verkkopankki.aktia.fi/)
- [Säästöpankin tieto verkkopankin osoitteesta](https://www.saastopankki.fi/fi-fi/saastopankkiryhma/saastopankkikeskus/saastopankkiliitto/ajankohtaista/saastopankin-verkkopankin-osoite-muuttuu)
- [OmaSp:n etusivun](https://www.omasp.fi/) verkkopankkilinkki ohjaa osoitteesta `www4.omasp.fi` osoitteeseen `verkkopankki.omasp.fi`.
- [S-Pankin evästeohjeessa mainittu verkkopankin osoite](https://www.s-pankki.fi/sv/cookies/)
- [POP Pankin etusivun](https://www.poppankki.fi/) verkkopankkilinkki johtaa osoitteeseen `verkkopankki.poppankki.fi`.
- [OP:n turvallisen asioinnin ohje](https://www.op.fi/turvallinen-asiointi/huolehdi-tietoturvastasi)
- [Suomi.fi:n etusivu](https://www.suomi.fi/etusivu)
- [Suomi.fi-tunnistuksen evästeohje](https://www.suomi.fi/instructions-and-support/general-information/cookies/cookies-for-suomifi-eidentification) luettelee tunnistuspalvelun osoitteet `tunnistautuminen.suomi.fi`, `kortti.tunnistautuminen.suomi.fi` ja `oidc-adapter.tunnistaminen.suomi.fi`.
- [Verohallinnon OmaVero-ohje](https://www.vero.fi/tietoaomaverosta)
- [Kelan OmaKela-ohje](https://www.kela.fi/omakela)
- [Nordean verkkopankin osoite](https://www.nordea.fi/henkiloasiakkaat/tuki/saavutettavuusseloste-nordea-private-netbank.html) ja [Nordean evästeluettelossa mainitut verkkotunnukset](https://www.nordea.fi/sv/privat/evasteet-cloudflare.html)
- [Nordean tunnistuspalvelun saavutettavuusseloste](https://www.nordea.fi/henkiloasiakkaat/tuki/saavutettavuusseloste-tunnistuspalvelu.html) koskee osoitetta `identify.nordea.com`.
- [Nordean verkkopankkiohje](https://www.nordea.fi/henkiloasiakkaat/palvelumme/verkko-mobiilipalvelut/verkkopankki.html)
- [S-Pankin kirjautumisohje](https://www.s-pankki.fi/fi/asiakaspalvelu/ukk/miten-kirjaudun-verkkopankkiin/)
- [Traficomin Oma asiointi -ohje](https://www.traficom.fi/fi/asioi-kanssamme/oma-asiointi-palvelu)
- [Poliisin neuvontapalvelu](https://poliisi.fi/neuvontapalvelu)

## Tunnusvaroitus

Laajennuksen sisältöskripti (`content.js`) toimii jokaisella http- ja https-sivulla. Kun käyttäjä siirtyy tunnus-, salasana-, tunnusluku- tai korttikenttään sivulla, joka ei kuulu listatulle organisaatiolle, skripti poimii sivulta otsikon, otsikkotasot, lomakkeen ympäristön tekstit ja enintään 20 000 merkkiä leipätekstiä ja antaa ne laajennuksen taustaprosessille. Taustaprosessi pisteyttää sivun (`phishing.js`) ja vastaa, näytetäänkö varoitus. Tietoja ei lähetetä laajennuksen ulkopuolelle eikä tallenneta.

Pisteytyksen osat:

| Havainto | Pisteet |
| --- | --- |
| Osoite muistuttaa listattua palvelua | 50 |
| Palvelun nimi lomakkeessa / sivun otsikossa (yhteensä enintään 35) | 25 / 20 |
| Palvelun nimi vain leipätekstissä | 5 |
| Pankki- tai tunnistustavan valinta (vähintään neljä palvelua) | 20 |
| Tunnistautumissanasto (tunnusluku, pankkitunnukset, tunnistaudu …), enintään kolme | 10 kpl |
| Kiirehtivä houkutin (tili lukittu, veronpalautus, vahvista tietosi …) | 10 |
| Ilmainen julkaisu- tai tunnelipalvelu (pages.dev, netlify.app …) tai IP-osoite | 20 |
| Salasana salaamattomalla yhteydellä | 10 |
| Lomake lähettää tiedot toiselle sivustolle | 10 |

Varoitus näytetään, kun pisteitä on vähintään 50 ja sivu viittaa johonkin listattuun palveluun. Pelkkä tavallinen kirjautumissivu ei siis koskaan varoita. Luottamustasot:

| Taso | Merkki | Sisältötarkistus |
| --- | --- | --- |
| Varmennettu asiointiosoite (`origins`) | vihreä ✓ | ohitetaan |
| Organisaation muu osoite (`domains`) | keltainen ✓ | täysi tarkistus, myös organisaation oma nimi lasketaan; ei jäljitelmäpisteitä osoitteesta |
| Tuntematon osoite | ei merkkiä | jäljitelmä- ja sisältötarkistus |

Organisaation muulla osoitteella oman tunnuslomakkeen sisältävä sivu voi siis saada varoituksen. Se on tietoinen valinta, koska kaapattu aliverkkotunnus olisi muuten huijarille paras paikka. Aidot kirjautumissivut lisätään `origins`-listaan. Tunnistusvälittäjien `domains` on rajattu täsmällisiin osoitteisiin (`tunnistus.telia.fi`, `auth-prod.megical.com`). Varoituksesta voi siirtyä aidolle palvelulle tai jatkaa omalla vastuulla, jolloin samalla sivulla ei varoiteta uudelleen. Sivu arvioidaan etukäteen heti, kun sille ilmestyy tunnuskenttä, joten varoitus tulee yleensä jo kenttään siirryttäessä. Jos arvio on vielä kesken, kirjoittaminen, liittäminen ja raahaaminen tunnuskenttään odottavat sen valmistumista (enintään kaksi sekuntia; jos arvio kestää yli 150 ms, kentän alle tulee teksti ”Osoitevahti tarkistaa sivua…”), joten varoitus tulee aina ennen ensimmäistä merkkiä. Sisältöskripti ei lue kenttiin kirjoitettuja arvoja, ainoastaan lähetyspainikkeiden tekstit. Jos salasanan hallinta täyttää lomakkeen ilman kenttään siirtymistä, epäilyttäväksi todetun lomakkeen lähetys pysäytetään varoitukseen. Tilamerkki muuttuu punaiseksi, kun sivu on todettu epäilyttäväksi.

Laajennus tarvitsee tätä varten oikeuden lukea sivuja kaikilla sivustoilla. Selain kertoo siitä asennettaessa.

## Estolista

`extension/blocklist.json` on allekirjoitettu paikallinen estolista. Listattu verkkotunnus estää myös aliverkkotunnuksensa. Estolistan sivulla varoitus näytetään heti sivun avautuessa, ja tilamerkki on punainen. `blocklist.js` hyväksyy sekä JSON-listan että rivikohtaisen tekstisyötteen (verkkotunnus tai URL rivillä, `#`-kommentit), joten esimerkiksi Kyberturvallisuuskeskuksen syöte voidaan myöhemmin kytkeä sellaisenaan. Ulkoisen syötteen lataaminen vaatii erillisen päätöksen syötteen allekirjoituksesta ja verkko-oikeudesta, eikä sitä ole vielä toteutettu.

Osoitelista on tiedostossa `extension/services.json`. Julkaisua ennen on tarkistettava selaimissa tilamerkin päivittyminen uudelleenohjauksissa ja selaimen TLS-virhesivuilla sekä käytävä läpi tuettujen palveluiden kirjautumispolut.

## Eheyden tarkistus

Käytä Node.js 24:ää tai uudempaa. Aja luotettavassa projektikopiossa `node release.cjs` ennen asennusta. Se vertaa extension-kansion tiedostoja allekirjoitettuun luetteloon ja tarkistaa Ed25519-allekirjoituksen avaimella `release.pub`. Myös uusi ylimääräinen tiedosto keskeyttää tarkistuksen. Säilytä julkinen avain ja tarkistin erikseen luotettavassa paikassa. Tarkista lataamasi ZIP-paketin SHA-256 luotettavasta lähteestä ennen sen sisältämien komentojen ajamista.

Laajennus tarkistaa luettelon allekirjoituksen ja lueteltujen tiedostojen SHA-256-tiivisteet taustaprosessin käynnistyessä ja ponnahdusikkunan avaamisen yhteydessä. Onnistunut tarkistus pidetään muistissa taustaprosessin elinajan, epäonnistunut yritetään uudelleen seuraavalla kerralla. Virheestä kertoo ERR-merkki tai ponnahdusikkunan virheilmoitus. Myös selaimen puuttuva Ed25519-tuki estää varmennuksen, joten manifest vaatii Chrome 137:n tai Firefox 129:n. Lataa laajennus uudelleen, kun olet palauttanut ehjän kopion.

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

Aja `node --test` projektin juuresta. Testit kattavat osoitevertailun, tunnetut kalasteluosoitemallit, sivujen pisteytyksen tyypillisillä huijaussivuilla ja väärien hälytysten kannalta hankalilla sivuilla (uutisartikkeli, verkkokaupan kassa, tavallinen kirjautuminen), estolistan ja eheystarkistuksen ilman selainta. GitHub Actions ajaa testit ja `node release.cjs` -tarkistuksen jokaisesta pushista, joten allekirjoittamaton muutos näkyy punaisena.

## Lisenssi

[EUPL-1.2](LICENSE)
