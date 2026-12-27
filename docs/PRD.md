# PRD Aplikasi Produksi Maryam

Versi 1.1 (final), 20 Desember 2026. Disusun dari dokumen "Panduan Aplikasi Produksi Maryam" dan surat kesepakatan.

## Cara membaca dokumen ini

- Tanpa tanda: keputusan Denny. Ikuti apa adanya.
- **[Default]**: pilihan kami yang belum ditanyakan khusus ke Denny. Boleh dipakai, tapi kalau ragu, tanya Denny dulu dan catat jawabannya di `docs/keputusan/`.
- **[Saran]**: cara teknis yang kami sarankan. Boleh diganti dengan cara lain yang hasilnya sama.
- **[Menunggu om]**: data atau keputusan dari pihak Brand Maryam yang belum ada.

Dokumen ini tidak memuat harga proyek, data asli usaha, kata sandi, atau nomor rekening. Semua angka di contoh adalah angka contoh.

---

## 1. Tujuan

Aplikasi web untuk mencatat seluruh kerja harian brand gamis Maryam dalam satu tempat: bahan, potong, jahit, finishing, stok, toko, uang, upah, dan gaji. Data dicatat sekali di tempat asalnya, lalu dipakai fitur lain tanpa diketik ulang.

Tiga target utama:

1. **Angka bisa dipercaya.** Modal per pcs (HPP), upah, kasbon, gaji, stok, dan kas dihitung otomatis dan bisa ditelusuri sampai ke catatan asalnya.
2. **Bisa dipakai tanpa diajari panjang.** Staf yang tidak terbiasa dengan teknologi bisa mencatat transaksi pertamanya hanya dengan melihat layar.
3. **Template untuk brand berikutnya.** Ameena, Chaira, dan brand lain cukup ditambah sebagai data dan pengaturan. Satu kode dan satu database, jadi setiap perbaikan cukup dikerjakan sekali.

Yang dianggap berhasil:

- Semua 14 fitur di bagian 4 jalan dan saling tersambung di production.
- Staf om memakai aplikasi untuk kerja harian sejak hari dipakai, tanpa catatan dobel di buku.
- Owner bisa melihat penjualan, kas, stok menipis, dan untung per kode model dari HP.

## 2. Istilah singkat

Daftar lengkap ada di `docs/glossary.md`. Yang paling sering dipakai:

| Istilah | Arti |
|---|---|
| Hari dipakai | Hari aplikasi mulai dipakai untuk kerja harian dengan data asli |
| Kode model | Kode satu potongan produksi, misal W-002-VCS |
| Lot / pembelian | Satu kali pembelian bahan dari supplier, dengan harga sendiri |
| Seri | Satu kode model dengan semua warnanya. Satuan jual grosir |
| Setor | Penjahit mengembalikan barang yang sudah dijahit |
| Reject | Barang gagal cek, dicatat dengan alasannya |
| Kasbon | Pinjaman penjahit atau staf, dipotong saat bayar upah atau gaji |
| Tempo | Pembelian yang dibayar belakangan ke supplier |
| HPP / modal per pcs | Biaya membuat satu pcs barang |
| Buku mutasi | Tabel yang mencatat setiap kejadian sebagai satu baris; saldo dihitung dari baris |
| PJ harian | Penanggung jawab harian dari tim om, tempat staf lain bertanya dulu |

## 3. Pengguna dan peran

### 3.1 Tingkatan

- **Perusahaan**: satu usaha om, satu pemilik untuk Maryam, Ameena, dan Chaira.
- **Brand**: Maryam sekarang. Ameena dan Chaira nanti, di luar kesepakatan sekarang.
- **Lokasi**: milik satu brand, misal gudang bahan, gudang barang jadi, Toko 1, Toko 2.

### 3.2 Peran awal

Daftar ini masih contoh dan **[Menunggu om]** untuk dikoreksi sesuai tim Maryam.

| Peran | Pekerjaan utama | Contoh tombol tugas di beranda |
|---|---|---|
| Owner | Melihat semua, memberi izin khusus | Laporan hari ini, Kas hari ini, Staf |
| Admin | Mengatur staf dan data master | Staf, Model, Isi HPP |
| Gudang bahan | Bahan masuk dan keluar | Terima bahan, Catat potong |
| Tukang potong / cutting | Catat hasil potong | Catat potong, Produk |
| Jahit dan setor | Kirim ke penjahit, terima setoran, upah | Terima setoran, Bikin kartu jahit, Bayar upah |
| Finishing | Terima setoran, catat hasil kerja per pekerja, lolos dan reject | Terima setoran, Catat kerja, Serahkan ke gudang |
| Kasir | Jual, retur, tutup kas | Jual, Retur, Tutup kas |
| Distribusi | Kirim ke toko, pesanan wilayah dan online | Kirim barang, Pesanan baru |
| Keuangan | Kas, tempo, gaji | Catat uang keluar, Bayar tempo, Buat slip gaji |

Aturan peran:

- Peran tetap, dipilih admin. Peran admin dan keuangan hanya diberikan owner (keputusan Denny, 26 Des 2026). Satu staf boleh punya lebih dari satu peran.
- Staf terhubung ke brand lewat `staff_brand_roles` (staf, brand, peran). Satu orang bisa punya peran berbeda di dua brand. Owner dicatat di `company_owners`, di tingkat perusahaan, jadi bisa melihat semua brand.
- **Izin khusus** hanya bisa diberikan owner, dan daftarnya dijaga pendek:
  - lihat modal dan HPP
  - ubah harga
  - batalkan transaksi
  - lihat gaji
- Tombol di beranda dan kolom data yang dikirim server mengikuti peran dan izin ini.

### 3.3 Daftar dan masuk

- Ada dua cara punya akun (keputusan Denny, 25 Des 2026):
  - Staf daftar sendiri dengan nama pengguna dan kata sandi. Akunnya menunggu dan belum bisa membuka apa pun sampai owner menyetujui dan memilih peran serta izinnya.
  - Owner membuatkan akun: nama pengguna, kata sandi sementara, dan perannya. Saat pertama masuk, orangnya wajib membuat kata sandi sendiri, jadi owner tidak tahu kata sandi stafnya (keputusan Denny, 25 Des 2026).
- Akun tidak memakai email. Hanya owner yang menyetujui dan membuatkan akun. Owner tidak boleh tahu kata sandi staf, jadi yang lupa kata sandi meminta lewat halaman "Lupa kata sandi", owner atau developer menyetujui, lalu orangnya membuat kata sandi baru sendiri. Mengisikan kata sandi untuk orang lain hanya bisa developer (keputusan Denny, 25 Des 2026). Admin mengatur peran staf yang sudah disetujui, dan akun yang ditutup hanya dibuka lagi oleh owner.
- Staf masuk dengan **nama pengguna dan kata sandi**, dan bisa mengganti kata sandinya sendiri di Akun.
- Nama, nomor HP, foto profil, dan tanggal lahir diisi lewat edit profil dan tidak wajib.
- Supabase Auth tetap butuh alamat di belakang. Server membuat alamat acak yang tidak bisa menerima email, dan memetakan nama pengguna ke alamat itu. Pesan error login tidak membedakan "nama pengguna tidak ada" dan "kata sandi salah".
- Semua staf, termasuk owner dan admin, masuk cukup dengan kata sandi, tanpa verifikasi dua langkah (keputusan Denny, 25 Des 2026).
- Login dibatasi jumlah percobaannya. Sesi habis kalau lama tidak dipakai. **[Default]** batas waktu sesi diatur di pengaturan brand.
- Admin bisa menutup akun. Akun yang ditutup tidak bisa masuk, tapi datanya tetap ada di laporan.

## 4. Cakupan per modul

Ada 14 fitur sesuai pasal 1 surat kesepakatan. Satu folder kode per fitur di `src/features/`. Fitur tidak saling impor kode. Data antar fitur tersambung lewat database.

Aturan yang berlaku untuk semua modul:

- **CRUD lengkap, cari, filter, dan urutkan di semua fitur** (aturan Denny, 24 Des 2026). Setiap data yang bisa dibuat punya daftar, detail, tambah, ubah, dan hapus. Setiap daftar punya kotak cari, filter, dan urutan. Hapus mengikuti dua aturan di bawah.
- Cari, filter, urutkan, dan pembagian halaman berjalan di database (RPC atau query dengan indeks), bukan di browser, supaya tetap cepat saat data sudah ribuan baris dan kolom rahasia tidak terkirim.
- **[Default]** Pola daftar sama di semua layar: kotak cari di atas, tombol Filter yang membuka lembar pilihan, tombol Urutkan, filter aktif tampil sebagai label kecil yang bisa dihapus satu per satu, dan tombol Hapus filter. Pilihan filter dan urutan diingat per staf per layar. Data dimuat bertahap saat digulir. Hasil kosong menampilkan "Tidak ada yang cocok" dan tombol Hapus filter.
- **[Default]** Pencarian tidak peduli huruf besar kecil, cocok sebagian kata, mulai mencari setelah berhenti mengetik sekitar 300 ms. Data yang diarsip tidak tampil kecuali filter Arsip dipilih.
- Daftar kolom cari, filter, dan urutan per modul ada di bagian 4.16 dan di `docs/fitur/`.
- Hapus data master (bahan, model, penjahit, staf, supplier, alat) = **arsip**. Data lama tetap muncul di laporan.
- Transaksi uang, stok, dan kasbon **tidak dihapus**, tapi dibatalkan dengan alasan. Pembatalan membuat baris balik di buku mutasi dan tercatat di riwayat (4.17).
- Satu kejadian usaha = satu fungsi database (RPC) yang menulis semua tabel terkait dalam satu transaksi.
- Semua rumus dihitung di database. Tampilan hanya mengambil data, menampilkan, dan memeriksa isian ringan.
- Nomor dokumen otomatis per brand dengan awalan dari pengaturan brand (misal `SJ-2612-0001` untuk surat jalan). **[Default]** Nomor urut mulai lagi setiap bulan.
- Layar kosong menampilkan satu tombol untuk mulai, misal "Catat bahan masuk".
- Isi otomatis yang bisa ditebak: tanggal hari ini, harga terakhir, penjahit terakhir.
- Pilih, jangan ketik: kode model, warna, ukuran, dan penjahit dipilih dari daftar atau tombol.
- **Draf otomatis di semua formulir** (aturan Denny, 24 Des 2026: "agar kalau tidak sengaja ter close, isian yang sudah ada tidak mulai dari awal lagi"). Isian tersimpan sendiri saat diketik. Formulir yang dibuka lagi melanjutkan draf, dengan pilihan Mulai baru. Draf bisa dilihat dan dilanjutkan staf lain yang perannya boleh membuka fitur itu (aturan Denny: "user lain pun bisa tau dan bisa melanjutkan juga"), satu orang mengisi dalam satu waktu dengan tanda "Sedang diisi oleh", dan semua perubahan draf tercatat di riwayat. Draf tidak mengubah stok, kas, kasbon, HPP, atau laporan dan tidak mendapat nomor dokumen. **[Default]** Draf dihapus setelah 14 hari tidak disentuh. Draf disimpan di database, ikut akun staf (keputusan Denny, 24 Des 2026: pilihan 2). Bisa dibuka dari HP atau laptop mana pun oleh staf yang berhak. Isian modal, HPP, upah, dan gaji di draf mengikuti izin yang sama dengan data aslinya. Tidak ada draf yang disimpan di HP. Rinciannya di `docs/tampilan-dan-teks.md`.

