# Sistem tampilan Maryam Premium

Susunan **A, Kotak besar** dengan gaya **satin penuh dan membulat**, dipilih Denny 25 Desember 2026. Alasannya di `docs/keputusan/2026-12-25-satin-penuh.md`. Aturan teks dan perilaku layar ada di `docs/tampilan-dan-teks.md`. File ini mengunci bentuknya.

## Untuk siapa
Staf gudang, penjahit, dan kasir yang jarang memakai aplikasi, memegang HP satu tangan sambil bekerja. Layar pertama harus langsung menunjukkan apa yang bisa ditekan.

## Bentuk
- **Kain satin membuka setiap layar.** `ScreenHeader` menggambar kain berwarna brand selebar layar dengan sudut bawah membulat 40 px. `holdsSearch` memanjangkan kainnya sampai ke belakang kotak cari.
- **Beranda:** pintasan pertama perannya jadi `MainShortcut`, kartu `main` besar di atas kain, lalu `WaitingWork`. Owner tidak punya tugas utama: `WaitingDecisions`, `StageOverview`, `KeyNumbers`, pintasan, lalu `WaitingTeam`. Pintasannya `ShortcutTile`, dua kolom di HP, semuanya kain satin. Lipatannya berbeda-beda supaya tidak rata.
- **Isi ada di panel.** Kelas `panel`: latar `card`, sudut 28 px, bayangan `shadow-card`. Daftar data memakai satu kartu per baris (`cardListClasses`, `cardClasses`). Menu pengaturan memakai satu panel dengan garis tipis. Jangan menaruh panel di dalam panel.
- **Bayangan:** `shadow-card` untuk panel, `shadow-raised` untuk yang melayang: menu bawah, tombol tambah, dan bar Simpan.
- **Sudut:** panel `rounded-card` (28 px), isian `rounded-control` (22 px), tombol, tab, dan label status `rounded-full`.
- **Gerakan:** kelas `press` untuk semua yang ditekan, mengecil lalu membal. Kotak tugas dan daftar naik sedikit saat muncul. Semua mati di `prefers-reduced-motion`.
- **Jarak:** kelipatan 4 px. Tepi layar 20 px, antar kotak 12 px, antar bagian 20 sampai 24 px.

## Huruf
Hanken Grotesk, disimpan di aplikasi. Angka selalu sejajar. Kelas `title` untuk judul dan angka besar: tebal, rapat, baris pendek.

| Untuk | Kelas |
|---|---|
| Judul layar | `title text-[2.5rem]`, di laptop `text-5xl` |
| Judul halaman detail (nama atau nomor) | `title text-3xl` |
| Judul bagian dan lembar | `title text-2xl` |
| Angka penting | `title text-2xl`, di panel total `text-3xl` |
| Tombol, kotak tugas, nama di daftar, isian | `text-lg font-bold` |
| Label isian | `text-base font-semibold` |
| Isi | `text-base font-medium` |

Tulisan minimal 16 px. Satu-satunya pengecualian label di bar bawah, 14 px.

## Warna
Semua dari token di `src/app/styles.css` dan `brand-colors.css`, terang dan gelap sekaligus lewat `light-dark()`. `brandTheme()` menghitung semuanya dari satu warna brand dan menggantinya saat brand berganti. Warna yang ditulis langsung ditolak tes.

Mode terang lembut: kain pink muda, tulisan merah tua, dan satu tombol utama rose. Mode gelap pekat, tulisannya putih. Keputusan Denny, 25 Desember 2026: `docs/keputusan/2026-12-25-terang-lembut.md`.

