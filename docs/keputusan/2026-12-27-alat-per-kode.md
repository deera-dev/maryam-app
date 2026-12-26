# Kancing dan aksesoris per kode, 27 Desember 2026

**Kata Denny:** "purchasing juga bisa berbeda tergantung modelnya ada berapa kancing, ada tambahan aksesoris atau tidak dan semacamnya". Jadi alat dicatat per kode, bukan rata-rata, dan mencatatnya harus cepat.

Sebelumnya Catat pemakaian alat hanya bisa satu kode sekali simpan, dan jumlahnya harus dihitung sendiri. Sekarang isiannya tabel.

- Satu baris: kode, alat, dan pemakaian **per baju**. Jumlahnya dihitung dari hasil potong kode itu. Kalau yang diketahui totalnya, misal benang 3 roll, isi Jumlah.
- Alat yang satuannya lusin diisi per baju dalam pcs. Contoh: 6 kancing per baju untuk 40 baju jadi 20 lusin. Satuan pak dan kotak tidak bisa diubah sendiri karena isinya beda-beda, jadi per bajunya diisi dalam pak atau kotak.
- **Samakan ke kode lain** menyalin alat dan isian per baju dari kode terakhir ke kode yang dicentang. Yang muncul di daftar hanya kode yang belum ada alatnya.
- Bisa ditempel dari Excel. Semua baris tersimpan bersama atau tidak sama sekali, dan yang melebihi sisa alat ditandai.
- **[Default]** Jumlah hasil hitungan dibulatkan ke atas dua angka di belakang koma, mengikuti stok alat.

Kode yang alatnya belum dicatat tetap terbaca **Belum lengkap** di HPP, dengan tombol Isi yang membuka tabel ini dengan kodenya sudah terisi.

**Di database:** `record_model_supplies` menyimpan banyak kode dalam satu transaksi. Simpan yang sama dikirim dua kali tetap tercatat sekali, karena id tiap baris dibuat dari id simpannya. `record_supply_usages` tidak dipakai lagi oleh aplikasi.
