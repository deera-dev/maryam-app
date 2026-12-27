# Kain dan puring dari buku potongan, 27 Desember 2026

Denny: semua bahan dijual per yard. Buku potongan menulis "puring terpakai sekian cm, m, atau yard untuk sekian baju". Apa pun satuannya dikonversi ke yard, baru terlihat pemakaiannya berapa rupiah.

**Cara hitungnya, dan selalu ditulis di layar:**

- yard = cm / 91,44 (meter dikali 100 dulu)
- modal per baju = yard x harga per yard / untuk berapa baju

Contoh: 350 cm untuk 4 baju, Rp 15.000 per yard. 350 / 91,44 = 3,8276 yard, x Rp 15.000 / 4 = Rp 14.354 per baju.

**Di mana bisa diisi begitu:**

- **Isi HPP**, bagian Kain dan Puring. Harganya terisi dari harga beli terakhir dan boleh diganti.
- **Isi HPP banyak kode**, tabel kedua "Kain dan puring". Harga yang dikosongkan ikut harga beli terakhir.
- **Catat potong** dan **Betulkan potongan**, kotak "Untuk berapa baju" per kain. Totalnya = terpakai / untuk berapa baju x hasil potong, lalu stok berkurang sebanyak itu. Kotak yang kosong berarti jumlahnya sudah untuk semua baju, sama seperti sebelumnya.
- **Isi kain potongan**, kolom Satuan dan Untuk berapa baju.

**Aturannya:**

- Bahan yang dihitung per panel tetap per panel.
- Kain utama dihitung dari hasil potong warnanya sendiri. Kain lain yang cuma satu warna dihitung untuk semua baju. Kalau warnanya lebih dari satu, isi tiap warna dipakai di berapa baju.
- **Puring yang tercatat di potongan dihitung sekali**, di bagian Puring dan tidak lagi di bagian Kain. Begitu tercatat, puring yang diketik di Isi HPP tidak dihitung.
- Biaya puring yang dulu diketik sebagai angka saja tetap dihitung seperti semula.
- **[Default]** Kain dianggap puring kalau nama jenis atau nama kainnya memuat "puring" (atau "furing", "vuring") dan bukan bahan utama kode itu.
- **[Default]** Di HPP, yard dibulatkan 4 angka di belakang koma. Di stok tetap 2 angka.
- **[Default]** Kalau bahan utama belum dipilih dan ada kain yang diisi "untuk berapa baju", bahan utamanya yang paling banyak dipakai per baju. Bisa diganti di "Bahan utama".

Di database: `product_model_cost_items.unit`, `private.to_yards`, `private.is_lining`, dan view `private.cut_fabrics` (pemakaian kain per kode, dipisah kain dan puring). Yang dikirim layar potong tetap jumlah total dan satuannya, jadi `record_cutting`, `correct_cutting`, dan `record_cut_fabrics` tidak berubah.
