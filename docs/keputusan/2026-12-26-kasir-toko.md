# Kasir toko, 26 Desember 2026

**Kata Denny:** "lanjut semua" untuk daftar yang belum dibuat, termasuk kasir. Soal harga: "untuk harganya persis sama kaya deera".

**Harga:**
- Harga per pcs diambil dari harga ukuran itu. Satu seri memakai harga yang sama untuk setiap pcs.
- Semua kasir boleh mengubah harga per baris dan memberi satu diskon untuk seluruh belanja, dalam rupiah atau persen **[Default]**. Harga biasanya ikut disimpan (`listed_price`), jadi kelihatan kalau diubah.
- Total setelah diskon harus lebih dari nol **[Default]**.

**Barang:**
- Yang tampil hanya kode yang ada stoknya di toko itu. Stok tidak bisa minus: dua kasir yang menjual barang terakhir bersamaan, yang kedua ditolak.
- Satu seri berisi semua warna yang ada di toko. Kalau jumlah seri yang diminta lebih banyak dari stok satu warna, warna itu dilewati dan tombolnya menyebutkannya.
- Paling laku dihitung dari penjualan toko itu hari ini.

**Uang:**
- Satu penjualan satu cara bayar **[Default]**. Bayar sebagian tunai dan sebagian transfer belum bisa.
- Tunai masuk ke laci toko. Transfer dan QRIS masuk ke rekening yang dipilih per toko. Kalau rekening bank cuma satu, itu yang dipakai tanpa perlu dipilih.
- Uang diterima boleh dikosongkan, artinya uang pas.

**Retur:**
- Harus dari penjualan yang tercatat **[Default]**, dan paling banyak sejumlah yang dibeli. Jadi harga dan diskonnya tidak perlu diingat.
- Uang kembali = bagian barang itu dari yang benar-benar dibayar. Kalau semuanya kembali, jumlahnya persis sama dengan yang dibayar, walaupun returnya beberapa kali.
- Barangnya masuk ke stok toko yang menjual. Uangnya keluar dari laci atau rekening transfer toko itu, tidak lewat QRIS.
- Tukar barang = retur, lalu **Jual penggantinya**.
- Membatalkan retur ikut aturan umum. Ditolak kalau barangnya sudah terjual lagi, karena stok tidak bisa minus.

**Tutup kas:**
- Kasir mengisi hasil hitungannya dulu, baru catatannya tampil. Laci kosong diisi 0.
- Selisih wajib diberi catatan. Selisihnya langsung jadi baris kas dengan kategori Selisih kas laci, jadi besoknya laci mulai dari uang yang benar-benar ada.
- Setoran ke bank dicatat sebagai pindah dana di Keuangan sebelum tutup kas, bukan sebagai selisih.
- Kalau ada penjualan yang masuk saat kasir menghitung, simpanannya ditolak dan angka barunya ditampilkan.
- Laci yang dipakai kemarin tapi belum ditutup tampil di Menunggu kasirnya. Selisihnya tampil di Menunggu owner.
- Selisih menunggu owner menandainya **Sudah dicek**. Hanya owner yang bisa.
- Hanya tutup kas terakhir di satu laci yang bisa dibatalkan, supaya urutan saldonya tetap benar.
- Sehari boleh ditutup lebih dari sekali, misal ganti shift **[Default]**.

