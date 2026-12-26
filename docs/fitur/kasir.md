# Fitur: Kasir toko

Diambil dari `docs/PRD.md` bagian 4.10. Kalau alur atau tabel berubah, perbarui file ini dan PRD di PR yang sama.

Aturan umum semua modul ada di PRD bagian 4 (CRUD lengkap, cari, filter, urutkan, arsip, batal dengan alasan, satu kejadian satu RPC). Tanda [Default], [Saran], dan [Menunggu om] artinya sama dengan di PRD.

Dipakai: kasir. Minggu 7.

Penjualan Maryam adalah semi grosir: biasanya per **seri**, yaitu satu kode model dengan semua warnanya, tapi kadang pembeli mengambil satuan (keterangan Denny, 20 Des 2026). Kasir harus bisa menjual keduanya.

Alur jual:
1. Kasir menekan **Jual**, tombol paling besar di Berandanya, dan langsung ada di tokonya. Admin dan owner memilih tokonya dulu.
2. Pilih mode **Kode** atau **Foto**. Aplikasi mengingat pilihan terakhir tiap kasir.
   - Satu tekan di tombol ukuran = 1 seri masuk keranjang, tekan lagi untuk seri berikutnya. Tombolnya menunjukkan yang sudah masuk, dan pemberitahuannya punya **Batalkan** (`docs/keputusan/2026-12-26-kasir-lebih-cepat.md`).
   - Kode: ketik beberapa huruf kode model, lalu tekan ukurannya. Harga dan stoknya tampil di tombol itu.
   - Foto: kotak foto model, dengan tombol ukuran di bawahnya. Tekan fotonya untuk memilih warna satuan. Model tanpa foto tampil sebagai kotak berisi kodenya, jadi tetap bisa dijual.
3. Untuk satuan, jumlah lain, atau harga lain, tekan **Satuan** di kodenya, atau **Ubah** di keranjang, lalu pilih **Seri** atau **Satuan**. **[Default]** Seri jadi pilihan pertama.
   - Seri: aplikasi memasukkan semua warna kode model itu sekaligus. Satu seri = satu pcs tiap warna dalam satu ukuran (keputusan Denny, 20 Des 2026). Contoh: A-101-VCS ukuran midi dengan warna merah, kuning, hijau, coklat, biru = 1 seri berisi 5 pcs. Isi seri dibaca dari data warna aktif kode model, bukan ditulis mati.
   - Kalau satu warna stoknya habis, aplikasi memberi tahu "Seri tidak lengkap: Navy habis", dan kasir bisa menjual seri yang kurang (tombolnya jadi "Masukkan tanpa Navy") atau memilih satuan.
   - Satuan: pilih warna dan ukuran satu per satu.
4. Model paling laku hari itu tampil di atas.
5. Keranjang: jumlah (seri atau pcs), warna, ukuran, harga dari data produk. Harganya sama persis seperti Deera (keputusan Denny, 25 Des 2026), jadi:
   - Setiap kode model punya **satu harga jual per ukuran**, per pcs. Tidak ada harga seri terpisah: jual satu seri memakai harga ukuran itu untuk setiap pcs.
   - Kasir bisa mengubah harga barang atau memberi diskon saat jualan, seperti kasir Deera. Diskonnya satu untuk seluruh belanja, dalam rupiah atau persen. Harga biasanya tetap tercatat.
   - Mengubah harga di data produk hanya untuk yang punya izin ubah harga.
   - Harga banyak kode diisi sekaligus di Produk, tombol **Isi harga jual**: satu baris satu kode, satu kolom per ukuran, diketik atau ditempel dari Excel. Kotak yang dikosongkan tidak mengubah harga yang sekarang.
6. Bayar: tunai, transfer, atau QRIS. **[Default]** kalau tunai, isi uang diterima dan tampil kembaliannya. Dikosongkan artinya uang pas. Tunai masuk ke laci toko itu, transfer dan QRIS ke rekening yang dipilih di Pengaturan, Lokasi, tab Pembayaran. **[Default]** Pembeli boleh dikosongkan. Kalau diisi, kasir mengetik nama atau nomornya lalu memilih pembeli lama, dan hanya melihat nama dan 3 angka terakhir nomornya (`docs/keputusan/2026-12-26-daftar-pembeli.md`).
7. Simpan (RPC `record_sale`): menulis penjualan, mengurangi stok toko, menambah kas, dalam satu transaksi. Layarnya tetap di Jual dengan keranjang kosong, dan kembalian serta struk yang tadi masih tampil sampai barang berikutnya ditekan.
8. Struk keluar otomatis lewat printer Bluetooth. Struknya juga langsung tampil di layar setelah bayar. Struk menampilkan seri sebagai satu baris dengan rincian warna di bawahnya.

