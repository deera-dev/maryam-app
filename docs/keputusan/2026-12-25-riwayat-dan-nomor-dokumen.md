# Riwayat dan nomor dokumen, 25 Desember 2026

Menerapkan aturan Denny 24 Desember (`2026-12-24-riwayat-lengkap.md`).

**Riwayat:**
- Trigger `private.write_audit_log()` ada di setiap tabel usaha. `supabase/tests/table_rules.test.sql` gagal kalau tabel baru belum memakainya.
- Yang disimpan hanya kolom yang berubah. Menyimpan tanpa mengubah apa pun tidak menambah baris.
- Riwayat tidak bisa diubah atau dihapus, termasuk lewat akun pemilik database.
- Untuk sekarang hanya owner yang membaca `audit_log`. Tab Riwayat untuk peran lain menyusul di layar daftar, lewat fungsi yang menyembunyikan kolom rahasia.
- Jenis aksi `delete` ditambahkan, supaya penghapusan langsung di database juga tercatat.

**Cara dipakai fungsi database berikutnya:**
- Alasan: `set_config('app.reason', alasan, true)` sebelum menulis.
- Izin khusus: panggil `private.require_permission(brand_id, permission)`. Fungsi ini menolak yang tidak punya izin, dan pemberi izinnya ikut tercatat.
- Perangkat dan versi aplikasi dibaca dari header `x-device` dan `x-app-version`.

**Sidik baris sebelumnya [Saran] tidak dipakai.** Sidik berantai memaksa semua orang yang menyimpan saling menunggu, dan bisa saling mengunci. Bukti kalau riwayat dihapus diam-diam datang dari cadangan malam yang disimpan terpisah.

**Nomor dokumen [Default]:** awalan, tahun dan bulan, lalu nomor urut, misal `SJ-2612-0001`. Nomornya mulai lagi setiap bulan menurut WIB, per brand dan per awalan. Awalan yang dipindah ke jenis dokumen lain melanjutkan nomornya, jadi tidak ada nomor yang terulang.
- Awalan ada di `document_prefixes`, bisa diubah owner dan admin. Awal contoh: `SJ` surat jalan, `ST` struk, `NT` nota.
- Nomor diambil lewat `private.next_document_number()` di dalam transaksi yang menyimpan dokumennya. Orang kedua menunggu sebentar, jadi nomornya tidak pernah sama dan tidak bolong kalau simpan gagal.

**Pilihan lain:** nomor urut tanpa bulan. Tidak dipakai, karena nomor struk cepat jadi panjang.
