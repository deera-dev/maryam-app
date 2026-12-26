# Finishing, 26 Desember 2026

**Kata Denny:** "lanjut semua", waktu ditunjukkan bagian yang belum dibuat. Aturannya dari PRD 4.8. Yang ditandai [Default] diputuskan waktu membuat, karena dokumennya tidak menyebutkan.

**Barang sampai di finishing:**
- **[Default]** Barang yang lolos pemeriksaan jahit langsung tercatat di finishing, tanpa tombol Terima. Pemeriksaannya sudah menghitung satu per satu, jadi menghitung lagi cuma menambah kerja.
- Sisa di finishing = lolos dari jahit, dikurangi yang diperbaiki, yang rusak permanen, dan yang sudah diserahkan.

**Pekerjaan dan upahnya:**
- Daftar pekerjaan dan urutannya diatur admin di Pengaturan, begitu juga upahnya per pcs.
- Upah umum berlaku untuk semua model. Upah khusus menang untuk satu model, dan bisa dikembalikan ikut umum dengan mengosongkannya.
- **[Default]** Upah khusus pertama sebuah model juga dipakai untuk pekerjaan model itu yang belum dibayar, karena biasanya baru diatur setelah barangnya mulai dikerjakan. Perubahan berikutnya berlaku mulai tanggalnya.
- **[Default]** Hasil kerja dicatat per kode model, tidak per ukuran.
- Satu pekerjaan tidak bisa dicatat lebih banyak dari barang yang datang. Jadi pekerjaan yang diulang tidak dibayar lagi.
- **[Default]** Staf finishing melihat upah per pcs dan upah finishing yang sedang berjalan. Nota, kasbon, dan rekening tetap tertutup untuk mereka.

**Rusak di finishing:**
- Yang bisa diperbaiki kembali ke penjahitnya, jadi kartu jahitnya wajib dipilih. Setelah kembali, barangnya tercatat lagi di finishing.
- Yang rusak permanen boleh tanpa kartu. Kalau kartunya dipilih dan penyebabnya salah jahit, usulan potongan upah masuk ke owner seperti dari pemeriksaan.

**Serah ke gudang:**
- Finishing memilih kode dan jumlahnya, lalu gudang menghitung dan menekan Terima. Barulah barangnya masuk stok.
- **[Default]** Yang kurang waktu dihitung gudang tetap tercatat di finishing. Gudang tidak bisa menerima lebih dari yang diserahkan.
- **[Default]** Menyerahkan tidak menunggu semua pekerjaan selesai, karena tidak semua model memakai semua pekerjaan.
- **[Default]** Finishing tidak menerima barangnya sendiri. Yang menerima distribusi, admin, atau owner, dan kasir untuk tokonya.
- Serahan bisa dibatalkan selama barangnya belum keluar dari gudang.

**Gajian:** upah finishing masuk gajian Sabtu, nota, cetakan, dan rekap yang sama dengan upah jahit. Kalau orangnya sama, notanya satu.

**Di layar:** Finishing jadi bagian kesebelas di menu, di antara Jahit dan Upah.
- Satu layar untuk semua pekerjaan satu kode. Pilih orangnya, pcs terisi sendiri dengan sisanya. Kalau satu orang mengerjakan semuanya, cukup sekali pilih. Satu pekerjaan bisa dibagi ke beberapa orang.
- Halaman satu kode menunjukkan sisa barang, sampai mana tiap pekerjaan, hasil kerja, dan yang rusak. Catat, serahkan, dan catat rusak dari situ sudah terisi kodenya.
- Waktu mencatat barang rusak, kartu jahitnya terisi sendiri kalau hanya satu yang cocok.
- **[Default]** Bagian jahit dan keuangan boleh melihat hasil kerja, barang rusak, dan upah berjalan, tapi yang mencatat finishing, admin, atau owner.

**Di database:** `my_waiting_work` dan `searchable_kinds` diganti utuh dari versi terakhirnya. `searchable_records` dan `record_names` ditambah dari definisi yang sedang terpasang, karena bagian lain sedang menambahnya juga. Yang untuk `record_names` ada di migration sendiri, `20261226095900`, supaya jalan setelah migration pesanan yang menggantinya utuh. `20261226130000` menaruh lagi finishing di pencarian dan Menunggu kalau hilang karena bagian lain menggantinya.
