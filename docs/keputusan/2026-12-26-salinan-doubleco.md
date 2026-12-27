# Salinan Doubleco untuk uji coba, 26 Desember 2026

**Kata Denny:** Doubleco "mau tetap dipakai karena penggunanya sudah nyaman". Lalu "Mulai uji cobanya" untuk usul langkah pertama: salinan tampilan Doubleco yang memakai database dev Maryam, supaya penggunanya bisa mencoba.

Ini baru uji coba. Doubleco yang dipakai sehari-hari, repo, dan databasenya tidak disentuh. Pindah sungguhan ke data Maryam dan aturan memakai dua aplikasi sekaligus ada di `2026-12-27-dua-pintu-satu-data.md`.

## Bentuknya

- Kodenya di folder `doubleco/`, alamatnya `doubleco-coba.bynamed.com`, Worker sendiri bernama `maryam-doubleco-trial`. Hanya dibangun dari branch `dev`, jadi selalu memakai database dev.
- Layarnya disalin dari Doubleco dan sebisa mungkin tidak diubah, supaya gampang dibandingkan dengan aslinya. Karena itu folder `doubleco/src/features` dan `doubleco/src/shared` boleh lebih dari 200 baris per berkas dan memakai komentar serta teks bawaannya.
- Bagian server Doubleco diganti `doubleco/src/server`. Tiap tombol diterjemahkan ke fungsi database Maryam, dijalankan sebagai orang yang masuk. Hak akses, rumus upah, buku kasbon, dan riwayatnya milik Maryam, bukan salinan kedua.
- Yang belum ada di Maryam ditambah di database: `work_order_wages` (kategori dan upah khusus sejak WO dibuat) dan fungsi berawalan `doubleco` untuk bacaan dan langkah gabungan.
- Tandanya: pita kuning "UJI COBA" di semua layar, tulisan "UJI COBA" di semua cetakan, dan tidak muncul di mesin pencari.

## Masuk

Memakai akun Maryam, nama pengguna dan kata sandi yang sama. Kode aktivasi Doubleco tidak dipakai. Staf produksi harian cukup peran jahit dan potong. Tarif, ukuran, tukang potong, CMT, dan upah khusus butuh admin. Potongan rusak hanya diputuskan owner.

## Yang berbeda dari Doubleco

| Bagian | Di salinan ini |
|---|---|
| Nomor WO dan kode produk | Dibuat Maryam, misalnya W-187-VCS. Tidak diketik |
| Kode bahan | Harus 3 huruf |
| WO yang sudah dipotong | Terkunci, tidak bisa diubah |
| Hasil potong | Dicatat tanpa warna dan tanpa pemakaian kain. Kainnya diisi gudang bahan di Maryam, sampai itu stok kain belum berkurang dan HPP-nya belum lengkap |
| Pemeriksaan | Perbaikan dan rusak wajib pilih penyebab |
| Cicilan kasbon | Tidak bisa lebih besar dari sisa kasbon |
| Tandai dibayar, kasbon tunai, cicilan tunai | Mengurangi atau menambah kas, jadi butuh kas atau rekening di Pengaturan Maryam |
| Upah finishing | Ikut tampil sebagai tambahan di gajian Sabtu |
| Tarif | Tidak bisa berlaku mundur |
| Hapus | Semua jadi batal atau tidak aktif, riwayatnya tersimpan |
| Produk, kode pola, warna | Tidak ditambah dari Master Data, muncul dari WO dan penerimaan bahan |
| Tanda "sudah dicetak" | Hanya di kartu jahit |

## Kain untuk hasil potongnya

**Kata Denny:** "Gudang bahan isi di Maryam". Layar Doubleco tidak berubah.

- Potongan dari Doubleco yang belum ada kainnya muncul di Menunggu milik gudang bahan, admin, dan owner. Sekali tekan membuka **Isi kain potongan** (`/fabrics/cuts`), juga ada di menu Bahan.
- Satu tabel untuk semua kode yang menunggu. Kain utama, kain kombinasi dari WO, dan warna yang masih ada stoknya sudah terisi, tinggal ketik yard. Yang dikosongkan tidak ikut disimpan.
- Stok kain berkurang dari lot paling lama, sama seperti Catat potong. HPP ikut terhitung.
- Kalau warnanya cuma satu, semua pcs dan kartu jahitnya ikut warna itu. Kalau lebih, gudang mengisi pcs tiap warna, jumlahnya harus sama dengan hasil potong. Ukuran dan kartu dibagi sebanding, karena satu ampar berisi semua ukuran **[Default]**.
- Warnanya boleh diisi sampai barangnya diserahkan ke gudang, juga sesudah kartunya diperiksa. **Kata Denny, 27 Desember 2026:** "Boleh". Hasil periksa yang sudah ada, barang rusak di finishing, dan penyerahan yang dibatalkan ikut dibagi sebanding ke tiap warna. Jumlah tiap putaran periksa dan usul potongan upah tidak berubah **[Default]**.
- Sesudah diserahkan, kainnya tetap tercatat tapi pcs-nya tetap "Belum dicatat". Layarnya menulis alasannya di kotak yang tertutup. Sama juga kalau barang rusak di finishing terlalu banyak untuk satu warna **[Default]**.
- Kartu tambahan dari Doubleco setelah kainnya diisi ikut warna yang sudah ada.
- Yang mengisi bisa membetulkan sendiri dalam 15 menit lewat Betulkan potongan. Setelah itu butuh izin Batalkan transaksi.
- Kode lama yang dipindahkan dari Doubleco tidak ikut menunggu, karena kainnya sudah habis sebelum stok awal dihitung.

Di database: kolom `product_models.is_counted_by_cards` menandai potongan yang jumlahnya mengikuti kartu. Bacaannya `list_unfilled_cuts`, simpannya `record_cut_fabrics`.
