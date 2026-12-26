# Aplikasi bisa dipasang di HP, 25 Desember 2026

**Dari Denny:** "oia kok aplikasinya ga bisa diinstall di hp ya?"

**Penyebabnya:** `manifest.webmanifest` memakai `display: browser`, supaya tombol kembali HP tidak berubah. Chrome tidak menawarkan pasang untuk setelan itu, dan PRD 7 memang meminta aplikasinya bisa dipasang.

**Yang berubah:**
- `display: standalone`, dengan `id` dan `scope` `/`.
- Tombol "Pasang di HP" di layar masuk dan di Akun (`src/shared/install`).
- Tombol kembali di dalam aplikasi untuk Daftar, Profil, Draf, Pengaturan dan daftar di bawahnya, serta bagian yang masih dibuat.
- Isi layar menjauh dari lekukan dan garis bawah HP.

**Tombol kembali HP tetap sama.** Riwayat halaman di aplikasi yang terpasang bekerja seperti di browser, jadi aturan di `2026-12-24-tombol-kembali.md` tetap berlaku, termasuk batas sebelum sentuhan pertama.

**Yang ikut diputuskan [Default]:**
- **Tanpa service worker** (sejak 26 Desember ada satu, khusus notifikasi, lihat `2026-12-26-notifikasi.md`). Syarat pasang Chrome yang sekarang tidak menyebutnya, dan aplikasi memang tidak punya mode tanpa internet.
- **Setelah dipasang di iPhone, staf masuk sekali lagi**, karena iPhone memisahkan data aplikasi terpasang dari Safari. Itu ditulis di langkahnya, dan tombolnya ada di layar masuk supaya bisa dipasang dulu.

**Sumber:** web.dev (install criteria) dan panduan iPhone dari Apple dalam bahasa Indonesia. Dibaca 25 Desember 2026.
