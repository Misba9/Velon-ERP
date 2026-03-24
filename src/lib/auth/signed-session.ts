/**
 * Edge-safe HMAC-signed payloads for admin and dev-mock sessions.
 */

const ALGO = { name: "HMAC", hash: "SHA-256" } as const;

function utf8(s: string): Uint8Array {
  return new TextEncoder().encode(s);
}

function fromBase64Url(s: string): Uint8Array {
  const pad = s.length % 4 === 0 ? "" : "=".repeat(4 - (s.length % 4));
  const b64 = s.replace(/-/g, "+").replace(/_/g, "/") + pad;
  const bin = atob(b64);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

function toBase64Url(bytes: Uint8Array): string {
  let bin = "";
  for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]!);
  return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

export async function signSessionPayload(
  payload: Record<string, unknown>,
  secret: string
): Promise<string> {
  const payloadJson = JSON.stringify(payload);
  const key = await crypto.subtle.importKey(
    "raw",
    utf8(secret) as BufferSource,
    ALGO,
    false,
    ["sign"]
  );
  const sig = await crypto.subtle.sign(
    "HMAC",
    key,
    utf8(payloadJson) as BufferSource
  );
  return toBase64Url(utf8(payloadJson)) + "." + toBase64Url(new Uint8Array(sig));
}

export async function verifySessionPayload(
  token: string,
  secret: string
): Promise<Record<string, unknown> | null> {
  const dot = token.indexOf(".");
  if (dot === -1) return null;
  const payloadPart = token.slice(0, dot);
  const sigPart = token.slice(dot + 1);
  let payloadJson: string;
  try {
    payloadJson = new TextDecoder().decode(fromBase64Url(payloadPart));
  } catch {
    return null;
  }
  const key = await crypto.subtle.importKey(
    "raw",
    utf8(secret) as BufferSource,
    ALGO,
    false,
    ["verify"]
  );
  let sig: Uint8Array;
  try {
    sig = fromBase64Url(sigPart);
  } catch {
    return null;
  }
  const ok = await crypto.subtle.verify(
    "HMAC",
    key,
    sig as BufferSource,
    utf8(payloadJson) as BufferSource
  );
  if (!ok) return null;
  let data: Record<string, unknown>;
  try {
    data = JSON.parse(payloadJson) as Record<string, unknown>;
  } catch {
    return null;
  }
  const exp = data.exp;
  if (typeof exp === "number" && exp < Date.now()) return null;
  return data;
}
