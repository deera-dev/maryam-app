# Kain dan puring dari buku potongan, 27 Desember 2026

Denny: semua bahan dijual per yard. Buku potongan menulis "puring terpakai sekian cm, m, atau yard untuk sekian baju". Apa pun satuannya dikonversi ke yard, baru terlihat pemakaiannya berapa rupiah.

**Cara hitungnya, dan selalu ditulis di layar:**

- yard = cm / 91,44 (meter dikali 100 dulu)
- modal per baju = yard x harga per yard / untuk berapa baju

Contoh: 350 cm untuk 4 baju, Rp 15.000 per yard. 350 / 91,44 = 3,8276 yard, x Rp 15.000 / 4 = Rp 14.354 per baju.

**Di mana bisa diisi begitu:**

- **Isi HPP**, bagian Kain dan puring. Tiap kain dan puring satu baris. Harganya terisi dari harga beli terakhir dan boleh diganti.
- **Isi HPP banyak kode**, tabel kedua "Kain dan puring". Nama yang dikosongkan berarti kain utamanya, harga yang dikosongkan ikut harga beli terakhir.
- **Catat potong** dan **Betulkan potongan**, kotak "Untuk berapa baju" per kain. Totalnya = terpakai / untuk berapa baju x hasil potong, lalu stok berkurang sebanyak itu. Kotak yang kosong berarti jumlahnya sudah untuk semua baju, sama seperti sebelumnya.
- **Isi kain potongan**, kolom Satuan dan Untuk berapa baju.

**Aturannya:**

- Bahan yang dihitung per panel tetap per panel.
- Kain utama dihitung dari hasil potong warnanya sendiri. Kain lain yang cuma satu warna dihitung untuk semua baju. Kalau warnanya lebih dari satu, isi tiap warna dipakai di berapa baju.
- **Yang tercatat tetap menang, dan tidak ada yang dihitung dua kali.** Kain utama yang diketik tidak dihitung begitu kain utamanya tercatat di potongan. Puring yang diketik tidak dihitung begitu ada puring yang tercatat. Kain lain yang diketik tidak dihitung begitu kain itu sendiri tercatat.
- Puring saja belum berarti kainnya sudah diisi, jadi kodenya tetap "Belum lengkap" sampai kain utamanya ada.
- **[Default]** Kain dianggap puring kalau nama jenis atau nama kainnya memuat "puring" (atau "furing", "vuring") dan bukan bahan utama kode itu.
- **[Default]** Di HPP, yard dibulatkan 4 angka di belakang koma. Di stok tetap 2 angka.
- **[Default]** Kalau bahan utama belum dipilih dan ada kain yang diisi "untuk berapa baju", bahan utamanya yang paling banyak dipakai per baju. Bisa diganti di "Bahan utama".

## Puring dan bordir bukan bagian sendiri lagi

Denny: "puring itu kan bahan, kok masukin biayanya manual ya?" dan "bordir dihapus aja, itu masuk ke aksesoris aja nanti kalau ada bordirnya".

- Puring jadi satu baris di Kain dan puring. Biaya puring tidak bisa lagi diketik sebagai angka jadi.
- Bordir jadi satu baris di Alat dan aksesoris: jumlah x harga satuan / untuk berapa baju. Bordir Rp 100.000 untuk 50 baju diisi 1, 100.000, dan 50.
- Di tabel Isi HPP banyak kode, kolom Kain, Puring, dan Bordir per baju hilang. Kain dan puring ada di tabel kedua.
- Yang sudah pernah diketik ikut pindah dengan angka yang sama: puring jadi baris bernama Puring, bordir jadi baris bernama Bordir di alat dan aksesoris. HPP kodenya tidak berubah. Kode yang ditandai "Tidak pakai alat" menyimpan bordirnya di Biaya lain, supaya tandanya tetap benar.
- **[Default]** Bordir saja belum berarti alatnya sudah diisi, jadi Alat tetap tertulis belum diisi.

Di database: `product_model_cost_items.unit`, `private.to_yards`, `private.is_lining`, dan view `private.cut_fabrics` (pemakaian kain per kode, dengan tanda puring). `lining` dan `embroidery` di `cost_part` tidak dipakai lagi dan hanya ada untuk riwayat. Yang dikirim layar potong tetap jumlah total dan satuannya, jadi `record_cutting`, `correct_cutting`, dan `record_cut_fabrics` tidak berubah.
