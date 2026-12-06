import { ambilUserId, respon } from "../_lib/auth";

interface Env {
  DB: any;
}

function buatSlug(nama: string): string {
  return nama
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 40) || "warung";
}

// Ubah nomor jadi format 62... (contoh: 0812... jadi 62812...)
function normalisasiWa(nilai: string): string {
  const angka = nilai.replace(/[^0-9]/g, "");
  return angka.startsWith("0") ? "62" + angka.slice(1) : angka;
}

// GET  /api/warung  -> warung milik user yang login (atau null)
export async function onRequestGet({ request, env }: { request: Request; env: Env }) {
  const userId = await ambilUserId(request);
  if (!userId) return respon({ error: "Belum login" }, 401);

  const warung = await env.DB.prepare(
    "SELECT id, nama, slug, nomor_wa FROM warung WHERE owner_id = ?"
  ).bind(userId).first();

  return respon({ warung: warung || null });
}

// POST /api/warung  -> buat warung baru { nama, nomor_wa }
export async function onRequestPost({ request, env }: { request: Request; env: Env }) {
  const userId = await ambilUserId(request);
  if (!userId) return respon({ error: "Belum login" }, 401);

  const sudahAda = await env.DB.prepare("SELECT id FROM warung WHERE owner_id = ?")
    .bind(userId).first();
  if (sudahAda) return respon({ error: "Kamu sudah punya warung" }, 409);

  const body = (await request.json()) as { nama?: string; nomor_wa?: string };
  const nama = (body.nama || "").trim();
  const nomorWa = normalisasiWa(body.nomor_wa || "");
  if (!nama) return respon({ error: "Nama warung wajib diisi" }, 400);

  // Slug unik: coba nama dulu, lalu tambah angka jika sudah dipakai.
  const dasar = buatSlug(nama);
  let slug = dasar;
  for (let i = 2; i < 100; i++) {
    const ada = await env.DB.prepare("SELECT id FROM warung WHERE slug = ?").bind(slug).first();
    if (!ada) break;
    slug = dasar + "-" + i;
  }

  await env.DB.prepare(
    "INSERT INTO warung (owner_id, nama, slug, nomor_wa) VALUES (?, ?, ?, ?)"
  ).bind(userId, nama, slug, nomorWa || null).run();

  return respon({ warung: { nama, slug, nomor_wa: nomorWa || null } }, 201);
}

// PUT /api/warung -> ubah nama dan nomor WA warung milik user { nama, nomor_wa }
// Slug tidak berubah supaya link etalase yang sudah dibagikan tetap jalan.
export async function onRequestPut({ request, env }: { request: Request; env: Env }) {
  const userId = await ambilUserId(request);
  if (!userId) return respon({ error: "Belum login" }, 401);

  const body = (await request.json()) as { nama?: string; nomor_wa?: string };
  const nama = (body.nama || "").trim();
  const nomorWa = normalisasiWa(body.nomor_wa || "");

  if (!nama) return respon({ error: "Nama warung wajib diisi" }, 400);
  if (nomorWa && !/^62[0-9]{8,13}$/.test(nomorWa)) {
    return respon({ error: "Nomor WhatsApp tidak valid, contoh: 081234567890" }, 400);
  }

  const hasil = await env.DB.prepare(
    "UPDATE warung SET nama = ?, nomor_wa = ? WHERE owner_id = ?"
  ).bind(nama, nomorWa || null, userId).run();

  if (!hasil.meta?.changes) return respon({ error: "Kamu belum punya warung" }, 404);
  return respon({ ok: true });
}
