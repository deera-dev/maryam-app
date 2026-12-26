# Riwayat gabungan untuk owner, 26 Desember 2026

Menerapkan "Daftar Riwayat untuk owner" di PRD 4.17. Permintaan Denny, 24 Des 2026: "saya juga mau semuanya ada historynya lengkap, jika ada perubahan pun ada before dan afternya lengkap, siapa yang melakukan perubahan, kapan, siapa yang memberikan izin".

Halamannya di Pengaturan, Riwayat (`/settings/history`), hanya untuk owner. Datanya sama dengan tab Riwayat di halaman detail: tabel `audit_log`, dan kalimatnya dari file riwayat yang sama di tiap fitur.

## Satu baris, satu kali simpan
- Satu kali simpan bisa mengubah banyak tabel: penjualan mengisi nota, barangnya, stok, dan kas. Semuanya jadi satu baris di daftar, dengan judul data utamanya. Catatan dengan waktu dan staf yang sama persis berasal dari satu transaksi.
- Tiga catatan pertama langsung tampil. Sisanya dibuka lewat "Lihat semua", lima puluh catatan sekali muat, jadi pindahan data yang ribuan baris tetap ringan.
- Judulnya membuka data yang dimaksud. Data yang sudah dihapus tidak punya tautan.

## Letak tiap tabel
`private.history_tables` mencatat setiap tabel yang punya riwayat:

| Letak | Artinya |
|---|---|
| `main` | Data utama, jadi judul baris |
| `detail` | Isi data utama, misal barang di nota |
| `effect` | Akibat dari data lain, misal baris stok dan kas. Tampil di dalam baris, tapi tidak dihitung di filter Jenis perubahan |
| `hidden` | Tidak ditampilkan karena tidak berarti buat pembaca |

`parts` menentukan filter Bagian. Tabel baru yang punya trigger riwayat wajib diberi baris di sini, di migrasi yang sama, dan kalimatnya didaftarkan di `src/app/history/history-tables.ts` dan `history-places.ts`. Tes `history_list.test.sql` dan `history-tables.test.ts` gagal kalau ada tabel atau kolom yang terlewat.

## Cari dan filter
- Cari menemukan isi catatan, alasan, nomor dokumen, dan nama data yang terkait. Mencari kode model juga menemukan catatan stok dan potongnya.
- Nomor rekening dan nomor HP tidak ikut dicari, dan tidak disimpan di kolom pencarian (`audit_log.search_text`). Harga dan gaji juga tidak bisa ditemukan lewat angkanya.
- Nilai rahasia tetap mengikuti izin pembacanya (`private.secret_columns`). Kata sandi tidak pernah masuk `audit_log`.
- Dicoba di database lokal dengan 1,5 juta baris riwayat buatan: buka, cari, filter, urut, dan halaman jauh semuanya di bawah 0,2 detik.
- Nama data dicari oleh `private.names_of` dengan rencana query yang disimpan. Tanpa itu, database menyusun ulang rencana untuk puluhan tabel di setiap baris, dan daftarnya enam kali lebih lambat.

## Pilihan sendiri, belum ditanyakan
- **[Default]** Draf tidak tampil kecuali Bagian "Draf" dipilih, karena jumlahnya paling banyak dan bukan data usaha.
- **[Default]** Perubahan tanpa staf, misal dari tugas malam, tertulis "Aplikasi".
- **[Default]** Nama yang tampil adalah nama sekarang, bukan nama waktu kejadian. Perubahan namanya sendiri tetap ada di riwayat.
- **[Default]** Pencarian nama memakai 500 data yang paling cocok.
- **[Default]** Pemberi izin tampil dengan tanggal izinnya diberikan.
- **[Default]** Belum ada tombol Unduh.
