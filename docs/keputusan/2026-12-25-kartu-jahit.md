# Kartu jahit dan setoran, 25 Desember 2026

Langkah kedua dan ketiga pindahan Doubleco (`2026-12-25-pindahan-doubleco.md`).

## Kartu
- Satu ikat jadi satu kartu, satu ukuran. Isi tiap ikat ditulis berderet, misal `12 12 9`, sama seperti di Doubleco. Sejak 26 Des 2026 cukup tulis isi satu ikat, semua ukuran langsung dibagi (`2026-12-26-kerja-cepat.md`), dan banyak kode bisa sekaligus (`2026-12-26-kartu-banyak-kode.md`).
- Isi kartu diambil dari hasil potong, dan jumlahnya tidak bisa melebihi yang tersisa.
- **[Default]** Satu ikat boleh berisi semua warna atau satu warna, dipilih saat membuat kartu. Kalau semua warna, pcs per warna dibagi menurut sisa tiap warna. Kartu terakhir mengambil sisanya, jadi total per warna selalu pas dengan hasil potong.
- Nomor kartu `KJ-2612-0001`, mengikuti nomor dokumen lain. QR berisi nomor itu saja, jadi kartu lama Doubleco berbentuk sama.
- Kertasnya 60 × 100 mm, sama seperti di Doubleco. Kalau penjahitnya belum dicatat, nama dan kodenya ditulis tangan.
- Kartu yang salah dibatalkan dengan alasan, lalu dibuat lagi. Potongan yang sudah punya kartu tidak bisa dibatalkan sebelum kartunya dibatalkan.

## Upah
- Tingkat upah model diisi sekali saat kartu pertamanya dibuat. Setelah itu hanya admin dan owner yang mengubahnya, sekalian upah khususnya kalau ada.
- Upah khusus menang atas tingkat, tapi hanya untuk penjahit sendiri. Tempat jahit luar tetap memakai harganya sendiri.
- Kartu menyimpan upahnya. Kalau tingkat, upah khusus, tarif hari itu, atau penjahitnya dibetulkan, upah di kartu ikut dibetulkan. Kartu yang sudah dibayar tidak akan ikut berubah (dibuat bersama gajian).

## Setor
- Penjahit wajib terisi saat setor. Tempat jahit luar juga bisa setor lewat layar yang sama.
- Kartu yang belum selesai semua tetap diterima, ditandai **Belum tuntas**, dan upahnya tetap penuh.
- Salah scan dibatalkan dengan alasan, dan kartunya kembali ke penjahit. **[Default]** Tidak ada batas 15 menit, karena uangnya baru keluar hari Sabtu.
- Kamera memakai pembaca QR bawaan browser kalau ada, dan `jsqr` di iPhone. Nomor kartu juga bisa ditulis.

## Pustaka baru
- `qrcode` untuk menggambar QR, `jsqr` untuk membacanya di browser yang belum bisa. Keduanya dipakai Doubleco.

Kalau jumlah ikatnya ternyata beda dari hasil potong, jumlahnya dibetulkan di kartunya. Lihat `2026-12-26-koreksi-hasil-potong.md`.
