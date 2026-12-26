# Pindah halaman tanpa layar kosong, 26 Desember 2026

Denny: "perpindahan pagenya kadang ga smooth ya? ada blank putihnya dulu".

## Sebabnya, dari rekaman layar

1. Halaman lama dibuang begitu halaman baru dibuka, padahal datanya belum datang. Judul dan isinya kosong sampai datanya sampai, dan bentuk abu-abunya baru muncul setelah 300 milidetik.
2. Setiap daftar muncul dari transparan, jadi daftar yang datanya sudah ada pun kosong sebentar.
3. Kalimat dan tombol di judul halaman lama sudah berganti ke halaman tujuan sebelum halamannya pindah, jadi isinya bergeser.
4. Waktu aplikasi buka ulang, layarnya polos sampai semua berkasnya datang. Ini kerasa kalau versinya sering ganti.

## Yang dipasang [Default]

- **Halaman lama tetap tampil** sampai yang baru siap digambar, di tempat gulirannya yang tadi. Paling lama setengah detik untuk halaman yang judulnya belum diketahui, dan seperempat detik kalau tinggal sebagian isinya. Lewat dari itu bentuk halamannya langsung tampil tanpa jeda. Garis tipis di atas muncul setelah 300 milidetik. Sesudah masuk, layar masuknya juga tetap tampil sampai Beranda siap.
- **Judul halaman lama** tidak berubah sampai halamannya berganti. Menu yang ditekan tetap langsung menyala.
- **Daftar dan kotak tugas** tetap naik sedikit, tapi tidak lagi dari transparan.
- **Berkas halaman menu dimuat duluan** satu per satu setelah layar pertama selesai, hanya untuk menu yang boleh dibuka orang itu. Berhenti sebentar kalau halaman yang terbuka sedang mengambil data. Tidak jalan kalau HP-nya diatur hemat data atau jaringannya 2G. Karena sudah dimuat, versi baru juga lebih jarang membuat aplikasi buka ulang di tengah jalan.
- **Waktu aplikasi dibuka**, bentuk halamannya sudah ada di `index.html`, dan `public/start-look.js` memasang pilihan terang, gelap, dan teks besar sebelum gambar pertama.

## Hasil ukur

Chromium di salinan lokal, lebar HP 390 px (prosesor diperlambat 3 kali) dan laptop 1366 px. "Kosong" berarti judul atau isinya tidak terlihat.

| Perangkat dan jaringan | Pindah halaman yang sempat kosong | Kosong paling lama |
|---|---|---|
| HP, wifi | 12 dari 27, jadi 0 dari 26 | 0,22 detik, jadi 0 |
| HP, 4G | 12 dari 27, jadi 0 dari 26 | 0,42 detik, jadi 0 |
| HP, internet lambat (jeda 0,5 detik) | 12 dari 27, jadi 0 dari 26 | 1,14 detik, jadi 0 (yang lama tampil bentuk halamannya) |
| Laptop, wifi | 16 dari 19, jadi 0 dari 19 | 0,23 detik, jadi 0 |
| Laptop, 4G | 16 dari 19, jadi 0 dari 19 | 0,55 detik, jadi 0 |

Waktu sampai halaman baru siap tidak bertambah. Buka ulang aplikasi di jaringan sedang: layar polos sekitar 0,7 detik, sekarang bentuk halamannya langsung tampil.

Belum dicoba di HP asli.

## Untuk layar baru

- Selama menunggu data pakai `LoadingPage`, `Loading`, atau `RowSkeleton`. Ketiganya punya tanda `data-loading`, dan `SteadyPage` menahan halaman lama selama tanda itu ada. Yang menampilkan kosong sendiri tidak ikut tertahan.
- Jangan memakai `fade-in` untuk isi halaman.
- Kodenya di `src/app/navigation/`: `steady-page.tsx`, `keep-old-page.ts`, dan `load-ahead.ts`.
