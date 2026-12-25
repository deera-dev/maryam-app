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
