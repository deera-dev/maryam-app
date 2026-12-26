# Lonceng, ringkasan harian, dan notifikasi HP, 26 Desember 2026

**Keputusan Denny yang dipakai:** notifikasi Web Push, bukan email (20 Desember). Owner berhak tahu setiap tambahan dan potongan manual (24 Desember). Jam dan isi ringkasan diatur per brand, dan setiap orang mengizinkan sendiri (PRD 4.14).

## Cara kerjanya

- **Lonceng** ada di kanan atas semua halaman, dengan jumlah yang belum dibaca. Isinya di `/notifications`, bisa dicari, disaring, dan diurutkan. Menekan satu baris menandainya sudah dibaca dan membuka halaman yang dimaksud. Tombol kembali membuka daftar notifikasi.
- **Notifikasi HP** dinyalakan di halaman yang sama, per orang dan per perangkat. Setelah menyala, satu notifikasi percobaan dikirim, dan ada tombol **Coba kirim**. Layarnya menyebut perangkat mana yang menyala, lalu memberi tahu apakah percobaannya sampai. Kalau tidak muncul atau tidak sampai dalam 15 detik, langkah memeriksa pengaturan perangkat itu ditampilkan.
- **Ringkasan harian** dibuka dari notifikasinya, halaman `/daily-summary`, bisa pindah hari. Setiap angka membuka daftarnya, dan ada jalan ke Laporan penjualan hari itu.
- **Jam dan isi** diatur owner atau admin di Pengaturan > Ringkasan harian.

## Yang masuk lonceng

| Kejadian | Siapa yang dikabari | Masuk ke HP |
|---|---|---|
| Ringkasan harian | Owner, admin, keuangan | Ya |
| Bonus atau denda penjahit dicatat atau dibatalkan | Owner | Tidak |
| Bonus atau denda staf dicatat atau dibatalkan | Owner | Tidak |
| Upah dibuka lagi, nota upah batal, slip gaji batal | Owner | Tidak |
| Laporan masalah selesai | Yang melapor | Ya |

Orang yang melakukannya sendiri tidak dikabari. Data pindahan dari Doubleco tidak membunyikan lonceng.

## Pilihan awal [Default]

- Ringkasan dikirim jam 20.00 dengan semua isi. Jam sebelum 12.00 berarti isinya hari kemarin. Hari tanpa catatan sama sekali tidak dikirimi.
- Isinya: penjualan toko dan retur, pesanan baru, pcs dipotong, disetor, dan selesai finishing, uang masuk dan keluar, serta tambahan dan potongan manual.
- Pengirim diperiksa tiap 5 menit, jadi bisa terlambat sampai 5 menit. Kalau servernya mati saat jamnya, ringkasan masih dikirim sampai 2 jam kemudian, lalu dilewati.
- Teks di HP hanya jumlah, misal "4 nota toko, 120 pcs dipotong". Rupiah hanya terlihat di dalam aplikasi, karena notifikasi tampil di layar terkunci.
- Keluar lewat tombol Keluar mematikan notifikasi di perangkat itu. Keluar otomatis karena lama tidak dipakai tidak mematikannya.
- Kasbon yang dibatalkan tidak membunyikan lonceng, karena bukan tambahan atau potongan.

## Hak lihat

- Hak diperiksa lagi saat notifikasi dibaca, bukan hanya saat dibuat. Orang yang izinnya dicabut tidak bisa membuka notifikasi lama tentang gaji, dan hitungannya ikut hilang.
- Ringkasan dihitung sebagai masing-masing penerima. Kas hanya untuk owner dan keuangan, gaji hanya untuk yang boleh lihat gaji.

## Kunci VAPID

Kunci dibuat sendiri oleh Edge Function `send-notifications` saat pertama kali jalan, lalu disimpan di Vault database. **Ini mengubah PRD 4.14**, yang menyebut rahasia Edge Function: dengan cara ini tidak ada kunci yang pernah dilihat atau disalin orang, dan dev serta production otomatis punya kunci berbeda. Kalau kuncinya dihapus, semua orang harus menyalakan notifikasi lagi.

Edge Function dipanggil database lewat `pg_net` dengan kunci acak yang juga ada di Vault. Tanpa kunci itu panggilan ditolak.

## Tabel tanpa riwayat

`private.notifications`, `private.push_devices`, `private.push_deliveries`, dan `private.brand_daily_summaries` tidak masuk `audit_log`. Isinya turunan dari catatan yang sudah punya riwayat, dan alamat perangkat tidak perlu disalin ke mana-mana. Alamat perangkat hanya diterima kalau milik layanan notifikasi Google, Apple, Mozilla, atau Microsoft.

## Service worker

Aplikasi sekarang punya service worker, `public/notification-worker.js`, hanya untuk menerima dan membuka notifikasi. Ia tidak menyimpan halaman dan tidak ikut campur permintaan jaringan, jadi versi baru aplikasi tetap langsung terbuka. Service worker baru dipasang saat orang menyalakan notifikasi.

## Library baru

`web-push` untuk enkripsi dan tanda tangan Web Push di Edge Function. Alternatifnya menulis sendiri enkripsi aes128gcm dan tanda tangan VAPID, sekitar 150 baris yang harus dirawat sendiri.

## Aplikasi yang dibuka dengan tampilan HP di komputer

Chrome di komputer bisa menampilkan aplikasi seperti di iPhone. Notifikasinya tetap masuk ke komputer itu, bukan ke iPhone. Karena itu nama perangkat dibaca dari `navigator.platform`, bukan dari nama browser yang bisa ditiru.

Setiap percobaan punya tanda sendiri. Sebelumnya semua percobaan memakai tanda yang sama, sehingga yang kedua menggantikan yang pertama tanpa bunyi.

## Yang belum ada

- Belum dicoba di HP asli. Tes otomatis memakai layanan notifikasi tiruan dan service worker asli di Chromium.
