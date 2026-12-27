# Tampilan dan teks

Target: staf baru bisa mencatat transaksi pertamanya tanpa diajari.

## Kerja cepat (patokan Denny, 26 Des 2026)

"Aplikasi ini dibuat untuk memudahkan dan mempercepat pekerjaan, jadi buat UI dan UX yang bisa membantu itu." Setiap layar baru dinilai dengan ini, dan isi PR-nya menyebut berapa kali tekan dan ketik dari menu sampai tersimpan, juga untuk catatan berikutnya.

1. **Jangan tanya yang sudah diketahui.** Kalau pilihannya cuma satu, isikan. Kalau biasanya sama dengan yang terakhir, isikan yang terakhir. Isian otomatis selalu terlihat dan bisa diganti.
2. **Catatan berikutnya harus dekat.** Setelah simpan, orang bisa langsung lanjut ke catatan berikutnya tanpa kembali ke menu. `DraftForm` sudah menampilkan Catat lagi.
3. **Banyak barang, satu layar.** Jangan suruh orang membuka satu halaman per barang atau per orang untuk mengisi satu angka.
4. **Tidak ada jalan buntu.** Kalau ada yang harus dibuat dulu, tautannya memakai `state={{ comesBack: true }}`, supaya setelah simpan kembali ke layar tadi.
5. **Sekali tekan dari Menunggu** langsung ke barisnya, bukan ke daftar yang harus dicari lagi.
6. **Enak dipakai di laptop.** Enter pindah isian, Ctrl + Enter menyimpan, dan kotak cari di dalam pilihan langsung siap diketik.
7. **Cepat bukan berarti asal.** Yang menyangkut uang, stok, dan orang lain tetap terlihat jelas sebelum disimpan. Aplikasi tidak menebak kalau yang cocok lebih dari satu.

Contoh dan hitungannya: `docs/keputusan/2026-12-26-kerja-cepat.md`.

## Navigasi
- Menu punya sembilan bagian: Produk, Produksi, Bahan & alat, Kirim & pesanan, Kasir, Upah & gaji, Keuangan, Laporan, Pengaturan (disetujui Denny, 26 Des 2026, `docs/keputusan/2026-12-26-sembilan-menu.md`). Setiap orang hanya melihat yang boleh dibukanya.
- Setiap menu dan halaman utama punya satu kalimat soal fungsinya. Aksi seperti Terima bahan jadi tombol di dalam menunya, bukan menu sendiri.
- Bagian yang digabung punya tautan langsung di bawah namanya, misal Kartu WO, Jahit, dan Finishing di Produksi. Jadi halaman yang dulu dua kali tekan tetap dua kali tekan, dan di laptop satu kali.
- Deretan tab di bawah judul hanya berisi halaman yang satu pekerjaan, misal halaman finishing saja, bukan seisi bagian.
- Kasbon dan Bonus dan denda cuma satu untuk penjahit dan staf, pindahnya lewat pilihan Borongan atau Staf di atas daftarnya. Pilihannya hanya muncul untuk yang boleh membuka dua-duanya.
- Yang layarnya belum jadi tidak ditampilkan.
- HP dan tablet tegak: beranda per peran berisi 2 sampai 6 pintasan besar. Bar bawah: Beranda, Cari, Menu, Akun. Cari menemukan semua data dan fitur, sampai ke halaman di dalam menu.
- Tablet mendatar dan laptop: menu samping selalu tampil, berisi nama bagian dan tautan langsungnya. Kalimatnya ada di halaman Menu.
- Tombol paling besar di Beranda kasir adalah Jual.

## Beranda
- Tugas utama, daftar "Menunggu" (dihitung di database), lalu tugas lain. Sekali tekan langsung ke layarnya.
- Owner: yang butuh keputusannya paling atas, lalu barang lagi di mana, 4 angka (penjualan hari ini, laba, kas, alat menipis), dan 4 tombol yang sering dibuka.
- Pertama kali buka: 3 sampai 5 tugas harian peran itu, masing-masing membuka panduannya, hilang setelah **Oke**.
- Layar yang caranya baru punya satu kalimat petunjuk, hilang setelah **Oke**.
- Modal dan HPP hanya untuk yang berizin.

