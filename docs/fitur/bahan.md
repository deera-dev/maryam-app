# Fitur: Bahan

Diambil dari `docs/PRD.md` bagian 4.2. Kalau alur atau tabel berubah, perbarui file ini dan PRD di PR yang sama.

Aturan umum semua modul ada di PRD bagian 4 (CRUD lengkap, cari, filter, urutkan, arsip, batal dengan alasan, satu kejadian satu RPC). Tanda [Default], [Saran], dan [Menunggu om] artinya sama dengan di PRD.

Dipakai: gudang bahan. Minggu 2.

Data master:
- Supplier.
- Bahan dengan kode vendor, misal `MJF 256` dari supplier. Setiap warna atau motifnya dicatat di bawah bahan itu dengan nomor serinya, misal `/ 1`, `/ 2`, jadi lengkapnya `MJF 256 / 2` (keputusan Denny, 25 Des 2026).
- Jenis bahan dari daftar: motif, polos, puring, brukat, dan lainnya. Admin bisa menambah jenis baru.
- Singkatan 3 huruf per bahan, satu untuk semua warnanya, unik per brand. Terisi otomatis dari nama bahan dan bisa diketik sendiri. Dipakai di kode model.
- Satuan harga: per yard atau per panel.
- Warna.

Alur bahan masuk:
1. Isi tabelnya: bahan, warna, jumlah (yard atau panel), dan harga. Satu nota boleh berisi banyak bahan, diketik atau ditempel dari Excel. Lalu isi supplier, tanggal, tunai atau tempo (dengan jatuh tempo).
2. Bahan atau warna yang belum ada bisa didaftarkan di situ juga (`docs/keputusan/2026-12-26-isian-tabel.md`).
3. Simpan. Setiap warna yang diterima jadi satu lot dengan kode sendiri, dalam satu nomor pembelian.
4. Kalau tunai, kas keluar tercatat otomatis. Kalau tempo, utang tempo tercatat otomatis.

Alur bahan keluar: terjadi dari cutting (4.4). Setiap baris `fabric_usages` selalu menyimpan lot asalnya. Potongan yang dicatat di salinan Doubleco kainnya diisi belakangan di Isi kain potongan (`/fabrics/cuts`): `docs/keputusan/2026-12-26-salinan-doubleco.md`.

Yang terlihat:
- Sisa bahan per bahan dan per lot.
- Modal bahan: total, terpakai, belum terpakai (hanya untuk yang punya izin lihat modal).
- Tempo supplier: jatuh tempo, sudah dibayar, sisa.

Aturan:
- Jumlah per yard boleh diisi dalam cm, m, atau yard. Disimpan dalam yard, `numeric(12,2)`. 1 yard = 91,44 cm.
- Sisa lot tidak boleh minus.
- Harga satu pembelian hanya terlihat oleh yang mencatat, keuangan, owner, dan yang punya izin lihat modal (keputusan Denny, 25 Des 2026).
- Salah ketik jumlah, harga, supplier, jatuh tempo, atau catatan: **Betulkan pembelian** dengan alasan, juga saat bahannya sudah dipakai. Kas, tempo, dan HPP ikut menyesuaikan. Yang boleh sama dengan yang boleh membatalkan. Rinciannya di `docs/keputusan/2026-12-27-betulkan-tarif-dan-biaya.md`.
- Catatan sendiri bisa dibatalkan 15 menit sejak disimpan **[Default]**. Setelah itu butuh izin batalkan transaksi. Alasan wajib diisi.

Rinciannya di `docs/keputusan/2026-12-25-bahan-dan-pembelian.md`.

Riwayat: setiap perubahan di modul ini tercatat lengkap (sebelum dan sesudah, siapa, kapan, alasan, pemberi izin) dan tampil di tab Riwayat halaman detail (PRD 4.17).

Daftar (cari, filter, urutkan; aturan Denny 24 Des 2026, semua berjalan di database):
- **Bahan:** cari kode vendor, nama, singkatan. Filter jenis, supplier, warna, satuan harga, aktif atau arsip, sisa habis. Urutkan kode, nama, sisa yard, terakhir masuk.
- **Bahan masuk (lot):** cari kode lot, kode bahan, supplier. Filter supplier, tanggal, tunai atau tempo, sisa lot habis atau belum. Urutkan tanggal, jumlah, harga.
- Bahan dan bahan masuk ada di menu Bahan & alat, tautan Bahan, pindahnya lewat tombol di bawah judul. Tampilan tabelnya berisi sisa per warna, harga terakhir, modal sisa, dan terakhir masuk.
- **Stok awal bahan** (`/fabrics/openings`): cari nomor, nama bahan, warna. Filter tanggal hitung, harga belum diisi, dibatalkan. Urutkan tanggal, jumlah baris, nilai. Aturannya di `docs/keputusan/2026-12-26-saldo-awal-bahan-alat-utang.md`.
- **Supplier:** cari nama, nomor. Filter aktif atau arsip, punya tempo. Urutkan nama, sisa tempo.

Selesai kalau bahan masuk tercatat per lot, sisa bahan terlihat, dan tempo masuk ke keuangan.
