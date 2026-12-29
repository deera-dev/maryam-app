# Masuk cukup dengan kata sandi, 25 Desember 2026

**Kata Denny:** "gausah pakai google authenticator atau verifikasi 2 langkah, password saja sudah cukup".

**Aturan:** semua staf, termasuk owner dan admin, masuk dengan nama pengguna dan kata sandi. Tidak ada kode dari HP. Ini mengganti kewajiban verifikasi dua langkah di PRD 3.3 dan 7.3.

**Yang diubah:** layar pasang dan isi kode dihapus. `private.current_staff_id()` hanya melihat status akun, dan `my_account()` tidak lagi membalas penanda verifikasi.

**Yang disadari:** siapa pun yang tahu kata sandi owner bisa membuka gaji dan keuangan. Yang masih menjaga: batas percobaan masuk, kata sandi minimal 8 huruf yang tidak mudah ditebak (`2026-12-29-kata-sandi-mudah-ditebak.md`), keluar sendiri kalau lama tidak dipakai, dan riwayat semua perubahan. Menutup akun dari aplikasi menyusul bersama layar Staf.

**Tidak berubah:** akun infrastruktur (GitHub, Supabase, Cloudflare) tetap mengikuti `docs/akses.md`.