- `satin`: kain besar (atas layar, bar Simpan, panel total, layar kosong). `tile`: kain yang lebih muda untuk kotak tugas dan singkatan di daftar. Tulisan di atas keduanya `on-satin`, ikonnya `satin-icon`.
- `action`: tombol utama. `main` dan `on-main`: tombol di atas kain, rose di mode terang dan putih di mode gelap.
- `chosen` dan `on-chosen`: pilihan yang aktif di atas `wash`. `current-page`: menu bawah yang aktif. `picked`: `ChoiceChips` yang dicentang.
- `accent`: warna polos dari tombol utama. `bar`: warna bar browser. `satin-deep`: bayangan, dan tulisan di atas `paper`.
- `primary`: tulisan dan ikon berwarna brand di atas panel. Jangan dipakai sebagai latar tombol, karena di mode gelap warnanya muda.
- `card`: latar panel dan isian. `wash`: tombol kedua, latar tab, baris yang disorot, dan skeleton.
- `field-border`: garis isian, supaya terlihat di layar yang redup.
- `foreground`, `muted-foreground`, `destructive`, `border`.
- `paper`: putih di kedua mode, untuk kode yang dipindai, struk, dan foto produk.
- `paper-changed` dan `paper-same`: merah dan biru di kartu WO cetak, sama di kedua mode.

Kelas kain ada di `src/app/satin.css`, dan warna latarnya hanya benar kalau dipasang bersama kelasnya:

| Untuk | Kelas |
|---|---|
| Kain besar | `satin bg-satin` |
| Kotak kecil dari kain | `satin bg-tile tile-lift` |
| Tombol utama | `satin action`, atau cukup `Button` |

Jangan memakai `bg-satin`, `bg-tile`, atau `bg-on-satin` sendirian, dan jangan menganggap tulisan di atas kain selalu putih. Tes menghitung kontras di lipatan paling gelap dan paling terang, untuk tujuh warna brand di kedua mode.

Warna bawaan brand adalah pink dari logo Maryam, `#be638a`. `brandTheme()` memudakannya untuk mode terang dan memekatkannya untuk mode gelap.

## Logo
`MaryamMark` (`src/shared/brand/maryam-mark.tsx`) menggambar tiga kelopak logo dengan `currentColor`, jadi `satin-icon` di atas kain dan hitam di cetakan. Tampil di samping nama aplikasi, dan besar transparan di layar masuk dan daftar lewat `withMark`. Lonceng (`BellLink`) ada di seberangnya, kanan atas semua halaman: ikon `satin-icon`, jumlah belum dibaca memakai `bg-main text-on-main`. Warna aslinya, pink dan hijau toska, hanya di ikon aplikasi (`public/`).

Pilihan nyala atau mati memakai kelas `toggle` pada kotak centang biasa.

## Tombol
- Utama: satu per layar, tinggi 60 px, kelas `action`. Di formulir, `SaveBar` menempel di bawah.
- Tombol tambah selalu lewat `PageActions` (`src/shared/page-actions.tsx`), dipasang `ScreenHeader`. Denny, 26 Desember: "untuk button + di semua halaman, bikin rancu, karena bentuknya tab sama kaya pindah halaman". Jadi tombol tambah tidak pernah ada di deretan pindah halaman, dan pindah halaman tidak pernah berbentuk tombol.
  - HP: melayang di kanan bawah. Yang utama paling bawah dan paling besar, yang kedua di atasnya (`beside`: bergaris tepi, dasar kartu), sisanya di balik tombol "…".
  - Laptop: di kanan judul, semuanya kelihatan.
  - Isinya dari `actions` di `section-pages.ts`, `action` punya daftar itu sendiri, lalu `rareAction` untuk yang jarang (mendaftarkan bahan atau alat baru).
- Menutup atau membuang: `destructive`, hanya di lembar konfirmasi.
- Di atas kain: `onSatin` untuk tombol, `back` untuk kembali.
- Kedua: `outline`. Pindah halaman: `link`.
- Yang sedang memproses menampilkan putaran kecil dan tidak bisa ditekan lagi.

## Kerja cepat
Patokan Denny: aplikasi ini untuk memudahkan dan mempercepat pekerjaan. Tujuh aturannya di `docs/tampilan-dan-teks.md` bagian Kerja cepat. Yang sudah ada di komponen:
- `DraftForm`: Enter pindah isian, Ctrl + Enter menyimpan, dan Catat lagi setelah simpan. Tautan dengan `state={{ comesBack: true }}` membuat formulir tujuannya kembali ke layar asal setelah simpan.
- `PickerField`: di laptop kotak carinya langsung siap diketik, Enter memilih kalau yang cocok tinggal satu, dan panah pindah baris. `picked` membuat lembarnya tetap terbuka untuk memilih beberapa sekaligus.

