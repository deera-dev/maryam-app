# Celah antarperan yang ditutup, 26 Desember 2026

Hasil pemeriksaan seluruh database sebelum production. 275 fungsi dicoba sebagai 15 orang berbeda. Orang luar, akun yang belum disetujui, akun yang ditutup, dan brand lain tidak bisa membaca atau mengubah apa pun. Yang ditemukan ada di dalam brand sendiri:

| Celah | Sekarang |
|---|---|
| Admin bisa memasang peran keuangan untuk dirinya sendiri lewat API, lalu melihat buku kas | Ditolak, sama seperti di layar Staf |
| Riwayat satu data bisa dipakai membaca riwayat data lain, dengan membuat data baru bernomor sama | Riwayat hanya menampilkan tabel yang memang jadi bagiannya (`private.history_parents`) |
| Tarif finishing, tarif upah, catatan HPP, dan pemakaian bahan ikut tampil di riwayat produk untuk semua staf | Hanya tampil untuk peran yang boleh membuka tabelnya |
| Satu data dengan nomor yang sama dengan seorang staf membuat tab Riwayat gagal terbuka | Nama orang selalu diambil dari data staf |
| Alamat akun di Supabase Auth bisa ditebak dari data staf, jadi batas percobaan masuk bisa dilewati | Akun baru memakai alamat acak |
| Satu alamat internet bisa mencoba banyak nama pengguna tanpa batas | Paling banyak 100 percobaan gagal per 15 menit |
| Akun yang belum disetujui bisa memenuhi ringkasan error dengan tulisan bebas | Paling banyak dua laporan per menit |

**Untuk tabel baru:** kalau trigger riwayatnya memakai data induk (`write_audit_log('..._id')`), daftarkan di `private.history_parents`. Kolom `roles` diisi kalau tabel itu lebih tertutup dari induknya. Tes gagal kalau lupa.

**Bukan memindahkan semuanya ke fungsi.** Tabel peran masih bisa ditulis langsung lewat aturan RLS yang diperketat, karena fungsi `set_staff_access` memakainya dan tesnya sudah lengkap.
