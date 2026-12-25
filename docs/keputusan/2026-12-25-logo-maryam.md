# Logo dan warna Maryam, 25 Desember 2026

**Dari Denny:** "di doubleco juga udah ada logo maryam". Filenya ada di repo Doubleco, `src/assets/maryam-production.svg`.

**Yang dipakai:** hanya gambar tiga kelopaknya. Tulisan di file aslinya, "Production", tidak dibawa karena nama aplikasinya Maryam Premium di semua tempat.

**Warna brand:** pink dari logo, `#be638a`, menggantikan warna anggur sementara. Kalau dipakai mentah, tulisan putih di atasnya kurang terbaca, jadi `brandTheme()` menggelapkannya untuk kain satin. Kelopak pertama logo berwarna hijau toska. Warna itu hanya muncul di ikon aplikasi, karena Denny minta tampilannya satin satu warna tanpa campuran.

**Tempatnya:**
- Samping nama aplikasi di setiap layar, dan besar transparan di layar masuk dan daftar. Di atas kain warnanya putih.
- Ikon di tab browser dan di layar utama HP, dengan warna aslinya di atas putih.
- Cetakan nanti memakai `MaryamMark` yang sama, satu warna hitam.

**Yang ikut diputuskan [Default]:**
- **Aplikasi yang dipasang ke layar utama tetap terbuka di browser** (`display: browser` di `manifest.webmanifest`), supaya kebiasaan tombol kembali HP tidak berubah.
- **"Teks besar" jadi tombol geser**, supaya seragam dengan gaya barunya.