## Komponen dasar
- `Hint`: satu kalimat petunjuk di layar yang caranya belum terbiasa, hilang setelah **Oke** dan diingat di alat itu. Teksnya di `messages.hints.texts`, paling banyak satu per layar. Akun, **Tampilkan petunjuk lagi**, memunculkan semuanya. Di Beranda `FirstGuide`: 3 sampai 5 tugas harian peran itu dalam bingkai putus-putus yang sama.
- `ScreenHeader`: judul semua layar. `isRecord` untuk halaman detail.
- `EmptyList`: layar kosong, dengan ikon isinya. `TotalPanel`: jumlah uang yang paling penting di layar itu.
- `SwitchField`: 2 atau 3 pilihan pendek. Lebih dari itu pakai `SelectField`.
- `RecordRow`: baris daftar. `code` untuk singkatan di potongan kain, `amount` untuk angka di kanan.
- `Icon`: ikon sendiri di `src/shared/icons/`, garis atau terisi. Panah, tutup, dan tambah tetap dari lucide.
- `Sheet`: lembar dari bawah di HP, jendela di tengah di laptop. Dibuka lewat `useOverlay(nama)`, yang menambah satu langkah di riwayat, jadi tombol kembali menutup lembarnya dulu. Jangan memakai dialog tanpa ini.
- `StatusBadge`: status selalu bertulisan, warnanya tetap.
- `FormField`, `SelectField`, `TextAreaField`, `ColorField`, `FormError`, `Button`. `RetryMessage` untuk gagal memuat di dalam halaman, `RetryPage` untuk satu halaman penuh. Label, petunjuk, dan pesan salah semua isian lewat `FieldFrame`.
- `DraftForm`: dipakai semua formulir data. Satu baris di atas untuk draf (Mulai baru, Ambil alih), `SaveBar` di bawah, lalu keterangan draf. `total` menaruh angka di dalam `SaveBar`.
- `ListScreen`: semua daftar. Kotak cari, Filter, Urutkan, label filter, muat bertahap, dan hasil kosong sudah di dalamnya. `isGrid` menampilkannya sebagai kotak dua kolom, dipakai Produk.
- `file` di `ListScreen` menambah tombol Unduh yang mengambil semua baris sesuai filter jadi CSV.
- `CodeAmounts`: satu kode satu baris dengan totalnya, warna dan ukurannya dibuka dengan ditekan. Dipakai di Terima, Kirim barang, dan Serahkan ke gudang.
- `RecordRows`: daftar di dalam halaman detail, dengan alat yang sama. Dua `RecordRows` boleh ada di satu halaman.
- `ListFrame`: isi `ListScreen` untuk layar yang perlu memegang sendiri pilihan daftarnya, misal Semua kode. `above` menaruh sesuatu tepat di atas baris, `lead` di tabel menaruh kotak centang di depan nama.
- `RecordTable`: tampilan tabel dari `ListScreen` dan `RecordRows`, dipasang lewat `table`. Lebar 56 rem ke atas jadi tabel biasa, di bawahnya nama satu baris penuh dan angka 2 sampai 3 kolom. Kalau angkanya cuma satu, angkanya di kanan nama. Bisa juga dipasang langsung di halaman detail, misal isi pesanan, isi penjualan, selisih kiriman, dan rincian upah.
- `colorColumn` dan `sizeColumn` di `shared/list/goods-columns.ts`: **warna dan ukuran selalu dua kolom terpisah di semua tabel** (Denny, 26 Des 2026). Jangan pernah digabung seperti "Hitam, M", dan ukuran jangan ditempel ke kode model. Di HP ukuran tetap kolom sendiri. Warna juga, kecuali isinya banyak atau kolomnya jadi lebih dari tiga: pakai `isLong` supaya warnanya jadi satu baris berjudul "Warna". Beberapa warna atau ukuran dalam satu baris ditulis dengan jumlahnya lewat `listAmounts`: "Hitam (5), Putih (3)". Unduhan mengikuti aturan yang sama. Kartu dan cetakan boleh tetap menyatukannya.
- `EntryTable`: isian banyak baris di dalam `DraftForm` dengan `isWide`. Mulai 1280 px jadi tabel, di bawahnya kartu bertumpuk. Jenis kolomnya pilihan, angka, teks, dan tanggal (dibaca tanggal dulu, baru bulan). `MissingPanel` untuk nama yang belum ada di daftar.
- `ChoiceChips`: pilih beberapa dari sedikit pilihan, turun baris kalau tidak muat. `Tabs`: 2 sampai 4 tab pendek, tulisan bergaris bawah, sama dengan `SectionBar`. Halaman produk punya 5 untuk owner, turun baris kalau tidak muat.
- `RecordHistory`: isi tab Riwayat di setiap halaman detail.
- `LoadingPage` untuk halaman, `Loading` untuk bagian halaman, `RouteProgress` untuk pindah halaman. Semuanya baru terlihat setelah 300 milidetik.
- `SteadyPage`: membungkus isi halaman dan menahan halaman lama selama yang baru masih menampilkan `LoadingPage`, `Loading`, atau `RowSkeleton`. Jangan memakai `fade-in` untuk isi halaman, karena layarnya jadi kosong sebentar.

