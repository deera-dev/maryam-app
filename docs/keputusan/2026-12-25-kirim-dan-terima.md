# Kirim dan terima barang, 25 Desember 2026

Menerapkan PRD 4.11, bagian kirim ke toko. Pesanan wilayah dan online belum dibuat.

## Alurnya

- Pengirim memilih asal, tujuan, dan jumlah per warna dan ukuran. Setelah disimpan, stok asal langsung berkurang dan surat jalan terbit dengan nomor SJ.
- Selama belum diterima, barangnya tidak ada di stok mana pun. Jumlahnya tampil di halaman stok kode itu sebagai sedang dikirim, dan surat jalannya berstatus Dikirim.
- Penerima mengisi jumlah yang benar-benar datang. Sejak 26 Des 2026 isiannya sudah terisi sesuai surat jalan dan diubah kalau beda: `2026-12-26-terima-lalu-kirim.md`. Yang masuk ke stok tujuan jumlah itu, bukan jumlah di surat jalan.
- Kiriman bisa dibatalkan selama belum diterima, dan barangnya kembali ke stok asal. Setelah diterima, barang dikembalikan dengan kiriman baru.
- Lokasi yang masih menunggu atau mengirim barang tidak bisa diarsipkan.

## Selisih

- Tiap selisih wajib punya alasan dari penerima, dengan pilihan yang sama seperti stok opname.
- Kiriman yang ada selisihnya muncul di Menunggu untuk admin dan owner. Pilihannya dua: barangnya ternyata ada di pengirim, jadi stok pengirim dibetulkan, atau selisihnya dibiarkan apa adanya.
- Kalau yang datang lebih banyak, kebalikannya: diambil dari stok pengirim, atau dibiarkan jadi tambahan.
- Barang yang sama sekali tidak ada di surat jalan dibetulkan lewat stok opname.

## Siapa boleh apa [Default]

| Siapa | Mengirim | Menerima | Membereskan selisih |
|---|---|---|---|
| Owner, admin | Dari semua lokasi | Di semua lokasi | Ya |
| Distribusi | Dari semua lokasi | Di gudang barang jadi | Tidak |
| Kasir | Dari tokonya | Di tokonya | Tidak |
| Finishing, keuangan | Hanya melihat | Tidak | Tidak |

Distribusi tidak bisa menerima atas nama toko, supaya yang mengirim dan yang menerima dua orang yang berbeda.

## Surat jalan

- Dicetak dari halaman biasa dengan gaya cetak, sama seperti kartu jahit. PDF dibuat lewat Simpan sebagai PDF di jendela cetak, jadi tidak perlu library PDF.
- Label periode selalu tampil di sebelah kode model, sesuai keputusan 24 Desember 2026.
- Harga tidak ikut dicetak.
