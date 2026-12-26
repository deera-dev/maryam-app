# Saldo awal bahan, alat, dan utang supplier, 26 Desember 2026

**Kata Denny:** "Kerjain semuanya", untuk sisa pekerjaan aplikasi sebelum dipakai. Tanpa ini potong tidak bisa dicatat, karena sisa kainnya nol.

**Yang diisi di hari pertama:**

| Isian | Alamat | Yang boleh mengisi | Yang boleh membaca |
|---|---|---|---|
| Stok awal bahan | `/fabrics/openings/new` | Gudang bahan, admin, owner **[Default]** | Ditambah potong dan keuangan |
| Stok awal alat | `/supplies/openings/new` | Admin, owner **[Default]** | Ditambah keuangan |
| Utang lama | `/finance/debts/opening` | Owner, keuangan **[Default]** | Owner, keuangan |

Bentuknya sama dengan isian tabel yang lain: diketik atau ditempel dari Excel, satu kali simpan, tersimpan di draf.

**Stok awal bahan dan alat:**
- Disimpan sebagai `purchases` dengan cara bayar `opening`: tanpa supplier, tanpa akun kas, tanpa jatuh tempo. Lotnya sama dengan lot pembelian, jadi potong, pemakaian alat, dan HPP memakainya tanpa aturan khusus.
- Tidak ada uang keluar dan tidak ada utang yang dicatat. Kas, Laporan kas, dan Laba tidak berubah. Harga terakhir dan tanggal beli terakhir juga tidak ikut berubah.
- Kain yang sama boleh ada di dua harga, karena sisa lama bisa dari dua nota **[Default]**. Harga alat diisi per satuan, bukan totalnya.
- Bahan baru yang suppliernya tidak ingat masuk ke supplier "Belum dicatat", dan bisa diganti di halaman bahannya **[Default]**.
- Boleh dicatat berkali-kali, misal per rak. Warna atau alat yang stok awalnya sudah ada disebut di layar sebelum disimpan **[Default]**.

**Harga yang belum tahu:**
- Kotaknya dikosongkan. Tidak ada harga perkiraan yang diisikan aplikasi.
- Yang masih kosong terlihat di daftar Stok awal, di isinya, di Bahan masuk, dan ada filternya.
- Harganya menyusul lewat tombol **Isi harga**. Yang boleh: yang boleh mengisi stok awalnya, ditambah keuangan **[Default]**. Mengganti harga yang sudah ada butuh hak membatalkan.
- HPP kode model yang memakainya tertulis **Belum lengkap**, dan tidak ikut di Laba sampai harganya diisi. Setelah diisi, HPP-nya terhitung sendiri.

**Utang lama:**
- Satu baris satu nota: supplier, nomor nota, tanggal nota, jatuh tempo, dan sisa utangnya. Tanggal nota dan jatuh tempo wajib **[Default]**. Nota tanpa nomor diberi nomor UL.
- Masuk ke Tempo supplier, Menunggu, dan utang di halaman supplier seperti nota lain, dan dibayar lewat Bayar tempo. Uang keluar baru dicatat saat dibayar.
- Nomor yang sama untuk supplier yang sama ditolak, supaya tidak tercatat dua kali.
- Tanggal yang ditempel dibaca tanggal dulu, baru bulan. Kalau satu kolom berisi tanggal seperti 12/31/2026, kolom itu tidak ditebak dan ditandai semua.

**Membatalkan:** aturannya sama dengan pembelian, yaitu catatan sendiri 15 menit pertama, atau yang punya izin Batalkan transaksi. Ditolak kalau barangnya sudah dipakai atau utangnya sudah dibayar sebagian.

**Di database:** `record_opening_fabrics`, `record_opening_supplies`, `save_opening_prices`, `list_opening_materials`, `record_opening_payables`, `get_opening_payable`, `void_opening_payable`. Harga lot boleh kosong hanya untuk stok awal. Nomornya SA dan UL.
