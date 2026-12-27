# Fitur: HPP (modal per pcs)

Di layar selalu ditulis HPP. Kata modal di bawah ini artinya sama (`docs/glossary.md`).

Diambil dari `docs/PRD.md` bagian 4.5. Kalau alur atau tabel berubah, perbarui file ini dan PRD di PR yang sama.

Aturan umum semua modul ada di PRD bagian 4 (CRUD lengkap, cari, filter, urutkan, arsip, batal dengan alasan, satu kejadian satu RPC). Tanda [Default], [Saran], dan [Menunggu om] artinya sama dengan di PRD.

Dipakai: admin produksi, owner, dan yang punya izin lihat modal. Minggu 3 (bahan), lengkap di minggu 5.

Komponen modal per pcs per kode model:

| Komponen | Sumber |
|---|---|
| Bahan | Cutting dan harga lot asal (4.4) |
| Alat | Pemakaian alat per kode model (4.3) |
| Upah jahit | Upah per pcs dari data penjahit dan kode model (4.6, 4.7) |
| Puring | Termasuk kain. Dari potongan, atau diketik di "Isi HPP": terpakai berapa (cm, m, atau yard), untuk berapa baju, dan harga per yard |
| Bordir | Termasuk alat dan aksesoris, diketik di "Isi HPP" |
| Biaya lain | Diketik per kode model di "Isi HPP" (`product_model_cost_items`) |
| Finishing | Total upah borongan finishing kode model itu (4.8) |
| Upah potong | Tarif per pcs menurut jumlah gelaran × hasil potong (4.7, `cutting_wages`) |
| Biaya tetap | Gaji, listrik, dan sewa yang dibagi rata ke tiap pcs, dari Pengaturan (`fixed_costs`) |
| Toko | Biaya tetap per toko, ditambahkan jadi HPP masuk toko |

```
modal per pcs = (total bahan + total alat + total upah potong + total upah jahit + total finishing + total biaya lain) / pcs lolos
rugi reject per pcs = modal per pcs − (total modal / pcs hasil potong)
```

**HPP produksi** = modal per pcs + biaya tetap per pcs. **HPP masuk toko** = HPP produksi + biaya tetap toko itu. Keduanya baru muncul kalau semua bagian sudah tercatat. Laporan laba memakai modal per pcs tanpa biaya tetap, supaya gaji dan sewa tidak dihitung dua kali. Rinciannya di `docs/keputusan/2026-12-26-hpp-asli-per-kode.md`.

Contoh dari surat kesepakatan (angka contoh): kancing Rp 180.000 dan alat lain untuk 220 pcs W-001-WLF menjadi Rp 3.000 per pcs. Modal W-001-WLF Rp 168.000 per pcs dari bahan, alat, upah, dan finishing.

Pembagi modal adalah **jumlah pcs lolos**, dengan rincian rugi reject (keputusan Denny, 20 Des 2026):
- Modal per pcs = total modal kode model / pcs lolos. Modal barang reject akhir ikut dibebankan ke pcs yang lolos.
- Rincian modal menampilkan satu baris tambahan: berapa rupiah per pcs yang berasal dari reject. Contoh angka: dipotong 100 pcs, modal Rp 15.000.000, reject akhir 4 pcs. Modal per pcs Rp 156.250, di mana Rp 6.250 per pcs berasal dari reject.
- Selama barang potongan itu belum selesai semua di finishing, modal per pcs memakai angka sementara (total modal / pcs hasil potong). Sejak minggu 3 angka sementara berisi bahan dan alat, komponen lain menyusul bersama modulnya. **[Default]** Setelah semua selesai, angka menjadi final, dan untung barang yang sudah terjual dihitung ulang memakai angka final.
- Laporan rugi reject per kode model, per penjahit, per penyebab, dan per supplier kain.

Yang sudah jadi (26 Des 2026), penjelasannya di `docs/keputusan/2026-12-26-hpp-lengkap.md`:
- Halaman **HPP** di menu Produk: semua kode dengan tiap komponen, bisa jadi tabel dan diunduh.
- **Biaya tetap** di Pengaturan, untuk owner: gaji, listrik, sewa, dan biaya toko, berlaku mulai tanggal tertentu.
- Tab **HPP** di halaman produk: rincian per pcs sampai masuk toko, yang belum dicatat dengan tombol mengisinya, upah finishing per pekerjaan, barang rusak dan alasannya, dan tautan ke kartu jahit dan finishing.
- **Isi HPP**: semua bagian satu kode di satu halaman. Yang sudah dicatat terisi sendiri, sisanya diketik, totalnya langsung dihitung (`docs/keputusan/2026-12-27-isi-hpp-satu-halaman.md`). Kain dan puring diketik seperti di buku potongan (`docs/keputusan/2026-12-27-kain-dari-buku-potongan.md`).
- **Harga dasar**: harga plastik, hangtag, label, dan lainnya yang masuk ke HPP semua kode (`standard_costs`).
- Banyak kode sekaligus lewat **Isi HPP banyak kode**, atau **Salin ke kode lain** dari satu kode.
- **HPP yang sudah diketahui** bisa diisi langsung (`docs/keputusan/2026-12-27-hpp-diisi-langsung.md`).

Rugi reject per penjahit, penyebab, supplier kain, dan kode ada di menu Laporan. Untung penjualan sudah dihitung ulang sendiri waktu HPP jadi final, karena laporan laba selalu memakai HPP terbaru.

Tampilan: daftar kode model dengan rincian tiap komponen, dan setiap angka bisa dibuka sampai ke asalnya (lot bahan, pembelian alat, setoran).

Riwayat: setiap perubahan di modul ini tercatat lengkap (sebelum dan sesudah, siapa, kapan, alasan, pemberi izin) dan tampil di tab Riwayat halaman detail (PRD 4.17).

Daftar (cari, filter, urutkan; aturan Denny 24 Des 2026, semua berjalan di database):
- **Modal per pcs:** cari kode model. Filter status (sementara, final), kelengkapan, tanggal potong, ada rugi reject. Urutkan kode, modal per pcs, rugi reject.

Selesai kalau HPP tiap kode model terhitung otomatis dan tes hitungan dengan angka contoh surat kesepakatan lolos.
