# Aplikasi Maryam

Sistem produksi, toko, dan keuangan gamis multi-brand. Brand pertama: Maryam. Spesifikasi lengkap di `docs/PRD.md`.

## Mulai setiap sesi
- Baca file ini, lalu `docs/fitur/<fitur>.md` yang dikerjakan.
- Satu sesi satu fitur, hasilnya satu PR ke `dev`.
- Keputusan baru langsung dicatat di `docs/keputusan/`.
- Tulis ke Denny dalam bahasa Indonesia sederhana.

## Perintah
- Jalankan lokal: `pnpm dev`
- Cek semua: `pnpm check` (tipe, Biome, tes, build)
- Tes: `pnpm test`, `pnpm test:db`, `pnpm test:api`, `pnpm test:e2e` (tiga yang terakhir butuh database lokal menyala)
- Gladi resik production di database lokal kosong: `pnpm test:production` (mengosongkan database lokal)
- Database lokal: `pnpm db:start`, ulang dari awal: `pnpm db:reset` (butuh Docker)
- Deploy: otomatis dari branch `dev` dan `main`, lihat `docs/deploy.md`
- Tipe database: `pnpm db:types`
- Migrasi baru: `pnpm supabase migration new <name>`
- Salinan Doubleco: `pnpm dev:doubleco`, `pnpm test:doubleco`

## Peta folder
- `src/app` router, layout, menu per peran
- `src/brand` baca subdomain, muat pengaturan brand
- `src/features/<feature>` satu folder per fitur, nama Inggris sesuai `docs/glossary.md`. Fitur tidak saling impor.
- `src/shared` komponen, format, helper PDF dan Excel, `messages.ts`
- `src/lib` klien Supabase, tipe hasil generate
- `supabase/migrations` `supabase/functions` `supabase/tests` `supabase/seed.sql` `supabase/production` (isi awal production)
- `tests/e2e` Playwright
- `doubleco` salinan tampilan Doubleco untuk uji coba, hanya di dev: `docs/keputusan/2026-12-26-salinan-doubleco.md`

## Multi-brand
- Semua tabel usaha wajib `brand_id NOT NULL` + RLS + indeks `brand_id` + `created_at`, `created_by`.
- Tabel baru tertutup. Buka dengan `grant` per kolom di migrasi yang sama, kebijakan RLS memakai fungsi di skema `private`.
- Tidak ada nama brand di kode. Beda perilaku lewat pengaturan atau saklar fitur di tabel brand.
- Subdomain hanya memilih brand. Keamanan dari RLS.
- Nomor dokumen dan kode model unik per brand. Ukuran dibaca dari tabel `sizes`.
- Fitur baru dites dengan dua brand contoh.

## Data
- Stok, kas, kasbon: buku mutasi. Saldo dihitung, tidak diubah tangan.
- Satu kejadian usaha = satu RPC dalam satu transaksi. Simpan `source_type`, `source_id`.
- Uang `bigint` rupiah. Yard `numeric(12,2)`. Waktu `timestamptz`, tampil WIB.
- Master dihapus = arsip. Transaksi dibatalkan dengan alasan, tidak dihapus.

## Bahasa
- Semua yang teknis bahasa Inggris: folder, file, variabel, fungsi, tes, tabel, kolom, RPC, nilai status, nama cek CI.
- Bahasa Indonesia hanya untuk teks yang dilihat pemakai dan isi `docs/`.
- Satu istilah usaha punya satu nama Inggris di `docs/glossary.md`. Istilah baru ditambahkan di sana dulu, baru dipakai di kode.
- Kunci di `messages.ts` bahasa Inggris, isinya bahasa Indonesia.
- Tabel: snake_case dan jamak (`sale_items`). Kolom: snake_case dan tunggal. RPC: kata kerja di depan (`record_sale`).

