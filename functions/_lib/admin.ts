import { ambilUserId, respon } from "./auth";

interface Env {
  DB: any;
}

// Cek bahwa yang login ada di tabel admin. Kembalikan Response kalau gagal, atau null kalau lolos.
// Di respon 403 ikut dikirim user ID, supaya admin utama bisa menambahkannya ke tabel admin.
export async function cekAdmin(request: Request, env: Env): Promise<Response | null> {
  const userId = await ambilUserId(request);
  if (!userId) return respon({ error: "Belum login" }, 401);

  const ada = await env.DB.prepare("SELECT user_id FROM admin WHERE user_id = ?")
    .bind(userId).first();
  if (!ada) return respon({ error: "Kamu belum terdaftar sebagai admin", user_id: userId }, 403);

  return null;
}
