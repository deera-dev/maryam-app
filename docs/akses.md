# Akses

Daftar akun dan pemiliknya. Tanpa kata sandi, kunci, atau kode. Kata sandi disimpan di pengelola kata sandi milik om.

| Akun | Atas nama | Anggota dan peran | Kapan dibuat |
|---|---|---|---|
| Email usaha | Usaha om, nomor pemulihan milik om | Om | Minggu 1 |
| Domain | Sudah dibeli Denny | Denny | Minggu 1 |
| Supabase (2 organisasi: dev dan production) | Email usaha | Denny: administrator | Minggu 1, Pro sebelum hari dipakai |
| Cloudflare (DNS dan hosting) | Email usaha | Denny: administrator | Sebelum deploy pertama |
| GitHub | Akun Denny selama pembangunan, lalu organisasi usaha om | Denny: owner | Minggu 1, pindah saat serah terima |
| UptimeRobot | Email usaha | Denny | Sebelum hari dipakai |
| Resend (ringkasan error harian) | Email usaha | Denny | Minggu 1 |
| Backblaze B2 (cadangan malam) | Usaha om | Denny | Minggu 1 |
| Claude | Akun baru atas nama Denny, khusus proyek ini | Denny | Saat pindah |

Semua akun pemilik, admin, dan infrastruktur memakai verifikasi dua langkah.

## Tingkat di dalam aplikasi

| Tingkat | Siapa | Bedanya | Cara memberinya |
|---|---|---|---|
| Developer | Denny | Semua yang owner bisa, ditambah mengganti kata sandi orang lain | SQL, `docs/runbook.md` |
| Owner | Om | Semua brand, menyetujui dan membuatkan akun, izin khusus. Menyetujui staf yang lupa kata sandi, tapi tidak bisa mengisikan kata sandinya | SQL, `docs/runbook.md` |
| Admin | Dipilih owner | Mengatur peran dan toko staf di brand-nya | Layar Staf |
| Keuangan | Dipilih owner | Kas, tempo, dan laporan uang | Layar Staf |
| Peran lain | Dipilih owner atau admin | Sesuai perannya | Layar Staf |
