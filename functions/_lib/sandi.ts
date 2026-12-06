// Hash password dengan PBKDF2-SHA256 (Web Crypto, tanpa library).
// Password tidak pernah disimpan dalam bentuk teks biasa.

const ITERASI = 100000; // batas maksimum PBKDF2 di Cloudflare Workers

function toB64(bytes: Uint8Array): string {
  let s = "";
  bytes.forEach((b) => (s += String.fromCharCode(b)));
  return btoa(s);
}

function fromB64(s: string): Uint8Array {
  return Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
}

function toHex(bytes: Uint8Array): string {
  return Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
}

async function turunkan(password: string, salt: Uint8Array, iterasi: number): Promise<string> {
  const kunci = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(password),
    "PBKDF2",
    false,
    ["deriveBits"]
  );
  const bits = await crypto.subtle.deriveBits(
    { name: "PBKDF2", salt, iterations: iterasi, hash: "SHA-256" },
    kunci,
    256
  );
  return toB64(new Uint8Array(bits));
}

export async function buatHash(password: string): Promise<{ hash: string; salt: string; iterasi: number }> {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const hash = await turunkan(password, salt, ITERASI);
  return { hash, salt: toB64(salt), iterasi: ITERASI };
}

export async function cocokkanHash(password: string, hash: string, salt: string, iterasi: number): Promise<boolean> {
  const hitung = await turunkan(password, fromB64(salt), iterasi);
  if (hitung.length !== hash.length) return false;
  // Perbandingan dengan waktu tetap, supaya tidak bocor lewat selisih waktu
  let beda = 0;
  for (let i = 0; i < hash.length; i++) beda |= hitung.charCodeAt(i) ^ hash.charCodeAt(i);
  return beda === 0;
}

export function acakToken(): string {
  return toHex(crypto.getRandomValues(new Uint8Array(32)));
}

export async function sha256Hex(teks: string): Promise<string> {
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(teks));
  return toHex(new Uint8Array(buf));
}
