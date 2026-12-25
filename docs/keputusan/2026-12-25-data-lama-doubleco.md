# Memindahkan data lama Doubleco, 25 Desember 2026

Langkah kedelapan pindahan Doubleco (`2026-12-25-pindahan-doubleco.md`). Datanya ada di Supabase lain. **Data asli baru dipindah setelah Denny bilang ya.**

## Yang ikut pindah

Penjahit dan rekeningnya, CMT luar dan harganya, tarif S, M, L, buku kasbon, dan nota gajian yang sudah dikunci beserta tambahan dan potongannya.

- Penjahit yang tidak aktif masuk sebagai arsip.
- Nota gajian lama bernomor `DOUBLECO-` dan tidak mencatat kas keluar, karena uangnya sudah keluar sebelum kas dicatat di Maryam.
- Kasbon yang dulu diserahkan langsung masuk sebagai saldo awal, supaya tidak dibayar lagi saat gajian.
- Nomor HP yang bentuknya tidak dikenali dikosongkan.

## Yang belum ikut

- **Kartu jahit, potongan, dan pemeriksaan.** Kartu lama tidak mencatat warna, dan kode potong ulang (`_2`) perlu diputuskan. Lihat bagian "Data lama" di dokumen pindahan.
- **Gajian yang belum dikunci.** Pindahnya paling aman setelah gajian Sabtu dikunci di Doubleco. Kartu yang masih di penjahit diselesaikan di Doubleco, dan upahnya ditulis di Maryam sebagai tambahan.

## Cara kerjanya

GitHub Action **Move Doubleco data** dijalankan dengan tangan. Doubleco hanya dibaca. Di Maryam semuanya masuk sekaligus atau tidak sama sekali.

1. Data diperiksa dulu. Kalau ada kode kembar atau isian yang tidak cocok, tidak ada yang dipindah, dan barisnya ditulis di `private.doubleco_notes` di database Maryam.
2. Setelah ditulis, saldo kasbon setiap orang, uang di setiap nota, dan rekening yang dipakai dicocokkan dengan Doubleco. Kalau ada yang beda, semuanya dibatalkan.
3. Pilihan `try` melakukan semua itu lalu membatalkannya. Pilihan `move` menyimpannya.
4. Boleh diulang. Yang sudah pindah tidak digandakan.

Repo ini publik, jadi catatan jalannya hanya berisi berhasil atau tidaknya, nama pemeriksaan, dan jumlah baris yang bermasalah. Nama, nomor, dan jumlah uang tidak pernah tampil di sana.

Dites dengan data buatan di setiap PR (`scripts/doubleco/try-with-samples.sh`).
