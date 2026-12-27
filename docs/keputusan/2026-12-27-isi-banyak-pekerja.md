# Isi banyak pekerja sekaligus, 27 Desember 2026

PRD 10.2 minta data awal penjahit dan saldo kasbonnya dimasukkan dari Excel. Tadinya pekerja, rekening, dan sisa kasbon lama diisi satu per satu.

**Pekerja**, tombol **Isi banyak pekerja** (`/workers/fill`): satu tabel, diketik atau ditempel dari Excel, satu kali simpan. Kolomnya kode, nama, pekerjaan, bank atau dompet, nomor rekening, atas nama, dan sisa kasbon lama.

| 43 pekerja yang belum punya rekening | Dulu | Sekarang |
|---|---|---|
| Halaman dibuka | 43 | 1 |
| Simpan | 43 | 1 |

**[Default]**
- Kode baru jadi pekerja baru. Kode yang sudah ada cuma dilengkapi rekening dan kasbon lamanya. Nama dan pekerjaan orang yang sudah ada tetap diubah di halamannya, supaya salah ketik kode tidak mengganti orang lain.
- Pekerjaan yang dikosongkan berarti Jahit. Atas nama yang dikosongkan sama dengan nama pekerjanya.
- DANA, OVO, GoPay, ShopeePay, dan LinkAja dicatat sebagai dompet digital, sisanya rekening bank.
- Rekening yang diisi mengganti rekening yang sekarang. Yang lama tetap ada di riwayat.
- **Sisa kasbon lama** hanya untuk owner, sama seperti di Buku kasbon, dan hanya sekali per orang.
- Yang boleh membuka: staf Jahit, admin, owner.

Simpannya satu transaksi lewat `save_worker_sheet`. Kalau satu baris ditolak, tidak ada yang masuk.
