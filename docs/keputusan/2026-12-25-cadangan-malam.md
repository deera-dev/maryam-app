# Cadangan malam, 25 Desember 2026

Menerapkan PRD 7.4.

**Keputusan Denny:** disimpan di Backblaze B2. Jadwalnya mati sampai akunnya siap, cara menyalakannya ada di `docs/runbook.md`.

**Kenapa:** gratis sampai 10 GB, daftarnya tanpa kartu, berkasnya bisa dikunci dari penghapusan tanpa biaya tambahan, dan perusahaannya terpisah dari Supabase dan Cloudflare. Harga dicek 25 Desember 2026.

**Pilihan lain:** Cloudflare R2, juga gratis sampai 10 GB, tapi perlu checkout dan satu akun dengan hosting aplikasinya.

**Alurnya, setiap malam sekitar 02.37 WIB (`.github/workflows/backup.yml`):**
1. Data dibaca dalam satu potret waktu, jadi tidak ada baris yang setengah jadi.
2. Hasilnya dikunci dengan satu kata sandi (GPG, AES-256) sebelum keluar dari mesin GitHub.
3. Berkas dikirim ke penyimpanan, lalu diunduh lagi.
4. Berkas unduhan itu dipulihkan ke database kosong. Jumlah baris dan sidik isi setiap tabel harus sama dengan aslinya.
5. Kalau satu langkah gagal, GitHub mengirim email ke pemilik jadwal.

Sidik isi tabel tidak bergantung pada urutan kolom. Urutannya bisa beda di database yang dulu pernah dipasangi migrasi dengan tangan, padahal isinya sama. Daftar migrasi dibaca sebelum dan sesudah datanya, bukan selama itu, supaya cadangan tidak menahan migrasi yang sedang dipasang. Kalau di tengah jalan ada migrasi baru, datanya dibaca ulang.

**Isinya:** semua tabel di `public` dan `private`, akun masuk (`auth.users`, `auth.identities`), dan berkas migrasi yang sudah terpasang di database itu. Jadi satu berkas cukup untuk membangun ulang tanpa repo.

**Yang tidak ikut:**
- Sesi masuk. Setelah dipulihkan, semua orang masuk lagi.
- Rahasia di Vault, Edge Function, dan pengaturan dashboard. Dipasang ulang mengikuti `docs/deploy.md`.

**Foto** (ditambahkan 26 Desember 2026): foto produk dan foto sampel WO, dan nanti semua berkas lain di Supabase Storage.
- Disimpan sekali per berkas di folder `photos/`, terkunci dengan kata sandi yang sama. Setiap malam hanya yang baru yang dikirim, karena foto tidak pernah ditimpa atau dihapus.
- Akun `backup_reader` tetap hanya bisa membaca. Ia meminta tiket satu jam dari database, lalu Edge Function `photo-links` menukarnya dengan alamat unduh sepuluh menit. Kunci S3 Supabase tidak dipakai, karena kunci itu juga bisa menghapus.
- Setiap malam satu foto acak dari penyimpanan dibuka lagi. Kalau kata sandi berkasnya pernah diganti, langkah ini gagal dan ketahuan.
- Pulihkan dengan `scripts/backup/restore-photos.sh`, setelah databasenya. Setiap PR yang mengubahnya mencoba simpan dan pulihkan dengan foto contoh.

**Pengaman:**
- Akun `backup_reader` hanya bisa membaca. Tidak bisa mengubah data, walau kuncinya bocor.
- Repo ini publik, jadi catatan jadwalnya tidak menulis jumlah baris atau isi error. Berkas cadangan tidak pernah jadi artifact.
- Rahasianya ada di environment GitHub `backup`. Ini satu-satunya tempat di GitHub yang menyimpan akses ke production, sesuai PRD 7.4, dan aksesnya hanya baca.
- Setiap PR yang mengubah tabel mencoba cadangan dan pulihkan dengan data contoh (`backup-check.yml`).

**Bukan memakai `supabase db dump`:** perintah itu butuh akun `postgres` yang bisa mengubah semua data. Di sini dipakai `pg_dump` dari image Postgres 17 yang versinya dikunci. Supabase CLI yang dikunci tetap dipakai untuk membangun database kosongnya.

**Batas yang perlu diingat:** GitHub mematikan jadwal di repo publik yang 60 hari tidak ada kegiatan, dan jadwal yang mati tidak mengirim email. Uji bulanan di runbook sekalian memastikan jadwalnya masih hidup.
