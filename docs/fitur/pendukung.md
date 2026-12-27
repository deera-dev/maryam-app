# Fitur: Fitur pendukung lintas modul

Diambil dari `docs/PRD.md` bagian 4.15. Kalau alur atau tabel berubah, perbarui file ini dan PRD di PR yang sama.

Aturan umum semua modul ada di PRD bagian 4 (CRUD lengkap, cari, filter, urutkan, arsip, batal dengan alasan, satu kejadian satu RPC). Tanda [Default], [Saran], dan [Menunggu om] artinya sama dengan di PRD.

- **Daftar "Menunggu"** di beranda semua peran: pekerjaan yang menunggu orang itu, misal "3 potongan belum disetor", "2 staf baru minta akses". Sekali tekan langsung ke layarnya. Aturan apa yang dianggap menunggu dihitung di database.
- **Laporan masalah**: tombol "Laporkan masalah" di menu Akun mencatat laporan beserta layar, brand, versi aplikasi, dan error terakhir. Laporan dari grup WhatsApp dan dari PJ harian dicatat ke daftar yang sama oleh PJ atau Denny, dengan tanda sumbernya. Status Baru, Dikerjakan, Selesai, memakai warna status yang sama dengan seluruh aplikasi. Pelapor dapat notifikasi saat laporannya selesai. Laporan bulanan ke om diambil dari daftar ini.
  Sudah dibuat: tombolnya di menu Akun, daftarnya di Pengaturan > Laporan masalah, catatan dari WhatsApp dan PJ harian, statusnya, dan notifikasi ke pelapor (`docs/keputusan/2026-12-26-laporan-masalah.md`). Yang tercatat adalah layar terakhir sebelum membuka Akun.
- **Impor data awal** dari template Excel (lihat 10.2).
- **Panduan pertama kali** per peran, 3 sampai 5 tugas harian di Beranda, bisa diputar ulang dari menu Akun. Tiap tugas membuka halamannya di **Panduan**: langkah, gambar layar, dan tanya jawab, untuk semua fitur tiap peran, bisa dicari dan dicetak (`docs/keputusan/2026-12-27-panduan-staf.md`).
- **Pemantau error buatan sendiri** (lihat 7.5).

Notifikasi dan tautan langsung: halaman yang dibuka dari notifikasi bel atau notifikasi HP selalu punya halaman induk di riwayat, supaya tombol kembali tidak menutup aplikasi.

Draf: semua formulir menyimpan draf otomatis. Draf bisa dilihat dan dilanjutkan staf lain yang berhak, satu orang mengisi dalam satu waktu, dan semua perubahan draf tercatat di riwayat. Draf bukan transaksi. Rinciannya di `docs/tampilan-dan-teks.md`.

Riwayat: setiap perubahan di modul ini tercatat lengkap (sebelum dan sesudah, siapa, kapan, alasan, pemberi izin) dan tampil di tab Riwayat halaman detail (PRD 4.17).

Daftar (cari, filter, urutkan; aturan Denny 24 Des 2026, semua berjalan di database):
- **Menunggu:** cari judul pekerjaan. Filter jenis pekerjaan. Urutkan paling lama menunggu.
- **Laporan masalah:** cari isi laporan, nama pelapor. Filter sumber (aplikasi, WhatsApp, PJ harian), status (Baru, Dikerjakan, Selesai), tanggal. Urutkan terbaru atau terlama.
- **Draf:** cari nama formulir, isi singkat, nama staf. Filter jenis formulir, milik saya atau semua, yang terakhir mengisi. Urutkan terakhir diubah.
- **Notifikasi:** cari nama, catatan, atau kalimatnya. Filter sudah dibaca atau belum, dan jenisnya. Urutkan terbaru atau terlama.

