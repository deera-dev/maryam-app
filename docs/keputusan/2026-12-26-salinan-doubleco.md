# Salinan Doubleco untuk uji coba, 26 Desember 2026

**Kata Denny:** Doubleco "mau tetap dipakai karena penggunanya sudah nyaman". Lalu "Mulai uji cobanya" untuk usul langkah pertama: salinan tampilan Doubleco yang memakai database dev Maryam, supaya penggunanya bisa mencoba.

Ini baru uji coba. Doubleco yang dipakai sehari-hari, repo, dan databasenya tidak disentuh. Pindah sungguhan ke data Maryam diputuskan terpisah.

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
| Hasil potong | Dicatat tanpa warna dan tanpa pemakaian kain. Stok kain tidak berkurang dan HPP-nya belum lengkap |
| Pemeriksaan | Perbaikan dan rusak wajib pilih penyebab |
| Cicilan kasbon | Tidak bisa lebih besar dari sisa kasbon |
| Tandai dibayar, kasbon tunai, cicilan tunai | Mengurangi atau menambah kas, jadi butuh kas atau rekening di Pengaturan Maryam |
| Upah finishing | Ikut tampil sebagai tambahan di gajian Sabtu |
| Tarif | Tidak bisa berlaku mundur |
| Hapus | Semua jadi batal atau tidak aktif, riwayatnya tersimpan |
| Produk, kode pola, warna | Tidak ditambah dari Master Data, muncul dari WO dan penerimaan bahan |
| Tanda "sudah dicetak" | Hanya di kartu jahit |

## Belum diputuskan

Siapa yang mengisi kain untuk hasil potong yang dicatat dari sini. Sekarang potongannya memakai warna "Belum dicatat", dan setelah kartunya dibuat kainnya belum bisa disusulkan.
