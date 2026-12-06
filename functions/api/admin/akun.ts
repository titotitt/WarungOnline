import { cekAdminGmail } from "../../_lib/admin";
import { respon } from "../../_lib/auth";
import { buatHash } from "../../_lib/sandi";

interface Env {
  DB: any;
}

// GET /api/admin/akun -> daftar username admin (hanya lewat login Gmail)
export async function onRequestGet({ request, env }: { request: Request; env: Env }) {
  const gagal = await cekAdminGmail(request, env);
  if (gagal) return gagal;

  const { results } = await env.DB.prepare(
    "SELECT username, dibuat_pada FROM admin_akun ORDER BY username"
  ).all();
  return respon({ akun: results });
}

// POST /api/admin/akun -> buat atau ganti password admin { username, password } (hanya lewat Gmail)
export async function onRequestPost({ request, env }: { request: Request; env: Env }) {
  const gagal = await cekAdminGmail(request, env);
  if (gagal) return gagal;

  const body = (await request.json().catch(() => ({}))) as { username?: string; password?: string };
  const username = (body.username || "").trim();
  const password = body.password || "";

  if (!/^[a-zA-Z0-9_.-]{3,32}$/.test(username)) {
    return respon({ error: "Username 3-32 karakter: huruf, angka, titik, garis bawah, atau strip" }, 400);
  }
  if (password.length < 10) return respon({ error: "Password minimal 10 karakter" }, 400);

  const h = await buatHash(password);
  await env.DB.prepare(
    `INSERT INTO admin_akun (username, hash, salt, iterasi) VALUES (?, ?, ?, ?)
     ON CONFLICT(username) DO UPDATE SET hash = excluded.hash, salt = excluded.salt, iterasi = excluded.iterasi`
  ).bind(username, h.hash, h.salt, h.iterasi).run();

  // Ganti password juga mencabut sesi lama akun itu
  await env.DB.prepare("DELETE FROM admin_sesi WHERE username = ?").bind(username).run();

  return respon({ ok: true });
}
