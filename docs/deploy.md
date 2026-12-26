# Deploy

Dua alamat, dua branch, dua database, dari satu repo. Tidak ada yang dicampur.

| | Dev | Production |
|---|---|---|
| Alamat | `maryam-dev.bynamed.com` | `maryam.bynamed.com` |
| Branch | `dev` | `main` |
| Worker di Cloudflare | `maryam-app-dev` | `maryam-app-prod` |
| Supabase | `maryam-app-dev` | `maryam-app-prod` |

Setiap branch itu berubah, Cloudflare membangun dan memasang aplikasinya sendiri. Merge `dev` ke `main` hanya oleh Denny.

Ada satu alamat tambahan untuk uji coba: `doubleco-coba.bynamed.com`, Worker `maryam-doubleco-trial`, dari branch `dev` dan database dev yang sama. Perintah build `pnpm build:doubleco`, perintah deploy `pnpm deploy:doubleco`, variabel build `VITE_SUPABASE_PUBLISHABLE_KEY` dari Supabase dev. Lihat `docs/keputusan/2026-12-26-salinan-doubleco.md`.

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

## Menyalakan production

Urut dari atas. Yang bertanda Denny hanya bisa atau hanya boleh dikerjakan Denny. Claude tidak menyentuh production tanpa iya Denny untuk langkah itu. Harga dicek 26 Desember 2026, belum termasuk pajak.

### Bagian 1, sebelum data asli masuk

| No | Langkah | Siapa | Biaya | Cara ceknya |
|---|---|---|---|---|
| 1 | Pindahkan proyek `maryam-app-prod` ke organisasi Supabase sendiri, ikuti **Organisasi production** di bawah | Denny | Gratis | Organisasi baru berisi `maryam-app-prod`, yang lama tinggal `maryam-app-dev` |
| 2 | Siapkan tombol pemasangan di GitHub, ikuti **Tombol Production install** di bawah | Denny | Gratis | Environment `production` menampilkan namamu di **Required reviewers** |
| 3 | Buat branch `main` dari `dev` di GitHub: **Code**, menu branch, **View all branches**, **New branch**. Branch bawaan repo tetap `dev`, karena cadangan malam jalan dari sana | Denny | Gratis | `main` muncul di daftar branch |
| 4 | Kunci `main`: **Settings**, **Rules**, **Rulesets**, **New branch ruleset**, target `main`. Nyalakan **Restrict deletions**, **Block force pushes**, **Require a pull request before merging**, dan **Require status checks to pass** dengan `check`, `database`, `production` | Denny | Gratis selama repo publik | Push langsung ke `main` ditolak |
| 5 | Isi pengaturan Supabase prod sesuai tabel **Pengaturan Supabase** di bawah. Jangan sambungkan GitHub di proyek ini | Denny | Gratis | Baca ulang tiap baris di dashboard |
| 6 | Pasang migrasi dan Edge Function: **Actions**, **Production install**, **Run workflow**, branch `dev`. Baca daftarnya, lalu **Review deployments**, centang `production`, **Approve and deploy** | Denny | Gratis | Kedua langkahnya hijau, dan yang terakhir menulis "Installed." |
| 7 | Isi awal brand: jalankan isi `supabase/production/first-data.sql` di SQL Editor Supabase prod. Hanya bisa sekali | Denny | Gratis | Dijalankan lagi, jawabannya "This database already has a company" |
| 8 | Masih di SQL Editor: `select vault.create_secret('https://kahfzaigzhzohoruhvvy.supabase.co', 'project_url');` | Denny | Gratis | Baris "Alamat proyek di Vault" di langkah 12 |
| 9 | Isi `RESEND_API_KEY` dan `SUMMARY_TO` di **Edge Functions**, **Secrets**. Pakai API key Resend baru, bukan milik dev. Untuk cetak tanpa pertanyaan izin, isi juga dua rahasia QZ Tray (`docs/runbook.md`). Kunci notifikasi HP dibuat sendiri, tidak ada yang diisi | Denny | Gratis sampai 3.000 email sebulan | `select private.request_daily_summary();`, lalu lihat jawabannya seperti di runbook |
| 10 | Sambungkan Worker `maryam-app-prod` ke branch `main` seperti bagian **Menyambungkan pertama kali**, dengan kunci `sb_publishable_` dari Supabase prod | Denny | Gratis | `maryam.bynamed.com` terbuka dan menampilkan Maryam Premium |
| 11 | Denny mendaftar di `maryam.bynamed.com`, lalu dijadikan developer. Om mendaftar, lalu dijadikan owner. Perintahnya di runbook, **Owner pertama** dan **Akun developer** | Denny dan om | Gratis | Keduanya bisa masuk dan melihat semua menu |
| 12 | Jalankan isi `scripts/production/check.sql` di SQL Editor, paling cepat 5 menit setelah langkah 8 | Denny | Gratis | Kolom `jumlah` sama dengan `seharusnya` di semua baris |
| 13 | Buka pemeriksa keamanan di Supabase prod: **Advisors**, **Security** | Denny | Gratis | Tidak ada yang merah. Peringatan "signed-in users can execute security definer function" memang disengaja |

