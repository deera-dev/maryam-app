# Terima setoran banyak kartu, 26 Desember 2026

Denny menyetujui contoh alurnya: pilih penjahit, scan semua kartunya, simpan sekali. Sebelumnya setiap kartu disimpan sendiri, dan pemeriksaannya disimpan sendiri lagi.

## Hitungannya
Dihitung dari menu sampai tersimpan, tanpa barang cacat.

| Kerjaan | Sebelum | Sekarang |
|---|---|---|
| 1 kartu, setor dan periksa | 6 tekan | 4 tekan |
| 20 kartu, setor dan periksa | 63 tekan | 4 tekan |
| 1 kartu, setor saja | 4 tekan | 4 tekan |
| 20 kartu, setor saja | 23 tekan | 4 tekan |
| Periksa 20 kartu yang menunggu | 41 tekan | 3 tekan |

Scan atau ketik nomornya tetap sekali per kartu. Yang diketik cukup 3 angka terakhir.

## Aturannya
- Satu kali simpan adalah satu transaksi (`record_hand_ins`), paling banyak 200 kartu. Kalau satu kartu ditolak, tidak ada yang tersimpan, pesannya menyebut nomor kartunya, dan daftarnya tetap ada.
- Hasilnya sama persis dengan menyimpan satu per satu: kartu, pemeriksaan, usulan potongan, upah, barang masuk finishing, dan riwayat. Keduanya memakai fungsi yang sama (`private.hand_in_card`, `private.inspect_card`), dan tesnya membandingkan keduanya.
- Kartu yang sudah punya penjahit tetap memakai penjahitnya. Penjahit yang dipilih di atas hanya untuk kartu yang belum punya. Kalau berbeda, namanya tampil di baris kartunya.
- Kartu yang sudah disetor tapi belum diperiksa boleh masuk daftar kalau pilihannya Setor + periksa, dan hanya diperiksa.
- Angka terakhir mencari kartu yang masih di penjahit atau menunggu diperiksa, bulan apa pun. Kalau yang cocok lebih dari satu, orangnya yang memilih.
- Daftarnya punya draf (`sewing_hand_in`), jadi tidak hilang kalau layarnya ditinggal.

## [Default]
- Kartu yang ditandai **Belum selesai semua** hanya disetor. Pemeriksaannya menunggu sisanya datang, supaya barang yang belum ada tidak dihitung masuk finishing.
- Pilihan Setor + periksa atau Setor saja diingat di perangkat itu. Bawaannya Setor + periksa.
- Penjahitnya tetap terpilih setelah simpan, seperti sebelumnya, dan namanya tampil di samping tombol Simpan.
- Periksa sebagian isi kartu, catatan pemeriksaan, dan tandai tuntas dilakukan di halaman kartunya.
