import { ambilUserId, respon } from "../_lib/auth";

interface Env {
  DB: any;
}

// Ubah input koordinat jadi angka, atau null kalau kosong. Lempar error kalau di luar batas.
function koordinat(nilai: unknown, batas: number, nama: string): number | null {
  if (nilai === null || nilai === undefined || nilai === "") return null;
  const angka = Number(nilai);
  if (!Number.isFinite(angka) || Math.abs(angka) > batas) {
    throw new Error(nama + " tidak valid");
  }
  return angka;
}

// GET  /api/profil -> profil user yang login (atau null)
export async function onRequestGet({ request, env }: { request: Request; env: Env }) {
  const userId = await ambilUserId(request);
  if (!userId) return respon({ error: "Belum login" }, 401);

  const profil = await env.DB.prepare(
    "SELECT nama, alamat, no_hp, lat, lng FROM profil WHERE user_id = ?"
  ).bind(userId).first();

  return respon({ profil: profil || null });
}

// POST /api/profil -> simpan profil { nama, alamat, no_hp, lat?, lng? }
export async function onRequestPost({ request, env }: { request: Request; env: Env }) {
  const userId = await ambilUserId(request);
  if (!userId) return respon({ error: "Belum login" }, 401);

  const body = (await request.json()) as {
    nama?: string; alamat?: string; no_hp?: string; lat?: unknown; lng?: unknown;
  };
  const nama = (body.nama || "").trim();
  const alamat = (body.alamat || "").trim();
  const noHp = (body.no_hp || "").replace(/[^0-9+]/g, "");

  if (!nama) return respon({ error: "Nama wajib diisi" }, 400);
  if (!alamat) return respon({ error: "Alamat wajib diisi" }, 400);
  if (!/^(\+?62|0)[0-9]{8,13}$/.test(noHp)) {
    return respon({ error: "Nomor HP tidak valid, contoh: 081234567890" }, 400);
  }

  let lat: number | null, lng: number | null;
  try {
    lat = koordinat(body.lat, 90, "Latitude");
    lng = koordinat(body.lng, 180, "Longitude");
  } catch (err: any) {
    return respon({ error: err.message }, 400);
  }
  // Lat dan lng harus sama-sama diisi atau sama-sama kosong
  if ((lat === null) !== (lng === null)) {
    return respon({ error: "Lokasi harus berisi latitude dan longitude" }, 400);
  }

  await env.DB.prepare(
    `INSERT INTO profil (user_id, nama, alamat, no_hp, lat, lng) VALUES (?, ?, ?, ?, ?, ?)
     ON CONFLICT(user_id) DO UPDATE SET
       nama = excluded.nama,
       alamat = excluded.alamat,
       no_hp = excluded.no_hp,
       lat = excluded.lat,
       lng = excluded.lng`
  ).bind(userId, nama, alamat, noHp, lat, lng).run();

  // Samakan nomor WhatsApp warung dengan no HP profil (kalau pemilik sudah punya warung)
  const nomorWa = noHp.startsWith("0") ? "62" + noHp.slice(1) : noHp.replace(/^\+/, "");
  await env.DB.prepare("UPDATE warung SET nomor_wa = ? WHERE owner_id = ?")
    .bind(nomorWa, userId).run();

  return respon({ ok: true }, 201);
}
