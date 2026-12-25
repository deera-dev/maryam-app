# Satin penuh dan membulat, 25 Desember 2026

**Masukan Denny setelah melihat gaya Satin di dev:** "balikin aja full pakai satin, gausah campuran", "warnanya sangat pucat, apalagi bagian dark modenya", "designnya juga kurang modern", dan "terlalu kaku yang sekarang designnya". Denny juga minta mencari tren UI UX 2027.

**Keputusan Denny:** setelah mencoba contohnya yang bisa ditekan, "Pasang ke semua layar".

**Tren yang dipakai:**
- Bentuk membulat, warna pekat, dan tombol utama yang besar. Riset Google untuk Material 3 Expressive (46 studi, lebih dari 18.000 orang) menemukan tombol utama jadi terlihat sampai empat kali lebih cepat, dan orang di atas 45 tahun secepat yang muda.
- Gerakan membal yang singkat saat ditekan, sebagai tanda tombolnya kena.
- Menu bawah melayang.

**Yang sengaja tidak dipakai:**
- Kaca tembus pandang. Apple sendiri membuatnya lebih buram di iOS 27 supaya tulisannya terbaca.
- Ikon tanpa tulisan dan susunan acak. Di riset yang sama, keduanya membuat aplikasi lebih susah dipakai.

**Yang berubah:**
- Semua kotak tugas memakai kain warna brand. Warna per tugas dihapus.
- Beranda menyapa dengan nama pengguna, dan tugas pertama perannya tampil paling besar. Susunan dua kolom tetap.
- Daftar tampil sebagai kartu terpisah. Tombol tambah melayang di kanan bawah di HP.
- Nama isian ada di dalam kotaknya. Pilihan pendek (bayar, satuan) berupa tombol geser, bukan daftar pilihan.
- Tombol Simpan selalu terlihat di bawah formulir. Di Terima bahan, totalnya ikut di situ.

**Yang ikut diputuskan [Default]:**
- **Warna dihitung lewat OKLCH** (`src/shared/theme/oklch.ts`, tanpa library). Cara lama mencampur warna dengan putih, jadi kepekatannya hilang dan hijau tampak abu-abu. Latar, garis, dan tulisan sekarang juga ikut warna brand.
- **Kain diwarnai dengan `multiply`**, jadi lipatannya makin gelap, tidak makin putih.
- **Satu huruf, Hanken Grotesk.** Paket `@fontsource/marcellus` dihapus, karena huruf klasiknya ikut membuat tampilan kaku.

**Sumber:** design.google (Expressive design research), Lyssna, Envato, Lollypop, dan Wavespace tentang tren 2027, serta MacRumors tentang iOS 27. Dibaca 25 Desember 2026.
