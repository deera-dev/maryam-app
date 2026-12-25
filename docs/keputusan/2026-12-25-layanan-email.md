# Layanan email, 25 Desember 2026

**Keputusan Denny:** pakai Resend, untuk ringkasan error harian dan email akun (konfirmasi dan lupa kata sandi).

**Kenapa:** paket gratisnya 3.000 email per bulan dan 100 per hari, cukup untuk staf. Satu akun bisa dipakai Edge Function dan Supabase Auth sekaligus. Harga dicek 25 Desember 2026.

**Akibatnya:**
- Akunnya dibuat Denny. Email dikirim dari `mail.bynamed.com`, supaya `bynamed.com` tetap bebas dipakai untuk email usaha. Alamat itu harus terverifikasi di Resend sebelum email bisa terkirim ke staf.
- Lewat 100 email per hari, email berikutnya ditolak. Ini perlu diingat saat semua staf daftar di hari yang sama.

**Pilihan lain:** Brevo, 300 email per hari, gratis. Cloudflare Email Service, harus paket Workers berbayar untuk mengirim ke staf.
