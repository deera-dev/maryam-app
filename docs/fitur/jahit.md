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
5. Yang masih bisa diperbaiki dikembalikan ke penjahit yang sama, dan dihitung lagi sebagai barang di penjahit sampai diperiksa ulang. Perbaikan tidak menambah upah (keputusan Denny, 25 Des 2026).
6. Yang rusak permanen dicatat sebagai reject akhir dan tidak masuk stok jual. Kalau penyebabnya salah jahit, muncul usulan potongan upah untuk diputuskan owner (4.7).
7. Sisa di penjahit = dikirim + dikembalikan untuk diperbaiki − setor.

Yang sudah dibuat (25 Des 2026): kartu jahit dari hasil potong, cetak kartu, scan setor, sisa yang menyusul, daftar kartu, dan pemeriksaan dengan alasan reject. Aturannya di `docs/keputusan/2026-12-25-kartu-jahit.md` dan `docs/keputusan/2026-12-25-pemeriksaan-jahitan.md`.

Kartu untuk banyak kode dibuat sekaligus di `/sewing/cards/new`, lalu dicetak sekali tekan (26 Des 2026, `docs/keputusan/2026-12-26-kartu-banyak-kode.md`).

Yang terlihat:
- Posisi setiap potongan: di cutting, di penjahit mana, di finishing, di gudang. Sudah dibuat di **Semua kode** dan tab Tahap halaman produk: `docs/keputusan/2026-12-26-tahap-produksi.md`.
- Barang yang terlalu lama di penjahit muncul di daftar Menunggu owner. **[Default: batas hari diatur di pengaturan brand]**. Rinciannya di `docs/keputusan/2026-12-27-peringatan-stok-dan-jahitan.md`.

**Terima setoran** (26 Des 2026) menerima banyak kartu dalam satu daftar dan menyimpannya sekali, dengan pilihan Setor + periksa atau Setor saja. Yang cacat ditandai di barisnya, sisanya lolos. Aturannya di `docs/keputusan/2026-12-26-terima-setoran-banyak-kartu.md`.

Setiap ikatan barang punya kartu jahit dengan QR. Setoran dicatat dengan memindai kartunya. Diambil dari Doubleco (`docs/keputusan/2026-12-25-pindahan-doubleco.md`).

Tanpa geser ke samping: isian serahkan, setor, dan reject per ukuran di HP disusun ke bawah.

Riwayat: setiap perubahan di modul ini tercatat lengkap (sebelum dan sesudah, siapa, kapan, alasan, pemberi izin) dan tampil di tab Riwayat halaman detail (PRD 4.17).

Daftar (cari, filter, urutkan; aturan Denny 24 Des 2026, semua berjalan di database):
- **Serah terima jahit:** cari kode model, nomor potongan, nama penjahit. Filter penjahit, status (di penjahit, sebagian setor, selesai), ukuran, ada reject, tanggal. Urutkan tanggal serah, lama di penjahit, sisa belum setor.
- **Pekerja:** cari kode atau nama. Filter pekerjaan (jahit, finishing, sampel), aktif atau arsip. Urutkan kode, nama, terbaru. Filter "Ada kasbon", kolom sisa kasbon, dan urutan kasbon terbesar ada sejak 27 Des 2026.
- **Isi banyak pekerja:** satu tabel untuk kode, nama, pekerjaan, rekening, dan sisa kasbon lama, bisa ditempel dari Excel (`docs/keputusan/2026-12-27-isi-banyak-pekerja.md`).

Selesai kalau posisi setiap potongan terlihat dan sisa di tiap penjahit benar.
