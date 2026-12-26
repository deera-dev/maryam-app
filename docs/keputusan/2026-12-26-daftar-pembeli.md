# Daftar pembeli, 26 Desember 2026

**Kata Denny:** "Bikin daftar pembeli", setelah ditawari daftar yang terisi sendiri dari pesanan dan kasir, lengkap dengan riwayat belanjanya.

## Siapa yang masuk daftar [Default]

- Pembeli online dan pembeli di toko masuk sendiri saat pesanan atau penjualannya disimpan, kalau ada nomor HP-nya. Pesanan tanpa nomor masuk kalau ada nama dan alamatnya.
- Nama saja tidak masuk daftar. Nama itu tetap tercatat di pesanan atau struknya.
- Reseller otomatis ada di daftar yang sama. Nama, nomor, dan alamatnya tetap diubah di Reseller, lalu daftar pembeli mengikutinya. Tidak ada yang diisi dua kali.
- Pesanan dan penjualan yang sudah tercatat sebelum fitur ini ikut dimasukkan dengan aturan yang sama.

## Kapan dianggap orang yang sama [Default]

Urutannya:

1. Nomor HP-nya sama. `0812…`, `+62 812…`, dan `62812…` dengan spasi atau strip dibaca sebagai nomor yang sama.
2. Pembelinya dipilih dari daftar.
3. Nama dan alamatnya sama persis.

Nama yang sama saja tidak pernah digabung. Kalau satu orang tercatat dua kali, tekan **Gabungkan** di halamannya. Gabungan bisa dipisah lagi, karena pesanan dan struknya tetap menunjuk catatan asalnya.

- Nomor atau alamat baru di pesanan untuk pembeli yang **dipilih** jadi kontak terbarunya. Kalau dikenali lewat nomor, yang diisi hanya yang masih kosong.
- Kasir tidak pernah mengubah kontak pembeli. Kontak reseller tidak berubah dari pesanan.
- Pembeli yang diarsipkan aktif lagi kalau belanja lagi. Reseller yang diarsipkan ikut hilang dari daftar pembeli, dan kembali kalau dipulihkan.
- Pesanan tetap menyimpan nama, nomor, dan alamat saat itu, jadi surat jalan lama tidak berubah.

## Siapa melihat apa [Default]

| Siapa | Daftar, halaman, dan unduhan | Tambah, ubah, gabungkan | Pilihan saat mencatat |
|---|---|---|---|
| Owner, admin, distribusi | Ya | Ya | Nama, nomor, alamat |
| Keuangan | Ya | Tidak | Tidak mencatat |
| Kasir | Tidak | Tidak | Nama dan 3 angka terakhir nomornya |
| Lainnya | Tidak | Tidak | Tidak |

- Kasir harus mengetik minimal 2 huruf nama atau nomor lengkap. Jadi daftarnya tidak bisa dibuka semua dari kasir.
- Alamat dan nomor lengkap tidak dikirim ke HP kasir, bukan cuma disembunyikan di layar.
- Di Cari, pembeli ditemukan lewat nama saja, dan hanya oleh yang boleh membuka daftarnya.
- Distribusi melihat belanja di toko di halaman pembeli, tapi tidak bisa membuka struknya.
- Daftar ini hanya untuk mencatat dan melihat riwayat. Aplikasi tidak mengirim pesan apa pun ke pembeli.

## Angka di halaman pembeli [Default]

- **Total belanja:** pesanan dihitung setelah dikirim, ditambah penjualan toko, dikurangi retur. Ongkir tidak ikut.
- **Belum dibayar:** semua pesanan yang belum lunas dan tidak dibatalkan, sama dengan di Reseller.
- Yang dibatalkan tetap tampil di riwayat, tapi tidak dihitung.

## Di layar

- Pembeli ada di dalam menu Kirim & pesanan.
- Pesanan online untuk pembeli lama: ketik beberapa huruf nama, tekan namanya. Sebelumnya nama, nomor, dan alamat diketik semua (3 isian). Dari halaman pembeli ada tombol untuk langsung mencatat pesanannya.
- Di kasir isiannya boleh kosong, jadi jual tanpa nama tidak bertambah satu ketukan pun. Dengan pembeli lama: 1 ketikan dan 1 ketukan. Kalau yang diketik nomor baru, kolom namanya langsung muncul.

## Di database

- `customers`, dengan `customer_id` di `resellers`, `sales_orders`, dan `sales`. Nomor yang sama dijaga indeks unik di `private.phone_key(phone)`.
- `private.recognise_customer` dipakai pesanan dan kasir, jadi aturannya cuma ada di satu tempat.
- Gabungan hanya mengisi `merged_into_id`. Satu orang adalah `coalesce(merged_into_id, id)`, dihitung di `private.customer_people`.
- Total tidak disimpan. Semuanya dibaca dari `private.customer_purchases`.

## Belum termasuk

- Mengisi pembeli untuk struk yang sudah tersimpan. Batalkan lalu catat lagi kalau memang perlu.
