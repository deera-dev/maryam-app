# Runbook

Kerangka awal. Lengkapi saat fondasi dibangun.

## Rilis ke production
Yang pertama kali: `docs/deploy.md`, bagian **Menyalakan production**. Yang berikutnya:
1. Semua PR sudah di `dev` dan dicoba di dev.
2. Pemeriksa keamanan Supabase bersih.
3. Kalau ada migrasi: buat cadangan production, lewat **Actions**, **Nightly backup**, **Run workflow**, lalu pasang migrasinya dengan persetujuan Denny. Migrasi selalu lebih dulu dari aplikasinya.
4. PR `dev` ke `main`, di luar jam sibuk toko.
5. Catat di `CHANGELOG.md` dengan bahasa sederhana.
6. Cek alamat production terbuka dan alur utama jalan.

## Rollback
- Tampilan: kembalikan ke deploy Cloudflare sebelumnya.
- Database: perbaikan selalu lewat migrasi baru. Pulihkan dari cadangan hanya kalau data rusak, dengan persetujuan Denny.

## Menyalakan cadangan malam
Sekali saja, setelah tempat penyimpanannya dipilih.
1. Buat bucket tertutup, dengan kunci akses yang hanya berlaku untuk bucket itu. Kunci berkasnya supaya tidak bisa dihapus selama 30 hari. Hapus otomatis isi `daily/` setelah 60 hari, dan biarkan `monthly/` dan `photos/`.
2. Buat dua kata sandi panjang, misal dengan `openssl rand -hex 32`: satu untuk akun pembaca, satu untuk mengunci berkas. Simpan di pengelola kata sandi. **Tanpa kata sandi berkas, cadangan tidak bisa dibuka siapa pun.** Jangan diganti di tengah jalan: foto lama tetap terkunci dengan kata sandi lama. Kalau harus diganti, pakai bucket baru.
3. Di SQL Editor Supabase: `alter role backup_reader login password '...';`
4. Di GitHub: **Settings**, **Environments**, buat `backup`, batasi ke branch `dev`, lalu isi:

| Jenis | Nama | Isi |
|---|---|---|
| Secret | `BACKUP_DATABASE_URL` | Alamat **Session pooler** dari tombol Connect di Supabase, ditempel apa adanya |
| Secret | `BACKUP_DATABASE_PASSWORD` | Kata sandi akun pembaca |
| Secret | `BACKUP_PASSPHRASE` | Kata sandi berkas |
| Secret | `BACKUP_STORAGE_URL` | Alamat S3 penyimpanan |
| Secret | `BACKUP_STORAGE_KEY_ID`, `BACKUP_STORAGE_KEY` | Kunci akses bucket |
| Variable | `BACKUP_BUCKET` | Nama bucket |
| Variable | `BACKUP_STORAGE_REGION` | Wilayah bucket seperti di alamat S3-nya. Kosongkan untuk Cloudflare R2 |

5. Di **Settings**, **Secrets and variables**, **Actions**, **Variables**: `BACKUP_ENABLED` isi `true`.
6. Buka **Actions**, **Nightly backup**, tekan **Run workflow**. Semua langkahnya harus hijau. Jangan bersamaan dengan pemasangan migrasi: selama sekitar satu menit data dibaca, migrasi yang mengubah tabel bisa gagal terpasang.

## Uji pulihkan bulanan
Setiap malam cadangan sudah dipulihkan otomatis ke database kosong yang langsung dihapus. Uji bulanan memastikan orang juga bisa melakukannya. Jangan pulihkan ke dev, karena isinya data asli.
1. Buka **Actions**, **Nightly backup**. Pastikan tadi malam jalan dan hijau.
2. Unduh satu berkas dari `daily/` ke laptop yang ada Docker-nya.
3. `BACKUP_PASSPHRASE='...' scripts/backup/check.sh berkas.tar.gpg`
4. Hapus berkas unduhannya. Catat hasilnya untuk laporan bulanan ke om.

