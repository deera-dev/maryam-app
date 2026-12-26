# Dua pintu, satu data, 27 Desember 2026

**Kata Denny:** "user bisa input di doubleco ataupun di maryam, tidak masalah mau input di apps mana, intinya user sudah nyaman dengan yang ada di doubleco dan akan tetap menggunakannya, tidak ada fitur baru disana, jadi sisa pekerjaannya akan dikerjakan di maryam".

## Aturannya

- Layar Doubleco dan Maryam memakai data yang sama. Catatan dari satu pintu langsung tampil di pintu lain, dan bisa dilanjutkan, dibetulkan, atau dibatalkan di sana.
- Layar Doubleco tidak mendapat fitur baru. Yang belum ada di sana, seperti isi kain potongan, finishing, dan HPP, dikerjakan di Maryam.
- Kasir, gudang, keuangan, dan staf lain yang tidak memakai Doubleco bekerja penuh di Maryam.
- Rumus dan hak akses cuma ada satu, di database. Layar Doubleco memanggil fungsi yang sama dengan Maryam.

## Kalau dua orang memasukkan hal yang sama

| Yang dimasukkan | Yang terjadi |
|---|---|
| Setor, periksa, batal kartu, kunci gajian, tandai dibayar | Yang pertama masuk, yang kedua ditolak |
| WO yang sama dipotong dari dua aplikasi | Hasil potongnya tetap satu |
| Kasbon, cicilan tunai, bonus, potongan, WO, dan iketan yang sama persis dari orang lain dalam 5 menit | Yang kedua ditolak dengan pesan "Orang lain barusan menyimpan catatan yang sama" **[Default]** |

Kalau memang ada dua, yang kedua dicatat lagi setelah 5 menit. Catatan sama dari orang yang sama tidak ditolak. Di layar Doubleco tetap ada pertanyaan kasbon ganda seperti sebelumnya.

## Yang perlu diketahui

- WO dari Maryam belum punya kategori S, M, L. Isi di Doubleco sebelum membuat kartunya, sama seperti WO lama yang belum lengkap.
- Potongan yang dihitung di Maryam tidak bisa bertambah dari Doubleco **[Default]**. Kalau ada iketan susulan, betulkan jumlah potongnya di Maryam dulu. Ini juga mencegah potongan yang sama tercatat dua kali.
- Maryam bisa mengunci gajian satu orang. Di Doubleco minggunya tetap terbuka sampai semua orang terkunci, dan yang sudah terkunci tidak bisa diubah.
- Upah tukang potong ikut di gajian Doubleco sebagai "Upah potong". Potongan dari Doubleco belum punya jumlah gelaran, jadi isi dulu di Maryam, **Isi gelaran**. Kalau telat, upahnya masuk gajian berikutnya.
- Jenis upah yang belum dikenal layar Doubleco tetap ikut terbayar, dan tampil sebagai "Upah lain, rinciannya di Maryam".

Dijaga oleh `doubleco/tests/two-doors.test.ts` dan `doubleco/tests/same-time.test.ts`, dua orang memakai dua aplikasi di database percobaan. Penolaknya `private.is_twin`.

## Pindahnya

**Kata Denny:** "Setuju". Setelah production Maryam hidup, tepat setelah gajian Sabtu: datanya disalin sekali lagi, pengguna lanjut di layar yang sama, database lama disimpan sebagai cadangan. Tanggalnya ditentukan Denny. Langkahnya di `docs/deploy.md`.
