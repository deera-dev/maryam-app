# Siap production, 26 Desember 2026

Persiapan server production. Belum ada yang dijalankan di production. Urutan menyalakannya di `docs/deploy.md`, bagian **Menyalakan production**.

## Hasil gladi resik

Di database lokal yang benar-benar kosong:

| Yang dicoba | Hasil |
|---|---|
| Semua migrasi dari nol | Jalan, tanpa meninggalkan data usaha |
| Isi awal brand (`supabase/production/first-data.sql`) | Jalan, dan menolak dijalankan dua kali |
| Akun developer, owner, dan staf pertama lewat Edge Function | Jalan |
| Memindahkan data Doubleco sungguhan ke brand yang baru diisi | Tidak ada masalah, sekitar 1,5 detik |
| Membuka 68 daftar dan ringkasan setelah data itu masuk | Semuanya terbuka, yang paling lambat 27 milidetik |
| Cadangan lalu dipulihkan | 108 tabel sama persis |
| Foto disimpan lalu dipulihkan ke proyek lain | Sama persis |

Gladi resiknya sekarang bagian dari pemeriksaan setiap PR (`pnpm test:production`), kecuali data Doubleco, karena data asli tidak boleh masuk repo.

Yang ketemu dan sudah dibetulkan:
- Cadangan malam gagal di pemeriksaannya, karena urutan kolom di dev beda dari hasil bangun ulang.
- Cadangan menahan daftar migrasi, jadi migrasi yang sedang dipasang ke dev bisa gagal.
- Foto belum ikut dicadangkan.
- Pindahan Doubleco dibatasi 8 detik oleh Supabase. Di server yang lebih lambat dari komputer percobaan itu bisa kurang, jadi sekarang 60 detik.
- Celah antarperan, lihat `2026-12-26-celah-antarperan.md`.

Yang belum bisa dicoba tanpa production: memasang ke Supabase prod itu sendiri, Worker `maryam-app-prod`, dan alamatnya.

## Yang masih kurang sebelum hari dipakai

- Stok awal bahan dan alat, dan sisa utang ke supplier: sudah ada tempat mengisinya sejak hari yang sama, lihat `2026-12-26-saldo-awal-bahan-alat-utang.md`.
- Percobaan oleh staf asli, di HP dan printer asli.

## Cara memasang migrasi ke production

Dev memasang migrasinya sendiri setelah merge. Production tidak pernah begitu.

| | 1. Tombol di GitHub (dipilih) | 2. Dari komputer Denny |
|---|---|---|
| Jalannya | Denny menekan **Run workflow**. Cadangan dibuat dulu, daftar migrasi yang akan dipasang tampil, lalu berhenti sampai Denny menekan **Approve** | Denny menjalankan skrip di komputernya, membaca daftarnya, lalu memasang |
| Kunci | Satu kunci Supabase yang hanya berlaku untuk proyek production, di environment GitHub yang hanya terbuka setelah Denny menyetujui | Kunci yang sama, ditempel tiap kali dan tidak disimpan di mana pun |
| Yang disiapkan | Sekali di GitHub, sekitar 10 menit. Sesudahnya bisa dari HP | Git, Node, dan pnpm di komputer Denny |
| Kelemahannya | Ada kunci production di GitHub, di luar kunci cadangan yang hanya bisa membaca | Tidak bisa dari HP, dan cadangannya harus diingat sendiri |

**Denny memilih nomor 1, 26 Desember 2026**, karena cadangan dan daftarnya tidak bisa terlewat. Aturan di `CLAUDE.md` bahwa setelan production tidak dipasang di CI dilonggarkan untuk satu tempat ini saja. Cara menyiapkannya di `docs/deploy.md`, **Tombol Production install**. Langkah memasangnya dicoba di setiap PR dengan database lokal (`scripts/production/try-install.sh`), tapi belum pernah ke Supabase prod.

Tidak dipakai: menyambungkan branch `main` ke Supabase seperti dev, karena migrasinya jalan tanpa persetujuan. Juga tidak lewat konektor Claude, karena nomor versinya harus dibetulkan dengan tangan satu per satu.

## Pilihan lain, disetujui Denny 26 Desember 2026

| Pilihan | Yang berlaku |
|---|---|
| Admin bisa memberi peran keuangan dan admin ke orang lain, jadi orang itu melihat uang | Hanya owner yang memberi dua peran itu. Admin masih bisa mencabutnya, seperti juga menutup akunnya |
| Admin bisa membuka lagi akun yang ditutup | Hanya owner |
| Orang keuangan yang punya izin Lihat gaji bisa mengubah dan membayar gajinya sendiri | Gaji, bonus, denda, dan kasbon sendiri tidak bisa diurus sendiri, kecuali owner |
| Orang keuangan tanpa izin Lihat gaji bisa menghitung total gaji dari selisih saldo | Dibiarkan. Menyembunyikan saldonya membuat kas tidak bisa dicocokkan |
| Dev ikut membayar sekitar $10 sebulan setelah organisasinya naik ke Pro | Production yang pindah ke organisasi sendiri, bukan dev. Belum dipindah |

Kenapa production yang pindah: biayanya sama, $25 sebulan, dan production masih kosong. Supabase menolak memindahkan proyek yang tersambung ke GitHub, jadi kalau dev yang pindah, sambungannya harus diputus lalu dipasang lagi, dan selama itu migrasi yang di-merge tidak terpasang. Caranya di `docs/deploy.md`, **Organisasi production**.

Akibatnya konektor Claude kemungkinan tidak menjangkau production lagi, jadi SQL di langkah menyalakan production dijalankan Denny sendiri.
