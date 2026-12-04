// Verifikasi token sesi Clerk tanpa library dan tanpa secret key.
// Kunci publik diambil dari JWKS Clerk, lalu tanda tangan RS256 dicek dengan Web Crypto.

const ISSUER = "https://outgoing-sunfish-8399.clerk.accounts.dev";
const JWKS_URL = ISSUER + "/.well-known/jwks.json";

const kunciCache: Record<string, CryptoKey> = {};

function base64UrlBytes(s: string): Uint8Array {
  let b = s.replace(/-/g, "+").replace(/_/g, "/");
  while (b.length % 4) b += "=";
  return Uint8Array.from(atob(b), (c) => c.charCodeAt(0));
}

async function ambilKunci(kid: string): Promise<CryptoKey | null> {
  if (kunciCache[kid]) return kunciCache[kid];

  const res = await fetch(JWKS_URL);
  const { keys } = (await res.json()) as { keys: any[] };
  for (const jwk of keys) {
    const key = await crypto.subtle.importKey(
      "jwk",
      jwk,
      { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" },
      false,
      ["verify"]
    );
    kunciCache[jwk.kid] = key;
  }
  return kunciCache[kid] || null;
}

// Mengembalikan user id (sub) jika token valid, selain itu null.
export async function ambilUserId(request: Request): Promise<string | null> {
  const header = request.headers.get("Authorization") || "";
  const token = header.startsWith("Bearer ") ? header.slice(7) : "";
  const bagian = token.split(".");
  if (bagian.length !== 3) return null;

  try {
    const dec = new TextDecoder();
    const headerJson = JSON.parse(dec.decode(base64UrlBytes(bagian[0])));
    const payload = JSON.parse(dec.decode(base64UrlBytes(bagian[1])));

    const key = await ambilKunci(headerJson.kid);
    if (!key) return null;

    const valid = await crypto.subtle.verify(
      "RSASSA-PKCS1-v1_5",
      key,
      base64UrlBytes(bagian[2]),
      new TextEncoder().encode(bagian[0] + "." + bagian[1])
    );
    if (!valid) return null;
    if (payload.iss !== ISSUER) return null;
    if (payload.exp * 1000 < Date.now()) return null;

    return payload.sub as string;
  } catch {
    return null;
  }
}

export function respon(data: unknown, status = 200): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}
