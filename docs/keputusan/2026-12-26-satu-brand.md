# Satu brand, 26 Desember 2026

**Kata Denny:** "brand sekarang cuma ada 1 aja, yaitu Maryam Premium".

**Di layar:**
- Daftar akun tidak menanyakan brand lagi.
- Pilihan brand di menu Akun dihapus.

**Brand dibaca dari alamat:** bagian depan alamat dicocokkan dengan `brands.subdomain`, dan tambahan `-dev` diabaikan. Jadi `maryam.bynamed.com` dan `maryam-dev.bynamed.com` sama-sama membuka brand dengan subdomain `maryam`. Kalau subdomainnya tidak cocok, daftar akun ditolak dan yang sudah masuk melihat "Belum punya peran".

**Di Supabase dev:** subdomain Maryam Premium diganti dari `contoh-satu` ke `maryam`, dan brand contoh kedua diarsipkan. Tidak ada yang dihapus.

**Tidak berubah:** kolom `brand_id` dan aturan aksesnya. Dua brand contoh di `supabase/seed.sql` tetap ada, hanya untuk komputer lokal dan tes, karena tes keamanan antar brand membutuhkannya. Aplikasi yang jalan di komputer lokal mendaftarkan orang ke brand contoh pertama.
