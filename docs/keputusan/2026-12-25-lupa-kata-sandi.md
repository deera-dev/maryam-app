# Lupa kata sandi lewat permintaan, 25 Desember 2026

**Kata Denny:** "buat yang lupa pasword, bikin halaman aja, jadi disana dia request, nah nanti di halaman developer dan owner bakal ada request yang bisa di accept", dan "usernya ga perlu tau developer yang ganti".

**Alurnya:**
1. Di layar masuk, orangnya membuka "Lupa kata sandi?", mengisi nama pengguna, lalu mendapat kode 4 angka.
2. Permintaannya muncul di "Menunggu" owner dan developer. Penyetuju menghubungi orangnya, mengetik kode yang disebutkan, lalu Setujui atau Tolak.
3. HP yang tadi meminta membuka isian kata sandi baru. Orangnya membuat sendiri, jadi owner tidak tahu kata sandinya, lalu langsung masuk. Perangkat lain yang memakai akun itu keluar paling lama 1 jam kemudian.

**Siapa menyetujui siapa:** owner untuk staf di perusahaannya. Developer untuk staf dan owner. Admin tidak melihat daftarnya. Tidak ada yang bisa menyetujui permintaannya sendiri. Akun developer tidak dilayani di sini, sama seperti di `2026-12-25-tingkat-developer.md`, caranya di runbook.

**Kenapa kodenya diketik, bukan ditampilkan:** siapa pun bisa mengetik nama pengguna orang lain. Kalau penyetuju cukup menekan Setujui, satu tekan yang keliru menyerahkan akun ke orang asing. Dengan kode yang harus diketik, penyetuju tidak bisa lanjut tanpa bicara dulu dengan orangnya. Kalau ada dua permintaan untuk satu akun, kodenya pasti beda, dan kodenya yang menentukan HP mana yang disetujui. Permintaan lainnya langsung gugur.

**Yang dilihat orangnya:** tidak ada tulisan soal developer. Setelah disetujui tertulis "Permintaanmu sudah disetujui". Riwayat staf tetap mencatat siapa yang menyetujui, dan hanya terlihat di halaman Staf.

**[Default] Batas waktu:** permintaan berlaku 24 jam. Setelah disetujui, kata sandinya harus dibuat dalam 1 jam, sekali pakai. Persetujuan bisa dibatalkan selama belum dipakai, lewat filter Disetujui. Orang yang meminta beberapa kali tampil satu baris, dan Tolak menolak semuanya.

**[Default] Batas percobaan:** per jam, 5 permintaan untuk satu nama pengguna dari satu alamat internet, 20 dari satu alamat, dan 60 untuk satu nama pengguna dari semua alamat. Batas terakhir longgar, supaya orang iseng tidak mudah menghalangi pemilik akunnya. Nama pengguna yang tidak ada mendapat jawaban, kode, dan batas yang sama, jadi halaman ini tidak bisa dipakai mencari nama pengguna.

**Di database:**
- `private.password_requests`: satu baris per permintaan dari akun yang ada, tercatat di riwayat stafnya.
- `private.password_request_tickets`: pasangan HP dan kode. Token HP hanya disimpan sidik SHA-256-nya. Nama pengguna yang tidak ada juga dapat baris di sini, tanpa permintaan. Dihapus setelah 2 hari. Token dan kode tidak masuk riwayat.
- Layar orangnya lewat Edge Function `forgot-password` dengan langkah `ask`, `check`, dan `finish`. Penyetuju lewat RPC `list_password_requests`, `approve_password_request`, dan `reject_password_request`. Semua pemeriksaan ada di database.
- Kata sandi yang diganti lewat jalan lain (menu Akun, atau oleh developer) menggugurkan permintaan yang masih terbuka. Setelah ganti, hitungan salah masuk dikosongkan, supaya orangnya tidak tertahan 15 menit.

**Yang disadari:** owner bisa meminta atas nama stafnya dari HP lain, lalu menyetujuinya sendiri. Itu tidak bisa dicegah selama owner boleh menyetujui. Stafnya akan tahu, karena kata sandi lamanya berhenti jalan, dan riwayat mencatat siapa yang menyetujui.

**Pilihan lain:** penyetuju mengisikan kata sandi sementara. Tidak dipakai, karena owner jadi tahu kata sandi stafnya.
