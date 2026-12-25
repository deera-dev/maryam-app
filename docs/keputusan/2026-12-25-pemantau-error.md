# Pemantau error, 25 Desember 2026

Menerapkan PRD 7.5. Keputusan Denny adalah "buatan sendiri", rinciannya di bawah adalah **[Default]**.

**Tabel `private.error_logs`:**
- Satu baris per pesan, layar, dan asal (`app` atau `edge_function`). Error yang sama menambah `occurrences` dan `last_seen_at`. Staf, brand, perangkat, dan versi yang tersimpan adalah yang terakhir mengalaminya.
- Ada di skema `private`, jadi tidak bisa dibaca dari aplikasi. Denny membukanya lewat dashboard Supabase.
- Diisi hanya lewat `record_error()`. Yang belum masuk tidak bisa mengirim, supaya orang luar tidak bisa memenuhi tabelnya. Error sebelum masuk disimpan di HP dan dikirim setelah ada yang masuk.
- Paling banyak 20 error per menit per orang. Lebihnya dibuang.

**Tanpa data pribadi, dibersihkan di database:** email, id, nomor panjang, kunci, isi tanda kutip, nilai kolom, dan ujung alamat (`?` dan `#`) diganti tanda. Dari stack hanya lokasi di kode yang disimpan. Nama orang yang ditulis tanpa tanda kutip di pesan error tidak bisa dikenali, jadi kode kita tidak boleh menaruh isi data di pesan error.

**Di aplikasi (`src/shared/error-log/`):**
- Yang ditangkap: error yang tidak tertangani, layar yang gagal tampil, dan permintaan data yang gagal.
- Yang tidak dicatat: error yang sudah punya kalimat sendiri di `error-messages.ts`, misal kata sandi salah atau internet putus.
- Kalau gagal terkirim, paling banyak 20 jenis error menunggu di HP.

**Mencari lokasi error di kode:** versi aplikasi memuat kode commit, misal `0.1.0+a1b2c3d`. Source map tidak ikut dipasang di alamat aplikasi. Kalau perlu, buat sendiri dari commit itu dengan variabel build yang sama: `pnpm build --sourcemap hidden`.

**Ringkasan harian lewat email, setiap 07.00 WIB:**
- Jadwalnya di database (`pg_cron`). Database memanggil Edge Function `daily-summary`, lalu fungsi itu yang mengirim email lewat Resend.
- Isinya error baru, error lama yang masih terjadi, dan jumlah laporan masalah baru. Isi laporannya tidak ikut dikirim. Kalau tidak ada apa-apa, tidak ada email.
- Error baru ditandai sudah dikirim setelah emailnya diterima layanan. Kalau gagal, dicoba lagi besok dan tidak ada yang hilang.
- Error yang 90 hari tidak muncul lagi dihapus.
- Cara memasangnya di `docs/runbook.md`.

**Pilihan lain:** layanan jadi seperti Sentry. Tidak dipakai, sesuai keputusan Denny.
