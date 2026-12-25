# Mode terang yang lembut, 25 Desember 2026

**Masukan Denny setelah melihat satin yang pekat:** "sudah lebih berkarakter, mungkin warnanya terlalu pekat, bagaimana jika yang mode terang, dia bermain warna soft", lalu "kalau warnanya disamain dengan warna logo?"

**Keputusan Denny:** dari tiga contoh yang bisa ditekan (Warna logo, Soft, Paling soft), dipilih **Paling soft**. Mode gelap tidak berubah.

**Yang berubah di mode terang:**
- Kainnya pink sangat muda, tulisan di atasnya merah tua, dan latar layarnya hampir putih.
- Warna rose hanya untuk tombol utama, ikon, dan tulisan pilihan yang aktif.
- Pilihan yang aktif berupa kotak putih di atas pink muda.

**Supaya tidak kembali pucat:** warnanya dihitung lewat OKLCH dengan rona yang sama, bukan dicampur putih, dan tulisan serta tombol utamanya tetap pekat.

**Yang ikut diputuskan [Default]:**
- **Lipatan kain diatur dengan dua warna.** Dulu kain hanya menggelapkan satu warna, dan di pink muda hasilnya abu-abu kecokelatan. Sekarang `brandTheme()` menentukan warna lipatan paling gelap dan paling terang, lalu CSS mencampurnya di atas gambar kain yang sama.
- **Tulisan di atas kain tidak lagi selalu putih**, jadi warnanya punya token sendiri per mode.