## Gaya
**Arah gaya: A, Kotak besar** (keputusan Denny, 25 Des 2026). Bentuk, huruf, warna, dan jaraknya dikunci di `.interface-design/system.md`. Tombol tugas berupa kotak besar dua kolom.

**Gaya: satin penuh dan membulat, lembut di mode terang dan pekat di mode gelap** (keputusan Denny, 25 Des 2026, alasannya di `docs/keputusan/2026-12-25-satin-penuh.md` dan `2026-12-25-terang-lembut.md`). Setiap layar dibuka dengan kain satin berwarna brand, dan semua kotak tugas memakai kain yang sama.

- Latar sangat terang, isi di panel putih, jarak lega, tombol besar.
- Warna brand dipakai untuk kain di bagian atas layar, tombol utama, menu aktif, ikon kecil, panel total, dan pemberitahuan "Tersimpan".
- Tulisan di atas kain selalu putih. Isian, daftar, dan tabel tidak pernah di atas kain, kecuali kotak cari di bagian atas daftar.
- Tugas pertama di beranda tampil paling besar. Tombol tambah melayang di kanan bawah di HP dan di kanan judul di laptop, tidak pernah di deretan pindah halaman, dan Simpan selalu terlihat di bawah formulir.
- Yang ditekan mengecil sedikit lalu membal. Gerakan mati kalau HP diatur mengurangi gerakan.
- Semua warna, termasuk latar dan garis, dihitung dari satu warna di pengaturan brand. Kontrasnya dites di mode terang dan gelap.
- Semua warna lewat token tema. Lint menolak warna yang ditulis langsung.

## Tanpa geser ke samping (aturan Denny, 24 Des 2026)

Tidak boleh ada tampilan yang harus digeser ke samping, terutama di HP, karena tidak semua orang sadar ada isi yang tersembunyi di samping.

- **Halaman:** lebar isi tidak pernah melebihi layar, mulai dari HP 360 px.
- **Tabel di HP:** daftar terbuka sebagai tabel, dan bisa diganti ke kartu bertumpuk lewat tombol Daftar (lihat Tampilan tabel). Tabel di HP tidak pernah digeser: nama dan keterangannya satu baris penuh, lalu angkanya di bawahnya dalam 2 sampai 3 kolom yang sejajar dengan judul kolom di atas.
- **Laporan lebar:** di HP tampil sebagai kartu atau ringkasan per baris. **[Default]** Di laptop, kalau kolomnya terlalu banyak, staf memilih kolom yang tampil lewat tombol Kolom. Isi lengkap tetap bisa diunduh lewat Excel atau PDF.
- **Label filter, tombol ukuran, dan warna:** turun ke baris berikutnya kalau tidak muat, tidak membentuk satu baris yang digeser.
- **Tab:** paling banyak 3 sampai 4 tab pendek yang muat di layar. Kalau lebih, pakai pilihan dari daftar.
- **Teks panjang:** kode vendor, nama, dan alamat turun ke baris berikutnya. Angka uang tidak dipotong.
- **Isian jumlah per ukuran dan warna:** di HP disusun ke bawah, satu warna per kelompok, bukan tabel lebar.
- **Pemeriksa:** tes Playwright membuka setiap halaman di lebar 360 px dan 390 px, lalu gagal kalau `document.documentElement.scrollWidth` lebih besar dari lebar layar. Tes ini wajib lolos sebelum merge.

## Tombol kembali di HP (aturan Denny, 24 Des 2026)

Tombol kembali tidak menutup aplikasi. Fungsinya kembali ke halaman sebelumnya atau menutup yang sedang terbuka.

