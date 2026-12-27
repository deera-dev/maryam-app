# Fitur: Upah penjahit dan kasbon

Diambil dari `docs/PRD.md` bagian 4.7. Kalau alur atau tabel berubah, perbarui file ini dan PRD di PR yang sama.

Aturan umum semua modul ada di PRD bagian 4 (CRUD lengkap, cari, filter, urutkan, arsip, batal dengan alasan, satu kejadian satu RPC). Tanda [Default], [Saran], dan [Menunggu om] artinya sama dengan di PRD.

Dipakai: admin produksi. Minggu 5.

- Upah dihitung otomatis dari kartu yang disetor, ikut cara Doubleco (keputusan Denny, 25 Des 2026, menggantikan keputusan 20 Des 2026):
  - Kartu yang sudah disetor dibayar penuh Sabtu itu, walau belum diperiksa.
  - Rusak yang masih bisa diperbaiki kembali ke penjahit yang sama, tanpa tambahan upah.
  - Rusak permanen karena salah jahit jadi usulan potongan: jumlah rusak × upah di kartu. Owner memutuskan dipotong atau tidak. Yang dipotong masuk gajian berikutnya.
  - **[Default]** Rusak permanen yang bukan salah jahit (noda kain, salah potong) tidak jadi usulan potongan.
- Rusak yang baru ketahuan di finishing memakai aturan yang sama, walau upahnya sudah dibayar.
- Laporan reject per penyebab dan per penjahit, supaya om bisa melihat misalnya banyak masalah dari kain supplier tertentu.
- Upah borongan (penjahit dan finishing) dibayar mingguan, setiap Sabtu (keputusan Denny, 20 Des 2026). **[Default]** Hari tutup upah bisa diganti di pengaturan brand.
- **[Saran]** Pengaman: setiap setoran dan hasil kerja hanya bisa dibayar tepat sekali, karena saat dibayar barisnya ditandai dengan nomor nota upah. Kalau ada yang perlu dibayar sebelum Sabtu, admin tetap bisa membayar lebih awal. Aplikasi mengambil semua setoran yang belum dibayar sampai hari itu, dan sisanya masuk ke Sabtu berikutnya.
- Upah yang belum dibayar sampai lewat Sabtu muncul di daftar Menunggu admin.
- Kasbon penjahit dicatat di buku mutasi kasbon: kasbon baru menambah, potongan dan pelunasan mengurangi.
- Saat bayar upah, potongan kasbon dipilih oleh admin. **[Default]** Potongan tidak boleh lebih dari sisa kasbon. Lebih dari upah periode itu boleh setelah dikonfirmasi, dan kelebihannya disetor pekerja ke kas (keputusan Denny, 26 Des 2026). Isian awal = cicilan terakhir.
- Upah dikunci per minggu jadi nota (RPC `close_payroll`), lalu ditandai dibayar (RPC `pay_wages`) yang mencatat kas keluar. Rinciannya di `docs/keputusan/2026-12-25-gajian-sabtu.md`.
- Kartu yang sudah disetor bisa dipindah ke Sabtu lain selama belum masuk nota (RPC `move_cards_to_payday`): `docs/keputusan/2026-12-26-pindah-minggu-upah.md`.
- Nota upah PDF untuk penjahit.

```
upah periode     = Σ (pcs di kartu yang disetor × upah per pcs di kartu)
dibayar          = upah periode + Σ tambahan manual − Σ potongan manual − Σ potongan rusak yang disetujui owner − potongan kasbon
sisa kasbon      = Σ kasbon − Σ potongan − Σ pelunasan
```

Contoh (angka contoh dari surat kesepakatan): setor 80 pcs, upah Rp 2.400.000, potong kasbon Rp 200.000, dibayar Rp 2.200.000. Kasbon Rp 800.000 menjadi sisa Rp 600.000.

Upah finishing memakai alur yang sama (layar, nota, potong kasbon, kas keluar), dengan rumus dari 4.8. Upahnya masuk ke gajian Sabtu dari hari dikerjakannya. Satu nota upah bisa memuat upah jahit dan upah finishing kalau orangnya sama.

Upah tukang potong juga masuk gajian Sabtu: tarif per pcs menurut jumlah gelaran × semua hasil potongnya, satu baris nota per potongan (keputusan Denny, 26 Des 2026). Rinciannya di `docs/keputusan/2026-12-27-upah-potong.md`.

Tarif yang salah ketik dibetulkan dengan **Betulkan** dan alasannya, beda dari **Ubah** untuk upah yang naik. Nota yang sudah dikunci tetap, selisihnya masuk nota berikutnya: `docs/keputusan/2026-12-27-betulkan-tarif-dan-biaya.md`.

Tambahan dan potongan manual (bonus, persenan, lembur, THR, uang makan, denda, ganti barang rusak): alasan wajib, ikut otomatis saat bayar, baris sendiri di slip atau nota, batal dengan alasan, tercatat di riwayat. Dicatat langsung oleh yang membayar, tanpa persetujuan, dan owner selalu dapat notifikasi bel serta ringkasan harian (sudah dibuat, `docs/keputusan/2026-12-26-notifikasi.md`). Rinciannya di PRD 4.7. Jenisnya dipilih dari daftar yang bisa ditambah admin (`docs/keputusan/2026-12-27-jenis-bonus-dan-potongan.md`).

Riwayat: setiap perubahan di modul ini tercatat lengkap (sebelum dan sesudah, siapa, kapan, alasan, pemberi izin) dan tampil di tab Riwayat halaman detail (PRD 4.17).

Daftar (cari, filter, urutkan; aturan Denny 24 Des 2026, semua berjalan di database):
- **Upah penjahit:** cari nama penjahit. Filter periode Sabtu, status (belum dibayar, dibayar), penjahit. Urutkan tanggal, total upah.
- **Kasbon:** cari nama penjahit. Filter penjahit, status (berjalan, lunas, batal), tanggal. Urutkan tanggal, sisa.
- **Tambahan dan potongan manual:** cari nama orang, alasan. Filter orang, jenis, pencatat, status (menunggu, dibayar, batal), tanggal. Urutkan terbaru, jumlah.

Selesai kalau upah dan nota tiap penjahit dan pekerja finishing benar dan tes hitungan upah dan kasbon lolos.
