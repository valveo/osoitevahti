(() => {
  // Runs on every web page. It reads a few snippets of the page only to judge
  // it locally in the extension (phishing.js); nothing is sent off the device
  // or stored. The user can always dismiss a warning and continue.
  const api = globalThis.browser ?? chrome;
  if (window.top !== window || !/^https?:$/.test(location.protocol)) return;

  const credentialPattern = /\b(tunnus|kayttaja|user|login|account|asiakasnumer|henkilotunnu|hetu|card|kortti|cc number|cc csc|cvv|cvc|pin|otp|one time|vahvistuskoodi|turvakoodi|salasana|password)/;
  const credentialAutocomplete = /username|current-password|new-password|cc-number|cc-csc|one-time-code/;
  const textTypes = new Set(["", "text", "email", "tel", "number"]);

  const flatten = text => String(text ?? "").toLowerCase().normalize("NFKD").replace(/\p{M}/gu, "")
    .replace(/[^a-z0-9]+/g, " ");

  let verdict = null;
  let verdictAt = 0;
  let verdictUrl = "";
  let dismissed = false;
  let open = false;

  function isCredentialField(element) {
    if (!(element instanceof HTMLInputElement) || element.disabled || element.readOnly) return false;
    const type = element.type.toLowerCase();
    if (type === "password") return true;
    if (!textTypes.has(type)) return false;
    if (credentialAutocomplete.test(element.autocomplete)) return true;
    const labels = Array.from(element.labels ?? [], label => label.textContent).join(" ");
    return credentialPattern.test(flatten([element.name, element.id, element.placeholder,
      element.getAttribute("aria-label"), labels].join(" ")));
  }

  function credentialFields() {
    return Array.from(document.querySelectorAll("input")).filter(isCredentialField);
  }

  const clip = (text, length) => String(text ?? "").replace(/\s+/g, " ").trim().slice(0, length);

  // The text around the credential fields: labels, buttons, logos and headings of the form.
  function contextOf(field) {
    let area = field.form;
    if (!area) {
      area = field;
      for (let i = 0; i < 4 && area.parentElement && area.parentElement !== document.body; i++) {
        area = area.parentElement;
      }
    }
    const parts = [area.innerText];
    for (const element of area.querySelectorAll("input, button, img, [aria-label], [title]")) {
      parts.push(element.placeholder, element.value && element.type === "submit" ? element.value : "",
        element.getAttribute("aria-label"), element.getAttribute("title"), element.getAttribute("alt"));
      const src = element.getAttribute("src");
      if (src && !src.startsWith("data:")) parts.push(src.split(/[?#]/)[0].split("/").pop());
    }
    return { text: parts.filter(Boolean).join(" "), action: field.form?.getAttribute("action") ?? "" };
  }

  function collectPage() {
    const fields = credentialFields();
    const contexts = fields.slice(0, 5).map(contextOf);
    const siteName = document.querySelector('meta[property="og:site_name"]')?.content;
    const logos = Array.from(document.querySelectorAll("header img, img[alt]"), img =>
      img.alt + " " + (img.getAttribute("src") ?? "").split(/[?#]/)[0].split("/").pop()).slice(0, 20);
    return {
      title: clip([document.title, siteName].join(" "), 300),
      headings: clip(Array.from(document.querySelectorAll("h1, h2, h3, legend"),
        element => element.textContent).join(" ") + " " + logos.join(" "), 2000),
      formText: clip(contexts.map(context => context.text).join(" "), 4000),
      formActions: contexts.map(context => context.action).filter(Boolean),
      bodyText: clip(document.body?.innerText, 20000),
      hasPassword: fields.some(field => field.type === "password"),
    };
  }

  async function assess(full) {
    if (verdict && verdictUrl === location.href && Date.now() - verdictAt < 5000) return verdict;
    const page = full ? collectPage() : {};
    const result = await api.runtime.sendMessage({ type: "assess", page });
    if (full || result?.level === "blocked") {
      verdict = result;
      verdictAt = Date.now();
      verdictUrl = location.href;
    }
    return result;
  }

  const reasonTexts = {
    blocklist: "Osoite on Osoitevahdin estolistalla.",
    lookalike: "Osoite muistuttaa palvelun osoitetta, mutta ei kuulu sille.",
    brand: "Sivu käyttää palvelun nimeä, vaikka osoite ei kuulu palvelulle.",
    selector: "Sivu jäljittelee pankin tai tunnistustavan valintaa.",
    auth: "Sivu pyytää pankkitunnuksia, tunnuslukuja tai henkilötietoja.",
    lure: "Sivulla on huijauksille tyypillisiä kiirehtiviä viestejä.",
    hosting: "Sivu on ilmaisessa julkaisupalvelussa, jota huijarit käyttävät usein.",
    ip: "Osoitteena on pelkkä IP-osoite.",
    insecure: "Yhteys ei ole salattu.",
    crossSite: "Lomake lähettää tiedot toiselle sivustolle.",
  };

  const style = `
    :host { all: initial; }
    .backdrop { position: fixed; inset: 0; z-index: 2147483647; display: grid; place-items: center;
      background: rgba(24, 24, 27, .72); font: 16px/1.45 system-ui, -apple-system, "Segoe UI", sans-serif; }
    .dialog { box-sizing: border-box; width: min(34rem, calc(100vw - 2rem)); max-height: calc(100vh - 2rem);
      overflow: auto; padding: 1.5rem; border-radius: 12px; background: #fff; color: #18181b;
      border-top: 8px solid #a52822; box-shadow: 0 12px 40px rgba(0, 0, 0, .35); }
    h1 { margin: 0 0 .75rem; font-size: 1.35rem; color: #a52822; }
    p { margin: 0 0 .75rem; }
    ul { margin: 0 0 1rem; padding-left: 1.25rem; }
    .host { font-family: ui-monospace, monospace; word-break: break-all; }
    .buttons { display: flex; flex-wrap: wrap; gap: .75rem; margin-top: 1rem; }
    button { font: inherit; padding: .6rem 1rem; border-radius: 8px; cursor: pointer; border: 2px solid #176343; }
    .leave { background: #176343; color: #fff; font-weight: 600; }
    .stay { background: #fff; color: #3f3f46; border-color: #a1a1aa; }
    button:focus-visible { outline: 3px solid #2563eb; outline-offset: 2px; }
    .brand { margin-top: 1rem; font-size: .85rem; color: #52525b; }`;

  function showWarning(result, field) {
    if (open || dismissed) return;
    open = true;
    field?.blur();
    const host = document.createElement("osoitevahti-warning");
    const root = host.attachShadow({ mode: "closed" });
    const name = result.service?.name;
    const blocked = result.level === "blocked";
    const make = (tag, text, className) => {
      const element = document.createElement(tag);
      if (text) element.textContent = text;
      if (className) element.className = className;
      return element;
    };

    const backdrop = make("div", "", "backdrop");
    const dialog = make("div", "", "dialog");
    dialog.setAttribute("role", "alertdialog");
    dialog.setAttribute("aria-modal", "true");
    const heading = make("h1", blocked ? "Tunnettu huijaussivu" : "Varoitus: tämä voi olla huijaussivu");
    heading.id = "osoitevahti-title";
    dialog.setAttribute("aria-labelledby", heading.id);
    const lead = make("p", name && !blocked
      ? `Sivu näyttää palvelulta ${name}, mutta osoite ei kuulu sille:`
      : "Osoite:");
    const address = make("p", location.hostname, "host");
    const advice = make("p", "Älä syötä tunnuksia, tunnuslukuja, henkilötunnusta tai korttitietoja. " +
      (name ? `Avaa ${name} kirjoittamalla osoite itse tai Osoitevahdin linkistä.`
        : "Avaa palvelu kirjoittamalla osoite itse tai Osoitevahdin linkistä."));
    const list = make("ul");
    for (const reason of result.reasons ?? []) {
      if (reasonTexts[reason]) list.append(make("li", reasonTexts[reason]));
    }
    const buttons = make("div", "", "buttons");
    const leave = make("button", name ? `Siirry palveluun ${name}` : "Poistu sivulta", "leave");
    const stay = make("button", "Jatka omalla vastuulla", "stay");
    buttons.append(leave, stay);
    const brand = make("p", "Varoituksen näyttää Osoitevahti-selainlaajennus. Sivun tietoja ei lähetetä minnekään.", "brand");
    dialog.append(heading, lead, address, list, advice, buttons, brand);
    backdrop.append(dialog);
    root.append(make("style", style), backdrop);

    leave.addEventListener("click", () => {
      const home = result.service?.home;
      if (home && /^https:\/\//.test(home)) location.assign(home);
      else if (history.length > 1) history.back();
      else location.replace("about:blank");
    });
    stay.addEventListener("click", () => {
      dismissed = true;
      open = false;
      host.remove();
    });
    // Keep keyboard focus inside the dialog.
    root.addEventListener("keydown", event => {
      if (event.key !== "Tab") return;
      event.preventDefault();
      (root.activeElement === leave ? stay : leave).focus();
    });

    (document.body ?? document.documentElement).append(host);
    leave.focus();
  }

  const warns = result => result?.level === "suspicious" || result?.level === "blocked";

  document.addEventListener("focusin", event => {
    const field = event.composedPath?.()[0] ?? event.target;
    if (dismissed || open || !isCredentialField(field)) return;
    assess(true).then(result => {
      if (warns(result)) showWarning(result, field);
    }).catch(() => {});
  }, true);

  // Password managers can fill a form without focusing it: stop a known-bad submit.
  document.addEventListener("submit", event => {
    if (dismissed || !warns(verdict) || verdictUrl !== location.href) return;
    event.preventDefault();
    event.stopImmediatePropagation();
    showWarning(verdict);
  }, true);

  api.runtime.onMessage.addListener((message, _sender, respond) => {
    if (message?.type === "verdict") respond({ verdict, dismissed });
  });

  // Blocked addresses get the warning immediately; other pages are assessed
  // once in advance if they show a credential field, to light the badge.
  assess(false).then(result => {
    if (result?.level !== "blocked") return;
    const show = () => showWarning(result);
    if (document.body) show();
    else document.addEventListener("DOMContentLoaded", show, { once: true });
  }).catch(() => {});

  function prefetch() {
    if (credentialFields().length) assess(true).catch(() => {});
  }
  if (document.readyState === "complete") prefetch();
  else window.addEventListener("load", () => setTimeout(prefetch, 500), { once: true });
})();
