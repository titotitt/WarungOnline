import { respon } from "../_lib/auth";

interface Env {
  DB: any;
}

// GET /api/daftar -> daftar warung yang punya menu tersedia (publik, tanpa login)
export async function onRequestGet({ env }: { env: Env }) {
  const { results } = await env.DB.prepare(
    `SELECT w.nama, w.slug, COUNT(p.id) AS jumlah_menu
     FROM warung w
     JOIN produk p ON p.warung_id = w.id AND p.stok > 0
     WHERE w.aktif = 1
     GROUP BY w.id
     ORDER BY w.nama`
  ).all();

  return new Response(JSON.stringify({ warung: results }), {
    headers: {
      "Content-Type": "application/json",
      "Cache-Control": "public, max-age=30",
    },
  });
}
