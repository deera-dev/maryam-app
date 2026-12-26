# Kartu jahit banyak kode sekaligus, 26 Desember 2026

Denny menyetujui contohnya: satu layar untuk semua kode yang belum punya kartu, satu simpan, satu cetak. Patokannya "gampang itu cara pakainya, kalau gampang tapi malah memperlambat pekerjaan itu bukan solusi".

## Hitungannya

| Kerjaan | Sebelum | Sekarang |
|---|---|---|
| 10 kode, tingkat dan isi ikat sama, sampai tercetak | 70 tekan, 10 kali ketik | 5 tekan, 1 kali ketik |
| 1 kode lewat Menunggu, sampai tersimpan | 6 tekan, 1 kali ketik | 4 tekan, 1 kali ketik |

## Cara kerjanya
- Halamannya `/sewing/cards/new`. Dibuka dari Menunggu di Beranda, tombol Kartu banyak kode di Bikin kartu jahit, atau Cari.
- Semua kode yang menunggu kartu sudah ada di daftar, 30 yang terbaru dulu. Sisanya masuk dengan satu tombol, kode lain lewat Tambah kode lain.
- Tautan `/sewing/cards/new?models=id,id` membuka kode itu saja, dan menang atas daftar di draf yang belum selesai.
- Tingkat upah dan isi satu ikat di atas mengisi semua baris. Setiap baris boleh beda. Model yang sudah punya tingkat tidak bisa diganti dari sini.
- Pembagian ikatnya memakai hitungan yang sama dengan formulir satu kode: dibagi per ukuran, semua warna jadi satu ikat, sisanya di kartu terakhir. Kalau isi tiap ikatnya beda, tekan kodenya untuk membuka formulir satu kode.
- Disimpan dalam satu transaksi. Kalau satu kode ditolak, tidak ada yang tersimpan dan kodenya disebut.
- Setelah simpan langsung ke halaman cetak, isinya hanya kartu dari simpanan itu, urut per kode (`/print/sewing-cards?batch=...`). Bisa dicetak ulang dari alamat yang sama.

## Kode yang dihitung di Menunggu
- Dihitung kalau sudah dipotong, belum batal atau diarsip, dan masih ada pcs yang belum jadi kartu. Tampil untuk bagian jahit, admin, dan owner.
- Kode lama dari Doubleco dianggap selesai kalau ada kartunya yang sudah dibayar di sana (`is_past`) dan tidak ada lagi kartunya yang masih di penjahit. Sisa pcs-nya dianggap selisih hitung. Kode itu tidak masuk hitungan, tapi tetap bisa dibikinkan kartu lewat Tambah kode lain.
- Kode lama yang belum pernah punya kartu tetap dihitung, karena di Doubleco pun upahnya baru jalan dari kartu.

## [Default]
- Baris yang isi ikatnya kosong dilewati, jadi tidak perlu dikeluarkan satu per satu.
- Tanggal diserahkan satu untuk semua, terisi hari ini.
- Paling banyak 50 kode dan 500 kartu sekali simpan, dan 200 kartu per kode seperti sebelumnya.
- Isi satu ikat tidak diisi otomatis dari yang terakhir, supaya kartu tidak terbuat dengan jumlah yang tidak dilihat orang.
