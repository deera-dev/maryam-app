# Fitur: Bahan

Diambil dari `docs/PRD.md` bagian 4.2. Kalau alur atau tabel berubah, perbarui file ini dan PRD di PR yang sama.

Aturan umum semua modul ada di PRD bagian 4 (CRUD lengkap, cari, filter, urutkan, arsip, batal dengan alasan, satu kejadian satu RPC). Tanda [Default], [Saran], dan [Menunggu om] artinya sama dengan di PRD.

Dipakai: gudang bahan. Minggu 2.

Data master:
- Supplier.
- Bahan dengan kode vendor, misal `MJF 256 / 2` dari supplier, di mana `/ 2` adalah seri warna atau motif. Seri lain (`/ 1`, `/ 3`) dicatat sebagai bahan sendiri.
- Jenis bahan dari daftar: motif, polos, puring, brukat, dan lainnya. Admin bisa menambah jenis baru.
- Singkatan 3 huruf per bahan, dibuat admin saat bahan baru dicatat, unik per brand. Dipakai di kode model.
- Satuan harga: per yard atau per panel.
- Warna.

Alur bahan masuk:
1. Pilih bahan dan supplier, isi jumlah (yard atau panel), harga, tanggal, tunai atau tempo (dengan jatuh tempo).
2. Simpan. Setiap pembelian jadi satu lot dengan kode sendiri.
3. Kalau tunai, kas keluar tercatat otomatis. Kalau tempo, utang tempo tercatat otomatis.

Alur bahan keluar: terjadi dari cutting (4.4). Setiap baris `fabric_usages` selalu menyimpan lot asalnya.

Yang terlihat:
- Sisa bahan per bahan dan per lot.
- Modal bahan: total, terpakai, belum terpakai (hanya untuk yang punya izin lihat modal).
- Tempo supplier: jatuh tempo, sudah dibayar, sisa.

Aturan:
- Jumlah per yard boleh diisi dalam cm, m, atau yard. Disimpan dalam yard, `numeric(12,2)`. 1 yard = 91,44 cm.
- Sisa lot tidak boleh minus.

Riwayat: setiap perubahan di modul ini tercatat lengkap (sebelum dan sesudah, siapa, kapan, alasan, pemberi izin) dan tampil di tab Riwayat halaman detail (PRD 4.17).

Daftar (cari, filter, urutkan; aturan Denny 24 Des 2026, semua berjalan di database):
- **Bahan:** cari kode vendor, nama, singkatan. Filter jenis, supplier, warna, satuan harga, aktif atau arsip, sisa habis. Urutkan kode, nama, sisa yard, terakhir masuk.
- **Bahan masuk (lot):** cari kode lot, kode bahan, supplier. Filter supplier, tanggal, tunai atau tempo, sisa lot habis atau belum. Urutkan tanggal, jumlah, harga.
- **Supplier:** cari nama, nomor. Filter aktif atau arsip, punya tempo. Urutkan nama, sisa tempo.

Selesai kalau bahan masuk tercatat per lot, sisa bahan terlihat, dan tempo masuk ke keuangan.
