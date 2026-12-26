# Deploy

Dua alamat, dua branch, dua database, dari satu repo. Tidak ada yang dicampur.

| | Dev | Production |
|---|---|---|
| Alamat | `maryam-dev.bynamed.com` | `maryam.bynamed.com` |
| Branch | `dev` | `main` |
| Worker di Cloudflare | `maryam-app-dev` | `maryam-app-prod` |
| Supabase | `maryam-app-dev` | `maryam-app-prod` |

Setiap branch itu berubah, Cloudflare membangun dan memasang aplikasinya sendiri. Merge `dev` ke `main` hanya oleh Denny.

## Pengaman

- `config/deploy-target.ts` memasangkan branch dengan database. Build dari `dev` selalu memakai database dev, dan build dari branch lain ditolak.
- Alamat database ada di kode, karena alamat itu memang terlihat di aplikasi. Yang diisi di Cloudflare hanya kunci publik. Kunci rahasia ditolak saat build.
- Alamat `workers.dev` dan alamat percobaan dimatikan, jadi aplikasi hanya terbuka di dua alamat di atas.
- Header keamanan ditulis saat build dari `config/security-headers.ts`, lihat `docs/keputusan/2026-12-25-header-keamanan.md`.
- Setelah versi baru dipasang, aplikasi yang sedang terbuka pulih sendiri, lihat `docs/keputusan/2026-12-26-versi-baru.md`.
- Setiap PR mencoba menyiapkan deploy keduanya tanpa benar-benar memasang.

## Menyambungkan pertama kali

Syarat: `bynamed.com` sudah Active di Cloudflare. Untuk production, branch `main` sudah ada.

1. Di Cloudflare: **Workers & Pages**, **Create application**, pilih GitHub, lalu repo `maryam-app`.
2. Isi seperti tabel ini, satu kali untuk dev dan satu kali untuk production.
3. Matikan build untuk branch selain branch utamanya.

| Isian | Dev | Production |
|---|---|---|
| Nama Worker | `maryam-app-dev` | `maryam-app-prod` |
| Branch utama | `dev` | `main` |
| Perintah build | `pnpm build` | `pnpm build` |
| Perintah deploy | `pnpm deploy:dev` | `pnpm deploy:prod` |
| Variabel build `VITE_SUPABASE_PUBLISHABLE_KEY` | Kunci `sb_publishable_` dari Supabase dev | Kunci `sb_publishable_` dari Supabase prod |

Subdomain dan sertifikatnya dibuat Cloudflare sendiri saat deploy pertama.

## Database dev

Alasan dan statusnya di `docs/keputusan/2026-12-26-migrasi-dev-otomatis.md`. Hanya untuk `maryam-app-dev`. Production tidak pernah disambungkan dengan cara ini.

Urutannya: PR hijau, merge ke `dev`, lalu Supabase memasang migrasi baru dan Edge Function yang berubah.

- **Jangan memasang dengan tangan.** Tidak ada lagi migrasi, perubahan skema, atau Edge Function yang dipasang langsung ke dev, dan tabel riwayat migrasi tidak diubah. Versi di riwayat yang tidak punya berkas di `dev` menghentikan semua pemasangan berikutnya.
- **Setelah merge, pastikan terpasang.** Lihat cek `Supabase Preview` di commit `dev`, biasanya selesai dalam satu menit, atau baca daftar migrasi dev dan cari versinya. Baru coba layarnya.
- **Kalau gagal,** berkas itu tidak terpasang sama sekali dan yang sesudahnya ikut menunggu. Berkas yang gagal belum pernah jalan di dev, jadi boleh diperbaiki lewat PR baru. Berkas yang sudah jalan tetap tidak diedit.
- **Sebaiknya jangan merge saat cadangan sedang jalan** (Actions, Nightly backup). Selama sekitar satu menit cadangan membaca semua tabel, jadi migrasi yang mengubah tabel bisa berhenti dengan "canceling statement due to lock timeout". Tidak ada yang rusak: berkasnya terpasang sendiri pada merge berikutnya setelah cadangan selesai. Tabel riwayat migrasinya sendiri tidak lagi tertahan.
- **Tambah dulu, hapus belakangan.** Cloudflare selesai sekitar satu menit setelah merge dan tidak menunggu database. Layar baru boleh satu PR dengan migrasinya. Kalau mengubah fungsi atau kolom yang sudah dipakai layar, database harus tetap menerima aplikasi lama: masukkan PR databasenya dulu, lalu PR layarnya, dan hapus yang lama paling akhir.
- **Satu berkas satu transaksi.** Tidak bisa memakai `create index concurrently`. Nilai enum baru ditaruh di berkas sendiri sebelum berkas yang memakainya.
- **Migrasi yang mengubah isi tabel** dicek dulu dengan membaca data dev, karena CI hanya punya data contoh.
- **Edge Function baru** wajib ditulis di `functions` pada `supabase/config.jsonc`, kalau tidak, ia tidak terpasang. Rahasianya tetap diisi di dashboard.

### Menyambungkan

Sekali saja, oleh Denny, di proyek `maryam-app-dev`. Sudah dilakukan 26 Desember 2026.

1. **Project Settings**, **Integrations**, bagian **GitHub Integration**, tekan **Authorize GitHub**, lalu **Authorize Supabase**. Kalau GitHub menanyakan repo, pilih hanya `maryam-app`.
2. Pilih repo `deera-dev/maryam-app`.
3. **Working directory** isi `.`
4. **Deploy to production** menyala, dengan branch `dev`. Kata "production" di sini berarti database proyek itu sendiri, yaitu dev.
5. **Automatic branching** mati, karena berbayar.
6. Tekan **Enable integration**.

## Pengaturan Supabase

Pengaturan Auth tidak ikut deploy apa pun. Isinya di `supabase/config.jsonc` hanya berlaku untuk database lokal, jadi isian ini dipasang sendiri di dashboard tiap proyek.

| Tempat | Isian |
|---|---|
| Authentication, Sign In / Providers | **Allow new users to sign up** mati, karena pendaftaran hanya lewat Edge Function `sign-up` |
| Authentication, Sign In / Providers, Email | Menyala, panjang kata sandi minimal 8, dan syarat kata sandi yang sekarang saat menggantinya (require current password) menyala |
| Authentication, Rate Limits | Enable IP address forwarding menyala, supaya batas masuk dihitung per orang |
| Edge Functions, Secrets | `RESEND_API_KEY` dan `SUMMARY_TO`, untuk ringkasan error harian. Buat API key Resend terpisah untuk production |

Di production, Edge Function `sign-in`, `sign-up`, `create-staff`, `set-staff-password`, `change-password`, `forgot-password`, `sign-print`, `photo-links`, dan `send-notifications` dipasang setelah migrasinya, dengan pemeriksaan JWT mati karena masing-masing memeriksa kunci publik, sesi, atau tiket pemanggilnya sendiri. Langkah ringkasan error harian dan notifikasi ada di `docs/runbook.md`, dan dijalankan di dev maupun production.
