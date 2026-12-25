# Pindahan Doubleco ke Maryam, 25 Desember 2026

**Kata Denny:** "doubleco itu sebenernya bagian dari maryam ini juga, saya dulu membuatnya untuk membantu kepala produksinya, jadi sebenarnya kita sudah menyelesaikannya, tinggal ambil datanya dan codingannya lalu disesuaikan dengan aplikasi ini".

Doubleco adalah aplikasi kepala produksi: kartu jahit ber-QR, scan setoran, pemeriksaan, kasbon, dan gajian Sabtu. File ini membandingkan aturannya dengan rencana Maryam, dan mencatat mana yang diikuti. Isinya dibaca dari kode dan migrasi terakhir Doubleco, karena dokumennya sudah tertinggal di beberapa bagian.

## Yang dipindah

| Bagian di Doubleco | Jadinya di Maryam | Nama di kode |
|---|---|---|
| Penjahit, kode, rekening | Pekerja borongan, satu tabel dengan pekerja finishing | `workers`, `worker_payment_accounts` |
| CMT luar | Tempat jahit luar dengan harga sendiri | `sewing_workshops` |
| Tarif S, M, L | Tingkat upah dengan tanggal berlaku | `wage_rates` |
| Upah khusus per WO | Upah khusus per kode model | `product_model_wages` |
| Kartu jahit ber-QR | Kartu jahit ber-QR | `sewing_cards` |
| Scan setor, sisa menyusul | Sama | `sewing_cards` |
| Pemeriksaan per putaran | Sama, ditambah alasan reject | `inspections`, `reject_reasons` |
| Usulan potongan | Sama, diputuskan owner di aplikasi | `deduction_proposals` |
| Buku kasbon | Buku mutasi kasbon, dipakai juga oleh staf | `cash_advance_movements` |
| Gajian Senin sampai Sabtu | Nota upah per orang per minggu | `wage_periods`, `wage_payments` |
| Tambahan (THR, bonus, sampel) | Tambahan dan potongan manual | `pay_adjustments` |
| Cetak kartu, THP, rekap setoran, buku penjahit | Sama, ukuran kertas tetap | |

## Yang sama

Tukang potong, bahan, warna, ukuran, riwayat perubahan, dan akun sudah ada di Maryam, jadi versi Doubleco tidak dipindah. Edge Function Doubleco juga tidak dipindah, karena semua hitungan Maryam ada di RPC database.

## Aturan yang berbeda

| Hal | Doubleco | Rencana Maryam | Yang diikuti |
|---|---|---|---|
| Upah barang salah jahit | Kartu yang disetor dibayar penuh. Rusak permanen jadi potongan kalau owner setuju | Belum dibayar sampai diperbaiki dan lolos (keputusan Denny, 20 Des 2026) | Doubleco, keputusan Denny 25 Des 2026. Lihat `2026-12-25-upah-jahit-ikut-doubleco.md` |
| Dasar upah | Tingkat S, M, L, atau upah khusus per WO | Upah per pcs per kode model | **Usul, belum ditanyakan:** dua-duanya. Kode model diberi tingkat, atau upah khusus |
| Cicilan kasbon | Boleh melebihi sisa kasbon atau upah minggu itu, setelah dikonfirmasi | Tidak boleh **[Default]** | **Usul, belum ditanyakan:** ikut Doubleco, karena dibuat dari cara kerja kepala produksi |
| Kasbon baru | Ikut transfer Sabtu, atau diserahkan langsung | Tidak diatur | Doubleco. Yang diserahkan langsung mencatat kas keluar hari itu |
| Kapan nama penjahit dicatat | Saat kartu kembali. Saat dibagikan, namanya ditulis tangan di kartu | Saat barang diserahkan | Boleh dicatat saat diserahkan, wajib terisi saat setor. Kartu yang belum ada namanya tampil sebagai "Penjahit belum dicatat" |
| Warna di kartu | Sejak akhir Oktober kartu dihitung per iketan per ukuran, tanpa warna | Stok dan seri butuh warna | Satu kartu satu ukuran, isinya satu warna atau lebih, diambil dari hasil potong |
| Jumlah di kartu dikoreksi | Mengubah hasil potong | Hasil potong milik modul potong | Jumlah kartu tidak boleh melebihi hasil potong. Kalau hasil potongnya yang salah, potongannya yang dikoreksi |
| Rusak karena kain atau potong | Tidak dibedakan | Dibedakan lewat alasan reject | Maryam. Hanya salah jahit yang bisa jadi potongan |
| Kode | Angka di `W-124 VCS` adalah kode produk. Potong ulang diberi akhiran `_2` | Satu kode satu kali potong, nomor urut per tukang potong | Maryam |
| Salah catat | Bisa dihapus atau dibuka lagi | Dibatalkan dengan alasan | Maryam. Selama minggu upahnya belum ditutup, kartu dan setoran bisa dibatalkan tanpa batas 15 menit, karena belum ada uang keluar |
| Uang keluar | Hanya ditandai sudah dibayar | Mencatat kas keluar per akun | Maryam |
| Pekerja berhenti | Hilang sendiri setelah 90 hari, sisa kasbonnya jadi kerugian | Diarsip | Maryam. Sisa kasbon dicatat sebagai kerugian hanya kalau ada yang menekan tombolnya |
| Harga sampel | Dua harga tetap, tertulis di kode | Tidak diatur | Jumlah dan harganya diisi, bukan ditulis di kode |

