# Kata sandi yang mudah ditebak ditolak, 29 Desember 2026

**Kata Denny:** "Setuju, tolak aja", untuk kata sandi seperti 12345678.

**Berlaku di semua tempat orang membuat atau mengganti kata sandi:** daftar, ganti kata sandi sendiri, lupa kata sandi, kata sandi sementara dari owner, dan kata sandi baru dari developer.

**Yang ditolak:**

- Angka atau huruf urut, berulang, atau urut di papan ketik: `12345678`, `11223344`, `qwerty123`.
- Tanggal: `17081945`.
- Nama penggunanya sendiri, juga kalau ditambah angka.
- Satu atau dua kata umum, juga kalau ditambah angka atau hurufnya diganti tanda: `maryam2026`, `P@ssw0rd123`.

**Yang diterima:** gabungan beberapa kata, seperti `kopi hujan sore`. Tidak ada kewajiban huruf besar atau tanda baca, karena itu bikin orang susah ingat tanpa bikin kata sandinya lebih aman.

**Akun yang sudah ada:** tetap bisa masuk dengan kata sandi lamanya. Aturan ini baru berlaku saat orangnya mengganti.

**Cara kerjanya:** satu fungsi, `supabase/functions/_shared/easy-password.ts`, dipakai formulir dan Edge Function. Layar memberi tahu sebelum dikirim, dan server menolak lagi dengan kode `weak_password`. Persetujuan lupa kata sandi tidak hangus kalau kata sandinya ditolak. Di lupa kata sandi dan ganti dari developer, server tidak memegang nama penggunanya, jadi kemiripan dengan nama pengguna diperiksa di layar saja.
