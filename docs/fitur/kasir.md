# Fitur: Kasir toko

Diambil dari `docs/PRD.md` bagian 4.10. Kalau alur atau tabel berubah, perbarui file ini dan PRD di PR yang sama.

Aturan umum semua modul ada di PRD bagian 4 (CRUD lengkap, cari, filter, urutkan, arsip, batal dengan alasan, satu kejadian satu RPC). Tanda [Default], [Saran], dan [Menunggu om] artinya sama dengan di PRD.

Dipakai: kasir. Minggu 7.

Penjualan Maryam adalah semi grosir: biasanya per **seri**, yaitu satu kode model dengan semua warnanya, tapi kadang pembeli mengambil satuan (keterangan Denny, 20 Des 2026). Kasir harus bisa menjual keduanya.

Alur jual:
1. Kasir langsung masuk ke layar kasir tokonya.
2. Pilih mode **Kode** atau **Foto**. Aplikasi mengingat pilihan terakhir tiap kasir.
   - Kode: ketik beberapa huruf kode model, lalu pilih warna dan ukuran.
   - Foto: kotak foto model, lalu pilih warna dan ukuran. Model tanpa foto tampil sebagai kotak berisi kodenya, jadi tetap bisa dijual.
3. Pilih **Seri** atau **Satuan**. **[Default]** Seri jadi pilihan pertama.
   - Seri: aplikasi memasukkan semua warna kode model itu sekaligus. Satu seri = satu pcs tiap warna dalam satu ukuran (keputusan Denny, 20 Des 2026). Contoh: A-101-VCS ukuran midi dengan warna merah, kuning, hijau, coklat, biru = 1 seri berisi 5 pcs. Isi seri dibaca dari data warna aktif kode model, bukan ditulis mati.
   - Kalau satu warna stoknya habis, aplikasi memberi tahu "Seri tidak lengkap: Navy habis", dan kasir bisa menjual seri yang kurang atau memilih satuan.
   - Satuan: pilih warna dan ukuran satu per satu.
4. Model paling laku hari itu tampil di atas.
5. Keranjang: jumlah (seri atau pcs), warna, ukuran, harga dari data model. Harga seri kadang sama dengan harga satuan, kadang beda (keterangan Denny, 20 Des 2026), jadi:
   - Setiap model punya **harga satuan** per pcs (wajib) dan **harga seri** per pcs (boleh kosong).
   - Penjualan seri memakai harga seri. Kalau harga seri kosong, dipakai harga satuan.
   - Keranjang dan struk menunjukkan harga mana yang dipakai, misal "Harga seri" atau "Harga satuan".
   - Ubah harga hanya untuk yang punya izin ubah harga.
6. Bayar: tunai, transfer, atau QRIS. **[Default]** kalau tunai, isi uang diterima dan tampil kembaliannya.
7. Simpan (RPC `record_sale`): menulis penjualan, mengurangi stok toko, menambah kas, dalam satu transaksi.
8. Struk keluar otomatis lewat printer Bluetooth. Struk menampilkan seri sebagai satu baris dengan rincian warna di bawahnya.

Retur:
- **[Default]** Retur menambah stok toko dan mencatat uang kembali sebagai kas keluar. Tukar barang = retur + penjualan baru.

Tutup kas harian:
- Kasir menutup kas laci tokonya di akhir hari dengan menghitung uang fisik. Aplikasi membandingkan dengan saldo laci itu dan menampilkan selisihnya. **[Default]** Selisih wajib diberi catatan dan dicatat sebagai penyesuaian kas, dan tampil di Menunggu owner. Wajib di minggu pertama setelah hari dipakai (lihat 10.4).

Struk:
- Web Bluetooth ke printer ESC/POS di Chrome Android. Printer wajib mendukung Bluetooth BLE.
- Lebar 58 atau 80 mm mengikuti printer yang dibeli **[Menunggu om]**.
- Wajib dites di HP Android dan printer asli sebelum hari dipakai.

Jangan pernah menulis atau menjanjikan kasir yang jalan tanpa internet. Aplikasi butuh internet.

Tanpa geser ke samping: keranjang di HP tampil sebagai kartu per barang. Tombol ukuran dan warna turun baris kalau tidak muat. Ubin mode Foto memakai kisi yang menyesuaikan lebar layar.

Riwayat: setiap perubahan di modul ini tercatat lengkap (sebelum dan sesudah, siapa, kapan, alasan, pemberi izin) dan tampil di tab Riwayat halaman detail (PRD 4.17).

Daftar (cari, filter, urutkan; aturan Denny 24 Des 2026, semua berjalan di database):
- **Riwayat penjualan:** cari nomor nota, nama pembeli, kode model. Filter toko, kasir, cara bayar (tunai, transfer, QRIS), seri atau satuan, status (lunas, batal), tanggal. Urutkan terbaru, total.
- **Pilih barang di kasir:** cari kode model, warna. Filter ukuran, warna, mode Kode atau Foto. Urutkan paling laku, kode.
- **Retur:** cari nomor retur, nomor nota, kode model. Filter toko, kasir, status (selesai, batal), tanggal. Urutkan terbaru, total.
- **Tutup kas:** cari nama kasir, catatan. Filter toko, kasir, ada selisih, tanggal. Urutkan terbaru, selisih.

Periode: kode model tampil dengan label periode kecil (misal "27") di dokumen cetak. Kalau kode punya stok di dua periode, staf memilih periodenya dengan satu tekan (PRD 4.4).

Selesai kalau jualan dari HP kasir mengurangi stok, menambah kas, dan mencetak struk di printer asli.