Sampai di sini aplikasinya sudah hidup, tapi kosong. Tidak ada biaya, jadi boleh dikerjakan jauh hari. Proyek gratis tertidur kalau seminggu tidak dipakai, dan bisa dibangunkan dari dashboard.

### Bagian 2, seminggu sebelum hari dipakai

| No | Langkah | Siapa | Biaya | Cara ceknya |
|---|---|---|---|---|
| 14 | Naikkan organisasi production ke Supabase Pro, bukan organisasi dev. Biarkan **Spend cap** menyala | Denny | $25 sebulan. Dev tetap gratis | **Database**, **Backups** berisi cadangan harian besoknya |
| 15 | Setelah Pro: nyalakan **Leaked password protection** | Denny | Termasuk Pro | Kata sandi `password123` ditolak |
| 16 | Cadangan malam dan foto pindah ke production: ulangi **Menyalakan cadangan malam** di runbook untuk Supabase prod, dengan bucket baru dan kata sandi berkas baru. Isi environment `backup` di GitHub diganti, bukan ditambah, jadi sejak itu dev tidak dicadangkan | Denny | Gratis sampai 10 GB, lalu sekitar $7 per TB sebulan | **Actions**, **Nightly backup**, **Run workflow** hijau semua |
| 17 | Uji pulihkan dengan tangan sekali, dari berkas langkah 16 | Denny | Gratis | Tertulis "Restored. All ... tables have the same rows." |
| 18 | Pantau dari luar dengan UptimeRobot, alamat `https://maryam.bynamed.com` | Denny | Gratis | Email percobaannya masuk |
| 19 | Hari percobaan di `maryam-dev.bynamed.com`, dan di `doubleco-coba.bynamed.com` untuk pengguna Doubleco: 2 sampai 3 staf asli mencoba tugasnya sendiri tanpa diajari, dengan HP Android, printer struk, printer label, dan notifikasi yang asli | Denny dan staf | - | Setiap tugas selesai tanpa ditolong. Yang macet dibetulkan dulu |
| 20 | Di production: isi toko, rekening dan laci kas, nama staf, tukang potong, dan harga | Denny dan om | - | Setiap toko punya laci kas, setiap staf bisa masuk |
| 21 | Siapkan **Layar Doubleco di production** di bawah | Denny | Gratis | Semua baris di tabelnya sudah dicek |

Percobaannya di dev, bukan di production, karena catatan di production tidak bisa dihapus.

Setelah langkah 16, pasang yang terbaru dulu dengan **Rilis berikutnya** di bawah. Sebelum langkah 16, tombolnya hanya mau dipakai untuk pemasangan pertama, karena cadangan production belum ada.

### Bagian 3, hari dipakai

Pilih awal minggu yang tidak ramai, tepat setelah gajian Sabtu. Pengguna Doubleco tetap memakai layar yang sama, yang berganti cuma alamat dan databasenya. Database Doubleco yang lama tidak disentuh dan disimpan sebagai cadangan.

| No | Langkah | Siapa | Cara ceknya |
|---|---|---|---|
| 22 | Kunci gajian Sabtu itu di Doubleco yang lama, lalu tandai semuanya dibayar. Semua orang berhenti mencatat sampai langkah 26. Jangan hapus apa pun di sana | Denny | Minggunya tertulis terkunci, dan semua penjahit tertulis dibayar |
| 23 | Unduh salinan terbaru dari Doubleco, lalu masukkan lewat `/settings/doubleco`: **Cek dulu**, baru **Pindahkan sekarang**. Lanjut foto sampel WO dan nomor rekening penjahit. Langkahnya di runbook | Denny | **Cek dulu** tidak menemukan masalah, dan jumlah kartu, sisa kasbon, dan gajian terakhirnya sama dengan Doubleco |
| 24 | Isi saldo awal dari hitungan fisik, boleh ditempel dari Excel: kas (**Keuangan**, **Isi saldo awal**), barang jadi (**Produk**, **Stok awal**), bahan (**Bahan**, **Stok awal**), alat (**Alat**, **Stok awal**), dan sisa utang supplier (**Keuangan**, **Tempo supplier**, **Catat utang lama**). Harga kain atau alat yang belum tahu dikosongkan dulu, lalu diisi lewat **Isi harga** | Om dan staf | Saldo dan stok di aplikasi sama dengan hitungan |
| 25 | Jalankan cadangan sekali lagi: **Actions**, **Nightly backup**, **Run workflow** | Denny | Hijau semua |
| 26 | Pengguna Doubleco membuka alamat barunya dan masuk dengan akun Maryam. Coba satu kartu lama: scan, lalu lihat datanya | Denny dan pengguna Doubleco | Kartunya ketemu, dan tidak ada tanda UJI COBA |
| 27 | Mulai mencatat, di Doubleco dengan alamat baru atau di Maryam. Minggu pertama kas ditutup tiap hari dan stok beberapa model dicek acak | Semua | Tidak ada selisih yang tidak bisa dijelaskan |

