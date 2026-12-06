-- Jalankan sekali di Cloudflare D1 (Console): tempel isi file ini, lalu Execute.

CREATE TABLE IF NOT EXISTS warung (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  owner_id TEXT NOT NULL UNIQUE,
  nama TEXT NOT NULL,
  slug TEXT NOT NULL UNIQUE,
  nomor_wa TEXT,
  dibuat_pada TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS produk (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  warung_id INTEGER NOT NULL REFERENCES warung(id) ON DELETE CASCADE,
  nama TEXT NOT NULL,
  harga INTEGER NOT NULL,
  kategori TEXT NOT NULL DEFAULT 'Lainnya',
  stok INTEGER NOT NULL DEFAULT 0,
  foto_url TEXT,
  dibuat_pada TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_produk_warung ON produk(warung_id);

-- Profil pengguna (diisi sekali setelah login pertama)
CREATE TABLE IF NOT EXISTS profil (
  user_id TEXT PRIMARY KEY,
  nama TEXT NOT NULL,
  alamat TEXT NOT NULL,
  no_hp TEXT NOT NULL,
  dibuat_pada TEXT NOT NULL DEFAULT (datetime('now'))
);

-- Lokasi di peta (ditambahkan kemudian)
ALTER TABLE profil ADD COLUMN lat REAL;
ALTER TABLE profil ADD COLUMN lng REAL;

-- Admin portal: daftar user yang boleh membuka halaman admin
CREATE TABLE IF NOT EXISTS admin (
  user_id TEXT PRIMARY KEY,
  dibuat_pada TEXT NOT NULL DEFAULT (datetime('now'))
);

-- Status warung: 1 = aktif, 0 = nonaktif (tidak tampil di etalase)
ALTER TABLE warung ADD COLUMN aktif INTEGER NOT NULL DEFAULT 1;

-- Login admin dengan username + password (hash PBKDF2, tidak menyimpan password asli)
CREATE TABLE IF NOT EXISTS admin_akun (
  username TEXT PRIMARY KEY,
  hash TEXT NOT NULL,
  salt TEXT NOT NULL,
  iterasi INTEGER NOT NULL,
  dibuat_pada TEXT NOT NULL DEFAULT (datetime('now'))
);

-- Sesi login admin (token disimpan dalam bentuk hash SHA-256)
CREATE TABLE IF NOT EXISTS admin_sesi (
  token_hash TEXT PRIMARY KEY,
  username TEXT NOT NULL,
  kadaluarsa INTEGER NOT NULL
);
