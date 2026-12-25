# Akun cukup dengan nama pengguna, 25 Desember 2026

**Kata Denny:** "loginnya pakai username aja, jadi ada 2 cara punya akun ini, yaitu daftar username sendiri, nanti owner yang approve, atau owner juga bisa langsung membuatkan akun".

**Aturan:**
- Daftar cukup nama pengguna dan kata sandi. Setelah daftar, orangnya langsung masuk dan melihat "Menunggu disetujui".
- Hanya owner yang menyetujui dan membuatkan akun. Yang mengganti kata sandi staf hanya developer, lihat `2026-12-25-tingkat-developer.md`. Aturan persetujuannya ada di `2026-12-25-staf-daftar-dan-riwayat.md`.
- "Lupa kata sandi" lewat email dihapus. Layar masuk mengarahkan ke owner, yang meneruskannya ke developer.

**Alamat di belakang:** Supabase Auth tetap butuh alamat email. Server membuat `<id acak>@staff.invalid`. Akhiran `.invalid` dijamin tidak pernah ada, jadi tidak ada email yang bisa terkirim ke orang lain. Alamatnya tidak memuat nama pengguna, supaya tidak bisa ditebak untuk masuk tanpa lewat batas percobaan. Akun lama yang punya email asli tetap jalan, karena alamatnya dicari dari nama pengguna.

**Daftar hanya lewat server:** Edge Function `sign-up` membuat login lalu baris `staff` berstatus `pending`. Kalau langkah kedua gagal, login-nya dihapus lagi. Pendaftaran langsung ke Supabase Auth dimatikan, dan kalau pun menyala, akun seperti itu tidak menjadi staf.

**[Default] Batas daftar:** 30 percobaan per jam dari satu alamat internet, dan 100 akun baru per jam dari semua alamat. Percobaan yang ditolak tidak dihitung di batas kedua, supaya orang iseng tidak mudah menutup pendaftaran. Satu toko biasanya memakai satu alamat, jadi batasnya cukup untuk seluruh staf mendaftar di hari yang sama. Kalau penuh, owner masih bisa membuatkan akun.

**Dibuatkan owner:** Edge Function `create-staff` memeriksa dulu bahwa pemanggilnya owner brand itu, lalu memanggil `add_staff()` atas nama owner, jadi riwayat mencatat siapa yang membuatnya.

**Ganti kata sandi staf:** Edge Function `set-staff-password`. Semua sesi staf itu berakhir. Waktunya dicatat di `staff.password_reset_at`, jadi muncul di riwayat, tanpa kata sandinya. Dicatat sebelum kata sandinya diganti: lebih baik ada catatan yang gagal daripada penggantian tanpa catatan. Owner tidak bisa mengganti kata sandi owner lain. Caranya ada di runbook.

**Layarnya di Staf:** tombol "Buat akun" di daftar Staf hanya terlihat oleh owner, dan "Ganti kata sandi" di detail staf hanya oleh developer. Akun yang sudah ditutup juga hanya bisa dibuka lagi oleh owner, jadi tombolnya tidak tampil untuk admin.

**Kata sandi tidak pernah ditampilkan atau disimpan setelah dikirim:** isian yang gagal tetap ada selama formnya terbuka, lalu hilang. Kata sandi tidak masuk draf, riwayat, catatan error, atau penyimpanan HP.

**Ganti kata sandi sendiri:** semua orang, termasuk owner, bisa menggantinya di Akun, "Ganti kata sandi". Kata sandi yang sekarang diperiksa dulu lewat `sign-in`, jadi batas percobaannya sama dengan saat masuk, dan HP yang tertinggal terbuka tidak cukup untuk mengambil alih akun dari layar ini. Perangkat lain yang memakai akun itu keluar. Supabase Auth hanya memeriksa kata sandi yang sekarang kalau pengaturannya menyala, jadi pengaturan itu ikut dinyalakan sebagai pengaman kedua (`docs/deploy.md`). Penggantian oleh pemiliknya sendiri tidak masuk riwayat aplikasi, karena terjadi di Supabase Auth.

**Yang disadari:** owner tahu kata sandi pertama staf yang dibuatkannya, sampai staf itu menggantinya sendiri.

**Pilihan lain:** memakai nama pengguna sebagai alamat, misal `rina@staff.invalid`. Tidak dipakai, karena mudah ditebak dan harus ikut diganti kalau nama penggunanya berubah.
