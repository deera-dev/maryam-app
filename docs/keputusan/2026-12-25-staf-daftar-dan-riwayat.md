# Staf, pola daftar, dan tab Riwayat, 25 Desember 2026

Menerapkan PRD 3.3, 4.1, 4.16, dan 4.17.

## Staf

- Menyetujui staf menulis peran, toko, izin khusus, dan status sekaligus. Kalau salah satu ditolak, semuanya batal.
- Izin khusus hanya bisa diisi owner. Admin yang mengirimnya ditolak database, termasuk daftar kosong.
- Admin mengatur staf di brand-nya saja. Peran di brand lain tidak terlihat dan tidak berubah.
- **[Default]** Admin tidak bisa mengubah aksesnya sendiri, supaya tidak terkunci dari aplikasi. Yang mengubahnya admin lain atau owner.
- **[Default]** Akun staf yang juga bekerja di brand lain hanya bisa ditutup owner, karena menutup akun berlaku untuk semua brand.
- Akun owner tidak bisa ditutup dari aplikasi, dan tidak ada yang bisa menutup akunnya sendiri.
- Staf aktif selalu punya minimal satu peran. Kalau peran terakhirnya di satu brand dicabut, izin khusus dan tokonya di brand itu ikut dicabut.
- Akun yang ditutup bisa dibuka lagi dengan peran lamanya. Pendaftar yang ditolak kembali ke status menunggu.
- Daftar Staf memuat semua staf yang boleh dilihat, dengan peran di brand yang sedang dibuka. Jadi owner bisa menambahkan staf brand lain ke brand ini.
- **[Default]** Staf yang menunggu disetujui selalu di urutan paling atas, apa pun urutannya.
- Toko tempat staf bekerja dicatat di `staff_locations`. Dipakai filter Toko di daftar Staf, dan nanti untuk membuka layar kasir tokonya.

Penolakan punya kode sendiri, diterjemahkan di `src/shared/error-messages.ts`: `SF001` staf aktif tanpa peran, `SF002` akunnya sudah diubah orang lain, `SF003` admin mengubah aksesnya sendiri.

## Pola RPC untuk daftar

Setiap daftar punya satu RPC `list_<nama>` dengan bentuk yang sama:

| Parameter | Isi |
|---|---|
| `brand_id` | Brand yang sedang dibuka |
| `search` | Teks cari. Dibandingkan dengan `ilike private.search_pattern(search)`, jadi `%` dan `_` dicari apa adanya |
| `only_<kolom>` | Satu daftar pilihan per filter. Kosong berarti tidak disaring |
| `sort` | Enum `<nama>_sort` |
| `after_id` | Id baris terakhir yang sudah tampil. Database mencari posisinya sendiri |
| `page_size` | Paling banyak 100 |

- RPC-nya `security invoker`, jadi RLS tetap berlaku.
- Data yang diarsip tidak ikut kecuali filternya dipilih.
- Baris berikutnya diambil dari posisi baris terakhir, bukan dari nomor halaman, supaya tidak ada baris yang terlewat saat data bertambah.

## Riwayat

- `list_record_history(table_name, record_id)` membaca riwayat satu data untuk semua modul. Yang tidak boleh membaca datanya juga ditolak membaca riwayatnya.
- Nama tabel dimasukkan lewat `format()` dengan `%I`, sesuai aturan CLAUDE.md, karena satu fungsi dipakai semua tabel.
- Riwayat data anak ikut tampil di induknya. Pasang triggernya dengan nama kolom induk: `execute function private.write_audit_log('staff_id')`.
- Kolom rahasia didaftarkan di `private.secret_columns` bersama izin yang membukanya. Tanpa izin, yang dikirim hanya nama kolomnya. Tes menolak kolom bernama `cost`, `cogs`, `wage`, atau `salary` yang belum terdaftar.
- Data yang disebut lewat id tampil dengan namanya. Tabel baru yang punya kolom `name` ditambahkan ke view `private.record_names`. Tes menolak yang terlewat.
