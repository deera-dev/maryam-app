# Unduh daftar ke Excel, 26 Desember 2026

Kata Denny soal fitur Doubleco yang belum ada di Maryam: "Kerjain semuanya". Ini ekspor CSV-nya.

## Yang bisa diunduh
Tombol **Unduh** ada di sebelah Filter dan Urutkan, di daftar yang dulu bisa diekspor di Doubleco:

| Daftar | Isi filenya |
|---|---|
| Pekerja | Kode, nama, pekerjaan, status, nomor HP, rekening, sisa kasbon |
| Tukang potong | Inisial, nama, status |
| Tempat jahit luar | Kode, nama, nomor HP, status |
| Upah jahit | Tanggal berlaku, tingkat, upah per pcs, status |
| Kartu jahit | Nomor, status, tanggal, penjahit, kode model, ukuran, pcs |
| Produk | Kode, bahan, tanggal potong, pcs, harga per ukuran, stok per tempat |
| Bahan | Satu baris per warna, dengan sisa dan harga terakhir |
| Ukuran | Nama, status |
| Daftar transfer | Ditambah pcs, upah, tambahan, kasbon baru, potongan, dan potong kasbon |

## Aturannya
- Isinya mengikuti pencarian, filter, dan urutan yang sedang dipakai, semua barisnya, bukan hanya yang sudah tampil.
- Kolomnya hanya yang boleh dilihat orang yang mengunduh, karena datanya lewat fungsi yang sama dengan daftarnya.
- Pemisahnya titik koma dan angka desimalnya koma, supaya Excel berbahasa Indonesia langsung membacanya. Nomor HP dan rekening ditulis sebagai teks, jadi nol di depannya tidak hilang.

## Untuk daftar baru
Isi `file` di `ListScreen` dengan nama file dan `fileRows()` dari `src/shared/list/list-file.ts`.
