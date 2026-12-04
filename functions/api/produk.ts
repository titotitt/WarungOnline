import { ambilUserId, respon } from "../_lib/auth";

interface Env {
  DB: any;
}

// Ambil id warung milik user yang login. Semua operasi produk lewat sini,
// jadi pemilik hanya bisa mengubah produk di warungnya sendiri.
async function warungId(env: Env, userId: string): Promise<number | null> {
  const row = await env.DB.prepare("SELECT id FROM warung WHERE owner_id = ?")
    .bind(userId).first();
  return row ? row.id : null;
}

function validasi(body: any) {
  const nama = String(body.nama || "").trim();
  const harga = Number(body.harga);
  const stok = Number(body.stok ?? 0);
  const kategori = String(body.kategori || "Lainnya").trim() || "Lainnya";
  if (!nama) return { error: "Nama produk wajib diisi" };
  if (!Number.isInteger(harga) || harga < 0) return { error: "Harga harus angka bulat" };
  if (!Number.isInteger(stok) || stok < 0) return { error: "Stok harus angka bulat" };
  return { data: { nama, harga, stok, kategori, foto_url: body.foto_url || null } };
}

// GET /api/produk -> semua produk di warung milik user
export async function onRequestGet({ request, env }: { request: Request; env: Env }) {
  const userId = await ambilUserId(request);
  if (!userId) return respon({ error: "Belum login" }, 401);

  const wid = await warungId(env, userId);
  if (!wid) return respon({ error: "Kamu belum punya warung" }, 404);

  const { results } = await env.DB.prepare(
    "SELECT id, nama, harga, kategori, stok, foto_url FROM produk WHERE warung_id = ? ORDER BY kategori, nama"
  ).bind(wid).all();

  return respon({ produk: results });
}

// POST /api/produk -> tambah produk { nama, harga, kategori, stok, foto_url? }
export async function onRequestPost({ request, env }: { request: Request; env: Env }) {
  const userId = await ambilUserId(request);
  if (!userId) return respon({ error: "Belum login" }, 401);

  const wid = await warungId(env, userId);
  if (!wid) return respon({ error: "Kamu belum punya warung" }, 404);

  const cek = validasi(await request.json());
  if ("error" in cek) return respon({ error: cek.error }, 400);
  const d = cek.data;

  await env.DB.prepare(
    "INSERT INTO produk (warung_id, nama, harga, kategori, stok, foto_url) VALUES (?, ?, ?, ?, ?, ?)"
  ).bind(wid, d.nama, d.harga, d.kategori, d.stok, d.foto_url).run();

  return respon({ ok: true }, 201);
}

// PUT /api/produk?id=123 -> ubah produk
export async function onRequestPut({ request, env }: { request: Request; env: Env }) {
  const userId = await ambilUserId(request);
  if (!userId) return respon({ error: "Belum login" }, 401);

  const wid = await warungId(env, userId);
  if (!wid) return respon({ error: "Kamu belum punya warung" }, 404);

  const id = Number(new URL(request.url).searchParams.get("id"));
  const cek = validasi(await request.json());
  if ("error" in cek) return respon({ error: cek.error }, 400);
  const d = cek.data;

  const hasil = await env.DB.prepare(
    "UPDATE produk SET nama = ?, harga = ?, kategori = ?, stok = ?, foto_url = ? WHERE id = ? AND warung_id = ?"
  ).bind(d.nama, d.harga, d.kategori, d.stok, d.foto_url, id, wid).run();

  if (!hasil.meta?.changes) return respon({ error: "Produk tidak ditemukan" }, 404);
  return respon({ ok: true });
}

// DELETE /api/produk?id=123 -> hapus produk
export async function onRequestDelete({ request, env }: { request: Request; env: Env }) {
  const userId = await ambilUserId(request);
  if (!userId) return respon({ error: "Belum login" }, 401);

  const wid = await warungId(env, userId);
  if (!wid) return respon({ error: "Kamu belum punya warung" }, 404);

  const id = Number(new URL(request.url).searchParams.get("id"));
  const hasil = await env.DB.prepare("DELETE FROM produk WHERE id = ? AND warung_id = ?")
    .bind(id, wid).run();

  if (!hasil.meta?.changes) return respon({ error: "Produk tidak ditemukan" }, 404);
  return respon({ ok: true });
}
