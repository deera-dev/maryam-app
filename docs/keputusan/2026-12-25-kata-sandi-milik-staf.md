# Kata sandi hanya diketahui stafnya, 25 Desember 2026

**Kata Denny:** "owner asli tidak boleh tau kata sandi stafnya, hanya saya sebagai developer bisa".

**Akun yang dibuatkan owner:** kata sandinya hanya sementara. Saat pertama masuk, orangnya wajib membuat kata sandi baru sebelum bagian lain terbuka. Akun yang daftar sendiri tidak perlu, karena kata sandinya memang pilihan orangnya.

**Ditegakkan di database:** `staff.must_change_password` menyala saat akun dibuat lewat `add_staff()`. Selama menyala, `private.current_staff_id()` kosong, jadi semua kebijakan RLS dan RPC menganggap orang itu belum punya akses, dari layar mana pun. Hanya server yang bisa mematikannya (`finish_password_change()`), tepat setelah kata sandinya berganti.

**Cara menggantinya:** Edge Function `change-password`, dipakai layar "Ganti kata sandi dulu" dan menu Akun. Kata sandi yang sekarang diperiksa dulu dengan batas percobaan yang sama seperti saat masuk, jadi HP yang tertinggal terbuka tidak cukup untuk mengambil alih akun dari layar ini. Kata sandi baru harus berbeda. Perangkat lain yang memakai akun itu keluar paling lama 1 jam kemudian. Riwayat mencatat kapan kata sandi sementaranya diganti, tanpa isinya. Penggantian berikutnya oleh pemiliknya sendiri tidak masuk riwayat aplikasi.

**Pengaman kedua:** Supabase Auth hanya memeriksa kata sandi yang sekarang kalau pengaturannya menyala, jadi pengaturan itu ikut dinyalakan (`docs/deploy.md`).

**Yang disadari:** selama kata sandi sementaranya belum diganti, owner bisa masuk memakai akun itu dan menggantinya lebih dulu. Orangnya akan tahu, karena kata sandi sementaranya tidak bisa dipakai lagi.
