# Fitur: Keuangan

Diambil dari `docs/PRD.md` bagian 4.12. Kalau alur atau tabel berubah, perbarui file ini dan PRD di PR yang sama.

Aturan umum semua modul ada di PRD bagian 4 (CRUD lengkap, cari, filter, urutkan, arsip, batal dengan alasan, satu kejadian satu RPC). Tanda [Default], [Saran], dan [Menunggu om] artinya sama dengan di PRD.

Dipakai: staf keuangan. Minggu 8.

- Uang masuk dan keluar per kategori (`cash_movements`). Kategori diatur per brand.
- Tercatat sendiri tanpa diketik ulang: penjualan, pesanan, upah, gaji, belanja bahan dan alat tunai, bayar tempo.
- Catat uang masuk dan keluar lain secara manual (misal listrik).
- Saldo kas **dipisah per akun** (keputusan Denny, 20 Des 2026):
  - Akun kas: laci kasir tiap toko (tunai) dan tiap rekening bank. Daftarnya diatur admin per brand **[Menunggu om: daftar rekening dan laci]**.
  - Setiap baris `cash_movements` punya akun. Untuk penjualan, akun terisi otomatis dari toko dan cara bayar: tunai ke laci toko itu, transfer dan QRIS ke rekening yang diatur di pengaturan toko. QRIS masuk ke rekening tempat dananya cair.
  - Pindah dana antar akun (misal setor tunai dari laci ke bank, ambil uang dari bank untuk laci) dicatat sebagai "Pindah dana": keluar dari satu akun dan masuk ke akun lain dalam satu transaksi, jadi total kas tidak berubah dan tidak masuk laporan untung rugi.
  - Saldo harian dan bulanan per akun dan total semua akun.
  - **[Default]** Biaya admin bank atau potongan QRIS dicatat sebagai kas keluar kategori biaya dari rekening itu.
- Utang tempo supplier: total, dibayar, sisa, jatuh tempo. Tempo yang jatuh minggu ini muncul di Menunggu.
- Setiap baris menyimpan asalnya (`source_type`, `source_id`), jadi bisa dibuka sampai ke struk atau nota.

Riwayat: setiap perubahan di modul ini tercatat lengkap (sebelum dan sesudah, siapa, kapan, alasan, pemberi izin) dan tampil di tab Riwayat halaman detail (PRD 4.17).

Daftar (cari, filter, urutkan; aturan Denny 24 Des 2026, semua berjalan di database):
- **Kas masuk dan keluar:** cari keterangan, nomor dokumen. Filter akun kas (laci toko, rekening), jenis, kategori, tanggal. Urutkan terbaru, jumlah.
- **Tempo dan utang:** cari nama supplier, nomor dokumen. Filter status (belum jatuh tempo, lewat jatuh tempo, lunas), supplier. Urutkan jatuh tempo, sisa.
- **Pindah dana:** cari keterangan, nomor dokumen. Filter dari akun, ke akun, status (selesai, batal), tanggal. Urutkan terbaru, jumlah.

Selesai kalau saldo kas sama dengan jumlah baris mutasi dan semua transaksi otomatis tercatat.

## Yang sudah jadi

Buku kas (26 Des 2026), kode di `src/features/finance/`, alasannya di `docs/keputusan/2026-12-26-buku-kas.md` dan `docs/keputusan/2026-12-26-kategori-uang.md`:

| Layar | Alamat | Isinya |
|---|---|---|
| Uang masuk keluar | `/finance` | Total, sisa tiap akun, semua baris uang; tiap baris membuka nota asalnya |
| Buku satu akun | `/finance/accounts/$cashAccountId` | Baris akun itu dengan saldo sesudah tiap baris |
| Catat uang | `/finance/entries/new` | Uang masuk atau keluar lain |
| Pindah dana | `/finance/transfers` | Daftar dan formulirnya, dengan biaya admin kalau ada |
| Saldo awal | `/finance/opening` | Semua akun dalam satu lembar, sekali tiap akun |
| Saldo | `/finance/balances` | Per hari atau per bulan, per akun, per kategori, dan per hari |
| Kategori uang | `/finance/categories` | Daftar, tambah, ubah, arsip |
| Tempo supplier | `/finance/debts` | Nota yang belum lunas, jatuh tempo terdekat dulu; tiap baris punya tombol Bayar |
| Bayar tempo | `/finance/debts/pay` | Satu pembayaran untuk satu atau beberapa nota dari supplier yang sama |
| Catat utang lama | `/finance/debts/opening` | Nota yang belum lunas sebelum aplikasi dipakai, banyak sekaligus |
| Satu utang lama | `/finance/debts/$debtId` | Sisa, pembayaran, riwayat, Betulkan, dan Batalkan |
| Satu pembayaran | `/finance/debts/payments/$paymentId` | Nota yang dibayar, dan Batalkan |
