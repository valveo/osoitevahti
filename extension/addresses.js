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

  const service = services.find(entry => entry.origins.includes(url.origin));
  if (service && !url.username && !url.password) {
    return { status: "verified", service, host: url.host };
  }

  const similar = services.find(entry => entry.origins.some(origin => {
    const hostname = new URL(origin).hostname.replace(/^www\./, "");
    return url.hostname.includes(hostname) || url.username.toLowerCase().includes(hostname);
  }));

  return { status: similar ? "warning" : "unknown", service: similar, host: url.host };
};
