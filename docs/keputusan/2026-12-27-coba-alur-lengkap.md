# Alur lengkap dicoba dari kain sampai laporan, 27 Desember 2026

**Kata Denny:** "test terakhir aja, semua testnya nanti di cek, dari awal alur sampai akhir".

Satu brand kosong, sembilan orang dengan peran berbeda, semuanya lewat layar: owner mengisi pengaturan, kain dan alat masuk, WO, potong, kartu jahit, setoran dengan 1 rusak, finishing, serah ke gudang, kirim ke toko, jual, retur, tutup kas, pesanan reseller, kasbon, potong upah, gajian, bayar supplier, lalu laporan. Jadi tes tetap di `tests/e2e/whole-flow.spec.ts`, jalan di HP dan laptop tiap ada PR.

Angka yang dihitung tangan dan dicek di layar:

| | Hitungan | Hasil |
|---|---|---|
| HPP per pcs | kain 1.600.000, alat 40.000, potong 40.000, jahit 600.000, finishing 19.500, dibagi 39 pcs lolos | Rp 58.962, dengan biaya tetap Rp 60.962 |
| Penjualan | toko 400.000, retur 100.000, reseller 1.200.000 | Rp 1.500.000 |
| Laba bersih | dikurangi HPP 13 pcs 766.506 dan listrik 300.000 | Rp 433.494 |
| Stok | 39 lolos, 13 terjual | gudang 19, toko 7 |
| Kas | semua akun setelah gajian satu orang | Rp 49.015.000 |

Terakhir, owner mengetik HPP total Rp 100.000 di kode yang semuanya sudah tercatat. HPP, laba, stok, dan rugi reject harus tetap sama, karena yang tercatat menang (`2026-12-27-isi-hpp-satu-halaman.md`).

**Yang ketemu dan dibetulkan:**
- Angka 0 di Kirim barang, Serahkan ke gudang, Catat potong, dan Pesanan ditolak dengan pesan "Isi jumlah pcs dengan angka". Orang yang mengisi semua lalu mengganti satu ukuran jadi 0 mentok. Sekarang 0 sama dengan kosong.
- Di isian tabel, kursor bisa pindah sendiri kalau orang sudah menekan kotak lain tepat setelah memilih barang, jadi angkanya masuk ke kotak yang salah. Kelihatan di komputer yang lambat. Sekarang kursor tidak direbut lagi.
