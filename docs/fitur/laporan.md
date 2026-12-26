# Fitur: Laporan

Diambil dari `docs/PRD.md` bagian 4.14. Kalau alur atau tabel berubah, perbarui file ini dan PRD di PR yang sama.

Aturan umum semua modul ada di PRD bagian 4 (CRUD lengkap, cari, filter, urutkan, arsip, batal dengan alasan, satu kejadian satu RPC). Tanda [Default], [Saran], dan [Menunggu om] artinya sama dengan di PRD.

Dipakai: owner, dan bagian tertentu untuk admin dan keuangan. Minggu 8.

**Sudah ada (26 Des 2026):** penjualan, laba, dan stok, dengan unduhan Excel dan PDF. Arti tiap angka ada di `docs/keputusan/2026-12-26-laporan.md`. Belum: produksi per tahap, upah dan kasbon, kas, bahan dan alat terpakai, rugi reject, dan angka penting di beranda owner.

Halaman laporan:
- Penjualan per hari, bulan, toko, kode model.
- Stok per lokasi.
- Produksi per tahap.
- HPP dan laba per model.
- Upah dan kasbon.
- Kas.
- Modal bahan dan alat terpakai.

Aturan:
- Pilihan tanggal, brand, dan lokasi. Unduh PDF atau Excel.
- Semua angka dihitung di database.
- Modal, HPP, dan laba hanya muncul untuk yang punya izinnya.
- Setiap angka bisa diklik sampai ke asalnya: struk, nota upah, surat jalan.

```
untung = penjualan − modal barang terjual − biaya
modal barang terjual = Σ (jumlah terjual × modal per pcs kode model)
```

**[Default]** "Biaya" adalah kas keluar dengan kategori biaya usaha (listrik, sewa, dan lain-lain), tidak termasuk belanja bahan, alat, dan upah yang sudah masuk ke modal per pcs, supaya tidak terhitung dua kali.

Ringkasan harian lewat notifikasi:
- Dikirim sebagai notifikasi Web Push, bukan email.
- Aplikasi dipasang sebagai PWA. Edge Function terjadwal mengirim notifikasi. Kunci VAPID dibuat otomatis dan disimpan di Vault database (`2026-12-26-notifikasi.md`).
- Menekan notifikasi membuka laporannya.
- Berjalan di Chrome Android. Di iPhone, aplikasi harus ditambahkan ke layar utama dulu (iOS 16.4 ke atas).
- Setiap orang mengizinkan notifikasi sekali.
- Daftar notifikasi di dalam aplikasi (ikon lonceng) menyimpan semuanya.
- Jam kirim dan isinya bisa diatur per brand.
- Teks di HP hanya jumlah, tanpa rupiah, karena tampil di layar terkunci.

Sudah dibuat: lonceng, notifikasi HP, ringkasan harian, dan pengaturannya. Aturannya di `docs/keputusan/2026-12-26-notifikasi.md`.

Beranda owner: 3 sampai 4 angka penting di atas: penjualan hari ini, kas, stok menipis. Angka modal dan HPP hanya untuk yang punya izinnya.

Tanpa geser ke samping: di HP setiap baris laporan tampil sebagai kartu ringkas, ketuk untuk detail. Di laptop ada tombol Kolom untuk memilih kolom yang tampil. Isi lengkap lewat unduhan Excel atau PDF.

Riwayat: setiap perubahan di modul ini tercatat lengkap (sebelum dan sesudah, siapa, kapan, alasan, pemberi izin) dan tampil di tab Riwayat halaman detail (PRD 4.17).

Daftar (cari, filter, urutkan; aturan Denny 24 Des 2026, semua berjalan di database):
- **Semua laporan:** cari kode model, nama. Filter rentang tanggal, toko atau lokasi, model, penjahit (sesuai laporan). Urutkan sesuai kolom yang ditekan di tabel.

Selesai kalau semua laporan bisa diunduh, angkanya cocok dengan buku mutasi, dan notifikasi harian sampai di HP Android.