Retur:
- **[Default]** Retur menambah stok toko dan mencatat uang kembali sebagai kas keluar. Tukar barang = retur + penjualan baru.
- Retur dicatat dari halaman penjualannya, jadi kasir tinggal memilih barang yang kembali. Uangnya dihitung dari yang dibayar pembeli setelah diskon, lewat laci atau transfer. Struk returnya keluar sendiri kalau printernya tersambung, dan bisa dicetak lagi dari halaman returnya. Setelah retur ada tombol **Jual penggantinya**.

Tutup kas harian:
- Kasir menutup kas laci tokonya di akhir hari dengan menghitung uang fisik. Aplikasi membandingkan dengan saldo laci itu dan menampilkan selisihnya. **[Default]** Selisih wajib diberi catatan dan dicatat sebagai penyesuaian kas, dan tampil di Menunggu owner. Wajib di minggu pertama setelah hari dipakai (lihat 10.4).
- Kasir mengetik jumlah uangnya dulu. Baru setelah itu tampil seharusnya berapa dan dari mana asalnya: penjualan tunai, uang kembali retur, dan lainnya. Owner menandai selisih yang sudah dicek.

Struk:
- Di HP Android lewat Bluetooth klasik (Web Serial, Chrome 138 ke atas), dan printernya cukup dipilih sekali. Printer yang hanya punya BLE tetap bisa, tapi dipilih lagi tiap aplikasi dibuka. Perintah ESC/POS dan TSPL dua-duanya didukung. Di laptop lewat QZ Tray, printernya cukup dipilih sekali.
- Kertas toko 80 mm (Denny, 26 Des 2026). Lebar 58 mm juga bisa, dipilih per HP di Pengaturan, Printer.
- Wajib dites di HP Android dan printer asli sebelum hari dipakai.

Jangan pernah menulis atau menjanjikan kasir yang jalan tanpa internet. Aplikasi butuh internet.

Tanpa geser ke samping: keranjang di HP tampil sebagai kartu per barang. Tombol ukuran dan warna turun baris kalau tidak muat. Ubin mode Foto memakai kisi yang menyesuaikan lebar layar.

Riwayat: setiap perubahan di modul ini tercatat lengkap (sebelum dan sesudah, siapa, kapan, alasan, pemberi izin) dan tampil di tab Riwayat halaman detail (PRD 4.17).

Daftar (cari, filter, urutkan; aturan Denny 24 Des 2026, semua berjalan di database):
- **Riwayat penjualan:** cari nomor nota, nama pembeli, kode model. Filter toko, kasir, cara bayar (tunai, transfer, QRIS), seri atau satuan, status (lunas, ada retur, batal), tanggal. Urutkan terbaru, terlama, total.
- **Pilih barang di kasir:** cari kode model, warna. Filter ukuran, warna, mode Kode atau Foto. Urutkan paling laku, terbaru, kode.
- **Retur:** cari nomor retur, nomor nota, nama pembeli, kode model. Filter toko, kasir, status (tercatat, batal), tanggal. Urutkan terbaru, terlama, total.
- **Tutup kas:** cari nama kasir, catatan, nomor. Filter toko, kasir, status (pas, belum dicek, sudah dicek, batal), tanggal. Urutkan terbaru, terlama, selisih terbesar.

Periode: kode model tampil dengan label periode kecil (misal "27") di dokumen cetak. Kalau kode punya stok di dua periode, staf memilih periodenya dengan satu tekan (PRD 4.4).

Selesai kalau jualan dari HP kasir mengurangi stok, menambah kas, dan mencetak struk di printer asli.

Yang sudah ada: jual, riwayat penjualan, retur, tutup kas, dan struk untuk penjualan maupun retur. Pilihannya dan alasannya di `docs/keputusan/2026-12-26-kasir-toko.md`. Belum dicoba di printer asli.