## Memindahkan data lama Doubleco
Sekali per brand, dengan akun developer, dan di production hanya dengan persetujuan Denny. Aturannya di `docs/keputusan/2026-12-25-data-lama-doubleco.md`.
1. Kunci dulu gajian minggu itu di Doubleco, lalu jangan mencatat apa pun sampai salinannya masuk. Setelah itu pengguna Doubleco lanjut di layar yang sama dengan alamat baru (`docs/deploy.md`, **Layar Doubleco di production**).
2. Unduh salinannya dari SQL Editor Supabase Doubleco. Perintahnya hanya membaca.
3. Di Maryam buka `/settings/doubleco`, pilih filenya, tekan **Cek dulu**.
4. Kalau semuanya cocok, buat cadangan, lalu tekan **Pindahkan sekarang**.
5. Isi nomor rekening penjahit, lalu hapus file unduhannya.
6. Unduh foto sampel WO dengan dua perintah di Terminal. Ganti `KODE_PROYEK` dengan kode proyek Doubleco, yaitu 20 huruf setelah `/project/` di alamat Supabase-nya. Urutannya jangan dibalik, supaya hanya mengunduh.
   - `npx supabase@3.8.0 login`
   - `npx supabase@3.8.0 storage cp -r ss:///work-order-photos ~/Downloads/foto-wo --remote=KODE_PROYEK --experimental -j 4`
7. Di `/settings/doubleco`, bagian **Foto sampel WO lama**, pilih folder `foto-wo`, lalu tekan **Masukkan**. Yang gagal bisa diulang. Setelah semua masuk, hapus foldernya.

## Memulihkan data asli
Hanya dengan persetujuan Denny, dan selalu ke proyek Supabase baru yang kosong, bukan menimpa yang lama.
1. Buat proyek baru di Singapura, salin alamat **Session pooler** akun `postgres`.
2. `RESTORE_DATABASE_URL='...' BACKUP_PASSPHRASE='...' scripts/backup/restore.sh berkas.tar.gpg`. Skrip menolak database yang sudah ada isinya, dan mencocokkan setiap tabel di akhir.
3. Pulihkan fotonya. Butuh AWS CLI, alamat dan kunci penyimpanan seperti di tabel cadangan malam, dan kunci `sb_secret_` proyek baru itu. Boleh diulang kalau terputus.
   ```
   BACKUP_PASSPHRASE='...' BACKUP_BUCKET='...' AWS_DEFAULT_REGION='...' AWS_ENDPOINT_URL='...' \
   AWS_ACCESS_KEY_ID='...' AWS_SECRET_ACCESS_KEY='...' \
   RESTORE_PROJECT_URL='https://KODE_PROYEK_BARU.supabase.co' RESTORE_SECRET_KEY='...' \
   scripts/backup/restore-photos.sh
   ```
4. Pasang ulang pengaturan dan Edge Function mengikuti `docs/deploy.md`, isi lagi `project_url` di Vault, lalu jalankan `scripts/production/check.sql`. Semua orang masuk lagi, dan menyalakan notifikasi HP lagi.
5. Ganti alamat database di `config/deploy-target.ts` dan kunci publiknya di Cloudflare.

## Owner pertama
Hanya sekali per perusahaan, dan di production hanya dengan persetujuan Denny.
1. Orangnya mendaftar lewat aplikasi seperti staf biasa.
2. Di SQL Editor Supabase: `select private.make_owner('nama_pengguna');`
3. Owner menekan Cek lagi, atau masuk lagi.

## Akun developer
Developer adalah owner yang juga boleh mengganti kata sandi orang lain. Hanya untuk Denny, dan di production hanya dengan persetujuan Denny.
1. Orangnya sudah punya akun di aplikasi.
2. Di SQL Editor Supabase: `select private.make_developer('nama_pengguna');`
3. Developer memuat ulang aplikasinya.

Mencabutnya, dengan akunnya tetap jadi owner: `delete from public.company_developers where staff_id = (select id from public.staff where username = 'nama_pengguna');`

## Menyalakan ringkasan error harian
Sekali per proyek Supabase, setelah migrasinya terpasang.
1. Pasang Edge Function `daily-summary`, dengan pemeriksaan JWT mati karena fungsi itu memeriksa kuncinya sendiri.
2. Di **Edge Functions**, **Secrets**, isi `RESEND_API_KEY` dan `SUMMARY_TO` (email pemilik akun Resend).
3. Di SQL Editor: `select vault.create_secret('https://<ref proyek>.supabase.co', 'project_url');`
4. Coba sekarang: `select private.request_daily_summary();`, lalu lihat jawabannya dengan `select status_code, content from net._http_response order by id desc limit 1;`

## Notifikasi HP

