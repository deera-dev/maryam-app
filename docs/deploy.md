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

## Pengaturan Supabase

Edge Function dan pengaturan Auth tidak ikut deploy Cloudflare. `supabase/config.jsonc` hanya berlaku untuk database lokal, jadi isian ini dipasang sendiri di dashboard tiap proyek.

| Tempat | Isian |
|---|---|
| Authentication, Sign In / Providers | **Allow new users to sign up** mati, karena pendaftaran hanya lewat Edge Function `sign-up` |
| Authentication, Sign In / Providers, Email | Menyala, panjang kata sandi minimal 8, dan syarat kata sandi yang sekarang saat menggantinya (require current password) menyala |
| Authentication, Rate Limits | Enable IP address forwarding menyala, supaya batas masuk dihitung per orang |
| Edge Functions, Secrets | `RESEND_API_KEY` dan `SUMMARY_TO`, untuk ringkasan error harian. Buat API key Resend terpisah untuk production |

Edge Function `sign-in`, `sign-up`, `create-staff`, `set-staff-password`, `change-password`, dan `forgot-password` dipasang setelah migrasinya, dengan pemeriksaan JWT mati karena masing-masing memeriksa kunci publik atau sesi pemanggilnya sendiri. Langkah ringkasan harian ada di `docs/runbook.md`, dan dijalankan di dev maupun production.