### 4.1 Akun staf, pengaturan brand, dan cadangan data

Dipakai: semua staf. Dibangun di minggu 1.

Alur:
1. Staf daftar dengan nama pengguna dan kata sandi, atau owner membuatkan akunnya.
2. Yang daftar sendiri muncul di daftar "Menunggu" owner: "2 staf baru minta akses".
3. Owner memilih peran, dan izin khusus kalau perlu, lalu Setujui.
4. Staf masuk dan langsung melihat beranda perannya. Kasir langsung masuk ke layar kasir.
5. Pertama kali masuk dengan akun asli, panduan singkat 3 sampai 5 langkah menunjukkan tombol peran itu.

Isi lain:
- Pengaturan brand: nama, logo, warna utama, subdomain, alamat, nomor WhatsApp, catatan kaki dokumen, daftar ukuran dan urutannya, awalan nomor dokumen, kategori uang, fitur aktif, jam dan isi notifikasi harian.
- Lokasi: gudang bahan, gudang barang jadi, toko.
- Menu Akun: edit profil, ganti kata sandi, Teks besar, tema (Ikut HP, Terang, Gelap), putar ulang panduan, Laporkan masalah, keluar.
- Cadangan data harian otomatis (lihat bagian 7.4).
- Riwayat lengkap semua perubahan, sebelum dan sesudah, dengan pelaku, waktu, dan pemberi izin (lihat 4.17).

Selesai kalau:
- Staf baru tidak bisa membuka data apa pun sebelum disetujui (dites di database).
- Staf brand A tidak bisa membaca atau menulis data brand B (dites).
- Kasir yang membuka alamat lain tetap tidak bisa melihat gaji (dites).
- Beranda tampil sesuai peran di HP, tablet, dan laptop.

### 4.2 Bahan

Dipakai: gudang bahan. Minggu 2.

Data master:
- Supplier.
- Bahan dengan kode vendor, misal `MJF 256` dari supplier. Setiap warna atau motifnya dicatat di bawah bahan itu dengan nomor serinya, misal `/ 1`, `/ 2`, jadi lengkapnya `MJF 256 / 2` (keputusan Denny, 25 Des 2026).
- Jenis bahan dari daftar: motif, polos, puring, brukat, dan lainnya. Admin bisa menambah jenis baru.
- Singkatan 3 huruf per bahan, satu untuk semua warnanya, unik per brand. Terisi otomatis dari nama bahan dan bisa diketik sendiri. Dipakai di kode model.
- Satuan harga: per yard atau per panel.
- Warna.

Alur bahan masuk:
1. Isi tabelnya: bahan, warna, jumlah (yard atau panel), dan harga. Satu nota boleh berisi banyak bahan, diketik atau ditempel dari Excel. Lalu isi supplier, tanggal, tunai atau tempo (dengan jatuh tempo).
2. Bahan atau warna yang belum ada bisa didaftarkan di situ juga (`docs/keputusan/2026-12-26-isian-tabel.md`).
3. Simpan. Setiap warna yang diterima jadi satu lot dengan kode sendiri, dalam satu nomor pembelian.
4. Kalau tunai, kas keluar tercatat otomatis. Kalau tempo, utang tempo tercatat otomatis.

Alur bahan keluar: terjadi dari cutting (4.4). Setiap baris `fabric_usages` selalu menyimpan lot asalnya.

Yang terlihat:
- Sisa bahan per bahan dan per lot.
- Modal bahan: total, terpakai, belum terpakai (hanya untuk yang punya izin lihat modal).
- Tempo supplier: jatuh tempo, sudah dibayar, sisa.

Aturan:
- Jumlah per yard boleh diisi dalam cm, m, atau yard. Disimpan dalam yard, `numeric(12,2)`. 1 yard = 91,44 cm.
- Sisa lot tidak boleh minus.
- Harga satu pembelian hanya terlihat oleh yang mencatat, keuangan, owner, dan yang punya izin lihat modal (keputusan Denny, 25 Des 2026).
- Catatan sendiri bisa dibatalkan 15 menit sejak disimpan **[Default]**. Setelah itu butuh izin batalkan transaksi. Alasan wajib diisi.

Selesai kalau bahan masuk tercatat per lot, sisa bahan terlihat, dan tempo masuk ke keuangan.

### 4.3 Purchasing alat

Dipakai: admin produksi. Minggu 2.

- Catat pembelian alat: nama alat, jumlah, satuan, total harga, supplier, tanggal, tunai atau tempo. Satu pembelian boleh berisi banyak alat dari satu supplier dengan satu cara bayar. Diisi lewat tabel yang bisa ditempel dari Excel, lalu disimpan sekali. Alat yang belum ada bisa didaftarkan dari situ juga.
- Catat pemakaian alat per kode model, misal benang untuk W-001-WLF. Isiannya tabel: kode, alat, dan pemakaian per baju, jumlahnya dihitung aplikasi. Banyak kode dan alat bisa sekali simpan (`docs/keputusan/2026-12-27-alat-per-kode.md`). Dicatat admin dan owner **[Default]**.
- Pemakaian yang salah dibatalkan dengan alasan, aturannya sama dengan pembelian. Potongan yang dibatalkan mengembalikan alatnya juga.
- Sisa alat. Alat ditandai Menipis kalau sisanya sudah sampai batas minimum, dan Habis kalau nol **[Default: batas minimum diisi per alat, boleh kosong]**.
- Modal alat per kode model.

Rumus (contoh dari surat kesepakatan, angka contoh):
- Beli benang 120 roll seharga Rp 1.440.000, jadi Rp 12.000 per roll.
- Pakai 40 roll untuk W-001-WLF, jadi Rp 480.000 modal W-001-WLF.
- **[Default]** harga per satuan alat dihitung per pembelian, sama seperti bahan (pembelian paling lama yang masih ada sisanya dipakai dulu).

Selesai kalau pemakaian alat masuk ke modal kode model dan pembelian masuk ke keuangan.

### 4.4 Cutting dan kode model

Dipakai: tukang potong / staf cutting. Minggu 3.

Data master:
- Tukang potong dengan inisial unik per brand. Kalau huruf depan sudah dipakai, tukang potong baru memakai dua huruf, misal WA dan WI. Aplikasi menolak inisial yang sudah dipakai.
- Model (`product_models`), dibuat saat potongannya dicatat. Satu model biasanya memakai 2 bahan atau lebih.

Kode model:
- Satu kode untuk satu kali potong (keputusan Denny, 25 Des 2026). Desain yang dipotong lagi mendapat kode baru.
- Format: inisial tukang potong, nomor urut **per tukang potong**, singkatan bahan utama. Contoh W-002-VCS.
- Bahan utama otomatis diambil dari bahan dengan pemakaian terbanyak di model itu. Staf bisa menggantinya.
- Kode vendor lengkap tetap tersimpan di halaman model.
- Nomor urut dimulai lagi dari 001 setiap tutup buku, setahun sekali (kata Denny, 24 Des 2026). Kode lama dan datanya tetap ada. Satu putaran nomor disebut **periode**, misal Periode 2027.
- Kode model unik per brand **dalam satu periode**. Model menyimpan `fiscal_period_id`. Stok, penjualan, dan laporan selalu menunjuk ke model (id), bukan ke teks kode, jadi data kode lama tidak tercampur dengan kode baru.
- **[Default]** Tutup buku hanya memulai nomor baru. Stok kode periode lama tetap ada dan tetap bisa dijual seperti biasa.
- Kode yang sama di periode berbeda dibedakan dengan **label periode terpisah** (keputusan Denny, 24 Des 2026: pilihan 2). Teks kode tetap W-002-VCS. Di samping kode tampil label kecil dua angka tahun, misal "27", di aplikasi, struk, nota, surat jalan, dan laporan. Kalau kode yang dipilih atau diketik punya stok di dua periode, kasir dan gudang diminta memilih periodenya dengan satu tekan. **[Default]** Label hanya tampil di daftar pilih kalau kode itu memang kembar, tapi selalu dicetak di dokumen.

Kartu WO (perintah potong, dibuat sebelum kainnya dipotong): berisi tukang potong, bahan utama, kain kombinasi, ukuran, kode pola, perubahan dari sampel, dan foto sampel. Kode modelnya dipesan sejak WO disimpan dan tercetak di kartu 12 × 15 cm. Hasil potong diisi dari WO itu tanpa mengetik ulang isinya. Catat potong tanpa WO tetap bisa. Rinciannya di `docs/keputusan/2026-12-26-kartu-wo.md`.

Alur catat potong:
1. Pilih tukang potong. Kode model dibuat otomatis.
2. Untuk setiap bahan yang terpakai, isi jumlahnya per warna. Bahan per yard boleh dalam cm, m, atau yard. Bahan per panel diisi jumlah panel. Kalau buku potongan menulis "sekian untuk sekian baju", isi juga untuk berapa baju, lalu totalnya dihitung dari hasil potong.
3. Aplikasi memilihkan lot paling lama yang masih ada sisanya. Staf tinggal tekan Simpan, atau ganti lot kalau kain yang dipotong berbeda.
4. Kalau satu potongan memakai kain dari dua lot, yard-nya dibagi ke keduanya. **[Default]** aplikasi membagi otomatis saat lot pertama tidak cukup, staf bisa mengubah.
5. Isi hasil potong per warna dan ukuran (midi, midi jumbo, standar, jumbo; daftar ukuran dibaca dari pengaturan brand). Jumlah gelarannya menentukan upah tukang potong, dan boleh menyusul (`docs/keputusan/2026-12-27-upah-potong.md`).
6. Simpan. Sisa bahan berkurang, HPP bahan potongan itu terhitung.
7. Kalau ternyata salah catat, potongannya dibetulkan dengan alasan, juga saat kartu jahitnya sudah ada. Sisa bahan, HPP, dan stok ikut benar.

Rumus modal bahan per pcs:

```
modal bahan per pcs = Σ (pemakaian bahan × harga lot asal) / jumlah pcs hasil potong
```

Angka ini adalah modal bahan sementara saat potong. Angka final dibagi ke pcs lolos setelah finishing selesai (lihat 4.5).

Selesai kalau potongan seperti W-002-VCS tercatat dengan HPP bahannya, dan sisa bahan per lot berkurang dengan benar.

### 4.5 Modal per pcs (HPP)

Dipakai: admin produksi, owner, dan yang punya izin lihat modal. Minggu 3 (bahan), lengkap di minggu 5.

Komponen modal per pcs per kode model:

| Komponen | Sumber |
|---|---|
| Bahan | Cutting dan harga lot asal (4.4) |
| Alat | Pemakaian alat per kode model (4.3) |
| Upah jahit | Upah per pcs dari data penjahit dan kode model (4.6, 4.7) |
| Puring | Termasuk kain. Dari potongan, atau diketik di "Isi HPP": terpakai berapa (cm, m, atau yard), untuk berapa baju, dan harga per yard |
| Bordir | Termasuk alat dan aksesoris, diketik di "Isi HPP" |
| Biaya lain | Diketik per kode model di "Isi HPP" (`product_model_cost_items`) |
| Finishing | Total upah borongan finishing kode model itu (4.8) |
| Upah potong | Tarif per pcs menurut jumlah gelaran × hasil potong (4.7, `cutting_wages`) |
| Biaya tetap | Gaji, listrik, dan sewa yang dibagi rata ke tiap pcs, dari Pengaturan (`fixed_costs`) |
| Toko | Biaya tetap per toko, ditambahkan jadi HPP masuk toko |