## Kode
- Semua logika dan rumus di database. Frontend ambil data, tampilkan, validasi ringan.
- Edge Functions hanya untuk kunci rahasia dan layanan luar.
- Setiap data yang bisa dibuat wajib CRUD lengkap. Setiap daftar wajib cari, filter, dan urutkan (PRD 4.16).
- Setiap halaman dan data baru wajib bisa ditemukan di Cari: `docs/keputusan/2026-12-25-pencarian-utama.md`.
- Cari, filter, urutkan, dan halaman berjalan di database dengan indeks, bukan di browser.
- Hapus master = arsip. Transaksi uang, stok, kasbon = batal dengan alasan.
- TypeScript strict, tanpa `any`. Tipe database digenerate.
- Satu file satu tugas, maksimal 200 baris. Kecuali `messages.ts`, tipe hasil generate, dan migrasi.
- Pakai ulang yang sudah ada.
- Tanpa komentar di kode. Tanpa `console.log` dan kode mati.
- Warna hanya lewat token tema.

## Skill yang dipakai
- Isinya di `.claude/skills` dan `.claude/agents`. Sumber, perubahan, dan yang belum dipasang: `docs/keputusan/2026-12-25-skill-di-repo.md`.
- Matt Pocock skills: `tdd`, `domain-modeling`, `codebase-design`, `diagnosing-bugs`, `pocock-code-review`. Skill issue tracker tidak dipakai.
- `code-simplifier` setelah menulis kode, tanpa mengubah fungsi.
- Desain: lihat bagian Desain.

## Database
- Perubahan skema hanya lewat `supabase/migrations`.
- Migrasi yang sudah jalan tidak diedit.
- Urutan: dev, cadangan, production.
- Dev: merge dulu, migrasi dan Edge Function terpasang sendiri. Jangan dipasang dengan tangan. Aturannya di `docs/deploy.md` bagian Database dev. Tidak pernah untuk production.
- Hapus atau ganti nama kolom dalam dua tahap.
- Setelah migrasi, generate ulang tipe dan commit.

## Tes
- Hitungan dan RPC ditulis dengan `tdd`: tes dulu, lalu kode.
- Setiap fitur: tes hitungan, tes tampilan, tes alur, di PR yang sama.
- Cakupan minimal 80%.
- Setiap tabel baru: tes RLS brand lain dan peran tanpa izin, plus tes trigger riwayat.
- Setiap bug diperbaiki bersama tesnya.
- Tes tampilan cari elemen lewat label.
- Setiap halaman baru masuk ke tes tanpa geser ke samping.

## Keamanan
- RLS default menolak, dites di setiap PR.
- Kolom modal, HPP, upah, gaji hanya dikirim ke yang berhak, lewat view atau fungsi.
- `service_role` hanya di Edge Functions dan GitHub Actions.
- Dilarang SQL dari teks. Kalau terpaksa, `format()` dengan `%L` dan `%I`.
- `security definer` wajib `set search_path` dan cek peran.
- Dilarang `dangerouslySetInnerHTML`.
- Zod di form, constraint di database.
- Rahasia tidak pernah di repo.

## Riwayat
- Setiap tabel usaha wajib trigger ke `audit_log`: aksi, kolom berubah (lama dan baru), staf, waktu, perangkat, alasan, pemberi izin.
- Tabel baru dipasangi trigger `private.write_audit_log()` di migrasi yang sama, dan diberi baris di `private.history_tables` serta kalimatnya di `src/app/history/`.
- `audit_log` hanya insert. Tanpa kebijakan update atau delete.
- Setiap detail punya tab Riwayat dalam kalimat biasa. Kolom rahasia disembunyikan untuk yang tidak berhak.
- Draf ikut dicatat per sesi mengisi. Kata sandi dan kode tidak dicatat.
- Data asli usaha tidak boleh masuk repo, seed, tes, atau contoh.

## Kerja cepat
- Patokan semua layar: memudahkan dan mempercepat pekerjaan. Makin sedikit langkah dan ketikan, makin bagus. Tujuh aturannya di `docs/tampilan-dan-teks.md` bagian Kerja cepat.
- PR layar baru menyebut jumlah tekan dan ketik dari menu sampai tersimpan, juga untuk catatan berikutnya.

## Desain
- Ikuti `.interface-design/system.md` dan `docs/tampilan-dan-teks.md`.
- Sebelum PR yang mengubah tampilan: Impeccable (critique, audit, polish) dan web-design-guidelines.
- Hindari tampilan generik dan pola buatan AI.

