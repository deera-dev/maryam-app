# Draf di database, 25 Desember 2026

Menerapkan aturan Denny 24 Desember (`2026-12-24-draf-otomatis.md`).

**Cara kerjanya:**
- Tabel `form_drafts` tertutup dari aplikasi. Semua lewat fungsi `open_draft`, `start_draft`, `save_draft`, `leave_draft`, `discard_draft`, dan `list_drafts`, supaya kolom rahasia tidak pernah ikut terkirim.
- **Formulir didaftarkan di `private.draft_forms`:** peran yang boleh membuka, apakah pribadi, dan isian mana yang rahasia beserta izinnya, misal `{"unit_cost": "view_cost"}`. Owner dan admin brand selalu boleh. Formulir baru menambah satu baris di migrasinya.
- Isian rahasia harus berada di tingkat paling atas isi draf, bukan di dalam daftar.
- Orang tanpa izin tidak menerima isian rahasia, dan isian itu tidak ikut terhapus saat dia menyimpan.
- **Satu orang mengisi dalam satu waktu.** Setiap formulir yang dibuka memegang satu kunci (`editing_key`). Simpanan dengan kunci lama ditolak, jadi dua orang tidak bisa saling menimpa. Kunci bebas lagi setelah 2 menit tanpa kabar.
- Orang yang sama bisa pindah perangkat tanpa menunggu. Perangkat yang ditinggal jadi hanya bisa melihat.
- **Data yang sudah ada punya satu draf bersama.** Untuk data baru, setiap orang mulai dengan formulirnya sendiri dan draf orang lain dilanjutkan dari daftar draf. Kalau tidak begitu, dua kasir tidak bisa mencatat penjualan bersamaan.
- Draf profil hanya bisa dibuka orangnya sendiri.
- Draf 14 hari tanpa disentuh dihapus saat ada yang membuka draf brand itu. Tidak perlu tugas terjadwal.

**Untuk fungsi simpan berikutnya:** panggil `private.finish_draft(draft_id, editing_key)` di transaksi yang sama. Fungsi ini menghapus drafnya, dan menolak simpan kalau drafnya sudah diambil alih (`DR001`) atau sudah disimpan orang lain (`DR002`).

**Riwayat:** trigger `private.write_draft_log()` mencatat perubahan isian sekali per orang per sesi mengisi, atas nama orang yang mengetik. Yang dicatat: dimulai, dilanjutkan, diambil alih, dan berakhir dengan alasan `saved`, `discarded`, atau `expired`. Isian rahasia di riwayat draf memakai nama isiannya, jadi layar Riwayat untuk selain owner wajib menyembunyikannya.

**Pilihan lain:** draf langsung lewat kebijakan RLS di tabel. Tidak dipakai, karena RLS menyaring baris, bukan isian di dalam draf.
