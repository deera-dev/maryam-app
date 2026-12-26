# Upah tukang potong per gelaran, 27 Desember 2026

**Kata Denny** (26 Desember): upah potong dihitung dari berapa kali kainnya digelar, lalu "upahnya dibayar di gajian sabtu, dihitung dari semua hasil potong".

```
upah satu potongan = tarif per pcs untuk jumlah gelarannya × semua pcs hasil potong
```

Contoh dari Denny (angkanya cuma contoh): 2x gelaran tarif 4.000 hasilnya 100 pcs, dan 3x gelaran tarif 5.000 hasilnya 100 pcs. Sabtu itu upahnya 400.000 + 500.000 = 900.000. Tes `cutting_wages` memakai angka ini.

## Tarif

- Diisi di **Pengaturan, Upah potong**: satu tarif per pcs untuk 1x, 2x, 3x gelaran, dan seterusnya. Yang boleh mengisi admin dan owner.
- **[Default]** Berlaku mulai tanggal tertentu. Tiap potongan memakai tarif yang berlaku di tanggal potongnya, jadi tarif baru tidak mengubah potongan lama. Tarif pertama boleh mulai paling lama 6 hari ke belakang, yang berikutnya mulai hari ini atau nanti.
- **[Default]** Admin dan owner bisa memberi **tarif khusus** untuk satu potongan.

## Waktu mencatat potongan

Catat potong menanyakan jumlah gelaran, dan upahnya langsung kelihatan. Boleh dikosongkan dan menyusul. Potongan yang belum ada gelaran atau tarifnya terhitung belum lengkap di HPP, dan muncul sebagai pengingat di Bayar upah.

Banyak kode sekaligus diisi di **Isi gelaran** (dari Bayar upah, tab HPP, atau Cari), diketik ke bawah atau ditempel dari Excel. Potongan yang dicatat di Doubleco juga diisi di sini, karena Doubleco tidak mendapat fitur baru.

## Di gajian Sabtu

- **[Default]** Tiap tukang potong otomatis punya data pekerja, jadi rekening, kasbon, bonus, dan dendanya sama caranya dengan penjahit. Kodenya inisialnya, atau ditambah "CUT" kalau sudah dipakai.
- Notanya sama dengan nota penjahit. Tiap potongan satu baris: kode, gelaran, pcs, tarif, dan jumlahnya, lalu totalnya.
- **[Default]** Potongan sebelum hari mulai tarif pertama hanya dihitung di HPP dan tidak masuk gajian, karena upahnya sudah dibayar di luar aplikasi.

## Kalau potongannya dibetulkan atau dibatalkan

- Belum dikunci di nota: upahnya langsung ikut berubah.
- **[Default]** Sudah dikunci atau dibayar: nota lama tidak diubah. Selisihnya masuk nota berikutnya, sebagai tambahan atau sebagai potongan. Potongannya tidak pernah membuat upah jadi minus; sisanya menunggu upah berikutnya.

## HPP dan laporan

HPP kode memakai upah yang seharusnya (tarif × pcs yang berlaku sekarang), bukan yang sudah dibayar. Laporan upah punya kolom Upah potong. Laporan laba tidak menghitungnya dua kali: upah potong masuk lewat HPP barang, sama seperti upah jahit.

## Di database

`cutting_rates` tarif per gelaran dan tanggal mulai, `cutting_wages` gelaran dan tarif satu kode, `cutting_wage_payments` yang sudah masuk nota. Yang masih harus dibayar selalu dihitung: upah sekarang dikurangi yang sudah masuk nota (view `private.cutting_wage_dues`).
