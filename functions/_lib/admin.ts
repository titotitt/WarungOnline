import { ambilUserId, respon } from "./auth";
import { sha256Hex } from "./sandi";

interface Env {
  DB: any;
}

// Cek login admin lewat Gmail (Clerk). Dipakai untuk mengelola akun admin.
// Di respon 403 ikut dikirim user ID, supaya admin utama bisa menambahkannya ke tabel admin.
export async function cekAdminGmail(request: Request, env: Env): Promise<Response | null> {
  const userId = await ambilUserId(request);
  if (!userId) return respon({ error: "Belum login" }, 401);

  const ada = await env.DB.prepare("SELECT user_id FROM admin WHERE user_id = ?")
    .bind(userId).first();
  if (!ada) return respon({ error: "Kamu belum terdaftar sebagai admin", user_id: userId }, 403);

  return null;
}

// Cek admin untuk semua endpoint admin: bisa lewat sesi username/password (header X-Admin-Session),
// atau lewat login Gmail yang terdaftar.
export async function cekAdmin(request: Request, env: Env): Promise<Response | null> {
  const sesi = request.headers.get("X-Admin-Session") || "";
  if (sesi) {
    const row = await env.DB.prepare("SELECT kadaluarsa FROM admin_sesi WHERE token_hash = ?")
      .bind(await sha256Hex(sesi)).first();
    if (row && row.kadaluarsa > Date.now()) return null;
  }
  return cekAdminGmail(request, env);
}