- **Urutan:** kalau ada modal, lembar dari bawah, panel filter, atau menu yang terbuka, tombol kembali menutupnya dulu. Kalau tidak ada, tombol kembali membuka halaman sebelumnya.
- **Modal, lembar, dan panel:** setiap kali dibuka, aplikasi menambah satu langkah di riwayat browser. Saat ditutup lewat tombol X atau ketuk di luar, langkah itu ikut dibuang, supaya tombol kembali tidak perlu ditekan dua kali.
- **Formulir:** isian disimpan sebagai draf otomatis, jadi keluar tidak perlu bertanya. Aplikasi menampilkan "Disimpan sebagai draf" (lihat Draf otomatis).
- **Beranda:** tombol kembali di Beranda tidak menutup aplikasi. Aplikasi tetap di Beranda.
- **Dibuka dari notifikasi atau tautan langsung:** halaman induknya dimasukkan dulu ke riwayat. Contohnya, detail nota dibuka dari notifikasi, lalu tombol kembali membuka daftar nota, bukan menutup aplikasi.
- **Batas browser:** Chrome di Android melewati langkah riwayat yang dibuat sebelum pengguna menyentuh layar. Jadi kalau aplikasi baru dibuka dan belum disentuh sama sekali, tombol kembali pertama masih bisa menutup aplikasi. Setelah sentuhan pertama, aturan di atas berlaku. iPhone tidak punya tombol kembali. Di sana kembali dilakukan dengan usap dari tepi kiri, dan aturan yang sama berlaku.
- **Tes:** tes Playwright di HP Android meniru tombol kembali untuk empat hal: kembali dari halaman detail ke daftar, menutup modal dan lembar filter, isian yang tetap ada sebagai draf setelah keluar, dan Beranda yang tetap terbuka setelah tombol kembali ditekan.

## Draf otomatis (aturan Denny, 24 Des 2026)

Setiap isian dan formulir selalu punya draf, supaya kalau tidak sengaja tertutup, isiannya tidak mulai dari awal lagi.

- **Simpan sendiri:** draf tersimpan otomatis sekitar 1 detik setelah berhenti mengetik, saat pindah halaman, dan saat aplikasi ditutup. Tidak ada tombol "Simpan draf" yang harus diingat.
- **Buka lagi:** kalau formulir yang sama dibuka dan ada draf, isian langsung terisi dari draf. Di atasnya ada satu baris "Draf dari Selasa 14.20" dengan tombol Mulai baru.
- **Daftar draf:** ada di menu Akun dan di daftar Menunggu. Berisi draf milik sendiri dan draf orang lain di fitur yang boleh dibuka perannya, dengan nama yang memulai dan yang terakhir mengisi. Ketuk untuk melanjutkan.
- **Bukan transaksi:** draf tidak mengubah stok, kas, kasbon, HPP, atau laporan, dan tidak mendapat nomor dokumen. Semua itu baru terjadi saat tombol Simpan, Kirim, atau Bayar ditekan.
- **Kedaluwarsa:** **[Default]** draf yang tidak disentuh 14 hari dihapus otomatis. Draf hilang begitu transaksinya tersimpan.
- **Draf bersama** (aturan Denny, 24 Des 2026: "jika ada draft, user lain pun bisa tau dan bisa melanjutkan juga"). Staf lain yang perannya boleh membuka fitur itu bisa melihat dan melanjutkan draf. Isian modal, HPP, upah, dan gaji tetap tersembunyi untuk yang tidak berhak. Yang menekan Simpan tercatat sebagai pembuat transaksi, dan yang memulai draf juga tercatat.
- **Satu orang mengisi dalam satu waktu.** **[Default]** Kalau draf sedang dibuka orang lain dalam 2 menit terakhir, muncul "Sedang diisi oleh Rina" dan isian hanya bisa dilihat. Tombol Ambil alih tersedia. Rina mendapat pemberitahuan dan isiannya yang terakhir sudah tersimpan sebelum diambil alih.
- **Draf ubah data:** draf terikat ke data itu. Kalau data aslinya sudah diubah orang lain, aplikasi memberi tahu dan menampilkan isian mana yang berbeda.
- **Tombol kembali dan tutup:** karena isian sudah tersimpan sebagai draf, keluar dari formulir tidak lagi bertanya. Aplikasi hanya menampilkan pemberitahuan singkat "Disimpan sebagai draf".
- Kata sandi tidak pernah disimpan di draf.
- Draf disimpan di database (keputusan Denny, 24 Des 2026: pilihan 2), bukan di HP, jadi bisa dibuka dari HP atau laptop mana pun. Siapa yang boleh membuka draf mengikuti izin fitur dan kolom rahasia yang sama dengan data aslinya.
- **Riwayat draf:** draf dibuat, dilanjutkan, diambil alih, dibuang dengan Mulai baru, dan kedaluwarsa, semuanya tercatat di riwayat dengan sebelum dan sesudah. Perubahan isian digabung per orang per sesi mengisi (dicatat saat orang itu meninggalkan formulir atau diambil alih), bukan per huruf.