```
modal per pcs = (total bahan + total alat + total upah potong + total upah jahit + total finishing + total biaya lain) / pcs lolos
rugi reject per pcs = modal per pcs − (total modal / pcs hasil potong)
```

**HPP produksi** = modal per pcs + biaya tetap per pcs. **HPP masuk toko** = HPP produksi + biaya tetap toko itu. Keduanya baru muncul kalau semua bagian sudah tercatat. Laporan laba memakai modal per pcs tanpa biaya tetap, supaya gaji dan sewa tidak dihitung dua kali. Rinciannya di `docs/keputusan/2026-12-26-hpp-asli-per-kode.md`.

Contoh dari surat kesepakatan (angka contoh): kancing Rp 180.000 dan alat lain untuk 220 pcs W-001-WLF menjadi Rp 3.000 per pcs. Modal W-001-WLF Rp 168.000 per pcs dari bahan, alat, upah, dan finishing.

Pembagi modal adalah **jumlah pcs lolos**, dengan rincian rugi reject (keputusan Denny, 20 Des 2026):
- Modal per pcs = total modal kode model / pcs lolos. Modal barang reject akhir ikut dibebankan ke pcs yang lolos.
- Rincian modal menampilkan satu baris tambahan: berapa rupiah per pcs yang berasal dari reject. Contoh angka: dipotong 100 pcs, modal Rp 15.000.000, reject akhir 4 pcs. Modal per pcs Rp 156.250, di mana Rp 6.250 per pcs berasal dari reject.
- Selama barang potongan itu belum selesai semua di finishing, modal per pcs memakai angka sementara (total modal / pcs hasil potong). Sejak minggu 3 angka sementara berisi bahan dan alat, komponen lain menyusul bersama modulnya. **[Default]** Setelah semua selesai, angka menjadi final, dan untung barang yang sudah terjual dihitung ulang memakai angka final.
- Laporan rugi reject per kode model, per penjahit, per penyebab, dan per supplier kain.
- Kapan angkanya final dan biaya apa saja yang ikut: `docs/keputusan/2026-12-26-hpp-lengkap.md`.

Tampilan: daftar kode model dengan rincian tiap komponen, dan setiap angka bisa dibuka sampai ke asalnya (lot bahan, pembelian alat, setoran).

Selesai kalau HPP tiap kode model terhitung otomatis dan tes hitungan dengan angka contoh surat kesepakatan lolos.

### 4.6 Jahit

Dipakai: admin produksi / peran jahit dan setor. Minggu 4.

Data master: penjahit, upah per pcs per kode model (atau per model).

Alur per tahap dengan serah terima:
1. Cutting menekan **Serahkan**, pilih penjahit, isi jumlah per ukuran. Surat jalan PDF dibuat otomatis.
2. **[Default]** Penerimaan oleh penjahit dicatat oleh admin jahit (penjahit luar biasanya tidak punya akun).
3. Saat penjahit setor, admin menekan **Terima**, isi jumlah setor per ukuran, dan jumlah reject beserta alasannya.
4. Setiap alasan reject punya tanda **salah jahit** (misal jahitan miring, kancing lepas) atau **bukan salah jahit** (misal noda kain, salah potong). Tandanya diatur sekali oleh admin di daftar alasan reject (keputusan Denny, 20 Des 2026).
5. Yang masih bisa diperbaiki dikembalikan ke penjahit yang sama, dan dihitung lagi sebagai barang di penjahit sampai diperiksa ulang. Perbaikan tidak menambah upah (keputusan Denny, 25 Des 2026).
6. Yang rusak permanen dicatat sebagai reject akhir dan tidak masuk stok jual. Kalau penyebabnya salah jahit, muncul usulan potongan upah untuk diputuskan owner (4.7).
7. Sisa di penjahit = dikirim + dikembalikan untuk diperbaiki − setor.

Yang terlihat:
- Posisi setiap potongan: di cutting, di penjahit mana, di finishing, di gudang.
- Barang yang terlalu lama di penjahit muncul di daftar Menunggu owner. **[Default: batas hari diatur di pengaturan brand]**.

Setiap ikatan barang punya kartu jahit dengan QR. Setoran dicatat dengan memindai kartunya. Diambil dari Doubleco (`docs/keputusan/2026-12-25-pindahan-doubleco.md`).

Selesai kalau posisi setiap potongan terlihat dan sisa di tiap penjahit benar.

### 4.7 Upah penjahit dan kasbon

Dipakai: admin produksi. Minggu 5.

- Upah dihitung otomatis dari kartu yang disetor, ikut cara Doubleco (keputusan Denny, 25 Des 2026, menggantikan keputusan 20 Des 2026):
  - Kartu yang sudah disetor dibayar penuh Sabtu itu, walau belum diperiksa.
  - Rusak yang masih bisa diperbaiki kembali ke penjahit yang sama, tanpa tambahan upah.
  - Rusak permanen karena salah jahit jadi usulan potongan: jumlah rusak × upah di kartu. Owner memutuskan dipotong atau tidak. Yang dipotong masuk gajian berikutnya.
  - **[Default]** Rusak permanen yang bukan salah jahit (noda kain, salah potong) tidak jadi usulan potongan.
- Rusak yang baru ketahuan di finishing memakai aturan yang sama, walau upahnya sudah dibayar.
- Laporan reject per penyebab dan per penjahit, supaya om bisa melihat misalnya banyak masalah dari kain supplier tertentu.
- Upah borongan (penjahit dan finishing) dibayar mingguan, setiap Sabtu (keputusan Denny, 20 Des 2026). **[Default]** Hari tutup upah bisa diganti di pengaturan brand.
- **[Saran]** Pengaman: setiap setoran dan hasil kerja hanya bisa dibayar tepat sekali, karena saat dibayar barisnya ditandai dengan nomor nota upah. Kalau ada yang perlu dibayar sebelum Sabtu, admin tetap bisa membayar lebih awal. Aplikasi mengambil semua setoran yang belum dibayar sampai hari itu, dan sisanya masuk ke Sabtu berikutnya.
- Upah yang belum dibayar sampai lewat Sabtu muncul di daftar Menunggu admin.
- Kasbon penjahit dicatat di buku mutasi kasbon: kasbon baru menambah, potongan dan pelunasan mengurangi.
- Saat bayar upah, potongan kasbon dipilih oleh admin. **[Default]** Potongan tidak boleh lebih dari sisa kasbon. Lebih dari upah periode itu boleh setelah dikonfirmasi, dan kelebihannya disetor pekerja ke kas (keputusan Denny, 26 Des 2026). Isian awal = cicilan terakhir.
- Bayar upah (RPC `pay_wages`) dalam satu transaksi: hitung upah dari setor, potong kasbon, catat kas keluar.
- Nota upah PDF untuk penjahit.
- **Tambahan dan potongan manual** (permintaan Denny, 24 Des 2026: "walaupun sudah ada angka pasti untuk gaji, ada case tambahan lain misal persenan, bonus atau semacamnya"). Berlaku untuk gaji staf (4.13) dan upah borongan jahit dan finishing (4.7):
  - **[Default]** Jenis tambahan: bonus, persenan, lembur, THR, uang makan, lainnya. Jenis potongan: denda, ganti barang rusak, lainnya. Kasbon tetap lewat buku kasbon, bukan potongan manual. Daftar jenis bisa ditambah admin di pengaturan brand.
  - Isiannya: orang, jenis, jumlah rupiah, alasan (wajib, satu baris), dan periode bayarnya. Persenan diisi sebagai rupiah hasil hitungan. **[Saran]** Persenan yang dihitung otomatis dari penjualan bisa jadi fitur lanjutan, di luar cakupan sekarang.
  - Boleh dicatat sebelum hari bayar. Barisnya menunggu dan ikut otomatis saat gaji atau upah orang itu dibayar.
  - Muncul sebagai baris sendiri di slip gaji dan nota upah, dengan nama jenisnya.
  - Tidak dihapus. Yang belum dibayar bisa dibatalkan dengan alasan. Yang sudah dibayar dikoreksi dengan baris baru di periode berikutnya.
  - Setiap tambah, ubah, dan batal tercatat di riwayat (4.17).
  - Kas keluar tetap satu baris per pembayaran, sebesar total yang diterima.
  - Laporan gaji dan upah memisahkan pokok, tambahan per jenis, dan potongan per jenis.
  - Yang boleh menambah: staf yang membayar gaji atau upah (keuangan atau admin dengan izinnya), langsung tanpa persetujuan (keputusan Denny, 24 Des 2026: "1 aja, tapi owner berhak tau").
  - Owner selalu diberi tahu: setiap tambahan, potongan, dan pembatalan manual mengirim notifikasi bel ke owner. **[Default]** Ringkasan harian lewat notifikasi menyebut jumlah dan total tambahan manual hari itu. Owner punya daftar "Tambahan dan potongan manual" dengan cari, filter (orang, jenis, pencatat, tanggal), dan urutkan.

```
upah periode     = Σ (pcs di kartu yang disetor × upah per pcs di kartu)
dibayar          = upah periode + Σ tambahan manual − Σ potongan manual − Σ potongan rusak yang disetujui owner − potongan kasbon
sisa kasbon      = Σ kasbon − Σ potongan − Σ pelunasan
```

Contoh (angka contoh dari surat kesepakatan): setor 80 pcs, upah Rp 2.400.000, potong kasbon Rp 200.000, dibayar Rp 2.200.000. Kasbon Rp 800.000 menjadi sisa Rp 600.000.

Upah finishing memakai alur yang sama (layar, nota, potong kasbon, kas keluar), dengan rumus dari 4.8. Upahnya masuk ke gajian Sabtu dari hari dikerjakannya. Satu nota upah bisa memuat upah jahit dan upah finishing kalau orangnya sama.

Upah tukang potong juga masuk gajian Sabtu: tarif per pcs menurut jumlah gelaran × semua hasil potongnya, satu baris nota per potongan (keputusan Denny, 26 Des 2026). Rinciannya di `docs/keputusan/2026-12-27-upah-potong.md`.

Selesai kalau upah dan nota tiap penjahit dan pekerja finishing benar dan tes hitungan upah dan kasbon lolos.

### 4.8 Finishing

Dipakai: staf finishing. Minggu 4 (alur), upahnya di minggu 5.

Tim finishing dibayar borongan dengan harga pasti per pcs untuk tiap pekerjaan, misalnya buang benang, gosok, label, lipat, seri, pasang kancing, dan lainnya (keputusan Denny, 20 Des 2026).

Data master:
- **Jenis pekerjaan finishing**: daftar yang bisa ditambah, diubah, dan diarsip admin. Awal: buang benang, gosok, label, lipat, seri, pasang kancing. **[Default]** Pekerjaan "seri" = menyusun dan mengemas barang per seri (semua warna satu kode model). **[Default]** setiap pekerjaan punya urutan tampil.
- **Tarif per pcs per pekerjaan.** Satu tarif dasar untuk semua model, dan admin bisa memberi tarif khusus per model (misal pasang kancing untuk model dengan kancing lebih banyak). Tarif khusus menang atas tarif dasar. Pola ini mendukung harga yang sama untuk semua model maupun harga yang beda per model, jadi tidak perlu diputuskan lebih dulu. Perubahan tarif berlaku mulai tanggal tertentu, jadi upah lama tidak ikut berubah, dan tercatat di riwayat (4.17).
- **Pekerja borongan**: penjahit dan pekerja finishing. **[Saran]** satu tabel pekerja dengan tanda jenis kerja (jahit, finishing, atau keduanya), supaya kasbon dan nota upah memakai alur yang sama. Pekerja tidak wajib punya akun aplikasi.

