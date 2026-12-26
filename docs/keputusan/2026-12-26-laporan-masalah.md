# Layar Laporan masalah, 26 Desember 2026

**Keputusan yang dipakai:** semua laporan masuk ke satu daftar, dari tombol di aplikasi, grup WhatsApp, dan PJ harian (20 Desember, PRD 4.15).

## Cara kerjanya

- Daftarnya di Pengaturan > **Laporan masalah** (`/problem-reports`), untuk owner dan admin. Bisa dicari, disaring, diurutkan, dilihat sebagai tabel, dan diunduh. Unduhannya bisa dipakai untuk laporan bulanan.
- **Catat laporan** untuk yang masuk lewat WhatsApp atau PJ harian: pilih asalnya, tulis isinya, pilih pelapornya.
- Di halaman laporan: **Mulai kerjakan**, **Tandai selesai**, dan **Buka lagi**. Setiap perubahan ada di Riwayat.
- Begitu selesai, pelapornya dapat notifikasi di lonceng dan HP. Menekannya membuka laporan itu.
- Laporan baru tampil di Menunggu owner dan admin, dan semua laporan ketemu di Cari.

## Pilihan awal [Default]

- PJ harian belum punya peran sendiri, jadi yang mencatat dan menutup laporan adalah owner dan admin. PJ harian perlu peran admin.
- Staf lain hanya melihat laporannya sendiri, lewat Akun > **Laporan yang dikirim**, tanpa bisa mengubah statusnya.
- Pelapor boleh dikosongkan, misal penjahit tanpa akun. Namanya ditulis di isi laporan, dan tidak ada yang dikabari.
- Pelapor disimpan di `problem_reports.reporter_id`, terpisah dari `created_by`, yaitu yang mencatat. Laporan lama diisi dengan yang mengirimnya.
- Yang menutup laporannya sendiri tidak dikabari.
- Isi laporan tidak bisa diubah setelah tersimpan. Kalau salah, catat yang baru dan tutup yang lama.
- Rincian error yang ikut tercatat tidak ditampilkan, hanya tandanya. Isinya tetap untuk developer (`docs/runbook.md`).
