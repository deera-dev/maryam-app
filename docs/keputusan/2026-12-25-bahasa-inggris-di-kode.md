# Kode dan database bahasa Inggris, 25 Desember 2026

**Keputusan Denny:** semua yang teknis memakai bahasa Inggris dan mengikuti kebiasaan umum, termasuk database. Bahasa Indonesia hanya untuk yang bukan teknis, seperti teks yang dilihat pemakai. Dokumen boleh tetap bahasa Indonesia.

**Kenapa:** supaya orang lain yang melanjutkan kode tidak bingung.

**Yang bahasa Inggris:** nama folder dan file kode, variabel, fungsi, komponen, tes, tabel, kolom, view, RPC, nilai status, nama cek CI, branch baru, judul commit, dan judul PR.

**Yang tetap bahasa Indonesia:** teks layar, pesan error untuk staf, PDF, Excel, struk, notifikasi, isi data, `docs/`, dan isi PR yang dibaca Denny.

**Caranya:**
- Teks layar tetap di satu file, `src/shared/messages.ts`. Kuncinya bahasa Inggris, isinya bahasa Indonesia.
- Istilah usaha yang tidak punya padanan jelas, seperti kasbon, setor, dan seri, punya satu nama Inggris di `docs/glossary.md`.
- Nama tabel di `docs/model-data.md` sudah diganti semua. Belum ada migrasi, jadi tidak ada data yang perlu dipindah.

**Yang digantikan:** aturan lama di PRD 5 dan `docs/model-data.md`, yaitu nama tabel memakai istilah usaha bahasa Indonesia.
