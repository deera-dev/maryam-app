# Tabel dasar dan hak akses, 25 Desember 2026

**Keputusan Denny:** usul perbaikan minggu 1 di rencana disetujui. Bagian yang menyangkut tabel dasar dipakai di sini.

**Yang dipakai:**
- **Owner di tingkat perusahaan.** Dicatat di `company_owners`, bukan di `staff_brand_roles`. Owner melihat semua brand perusahaannya.
- **Staf milik perusahaan,** karena satu orang bisa bekerja di dua brand. Perannya per brand di `staff_brand_roles`.
- **Tabel baru tertutup sampai dibuka.** Hak baca dan tulis ditulis satu per satu di migrasi, sampai ke kolomnya. Yang belum masuk tidak punya hak apa pun.
- **Staf menunggu dan akun yang ditutup tidak bisa membaca apa pun,** termasuk datanya sendiri, walau sudah punya peran.
- **Admin melihat staf brand-nya dan staf yang menunggu** di perusahaan yang sama. Staf lain hanya melihat akunnya sendiri.
- **Izin khusus hanya bisa diberi dan dicabut owner.** Database yang menolak, bukan hanya layar.

**Pola untuk tabel berikutnya:**
- Kebijakan RLS memakai fungsi di skema `private`: `accessible_brand_ids()` untuk baca, `managed_brand_ids()` untuk owner dan admin, `owned_brand_ids()` untuk owner. Skema ini tidak terbuka ke API.
- `created_by` dan `granted_by` diisi database, tidak bisa ditulis dari aplikasi.
- `brand_id` tidak bisa diubah setelah baris dibuat.
- `supabase/tests/table_rules.test.sql` gagal kalau ada tabel tanpa RLS, tanpa `brand_id`, atau tanpa indeksnya.

**Belum termasuk, menyusul di PR-nya:**
- Menyetujui staf dan menutup akun. Sampai saat itu status staf tidak bisa diubah dari aplikasi.
- Awalan nomor dokumen bersama nomor dokumen, kategori uang bersama modul keuangan.
- Verifikasi dua langkah untuk owner dan admin, bersama daftar dan masuk.

**Pilihan lain:** owner dicatat sebagai peran di setiap brand. Tidak dipakai, karena brand baru bisa lupa diberi owner.
