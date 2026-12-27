# Betulkan tarif dan biaya, 27 Desember 2026

**Kata Denny:** "semuanya bisa di edit ya, tidak ada yang fix apalagi di hpp semua bisa naik".

Ada dua hal yang beda, dan tombolnya juga beda:

| | Dipakai untuk | Kode dan catatan lama |
|---|---|---|
| **Ubah** | Upah atau harga naik | Tidak berubah, yang baru mulai di tanggalnya |
| **Betulkan** | Angkanya salah ketik | Ikut benar, juga HPP-nya |

## Upah jahit, potong, dan finishing

- Tiap tanggal di daftar upah punya **Betulkan**: angkanya, tanggal mulainya, dan alasannya. Admin dan owner saja. Alasannya masuk Riwayat.
- Yang belum dikunci di nota langsung ikut angka yang benar.
- **[Default]** Nota yang sudah dikunci atau dibayar tidak diubah. Selisihnya masuk nota berikutnya sebagai **Koreksi upah**, satu baris per kartu atau pekerjaan. Kalau kelebihan bayar, dipotong dari upah berikutnya dan tidak pernah membuat upah jadi minus. Upah potong sudah begini sejak `2026-12-27-upah-potong.md`.
- HPP memakai upah yang benar sejak dibetulkan, bukan yang terlanjur dibayar.
- **[Default]** Tanggal tarif potong yang pertama tidak bisa digeser, karena dari situ upah potong mulai dibayar lewat aplikasi.
- **[Default]** Kartu lama dari Doubleco yang sudah dibayar di sana tidak dihitung ulang.
- Tingkat dan upah khusus satu kode dibetulkan di tab Upah. **Betulkan juga yang sudah dikunci** dimatikan dari awal, supaya upah khusus yang naik tidak mengubah kartu yang sudah dibayar.
- Upah finishing yang sudah diganti bisa dilihat dan dibetulkan lewat Filter, **Tampilkan juga yang lama**.

## Belanja bahan dan alat, stok awal, utang lama

- **Betulkan pembelian** dan **Betulkan stok awal** mengganti jumlah, harga, supplier, jatuh tempo, dan catatan sekaligus, dengan alasan. Yang boleh dan batas waktunya sama dengan membatalkan, ditambah harus bisa melihat harganya.
- Boleh juga saat barangnya sudah dipakai. Jumlahnya tidak bisa di bawah yang sudah dipakai. Isi 0 menghapus baris yang barangnya tidak pernah datang.
- HPP ikut sendiri, karena dihitung dari harga lot.
- **[Default]** Kalau dibayar tunai, selisihnya jadi satu baris kas baru tertanggal hari ini di akun yang sama, supaya saldo yang sudah dicocokkan tidak berubah. Kalau tempo, sisa utangnya yang berubah, dan tidak bisa di bawah yang sudah dibayar.
- **[Default]** Tanggal beli, tunai atau tempo, dan akun kas tidak ikut dibetulkan. Kalau salah akun, pakai Pindah dana. Kalau belum dipakai, batalkan lalu catat lagi.
- Utang lama punya **Betulkan** untuk nomor nota, jumlah, dan jatuh temponya.

## Di database

`corrected_rate` di `sewing_cards` dan `finishing_work_logs` menyimpan upah yang benar untuk yang sudah ada di nota. `wage_corrections` selisih yang sudah masuk nota. Yang masih harus masuk selalu dihitung di view `private.wage_correction_dues`. Fungsinya `correct_wage_rates`, `correct_cutting_rates`, dan `correct_finishing_rate`. Untuk belanja: `correct_purchase` dan `correct_opening_payable`.
