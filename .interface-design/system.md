# Sistem tampilan Maryam Premium

Arah **A, Kotak besar**, dipilih Denny 25 Desember 2026. Aturan teks dan perilaku layar ada di `docs/tampilan-dan-teks.md`. File ini mengunci bentuknya.

## Untuk siapa
Staf gudang, penjahit, dan kasir yang jarang memakai aplikasi, memegang HP satu tangan sambil bekerja. Layar pertama harus langsung menunjukkan apa yang bisa ditekan.

## Bentuk
- **Tugas adalah kotak besar.** Dua kolom di HP, tinggi minimal 108 px, ikon di atas, tulisan tebal di bawah. Setiap tugas punya warna kain muda sendiri, supaya dikenali dari warnanya.
- **Selain kotak tugas, datar.** Tidak ada bayangan. Bagian dipisah oleh jarak dan garis tipis.
- **Sudut:** kotak dan kartu `rounded-card` (20 px), tombol dan isian `rounded-control` (16 px).
- **Jarak:** kelipatan 4 px. Tepi layar 20 px, antar kotak 12 px, antar bagian 20 sampai 24 px.

## Huruf
Plus Jakarta Sans, disimpan di aplikasi. Angka selalu sejajar.

| Untuk | Kelas |
|---|---|
| Judul layar | `text-2xl font-extrabold` |
| Angka penting | `text-2xl font-extrabold` |
| Tombol, kotak tugas | `text-lg font-bold` |
| Isian, label | `text-base font-semibold` |
| Isi | `text-base font-medium` |

Tulisan minimal 16 px. Satu-satunya pengecualian label di bar bawah, 14 px.

## Warna
Semua dari token di `src/app/styles.css`, terang dan gelap sekaligus lewat `light-dark()`. Warna yang ditulis langsung ditolak tes.

- `primary`: warna brand, dari pengaturan brand. `brandShades()` menggelapkan atau mencerahkannya sampai terbaca di kedua mode. Dipakai untuk tombol utama, menu aktif, ikon, dan tautan.
- `field`: latar isian, dengan garis `field-border` supaya terlihat di layar yang redup.
- `foreground`, `muted-foreground`, `destructive`, `border`.
- `paper`: putih di kedua mode, untuk kode yang dipindai, struk, dan foto produk.

Warna brand sekarang masih sementara, menunggu kode warna resmi dari om.

## Tombol
- Utama: satu per layar, tinggi 56 px, warna brand.
- Menutup atau membuang: `destructive`, hanya di lembar konfirmasi.
- Kedua: `outline`. Pindah halaman: `link`.
- Yang sedang memproses menampilkan putaran kecil dan tidak bisa ditekan lagi.

## Komponen dasar
- `Sheet`: lembar dari bawah di HP, jendela di tengah di laptop. Dibuka lewat `useOverlay(nama)`, yang menambah satu langkah di riwayat, jadi tombol kembali menutup lembarnya dulu. Jangan memakai dialog tanpa ini.
- `StatusBadge`: status selalu bertulisan, warnanya tetap.
- `FormField`, `SelectField`, `TextAreaField`, `ColorField`, `FormError`, `Button`, `RetryMessage`. Label, petunjuk, dan pesan salah semua isian lewat `FieldFrame`.
- `DraftForm`: dipakai semua formulir data. Satu baris di atas untuk draf (Mulai baru, Ambil alih), tombol Simpan di bawah, lalu keterangan draf.
- `ListScreen`: semua daftar. Kotak cari, Filter, Urutkan, label filter, muat bertahap, dan hasil kosong sudah di dalamnya.
- `ChoiceChips`: pilih beberapa dari sedikit pilihan, turun baris kalau tidak muat. `Tabs`: 2 sampai 4 tab pendek.
- `RecordHistory`: isi tab Riwayat di setiap halaman detail.
- `Loading` untuk halaman, `RouteProgress` untuk pindah halaman. Keduanya baru terlihat setelah 300 milidetik.

## Navigasi
- Kerangkanya `AppShell` di `src/app/navigation/`. Di bawah 1024 px: bar bawah Beranda, Riwayat, Akun, dan untuk owner dan admin juga Menu. Mulai 1024 px: menu samping yang selalu tampil.
- Kotak tugas memakai `tile-1` sampai `tile-6` sesuai urutannya. Tulisan `foreground`, ikon `primary`, dan kontrasnya dites.
- Daftar tugas, ikon, dan kelompok menu ada di `tasks.ts`. Fitur yang layarnya sudah jadi mendaftarkan alamatnya di `taskPages` dalam `task-link.tsx`. Yang belum, membuka halaman "Bagian ini masih dibuat".
- Ikonnya sementara dari lucide, menunggu ikon khusus.

## Pilihan di perangkat
Ikut HP, Terang, Gelap, dan Teks besar (118,75%) ada di layar Akun dan diingat di HP itu saja. Semua ukuran memakai `rem`, supaya ikut membesar.
