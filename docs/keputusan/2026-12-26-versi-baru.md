# Aplikasi pulih sendiri setelah diperbarui, 26 Desember 2026

**Yang terjadi:** sekali, tepat setelah versi baru dipasang, layar Jahit di maryam-dev kosong lebih dari 30 detik. Normal setelah dimuat ulang, dan tidak ada catatan error.

**Sebabnya:** setiap versi punya nama berkas sendiri. Selama beberapa detik saat versi baru menyebar, halaman bisa datang dari satu versi dan berkasnya diminta ke versi lain. Cloudflare menjawab berkas yang tidak ada dengan halaman utama, jadi aplikasinya tidak pernah mulai dan tidak ada yang mencatat error. Ini perilaku yang ditulis Cloudflare di [Version skew](https://developers.cloudflare.com/workers/versions-and-deployments/version-skew/). Kejadian aslinya tidak sempat direkam, jadi ini sebab yang paling cocok dengan semua cirinya, bukan yang terlihat langsung.

**Dua keadaan yang ditangani [Default]:**
- **Aplikasi baru dibuka:** `public/recover-start.js` membuka ulang sendiri, paling banyak lima kali dalam setengah menit, dengan kalimat singkat di layar. Setelah itu ada tombol Coba lagi. Berkas ini namanya tetap, supaya ada di semua versi. Yang dihitung hanya berkas dari `/assets/`. Cloudflare bisa menambahkan skripnya sendiri ke halaman, dan aturan keamanan kita menolaknya. Itu bukan tanda aplikasinya gagal.
- **Aplikasi sudah terbuka sejak versi lama:** halaman yang belum pernah dibuka sudah tidak ada berkasnya. `src/app/missing-page.tsx` memastikan server terjangkau dan draf sudah terkirim, baru memuat ulang ke halaman yang dituju. Kalau internet putus, aplikasinya tidak dimuat ulang, supaya isian yang belum terkirim tidak hilang.

**Aturan untuk halaman baru:** pakai `lazyPage` dari `src/app/lazy-page.ts`, bukan `lazyRouteComponent`. Biome menolak yang satunya.

**Jangan:** memasang cache panjang untuk `/assets/*` selama berkas yang tidak ada masih dijawab dengan halaman utama. Jawaban yang salah itu akan ikut tersimpan lama.