Alur:
1. Barang yang lolos pemeriksaan jahit langsung tercatat di finishing, per warna dan ukuran. **[Default]** Tanpa tombol Terima: `docs/keputusan/2026-12-26-finishing.md`.
2. Catat hasil kerja: pilih kode model, pekerjaan, pekerja, dan jumlah pcs. Satu pekerja boleh mengerjakan beberapa pekerjaan, dan satu pekerjaan di satu kode model boleh dibagi ke beberapa pekerja. **[Default]** dicatat oleh staf finishing atau ketua finishing, bukan oleh tiap pekerja.
3. **[Default]** Aplikasi menolak jumlah pcs per pekerjaan yang melebihi jumlah yang diterima finishing untuk kode model itu.
4. Catat lolos dan reject beserta alasannya. Yang bisa diperbaiki dikembalikan ke penjahit sesuai 4.6.
5. **Serahkan** ke gudang barang jadi. Gudang menekan **Terima**, dan barang lolos masuk stok.

Upah finishing:

```
upah finishing pekerja = Σ (pcs dikerjakan × tarif pekerjaan untuk kode model itu)
dibayar                = upah finishing + Σ tambahan manual − Σ potongan manual − potongan kasbon
```

- Dibayar lewat alur upah di 4.7: nota upah PDF, potong kasbon, kas keluar dalam satu transaksi.
- **[Default]** Kalau hasil finishing harus diulang karena salah pekerja finishing (misal gosokan kurang rapi), pengulangan tidak dibayar lagi.

Masuk modal:

```
finishing per pcs = total upah finishing kode model / pcs lolos
```

Rincian modal per kode model menampilkan upah finishing per jenis pekerjaan.

Yang terlihat:
- Progres tiap kode model per pekerjaan, misal "Gosok 80 dari 120".
- Hasil kerja dan upah berjalan tiap pekerja.

Selesai kalau barang lolos masuk stok gudang lewat buku mutasi stok, reject tercatat dengan alasan, dan upah finishing per pekerja serta biaya finishing per pcs benar.

### 4.9 Stok barang jadi

Dipakai: gudang dan toko. Minggu 6.

- Stok per kode model, warna, ukuran, dan lokasi.
- Stok hanya berubah lewat buku mutasi (`stock_movements`): masuk dari finishing, pindah lokasi, jual, retur, penyesuaian opname. Saldo dihitung dari view.
- Stok opname: hitung fisik per lokasi, selisih dicatat sebagai baris penyesuaian dengan alasan. Stok berubah setelah admin atau owner menyelesaikan opname. **[Default]**
- Stok menipis muncul di beranda owner. **[Default: batas minimum per model dan ukuran, diisi admin]**.
- Barang = kode model + warna + ukuran. Kode barang dibuat per kombinasi itu, jadi barcode bisa ditambah nanti tanpa mengubah data.
- Stok bisa dilihat per seri: berapa seri lengkap yang tersedia per kode model dan ukuran, dan warna mana yang kurang.

Selesai kalau stok per gudang dan toko benar setelah masuk, pindah, jual, dan retur.

### 4.10 Kasir toko

Dipakai: kasir. Minggu 7.

Penjualan Maryam adalah semi grosir: biasanya per **seri**, yaitu satu kode model dengan semua warnanya, tapi kadang pembeli mengambil satuan (keterangan Denny, 20 Des 2026). Kasir harus bisa menjual keduanya.

Alur jual:
1. Kasir menekan **Jual**, tombol paling besar di Berandanya, dan langsung ada di tokonya. Admin dan owner memilih tokonya dulu.
2. Pilih mode **Kode** atau **Foto**. Aplikasi mengingat pilihan terakhir tiap kasir.
   - Satu tekan di tombol ukuran = 1 seri masuk keranjang, tekan lagi untuk seri berikutnya. Tombolnya menunjukkan yang sudah masuk, dan pemberitahuannya punya **Batalkan** (`docs/keputusan/2026-12-26-kasir-lebih-cepat.md`).
   - Kode: ketik beberapa huruf kode model, lalu tekan ukurannya. Harga dan stoknya tampil di tombol itu.
   - Foto: kotak foto model, dengan tombol ukuran di bawahnya. Tekan fotonya untuk memilih warna satuan. Model tanpa foto tampil sebagai kotak berisi kodenya, jadi tetap bisa dijual.
3. Untuk satuan, jumlah lain, atau harga lain, tekan **Satuan** di kodenya, atau **Ubah** di keranjang, lalu pilih **Seri** atau **Satuan**. **[Default]** Seri jadi pilihan pertama.
   - Seri: aplikasi memasukkan semua warna kode model itu sekaligus. Satu seri = satu pcs tiap warna dalam satu ukuran (keputusan Denny, 20 Des 2026). Contoh: A-101-VCS ukuran midi dengan warna merah, kuning, hijau, coklat, biru = 1 seri berisi 5 pcs. Isi seri dibaca dari data warna aktif kode model, bukan ditulis mati.
   - Kalau satu warna stoknya habis, aplikasi memberi tahu "Seri tidak lengkap: Navy habis", dan kasir bisa menjual seri yang kurang (tombolnya jadi "Masukkan tanpa Navy") atau memilih satuan.
   - Satuan: pilih warna dan ukuran satu per satu.
4. Model paling laku hari itu tampil di atas.
5. Keranjang: jumlah (seri atau pcs), warna, ukuran, harga dari data produk. Harganya sama persis seperti Deera (keputusan Denny, 25 Des 2026), jadi:
   - Setiap kode model punya **satu harga jual per ukuran**, per pcs. Tidak ada harga seri terpisah: jual satu seri memakai harga ukuran itu untuk setiap pcs.
   - Kasir bisa mengubah harga barang atau memberi diskon saat jualan, seperti kasir Deera. Diskonnya satu untuk seluruh belanja, dalam rupiah atau persen. Harga biasanya tetap tercatat.
   - Mengubah harga di data produk hanya untuk yang punya izin ubah harga.
   - Harga banyak kode diisi sekaligus di Produk, tombol **Isi harga jual**: satu baris satu kode, satu kolom per ukuran, diketik atau ditempel dari Excel. Kotak yang dikosongkan tidak mengubah harga yang sekarang.
6. Bayar: tunai, transfer, atau QRIS. **[Default]** kalau tunai, isi uang diterima dan tampil kembaliannya. Dikosongkan artinya uang pas. Tunai masuk ke laci toko itu, transfer dan QRIS ke rekening yang dipilih di Pengaturan, Lokasi, tab Pembayaran. **[Default]** Pembeli boleh dikosongkan. Kalau diisi, kasir mengetik nama atau nomornya lalu memilih pembeli lama, dan hanya melihat nama dan 3 angka terakhir nomornya.
7. Simpan (RPC `record_sale`): menulis penjualan, mengurangi stok toko, menambah kas, dalam satu transaksi. Layarnya tetap di Jual dengan keranjang kosong, dan kembalian serta struk yang tadi masih tampil sampai barang berikutnya ditekan.
8. Struk keluar otomatis lewat printer Bluetooth. Struknya juga langsung tampil di layar setelah bayar. Struk menampilkan seri sebagai satu baris dengan rincian warna di bawahnya.

Retur:
- **[Default]** Retur menambah stok toko dan mencatat uang kembali sebagai kas keluar. Tukar barang = retur + penjualan baru.
- Retur dicatat dari halaman penjualannya, jadi kasir tinggal memilih barang yang kembali. Uangnya dihitung dari yang dibayar pembeli setelah diskon, lewat laci atau transfer. Struk returnya keluar sendiri kalau printernya tersambung, dan bisa dicetak lagi dari halaman returnya. Setelah retur ada tombol **Jual penggantinya**.

Tutup kas harian:
- Kasir menutup kas laci tokonya di akhir hari dengan menghitung uang fisik. Aplikasi membandingkan dengan saldo laci itu dan menampilkan selisihnya. **[Default]** Selisih wajib diberi catatan dan dicatat sebagai penyesuaian kas, dan tampil di Menunggu owner. Wajib di minggu pertama setelah hari dipakai (lihat 10.4).
- Kasir mengetik jumlah uangnya dulu. Baru setelah itu tampil seharusnya berapa dan dari mana asalnya: penjualan tunai, uang kembali retur, dan lainnya. Owner menandai selisih yang sudah dicek.

Struk:
- Di HP Android lewat Bluetooth klasik (Web Serial, Chrome 138 ke atas), dan printernya cukup dipilih sekali. Printer yang hanya punya BLE tetap bisa, tapi dipilih lagi tiap aplikasi dibuka. Perintah ESC/POS dan TSPL dua-duanya didukung. Di laptop lewat QZ Tray, printernya cukup dipilih sekali.
- Lebar 58 atau 80 mm mengikuti printer yang dibeli **[Menunggu om]**. Dua-duanya sudah bisa, dipilih per HP di Pengaturan, Printer.
- Wajib dites di HP Android dan printer asli sebelum hari dipakai.

Jangan pernah menulis atau menjanjikan kasir yang jalan tanpa internet. Aplikasi butuh internet.

Selesai kalau jualan dari HP kasir mengurangi stok, menambah kas, dan mencetak struk di printer asli.

### 4.11 Distribusi

Dipakai: gudang dan admin order. Minggu 6.

- Kirim ke toko dengan pola serah terima: gudang menekan **Kirim** dan surat jalan dibuat, toko menekan **Terima**. Stok tercatat per lokasi. **[Default]** selama barang di jalan, stok tercatat di status "Dikirim" dan belum masuk toko.
- Pesanan wilayah (reseller) dan online, dengan status Baru, Dikemas, Dikirim, Diterima. Pesanan bisa per seri atau satuan, sama seperti kasir.
- **[Default]** Pembeli online, pembeli toko, dan reseller ada di satu daftar Pembeli yang terisi sendiri dari pesanan dan kasir (diminta Denny, 26 Des 2026). Nomor HP yang sama dianggap orang yang sama, nama saja tidak. Halamannya berisi riwayat belanja, retur, total, dan yang belum dibayar.
- **[Default]** Pembayaran pesanan dicatat sebagai kas masuk saat dibayar. Stok berkurang saat pesanan dikirim.
- **[Default]** Pesanan yang sudah dikirim bisa diretur sebagian dengan alasan: stok kembali, tagihan turun, dan lebih bayar dikembalikan atau disimpan. Reseller bisa diberi batas utang; pesanan yang melewatinya baru bisa dikirim setelah diizinkan owner atau admin.
- **[Default]** Kalau toko menerima jumlah berbeda dengan surat jalan, selisih dicatat dengan alasan dan muncul di Menunggu admin. Admin memilih barangnya ternyata masih di pengirim atau memang tidak ada.

Selesai kalau stok gudang dan toko ikut berubah dengan benar dan surat jalan PDF keluar.

### 4.12 Keuangan

Dipakai: staf keuangan. Minggu 8.

