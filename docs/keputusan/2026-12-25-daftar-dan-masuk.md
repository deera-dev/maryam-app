# Daftar dan masuk, 25 Desember 2026

Menerapkan bagian 3.3 dan 7.3 PRD.

**Daftar:**
- Staf mendaftar lewat Supabase Auth dengan email, nama pengguna, kata sandi, dan subdomain brand. Trigger `private.create_pending_staff()` langsung membuat baris `staff` berstatus `pending`.
- Status, peran, dan perusahaan tidak pernah dibaca dari isian pendaftar. Perusahaannya dicari dari subdomain.
- Email harus dikonfirmasi dulu sebelum bisa masuk.

**Masuk:**
- Aplikasi mengirim nama pengguna dan kata sandi ke Edge Function `sign-in`. Fungsi itu mencari emailnya, lalu masuk lewat Supabase Auth. Email tidak pernah dikirim ke aplikasi.
- Nama pengguna yang tidak ada dan kata sandi yang salah mendapat jawaban yang sama. Email yang belum dikonfirmasi hanya diberitahukan ke orang yang kata sandinya benar.
- **[Default]** Batas percobaan per 15 menit: 5 kali per nama pengguna dari satu alamat internet, 30 kali per nama pengguna dari semua alamat. Batas kedua lebih longgar supaya orang iseng tidak mudah mengunci akun orang lain. Berhasil masuk mengosongkan hitungan di alamat itu.

**Verifikasi dua langkah:**
- Owner dan admin yang belum mengisi kode verifikasi tidak bisa membaca atau menulis data apa pun. Database yang menolak, lewat `private.current_staff_id()`, bukan hanya layar.
- `my_account()` tetap bisa dibuka, supaya layar tahu harus menampilkan "menunggu disetujui" atau "isi kode verifikasi".

**Layar:**
- Alamat halamannya bahasa Inggris (`/sign-in`, `/sign-up`, `/forgot-password`, `/new-password`), sama dengan nama di kode.
- Brand saat mendaftar dibaca dari alamat aplikasi. Di alamat dev dan di komputer lokal muncul pilihan brand contoh.
- "Lupa kata sandi" juga dipakai kalau tautan konfirmasi hilang atau kedaluwarsa, karena membuka tautannya sekaligus mengonfirmasi email. Jadi tidak perlu tombol kirim ulang.
- Kata sandi hanya bisa diganti paling lama satu jam setelah tautan di email dibuka, supaya HP yang tertinggal tidak bisa dipakai menggantinya. Setelah diganti, akun itu keluar dari perangkat lain. Kalau akunnya punya verifikasi dua langkah, kodenya diminta dulu.
- **[Default]** Aplikasi keluar sendiri setelah 12 jam tidak dipakai. Kalau brand mengisi `session_timeout_minutes`, angka itu yang dipakai, dan yang terkecil kalau stafnya ada di dua brand. Penghitungnya ada di perangkat, jadi ini pengaman untuk HP yang tertinggal, bukan pengganti menutup akun.
- Nama perangkat dan versi aplikasi hanya dikirim ke database, untuk riwayat.

**Library:** `@supabase/supabase-js`, klien resmi Supabase. Di Edge Function `@supabase/server`, paket resmi untuk memeriksa kunci pemanggil.

**Peringatan pemeriksa Supabase yang disengaja:** `is_username_available()` dan `my_account()` memang bisa dipanggil lewat API. Keduanya hanya membalas ada atau tidaknya nama, dan data akun sendiri.

**Yang disadari:** `is_username_available()` terbuka untuk pendaftar, jadi orang bisa tahu suatu nama pengguna sudah dipakai. Tanpa itu, pendaftar baru tahu namanya dobel setelah gagal. Email dan nama orangnya tetap tidak terlihat.

**Pilihan lain:** masuk langsung dengan email dari aplikasi. Tidak dipakai, karena Denny memilih nama pengguna dan emailnya jadi harus terbuka.
