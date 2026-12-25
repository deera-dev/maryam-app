# Tingkat developer, 25 Desember 2026

**Kata Denny:** "owner asli tidak boleh tau kata sandi stafnya, hanya saya sebagai developer bisa".

**Aturan:**
- Ada satu tingkat di atas owner, yaitu developer. Developer bisa semua yang owner bisa, ditambah mengganti kata sandi staf dan owner.
- Owner dan admin tidak melihat tombol "Ganti kata sandi", dan database menolak kalau mereka mencobanya lewat jalan lain.
- Developer tidak bisa diubah, ditutup, atau dicabut dari aplikasi. Owner melihat siapa developernya, supaya tidak ada akses yang tersembunyi.
- Tidak ada yang bisa membaca kata sandi yang sedang dipakai, termasuk developer. Yang bisa hanya menggantinya dengan yang baru, dan itu tercatat di riwayat.

**Di database:** tabel `company_developers`, dengan kunci ke `company_owners`. Jadi developer selalu owner juga, dan semua pemeriksaan owner tetap berlaku tanpa diubah. Isinya hanya lewat `private.make_developer()` di SQL Editor, tidak ada izin tulis dari aplikasi. Pemeriksaannya `private.can_set_password()`, dipakai oleh fungsi dan oleh layar.

**[Default]** Kata sandi akun yang sudah ditutup dan kata sandi developer lain tidak bisa diganti dari aplikasi.

**Yang disadari:** owner masih memilih kata sandi pertama saat membuatkan akun. Kata sandi itu akan jadi sementara: orangnya wajib membuat yang baru waktu pertama masuk. Bagian itu dikerjakan terpisah.

**Pilihan lain:** peran `developer` di `staff_brand_roles`. Tidak dipakai, karena peran itu per brand dan bisa diberikan owner atau admin.
