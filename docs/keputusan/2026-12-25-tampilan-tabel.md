# Tampilan tabel di daftar, 25 Desember 2026

**Kata Denny:** "saya mau ada pilihan tampilan tabel juga deh, karena mungkin bisa lebih jelas kalau dilihat dan bisa dibandingkan langsung tanpa harus lihat detail terlebih dahulu", untuk "bahan dan lainnya", bukan produk. Lalu: "kalau tabel bisa mengurangi halaman mungkin bisa jadi lebih mudah dan simpel".

**Yang dipilih:**
- Tombol Tabel di setiap daftar yang punya angka untuk dibandingkan. Tabel jadi tampilan awal, sesuai kata Denny 26 Desember di bawah.
- Satu pilihan untuk semua daftar, diingat di perangkat itu **[Default]**.
- Di HP tabelnya tetap muat tanpa digeser: nama satu baris penuh, angka di bawahnya dalam kolom sejajar. Ini mengganti aturan "di HP selalu kartu", tapi tidak mengubah aturan tanpa geser ke samping.
- Daftar yang satu urusan jadi satu menu, pindahnya lewat deretan tombol di bawah judul: Bahan (Bahan, Bahan masuk) dan Alat (Alat, Pembelian alat, Pemakaian alat), sesuai `2026-12-25-sepuluh-menu.md`. Pemakaian alat baru punya daftar sendiri di sini. Alamat lama tetap jalan.

**Di database:** `list_fabrics` juga mengirim nama supplier, sisa per warna, harga terakhir, dan modal sisa. `list_supplies` mengirim batas minimum, harga terakhir, dan tanggal beli terakhir. Bahan masuk dan pembelian alat mengirim harga satuan. `list_supply_usages` bisa dicari, difilter tanggal, dan diurutkan. Izinnya tidak berubah: harga lewat `private.sees_price`, modal lewat izin lihat modal, dan yang tidak berhak menerima kosong.

**Daftar yang punya tabel:** bahan, bahan masuk, alat, pembelian alat, pemakaian alat, supplier, akun kas, pekerja, kartu jahit, serahkan ke penjahit, bayar upah, kasbon, bonus dan denda, keluar masuk stok, stok awal, stok opname, dan surat jalan.

**Yang tetap kartu:** produk (kata Denny bukan produk), daftar yang isinya cuma nama atau satu keterangan (warna, jenis, ukuran, lokasi, tukang potong, alasan reject, penjahit luar), permintaan kata sandi, dan buku kasbon satu orang.

**Tambahan 26 Desember:** potongan barang rusak juga punya tabel, dengan tombol keputusannya di baris.

**Tabel jadi tampilan awal, 26 Desember.** Kata Denny: "default tampilannya tabel aja ya untuk semuanya". Semua daftar yang punya tabel terbuka sebagai tabel, di HP dan di laptop, termasuk daftar di dalam halaman detail dan laporan. Yang memilih kartu tetap melihat kartu di perangkat itu. Produk tetap ubin foto. Staf sekarang punya tabel: peran, nama pengguna, dan tanggal daftar. Catatan dan nomor nota yang dulu cuma ada di kartu finishing ikut masuk ke tabelnya.
