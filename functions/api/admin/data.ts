import { cekAdmin } from "../../_lib/admin";
import { respon } from "../../_lib/auth";

interface Env {
  DB: any;
}

// GET /api/admin/data -> ringkasan, daftar warung, dan daftar pengguna terdaftar
export async function onRequestGet({ request, env }: { request: Request; env: Env }) {
  const gagal = await cekAdmin(request, env);
  if (gagal) return gagal;

  const stats = await env.DB.prepare(
    `SELECT
       (SELECT COUNT(*) FROM warung) AS total_warung,
       (SELECT COUNT(*) FROM warung WHERE aktif = 1) AS warung_aktif,
       (SELECT COUNT(*) FROM produk) AS total_produk,
       (SELECT COUNT(*) FROM profil) AS total_pengguna,
       (SELECT COUNT(*) FROM profil WHERE dibuat_pada >= datetime('now', '-7 days')) AS pengguna_7_hari`
  ).first();

  const warung = await env.DB.prepare(
    `SELECT w.id, w.nama, w.slug, w.nomor_wa, w.aktif, w.dibuat_pada, w.owner_id,
            p.nama AS nama_pemilik,
            COUNT(pr.id) AS jumlah_produk
     FROM warung w
     LEFT JOIN profil p ON p.user_id = w.owner_id
     LEFT JOIN produk pr ON pr.warung_id = w.id
     GROUP BY w.id
     ORDER BY w.dibuat_pada DESC`
  ).all();

  const pengguna = await env.DB.prepare(
    `SELECT user_id, nama, alamat, no_hp, dibuat_pada,
            (SELECT COUNT(*) FROM warung w WHERE w.owner_id = profil.user_id) AS punya_warung
     FROM profil
     ORDER BY dibuat_pada DESC`
  ).all();

  return respon({
    stats,
    warung: warung.results,
    pengguna: pengguna.results,
  });
}
