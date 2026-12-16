globalThis.verifyPackage = async function verifyPackage(read) {
  const publicKey = "MCowBQYDK2VwAyEAPrdyxCMx9UlEIyF2En5XGsgFSVquwy1kcwgCH/4MXEQ=";
  const decode = value => Uint8Array.from(atob(value), char => char.charCodeAt(0));
  const key = await crypto.subtle.importKey("spki", decode(publicKey), "Ed25519", false, ["verify"]);
  const decoder = new TextDecoder("utf-8", { fatal: true });
  const { signature, files } = JSON.parse(decoder.decode(await read("integrity.json")));
  const payload = new TextEncoder().encode(JSON.stringify(files));
  if (!await crypto.subtle.verify("Ed25519", key, decode(signature), payload)) {
    throw new Error("Invalid signature");
  }

  const data = {};
  await Promise.all(Object.entries(files).map(async ([name, expected]) => {
    const bytes = await read(name);
    const digest = await crypto.subtle.digest("SHA-256", bytes);
    if (btoa(String.fromCharCode(...new Uint8Array(digest))) !== expected) {
      throw new Error("Modified file: " + name);
    }
    if (name === "services.json") data.services = JSON.parse(decoder.decode(bytes));
    if (name === "blocklist.json") data.blocklist = JSON.parse(decoder.decode(bytes));
  }));
  if (!Array.isArray(data.services)) throw new Error("Missing services");
  if (!Array.isArray(data.blocklist?.domains)) throw new Error("Missing blocklist");
  return data;
};

// Verifies the signed package and returns { services, blocklist }.
globalThis.loadVerifiedData = function loadVerifiedData() {
  const runtime = (globalThis.browser ?? chrome).runtime;
  return verifyPackage(async name => {
    const response = await fetch(runtime.getURL(name), { cache: "no-store" });
    if (!response.ok) throw new Error("Unavailable file: " + name);
    return response.arrayBuffer();
  });
};
