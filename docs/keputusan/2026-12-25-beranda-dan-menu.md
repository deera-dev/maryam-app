# Beranda dan menu per peran, 25 Desember 2026

Menerapkan bagian 3.2 PRD dan bagian Navigasi dan Beranda di `docs/tampilan-dan-teks.md`.

**Brand yang sedang dibuka:**
- `my_brands()` membalas brand yang boleh dibuka staf, beserta perannya di situ. Brand yang diarsip tidak ikut.
- Di alamat milik satu brand, brand itu yang dipakai. Di alamat dev dan komputer lokal, staf yang punya beberapa brand memilihnya di layar Akun, dan pilihannya diingat di perangkat itu.
- Staf aktif yang belum punya peran di brand itu melihat "Belum punya peran", bukan beranda kosong.

**Beranda:**
- Tombol tugas mengikuti contoh di PRD 3.2. Staf dengan beberapa peran melihat gabungannya, tanpa dobel. Kalau om mengoreksi daftarnya, cukup ubah `src/app/navigation/tasks.ts`.
- "Menunggu" dihitung oleh `my_waiting_work()`. Sekarang isinya baru staf yang minta akses. Setiap modul menambah jenisnya sendiri di fungsi itu.
- Tombol yang disembunyikan bukan pengaman. Yang menjaga data tetap aturan di database.

**Diganti oleh `2026-12-25-sepuluh-menu.md`:** tugas yang belum jadi sekarang disembunyikan, dan susunan menunya sepuluh bagian. Bagian di bawah ini tinggal sebagai catatan.

**[Default]** Tugas yang layarnya belum dibuat tetap tampil dan membuka "Bagian ini masih dibuat", supaya susunan beranda bisa dinilai dari sekarang. Sebelum hari dipakai, tidak boleh ada yang tersisa.

**Belum dibuat:** angka ringkasan untuk owner, dan kasir yang langsung masuk ke layar kasir. Keduanya menunggu modulnya.
