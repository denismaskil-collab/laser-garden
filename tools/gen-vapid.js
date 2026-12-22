// node tools/gen-vapid.js  -> печатает VAPID-ключи для push-worker
const { generateKeyPairSync } = require("crypto");
const { publicKey, privateKey } = generateKeyPairSync("ec", { namedCurve: "P-256" });
const pj = publicKey.export({ format: "jwk" }), sj = privateKey.export({ format: "jwk" });
const pub = Buffer.concat([Buffer.from([4]), Buffer.from(pj.x, "base64url"), Buffer.from(pj.y, "base64url")]).toString("base64url");
console.log("VAPID_PUBLIC (в wrangler.toml и js/config.js):\n" + pub + "\n");
console.log("VAPID_PRIVATE_JWK (секрет: npx wrangler secret put VAPID_PRIVATE_JWK):\n" + JSON.stringify(sj));
