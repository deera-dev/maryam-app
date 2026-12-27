# Fitur: Cutting dan kode model

Diambil dari `docs/PRD.md` bagian 4.4. Kalau alur atau tabel berubah, perbarui file ini dan PRD di PR yang sama.

Aturan umum semua modul ada di PRD bagian 4 (CRUD lengkap, cari, filter, urutkan, arsip, batal dengan alasan, satu kejadian satu RPC). Tanda [Default], [Saran], dan [Menunggu om] artinya sama dengan di PRD.

Dipakai: tukang potong / staf cutting. Minggu 3.

Data master:
- Tukang potong dengan inisial unik per brand. Kalau huruf depan sudah dipakai, tukang potong baru memakai dua huruf, misal WA dan WI. Aplikasi menolak inisial yang sudah dipakai.
- Model (`product_models`), dibuat saat potongannya dicatat. Satu model biasanya memakai 2 bahan atau lebih.

Kode model:
- Satu kode untuk satu kali potong (keputusan Denny, 25 Des 2026). Desain yang dipotong lagi mendapat kode baru.
- Format: inisial tukang potong, nomor urut **per tukang potong**, singkatan bahan utama. Contoh W-002-VCS.
- Bahan utama otomatis diambil dari bahan dengan pemakaian terbanyak di model itu. Staf bisa menggantinya.
- Kode vendor lengkap tetap tersimpan di halaman model.
- Nomor urut dimulai lagi dari 001 setiap tutup buku, setahun sekali (kata Denny, 24 Des 2026). Kode lama dan datanya tetap ada. Satu putaran nomor disebut **periode**, misal Periode 2027.
- Kode model unik per brand dalam satu periode. Stok, penjualan, dan laporan menunjuk ke model (id), bukan ke teks kode.
- Tutup buku dilakukan owner di Pengaturan, **Tutup buku** (`docs/keputusan/2026-12-27-tutup-buku.md`).
- [Default] Stok kode periode lama tetap ada dan tetap bisa dijual.
- Kode yang sama di periode berbeda dibedakan dengan **label periode terpisah** (keputusan Denny, 24 Des 2026: pilihan 2). Teks kode tetap W-002-VCS. Di samping kode tampil label kecil dua angka tahun, misal "27", di aplikasi, struk, nota, surat jalan, dan laporan. Kalau kode yang dipilih atau diketik punya stok di dua periode, kasir dan gudang diminta memilih periodenya dengan satu tekan. **[Default]** Label hanya tampil di daftar pilih kalau kode itu memang kembar, tapi selalu dicetak di dokumen.

Kartu WO (perintah potong, sebelum kainnya dipotong):
1. Pilih tukang potong, bahan utama, dan ukurannya. Kain kombinasi, kode pola, foto sampel, perubahan dari sampel, dan info lanjutan boleh kosong.
2. Kode model dipesan sejak WO disimpan, lalu kartunya dicetak di kertas 12 × 15 cm.
3. Isi hasil potong dari WO itu: tukang potong, kain, kode, dan ukurannya sudah terisi.
4. WO yang sudah dipotong terkunci. Membatalkan potongannya membuka WO-nya lagi.

Catat potong tanpa WO tetap bisa. Rinciannya di `docs/keputusan/2026-12-26-kartu-wo.md`.

Alur catat potong:
1. Pilih tukang potong. Kode model dibuat otomatis.
2. Untuk setiap bahan yang terpakai, isi jumlahnya per warna. Bahan per yard boleh dalam cm, m, atau yard. Bahan per panel diisi jumlah panel.
3. Aplikasi memilihkan lot paling lama yang masih ada sisanya. Staf tinggal tekan Simpan, atau ganti lot kalau kain yang dipotong berbeda.
4. Kalau satu potongan memakai kain dari dua lot, yard-nya dibagi ke keduanya. **[Default]** aplikasi membagi otomatis saat lot pertama tidak cukup, staf bisa mengubah.
5. Isi hasil potong per warna dan ukuran (midi, midi jumbo, standar, jumbo; daftar ukuran dibaca dari pengaturan brand). Jumlah gelarannya menentukan upah tukang potong, dan boleh menyusul (`docs/keputusan/2026-12-27-upah-potong.md`).
6. Simpan. Sisa bahan berkurang, HPP bahan potongan itu terhitung.

Salah catat: **Betulkan potongan** di tab Potongan mengganti tanggal, kain, dan hasilnya dengan alasan, juga saat kartu jahitnya sudah ada. Sisa kain, HPP, dan stok ikut benar. Tukang potong, kode, dan bahan utama tetap; kalau itu yang salah, potongannya dibatalkan. Rinciannya di `docs/keputusan/2026-12-26-koreksi-hasil-potong.md`.

Rumus modal bahan per pcs:

```
modal bahan per pcs = Σ (pemakaian bahan × harga lot asal) / jumlah pcs hasil potong
```

Angka ini adalah modal bahan sementara saat potong. Angka final dibagi ke pcs lolos setelah finishing selesai (lihat 4.5).

Tanpa geser ke samping: isian hasil potong per warna dan ukuran di HP disusun ke bawah, satu warna per kelompok berisi 4 isian ukuran.

Riwayat: setiap perubahan di modul ini tercatat lengkap (sebelum dan sesudah, siapa, kapan, alasan, pemberi izin) dan tampil di tab Riwayat halaman detail (PRD 4.17).

Daftar (cari, filter, urutkan; aturan Denny 24 Des 2026, semua berjalan di database):
- **Tukang potong:** cari nama, inisial. Filter aktif atau arsip. Urutkan nama, terbaru.
- **Kartu WO:** cari kode, kode pola, kain, tukang potong. Filter status, tukang potong, bahan utama, ukuran, perubahan, tanggal. Urutkan belum dipotong dulu, terbaru, terlama, kode.
- **Model:** tampil di menu **Produk** (`docs/fitur/stok.md`), karena satu kode untuk satu kali potong dan daftarnya sama. Rincian potongan ada di tab Potongan halaman produk, HPP-nya di tab HPP. Tahap tiap kode, dari belum ada kartu sampai di toko, ada di **Semua kode** (`docs/keputusan/2026-12-26-tahap-produksi.md`).

Rinciannya di `docs/keputusan/2026-12-25-potong-dan-kode-model.md`.

Selesai kalau potongan seperti W-002-VCS tercatat dengan HPP bahannya, dan sisa bahan per lot berkurang dengan benar.
