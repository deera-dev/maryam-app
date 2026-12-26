# Memindahkan data lama Doubleco, 25 Desember 2026

Langkah terakhir pindahan Doubleco (`2026-12-25-pindahan-doubleco.md`).

**Kata Denny:** "jangan, soalnya itu data production, takutnya kalau kita ubah2 malah ngaruh di prodnya". Jadi Maryam tidak pernah tersambung ke Doubleco. Denny mengunduh salinannya lewat satu perintah yang hanya membaca, lalu memasukkan filenya ke Maryam.

## Cara kerjanya

Halaman `/settings/doubleco` hanya jalan untuk akun developer.

1. Pilih file unduhannya, bentuk CSV atau JSON. File yang tabelnya kurang atau terpotong langsung ditolak.
2. **Cek dulu** menulis semuanya, mencocokkannya dengan Doubleco, lalu membatalkannya. Yang dicocokkan: sisa kasbon setiap orang, isi dan jumlah setiap nota, upah yang belum dikunci, isi setiap kartu, isi setiap WO, dan hasil setiap potongan.
3. **Pindahkan sekarang** melakukan hal yang sama lalu menyimpannya. Kalau ada satu saja yang beda, tidak ada yang tersimpan.
4. Setiap brand hanya bisa menerima data Doubleco satu kali. Saat mulai dipakai sungguhan, salinan terbaru dimasukkan ke production yang masih kosong.

## Yang masuk

Penjahit, CMT luar dan harganya, tarif S, M, L, buku kasbon, nota upah yang sudah dikunci, WO, potongan, dan kartu jahitnya. Minggu yang belum dikunci dihitung langsung oleh Maryam dari kartunya.

- **Nomor kartu tetap.** Kartu yang sedang di penjahit bisa langsung discan di Maryam dengan QR yang sudah tercetak. Kartu baru melanjutkan nomornya.
- **Nomor model ikut Doubleco.** `WO_W-129 VCS` jadi `W-129-VCS`. Potongan berikutnya melanjutkan nomor terbesar.
- **WO ikut semua**, juga yang belum dipotong: ukuran, kain kombinasi, kode pola, catatan perubahan, dan info lanjutannya. Setiap WO tersambung ke potongannya, dan yang belum dipotong tetap memegang nomornya. WO baru melanjutkan sesudahnya.
- **Kain kombinasi** yang tidak punya singkatan di Doubleco dibuatkan singkatan dari namanya. Kalau namanya sudah ada di Maryam, yang itu dipakai.
- **Warna, supplier, dan jenis bahan** diisi "Belum dicatat", karena Doubleco tidak mencatatnya. Modal bahannya kosong.
- **Kartu yang sudah dibayar** ditandai kartu lama, jadi tidak antre diperiksa.
- Nota lama bernomor `DOUBLECO-` dan tidak mencatat kas keluar, karena uangnya keluar sebelum kas dicatat di Maryam.
- Kasbon yang dulu diserahkan langsung masuk sebagai saldo awal, supaya tidak dibayar lagi.
- Kartu yang tanggal setornya lebih awal dari tanggal ambilnya memakai tanggal setor untuk keduanya.
- Penjahit yang tidak aktif masuk sebagai arsip.

## Foto sampel WO

**Kata Denny:** "Bikinin sekarang".

Salinan datanya hanya berisi nama file foto, jadi fotonya diunduh Denny sendiri dari penyimpanan `work-order-photos` milik Doubleco (langkahnya di `docs/runbook.md`). Saat data dipindahkan, nama file setiap WO disimpan di `private.old_sample_photos`. Di `/settings/doubleco` Denny memilih satu folder, dan setiap foto dipasangkan ke WO-nya lewat nama file itu.

- Fotonya dikecilkan dulu di perangkat, sama seperti foto lain.
- Foto WO juga jadi foto produknya kalau produknya belum punya foto.
- WO yang sudah punya foto tidak ditimpa. Kalau terputus di tengah, yang diminta lagi hanya sisanya.
- Hanya akun developer yang bisa.

## Potong ulang, pilihan Denny: "Dipisah"

Satu kode tetap satu kali potong. `WO_W-129 VCS_2` jadi model sendiri dengan kode `W-129-VCS_2`, lengkap dengan hasil potong, kartu, tarif, dan modalnya sendiri. WO-nya juga begitu. Angkanya disimpan di `repeat_number` pada `product_models` dan `work_orders`, yang nilainya 1 untuk potongan biasa.

Hanya data Doubleco yang memakai akhiran ini. Potongan baru di Maryam selalu mendapat nomor berikutnya.

## [Default], menunggu Denny

- **Singkatan bahan dua huruf** ditambah `X`, misalnya `DL` jadi `DLX`, karena Maryam memakai tiga huruf.

## Yang tidak ikut

- **Nomor rekening**, sengaja tidak diunduh. Diisi langsung di Maryam.
- WO yang dibatalkan sebelum dipotong, dan kartu yang dibatalkan.
- Pemeriksaan dan usulan potongan. Belum pernah dipakai di Doubleco. Kalau nanti ada, jumlahnya tampil saat dicek.

Repo ini publik, jadi data asli tidak boleh masuk ke sini, ke tes, atau ke catatan GitHub. Tesnya memakai data buatan (`supabase/tests/doubleco.test.sql`).