- Uang masuk dan keluar per kategori (`cash_movements`). Kategori diatur per brand.
- Tercatat sendiri tanpa diketik ulang: penjualan, pesanan, upah, gaji, belanja bahan dan alat tunai, bayar tempo.
- Catat uang masuk dan keluar lain secara manual (misal listrik).
- Saldo kas **dipisah per akun** (keputusan Denny, 20 Des 2026):
  - Akun kas: laci kasir tiap toko (tunai) dan tiap rekening bank. Daftarnya diatur admin per brand **[Menunggu om: daftar rekening dan laci]**.
  - Setiap baris `cash_movements` punya akun. Untuk penjualan, akun terisi otomatis dari toko dan cara bayar: tunai ke laci toko itu, transfer dan QRIS ke rekening yang diatur di pengaturan toko. QRIS masuk ke rekening tempat dananya cair.
  - Pindah dana antar akun (misal setor tunai dari laci ke bank, ambil uang dari bank untuk laci) dicatat sebagai "Pindah dana": keluar dari satu akun dan masuk ke akun lain dalam satu transaksi, jadi total kas tidak berubah dan tidak masuk laporan untung rugi.
  - Saldo harian dan bulanan per akun dan total semua akun.
  - **[Default]** Biaya admin bank atau potongan QRIS dicatat sebagai kas keluar kategori biaya dari rekening itu.
- Utang tempo supplier: total, dibayar, sisa, jatuh tempo. Tempo yang jatuh minggu ini muncul di Menunggu.
- Setiap baris menyimpan asalnya (`source_type`, `source_id`), jadi bisa dibuka sampai ke struk atau nota.

Selesai kalau saldo kas sama dengan jumlah baris mutasi dan semua transaksi otomatis tercatat.

### 4.13 Gaji staf dan kasbon

Dipakai: staf keuangan dengan izin lihat gaji. Minggu 5.

- Komponen gaji per staf: gaji pokok, tunjangan, potongan (`salary_components`).
- Kasbon staf di buku mutasi kasbon yang sama dengan penjahit, dipotong saat gajian.
- Gaji karyawan dibayar bulanan (keputusan Denny, 20 Des 2026). **[Default]** Tanggal gajian diatur di pengaturan brand.

```
gaji diterima = gaji pokok + Σ tunjangan − Σ potongan tetap + Σ tambahan manual − Σ potongan manual − potongan kasbon
```

- Tunjangan dan potongan tetap tiap bulan ada di `salary_components`. Tambahan dan potongan yang hanya sekali (bonus, persenan, THR, denda) dicatat sebagai tambahan dan potongan manual, aturannya di 4.7.
- Bayar gaji mencatat kas keluar dalam satu transaksi.
- Slip gaji PDF, hanya bisa dibuka oleh yang punya izin lihat gaji.
- Tidak termasuk: absen staf dan hitung pajak.

Selesai kalau gaji dan slip benar dan kolom gaji tidak pernah dikirim ke peran tanpa izin.

### 4.14 Laporan

Dipakai: owner, dan bagian tertentu untuk admin dan keuangan. Minggu 8.

Halaman laporan:
- Penjualan per hari, bulan, toko, kode model.
- Stok per lokasi.
- Produksi per tahap.
- HPP dan laba per model.
- Upah dan kasbon.
- Kas.
- Modal bahan dan alat terpakai.

Aturan:
- Pilihan tanggal, brand, dan lokasi. Unduh PDF atau Excel.
- Semua angka dihitung di database.
- Modal, HPP, dan laba hanya muncul untuk yang punya izinnya.
- Setiap angka bisa diklik sampai ke asalnya: struk, nota upah, surat jalan.

```
untung = penjualan − modal barang terjual − biaya
modal barang terjual = Σ (jumlah terjual × modal per pcs kode model)
```

**[Default]** "Biaya" adalah kas keluar dengan kategori biaya usaha (listrik, sewa, dan lain-lain), tidak termasuk belanja bahan, alat, dan upah yang sudah masuk ke modal per pcs, supaya tidak terhitung dua kali.

Ringkasan harian lewat notifikasi:
- Dikirim sebagai notifikasi Web Push, bukan email.
- Aplikasi dipasang sebagai PWA. Edge Function terjadwal mengirim notifikasi. Kunci VAPID dibuat otomatis dan disimpan di Vault database (`2026-12-26-notifikasi.md`).
- Menekan notifikasi membuka laporannya.
- Berjalan di Chrome Android. Di iPhone, aplikasi harus ditambahkan ke layar utama dulu (iOS 16.4 ke atas).
- Setiap orang mengizinkan notifikasi sekali.
- Daftar notifikasi di dalam aplikasi (ikon lonceng) menyimpan semuanya.
- Jam kirim dan isinya bisa diatur per brand.
- Teks di HP hanya jumlah, tanpa rupiah, karena tampil di layar terkunci.

Beranda owner: 3 sampai 4 angka penting: penjualan hari ini, kas, stok menipis. Angka modal dan HPP hanya untuk yang punya izinnya.

Selesai kalau semua laporan bisa diunduh, angkanya cocok dengan buku mutasi, dan notifikasi harian sampai di HP Android.

### 4.15 Fitur pendukung lintas modul

- **Daftar "Menunggu"** di beranda semua peran: pekerjaan yang menunggu orang itu, misal "3 potongan belum disetor", "2 staf baru minta akses". Sekali tekan langsung ke layarnya. Aturan apa yang dianggap menunggu dihitung di database.
- **Laporan masalah**: tombol "Laporkan masalah" di menu Akun mencatat laporan beserta layar, brand, versi aplikasi, dan error terakhir. Laporan dari grup WhatsApp dan dari PJ harian dicatat ke daftar yang sama oleh PJ atau Denny, dengan tanda sumbernya. Status Baru, Dikerjakan, Selesai, memakai warna status yang sama dengan seluruh aplikasi. Pelapor dapat notifikasi saat laporannya selesai. Laporan bulanan ke om diambil dari daftar ini.
- **Impor data awal** dari template Excel (lihat 10.2).
- **Panduan pertama kali** per peran, 3 sampai 5 tugas harian di Beranda, bisa diputar ulang dari menu Akun. Tiap tugas membuka halamannya di **Panduan**: langkah, gambar layar, dan tanya jawab, untuk semua fitur tiap peran, bisa dicari dan dicetak (`docs/keputusan/2026-12-27-panduan-staf.md`).
- **Pemantau error buatan sendiri** (lihat 7.5).

### 4.16 Cari, filter, dan urutkan per daftar

Semua berjalan di database. Kolom uang dan modal hanya bisa dicari, difilter, atau diurutkan oleh peran yang boleh melihatnya.

| Modul | Daftar | Cari | Filter | Urutkan |
|---|---|---|---|---|
| 4.1 Akun | Staf | nama, username | peran, status (aktif, menunggu, arsip), toko | nama, tanggal daftar |
| 4.17 Riwayat | Riwayat semua data | nama staf, nomor dokumen, kode model, nama data | staf, jenis aksi, modul, tanggal, pemberi izin | terbaru, terlama |
| 4.2 Bahan | Bahan | kode vendor, nama, singkatan | jenis, supplier, warna, satuan harga, aktif atau arsip, sisa habis | kode, nama, sisa yard, terakhir masuk |
| 4.2 Bahan | Bahan masuk (lot) | kode lot, kode bahan, supplier | supplier, tanggal, tunai atau tempo, sisa lot habis atau belum | tanggal, jumlah, harga |
| 4.2 Bahan | Supplier | nama, nomor | aktif atau arsip, punya tempo | nama, sisa tempo |
| 4.3 Alat | Alat | nama, kode | jenis, aktif atau arsip, stok menipis | nama, sisa |
| 4.3 Alat | Pembelian alat | nomor, nama alat, supplier | supplier, tanggal, tunai atau tempo | tanggal, total |
| 4.4 Cutting | Kartu WO | kode, kode pola, kain, tukang potong | status, tukang potong, bahan utama, ukuran, perubahan, tanggal | belum dipotong dulu, terbaru, terlama, kode |
| 4.4 Cutting | Tukang potong | nama, inisial | aktif atau arsip | nama, terbaru |
| 4.4 dan 4.9 Produk | Produk (kode model, potongan, dan stoknya) | kode model, warna | stok (masih ada, habis, belum masuk), lokasi, ukuran, warna, belum ada foto atau harga, tanggal potong, tukang potong, bahan utama, status (dipakai, diarsipkan, dibatalkan) | terbaru, terlama, kode, stok terbanyak |
| 4.5 HPP | Modal per pcs | kode model | status (sementara, final), kelengkapan, tanggal potong, ada rugi reject | kode, modal per pcs, rugi reject |
| 4.6 Jahit | Serah terima jahit | kode model, nomor potongan, nama penjahit | penjahit, status (di penjahit, sebagian setor, selesai), ukuran, ada reject, tanggal | tanggal serah, lama di penjahit, sisa belum setor |
| 4.6 Jahit | Menunggu diperiksa | nomor kartu, kode model, penjahit | sudah pernah diperiksa atau belum, tanggal setor | setor terlama, setor terbaru, kode model, pcs terbanyak |
| 4.6 Jahit | Potong upah | nomor kartu, kode model, penjahit | keputusan, tanggal periksa | terbaru, terlama, nama, potongan terbesar |
| 4.6 Jahit | Pekerja | kode, nama | pekerjaan, aktif atau arsip (ada kasbon menyusul) | kode, nama, terbaru (sisa kasbon menyusul) |
| 4.7 Upah dan kasbon | Upah penjahit | nama penjahit | periode Sabtu, status (belum dibayar, dibayar), penjahit | tanggal, total upah |
| 4.7 Upah dan kasbon | Buku kasbon satu orang | nomor dokumen, kas, catatan | jenis, tanggal | terbaru, terlama, jumlah terbesar |
| 4.7 Upah dan kasbon | Kasbon | nama penjahit | penjahit, status (berjalan, lunas, batal), tanggal | tanggal, sisa |
| 4.7 Upah dan kasbon | Tambahan dan potongan manual | nama orang, alasan | orang, jenis, pencatat, status (menunggu, dibayar, batal), tanggal | terbaru, jumlah |
| 4.8 Finishing | Pekerjaan finishing | kode model, nama pekerja | pekerjaan (buang benang, gosok, label, lipat, seri, pasang kancing), pekerja, status, tanggal | tanggal, jumlah pcs |
| 4.8 Finishing | Tarif finishing | nama pekerjaan, kode model | pekerjaan, tarif khusus model atau dasar | nama, tarif |
| 4.9 Stok | Mutasi stok | kode model, nomor dokumen | lokasi, jenis mutasi, tanggal | terbaru, terlama, kode model, pcs terbanyak |
| 4.9 Stok | Stok awal | kode model | lokasi, status, tanggal | terbaru, terlama, kode model, pcs terbanyak |
| 4.9 Stok | Stok opname | nomor opname, kode model | lokasi, status (berjalan, selesai, batal), ada selisih, tanggal | terbaru, jumlah selisih |
| 4.10 Kasir | Riwayat penjualan | nomor nota, nama pembeli, kode model | toko, kasir, cara bayar (tunai, transfer, QRIS), seri atau satuan, status (lunas, ada retur, batal), tanggal | terbaru, terlama, total |
| 4.10 Kasir | Pilih barang di kasir | kode model, warna | ukuran, warna, mode Kode atau Foto | paling laku, terbaru, kode |
| 4.10 Kasir | Retur | nomor retur, nomor nota, kode model | toko, kasir, status (tercatat, batal), tanggal | terbaru, terlama, total |
| 4.10 Kasir | Tutup kas | nama kasir, catatan | toko, kasir, status (pas, belum dicek, sudah dicek, batal), tanggal | terbaru, terlama, selisih terbesar |
| 4.11 Distribusi | Surat jalan | nomor surat jalan, kode model | dari lokasi, ke lokasi, status (dikirim, diterima, selisih), tanggal | terbaru, terlama, nomor, pcs terbanyak |
| 4.11 Distribusi | Pesanan | nomor pesanan, nama pemesan, kode model | jenis (wilayah, online), status (Baru, Dikemas, Dikirim, Diterima, batal), sudah dibayar atau belum, tanggal | terbaru, total |
| 4.11 Distribusi | Pembeli | nama, nomor HP | belanja lewat (reseller, online, toko), wilayah, belum lunas, status | terakhir belanja, nama, belanja terbanyak, belum dibayar terbesar, terbaru |
| 4.11 Distribusi | Belanja satu pembeli | nomor, tempat, kode model | jenis, belum lunas, tanggal, status | terbaru, terlama, nilai terbesar |
| 4.11 Distribusi | Retur pesanan | nomor retur, nomor pesanan, nama pemesan, kode model | jenis (wilayah, online), lokasi, status (tercatat, batal), tanggal | terbaru, terlama, total |
| 4.12 Keuangan | Kas masuk dan keluar | keterangan, nomor dokumen | akun kas (laci toko, rekening), jenis, kategori, tanggal | terbaru, jumlah |
| 4.12 Keuangan | Tempo dan utang | nama supplier, nomor dokumen | status (belum jatuh tempo, lewat jatuh tempo, lunas), supplier | jatuh tempo, sisa |
| 4.12 Keuangan | Pindah dana | keterangan, nomor dokumen | dari akun, ke akun, status (selesai, batal), tanggal | terbaru, jumlah |
| 4.13 Gaji | Gaji staf | nama staf | periode bulan, status (belum dibayar, dibayar), toko | nama, total |
| 4.13 Gaji | Kasbon staf | nama staf | status (berjalan, lunas, batal), tanggal | tanggal, sisa |
| 4.13 Gaji | Tambahan dan potongan manual | nama staf, alasan | staf, jenis, pencatat, status (menunggu, dibayar, batal), tanggal | terbaru, jumlah |
| 4.14 Laporan | Semua laporan | kode model, nama | rentang tanggal, toko atau lokasi, model, penjahit (sesuai laporan) | sesuai kolom yang ditekan di tabel |
| 4.15 Pendukung | Menunggu | judul pekerjaan | jenis pekerjaan | paling lama menunggu |
| 4.15 Pendukung | Laporan masalah | isi laporan, nama pelapor | sumber (aplikasi, WhatsApp, PJ harian), status (Baru, Dikerjakan, Selesai), tanggal | terbaru |
| 4.15 Pendukung | Draf | nama formulir, isi singkat, nama staf | jenis formulir, milik saya atau semua, yang terakhir mengisi | terakhir diubah |
| 4.15 Pendukung | Notifikasi | isi | sudah dibaca atau belum | terbaru |