### Layar Doubleco di production

Layar Doubleco yang dipakai sekarang tetap jalan sampai hari pindah. Yang disiapkan di sini adalah layar yang sama, memakai database production Maryam. Boleh disiapkan jauh hari, asal alamatnya belum dibagikan.

| No | Langkah | Siapa | Cara ceknya |
|---|---|---|---|
| A | Buat versi production layar Doubleco lewat PR: tanpa tanda UJI COBA, dan hanya bisa dibangun dari branch `main`. Salinan uji coba tetap ada untuk dev | Claude, setelah Denny minta | Tanda UJI COBA hilang di versi ini saja |
| B | Tentukan alamatnya, misalnya `doubleco.bynamed.com` **[Default]**. Jangan pakai alamat Doubleco yang sekarang, supaya yang lama tetap bisa dibuka | Denny | Alamatnya belum dipakai yang lain |
| C | Buat Worker baru untuk branch `main`, seperti **Menyambungkan pertama kali**. Perintah build `pnpm build:doubleco`, kunci `sb_publishable_` dari Supabase prod. Perintah deploy dan nama Worker mengikuti PR di langkah A | Denny | Alamatnya terbuka dan menampilkan halaman masuk |
| D | Buat akun Maryam untuk tiap pengguna Doubleco. Kode aktivasi dan akun lama tidak berlaku. Peran jahit dan potong cukup untuk kerja harian. Tarif, ukuran, tukang potong, CMT, dan upah khusus butuh admin | Denny atau om | Tiap orang sudah bisa masuk sekali |
| E | Isi minimal satu rekening atau kas di **Pengaturan**. Tanpa itu gajian tidak bisa ditandai dibayar | Denny | Pilihan kas muncul saat menandai dibayar |
| F | Atur ulang printer label di komputer yang dipakai, karena pilihannya tersimpan per alamat | Pengguna Doubleco | Satu label contoh tercetak pas |

### Kalau gagal

| Yang terjadi | Yang dikerjakan |
|---|---|
| Layar rusak setelah versi baru | Cloudflare, Worker `maryam-app-prod`, **Deployments**, pilih versi sebelumnya, **Rollback**. Databasenya tetap, karena migrasi selalu menerima aplikasi versi sebelumnya |
| Migrasi gagal | Berkas yang gagal tidak terpasang sama sekali. Jangan merge ke `main`. Perbaiki lewat PR baru, lalu pasang lagi |
| Data rusak | Pulihkan cadangan ke proyek baru yang kosong, lihat runbook **Memulihkan data asli**. Yang lama jangan ditimpa |
| Hari pertama kacau | Pengguna Doubleco kembali ke alamat lama, staf lain ke catatan lama. Datanya masih utuh sampai gajian terakhir karena tidak ada yang dihapus. Yang sudah telanjur dicatat hari itu, dari layar Doubleco baru atau dari Maryam, diunduh dari Maryam lewat **Unduh**, lalu diketik ulang di Doubleco lama. Umumkan satu alamat saja, supaya tidak ada yang mencatat di dua database. Batasnya sampai gajian Sabtu pertama: setelah itu lebih aman membetulkan Maryam daripada pindah balik |

### Rilis berikutnya

1. Semua yang akan dirilis sudah di `dev` dan sudah dicoba.
2. Denny menekan **Production install**. Cadangan production dibuat dan dicoba pulihkan dulu, daftar yang akan dipasang tampil, lalu menunggu **Approve** Denny. Jangan bersamaan dengan **Nightly backup**.
3. Baru Denny merge PR `dev` ke `main`. Cloudflare memasang aplikasinya sekitar satu menit kemudian, dan tidak menunggu database.

### Organisasi production

Sekali saja, oleh Denny, sebelum langkah lain. Dicek ke dokumentasi Supabase 26 Desember 2026: gratis, tanpa jeda, dan tidak ada data yang dipindah. Alasannya di `docs/keputusan/2026-12-26-siap-production.md`.

Syaratnya:
- Akun Supabase yang dipakai sama, dan perannya **Owner** di organisasi yang sekarang (**Team**).
- `maryam-app-prod` tidak tersambung ke GitHub. Yang tersambung hanya dev, dan itu dibiarkan.

