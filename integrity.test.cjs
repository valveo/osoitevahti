const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
require("./extension/integrity.js");

const read = name => fs.readFileSync(path.join(__dirname, "extension", name));
const index = JSON.parse(read("integrity.json"));

test("Signed services and block list match the bundled files", async () => {
  assert.deepEqual(await verifyPackage(read), {
    services: JSON.parse(read("services.json")),
    blocklist: JSON.parse(read("blocklist.json")),
  });
});

for (const file of Object.keys(index.files)) {
  test("Reject modified " + file, async () => {
    await assert.rejects(verifyPackage(name => {
      const bytes = read(name);
      if (name === file) bytes[0] ^= 1;
      return bytes;
    }), /Modified file/);
  });
}

test("Reject a forged checksum even when the file is replaced", async () => {
  const changed = Buffer.from("[]");
  const forged = JSON.parse(read("integrity.json"));
  forged.files["services.json"] = require("node:crypto").createHash("sha256").update(changed).digest("base64");
  await assert.rejects(verifyPackage(name => {
    if (name === "integrity.json") return Buffer.from(JSON.stringify(forged));
    if (name === "services.json") return changed;
    return read(name);
  }), /Invalid signature/);
});

test("Missing files fail closed", async () => {
  await assert.rejects(verifyPackage(name => {
    if (name === "services.json") throw new Error("missing");
    return read(name);
  }), /missing/);
});
