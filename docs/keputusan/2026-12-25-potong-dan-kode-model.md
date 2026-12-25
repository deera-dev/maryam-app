# Potong dan kode model, 25 Desember 2026

Menerapkan PRD 4.4.

## Keputusan Denny

**Satu kode model untuk satu kali potong.** Pertanyaannya: satu kode untuk satu kali potong, atau untuk satu desain yang bisa dipotong lagi dengan kode yang sama. Jawaban Denny: "Satu kali potong". Jadi modal setiap potongan jelas. Desain yang dipotong lagi mendapat kode baru, lalu harga dan fotonya tinggal disalin dari kode lama.

Menyalin harga dan foto dibuat bersama modulnya, karena harga jual dan tempat menyimpan foto belum ada.

## Tukang potong

- `cutters` menyimpan nama dan inisial, 1 atau 2 huruf, unik per brand.
- Inisial milik tukang potong yang diarsip tetap terpakai, karena kode model lama memakainya.
- Usulnya huruf depan nama. Kalau sudah dipakai, huruf depan ditambah huruf berikutnya, misal Wira jadi `WI`. Selalu bisa diketik sendiri.
- **[Default]** Ditambah dan diubah admin dan owner, di Pengaturan. Pilihan lain: staf potong menambah sendiri. Tidak dipakai, karena inisial ikut tercetak di kode model.