CMT luar tetap di luar gajian Sabtu. Harganya ikut masuk modal per pcs.

## Yang berubah dari PRD

- Label QR semula di luar cakupan (PRD 4.6). Sekarang masuk, karena sudah ada di Doubleco.
- Kartu jahit menggantikan surat jalan ke penjahit. Kartunya yang jadi bukti serah terima.

## Belum dipindah

- **Kartu WO** (perintah potong 12 × 15 cm dengan kode pola, catatan perubahan, dan foto sampel). Di Maryam potongan dicatat setelah dipotong, jadi perintah sebelum potong belum punya tempat. Perlu dibicarakan bersama modul potong, dan butuh penyimpanan foto.
- **Cetak langsung tanpa dialog** lewat program tambahan di PC, dan label 40 × 30 mm. Menyusul setelah cetak biasa dipakai.

## Data lama

Data Doubleco ada di Supabase lain yang tidak tersambung ke sini. Data asli tidak boleh masuk repo, tes, contoh, atau catatan proses. Impornya dibuat bisa diulang dan dicoba dengan data buatan. Data asli dipindah setelah Denny bilang ya.

Yang perlu diputuskan setelah datanya terlihat:

1. **Kode lama.** Nomor lama yang ikut dimasukkan membuat nomor berikutnya melanjutkan sendiri, karena nomor baru = nomor terbesar tukang potong itu di periode berjalan ditambah satu.
2. **Potong ulang (`_2`).** Nomornya tidak bisa kembar dengan potongan pertamanya, karena nomor unik per tukang potong per periode. Pilihannya: semua kode lama masuk periode yang sudah ditutup, atau yang `_2` mendapat nomor sendiri dan kode lamanya disimpan di catatan.
3. **Kartu lama tanpa warna.** Warnanya tidak pernah dicatat, jadi kartu itu tidak bisa jadi stok per warna. Upah dan kasbonnya tetap bisa dipindah utuh.
4. **Bahan.** Doubleco tidak mencatat pembelian bahan, jadi modal bahan potongan lama kosong.

## Urutan PR

1. Pekerja, rekening, tempat jahit luar, dan tarif upah.
2. Kartu jahit dari hasil potong, dan cetak kartu.
3. Scan setor dan sisa yang menyusul.
4. Pemeriksaan dan alasan reject.
5. Kasbon.
6. Gajian Sabtu dan daftar transfer.
7. THP, rekap setoran, buku penjahit, dan ekspor.
8. Impor data lama.
