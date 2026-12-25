# Daftar dan masuk, 25 Desember 2026

Menerapkan bagian 3.3 dan 7.3 PRD.

**Daftar:** tanpa email, lihat `2026-12-25-akun-nama-pengguna.md`.

**Masuk:**
- Aplikasi mengirim nama pengguna dan kata sandi ke Edge Function `sign-in`. Fungsi itu mencari alamat di belakangnya, lalu masuk lewat Supabase Auth.
- Nama pengguna yang tidak ada dan kata sandi yang salah mendapat jawaban yang sama.
- **[Default]** Batas percobaan per 15 menit: 5 kali per nama pengguna dari satu alamat internet, 30 kali per nama pengguna dari semua alamat. Batas kedua lebih longgar supaya orang iseng tidak mudah mengunci akun orang lain. Berhasil masuk mengosongkan hitungan di alamat itu.

**Verifikasi dua langkah:** pernah dibuat untuk owner dan admin, lalu dicopot hari itu juga. Lihat `2026-12-25-kata-sandi-saja.md`.

**Status akun:** `my_account()` tetap bisa dibuka staf yang belum disetujui, supaya layar tahu harus menampilkan "Menunggu disetujui".

**Layar:**
- Alamat halamannya bahasa Inggris (`/sign-in`, `/sign-up`), sama dengan nama di kode.
- Brand saat mendaftar dibaca dari alamat aplikasi. Di alamat dev dan di komputer lokal muncul pilihan brand contoh.
- **[Default]** Aplikasi keluar sendiri setelah 12 jam tidak dipakai. Kalau brand mengisi `session_timeout_minutes`, angka itu yang dipakai, dan yang terkecil kalau stafnya ada di dua brand. Penghitungnya ada di perangkat, jadi ini pengaman untuk HP yang tertinggal, bukan pengganti menutup akun.
- Nama perangkat dan versi aplikasi hanya dikirim ke database, untuk riwayat.

**Library:** `@supabase/supabase-js`, klien resmi Supabase. Di Edge Function `@supabase/server`, paket resmi untuk memeriksa kunci pemanggil.

**Peringatan pemeriksa Supabase yang disengaja:** `my_account()` memang bisa dipanggil lewat API. Balasannya hanya data akun sendiri.
