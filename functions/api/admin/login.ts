import { respon } from "../../_lib/auth";
import { acakToken, cocokkanHash, sha256Hex } from "../../_lib/sandi";

interface Env {
  DB: any;
}

const MASA_BERLAKU = 12 * 60 * 60 * 1000; // 12 jam

// POST /api/admin/login -> tukar username + password dengan token sesi admin
export async function onRequestPost({ request, env }: { request: Request; env: Env }) {
  const body = (await request.json().catch(() => ({}))) as { username?: string; password?: string };
  const username = (body.username || "").trim();
  const password = body.password || "";
  if (!username || !password) return respon({ error: "Username dan password wajib diisi" }, 400);

  const akun = await env.DB.prepare("SELECT hash, salt, iterasi FROM admin_akun WHERE username = ?")
    .bind(username).first();
  const cocok = akun ? await cocokkanHash(password, akun.hash, akun.salt, akun.iterasi) : false;
  if (!cocok) return respon({ error: "Username atau password salah" }, 401);

  // Sesi yang sudah habis dibersihkan sekalian
  await env.DB.prepare("DELETE FROM admin_sesi WHERE kadaluarsa < ?").bind(Date.now()).run();

  const token = acakToken();
  await env.DB.prepare("INSERT INTO admin_sesi (token_hash, username, kadaluarsa) VALUES (?, ?, ?)")
    .bind(await sha256Hex(token), username, Date.now() + MASA_BERLAKU).run();

  return respon({ token });
}

// DELETE /api/admin/login -> keluar, sesi dihapus dari database
export async function onRequestDelete({ request, env }: { request: Request; env: Env }) {
  const sesi = request.headers.get("X-Admin-Session") || "";
  if (sesi) {
    await env.DB.prepare("DELETE FROM admin_sesi WHERE token_hash = ?")
      .bind(await sha256Hex(sesi)).run();
  }
  return respon({ ok: true });
}