Di dev tidak ada langkah. Di production, `project_url` harus sudah ada di Vault (langkah 3 di atas) dan Edge Function `send-notifications` terpasang. Dalam 5 menit kuncinya dibuat sendiri. Cek dengan `select count(*) from vault.secrets where name like 'push_%_key';`, hasilnya 3.

Tidak ada notifikasi yang masuk:

1. Di HP: buka lonceng, tekan **Coba kirim**. Kalau tertulis Diblokir, izinkan lewat pengaturan browser atau HP.
2. Di database: `select status, return_message, start_time from cron.job_run_details where command like '%send_notifications%' order by start_time desc limit 5;`
3. Error dari pengirimnya masuk ke ringkasan error harian dengan nama `send-notifications` dan `brand-daily-summary`.

Jangan hapus `push_public_key` dan `push_private_key` dari Vault. Kalau hilang, semua orang harus menyalakan notifikasi lagi.

## Menghilangkan pertanyaan izin QZ Tray
Cetak langsung sudah jalan tanpa langkah ini, hanya saja QZ Tray bertanya tiap kali mencetak.
1. Di komputer yang memakai printer: klik kanan ikon QZ Tray, **Advanced**, **Site Manager**, **+**, **Create New**, lalu jawab Yes. QZ Tray membuat folder berisi `digital-certificate.txt` dan `private-key.pem`.
2. Di Supabase: **Edge Functions**, **Secrets**. Isi `QZ_CERTIFICATE` dengan seluruh isi `digital-certificate.txt`, dan `QZ_PRIVATE_KEY` dengan seluruh isi `private-key.pem`.
3. Simpan foldernya di pengelola kata sandi, lalu hapus dari komputer itu. Kunci ini jangan dikirim lewat chat atau disimpan di repo.
4. Muat ulang aplikasinya, lalu cetak halaman uji dari **Pengaturan**, **Printer**, **Atur geseran**. Pertanyaannya tidak muncul lagi.

Kalau printernya dipakai dari komputer lain, sertifikat yang sama didaftarkan di Site Manager komputer itu.

## Kata sandi lupa
Pastikan dulu yang meminta memang orangnya, lewat telepon atau bertemu langsung.
- **Masih ingat, cuma mau ganti:** buka Akun, "Ganti kata sandi".
- **Staf dan owner:** orangnya menekan "Lupa kata sandi?" di layar masuk, lalu menyebutkan kodenya. Owner atau developer membuka permintaannya di Beranda, bagian Menunggu, mengetik kode itu, lalu **Setujui**. Permintaan dari owner hanya bisa disetujui developer.
- **Tidak bisa lewat halaman itu:** developer mengganti kata sandinya dari aplikasi, di Staf, pilih orangnya, **Ganti kata sandi**. Semua perangkat orang itu keluar paling lama 1 jam kemudian, dan riwayat mencatat siapa yang menggantinya. Owner dan admin tidak bisa.
- **Developer:** tidak bisa dari aplikasi.
  1. Di SQL Editor Supabase, isi nama pengguna dan kata sandi barunya:
     ```sql
     with login as (
       update auth.users
       set encrypted_password = extensions.crypt('kata sandi baru', extensions.gen_salt('bf'))
       where id = (select user_id from public.staff where username = 'nama_pengguna')
       returning id
     )
     delete from auth.sessions where user_id in (select id from login);
     ```
  2. Hapus query itu dari SQL Editor, karena berisi kata sandi.

## Saat ada error
1. Lihat ringkasan error harian dan tabel `error_logs`, di SQL Editor Supabase: `select * from private.error_logs order by last_seen_at desc;`
2. Lihat log Supabase dan Cloudflare.
3. Lihat daftar Laporan masalah di Pengaturan.
4. Perbaiki di branch fitur dengan tes yang mencegahnya muncul lagi.

## Printer struk di laptop
Printernya boleh lewat kabel USB atau Bluetooth, asal memakai perintah ESC/POS.
1. Pasang printernya di laptop sampai muncul di daftar printer. Lalu pasang QZ Tray dari situs resminya dan jalankan.
2. Di aplikasi: **Cari**, ketik "printer", buka **Printer**. Pilih lebar kertas, tekan **Cari printer di komputer ini**, lalu pilih printernya. Kalau Chrome bertanya soal aplikasi di perangkat ini, izinkan.
3. Tekan **Cetak contoh struk**.
4. Supaya QZ Tray tidak bertanya izin tiap struk, ikuti "Menghilangkan pertanyaan izin QZ Tray" di atas.

