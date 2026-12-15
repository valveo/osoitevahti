(() => {
  const confusables = {
    "0": "o", "1": "l", "3": "e", "4": "a", "5": "s", "7": "t",
    "а": "a", "в": "b", "е": "e", "ё": "e", "к": "k", "м": "m", "н": "h", "о": "o", "р": "p",
    "с": "c", "т": "t", "у": "y", "х": "x", "і": "i", "ї": "i", "ј": "j", "ѕ": "s", "ԁ": "d",
    "ӏ": "l", "ԛ": "q", "ԝ": "w", "ɑ": "a", "ɡ": "g", "ı": "i", "ł": "l", "ø": "o", "ß": "ss",
    "α": "a", "β": "b", "ε": "e", "ι": "i", "κ": "k", "ν": "v", "ο": "o", "ρ": "p", "τ": "t",
    "υ": "u", "χ": "x",
  };

  const riskWords = [
    "pankki", "bank", "login", "kirjaud", "tunnist", "asiointi", "secure", "turva", "verify",
    "vahvist", "auth", "tili", "maksu", "palautus", "refund",
  ];

  function adapt(delta, points, first) {
    delta = first ? Math.floor(delta / 700) : delta >> 1;
    delta += Math.floor(delta / points);
    let k = 0;
    for (; delta > 455; k += 36) delta = Math.floor(delta / 35);
    return k + Math.floor(36 * delta / (delta + 38));
  }

  // RFC 3492 decoder for xn-- labels, so that homoglyph domains can be compared by their letters.
  function decodePunycode(input) {
    const output = [];
    const basic = Math.max(input.lastIndexOf("-"), 0);
    for (let j = 0; j < basic; j++) output.push(input.charCodeAt(j));
    let i = 0, n = 128, bias = 72;
    for (let index = basic > 0 ? basic + 1 : 0; index < input.length;) {
      const old = i;
      let weight = 1;
      for (let k = 36; ; k += 36) {
        if (index >= input.length) throw new Error("Invalid punycode");
        const code = input.charCodeAt(index++);
        const digit = code >= 48 && code <= 57 ? code - 22
          : code >= 97 && code <= 122 ? code - 97 : 36;
        if (digit >= 36) throw new Error("Invalid punycode");
        i += digit * weight;
        const t = k <= bias ? 1 : k >= bias + 26 ? 26 : k - bias;
        if (digit < t) break;
        weight *= 36 - t;
      }
      bias = adapt(i - old, output.length + 1, old === 0);
      n += Math.floor(i / (output.length + 1));
      i %= output.length + 1;
      output.splice(i++, 0, n);
    }
    return String.fromCodePoint(...output);
  }

  function toUnicode(hostname) {
    return hostname.split(".").map(label => {
      if (!label.startsWith("xn--")) return label;
      try {
        return decodePunycode(label.slice(4));
      } catch {
        return label;
      }
    }).join(".");
  }

  // Reduces a host to the letters a person would read, e.g. "nоrdеа" (Cyrillic) and "n0rdea" to "nordea".
  function skeleton(text) {
    return Array.from(text.toLowerCase().normalize("NFKD").replace(/\p{M}/gu, ""))
      .map(char => confusables[char] ?? char)
      .join("")
      .replace(/rn/g, "m")
      .replace(/vv/g, "w");
  }

  function distance(a, b) {
    const rows = Array.from({ length: a.length + 1 }, (_, i) => [i]);
    for (let j = 1; j <= b.length; j++) rows[0][j] = j;
    for (let i = 1; i <= a.length; i++) {
      for (let j = 1; j <= b.length; j++) {
        const cost = a[i - 1] === b[j - 1] ? 0 : 1;
        rows[i][j] = Math.min(rows[i - 1][j] + 1, rows[i][j - 1] + 1, rows[i - 1][j - 1] + cost);
        if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) {
          rows[i][j] = Math.min(rows[i][j], rows[i - 2][j - 2] + 1);
        }
      }
    }
    return rows[a.length][b.length];
  }

  function isTypo(token, brand) {
    if (token === brand || Math.abs(token.length - brand.length) > 1) return false;
    if (distance(token, brand) !== 1) return false;
    if (brand.length >= 7) return true;
    if (brand.length < 5) return false;
    // Short names: only swapped or doubled letters, to avoid flagging ordinary words.
    if (token.length === brand.length) return [...token].sort().join("") === [...brand].sort().join("");
    return token.length === brand.length + 1 && [...token].some((char, i) => char === token[i - 1] &&
      token.slice(0, i) + token.slice(i + 1) === brand);
  }

  const hostOf = origin => new URL(origin).hostname;
  const domainsOf = service => [...(service.domains ?? []), ...service.origins.map(hostOf)];
  const owns = (domain, hostname) => hostname === domain || hostname.endsWith("." + domain);

  function resembles(text, service) {
    if (!text) return false;
    const shape = skeleton(toUnicode(text));
    const dotted = "." + shape.replace(/-/g, ".") + ".";
    const labels = shape.split(".");
    const joined = (labels.length > 1 ? labels.slice(0, -1) : labels).join("").replace(/-/g, "");
    const tokens = shape.split(/[.\-_@:]+/).filter(Boolean);

    if (domainsOf(service).some(domain => dotted.includes("." + skeleton(domain) + "."))) return true;

    const brands = (service.brands ?? []).map(skeleton);
    if (brands.some(brand => joined.includes(brand))) return true;
    if (brands.some(brand => [...tokens, ...labels.map(label => label.replace(/-/g, ""))]
      .some(token => isTypo(token, brand)))) return true;

    const risky = riskWords.some(word => joined.includes(word));
    return risky && (service.tokens ?? []).map(skeleton).some(word => tokens.includes(word));
  }

  function safeDecode(text) {
    try {
      return decodeURIComponent(text);
    } catch {
      return text;
    }
  }

  globalThis.checkAddress = function checkAddress(address, services) {
    let url;
    try {
      url = new URL(address);
    } catch {
      return { status: "unknown" };
    }

    if (url.protocol !== "https:" && url.protocol !== "http:") {
      return { status: "unknown" };
    }

    const host = url.host;
    const owner = services.find(service => domainsOf(service).some(domain => owns(domain, url.hostname)));
    if (owner) {
      const warning = reason => ({ status: "warning", reason, service: owner, host });
      if (url.username || url.password) return warning("credentials");
      if (url.protocol !== "https:") return warning("insecure");
      if (url.port) return warning("port");
      if (owner.origins.includes(url.origin)) return { status: "verified", service: owner, host };
      return { status: "related", service: owner, host };
    }

    const similar = services.find(service =>
      resembles(url.hostname, service) || resembles(safeDecode(url.username), service));
    if (similar) return { status: "warning", reason: "lookalike", service: similar, host };
    return { status: "unknown", host };
  };
})();
