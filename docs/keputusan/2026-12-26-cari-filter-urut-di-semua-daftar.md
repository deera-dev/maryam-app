# Cari, filter, dan urutkan di semua daftar, 26 Desember 2026

**Kata Denny:** "saya mau semua yang berbentuk list bisa di search, filter dan sort".

**Yang ditambah:**
- Urutan di serahkan ke penjahit, bayar upah, bonus dan denda, keluar masuk stok, stok awal, dan surat jalan, yang sebelumnya cuma satu.
- Cari, filter, dan urutan di potongan barang rusak.
- Cari, filter, dan urutan di daftar dalam halaman detail: bahan masuk dan pembelian dari satu barang, pemakaian alat, keluar masuk stok satu kode, kartu jahit satu kode, menunggu diperiksa, setoran hari ini, dan buku kasbon satu orang.

**[Default]:**
- Di daftar dalam halaman detail, pilihannya kembali kosong saat halamannya ditutup, supaya filter untuk satu bahan tidak menyembunyikan isi bahan lain.
- Menunggu diperiksa tetap mulai dari yang paling lama disetor.
- Sisa di buku kasbon tetap sisa sesudah catatan itu, walaupun urutannya diubah atau sebagian disembunyikan.

**Yang tetap apa adanya:** tab Riwayat, isi satu dokumen, dan urutan ukuran. Daftar Riwayat semua data untuk owner ada di `2026-12-26-riwayat-gabungan.md`.

**Di database:** sembilan fungsi daftar menerima `sort`, dan tiga di antaranya juga `search` dan tanggal. Isian barunya punya nilai awal, jadi aplikasi versi lama tetap jalan. Izinnya tidak berubah.
