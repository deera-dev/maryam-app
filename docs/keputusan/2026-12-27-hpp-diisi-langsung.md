# HPP yang diisi langsung, 27 Desember 2026

Kode lama yang potongannya tidak pernah dicatat tidak punya HPP, jadi waktu terjual modalnya terhitung nol dan labanya tampak terlalu besar. Model yang memang tidak pakai alat atau finishing juga selalu tampil "Belum lengkap".

- **HPP per pcs bisa diisi langsung** di Isi HPP atau di tabel. Isinya bahan, alat, dan upah, **tanpa biaya tetap**, supaya biaya tetap tidak terhitung dua kali di laporan laba. Kalau diisi, angka itu menggantikan hitungan dari catatan. Kalau dikosongkan lagi, HPP kembali dihitung dari catatan.
- **Tidak pakai alat** dan **Tidak pakai finishing** membuat bagian itu tidak lagi dianggap belum dicatat.
- **Isi HPP banyak kode** (tombol di halaman HPP): satu tabel yang bisa ditempel dari Excel, berisi HPP per pcs, puring, bordir, alat, dan finishing. Satu tombol memasukkan semua kode yang belum lengkap. Kotak kosong tidak mengubah apa pun.
- Kode lama tanpa potongan sekarang ikut tampil di daftar HPP.
- **[Default]** Yang boleh mengisi sama seperti sebelumnya: admin atau owner yang boleh lihat HPP.
- **[Default]** Puring dan bordir yang diisi total sekali potong tidak bisa ditimpa dari tabel, karena tabelnya per pcs.
- Baris Kain dan Alat di rincian HPP sekarang bisa ditekan menuju catatannya.

Sejak sore harinya, isian per bagian dan tabelnya diperluas (`2026-12-27-isi-hpp-satu-halaman.md`).

Di database: kolom `known_cost`, `without_supplies`, dan `without_finishing` di `product_model_costs`, serta fungsi `get_cost_sheet` dan `save_cost_sheet`. Laporan laba, stok, dan rugi reject memakai angka yang sama.
