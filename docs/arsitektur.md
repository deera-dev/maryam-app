# Arsitektur

## Gambaran

Aplikasi web satu halaman (SPA) di Cloudflare, data di Supabase (server Singapura), satu repo GitHub publik. Satu kode dan satu database untuk semua brand, setiap baris ditandai `brand_id`.

```
HP / tablet / laptop (Chrome, Safari)
  └─ SPA React di Cloudflare  (maryam.bynamed.com, nanti ameena.bynamed.com, chaira.bynamed.com)
       └─ supabase-js ──> Supabase: Auth, Postgres + RLS + RPC, Storage, Edge Functions
                               └─ Edge Functions: email, Web Push, ringkasan error, tugas terjadwal
GitHub Actions: CI di setiap PR, pg_dump setiap malam
UptimeRobot: cek alamat dari luar
```

## Stack

| Bagian | Pilihan |
|---|---|
| Bahasa | TypeScript strict |
| Tampilan | React + Vite (SPA) |
| Komponen | shadcn/ui + Tailwind, token tema dari pengaturan brand |
| Halaman | TanStack Router |
| Data | TanStack Query + supabase-js, kunci query selalu memuat brand |
| State kecil | Zustand: keranjang kasir, pilihan tampilan |
| Form | React Hook Form + Zod |
| Rapi kode | Biome |
| Backend | Supabase: Postgres, Auth, RLS, Storage, RPC, Edge Functions |
| PDF | @react-pdf/renderer di browser |
| Excel | write-excel-file di browser (`docs/keputusan/2026-12-26-laporan.md`) |
| Struk | Web Bluetooth ke printer ESC/POS BLE, Chrome Android |
| Notifikasi | PWA + Web Push lewat Edge Function `send-notifications`, kunci VAPID di Vault database |
| Tes | Vitest, Playwright, tes SQL (RLS dan fungsi) |
| Pemantau error | Tabel `error_logs` + ringkasan email harian + UptimeRobot |
| Hosting | Cloudflare, paket gratis, untuk dev dan production |

## Lingkungan

| | Staging | Production |
|---|---|---|
| Alamat | maryam-dev.bynamed.com | maryam.bynamed.com |
| Branch | dev | main |
| Supabase | `maryam-app-dev`, data contoh, paket gratis | `maryam-app-prod`, data asli, Pro sebelum hari dipakai |

- Supabase gratis berhenti sendiri kalau lama tidak dipakai dan tidak punya cadangan harian. Production wajib Pro sebelum data asli masuk.
- Di dev, brand dipilih dari menu khusus dev.

## Pembagian kerja frontend dan backend

| Di database (RPC, view, constraint) | Di frontend |
|---|---|
| Semua rumus: HPP, upah, kasbon, gaji, saldo, untung | Ambil data dan tampilkan |
| Transaksi multi tabel | Validasi ringan isian (wajib, format angka) |
| Cek peran dan izin | Format rupiah dan tanggal |
| Aturan "Menunggu" | Buat PDF, Excel, struk dari data yang sudah dihitung |
| Kolom yang boleh dilihat tiap peran | Simpan pilihan tampilan |

Edge Functions hanya untuk kunci rahasia dan layanan luar: masuk dan daftar dengan nama pengguna (`sign-in`, `sign-up`), akun yang dibuatkan owner (`create-staff`, `set-staff-password`), ganti kata sandi sendiri (`change-password`), lupa kata sandi (`forgot-password`), tanda tangan cetak langsung (`sign-print`), alamat unduh foto untuk cadangan (`photo-links`), kirim email, kirim Web Push (`send-notifications`), ringkasan error, tugas terjadwal.

## Keamanan

Lihat PRD bagian 7.3. Ringkasnya: RLS default menolak dan dites, kolom rahasia hanya lewat view atau fungsi berizin, `service_role` tidak pernah di frontend, riwayat lengkap (PRD 4.17), CSP, Dependabot, rahasia tidak di repo.

## Cadangan

- Harian dari Supabase Pro.
- Malam: GitHub Actions `pg_dump` dengan versi yang dikunci, ke penyimpanan milik usaha om. Rinciannya di `docs/keputusan/2026-12-25-cadangan-malam.md`.
- Setiap cadangan langsung dipulihkan ke database kosong yang lalu dihapus. Uji dengan tangan sebulan sekali.
- Cadangan manual sebelum setiap migrasi production.

## Pemantau error

- `error_logs`: id staf, brand, layar, versi aplikasi, pesan, potongan stack. Tanpa data pribadi.
- Digabung per pesan dan layar. Dibatasi per menit per staf. Rinciannya di `docs/keputusan/2026-12-25-pemantau-error.md`.
- Antre di HP kalau gagal kirim.
- Ringkasan error baru setiap hari ke email Denny.
- Source map privat.
