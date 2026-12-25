# Fitur: Jahit

Diambil dari `docs/PRD.md` bagian 4.6. Kalau alur atau tabel berubah, perbarui file ini dan PRD di PR yang sama.

Aturan umum semua modul ada di PRD bagian 4 (CRUD lengkap, cari, filter, urutkan, arsip, batal dengan alasan, satu kejadian satu RPC). Tanda [Default], [Saran], dan [Menunggu om] artinya sama dengan di PRD.

Dipakai: admin produksi / peran jahit dan setor. Minggu 4.

Data master: penjahit, upah per pcs per kode model (atau per model).

Alur per tahap dengan serah terima:
1. Cutting menekan **Serahkan**, pilih penjahit, isi jumlah per ukuran. Surat jalan PDF dibuat otomatis.
2. **[Default]** Penerimaan oleh penjahit dicatat oleh admin jahit (penjahit luar biasanya tidak punya akun).
3. Saat penjahit setor, admin menekan **Terima**, isi jumlah setor per ukuran, dan jumlah reject beserta alasannya.
4. Setiap alasan reject punya tanda **salah jahit** (misal jahitan miring, kancing lepas) atau **bukan salah jahit** (misal noda kain, salah potong). Tandanya diatur sekali oleh admin di daftar alasan reject (keputusan Denny, 20 Des 2026).
5. Reject salah jahit dikembalikan ke penjahit untuk diperbaiki, lewat serah terima yang sama, dan dihitung lagi sebagai barang di penjahit. Saat disetor ulang dan lolos, barang itu dibayar.
6. Reject bukan salah jahit tidak kembali ke penjahit. **[Default]** Barang ini dicatat sebagai reject akhir dan tidak masuk stok jual.
7. Sisa di penjahit = dikirim + dikembalikan untuk diperbaiki − setor.

Yang terlihat:
- Posisi setiap potongan: di cutting, di penjahit mana, di finishing, di gudang.
- Barang yang terlalu lama di penjahit muncul di daftar Menunggu owner. **[Default: batas hari diatur di pengaturan brand]**.

Pemindaian label QR bisa ditambah nanti tanpa mengubah data. Bukan bagian dari cakupan sekarang.

Tanpa geser ke samping: isian serahkan, setor, dan reject per ukuran di HP disusun ke bawah.

Riwayat: setiap perubahan di modul ini tercatat lengkap (sebelum dan sesudah, siapa, kapan, alasan, pemberi izin) dan tampil di tab Riwayat halaman detail (PRD 4.17).

Daftar (cari, filter, urutkan; aturan Denny 24 Des 2026, semua berjalan di database):
- **Serah terima jahit:** cari kode model, nomor potongan, nama penjahit. Filter penjahit, status (di penjahit, sebagian setor, selesai), ukuran, ada reject, tanggal. Urutkan tanggal serah, lama di penjahit, sisa belum setor.
- **Pekerja:** cari kode atau nama. Filter pekerjaan (jahit, finishing, sampel), aktif atau arsip. Urutkan kode, nama, terbaru. Filter dan urutan kasbon menyusul bersama buku kasbon.

Selesai kalau posisi setiap potongan terlihat dan sisa di tiap penjahit benar.