## Dipasang di HP
- Aplikasi bisa dipasang seperti aplikasi biasa (`display: standalone`) dan tetap memakai internet.
- Tombol "Pasang di HP" ada di layar masuk dan di Akun. Di Chrome tombolnya membuka pertanyaan pasang dari browser. Di iPhone, atau kalau browser belum menawarkan, tombolnya membuka langkah-langkahnya. Tombolnya hilang kalau aplikasi sudah terpasang.
- Aplikasi yang terpasang tidak punya tombol kembali dari browser, jadi setiap halaman di bawah halaman lain wajib punya `BackLink`.
- Jarak kiri dan kanan layar memakai `--gutter`, dan yang menempel di bawah menambah `env(safe-area-inset-bottom)`, supaya tidak tertutup lekukan layar atau garis bawah iPhone.

## Huruf dan ukuran
- Satu huruf, disimpan di aplikasi: Hanken Grotesk, dengan angka sejajar. Judulnya besar dan tebal.
- Tulisan minimal 16 px, angka uang lebih besar.
- Tombol utama 56 px. Semua yang bisa ditekan minimal seukuran ujung jari.
- Pilihan "Teks besar" di menu Akun.

## Terang dan gelap
- Ikut HP, dengan pilihan Ikut HP, Terang, Gelap di menu Akun.
- Tes tampilan dan tangkapan layar di kedua mode.
- Foto produk, struk, dan PDF selalu latar terang.

## Ikon dan status
- Ikon tugas dan menu digambar khusus (SVG, satu gaya), di `src/shared/icons/`.
- Ikon kecil umum dari kumpulan ikon shadcn/ui.
- Tombol tugas selalu punya tulisan.
- Status: label bertulisan dengan warna tetap.

| Status | Warna |
|---|---|
| Draf | Abu |
| Menunggu | Kuning |
| Diproses | Biru |
| Selesai | Hijau |
| Dibatalkan / kurang | Merah |

## Dokumen cetak
- Satu template per jenis: struk, nota, surat jalan, slip gaji, laporan.
- Isi dari pengaturan brand: logo, nama, alamat, WhatsApp, catatan kaki.
- Struk hitam putih, 58 atau 80 mm.
- PDF dengan logo dan aksen brand, latar terang.
- Nomor dokumen per brand dengan awalan dari pengaturan.

## Teks
- Semua teks di `src/shared/messages.ts`.
- Satu kata kerja per tombol: Simpan, Kirim, Bayar, Batal.
- Istilah gudang dan toko dari `glossary.md`.
- Biaya per kode model atau per pcs ditulis **HPP**, bukan modal (Denny, 26 Des 2026: "kata yang lebih sering dipakai disini adalah HPP ya"). **Modal bahan** tetap, artinya uang yang masih tertanam di kain. Pencarian utama mengenali keduanya.
- Error bilang apa yang terjadi.
- Setelah simpan: "Tersimpan".
- Dilarang: "Berhasil!", "Mohon maaf", "Silakan", emoji, tanda seru.
- Teks bantuan hanya di kolom yang sering salah, satu baris.

Contoh:

