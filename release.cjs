const fs = require("node:fs");
const path = require("node:path");
const crypto = require("node:crypto");

const directory = path.join(__dirname, "extension");
const index = path.join(directory, "integrity.json");
const publicKey = crypto.createPublicKey({
  key: Buffer.from(fs.readFileSync(path.join(__dirname, "release.pub"), "ascii"), "base64"),
  type: "spki", format: "der",
});

function inventory() {
  const files = {};
  for (const name of fs.readdirSync(directory).sort()) {
    if (name === "integrity.json") continue;
    const file = path.join(directory, name);
    if (!fs.lstatSync(file).isFile()) throw new Error("Unexpected entry: " + name);
    files[name] = crypto.createHash("sha256").update(fs.readFileSync(file)).digest("base64");
  }
  return files;
}

const files = inventory();
const payload = Buffer.from(JSON.stringify(files));
if (process.argv[2] === "--sign") {
  const privateKey = crypto.createPrivateKey({
    key: Buffer.from(fs.readFileSync(0, "ascii").trim(), "base64"),
    type: "pkcs8", format: "der",
  });
  const signature = crypto.sign(null, payload, privateKey).toString("base64");
  if (!crypto.createPublicKey(privateKey).equals(publicKey)) throw new Error("Wrong signing key");
  fs.writeFileSync(index, JSON.stringify({ files, signature }, null, 2) + "\n");
}

const signed = JSON.parse(fs.readFileSync(index, "utf8"));
if (JSON.stringify(signed.files) !== payload.toString() ||
    !crypto.verify(null, payload, publicKey, Buffer.from(signed.signature, "base64"))) {
  throw new Error("Invalid signature or modified extension");
}
console.log("Verified", Object.keys(files).length, "files");
