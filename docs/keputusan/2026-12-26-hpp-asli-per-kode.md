# HPP asli per kode dan biaya tetap, 26 Desember 2026

**Kata Denny**, waktu melihat hitungan HPP yang sama rata untuk semua model: "menurut saya hpp ini tidak akurat, karena harga sewing kan berbeda tergantung kesulitan, cutting juga berbeda tergantung berapa kali gelaran dan pemakaian bahan, purchasing juga bisa berbeda tergantung modelnya". Dan alasannya: "karena ini owner meminta agar dibuatkan aplikasi supaya dimudahkan".

Jadi owner membuka satu kode dan langsung melihat HPP aslinya: tiap bagian dari mana, dan apa yang belum dicatat. Tidak ada yang dihitung dengan tangan.

## Dari mana angkanya

| Bagian | Sumber |
|---|---|
| Kain, alat, upah potong, upah jahit, puring, bordir, finishing | Catatan kode itu sendiri, dibagi pcs-nya |
| Gaji, listrik, sewa | Biaya tetap di Pengaturan, sama untuk semua kode |
| Toko | Biaya tetap yang diisi untuk toko itu, ditambahkan jadi HPP masuk toko |

- **HPP produksi** baru muncul kalau semua bagiannya sudah tercatat. Sebelum itu yang tampil **HPP sejauh ini**, dengan daftar yang belum dicatat dan tombol Isi ke tempat mengisinya.
- **HPP masuk toko** ada satu per toko: HPP produksi ditambah biaya toko itu.

## Biaya tetap

Contoh (angka karangan): gaji Rp 1.000.000 setahun untuk 300 pcs jadi Rp 3.334, dibulatkan ke atas jadi Rp 3.500 per pcs. Kode yang tercatat Rp 14.000 jadi Rp 17.500.

- **[Default]** Diisi total setahun dan perkiraan pcs setahun, atau langsung per pcs. Yang dihitung dari setahun dibulatkan ke atas per Rp 500, bisa diganti Rp 100 atau Rp 1.
- **[Default]** Berlaku mulai tanggal tertentu. Tiap kode memakai yang berlaku di tanggal potongnya. Jadi mengganti gaji hari ini tidak mengubah HPP kode lama.
- **[Default]** Kalau perubahan mengenai kode yang HPP-nya sudah final, harus dinyalakan dulu "Hitung ulang juga".
- **[Default]** Yang diganti atau dibatalkan tetap bisa dilihat di Semua tanggal.
- **[Default]** Halamannya hanya untuk owner, karena total setahun menunjukkan jumlah gaji. Yang punya izin Lihat HPP hanya melihat angka per pcs-nya.

## Tidak dihitung dua kali

Laporan laba, untung di Beranda, dan rugi reject memakai HPP **tanpa biaya tetap**. Gaji dan sewa mengurangi laba satu kali saja, waktu dibayar, sebagai Biaya usaha. Tes `fixed_costs_in_reports` membuktikan labanya sama sebelum dan sesudah biaya tetap diisi.

## Di database

`fixed_cost_sheets` satu daftar biaya yang berlaku mulai satu tanggal, `fixed_costs` barisnya. View `private.full_model_costs` menambahkan biaya tetap dan daftar yang belum tercatat (`cost_gap`) di atas `private.product_model_costs`, yang tidak berubah.