## Navigasi
- Kerangkanya `AppShell` di `src/app/navigation/`. Di bawah 1024 px: bar bawah Beranda, Cari, Menu, Akun. Mulai 1024 px: `SideMenu`, menu samping yang selalu tampil, dengan kotak Cari di atasnya. Satu tekan mengecilkannya jadi ikon (`useSideMenu`, diingat per orang di laptop itu). Waktu kecil, nama dan tautan langsungnya muncul di `FoldedLabel` saat ditunjuk atau kena fokus, dan isi halaman melebar sampai 96 rem.
- Sembilan bagian menu ada di `section-pages.ts`: `groups` untuk halaman yang satu pekerjaan, `links` untuk tautan langsung di bawah namanya. Halaman utamanya (alamat, nama, ikon, peran) ada di `app-pages.ts`. Setiap bagian dan halaman wajib punya satu kalimat penjelasan. Yang layarnya belum jadi tidak didaftarkan.
- Pencarian utama ada di `src/app/search/`: satu panel per jenis hasil (`ResultGroup`), fitur selalu paling atas. Halaman dan data baru wajib bisa dicari, caranya di `docs/keputusan/2026-12-25-pencarian-utama.md`.
- `NavRow`: baris menu dengan ikon, nama, dan kalimatnya. `size` `compact` tanpa kalimat untuk menu samping, `folded` cuma ikon.
- `SectionLinks`: tautan langsung di bawah nama bagian. Di halaman Menu berupa tombol pil 44 px, di menu samping (`look`) berupa tulisan. Tidak tampil kalau isinya cuma mengulang bagiannya.
- `SectionBar`: kalimat halaman dan deretan tab bergaris bawah ke halaman lain di `groups` yang sama, tanpa tombol tambah. `ScreenHeader` menampilkannya sendiri di bawah judul, kecuali di halaman yang punya tombol kembali.
- `PaySideSwitch`: pilihan Borongan atau Staf di Kasbon dan di Bonus dan denda, pasangannya di `pay-sides.ts`. Di sisi staf, tombol Kasbon dan Bonus dan denda membuka yang punya staf.
- Pintasan di Beranda ada di `shortcuts.ts`. Urutan pertamanya tampil paling besar.

## Pilihan di perangkat
Ikut HP, Terang, Gelap, dan Teks besar (118,75%) ada di layar Akun dan diingat di HP itu saja. Semua ukuran memakai `rem`, supaya ikut membesar.
