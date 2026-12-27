# Fitur: Distribusi

Diambil dari `docs/PRD.md` bagian 4.11. Kalau alur atau tabel berubah, perbarui file ini dan PRD di PR yang sama.

Aturan umum semua modul ada di PRD bagian 4 (CRUD lengkap, cari, filter, urutkan, arsip, batal dengan alasan, satu kejadian satu RPC). Tanda [Default], [Saran], dan [Menunggu om] artinya sama dengan di PRD.

Dipakai: gudang dan admin order. Minggu 6.

- Kirim ke toko dengan pola serah terima: gudang menekan **Kirim** dan surat jalan dibuat, toko menekan **Terima**. Jumlahnya sudah terisi sesuai surat jalan, jadi toko hanya mengubah yang beda. Stok tercatat per lokasi. **[Default]** selama barang di jalan, stok tercatat di status "Dikirim" dan belum masuk toko.
- Kirim bisa ke arah mana saja antar gudang barang jadi dan toko, jadi toko bisa mengembalikan barang ke gudang. Kiriman bisa dibatalkan selama belum diterima. Penerimaan yang salah hitung juga bisa dibatalkan, lalu diterima ulang (`docs/keputusan/2026-12-27-batalkan-penerimaan.md`).
- Surat jalan dicetak dari halaman cetak. Simpan sebagai PDF lewat jendela cetak HP atau komputer.
- Pesanan wilayah (reseller) dan online, dengan status Baru, Dikemas, Dikirim, Diterima. Pesanan bisa per seri atau satuan, sama seperti kasir.
- **[Default]** Pembeli online, pembeli toko, dan reseller ada di satu daftar Pembeli yang terisi sendiri dari pesanan dan kasir (diminta Denny, 26 Des 2026). Nomor HP yang sama dianggap orang yang sama, nama saja tidak. Halamannya berisi riwayat belanja, retur, total, dan yang belum dibayar.
- **[Default]** Pembayaran pesanan dicatat sebagai kas masuk saat dibayar, boleh beberapa kali. Stok berkurang saat pesanan dikirim.
- **[Default]** Pesanan yang sudah dikirim bisa diretur sebagian dengan alasan: stok kembali, tagihan turun, dan lebih bayar dikembalikan atau disimpan. Reseller bisa diberi batas utang; pesanan yang melewatinya baru bisa dikirim setelah diizinkan owner atau admin.
- **[Default]** Kalau toko menerima jumlah berbeda dengan surat jalan, selisih dicatat dengan alasan dan muncul di Menunggu admin. Admin memilih barangnya ternyata masih di pengirim (stok pengirim dibetulkan) atau memang tidak ada.

Riwayat: setiap perubahan di modul ini tercatat lengkap (sebelum dan sesudah, siapa, kapan, alasan, pemberi izin) dan tampil di tab Riwayat halaman detail (PRD 4.17).

Daftar (cari, filter, urutkan; aturan Denny 24 Des 2026, semua berjalan di database):
- **Surat jalan:** cari nomor surat jalan, kode model. Filter dari lokasi, ke lokasi, status (dikirim, diterima, selisih), tanggal. Urutkan terbaru.
- **Pesanan:** cari nomor pesanan, nama pemesan, kode model. Filter jenis (wilayah, online), status (Baru, Dikemas, Dikirim, Diterima, batal), sudah dibayar atau belum, tanggal. Urutkan terbaru, terlama, total, nama.
- **Retur pesanan:** cari nomor retur, nomor pesanan, nama pemesan, kode model. Filter jenis, lokasi, status, tanggal. Urutkan terbaru, terlama, total.
- **Reseller:** cari nama, wilayah, nomor HP. Filter wilayah, status, belum lunas. Urutkan nama, terbaru, belum dibayar terbanyak.
- **Pembeli:** cari nama, nomor HP. Filter belanja lewat, wilayah, belum lunas, status. Urutkan terakhir belanja, nama, belanja terbanyak, belum dibayar terbesar, terbaru.
- **Belanja satu pembeli:** cari nomor, tempat, kode model. Filter jenis, belum lunas, tanggal, status. Urutkan terbaru, terlama, nilai terbesar.

Periode: kode model tampil dengan label periode kecil (misal "27") di dokumen cetak. Kalau kode punya stok di dua periode, staf memilih periodenya dengan satu tekan (PRD 4.4).

Rinciannya di `docs/keputusan/2026-12-25-kirim-dan-terima.md`, `docs/keputusan/2026-12-26-pesanan.md`, `docs/keputusan/2026-12-26-daftar-pembeli.md`, `docs/keputusan/2026-12-26-terima-lalu-kirim.md`, dan `docs/keputusan/2026-12-26-retur-pesanan-dan-batas-utang.md`.

Selesai kalau stok gudang dan toko ikut berubah dengan benar dan surat jalan PDF keluar.
