# Fitur: Akun staf, pengaturan brand, dan cadangan data

Diambil dari `docs/PRD.md` bagian 4.1. Kalau alur atau tabel berubah, perbarui file ini dan PRD di PR yang sama.

Aturan umum semua modul ada di PRD bagian 4 (CRUD lengkap, cari, filter, urutkan, arsip, batal dengan alasan, satu kejadian satu RPC). Tanda [Default], [Saran], dan [Menunggu om] artinya sama dengan di PRD.

Dipakai: semua staf. Dibangun di minggu 1.

Alur:
1. Staf daftar dengan nama pengguna dan kata sandi, atau owner membuatkan akunnya.
2. Yang daftar sendiri muncul di daftar "Menunggu" owner: "2 staf baru minta akses".
3. Owner memilih peran, dan izin khusus kalau perlu, lalu Setujui.
4. Staf masuk dan langsung melihat beranda perannya. Kasir langsung masuk ke layar kasir.
5. Pertama kali masuk dengan akun asli, panduan singkat 3 sampai 5 langkah menunjukkan tombol peran itu.

Sudah dibuat: daftar, masuk, menunggu disetujui, dan keluar sendiri (`docs/keputusan/2026-12-25-daftar-dan-masuk.md`). Tidak ada pilihan brand di layar (`docs/keputusan/2026-12-26-satu-brand.md`). Akun cukup dengan nama pengguna (`docs/keputusan/2026-12-25-akun-nama-pengguna.md`) dan kata sandi (`docs/keputusan/2026-12-25-kata-sandi-saja.md`). Di server: Edge Function `sign-up`, `sign-in`, `create-staff`, `set-staff-password`, `change-password`, `forgot-password`. Kata sandi sementara dari owner wajib diganti saat pertama masuk (`docs/keputusan/2026-12-25-kata-sandi-milik-staf.md`). Yang lupa kata sandi meminta dari layar masuk, owner atau developer menyetujui di Staf (`docs/keputusan/2026-12-25-lupa-kata-sandi.md`). Kodenya di `src/features/accounts/`. Kata sandi yang mudah ditebak ditolak (`docs/keputusan/2026-12-29-kata-sandi-mudah-ditebak.md`).

Formulir pengaturan brand dan profil, dengan draf otomatis: `docs/keputusan/2026-12-25-formulir-dan-draf.md`. Kodenya di `src/features/brand-settings/` dan `src/shared/drafts/`.

Beranda dan menu per peran: `docs/keputusan/2026-12-25-beranda-dan-menu.md`. Kodenya di `src/app/navigation/`.

Layar Staf: `src/features/staff/`, daftar, detail, setujui, peran, toko, izin khusus, tutup dan buka lagi akun, buat akun, ganti kata sandi (hanya developer, `docs/keputusan/2026-12-25-tingkat-developer.md`), dan tab Riwayat. Aturannya di `docs/keputusan/2026-12-25-staf-daftar-dan-riwayat.md`.

Layar Pengaturan: `src/features/brand-settings/`, isinya Pengaturan brand, Lokasi, dan Ukuran. Aturannya di `docs/keputusan/2026-12-25-lokasi-dan-ukuran.md`.

Isi lain:
- Pengaturan brand: nama, logo, warna utama, subdomain, alamat, nomor WhatsApp, catatan kaki dokumen, daftar ukuran dan urutannya, awalan nomor dokumen, kategori uang, fitur aktif, jam dan isi notifikasi harian.
- Lokasi: gudang bahan, gudang barang jadi, toko.
- Menu Akun: edit profil, ganti kata sandi, Teks besar, tema (Ikut HP, Terang, Gelap), Panduan, putar ulang petunjuk, Laporkan masalah, keluar.
- Cadangan data harian otomatis (lihat bagian 7.4).
- Riwayat lengkap semua perubahan dengan pelaku, waktu, dan pemberi izin (PRD 4.17). Daftar gabungannya di Pengaturan, Riwayat (`src/app/history/`), hanya owner. Aturannya di `docs/keputusan/2026-12-26-riwayat-gabungan.md`.

Riwayat: setiap perubahan di modul ini tercatat lengkap (sebelum dan sesudah, siapa, kapan, alasan, pemberi izin) dan tampil di tab Riwayat halaman detail (PRD 4.17).

Daftar (cari, filter, urutkan; aturan Denny 24 Des 2026, semua berjalan di database):
- **Staf:** cari nama, username. Filter peran, status (aktif, menunggu, arsip), toko. Urutkan nama, tanggal daftar.
- **Lupa kata sandi:** cari nama, username. Filter status, bawaannya hanya yang menunggu. Urutkan terbaru, terlama.
- **Riwayat semua data:** cari nama staf, nomor dokumen, kode model. Filter siapa, jenis perubahan, bagian, tanggal, pemberi izin. Urutkan terbaru, terlama.

Selesai kalau:
- Staf baru tidak bisa membuka data apa pun sebelum disetujui (dites di database).
- Staf brand A tidak bisa membaca atau menulis data brand B (dites).
- Kasir yang membuka alamat lain tetap tidak bisa melihat gaji (dites).
- Beranda tampil sesuai peran di HP, tablet, dan laptop.