### 4.17 Riwayat lengkap semua data

Aturan Denny, 24 Des 2026: "saya juga mau semuanya ada historynya lengkap, jika ada perubahan pun ada before dan afternya lengkap, siapa yang melakukan perubahan, kapan, siapa yang memberikan izin".

- **Semua tabel usaha dicatat.** Setiap tambah, ubah, arsip, pulihkan, dan batal masuk ke `audit_log` lewat trigger database di setiap tabel. Jadi tidak ada perubahan yang bisa lolos, termasuk dari fungsi database.
- **Isi setiap baris riwayat:**
  - apa: tabel, id data, nomor dokumen kalau ada, dan jenis aksi
  - sebelum dan sesudah: hanya kolom yang berubah, nilai lama dan nilai baru
  - siapa: staf yang melakukan
  - kapan: waktu server, ditampilkan dalam WIB
  - dari mana: jenis perangkat dan versi aplikasi
  - kenapa: alasan, wajib untuk batal, ubah harga, dan tambahan atau potongan manual
  - siapa yang memberi izin: owner yang memberikan izin khusus yang dipakai saat itu (misal izin ubah harga atau batal transaksi) beserta kapan izin itu diberikan
- **Pemberian dan pencabutan izin juga dicatat,** termasuk perubahan peran staf dan persetujuan akses staf baru.
- **Tidak bisa diubah atau dihapus.** `audit_log` hanya bisa ditambah. Tidak ada kebijakan RLS untuk ubah atau hapus, termasuk untuk owner. Penghapusan diam-diam di database ketahuan dari cadangan malam yang disimpan terpisah.
- **Tab Riwayat di setiap halaman detail.** Ditulis dalam kalimat biasa, misal "Harga jual Midi: Rp 185.000 → Rp 195.000, oleh Rina, 24 Des 14.20, izin dari owner". Nama kolom teknis tidak pernah tampil.
- **Daftar Riwayat untuk owner** dengan cari, filter (staf, jenis aksi, modul, tanggal, pemberi izin), dan urutkan.
- **Kolom rahasia tetap rahasia.** Nilai modal, HPP, upah, dan gaji di riwayat hanya tampil untuk yang punya izin melihatnya. Yang lain melihat "diubah" tanpa angka.
- **Draf ikut dicatat** (aturan Denny, 24 Des 2026: "historynya tercatat lengkap untuk keperluan audit"): siapa memulai, siapa melanjutkan, siapa mengambil alih, sebelum dan sesudah per sesi mengisi.
- **Tidak dicatat:** kata sandi.
- **[Default]** Riwayat disimpan selamanya. Ukurannya dipantau di laporan bulanan, dan kalau suatu saat terlalu besar, riwayat lebih dari 3 tahun dipindah ke file cadangan, tidak dihapus.

Selesai kalau setiap tabel usaha punya trigger riwayat, tab Riwayat tampil di setiap detail, dan tes membuktikan riwayat tidak bisa diubah atau dihapus serta kolom rahasia tidak bocor.

## 5. Data dan rumus

Detail tabel ada di `docs/model-data.md`.

### 5.1 Aturan data

- Setiap tabel usaha punya `brand_id NOT NULL`, indeks di `brand_id`, RLS aktif, kebijakan baca dan tulis, serta kolom `created_at` dan `created_by`.
- Semua nama tabel, kolom, fungsi, dan isi status memakai bahasa Inggris (keputusan Denny, 25 Des 2026). Padanan istilah usaha ada di `docs/glossary.md`.
- Uang disimpan sebagai bilangan bulat rupiah (`bigint`), tidak pernah desimal.
- Yard disimpan `numeric(12,2)`.
- Waktu disimpan `timestamptz`, ditampilkan dalam WIB.
- Stok, kas, dan kasbon memakai buku mutasi. Tidak ada angka saldo yang diubah tangan.
- Setiap baris mutasi menyimpan `source_type` dan `source_id`.
- **[Saran]** Kolom yang dicari memakai indeks `pg_trgm` supaya pencarian sebagian kata tetap cepat. Kolom yang sering difilter dan diurutkan diberi indeks gabungan dengan `brand_id`.
- Nomor dokumen dan kode model unik per brand.
- Ukuran tidak ditulis mati di kode, tapi dibaca dari tabel `sizes` milik brand.
- **[Default]** Pembulatan rupiah: hasil bagi (misal modal per pcs) dibulatkan ke rupiah terdekat hanya saat ditampilkan atau disimpan sebagai hasil akhir. Perhitungan antara memakai `numeric`.

### 5.2 Ringkasan rumus

| Hitungan | Rumus |
|---|---|
| Konversi panjang | 1 yard = 91,44 cm |
| Modal bahan per pcs (sementara, saat potong) | Σ (pemakaian × harga lot asal) / pcs hasil potong |
| Modal per pcs | (bahan + alat + upah + finishing + biaya lain) / pcs lolos |
| Rugi reject per pcs | modal per pcs − total modal / pcs hasil potong |
| Upah periode | Σ (pcs di kartu yang disetor × upah per pcs di kartu) |
| Upah finishing | Σ (pcs dikerjakan × tarif pekerjaan) |
| Finishing per pcs | total upah finishing kode model / pcs lolos |
| Upah dibayar | upah periode + tambahan manual − potongan manual − potongan kasbon |
| Sisa kasbon | Σ kasbon − Σ potongan − Σ pelunasan |
| Gaji diterima | pokok + tunjangan − potongan tetap + tambahan manual − potongan manual − potongan kasbon |
| Saldo stok | Σ mutasi stok per model, warna, ukuran, lokasi |
| Saldo kas per akun | Σ kas masuk − Σ kas keluar akun itu (pindah dana ikut dihitung) |
| Total kas | Σ saldo semua akun |
| Untung | penjualan − modal barang terjual − biaya |

Semua rumus wajib punya tes dengan angka contoh dari lampiran surat kesepakatan.

## 6. Kebutuhan non-fungsional

- **Kecepatan**: halaman terbuka di bawah 2 detik di HP Android kelas menengah dengan 4G.
- **Perangkat**: satu aplikasi web yang menyesuaikan HP, tablet, dan laptop. Tata letak mengikuti lebar layar, bukan jenis alat.
- **Browser**: Chrome Android (wajib untuk struk Bluetooth dan notifikasi), Safari iPhone 16.4 ke atas untuk notifikasi setelah ditambah ke layar utama, Chrome atau Edge di laptop.
- **PWA**: bisa dipasang di layar HP seperti aplikasi, tetap memakai internet. Tidak ada mode tanpa internet.
- **Ketersediaan**: dipantau dari luar (UptimeRobot) untuk maryam dan dev.
- **Cadangan**: harian, plus salinan malam, uji pulihkan sebulan sekali.
- **Rilis**: di luar jam sibuk toko.
- **Zona waktu**: WIB untuk semua tampilan dan laporan.
- **Bahasa**: tampilan dalam bahasa Indonesia.
- **Aksesibilitas**: teks minimal 16 px, kontras dijaga di mode terang dan gelap, semua yang bisa ditekan minimal seukuran ujung jari, ikon selalu dengan label.

## 7. Arsitektur dan keamanan

Detail di `docs/arsitektur.md`.

### 7.1 Stack

| Bagian | Pilihan |
|---|---|
| Bahasa | TypeScript strict, tanpa `any` |
| Tampilan | React + Vite, aplikasi satu halaman (SPA) |
| Komponen | shadcn/ui + Tailwind, warna dan logo brand dari token tema |
| Halaman | TanStack Router |
| Data | TanStack Query + supabase-js. Kunci query selalu memuat brand |
| State kecil | Zustand, hanya keranjang kasir dan pilihan tampilan |
| Form | React Hook Form + Zod. Pesan error di bawah isian, dari `messages.ts` |
| Rapi kode | Biome (format + lint) |
| Database, login, file | Supabase server Singapura: Postgres, Auth, RLS, Storage |
| Logika bisnis | Fungsi Postgres (RPC) dalam satu transaksi |
| Kunci rahasia dan layanan luar | Supabase Edge Functions |
| PDF | @react-pdf/renderer di browser |
| Excel | write-excel-file di browser (`docs/keputusan/2026-12-26-laporan.md`) |
| Struk | Web Serial (Bluetooth klasik) atau Web Bluetooth di Chrome Android, QZ Tray di laptop |
| Notifikasi | PWA + Web Push, dikirim Edge Function terjadwal |
| Tes | Vitest, Playwright, tes SQL untuk RLS dan fungsi database |
| Pemantau error | Buatan sendiri (tabel `error_logs`), UptimeRobot |
| Hosting | Cloudflare, paket gratis, untuk dev dan production |
| Repo | GitHub publik (keputusan 25 Des 2026). Di akun Denny selama pembangunan, lalu dipindah ke organisasi usaha om |

