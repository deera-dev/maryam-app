# Panduan staf per peran, 27 Desember 2026

**Kata Denny:** "nanti buatin guidenya juga, lengkap dengan gambar, lengkap dengan semua pertanyaan, lengkap dengan cara pakainya, lengkap dengan setiap roles, intinya semua", dan "pakai bahasa indonesia yang paling mudah dimengerti, tanpa bertele tele". Ini menggantikan rencana satu halaman per peran di PRD 10.3.

| | Dulu | Sekarang |
|---|---|---|
| Panduan | Satu kalimat di empat layar | 93 tugas, masing-masing satu halaman: 3 sampai 6 langkah, gambar layar, dan tanya jawab |
| Pertama kali buka | Satu kalimat, hanya untuk owner | 3 sampai 5 tugas harian peran itu di Beranda, hilang setelah **Oke** |

## Di aplikasi
- **Panduan** dibuka dari Akun, dari Cari (ketik "panduan" atau langsung pertanyaannya), dan dari kartu di Beranda.
- Isinya mengikuti peran. Kasir hanya melihat tugas kasir. Owner dan admin bisa memilih melihat panduan peran lain.
- Paling atas tugas harian, lalu semua tugas per bagian. Tab **Tanya jawab** mengumpulkan semua pertanyaan. Kotak carinya mencari di tugas, pertanyaan, dan jawaban.
- **Cetak panduan**: A4 tegak, empat tugas per lembar. Satu tugas saja juga bisa dicetak.
- **Tampilkan petunjuk lagi** di Akun memunculkan lagi kartu di Beranda.
- **[Default]** Orang dengan beberapa peran mendapat tugas harian bergantian dari tiap perannya, paling banyak lima.

## Di kode
- Isinya di `src/app/guide/topics/`, satu file per bagian. Tidak di `messages.ts`, karena panjang dan hanya dimuat waktu panduan dibuka. Teks tombol dan judul halamannya tetap di `messages.guide`.
- Tes gagal kalau: nama tombol yang ditebalkan di panduan tidak ada lagi di layar, ada halaman atau tindakan baru yang belum dijelaskan, ada tugas tanpa gambar, atau ada kata yang dilarang.
- Gambar di `src/app/guide/pictures/`, diambil dengan `pnpm guide:pictures` dari Supabase lokal berisi data karangan. Nomor di gambar sama dengan nomor langkahnya. Caranya di `docs/runbook.md`.

Layar baru: tambah tugasnya di `topics/`, gambarnya di `tests/guide-pictures/shots/`, lalu jalankan `pnpm guide:pictures`.