Pilihannya hanya untuk laptop dan browser itu. Kalau QZ Tray sedang mati, jalankan lagi lalu tekan **Cetak struk** di halaman penjualannya.

## Printer struk dan label di HP Android
Satu printer thermal bisa dipakai untuk dua kertas: label 40 x 30 mm dan struk 80 mm. Aplikasinya bicara lewat dua jalan, dan memilih sendiri mana yang cocok:
- **Bluetooth klasik:** printernya diingat, jadi cukup dipilih sekali. Butuh Chrome 138 atau lebih baru, dan printernya sudah dipasangkan di pengaturan Bluetooth HP.
- **Bluetooth BLE:** cadangan untuk printer yang tidak punya Bluetooth klasik. Chrome tidak mengingatnya, jadi dipilih lagi setiap aplikasi dibuka.

Tes pertama:
1. Cek versi Chrome: titik tiga, **Setelan**, **Tentang Chrome**. Harus 138 atau lebih.
2. Nyalakan printer, pasang kertas struk. Kalau printernya punya mode label dan struk, pilih struk.
3. Di pengaturan Bluetooth HP, pasangkan printernya. PIN biasanya 0000 atau 1234. Kalau muncul dua nama, pilih yang tidak berakhiran LE atau BLE.
4. Di aplikasi: **Cari**, ketik "printer", buka **Printer**. Pastikan lebar kertasnya 80 mm, tekan **Pilih printer**, lalu pilih printernya.
5. Baca keterangannya. "Diingat di alat ini" artinya lewat Bluetooth klasik. "Harus dipilih lagi setiap aplikasi dibuka" artinya lewat BLE.
6. Tekan **Cetak contoh struk**. Kalau yang keluar huruf acak, kertas kosong, atau tidak keluar apa-apa, pilih **Cara 2**, lalu cetak lagi. Cara 1 untuk printer struk (ESC/POS), Cara 2 untuk printer label (TSPL).
7. Garis putus-putusnya harus pas satu baris dari tepi ke tepi. Kalau turun ke baris kedua, pilih 58 mm. Kalau hanya sebagian, pilih 80 mm.
8. Tutup Maryam sampai hilang dari daftar aplikasi, buka lagi, lalu jual satu barang. Struknya harus keluar tanpa memilih printer.
9. Matikan printernya, lalu jual satu barang. Harus muncul "belum keluar". Nyalakan lagi, tekan **Cetak lagi**.
10. Ganti ke kertas label dan cetak satu label, lalu jual satu barang. Aplikasinya harus minta kertas struk dulu, bukan mencetak di label.

Kalau printernya tidak muncul di **Pilih printer**: tutup daftarnya, lalu tekan **Cari di sekitar**. Kalau tetap tidak ada, matikan dan nyalakan lagi, dekatkan, dan pastikan tidak sedang tersambung ke HP lain.
Kalau aplikasinya bilang alatnya bukan printer yang dikenal, catat merek dan modelnya, lalu minta developer menambah kode layanannya di `src/shared/print/bluetooth-writer.ts`.

## Mengambil ulang gambar panduan
Dipakai kalau tampilan layar berubah atau ada tugas baru di `src/app/guide/topics/`. Semuanya di komputer sendiri dengan data karangan. Jangan ambil dari maryam-dev, karena isinya nama asli dan repo ini publik.

1. `pnpm db:start`, dan `pnpm db:reset` kalau migrasinya baru.
2. `pnpm guide:pictures`. Sekitar dua menit: datanya dibuat dari `tests/guide-pictures/story-*.sql`, lalu tiap layar dibuka dan difoto. Satu tugas saja: `pnpm guide:pictures -g sell`. Browser lain dipakai lewat `CHROMIUM_PATH`.
3. Lihat gambarnya di `src/app/guide/pictures/`. Yang gagal berarti tombolnya pindah atau ganti nama: betulkan di `tests/guide-pictures/shots/` dan teksnya di `topics/`.
4. `pnpm guide:pdf` membuat PDF tiap peran di `guide-pdf/` (tidak ikut ke repo), sekitar setengah menit, memakai aplikasi yang baru dibangun dengan gambar tadi. Daftar isi dan nomor halamannya dihitung sendiri. Gagal kalau ada tugas yang terpotong atau nomor di daftar isi tidak sama dengan halamannya.
