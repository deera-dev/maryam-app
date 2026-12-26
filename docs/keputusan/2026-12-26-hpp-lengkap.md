# HPP lengkap, 26 Desember 2026

**Rumusnya** ikut PRD 4.5 dan keputusan Denny 20 Des: semua biaya satu kode dibagi pcs yang lolos, dan rugi reject ditulis terpisah. Contoh surat kesepakatan (100 pcs, Rp 15.000.000, 4 rusak, jadi Rp 156.250 dengan Rp 6.250 dari reject) ada di tes database.

Yang ditandai [Default] diputuskan waktu membuat:
- **[Default]** HPP jadi **Final** kalau yang masuk gudang ditambah yang rusak permanen sama dengan hasil potong. Sebelum itu **Sementara**, dibagi hasil potong. Kalau ada pcs yang hilang dan tidak dicatat rusak, HPP tetap sementara.
- **[Default]** Upah jahit dihitung dari semua kartu yang tidak dibatalkan, juga yang masih dijahit, supaya angka sementara tidak terlalu rendah.
- **[Default]** Potongan upah karena barang rusak tidak mengurangi HPP. Rugi reject menunjukkan ruginya sebelum ada yang mengganti.
- **[Default]** Puring dan bordir diisi admin atau owner yang punya izin itu, per pcs atau total sekali potong. Mengisi ulang mengganti yang lama, dan yang lama tetap ada di Riwayat.
- **[Default]** Yang melihat HPP: owner, dan staf yang diberi izin Lihat HPP dan modal bahan. Admin tanpa izin itu tidak melihatnya.

**Di layar:** halaman HPP ada di menu Produk, karena yang dicari orang biasanya kodenya. Kode yang belum dipotong tidak tampil.