**Struk:**
- Teks struk dibuat sekali (`receipt-text.ts`), lalu dipakai untuk printer, tampilan di layar, dan dialog cetak. Jadi yang terlihat di layar sama dengan yang tercetak.
- Struknya langsung tampil di halaman penjualan setelah bayar, dan di halaman retur setelah disimpan, jadi kasir melihatnya tanpa membuka layar lain (permintaan Denny, 26 Des 2026). Cetak otomatis dan **Jual lagi** tidak berubah. Transaksi yang dibatalkan tidak menampilkan struk. Pengaturan, Printer menampilkan contoh struk memakai nama dan catatan kaki brand, sesuai lebar kertas, dan **Cetak contoh struk** mencetak isi yang sama.
- 58 mm memuat 32 huruf per baris, 80 mm memuat 48. Lebarnya disimpan per HP, awalnya 80 mm, ukuran kertas toko (Denny, 26 Des 2026). Kertas 80 mm juga dikirimi perintah potong.
- Di Cara 1 hurufnya memakai huruf bawaan printer, jadi cepat dan tajam. Huruf di luar abjad biasa diganti yang paling mirip. Hanya logo yang dikirim sebagai gambar.
- Di HP Android, printer dipilih sekali lewat Bluetooth klasik (Web Serial, Chrome 138 ke atas), dan Chrome mengingatnya (Denny, 26 Des 2026: "Bikin lewat Chrome"). RawBT ditolak karena versi gratisnya menambah tulisan, dan aplikasi sendiri butuh pendaftaran developer Android. Printer yang hanya punya BLE tetap bisa, tapi dipilih lagi tiap aplikasi dibuka, karena Chrome belum menyimpan izinnya. Lihat `src/shared/print/thermal-printer.ts`.
- Satu printer dipakai untuk struk 80 mm dan label 40 x 30 mm. Ada dua bahasa printer: ESC/POS mengirim struk sebagai teks (Cara 1, awalnya **[Default]**), TSPL mengirimnya sebagai gambar (Cara 2). Kasir memilih yang contohnya keluar benar. Bahasa tidak ditebak sendiri, karena printer murah tidak selalu menjawab pertanyaan. Pelajaran dari aplikasi deera ikut dipakai: paket 180 byte dengan jawaban berkala, sambungan baru tiap struk ESC/POS, struk panjang dipecah sebelum memori printernya penuh, dan kertas hanya maju ke tepi di potongan terakhir.
- Aplikasi mengingat kertas yang terakhir dipakai di alat itu. Kalau terakhir mencetak label, struk otomatis ditahan dan kasir diminta memasang kertas struk dulu **[Default]**. Kalau struk dan label memakai printer berbeda di QZ Tray, pengingat ini tidak dipakai.
- Kalau struknya gagal keluar, penjualannya tetap tersimpan. Pemberitahuannya tetap tampil sampai ditutup, dengan tombol **Cetak lagi**, dan struknya juga bisa dicetak dari halaman penjualannya. **Cara cetak lain** membuka dialog cetak.
- Di laptop, struk keluar lewat QZ Tray ke printer yang dipilih sekali di Pengaturan, Printer (Denny, 26 Des 2026: kasir memakai HP Android dan laptop, dan struknya tidak boleh ada tulisan tambahan). Pilihannya disimpan di komputer itu, jadi tidak ditanya lagi setelah dimuat ulang. Kalau QZ Tray tidak menjawab, struk lewat printer Bluetooth yang sedang tersambung. Kalau tidak ada, kasir diberi tahu, dan bisa mencetak lewat dialog.
- iPhone, dan laptop tanpa QZ Tray atau Bluetooth, mencetak lewat dialog cetak.
- Struk retur ikut keluar sendiri setelah retur disimpan, dan bisa dicetak lagi dari halaman returnya. Isinya nomor retur, nomor struk asalnya, barang yang kembali, potongan diskonnya, uang kembali, dan lewat apa. Alasan retur tidak dicetak **[Default]**, karena itu catatan toko.

**Siapa:**
- Kasir menjual untuk toko yang dipasang di Staf. Admin dan owner untuk semua toko. Keuangan hanya melihat.
- Membatalkan penjualan ikut aturan umum: punya sendiri dalam 15 menit, atau yang punya izin membatalkan. Yang sudah ada returnya tidak bisa dibatalkan.

**Layar:**
- Sejak 26 Des 2026 satu tekan di ukuran langsung memasukkan 1 seri, dan setelah bayar layarnya tetap di Jual: `2026-12-26-kasir-lebih-cepat.md`.
- Jual jadi tombol paling besar di Beranda kasir, bukan layar pertama yang terbuka sendiri **[Default]**, karena kiriman barang yang harus diterima juga tampil di Beranda.
- Di HP, daftar barang dan keranjang bergantian. Di laptop keduanya berdampingan.
- Menu barunya Kasir, berisi Penjualan dan tombol Jual.
- Keranjangnya tersimpan sebagai draf, jadi tidak hilang kalau aplikasinya tertutup.

**Di kode:** cara memilih barang ada di `src/shared/selling` supaya pesanan reseller dan online bisa memakainya. Layarnya di `src/features/pos`. Cara kirim ke printer Bluetooth ada di `src/shared/print/bluetooth-printer.ts`, dipakai printer label dan printer struk.
