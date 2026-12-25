# Dua branch, dua database, 25 Desember 2026

**Kata Denny:** "saya mau nanti ada 2 branch ya di github, branch dev dan branch main, dev untuk development menggunakan database supabase dev, dan main untuk production menggunakan database supabase prod. keduanya akan di deploy, dev server untuk testing, kalau sudah sesuai, saya akan merge dev ke main".

| | Dev | Production |
|---|---|---|
| Branch | `dev` | `main` |
| Database | `maryam-app-dev` | `maryam-app-prod` |
| Isi data | Contoh | Asli |
| Gunanya | Dicoba dulu | Kerja harian |

**Aturannya:**
- Semua PR masuk ke `dev`. Merge `dev` ke `main` hanya oleh Denny.
- Tiap alamat punya setelan sendiri. Alamat dan kunci `maryam-app-prod` hanya dipasang di deploy `main`, tidak pernah di deploy `dev`, deploy percobaan, atau CI.
- Migrasi ke `maryam-app-prod` tetap butuh persetujuan Denny setiap kali.

**Hosting:** Cloudflare, lihat `2026-12-25-hosting-cloudflare.md`.

**Alamat:** lihat `2026-12-25-alamat-dan-deploy.md`.

**Belum diputuskan, ditanyakan sebelum `dev` pertama kali masuk ke `main`:** cara migrasi production dijalankan.