### 7.2 Lingkungan

| | Staging | Production |
|---|---|---|
| Alamat | maryam-dev.bynamed.com | maryam.bynamed.com |
| Branch | dev | main |
| Database | Proyek Supabase sendiri, data contoh | Proyek Supabase sendiri, data asli |
| Paket | Gratis cukup | Supabase Pro sebelum hari dipakai |

- Alamat dipilih Denny, 25 Des 2026. Cara deploy di `docs/deploy.md`.
- Satu alamat dev untuk semua brand. Brand yang dibuka dipilih dari menu yang hanya muncul di dev.
- Subdomain hanya menentukan brand yang dibuka di tampilan. Keamanan tetap dari RLS.

### 7.3 Keamanan (aturan 7)

- RLS aktif di semua tabel, default menolak, dan dites otomatis di setiap PR.
- Hak akses per peran dicek di database, bukan hanya di menu.
- Setiap peran hanya menerima kolom yang boleh dilihatnya, lewat view atau fungsi database.
- Kolom modal, HPP, upah, dan gaji tidak pernah dikirim ke peran yang tidak berhak, jadi tidak terlihat juga di devtools (tab Network).
- Kunci `service_role` hanya di Edge Functions dan GitHub Actions, tidak pernah di kode tampilan.
- Aplikasi memakai kata sandi saja, tanpa verifikasi dua langkah (keputusan Denny, 25 Des 2026). Akun infrastruktur tetap memakainya.
- Login dibatasi percobaannya, dan sesi habis kalau lama tidak dipakai.
- Semua perubahan data tercatat di `audit_log` lewat trigger, hanya bisa ditambah, tidak bisa diubah atau dihapus (lihat 4.17).
- Cadangan harian dan salinan malam, uji pulihkan sebulan sekali.
- Pemeriksa keamanan Supabase (advisor) dicek sebelum setiap rilis ke main.
- Dilarang menyusun SQL dari teks. Kalau terpaksa, pakai `format()` dengan `%L` dan `%I`.
- Fungsi `security definer` wajib `set search_path` dan cek peran.
- Dilarang `dangerouslySetInnerHTML`.
- Semua isian dicek Zod di form dan constraint di database.
- Upload dibatasi jenis dan ukuran file. Folder storage pakai RLS per brand.
- Dependabot aktif. Header keamanan (CSP) dipasang di Cloudflare.
- Repo publik. Rahasia di pengaturan Cloudflare, Supabase, dan GitHub, tidak pernah di file.
- Data asli usaha tidak boleh masuk ke repo, seed, tes, atau contoh.

### 7.4 Cadangan data

- Cadangan harian bawaan Supabase Pro.
- Salinan kedua setiap malam lewat GitHub Actions (`pg_dump`), disimpan di penyimpanan milik usaha om. Pakai versi yang dikunci, jangan `latest`.
- Uji pulihkan sebulan sekali, ke database kosong yang lalu dihapus, bukan ke dev.
- Cadangan manual sebelum setiap migrasi ke production.

### 7.5 Pemantau error

- Tabel `error_logs` di Supabase, diisi lewat satu fungsi database dari tampilan dan Edge Functions.
- Error yang sama digabung berdasarkan pesan dan layar: tambah jumlah dan waktu terakhir.
- Isi tanpa data pribadi: id staf, brand, layar, versi aplikasi, pesan, potongan stack. Dibatasi jumlahnya per menit per staf.
- Kalau gagal terkirim, disimpan sementara di HP lalu dikirim ulang.
- Ringkasan harian error baru dikirim ke Denny lewat email dari Edge Function.
- Source map disimpan privat.
- UptimeRobot gratis mengecek aplikasi bisa dibuka dari luar.

**[Default]** Rincian desain error di atas adalah default kami, keputusan Denny adalah "buatan sendiri".

## 8. Tampilan

Detail di `docs/tampilan-dan-teks.md`.

### 8.1 Navigasi

- HP dan tablet tegak: beranda tiap peran berisi 2 sampai 6 pintasan besar. Di bawah ada bar: **Beranda, Cari, Menu, Akun**.
- Menu berisi sembilan bagian, masing-masing dengan satu kalimat penjelasan, sesuai peran (`docs/keputusan/2026-12-26-sembilan-menu.md`).
- **Cari** menemukan semua data dan fitur dari satu kotak, sesuai peran. Di laptop juga lewat Ctrl+K (`docs/keputusan/2026-12-25-pencarian-utama.md`).
- Tablet mendatar dan laptop: menu samping selalu tampil.
- **Tombol kembali di HP** (aturan Denny, 24 Des 2026): tidak menutup aplikasi. Tombol kembali menutup modal, lembar, atau filter yang sedang terbuka, kalau tidak ada membuka halaman sebelumnya. Di Beranda aplikasi tetap terbuka. Formulir yang ditinggal tersimpan sebagai draf, tanpa pertanyaan. Halaman yang dibuka dari notifikasi punya halaman induk untuk kembali. Batas browser: sebelum layar disentuh pertama kali setelah aplikasi dibuka, Chrome Android masih bisa menutup aplikasi lewat tombol kembali. Rinciannya di `docs/tampilan-dan-teks.md`.
- Beranda semua peran: tugas utama, daftar "Menunggu", lalu tombol tugas lain. Beranda owner: yang butuh keputusannya, barang lagi di mana, 4 angka penting, 4 tombol yang sering dibuka, lalu pekerjaan yang menunggu tim (`docs/keputusan/2026-12-26-beranda-dan-petunjuk.md`).

### 8.2 Gaya

- Dasar bersih dan tenang: latar putih atau abu sangat terang, jarak lega, tombol besar.
- Warna brand hanya sebagai aksen: bagian atas layar, tombol utama, menu aktif, garis dan ikon kecil. Tulisan tidak diletakkan di atas latar berwarna yang luas.
- Tabel laporan di laptop boleh lebih padat, asal muat di layar.
- **Tanpa geser ke samping** (aturan Denny, 24 Des 2026: "ga semua user akan sadar jika ada scroll x nya"). Di HP, tabel tampil sebagai kartu bertumpuk, label filter, tombol ukuran dan warna turun ke baris berikutnya, dan isian per ukuran dan warna disusun ke bawah. Laporan lebar tampil sebagai kartu di HP. Di laptop, staf bisa memilih kolom yang tampil, dan isi lengkapnya lewat Excel atau PDF. Tes otomatis di lebar 360 px menolak halaman yang lebih lebar dari layar. Rinciannya di `docs/tampilan-dan-teks.md`.
- Warna resmi tiap brand disimpan di pengaturan brand. Aplikasi mengecek kontras sendiri dan sedikit menggelapkan warna yang terlalu pucat. Nuansa terang dan gelap dibuat otomatis dari satu warna. Warna Maryam diambil dari pink di logonya, yang sudah ada di aplikasi Doubleco (Denny, 25 Des 2026).
- Huruf disimpan di aplikasi sendiri, tidak dari layanan luar. **[Default]** Hanken Grotesk, setelah dicek punya angka sejajar dan huruf tebal lengkap. Huruf khas brand hanya di logo.
- Tulisan biasa minimal 16 px, angka uang lebih besar. Tombol utama sekitar 52 px. Pilihan "Teks besar" di menu Akun.
- Terang dan gelap mengikuti pengaturan HP, dengan pilihan Ikut HP, Terang, Gelap di menu Akun. Semua warna hanya lewat token tema (dijaga aturan lint). Kontras dicek di kedua mode. Foto produk, struk, dan PDF selalu berlatar terang.
- Ikon tugas dan fitur digambar khusus untuk Maryam (gamis, gulungan bahan, gunting, mesin jahit), SVG satu gaya, satu folder. Ikon kecil umum dari kumpulan ikon shadcn/ui. Selama pembangunan dipakai ikon sementara. Setiap tombol tugas tetap punya tulisan.
- Status berupa label bertulisan dengan warna tetap: abu draf, kuning menunggu, biru diproses, hijau selesai, merah dibatalkan atau kurang.

### 8.3 Dokumen cetak

- Satu template per jenis dokumen (struk, nota, surat jalan, slip gaji, laporan), diisi dari pengaturan brand: logo, nama, alamat, WhatsApp, catatan kaki.
- Struk hitam putih untuk printer thermal 58 atau 80 mm, logo versi hitam putih.
- Nota, surat jalan, slip gaji: PDF rapi dengan logo dan aksen warna brand, selalu latar terang.
- Brand baru cukup mengisi pengaturannya.

### 8.4 Teks di aplikasi

- Semua teks layar di `src/shared/messages.ts`.
- Satu kata kerja per tombol: Simpan, Kirim, Bayar, Batal.
- Istilah gudang dan toko: setor, reject, kasbon, tempo, yard.
- Pesan error memakai bahasa Indonesia yang sangat sederhana, supaya orang awam langsung paham (aturan Denny, 24 Des 2026). Polanya: apa yang terjadi + apa yang bisa dilakukan, tanpa kode atau istilah teknis. Contoh: "Stok standar tinggal 3. Kurangi jumlahnya." Semua kode error database dan jaringan diubah ke kalimat biasa di satu tempat, dan detail teknisnya dicatat ke `error_logs`. Daftar contoh ada di `docs/tampilan-dan-teks.md`.
- Setelah simpan cukup "Tersimpan".
- Setiap loading terlihat bersih (aturan Denny, 24 Des 2026): tata letak tidak meloncat, skeleton untuk daftar dan halaman, garis tipis di atas saat pindah halaman, indikator baru muncul setelah sekitar 300 milidetik, tombol yang sedang memproses menampilkan putaran kecil dan tidak bisa ditekan dua kali.
- Library boleh dipakai kalau sangat membantu, dengan syarat populer, terawat, lisensi jelas, ukuran wajar, dan alasannya dicatat.
- Dilarang: "Berhasil!", "Mohon maaf", "Silakan", emoji, tanda seru.
- Tidak ada kalimat penjelasan kalau label sudah cukup. Teks bantuan hanya di kolom yang sering salah, satu baris.

### 8.5 Prinsip mudah dipakai

- Satu layar, satu tugas. Satu tombol utama per layar, besar, di bawah, terjangkau jempol.
- Salah bisa diperbaiki: setelah simpan ada tombol Batalkan, transaksi dibatalkan dengan alasan.
- Konfirmasi hanya untuk yang tidak bisa diulang, misal bayar upah atau tutup akun.
- Rupiah selalu dengan titik ribuan.
- Sebelum fitur dirilis, 2 sampai 3 staf asli mencoba di HP mereka sendiri tanpa diajari.

## 9. Aturan kerja di repo

Ringkasan. Versi perintah ada di draf `CLAUDE.md`.

