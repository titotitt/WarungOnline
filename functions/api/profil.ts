import { ambilUserId, respon } from "../_lib/auth";

interface Env {
  DB: any;
}

// GET  /api/profil -> profil user yang login (atau null)
export async function onRequestGet({ request, env }: { request: Request; env: Env }) {
  const userId = await ambilUserId(request);
  if (!userId) return respon({ error: "Belum login" }, 401);

  const profil = await env.DB.prepare(
    "SELECT nama, alamat, no_hp FROM profil WHERE user_id = ?"
  ).bind(userId).first();

  return respon({ profil: profil || null });
}

// POST /api/profil -> simpan profil { nama, alamat, no_hp }
export async function onRequestPost({ request, env }: { request: Request; env: Env }) {
  const userId = await ambilUserId(request);
  if (!userId) return respon({ error: "Belum login" }, 401);

  const body = (await request.json()) as { nama?: string; alamat?: string; no_hp?: string };
  const nama = (body.nama || "").trim();
  const alamat = (body.alamat || "").trim();
  const noHp = (body.no_hp || "").replace(/[^0-9+]/g, "");

  if (!nama) return respon({ error: "Nama wajib diisi" }, 400);
  if (!alamat) return respon({ error: "Alamat wajib diisi" }, 400);
  if (!/^(\+?62|0)[0-9]{8,13}$/.test(noHp)) {
    return respon({ error: "Nomor HP tidak valid, contoh: 081234567890" }, 400);
  }

  await env.DB.prepare(
    `INSERT INTO profil (user_id, nama, alamat, no_hp) VALUES (?, ?, ?, ?)
     ON CONFLICT(user_id) DO UPDATE SET nama = excluded.nama, alamat = excluded.alamat, no_hp = excluded.no_hp`
  ).bind(userId, nama, alamat, noHp).run();

  return respon({ ok: true }, 201);
}
