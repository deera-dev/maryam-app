# Jenis bonus dan potongan, 27 Desember 2026

PRD 4.7 minta tiap bonus dan potongan punya jenis yang bisa ditambah sendiri, dan laporan memisahkannya per jenis. Sebelumnya hanya ada alasan yang diketik bebas.

- **Dua daftar di Pengaturan:** Jenis tambahan dan Jenis potongan, dikelola admin atau owner. Isi awalnya dari PRD: Bonus, Persenan, Lembur, THR, Uang makan, Lainnya; dan Denda, Ganti barang rusak, Lainnya. Dipakai bersama oleh upah pekerja dan gaji staf.
- **Jenis wajib dipilih** saat mencatat. Alasan tetap wajib. Kalau tambahan diganti jadi potongan, jenisnya dipilih ulang.
- **Di nota dan slip** barisnya jadi jenis lalu alasan, misal "Lembur: toko ramai". Kata "Bonus:" dan "Denda:" di depannya hilang dari slip gaji, tandanya sudah kelihatan dari plus atau minus.
- **Daftar bonus dan denda** bisa disaring per jenis, orang, dan yang mencatat.
- **Laporan upah** punya hitungan **Bonus dan denda**, dipisah antara yang di upah dan yang di gaji. Bagian gaji hanya muncul untuk yang boleh lihat gaji.
- **Laporan laba** sekarang ikut menghitung bonus dan potongan pekerja borongan yang sudah masuk nota. Sebelumnya hanya bonus staf yang terhitung, jadi labanya tampak lebih besar.
- **[Default]** Catatan lama tidak ditebak jenisnya. Di laporan masuk ke **Tanpa jenis**.

Di database: tabel `addition_kinds` dan `deduction_kinds`, kolom `addition_kind_id` dan `deduction_kind_id` di `pay_adjustments` dan `salary_adjustments`, serta fungsi `list_adjustment_people` untuk pilihan filter.
