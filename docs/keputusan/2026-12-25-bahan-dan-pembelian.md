# Bahan dan pembelian, 25 Desember 2026

Menerapkan PRD 4.2 dan bagian belanja di PRD 4.3.

## Keputusan Denny

Denny menjawab tiga pertanyaan sebelum modul ini mulai:

1. **Satu singkatan untuk satu kain, warnanya jadi turunan.** Jawaban Denny: "biasanya iya, cuma kasih input manual aja buat jaga2". Jadi singkatannya diisi otomatis dari nama kain dan selalu bisa diketik sendiri. Di kode model (minggu 3) singkatannya juga terisi dari bahan utama dan bisa diketik sendiri.
2. **Gudang melihat harga yang dia isi sendiri, tapi tidak melihat total modal.** Jawaban Denny: "betul".
3. **Catatan sendiri boleh dibatalkan sebentar setelah disimpan,** lewat dari itu butuh izin owner. Jawaban Denny: "boleh".

Sebelumnya setiap seri warna dicatat sebagai bahan sendiri dengan singkatan sendiri. Itu tidak dipakai lagi, karena model lima warna jadi punya lima singkatan padahal kode model hanya memuat satu.

## Bahan

- `fabrics` menyimpan satu kain: supplier, kode vendor tanpa nomor serinya (misal `MJF 256`), nama, jenis, singkatan, dan satuan.
- `fabric_colorways` menyimpan warna kain itu: nomor seri dari supplier (misal `2`, boleh kosong) dan warnanya. Tampil sebagai `MJF 256 / 2`.
- Kode vendor boleh kosong untuk kain yang memang tidak punya kode.
- Singkatan unik per brand, termasuk milik bahan yang diarsip, karena masih dipakai kode model lama. Usulnya diambil dari huruf pertama dan huruf mati berikutnya, misal Wolfis jadi `WLF`, dan dilewati kalau sudah dipakai.
- Satuan (yard atau panel) tidak bisa diganti setelah bahannya pernah diterima.
- **[Default]** Gudang bahan boleh menambah bahan dan warna sendiri, supaya kain baru yang datang bisa langsung dicatat. Jenis bahan hanya ditambah admin dan owner.
- Jenis bahan, warna, dan jenis alat bentuknya sama persis, jadi memakai fungsi yang sama: `list_names`, `save_name`, `set_name_archived`. Nama tabelnya dipilih dari enum `name_list` dan dipasang lewat `format()` dengan `%I`.

## Pembelian

- `purchases` adalah kepala pembelian, dipakai bahan dan alat: supplier, tanggal, tunai atau tempo, total, dan nomor `BL-2612-0001`. Awalannya bisa diganti di Pengaturan brand.
- Satu pembelian bahan berisi satu kain dan boleh beberapa warna sekaligus. Setiap warna jadi satu lot dengan kode sendiri, misal `BL-2612-0001-2`, sedangkan kas atau utangnya satu baris.
- Tunai menulis kas keluar, tempo menulis utang, dalam transaksi yang sama.
- Jumlah boleh diisi dalam yard, meter, atau cm. Harga selalu per yard atau per panel. Yard dibulatkan dua angka di belakang koma, lalu dikalikan harga.
- Pembelian yang salah dibatalkan, lalu dicatat ulang. Tidak ada tombol ubah.
- Setelah kainnya dipilih, supplier, cara bayar, akun kas, dan harga terisi dari pembelian terakhir kain itu, dan bisa diganti. Total dihitung database selagi mengetik.

## Bagian layar yang dipakai ulang

| Bagian | Isi |
|---|---|
| `src/shared/purchases/` | Tanggal, tunai atau tempo, akun kas, jatuh tempo, catatan, dan aturannya |
| `src/shared/list/picker-field.tsx` | Memilih satu data dari daftar panjang lewat pencarian |
| `src/shared/ui/money-field.tsx` | Isian rupiah dengan titik ribuan |
| `src/features/purchases/` | Halaman satu pembelian dan pembatalannya, untuk bahan dan alat |

## Membatalkan

- **[Default]** "Sebentar" artinya 15 menit sejak disimpan, dan hanya untuk catatan sendiri. Setelah itu butuh izin Batalkan transaksi. Lamanya ada di satu tempat, `private.own_void_until()`.
- Alasan wajib diisi.
- Kas dikembalikan lewat baris balik bertanggal hari pembatalan. Utangnya ikut batal.
- Pembelian yang kainnya sudah dipotong ditolak, lihat `2026-12-25-potong-dan-kode-model.md`. Sisa per lot dihitung di view `private.fabric_stock`.

## Siapa melihat harga

| Siapa | Harga satu pembelian | Total modal bahan |
|---|---|---|
| Yang mencatat | Ya | Tidak |
| Gudang lain, tukang potong, admin | Tidak | Tidak |
| Keuangan | Ya | Tidak |
| Owner, dan yang punya izin Lihat modal | Ya | Ya |

- Kolom harga tidak bisa dibaca langsung dari tabelnya. Fungsi baca mengosongkannya untuk yang tidak berhak, dan urutan Harga tidak membocorkannya.
- Di tab Riwayat, angka harga hanya tampil untuk yang punya izin Lihat modal.
- **[Default]** Harga di draf pembelian terlihat oleh rekan gudang yang melanjutkan drafnya, supaya isian yang tertutup tidak hilang. Pilihan lain: disembunyikan. Tidak dipakai, karena yang mengetik ikut kehilangan harganya saat membuka lagi.

## Harga per yard di layar, 26 Desember 2026

Kata Denny: "di bahan harusnya ada harga bahan per yardnya juga".

- Harga per yard, atau per panel untuk bahan panel, tampil di daftar bahan (tabel dan kartu), di halaman bahan per warna, dan di bahan masuk. Judul kolomnya menyebut satuannya.
- Angkanya dari pembelian dan stok awal, bukan isian kedua di bahan.
- Yang dihitung kain yang masih ada sisanya. Kalau warnanya sudah habis, yang tampil harga terakhirnya **[Default]**.
- Kalau harganya beda, yang tampil rentangnya, misal "Rp 20.000 sampai Rp 21.500 per yard". Stok awal tanpa harga, dan kain yang belum pernah dibeli, tertulis "Harga belum diisi".
- Aturan siapa yang melihat harga tidak berubah. Yang tidak berhak tidak menerima angkanya, juga tidak tahu mana yang belum diisi, dan tidak ada urutan, pencarian, atau unduhan yang membocorkannya.

## Belum termasuk

- Impor bahan dari Excel.