| Jangan | Pakai |
|---|---|
| Data Anda telah berhasil disimpan! | Tersimpan |
| Terjadi kesalahan, silakan coba lagi | Stok standar tinggal 3 |
| Mohon maaf, Anda tidak memiliki akses | Belum ada izin lihat gaji. Minta ke owner. |
| Silakan pilih ukuran terlebih dahulu | Pilih ukuran |

## Pesan error (aturan Denny, 24 Des 2026)

Setiap pesan error memakai bahasa Indonesia yang sangat sederhana, supaya orang awam langsung paham.

Pola: **apa yang terjadi** + **apa yang bisa dilakukan**, paling banyak dua kalimat pendek.

- Tanpa kode atau istilah teknis: tidak ada "error 500", "null", "timeout", "RLS", "constraint", "server", atau "request".
- Sebut barang, isian, atau angka yang bermasalah, supaya orang tahu yang harus dibetulkan.
- Error isian tampil di bawah isian itu. Error lain tampil sebagai pemberitahuan singkat di layar.
- Isian yang sudah diketik tidak hilang saat terjadi error.
- Kalau data belum tersimpan, pesan wajib bilang belum tersimpan.
- Semua kode error database dan jaringan diubah ke kalimat biasa di satu tempat (**[Saran]** `src/shared/error-messages.ts`, daftar kodenya di `error-texts.ts`, teksnya dari `messages.ts`). Detail teknisnya dicatat ke `error_logs`, tidak ditampilkan ke staf.
- Error yang tidak dikenal tetap memakai kalimat umum yang jelas, bukan pesan asli dari sistem.

| Kejadian | Jangan | Pakai |
|---|---|---|
| Internet putus | Network request failed | Internet putus. Data belum tersimpan, coba lagi. |
| Stok kurang | Constraint violation stok_check | Stok standar tinggal 3. Kurangi jumlahnya. |
| Tidak berhak | 403 Forbidden / RLS policy | Belum ada izin lihat gaji. Minta ke owner. |
| Kode dobel | duplicate key value | Kode bahan MJF 256 / 2 sudah ada. Pakai kode lain. |
| Login salah | Invalid login credentials | Nama pengguna atau kata sandi salah. |
| Sesi habis | JWT expired | Sudah lama tidak dipakai. Masuk lagi. |
| Printer | Bluetooth GATT error | Printer belum tersambung. Nyalakan printer, lalu coba lagi. |
| Tidak dikenal | Unexpected error | Ada yang tidak beres. Coba lagi, kalau masih gagal tekan Laporkan masalah. |

## Loading (aturan Denny, 24 Des 2026)

Setiap tampilan loading harus terlihat bersih.

- Tata letak tidak boleh meloncat saat data muncul. Tempat untuk isi sudah disiapkan dengan ukuran yang sama.
- Indikator loading baru muncul kalau prosesnya lebih dari sekitar 300 milidetik, supaya layar tidak berkedip.
- Tombol yang sedang memproses menampilkan putaran kecil di dalam tombol, dan tidak bisa ditekan dua kali selama prosesnya berjalan.
- Data yang sudah pernah dibuka langsung tampil dari cache, lalu diperbarui diam-diam (TanStack Query).
- Tidak ada teks "Memuat..." yang panjang atau animasi ramai.
- Pola per situasi (keputusan Denny, 24 Des 2026: pilihan 3):
  - **Daftar dan halaman:** skeleton, yaitu kotak abu tipis dengan bentuk dan ukuran yang sama seperti isinya.
  - **Tombol:** putaran kecil di dalam tombol. Lebar tombol tetap, dan labelnya tetap terbaca atau diganti putaran di tempat yang sama.
  - **Pindah halaman:** halaman lama tetap tampil sampai yang baru siap, dengan garis tipis berwarna aksen di atas layar. Lewat setengah detik, bentuk halaman barunya yang tampil. Alasan dan hasil ukurnya: `docs/keputusan/2026-12-26-pindah-halaman-mulus.md`.
  - Satu komponen untuk tiap pola, dipakai ulang di semua layar.

