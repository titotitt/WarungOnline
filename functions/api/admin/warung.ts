import { cekAdmin } from "../../_lib/admin";
import { respon } from "../../_lib/auth";

interface Env {
  DB: any;
}

// PUT /api/admin/warung -> aktifkan atau nonaktifkan warung { id, aktif }
export async function onRequestPut({ request, env }: { request: Request; env: Env }) {
  const gagal = await cekAdmin(request, env);
  if (gagal) return gagal;

  const body = (await request.json()) as { id?: number; aktif?: boolean };
  const id = Number(body.id);
  if (!Number.isInteger(id)) return respon({ error: "ID warung tidak valid" }, 400);

  const hasil = await env.DB.prepare("UPDATE warung SET aktif = ? WHERE id = ?")
    .bind(body.aktif ? 1 : 0, id).run();

  if (!hasil.meta?.changes) return respon({ error: "Warung tidak ditemukan" }, 404);
  return respon({ ok: true });
}
