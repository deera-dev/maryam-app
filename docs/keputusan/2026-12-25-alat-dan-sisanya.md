# Alat dan sisanya, 25 Desember 2026

Menerapkan PRD 4.3. Kepala pembelian, uang, nomor, dan pembatalannya sama dengan bahan, lihat `2026-12-25-bahan-dan-pembelian.md`.

## Alat

- `supplies` menyimpan nama, jenis, satuan, kode, dan batas minimum. Kode dan batas minimum boleh kosong.
- Nama dan kode unik per brand di antara alat yang masih dipakai.
- **[Default]** Satuan dipilih dari daftar: roll, pcs, pak, lusin, kotak, kg, meter. Pilihan lain: diketik bebas. Tidak dipakai, karena satu alat bisa tercatat dengan dua tulisan satuan.
- Satuan tidak bisa diganti setelah alatnya pernah dibeli.
- Menipis artinya sisa sama dengan atau di bawah batas minimum. Tanpa batas minimum, alat hanya bisa Cukup atau Habis. Hitungannya di `private.supply_level()`.

## Pembelian

- **[Default]** Satu pembelian berisi satu alat, sama seperti contoh di surat kesepakatan. Beli tiga macam di satu toko dicatat tiga kali, dan tombol Beli alat lagi ada di halaman pembeliannya. Tabelnya sudah siap untuk beberapa alat per pembelian.
- Yang diisi total harganya. Harga per satuan dihitung database dan tampil di halaman pembelian.
- Setelah alatnya dipilih, supplier dan cara bayar terisi dari pembelian terakhir alat itu.

Pemakaian alat dan modalnya per kode model ada di `2026-12-25-potong-dan-kode-model.md`.

## Siapa boleh apa

| Siapa | Alat dan sisanya | Mencatat | Harga |
|---|---|---|---|
| Owner | Ya | Ya | Semua |
| Admin | Ya | Ya | Yang dia catat sendiri |
| Keuangan | Ya | Tidak | Semua |
| Lainnya | Tidak | Tidak | Tidak |

## Belum termasuk

- Alat yang menipis di bagian Menunggu di Beranda.
