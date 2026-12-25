# Gaya Satin, 25 Desember 2026

**Diganti di hari yang sama** oleh `2026-12-25-satin-penuh.md`: warna per tugas, Marcellus, dan cara mewarnai kainnya tidak dipakai lagi.

**Masukan Denny:** "designnya terlalu biasa, susunannya mungkin oke", dan "ga ada kesan yang ini tuh aplikasi yang dibuat secara premium".

**Keputusan Denny:** dari tiga gaya yang dicontohkan, "boleh juga dicampur, misalnya Satin dengan warna per tugas dari Tenun."

**Yang tetap:** susunan arah A, Kotak besar, beserta semua aturan tombol kembali, draf, dan tanpa geser ke samping.

**Yang berubah:**
- Setiap layar dibuka dengan kain satin berwarna brand. Panel total dan pemberitahuan "Tersimpan" memakai kain yang sama.
- Setiap tugas punya warna kain dan ikon tetap, di mana pun tugas itu muncul. Tugas di satu beranda tidak pernah berwarna sama, dan ini dites.
- Isi layar ada di panel putih dengan bayangan halus, bukan datar bergaris.
- Judul layar memakai huruf Marcellus.

**Yang ikut diputuskan [Default]:**
- **Kain dari satu gambar abu-abu** (`satin.webp`, 8 KB) yang diwarnai lewat CSS. Jadi warna kain mengikuti pengaturan brand tanpa gambar baru per brand. Gambarnya dibuat sendiri. Tes menghitung kontras tulisan di lipatan yang paling terang dan paling gelap.
- **Huruf Marcellus dan Hanken Grotesk**, dari paket `@fontsource/marcellus` dan `@fontsource-variable/hanken-grotesk` (keduanya lisensi OFL), menggantikan Plus Jakarta Sans. Marcellus memberi kesan butik di judul, tapi nolnya mirip huruf O, jadi angka dan kode dokumen selalu memakai Hanken Grotesk.
- **Ikon sendiri**, 34 gambar di `src/shared/icons/`, karena kumpulan ikon umum tidak punya gamis, gulungan kain, atau benang. Ikon kecil seperti panah dan tutup tetap dari lucide.
- **Warna brand sementara `#6d1f3c`** sampai kode warna resmi datang. Ganti lewat Pengaturan brand, tanpa mengubah kode.

**Pilihan lain:**
- Pola: garis pola jahit di atas kertas. Rapi, tapi kesannya lebih teknis.
- Tenun: kain tenun bermotif dengan warna per tugas. Yang diambil warna per tugasnya.
