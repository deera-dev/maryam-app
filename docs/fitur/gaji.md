# Fitur: Gaji staf dan kasbon

Diambil dari `docs/PRD.md` bagian 4.13. Kalau alur atau tabel berubah, perbarui file ini dan PRD di PR yang sama.

Aturan umum semua modul ada di PRD bagian 4 (CRUD lengkap, cari, filter, urutkan, arsip, batal dengan alasan, satu kejadian satu RPC). Tanda [Default], [Saran], dan [Menunggu om] artinya sama dengan di PRD.

Dipakai: staf keuangan dengan izin lihat gaji. Minggu 5.

- Komponen gaji per staf: gaji pokok, tunjangan, potongan (`salary_components`).
- Kasbon staf di buku mutasi kasbon yang sama dengan penjahit, dipotong saat gajian.
- Gaji karyawan dibayar bulanan (keputusan Denny, 20 Des 2026). **[Default]** Tanggal gajian diatur di layar Gaji staf, disimpan di pengaturan brand.
- Rincian aturan dan pilihan yang belum ditanyakan: `docs/keputusan/2026-12-26-gaji-bulanan.md`.

```
gaji diterima = gaji pokok + Σ tunjangan − Σ potongan tetap + Σ tambahan manual − Σ potongan manual − potongan kasbon
```

- Tunjangan dan potongan tetap tiap bulan ada di `salary_components`. Yang hanya sekali (bonus, persenan, THR, denda) dicatat sebagai tambahan dan potongan manual.
- Bayar gaji mencatat kas keluar dalam satu transaksi.
- Slip gaji PDF, hanya bisa dibuka oleh yang punya izin lihat gaji.
- Tidak termasuk: absen staf dan hitung pajak.

Tambahan dan potongan manual (bonus, persenan, lembur, THR, uang makan, denda, ganti barang rusak): alasan wajib, ikut otomatis saat bayar, baris sendiri di slip atau nota, batal dengan alasan, tercatat di riwayat. Dicatat langsung oleh yang membayar, tanpa persetujuan, dan owner selalu dapat notifikasi bel serta ringkasan harian (sudah dibuat, `docs/keputusan/2026-12-26-notifikasi.md`). Rinciannya di PRD 4.7. Jenisnya dipilih dari daftar yang bisa ditambah admin (`docs/keputusan/2026-12-27-jenis-bonus-dan-potongan.md`).

Riwayat: setiap perubahan di modul ini tercatat lengkap (sebelum dan sesudah, siapa, kapan, alasan, pemberi izin) dan tampil di tab Riwayat halaman detail (PRD 4.17).

Daftar (cari, filter, urutkan; aturan Denny 24 Des 2026, semua berjalan di database):
- **Gaji staf:** cari nama staf. Filter periode bulan, status (belum dibayar, dibayar), toko. Urutkan nama, total.
- **Kasbon staf:** cari nama staf. Filter status (berjalan, lunas, batal), tanggal. Urutkan tanggal, sisa.
- **Tambahan dan potongan manual:** cari nama staf, alasan. Filter staf, jenis, pencatat, status (menunggu, dibayar, batal), tanggal. Urutkan terbaru, jumlah.

Selesai kalau gaji dan slip benar dan kolom gaji tidak pernah dikirim ke peran tanpa izin.
