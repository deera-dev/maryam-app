# Menambah brand baru

Tanpa perubahan fitur dan tanpa migrasi, hanya tambah alamat di `wrangler.jsonc`. Brand baru butuh kesepakatan baru dengan om.

1. Tambah baris `brands` di perusahaan yang sama, `brand_settings`, `sizes`, `document_prefixes`, `fabric_types`, `supply_types`, dan `colors` (jenis bonus dan potongan terisi sendiri): nama, logo, warna, ukuran dan urutannya, awalan nomor dokumen, kategori uang, fitur aktif, jam notifikasi harian.
2. Tambah lokasi dan akun kas brand itu.
3. Tambah subdomain di Cloudflare, misal `ameena.bynamed.com` dan di `wrangler.jsonc` bagian `prod`. Isi kolom `brands.subdomain` sama dengan bagian depan alamat itu (`ameena`). Alamat dev memakai tambahan `-dev` dan membuka brand yang sama.
4. Buat akun staf dan pasang perannya.
5. Impor data awal dengan template Excel yang sama.
6. Uji di dev dengan data contoh brand itu.
7. Buka di production.

Laporan gabungan pusat adalah fitur terpisah di luar kesepakatan sekarang.
