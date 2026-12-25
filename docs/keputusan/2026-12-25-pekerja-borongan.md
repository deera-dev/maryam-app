# Pekerja borongan, 25 Desember 2026

Langkah pertama pindahan Doubleco (`2026-12-25-pindahan-doubleco.md`). Menerapkan PRD 4.6 dan 4.8.

- Penjahit, orang finishing, dan pembuat sampel ada di satu tabel `workers`, dengan tanda pekerjaannya. Satu orang boleh punya lebih dari satu pekerjaan. Jadi kasbon dan nota upah memakai alur yang sama.
- Setiap pekerja punya **kode**, karena kode itu yang ditulis di kartu jahit. Kode unik di antara pekerja yang tidak diarsip. Kode pekerja lama boleh dipakai orang baru, sama seperti di Doubleco.
- **Rekening** atau dompet digital disimpan terpisah di `worker_payment_accounts`. Satu yang berlaku per pekerja. Yang diganti tidak dihapus, supaya transfer lama tetap bisa dilacak.
- **Nama mirip dan nomor rekening yang sama** ditunjukkan saat mengisi formulir, tapi tidak menahan Simpan. Dua orang memang bisa bernama mirip atau memakai satu rekening keluarga.

| Siapa | Melihat pekerja | Melihat rekening | Menambah, mengubah, mengarsip |
|---|---|---|---|
| Owner, admin, jahit dan setor | Ya | Ya | Ya |
| Keuangan | Ya | Ya | Tidak |
| Lainnya | Tidak | Tidak | Tidak |

**[Default]** Di tab Riwayat, nomor rekening hanya tampil untuk yang punya izin Lihat gaji.

Tidak dipindah dari Doubleco: pekerja yang hilang sendiri setelah 90 hari tidak aktif. Di Maryam pekerja diarsip.

Nomor HP dan rekening orang lain tidak perlu dilihat bagian finishing. Kalau nanti finishing memilih pekerja, yang dikirim hanya kode dan namanya.
