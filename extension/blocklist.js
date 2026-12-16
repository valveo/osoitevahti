(() => {
  // Turns a block list into a set of lower-case host names. Accepts the bundled
  // blocklist.json object or a plain text feed with one domain or URL per line
  // and # comments, so that an external feed can later be plugged in as is.
  function normalizeEntry(entry) {
    let text = String(entry ?? "").trim().toLowerCase();
    if (!text || text.startsWith("#")) return null;
    text = text.split(/\s+/)[0];
    try {
      let host = new URL(text.includes("://") ? text : "http://" + text).hostname;
      host = host.replace(/^\*\./, "").replace(/\.$/, "");
      return host.includes(".") ? host : null;
    } catch {
      return null;
    }
  }

  globalThis.parseBlocklist = function parseBlocklist(input) {
    const entries = typeof input === "string" ? input.split(/\r?\n/)
      : Array.isArray(input) ? input
      : input?.domains ?? [];
    return new Set(entries.map(normalizeEntry).filter(Boolean));
  };

  // A listed domain also blocks its subdomains: "huijaus.example" blocks "www.huijaus.example".
  globalThis.isBlocked = function isBlocked(hostname, blocked) {
    if (!hostname || !blocked?.size) return false;
    let host = hostname.toLowerCase().replace(/\.$/, "");
    while (host) {
      if (blocked.has(host)) return true;
      const dot = host.indexOf(".");
      if (dot < 0) return false;
      host = host.slice(dot + 1);
    }
    return false;
  };
})();