1. **CLAUDE.md pendek, detail di docs.** Setiap aturan satu baris perintah.
2. **Branch main + dev + branch fitur pendek.** Satu PR untuk satu fitur atau satu perbaikan, masuk ke dev dulu. Merge hanya kalau cek tipe, lint, tes, tes RLS, dan build lolos. Squash merge. Branch fitur dihapus setelah merge. Rilis ke main di luar jam sibuk toko, dengan catatan di CHANGELOG.
3. **Perubahan database hanya lewat `supabase/migrations`.** Migrasi yang sudah jalan tidak diedit. Tabel baru wajib `brand_id` + RLS + indeks. Jalankan di dev, buat cadangan, baru production. Hapus atau ganti nama kolom dalam dua tahap. Setelah migrasi, generate ulang tipe TypeScript.
4. **Tes lengkap.** Setiap fitur wajib tes hitungan, tes tampilan, dan tes alur di PR yang sama. **[Default]** cakupan kode minimal 80%, CI gagal kalau turun. Setiap tabel baru wajib tes RLS. Setiap bug diperbaiki bersama tes yang mencegahnya muncul lagi. Tes tampilan mencari elemen lewat label yang dilihat staf.
5. **Semua teks layar di satu file** `src/shared/messages.ts`.
6. **Logika di backend.** Hitungan dan transaksi di fungsi database, Edge Functions hanya untuk kunci rahasia dan layanan luar. CRUD lengkap. Arsip untuk master, batal dengan alasan untuk transaksi. **[Default]** maksimal 200 baris per file. Pakai ulang komponen yang ada. Tanpa komentar di kode. Tipe database digenerate. Tanpa `console.log` dan kode mati di main.
7. **Keamanan** sesuai bagian 7.3.

Cara Claude bekerja:
- Setiap sesi mulai dengan membaca `CLAUDE.md` dan file docs fitur yang dikerjakan.
- Satu sesi untuk satu fitur, hasilnya satu PR.
- Migrasi ke production, merge ke main, dan perubahan pengaturan akun selalu menunggu persetujuan Denny.
- Keputusan baru langsung dicatat di `docs/keputusan/`.
- Setiap PR ikut memperbarui docs kalau alur atau tabel berubah.

## 10. Rencana pembangunan

### 10.1 Jadwal 9 minggu

Modul lengkap satu per satu, mengikuti urutan produksi. Setiap modul selesai lengkap (daftar, detail, ubah, hapus atau batal, tes, tampilan) sebelum pindah, dan langsung disambungkan ke modul sebelumnya. Demo singkat ke om di dev setiap akhir minggu. Kalau jadwal mundur, yang ditunda adalah pemanis, bukan modul.

| Minggu | Modul | Hasil yang bisa dilihat om |
|---|---|---|
| 1 | Fondasi: repo, CI, Supabase dev, daftar dan setujui staf, peran dan izin, pengaturan brand dan tema, navigasi, pantau error, cadangan | Bisa login, owner menyetujui staf, beranda per peran |
| 2 | Bahan dan purchasing alat: vendor, bahan (kode vendor, jenis, singkatan), pembelian per lot, stok bahan, alat | Bahan masuk tercatat per lot, stok bahan terlihat |
| 3 | Cutting dan HPP bahan: model, bahan per model, kode model, catat potong dengan lot tertua | Potongan W-002-VCS dengan HPP bahannya |
| 4 | Jahit dan finishing: serah terima, setor, reject | Posisi setiap potongan terlihat, daftar Menunggu jalan |
| 5 | Upah, kasbon, dan gaji: upah dari setor, potong kasbon, slip gaji PDF | Upah dan slip gaji tiap penjahit |
| 6 | Stok dan distribusi: barang jadi masuk stok, Kirim dan Terima, stok per lokasi, stok opname | Stok per toko dan gudang |
| 7 | Kasir: mode Kode dan Foto, pembayaran, struk Bluetooth | Jualan dan struk keluar dari HP kasir |
| 8 | Keuangan dan laporan: kas, laporan, ringkasan harian lewat notifikasi, angka di beranda owner | Laporan lengkap dan notifikasi harian |
| 9 | Penyangga: tes di HP Android dan printer asli, impor data awal, pelatihan, perbaikan, naik ke Supabase Pro, hari dipakai | Aplikasi siap dipakai dengan data asli |

Catatan:
- Persiapan om di minggu 1 (domain, email usaha, kode warna atau logo) menentukan apakah minggu 1 selesai tepat waktu.

### 10.2 Data awal

- Bahan, model, penjahit, saldo kasbon, dan stok barang jadi dimasukkan lewat template Excel yang diisi tim om sejak minggu 1, lalu diimpor.
- **[Default]** Template juga memuat: tukang potong, kode model dan harga jual, upah per kode model, alat, sisa utang tempo, gaji tiap staf, saldo kas awal, biaya puring dan bordir, pekerja finishing, daftar pekerjaan finishing dan tarifnya (sesuai daftar data awal di pasal 6 surat kesepakatan).
- Saat impor, aplikasi mengecek isiannya (kode bahan dobel, ukuran salah tulis, angka kosong) dan menunjukkan baris mana yang perlu dibetulkan sebelum ada data yang masuk.
- Template yang sama dipakai Ameena dan Chaira nanti.
- Di hari dipakai, tim om menghitung cepat stok barang jadi supaya angkanya cocok dengan barang fisik.

### 10.3 Pelatihan

- PJ harian dilatih paling dulu dan paling lengkap.
- Tiap kelompok (kasir, penjahit, gudang, dan lainnya) dilatih sekitar 15 sampai 30 menit, hanya untuk tombol miliknya, langsung mencoba di dev dengan data contoh.
- Tugas harian peran itu, 3 sampai 5, tampil di Beranda saat pertama kali membuka dengan akun asli, bisa diputar ulang dari menu Akun.
- Video pendek per tugas bisa ditambah kalau dibutuhkan.
- Panduan pemakai per peran dengan gambar layar ada di aplikasi, dan dicetak dari **Panduan** untuk diserahkan ke om bersama CHANGELOG.

### 10.4 Hari dipakai

- Pindah penuh sekaligus. Mulai hari itu semua dicatat di aplikasi, catatan lama ditutup.
- **[Saran]** Pengaman ringan tanpa kerja dobel:
  - Cadangan database tepat sebelum mulai.
  - Akhir hari pertama sampai akhir minggu pertama: kasir menutup kas harian dengan menghitung uang fisik, gudang mengecek beberapa model secara acak.
  - Denny siaga di hari pertama.
  - Hari dipakai di awal minggu yang tidak ramai, bukan menjelang Lebaran.

### 10.5 Serah terima dan perawatan

- Om bisa login sendiri ke email usaha, domain, Supabase, hosting, dan GitHub.
- Repo dipindah dari akun Denny ke organisasi usaha om saat serah terima.
- Cadangan dicek dengan uji pulihkan.
- Panduan pemakai per peran dan CHANGELOG diserahkan.
- Denny tetap anggota semua akun untuk perawatan.
- **[Default]** Laporan singkat bulanan ke om: aplikasi aktif, cadangan aman, error yang diperbaiki, yang baru di CHANGELOG, dan isi daftar Laporan masalah.

## 11. Kriteria selesai

### 11.1 Per modul

Satu modul dianggap selesai kalau semua ini benar:

- Daftar, detail, tambah, ubah, dan arsip atau batal jalan.
- Setiap daftar modul punya cari, filter, dan urutkan sesuai 4.16, berjalan di database, dengan tes untuk hasil dan untuk kolom rahasia.
- Rumus modul punya tes unit dengan angka contoh, dan lolos.
- Setiap tabel baru punya tes RLS: brand lain tidak bisa baca atau tulis, peran tanpa izin tidak menerima kolom rahasia.
- Tes alur Playwright untuk alur utama modul lolos.
- Tampilan dicek di HP, tablet, dan laptop, di mode terang dan gelap.
- Tidak ada halaman yang perlu digeser ke samping di lebar 360 px (tes otomatis lolos).
- Setiap tabel baru punya trigger riwayat, dan halaman detailnya punya tab Riwayat.
- Tombol kembali di HP menutup modal dan kembali ke halaman sebelumnya, tidak menutup aplikasi (tes otomatis lolos).
- Setiap formulir modul punya draf otomatis, dan tes memastikan draf tidak mengubah stok, kas, atau laporan.
- Semua teks ada di `messages.ts` dan lolos aturan teks.
- Tersambung dengan modul sebelumnya (misal cutting mengurangi sisa bahan).
- Dicoba di dev dengan dua brand contoh, tanpa kebocoran data antar brand.
- `docs/fitur/<nama>.md` dan `docs/model-data.md` diperbarui.
- Didemokan ke om di dev.

Kriteria khusus tiap modul ada di akhir bagian 4.1 sampai 4.14.

### 11.2 Siap hari dipakai

- Semua 14 modul selesai.
- Alur bahan masuk sampai laporan dites otomatis dan lolos.
- Dicoba di HP Android kelas menengah dan printer struk Bluetooth yang dipakai toko.
- 2 sampai 3 staf asli mencoba tanpa diajari.
- Data awal sudah diimpor dan dicek.
- Supabase Pro aktif di production. Cadangan malam jalan dan sudah diuji pulihkan.
- Pemeriksa keamanan Supabase bersih.
- UptimeRobot aktif.

## 12. Di luar cakupan

- Brand lain (Ameena, Chaira) dan laporan gabungan brand atau pusat. Butuh kesepakatan baru.
- Absen staf dan hitung pajak.
- Aplikasi di Play Store atau App Store.
- HP, komputer, dan printer struk.
- Mode tanpa internet.
- Pemindaian barcode atau QR (data sudah disiapkan supaya bisa ditambah nanti).
- Ringkasan ke WhatsApp, perbandingan antar brand (ide fitur lanjutan, berbayar).
- Fitur baru di luar daftar pasal 1. Permintaan di luar daftar ditulis, diberi harga, dan disetujui dulu.

## 13. Yang masih ditunggu

### 13.1 Dari om

| Hal | Untuk apa | Kapan |
|---|---|---|
| Nama domain usaha | Alamat dev dan maryam | Minggu 1 |
| Email usaha khusus aplikasi | Pemilik akun Supabase, Cloudflare, domain, GitHub | Minggu 1 |
| Satu penanggung jawab | Bertanya, kirim data, setujui hasil | Minggu 1 |
| Kode warna resmi Maryam atau file logo yang tajam | Warna aksen dan logo | Sudah ada, dari aplikasi Doubleco |
| Koreksi daftar peran | Peran dan menu | Minggu 1 sampai 2 |
| Nama PJ harian | Pelatihan dan laporan masalah | Sebelum minggu 9 |
| Data awal lewat template Excel | Impor | Minggu 1 sampai 4 |
| Daftar rekening bank dan laci kasir per toko | Akun kas | Minggu 1 sampai 4 |
| Daftar staf pemakai | Akun staf | Minggu 6 |
| Model printer struk (58 atau 80 mm, BLE) | Lebar struk dan tes | Sebelum minggu 7 |
| HP atau komputer dan internet tiap staf | Pemakaian | Minggu 7 |
| Waktu uji coba dan pelatihan | Pelatihan | Minggu 9 |

### 13.2 Untuk dicek ke Denny

Tidak ada lagi hal besar yang menunggu keputusan. Sisa tanda **[Default]** adalah rincian kecil yang boleh dipakai apa adanya.

Sudah diputuskan: kartu yang disetor dibayar penuh, dan rusak permanen dipotong kalau owner setuju (4.7); modal per pcs dibagi ke pcs lolos dengan rincian rugi reject (4.5); biaya finishing dari upah borongan per pekerjaan (4.8); upah borongan tiap Sabtu dan gaji karyawan bulanan (4.7, 4.13); saldo kas dipisah per akun (4.12); satu seri = satu pcs tiap warna dalam satu ukuran, dengan harga jual per ukuran (4.10); tarif finishing dasar dengan tarif khusus per model (4.8).

