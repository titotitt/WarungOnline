import { respon } from "../../_lib/auth";

interface Env {
  DB: any;
}

// GET /api/etalase/:slug -> data warung dan produknya (publik, tanpa login)
export async function onRequestGet({ params, env }: { params: { slug: string }; env: Env }) {
  const warung = await env.DB.prepare(
    "SELECT id, nama, slug, nomor_wa FROM warung WHERE slug = ? AND aktif = 1"
  ).bind(params.slug).first();

  if (!warung) return respon({ error: "Warung tidak ditemukan" }, 404);

  const { results } = await env.DB.prepare(
    "SELECT id, nama, harga, kategori, stok, foto_url FROM produk WHERE warung_id = ? AND stok > 0 ORDER BY kategori, nama"
  ).bind(warung.id).all();

  return new Response(
    JSON.stringify({
      warung: { nama: warung.nama, slug: warung.slug, nomor_wa: warung.nomor_wa },
      produk: results,
    }),
    {
      headers: {
        "Content-Type": "application/json",
        // Etalase boleh di-cache sebentar di edge, supaya trafik ramai tidak selalu ke database.
        "Cache-Control": "public, max-age=30",
      },
    }
  );
}
