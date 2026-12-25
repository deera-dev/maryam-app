# Isian berbentuk tabel, 26 Desember 2026

**Kata Denny:** "sekarang dengan alur seperti ini harus input satu satu ya", lalu "Iya, bikin" untuk isian tabel yang bisa ditempel dari Excel dan disimpan sekali. Tujuannya: "aplikasi ini dibuat untuk memudahkan dan mempercepat pekerjaan, jadi buat UI dan UX yang bisa membantu itu".

**Yang dipilih:**
- Isian tabelnya menggantikan formulir satu per satu di halaman yang sama. Tidak ada menu baru.
- Baris bisa diketik, ditempel langsung ke kotaknya, atau lewat tombol "Tempel dari Excel" (dipakai di HP). Kalau baris judulnya ikut, urutan kolomnya bebas. Nama di sel yang digabung diteruskan ke baris bawahnya.
- Angka "Rp 20.000", "20,000.00", dan "45.5" dibaca benar. Yang artinya bisa dua, misal jumlah "1.250", ditandai dan tidak ditebak.
- Baris yang salah ditandai di kotaknya. Semua tersimpan bersama, atau tidak ada yang tersimpan.
- Baris yang belum diisi jumlahnya tidak ikut disimpan, dan layar menyebut ada berapa **[Default]**.
- Sekali simpan paling banyak 300 baris **[Default]**, supaya muat di draf.
- Nama yang belum ada di daftar tidak dibuat diam-diam. Staf menekan Daftarkan, lalu datanya dibuat di transaksi yang sama.

**Terima bahan:** satu nota berisi banyak kain dari satu supplier dengan satu cara bayar. Memilih satu kain memunculkan semua warnanya, lengkap dengan harga terakhir. Dua baris dengan warna dan harga yang sama digabung jadi satu lot.

**Beli alat:** satu nota berisi banyak alat. Satu baris berisi alat, jumlah, dan total harganya, bukan harga satuan. Satuan alatnya tampil di sebelah jumlah. Baris dengan alat yang sama dijumlahkan jadi satu.

**Harga jual:** satu baris satu kode, satu kolom per ukuran, dibuka dari tombol di daftar Produk. Kotak kosong menampilkan harga yang sekarang dan tidak mengubahnya **[Default]**. Ada tombol untuk memasukkan semua kode tanpa harga, dan untuk menyamakan baris kosong dengan baris 1. Kode yang sama di dua tahun harus dipilih tahunnya. Yang boleh tetap owner dan yang punya izin Ubah harga.

**Stok awal:** satu lokasi per simpan, isinya banyak kode. Satu baris berisi kode, warna, dan jumlah per ukuran. Memilih kode yang dipotong di aplikasi memunculkan semua warnanya, dan ukuran yang tidak dipotong tertutup. Kode seperti W-124-WLF yang belum ada bisa didaftarkan dari situ: tukang potong, nomor, dan bahannya dibaca dari kodenya, tinggal isi tanggal potong. Kode yang bentuknya lain didaftarkan di halaman Kode lama. Tetap satu catatan per kode per lokasi, jadi yang salah dibatalkan satu per satu. Angka 0 dianggap kosong **[Default]**.

**Di kode:** `src/shared/entry-table`. Setiap fitur memberi daftar kolom dan satu fungsi yang membaca baris jadi data dan daftar salahnya. Isinya satu isian teks di `DraftForm`, jadi draf, ambil alih, dan Mulai baru tetap jalan. Di bawah 1280 px barisnya jadi kartu bertumpuk. Lebarnya ikut layar, bukan `@container`: Chromium 158 menggambar tabelnya setinggi 0 kalau barisnya bertambah di dalam `@container`.

**Di database:** `receive_fabrics` mencatat satu nota, termasuk kain dan warna baru. `buy_supplies` melakukan hal yang sama untuk alat. `save_price_list` menyimpan harga banyak kode, izinnya diperiksa seperti `save_product_prices`. `record_opening_stocks` memanggil `record_past_model` dan `record_opening_stock` untuk tiap kode dalam satu transaksi. `record_fabric_purchase` dan `record_supply_purchase` tidak dipakai lagi oleh aplikasi.