## Library

Library boleh dipakai kalau memang sangat membantu (keputusan Denny, 24 Des 2026), dengan syarat: populer dan aktif dirawat, lisensinya jelas, ukurannya wajar untuk HP, dan alasannya dicatat di `docs/keputusan/`. **[Saran]** Pemberitahuan singkat memakai Sonner, komponen bawaan shadcn/ui.

## Daftar (aturan Denny, 24 Des 2026)

Setiap daftar punya cari, filter, dan urutkan, dengan pola yang sama di semua layar:

- Kotak cari di atas daftar. Mulai mencari setelah berhenti mengetik sekitar 300 ms.
- Tombol Filter membuka lembar pilihan dari bawah di HP, panel samping di laptop.
- Tombol Urutkan dengan pilihan singkat, misal "Terbaru", "Kode A-Z", "Sisa terbanyak".
- Filter aktif tampil sebagai label kecil yang bisa dihapus satu per satu, plus tombol Hapus filter.
- Pilihan diingat per staf per layar.
- Hasil kosong: "Tidak ada yang cocok" dan tombol Hapus filter.
- Data dimuat bertahap saat digulir, dengan skeleton di baris yang sedang dimuat.
- Daftar di dalam halaman detail (misal bahan masuk dari satu bahan) memakai pola yang sama lewat `RecordRows`. Pilihannya hanya berlaku selama halaman itu terbuka, dan alatnya belum tampil kalau daftarnya masih kosong.
- `ListScreen` dan `RecordRows` mewajibkan `searchLabel`, `sorts`, dan `filters`. Daftar baru minimal punya dua urutan.
- Tab Riwayat, isi satu dokumen, dan urutan ukuran tetap apa adanya, karena urutannya bagian dari artinya.

### Tampilan tabel (permintaan Denny, 25 Des 2026)

Daftar yang punya tabel terbuka sebagai tabel, di HP dan di laptop (Denny, 26 Des 2026). Tombol di sebelah Urutkan bertulisan tampilan yang akan dibuka: Daftar untuk kartu, lalu Tabel untuk kembali.

- Cari, filter, urutan, dan muat bertahap sama persis di kedua tampilan.
- Pilihannya diingat per staf di perangkat itu, dan berlaku untuk semua daftar yang punya tabel.
- Angka yang dibandingkan ada di barisnya, tanpa membuka halaman detail. Baris tetap bisa ditekan untuk membuka detailnya.
- Kolom yang kosong di semua baris tidak tampil. Jadi harga dan modal hanya muncul untuk yang boleh melihatnya, karena databasenya mengirim kosong ke yang lain.
- Uang di dalam tabel ditulis tanpa Rp, dan judul kolomnya memakai "(Rp)".
- Warna dan ukuran selalu dua kolom terpisah, di tabel dan di unduhan (Denny, 26 Des 2026: "di tabel, warna dan ukuran dipisah ya"). Keduanya bisa diurutkan atau difilter kalau daftarnya menyediakan.
- Judul kolom yang punya urutan bisa ditekan untuk mengurutkan.
- Daftar baru mendaftarkan kolomnya lewat `table` di `ListScreen` atau `RecordRows`. Bentuknya di `src/shared/list/list-table.ts`.

## Kode model dan periode

Kode model ditulis apa adanya, misal W-002-VCS. Label periode dua angka tahun ("27") tampil kecil di samping kode: selalu di dokumen cetak, dan di layar kalau kode itu kembar dengan periode lain.

## Kebiasaan layar
- Satu layar, satu tugas. Satu tombol utama, di bawah, terjangkau jempol.
- Pilih, jangan ketik. Isi otomatis tanggal, harga terakhir, penjahit terakhir.
- Setelah simpan ada Batalkan.
- Konfirmasi hanya untuk yang tidak bisa diulang.
- Layar kosong menampilkan satu tombol untuk mulai.
- Rupiah dengan titik ribuan.
- Sebelum rilis fitur, 2 sampai 3 staf asli mencoba tanpa diajari.
