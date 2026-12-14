import "server-only";
import {
  createHmac,
  createPublicKey,
  randomBytes,
  timingSafeEqual,
  verify,
} from "node:crypto";

export const SESSION_COOKIE = "sv_session";
export const NONCE_COOKIE = "sv_nonce";
const NONCE_TTL_MS = 5 * 60_000;

function secret() {
  const s = process.env.SESSION_SECRET;
  if (!s) throw new Error("SESSION_SECRET is not set.");
  return s;
}

function mac(value: string) {
  return createHmac("sha256", secret()).update(value).digest("base64url");
}

export function seal(value: string) {
  return `${value}.${mac(value)}`;
}

export function unseal(token: string | undefined) {
  if (!token) return null;
  const cut = token.lastIndexOf(".");
  if (cut < 0) return null;
  const value = token.slice(0, cut);
  const a = Buffer.from(token.slice(cut + 1));
  const b = Buffer.from(mac(value));
  return a.length === b.length && timingSafeEqual(a, b) ? value : null;
}

// Who clicked, without keeping their IP: a keyed hash, only comparable to itself.
export function fingerprint(value: string) {
  return mac(`visitor:${value}`).slice(0, 22);
}

export function newNonce() {
  return `${randomBytes(16).toString("hex")}:${Date.now() + NONCE_TTL_MS}`;
}

export function nonceValid(nonce: string) {
  const expires = Number(nonce.split(":")[1]);
  return Number.isFinite(expires) && expires > Date.now();
}

// The exact text the wallet signs; the server rebuilds it to check the signature.
export function signInMessage(address: string, nonce: string) {
  return `Sign in to Solvive\n\nWallet: ${address}\nNonce: ${nonce.split(":")[0]}\n\nThis costs nothing and sends no transaction.`;
}

const ALPHABET = "123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz";

function base58(text: string) {
  let n = BigInt(0);
  for (const ch of text) {
    const i = ALPHABET.indexOf(ch);
    if (i < 0) throw new Error("Not base58.");
    n = n * BigInt(58) + BigInt(i);
  }
  const bytes: number[] = [];
  while (n > BigInt(0)) {
    bytes.unshift(Number(n % BigInt(256)));
    n /= BigInt(256);
  }
  for (const ch of text) {
    if (ch !== "1") break;
    bytes.unshift(0);
  }
  return Buffer.from(bytes);
}

// A Solana address is the raw 32-byte ed25519 public key; Node wants it wrapped as SPKI.
const ED25519_SPKI = Buffer.from("302a300506032b6570032100", "hex");

export function signedBy(address: string, message: string, signature: Buffer) {
  try {
    const key = base58(address);
    if (key.length !== 32) return false;
    const publicKey = createPublicKey({
      key: Buffer.concat([ED25519_SPKI, key]),
      format: "der",
      type: "spki",
    });
    return verify(null, Buffer.from(message), publicKey, signature);
  } catch {
    return false;
  }
}