## Teks di layar
- Semua teks di `src/shared/messages.ts`, istilah sesuai `docs/glossary.md`.
- Satu kata kerja per tombol: Simpan, Kirim, Bayar, Batal.
- Dilarang: "Berhasil!", "Mohon maaf", "Silakan", emoji, tanda seru.
- Jangan pernah menulis "kasir offline" atau menjanjikan jalan tanpa internet.
- Pesan error: bahasa Indonesia sangat sederhana, apa yang terjadi + apa yang dilakukan, tanpa kode atau istilah teknis. Contoh: "Stok standar tinggal 3. Kurangi jumlahnya."
- Error database dan jaringan diubah ke kalimat biasa di satu tempat. Detail teknis hanya ke `error_logs`.
- Isian tidak hilang saat error. Kalau belum tersimpan, bilang belum tersimpan.

## Tanpa geser ke samping
- Tidak ada scroll horizontal di halaman mana pun, mulai dari lebar 360 px.
- Di HP: tabel jadi kartu bertumpuk, chip dan tombol pilihan turun baris, isian per ukuran dan warna ke bawah.
- Tes Playwright 360 px dan 390 px: `scrollWidth` tidak boleh lebih dari lebar layar.

## Tombol kembali di HP
- Tidak menutup aplikasi. Urutannya: tutup modal, lembar, atau filter dulu, lalu ke halaman sebelumnya.
- Modal, lembar, dan panel menambah satu langkah riwayat saat dibuka, dan membuangnya saat ditutup.
- Beranda tetap terbuka. Formulir yang ditinggal jadi draf. Tautan langsung punya halaman induk.
- Tes Playwright tombol kembali wajib lolos.

## Draf
- Setiap formulir simpan draf otomatis. Buka lagi = lanjut draf, ada tombol Mulai baru.
- Draf tidak pernah mengubah stok, kas, kasbon, HPP, laporan, atau nomor dokumen.
- Draf di tabel `form_drafts`, bisa dibuka staf yang perannya boleh membuka fitur itu. Kolom rahasia ikut izin. Tidak ada draf di localStorage.
- Satu orang mengisi dalam satu waktu: tanda "Sedang diisi oleh" dan tombol Ambil alih.
- Tanpa kata sandi di draf. Satu komponen draf dipakai ulang di semua formulir.
- Formulir baru didaftarkan di `private.draft_forms` (peran dan isian rahasia). Fungsi simpannya memanggil `private.finish_draft()` di transaksi yang sama.

## Loading
- Daftar dan halaman: skeleton. Tombol: putaran kecil di dalam tombol. Pindah halaman: garis tipis di atas.
- Tata letak tidak meloncat. Indikator muncul setelah sekitar 300 ms.
- Tombol yang memproses: putaran kecil di dalam tombol, tidak bisa ditekan dua kali.
- Data yang pernah dibuka tampil dari cache, lalu diperbarui.
- Pola lengkap di `docs/tampilan-dan-teks.md`.

## Library
- Boleh kalau sangat membantu: populer, terawat, lisensi jelas, ukuran wajar. Catat alasannya di `docs/keputusan/`.

## Git dan rilis
- Branch: `main` (production), `dev`, `feat/<name>`, `fix/<name>`, `docs/<name>`. Judul commit dan PR bahasa Inggris, isi PR bahasa Indonesia untuk Denny.
- `dev` memakai Supabase `maryam-app-dev`, `main` memakai `maryam-app-prod`. Setelan production tidak pernah dipasang di `dev` atau CI, kecuali kunci pemasang di environment GitHub `production` yang baru terbuka setelah Denny menekan Approve (keputusan Denny, 26 Des 2026). Merge `dev` ke `main` hanya oleh Denny.
- Merge hanya kalau tipe, lint, tes, tes RLS, build lolos. Squash merge.
- Rilis ke main di luar jam sibuk toko, catat di `CHANGELOG.md`.
- Setiap PR memperbarui docs kalau alur atau tabel berubah.

## Butuh persetujuan Denny
- Migrasi ke production hanya lewat tombol **Production install**. Kuncinya dimasukkan dan Approve-nya ditekan Denny sendiri, tidak pernah oleh Claude.
- Merge ke main, perubahan pengaturan akun, menyentuh data production.
