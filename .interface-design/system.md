# Sistem tampilan Maryam Premium

Susunan **A, Kotak besar** dengan gaya **Satin dan warna per tugas**, dipilih Denny 25 Desember 2026. Alasannya di `docs/keputusan/2026-12-25-gaya-satin.md`. Aturan teks dan perilaku layar ada di `docs/tampilan-dan-teks.md`. File ini mengunci bentuknya.

## Untuk siapa
Staf gudang, penjahit, dan kasir yang jarang memakai aplikasi, memegang HP satu tangan sambil bekerja. Layar pertama harus langsung menunjukkan apa yang bisa ditekan.

## Bentuk
- **Kain satin membuka setiap layar.** `ScreenHeader` menggambar kain berwarna brand selebar layar, dengan judul di atasnya. Isi pertama boleh naik menimpa kain lewat `overlap`: `tiles` untuk kotak tugas, `field` untuk kotak cari.
- **Tugas adalah kotak besar.** Dua kolom di HP, tinggi minimal 120 px, ikon di atas, tulisan tebal di bawah. Setiap tugas punya warna kain tetap, supaya dikenali dari warnanya.
- **Isi ada di panel.** Kelas `panel`: latar `card`, sudut kartu, bayangan `shadow-card`. Baris di dalamnya dipisah garis tipis. Jangan menaruh panel di dalam panel.
- **Bayangan:** `shadow-card` untuk panel, `shadow-raised` untuk yang bisa ditekan di atas kain dan panel total.
- **Sudut:** kotak dan panel `rounded-card` (14 px), tombol dan isian `rounded-control` (12 px).
- **Jarak:** kelipatan 4 px. Tepi layar 20 px, antar kotak 12 px, antar bagian 20 sampai 24 px.

## Huruf
Marcellus (`font-display`) hanya untuk judul. Hanken Grotesk (`font-sans`) untuk semua yang lain. Keduanya disimpan di aplikasi, dan angka selalu sejajar. Angka, kode, dan nomor dokumen tidak pernah memakai `font-display`, karena nolnya mirip huruf O.

| Untuk | Kelas |
|---|---|
| Judul layar | `font-display text-4xl`, di laptop `text-5xl` |
| Judul halaman detail (nama atau nomor) | `text-2xl font-extrabold` |
| Judul bagian dan lembar | `font-display text-2xl` |
| Angka penting | `text-2xl font-bold`, di panel total `text-3xl` |
| Kotak tugas | `text-lg font-semibold` |
| Tombol, nama di daftar | `text-lg font-bold` |
| Isian, label | `text-base font-semibold` |
| Isi | `text-base font-medium` |

Tulisan minimal 16 px. Satu-satunya pengecualian label di bar bawah, 14 px.

## Warna
Semua dari token di `src/app/styles.css`, terang dan gelap sekaligus lewat `light-dark()`. Warna yang ditulis langsung ditolak tes.

- `primary`: warna brand, dari pengaturan brand. `brandShades()` menggelapkan atau mencerahkannya sampai terbaca di kedua mode. Dipakai untuk tombol utama, menu aktif, ikon, dan tautan.
- `satin` dan `on-satin`: warna kain brand dan tulisan putih di atasnya. `satin-soft` untuk potongan kain muda di daftar dan layar kosong.
- `cloth-1` sampai `cloth-6`: warna kain tugas. `thread`: warna benang untuk ikon di atasnya.
- `card`: latar panel. `wash`: baris yang disorot dan skeleton.
- `field`: latar isian, dengan garis `field-border` supaya terlihat di layar yang redup.
- `foreground`, `muted-foreground`, `destructive`, `border`.
- `paper`: putih di kedua mode, untuk kode yang dipindai, struk, dan foto produk.

Kelas kain ada di `src/app/satin.css`: `satin` untuk bidang selebar layar, tambah `satin-small` untuk bidang kecil, `satin-soft` untuk kain muda. Selalu pasang bersama warna latarnya, misalnya `satin bg-satin`. Kontras tulisan dites sampai lipatan yang paling terang.

Warna brand sekarang masih sementara, menunggu kode warna resmi dari om.

## Tombol
- Utama: satu per layar, tinggi 56 px, warna brand.
- Menutup atau membuang: `destructive`, hanya di lembar konfirmasi.
- Di atas kain: `onSatin` untuk tombol, `back` untuk kembali.
- Kedua: `outline`. Pindah halaman: `link`.
- Yang sedang memproses menampilkan putaran kecil dan tidak bisa ditekan lagi.

## Komponen dasar
- `ScreenHeader`: judul semua layar. `isRecord` untuk halaman detail.
- `EmptyList`: layar kosong, dengan ikon isinya. `TotalPanel`: jumlah uang yang paling penting di layar itu.
- `RecordRow`: baris daftar. `code` untuk singkatan di potongan kain, `amount` untuk angka di kanan.
- `Icon`: ikon sendiri di `src/shared/icons/`, garis atau terisi. Panah, tutup, dan tambah tetap dari lucide.
- `Sheet`: lembar dari bawah di HP, jendela di tengah di laptop. Dibuka lewat `useOverlay(nama)`, yang menambah satu langkah di riwayat, jadi tombol kembali menutup lembarnya dulu. Jangan memakai dialog tanpa ini.
- `StatusBadge`: status selalu bertulisan, warnanya tetap.
- `FormField`, `SelectField`, `TextAreaField`, `ColorField`, `FormError`, `Button`. `RetryMessage` untuk gagal memuat di dalam halaman, `RetryPage` untuk satu halaman penuh. Label, petunjuk, dan pesan salah semua isian lewat `FieldFrame`.
- `DraftForm`: dipakai semua formulir data. Satu baris di atas untuk draf (Mulai baru, Ambil alih), tombol Simpan di bawah, lalu keterangan draf.
- `ListScreen`: semua daftar. Kotak cari, Filter, Urutkan, label filter, muat bertahap, dan hasil kosong sudah di dalamnya.
- `ChoiceChips`: pilih beberapa dari sedikit pilihan, turun baris kalau tidak muat. `Tabs`: 2 sampai 4 tab pendek.
- `RecordHistory`: isi tab Riwayat di setiap halaman detail.
- `LoadingPage` untuk halaman, `Loading` untuk bagian halaman, `RouteProgress` untuk pindah halaman. Semuanya baru terlihat setelah 300 milidetik.

## Navigasi
- Kerangkanya `AppShell` di `src/app/navigation/`. Di bawah 1024 px: bar bawah Beranda, Riwayat, Akun, dan untuk owner dan admin juga Menu. Mulai 1024 px: menu samping yang selalu tampil.
- Ikon dan warna kain setiap tugas ada di `task-looks.ts`. Tugas di beranda satu peran tidak boleh berwarna sama, dan ini dites.
- Daftar tugas dan kelompok menu ada di `tasks.ts`. Fitur yang layarnya sudah jadi mendaftarkan alamatnya di `taskPages` dalam `task-link.tsx`. Yang belum, membuka halaman "Bagian ini masih dibuat".

## Pilihan di perangkat
Ikut HP, Terang, Gelap, dan Teks besar (118,75%) ada di layar Akun dan diingat di HP itu saja. Semua ukuran memakai `rem`, supaya ikut membesar.
