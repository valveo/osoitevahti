(() => {
  // Scores a page that asks for credentials. The content script collects a few
  // text snippets from the page; nothing is sent anywhere or stored. The score
  // only matters on pages that are not on the official list, and a page is
  // flagged only when it also points at one of the listed services.

  const THRESHOLD = 50;

  // Word stems after normalize(): lower case, no diacritics, punctuation as spaces.
  const authStems = [
    "verkkopankki", "pankkitunnu", "tunnistau", "tunnuslu", "avainluku", "henkilollisyy",
    "henkilotunnu", "kayttajatunnu", "asiakasnumer", "mobiilivarmen", "valitse pankki",
    "valitse tunnistustapa", "pin koodi", "kortin numer", "turvakoodi", "vahvistuskoodi",
    "netbank", "online banking", "nettbank", "bankid", "identifiera", "anvandarnamn",
  ];
  const lureStems = [
    "veronpalautu", "palautuksen", "suljettu", "lukittu", "jaadytet", "vahvista tietosi",
    "paivita tietosi", "paivita tiedot", "kiireellis", "vanhenee", "vanhentu", "tulli",
    "lahetys odottaa", "maksamaton", "epailyttava", "turvallisuussyist", "rajoitettu",
  ];
  // Free hosting, tunnels and site builders that phishing kits often use.
  const hostingSuffixes = [
    "pages.dev", "workers.dev", "netlify.app", "vercel.app", "web.app", "firebaseapp.com",
    "github.io", "gitlab.io", "glitch.me", "repl.co", "replit.app", "replit.dev", "onrender.com",
    "herokuapp.com", "azurewebsites.net", "blogspot.com", "weebly.com", "wixsite.com",
    "square.site", "webflow.io", "framer.app", "framer.website", "000webhostapp.com",
    "ngrok.io", "ngrok-free.app", "ngrok.app", "trycloudflare.com", "duckdns.org",
    "godaddysites.com", "mystrikingly.com", "carrd.co", "jimdosite.com", "sites.google.com",
    "firebasestorage.googleapis.com", "storage.googleapis.com", "r2.dev", "surge.sh",
    "fly.dev", "deno.dev", "codeberg.page", "translate.goog",
  ];

  function normalize(text) {
    return " " + String(text ?? "").toLowerCase().normalize("NFKD").replace(/\p{M}/gu, "")
      .replace(/[^a-z0-9]+/g, " ").trim() + " ";
  }

  const countStems = (text, stems) => stems.filter(stem => text.includes(" " + stem)).length;

  // Names a page would show when it pretends to be the service, e.g. "Nordea", "OP", "Suomi.fi".
  const nameCache = new WeakMap();
  function namesOf(service) {
    let cached = nameCache.get(service);
    if (!cached) {
      const names = [service.name, ...(service.brands ?? []), ...(service.pageNames ?? [])];
      cached = [...new Set(names.map(name => normalize(name).trim()).filter(name => name.length >= 2))];
      nameCache.set(service, cached);
    }
    return cached;
  }

  function mentions(text, service) {
    return namesOf(service).some(name => text.includes(" " + name + " "));
  }

  function isIpAddress(hostname) {
    return /^\d{1,3}(\.\d{1,3}){3}$/.test(hostname) || hostname.startsWith("[");
  }

  const onSuffix = (hostname, suffix) => hostname === suffix || hostname.endsWith("." + suffix);

  function siteOf(hostname) {
    return hostname.split(".").slice(-2).join(".");
  }

  globalThis.assessPage = function assessPage(page, services, blocked) {
    let url;
    try {
      url = new URL(page.url);
    } catch {
      return { level: "unknown", score: 0, reasons: [] };
    }
    if (url.protocol !== "https:" && url.protocol !== "http:") {
      return { level: "unknown", score: 0, reasons: [] };
    }

    const hostname = url.hostname;
    if (globalThis.isBlocked?.(hostname, blocked)) {
      return { level: "blocked", score: 100, reasons: ["blocklist"] };
    }

    const address = checkAddress(url.href, services);
    // Only the listed service origins skip the page check. Other hosts on an
    // organisation's domain (user content, campaign sites, subdomain takeovers)
    // are still checked, but the organisation's own name does not count there.
    if (address.status === "verified") {
      return { level: "trusted", score: 0, reasons: [], service: address.service };
    }
    const owner = address.status === "related" ? address.service : undefined;

    // Does a credential form send its data off this site, or on an organisation's
    // domain, off the organisation's own domains?
    const site = siteOf(hostname);
    const sendsAway = (page.formActions ?? []).some(action => {
      try {
        const target = new URL(action, url);
        if (!/^https?:$/.test(target.protocol)) return false;
        if (owner) {
          const check = checkAddress(target.href, services);
          return check.service !== owner || (check.status !== "verified" && check.status !== "related");
        }
        return siteOf(target.hostname) !== site;
      } catch {
        return false;
      }
    });

    // On another host of the organisation its own name is normal, unless the
    // page also has a strong sign of a takeover: credentials sent off the
    // organisation's domains or asked for over an unencrypted connection.
    const takeover = owner && (sendsAway || (url.protocol === "http:" && page.hasPassword));
    const others = owner && !takeover ? services.filter(item => item !== owner) : services;

    // Title and headings are page-wide; the form text is what surrounds the credential fields.
    const title = normalize([page.title, page.headings].join(" "));
    const form = normalize(page.formText);
    const body = normalize(page.bodyText);
    const reasons = [];
    let score = 0;
    const add = (reason, points) => {
      reasons.push(reason);
      score += points;
    };

    let service = address.status === "warning" ? address.service : undefined;
    if (service) add("lookalike", 50);

    const inForm = others.filter(item => mentions(form, item));
    const inTitle = others.filter(item => mentions(title, item));
    const inBody = others.filter(item => mentions(body, item));
    const brandPoints = (inForm.length ? 25 : 0) + (inTitle.length ? 20 : 0);
    if (brandPoints) add("brand", Math.min(brandPoints, 35));
    else if (inBody.length) add("brand", 5);
    service ??= inForm[0] ?? inTitle[0];

    // A fake bank selector lists many banks and authorities on one page.
    const mentioned = new Set([...inForm, ...inTitle, ...inBody]);
    if (mentioned.size >= 4) {
      add("selector", 20);
      service ??= others.find(item => item.name === "Suomi.fi") ?? inBody[0];
    }
    service ??= inBody[0];

    const auth = countStems(form + title, authStems);
    if (auth) add("auth", Math.min(auth, 3) * 10);
    if (countStems(body + form + title, lureStems)) add("lure", 10);

    if (isIpAddress(hostname)) add("ip", 20);
    else if (hostingSuffixes.some(suffix => onSuffix(hostname, suffix))) add("hosting", 20);
    if (url.protocol === "http:" && page.hasPassword) add("insecure", 10);
    if (sendsAway) add("crossSite", 10);

    // Without a service it could be imitating, a login page is just a login page.
    const level = service && score >= THRESHOLD ? "suspicious" : "unknown";
    return { level, score, reasons, service };
  };

  globalThis.assessPage.threshold = THRESHOLD;
})();