Langkahnya:
1. Buka `https://supabase.com/dashboard/new`. Isi nama, misalnya `Maryam Production`, pilih paket **Free**, lalu buat organisasinya. Jangan buat proyek baru di dalamnya.
2. Buka proyek `maryam-app-prod`. Cek kode di alamatnya `kahfzaigzhzohoruhvvy`, supaya bukan dev.
3. **Project Settings**, **General**, bagian **Transfer project**, tekan **Transfer project**.
4. Di **Select Target Organization**, pilih organisasi baru, lalu baca hasil pemeriksaannya. Kalau muncul **Project cannot be transferred**, berhenti dan baca alasannya.
5. Tekan **Transfer Project**. Tidak ada tombol batal, tapi bisa dipindah balik dengan cara yang sama.

Berhasil kalau di `https://supabase.com/dashboard/organizations` organisasi baru berisi `maryam-app-prod`, dan yang lama tinggal `maryam-app-dev`.

Sesudahnya:
- Tidak ada yang perlu disambungkan ulang. Alamat, kode proyek, dan kunci production tetap. Dev, sambungan GitHub-nya, dan cadangan malam tidak tersentuh.
- Konektor Supabase milik Claude diizinkan per organisasi, jadi kemungkinan tidak lagi menjangkau production. Biarkan begitu: isi SQL untuk production ditempel Denny sendiri di SQL Editor. Kalau diizinkan ulang ke organisasi baru, Claude bisa kehilangan dev.
- Token untuk tombol **Production install** dibuat setelah pindah, dan dibatasi ke proyeknya, bukan ke organisasinya.

### Tombol Production install

Sekali saja. Hanya Denny yang memasukkan kuncinya dan menekan **Approve**, tidak pernah Claude.

1. Di GitHub: **Settings**, **Environments**, **New environment**, namanya `production`.
2. Centang **Required reviewers**, isi akun GitHub Denny. Matikan **Allow administrators to bypass configured protection rules**. Biarkan **Prevent self-review** mati, karena Denny juga yang menekan tombolnya.
3. **Deployment branches and tags**: pilih **Selected branches and tags**, lalu tambahkan `dev`.
4. Di Supabase: foto profil, **Account preferences**, **Access Tokens**, buat token baru yang dibatasi ke proyek `maryam-app-prod` saja. Izinnya:

   | Izin | Tingkat |
   |---|---|
   | Database, Migrations, Edge Functions | Read and write |
   | Project settings, Connection pooling, API keys | Read only |

5. Kembali ke environment `production`, **Add environment secret**, namanya `PRODUCTION_ACCESS_TOKEN`, isinya token itu. Jangan disimpan di tempat lain.

Yang dijaga tombolnya (`.github/workflows/production.yml`):
- Hanya jalan dari `dev`, dan hanya kalau pemeriksaan `check`, `database`, dan `production` di versi itu hijau.
- Berhenti kalau environment `production` belum punya penyetuju.
- Yang dipasang harus sama persis dengan daftar yang disetujui. Kalau beda, tidak ada yang diubah.
- Persetujuan yang datang lebih dari 3 jam setelah cadangannya ditolak. Tekan **Run workflow** lagi.
- Kalau ada izin token yang kurang, langkahnya berhenti dan menyebut izinnya. Tambahkan, lalu ulangi.

## Pengaturan Supabase

Pengaturan Auth tidak ikut deploy apa pun. Isinya di `supabase/config.jsonc` hanya berlaku untuk database lokal, jadi isian ini dipasang sendiri di dashboard tiap proyek.

| Tempat | Isian |
|---|---|
| Authentication, Sign In / Providers | **Allow new users to sign up** mati, karena pendaftaran hanya lewat Edge Function `sign-up` |
| Authentication, Sign In / Providers, Email | Menyala, panjang kata sandi minimal 8, dan syarat kata sandi yang sekarang saat menggantinya (require current password) menyala |
| Authentication, Sign In / Providers, Email | **Leaked password protection** menyala, hanya ada di paket Pro |
| Authentication, Rate Limits | Enable IP address forwarding menyala, supaya batas masuk dihitung per orang |
| Edge Functions, Secrets | `RESEND_API_KEY` dan `SUMMARY_TO`, untuk ringkasan error harian. Buat API key Resend terpisah untuk production |

Di production, Edge Function `sign-in`, `sign-up`, `create-staff`, `set-staff-password`, `change-password`, `forgot-password`, `sign-print`, `photo-links`, dan `send-notifications` dipasang setelah migrasinya, dengan pemeriksaan JWT mati karena masing-masing memeriksa kunci publik, sesi, atau tiket pemanggilnya sendiri. Langkah ringkasan error harian dan notifikasi ada di `docs/runbook.md`, dan dijalankan di dev maupun production.
