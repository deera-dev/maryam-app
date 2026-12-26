# Fitur: Finishing

Diambil dari `docs/PRD.md` bagian 4.8. Kalau alur atau tabel berubah, perbarui file ini dan PRD di PR yang sama.

Aturan umum semua modul ada di PRD bagian 4 (CRUD lengkap, cari, filter, urutkan, arsip, batal dengan alasan, satu kejadian satu RPC). Tanda [Default], [Saran], dan [Menunggu om] artinya sama dengan di PRD.

Dipakai: staf finishing. Minggu 4 (alur), upahnya di minggu 5.

Tim finishing dibayar borongan dengan harga pasti per pcs untuk tiap pekerjaan, misalnya buang benang, gosok, label, lipat, seri, pasang kancing, dan lainnya (keputusan Denny, 20 Des 2026).

Data master:
- **Jenis pekerjaan finishing**: daftar yang bisa ditambah, diubah, dan diarsip admin. Awal: buang benang, gosok, label, lipat, seri, pasang kancing. **[Default]** Pekerjaan "seri" = menyusun dan mengemas barang per seri (semua warna satu kode model). **[Default]** setiap pekerjaan punya urutan tampil.
- **Tarif per pcs per pekerjaan.** Satu tarif dasar untuk semua model, dan admin bisa memberi tarif khusus per model (misal pasang kancing untuk model dengan kancing lebih banyak). Tarif khusus menang atas tarif dasar. Pola ini mendukung harga yang sama untuk semua model maupun harga yang beda per model, jadi tidak perlu diputuskan lebih dulu. Perubahan tarif berlaku mulai tanggal tertentu, jadi upah lama tidak ikut berubah, dan tercatat di riwayat aktivitas.
- **Pekerja borongan**: penjahit dan pekerja finishing. **[Saran]** satu tabel pekerja dengan tanda jenis kerja (jahit, finishing, atau keduanya), supaya kasbon dan nota upah memakai alur yang sama. Pekerja tidak wajib punya akun aplikasi.

Alur:
1. Barang yang lolos pemeriksaan jahit langsung tercatat di finishing, per warna dan ukuran. **[Default]** Tanpa tombol Terima: `docs/keputusan/2026-12-26-finishing.md`.
2. Catat hasil kerja: pilih kode model, pekerjaan, pekerja, dan jumlah pcs. Satu pekerja boleh mengerjakan beberapa pekerjaan, dan satu pekerjaan di satu kode model boleh dibagi ke beberapa pekerja. **[Default]** dicatat oleh staf finishing atau ketua finishing, bukan oleh tiap pekerja.
3. **[Default]** Aplikasi menolak jumlah pcs per pekerjaan yang melebihi jumlah yang diterima finishing untuk kode model itu.
4. Catat lolos dan reject beserta alasannya. Yang bisa diperbaiki dikembalikan ke penjahit sesuai 4.6.
5. **Serahkan** ke gudang barang jadi, juga beberapa kode sekaligus dari **Semua kode**. Gudang menekan **Terima**, dan barang lolos masuk stok. Jumlahnya sudah terisi sesuai serahan, jadi gudang hanya mengubah yang beda, lalu bisa langsung menekan **Kirim ke toko**: `docs/keputusan/2026-12-26-terima-lalu-kirim.md`.

Upah finishing:

```
upah finishing pekerja = Σ (pcs dikerjakan × tarif pekerjaan untuk kode model itu)
dibayar                = upah finishing + Σ tambahan manual − Σ potongan manual − potongan kasbon
```

- Dibayar lewat alur upah di 4.7: nota upah PDF, potong kasbon, kas keluar dalam satu transaksi.
- **[Default]** Kalau hasil finishing harus diulang karena salah pekerja finishing (misal gosokan kurang rapi), pengulangan tidak dibayar lagi.

Masuk modal:

```
finishing per pcs = total upah finishing kode model / pcs lolos
```

Rincian modal per kode model menampilkan upah finishing per jenis pekerjaan.

Yang terlihat:
- Progres tiap kode model per pekerjaan, misal "Gosok 80 dari 120".
- Hasil kerja dan upah berjalan tiap pekerja.

Tanpa geser ke samping: isian hasil kerja per ukuran di HP disusun ke bawah.

Riwayat: setiap perubahan di modul ini tercatat lengkap (sebelum dan sesudah, siapa, kapan, alasan, pemberi izin) dan tampil di tab Riwayat halaman detail (PRD 4.17).

Daftar (cari, filter, urutkan; aturan Denny 24 Des 2026, semua berjalan di database):
- **Pekerjaan finishing:** cari kode model, nama pekerja. Filter pekerjaan (buang benang, gosok, label, lipat, seri, pasang kancing), pekerja, status, tanggal. Urutkan tanggal, jumlah pcs.
- **Tarif finishing:** cari nama pekerjaan, kode model. Filter pekerjaan, tarif khusus model atau dasar. Urutkan nama, tarif.

Selesai kalau barang lolos masuk stok gudang lewat buku mutasi stok, reject tercatat dengan alasan, dan upah finishing per pekerja serta biaya finishing per pcs benar.
