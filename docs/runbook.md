# Runbook

Kerangka awal. Lengkapi saat fondasi dibangun.

## Rilis ke production
1. Semua PR sudah di `dev` dan dicoba di dev.
2. Pemeriksa keamanan Supabase bersih.
3. Kalau ada migrasi: buat cadangan manual production dulu.
4. PR `dev` ke `main`, di luar jam sibuk toko.
5. Catat di `CHANGELOG.md` dengan bahasa sederhana.
6. Cek alamat production terbuka dan alur utama jalan.

## Rollback
- Tampilan: kembalikan ke deploy Cloudflare sebelumnya.
- Database: perbaikan selalu lewat migrasi baru. Pulihkan dari cadangan hanya kalau data rusak, dengan persetujuan Denny.

## Uji pulihkan bulanan
1. Ambil salinan malam terbaru.
2. Pulihkan ke dev.
3. Cek jumlah baris tabel utama dan beberapa saldo.
4. Catat hasilnya untuk laporan bulanan ke om.

## Owner pertama
Hanya sekali per perusahaan, dan di production hanya dengan persetujuan Denny.
1. Orangnya mendaftar lewat aplikasi seperti staf biasa, lalu mengonfirmasi emailnya.
2. Di SQL Editor Supabase: `select private.make_owner('nama_pengguna');`
3. Owner masuk lagi dan memasang verifikasi dua langkah.

## HP verifikasi dua langkah hilang
1. Pastikan dulu yang meminta memang orangnya, lewat telepon atau bertemu langsung.
2. Di dashboard Supabase: **Authentication**, **Users**, pilih orangnya, lalu hapus faktor verifikasinya.
3. Orangnya masuk lagi dan memasang verifikasi baru. Sampai terpasang, akunnya tidak bisa membuka data.

## Saat ada error
1. Lihat ringkasan error harian dan tabel `error_logs`.
2. Lihat log Supabase dan Cloudflare.
3. Lihat daftar "Laporan masalah".
4. Perbaiki di branch fitur dengan tes yang mencegahnya muncul lagi.
