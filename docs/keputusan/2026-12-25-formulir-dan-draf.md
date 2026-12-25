# Formulir dan draf di layar, 25 Desember 2026

Menerapkan `docs/tampilan-dan-teks.md` bagian Draf otomatis di atas `2026-12-25-draf-di-database.md`.

**Satu komponen untuk semua formulir:** `DraftForm` di `src/shared/drafts/`. Formulir baru cukup memberi aturan isian (Zod), cara membaca data, cara menyimpan, dan isiannya. Simpan otomatis, lanjut draf, Mulai baru, Ambil alih, dan pesan internet putus sudah ikut.

- Isian di draf memakai nama kolom database dan disimpan sebagai teks.
- Draf disimpan 1 detik setelah berhenti mengetik, saat pindah halaman, dan saat aplikasi disembunyikan atau ditutup.
- **Internet putus:** isian tetap di layar dengan tulisan "Isian belum tersimpan", lalu dicoba lagi setiap 5 detik. Kalau aplikasinya ditutup saat putus, isian terakhir tetap hilang.
- **Diambil alih:** orang pertama langsung hanya bisa melihat isian terbaru, dan diberi tahu.
- **Data asli berubah:** sebelum menyimpan, data dibaca ulang. Kolom yang hanya diubah orang lain ikut yang terbaru. Kolom yang diubah dua orang ditampilkan dulu, baru tersimpan setelah Simpan ditekan lagi.
- **Mulai baru** tidak bertanya, tapi ada tombol Batalkan yang mengembalikan drafnya.

**Pengaturan brand:** nama, warna, alamat, WhatsApp, catatan kaki, batas waktu keluar sendiri, dan awalan nomor dokumen. Nomor WhatsApp yang diawali 0 disimpan dengan 62. Dua awalan boleh ditukar.

**Daftar draf** ada di menu Akun, berisi draf milik sendiri dan draf orang lain yang boleh dibuka. Formulir baru didaftarkan di `src/features/accounts/draft-list.ts` supaya drafnya bisa dibuka dari sana. **[Default]** Semua draf brand itu dimuat sekaligus, lalu dicari dan disaring di HP, karena jumlahnya sedikit dan yang tidak disentuh 14 hari terhapus sendiri. Belum muncul di daftar Menunggu.

**Belum ada di layar:** logo (butuh tempat menyimpan gambar), jam dan isi notifikasi harian (belum ada notifikasinya), kategori uang (ikut modul keuangan), serta subdomain dan fitur aktif (hanya diubah lewat database).
