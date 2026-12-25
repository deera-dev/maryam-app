# Keputusan awal, 19 sampai 20 Desember 2026

Semua keputusan Denny sebelum pembangunan. Setiap keputusan baru setelah ini ditulis di file sendiri: `YYYY-MM-DD-judul.md` berisi apa, kenapa, dan pilihan lain.

## Sistem
| Topik | Keputusan | Pilihan lain yang tidak dipakai |
|---|---|---|
| Database | Satu kode, satu database, `brand_id` + RLS di setiap tabel | Database per brand, salin kode per brand |
| Repo | GitHub di akun Denny selama pembangunan, lalu organisasi usaha om | Organisasi om sejak awal |
| Login | Daftar sendiri lewat email, disetujui admin, masuk dengan nama pengguna dan kata sandi, profil tidak wajib | Akun dibuat admin, nomor HP |
| Hosting (diganti 25 Desember 2026, lihat `2026-12-25-hosting-cloudflare.md`) | Vercel Hobby saat pembuatan, Vercel Pro sebelum hari dipakai | Cloudflare Pages |
| Akun Claude | Akun baru atas nama Denny, khusus proyek ini | |
| Pemilik | Satu owner untuk Maryam, Ameena, Chaira | |
| Staging (diganti 25 Desember 2026 jadi `maryam-dev.bynamed.com`) | `dev.<domain>`, bukan `coba-maryam` | |
| Backend | Supabase Singapura | Backend buatan sendiri |

## Data produksi
| Topik | Keputusan |
|---|---|
| HPP bahan | Per pembelian (lot), paling presisi. Lot tertua dipilihkan otomatis, staf tinggal konfirmasi |
| Kode model | Inisial tukang potong + nomor urut per tukang potong + singkatan bahan utama (W-002-VCS) |
| Singkatan bahan | 3 huruf per bahan, bahan utama = pemakaian terbanyak, bisa diganti |
| Upah barang reject (diganti 25 Desember 2026, lihat `2026-12-25-upah-jahit-ikut-doubleco.md`) | Tergantung penyebab: salah jahit tidak dibayar sampai diperbaiki dan lolos, bukan salah jahit tetap dibayar. Pilihan lain: tidak dibayar, dibayar penuh |
| Pembagi modal per pcs | Pcs lolos, dengan rincian rugi reject per pcs. Pilihan lain: pcs hasil potong, pcs lolos tanpa rincian |
| Biaya finishing | Dari upah borongan: harga pasti per pcs untuk tiap pekerjaan finishing (buang benang, gosok, label, lipat, seri, pasang kancing, dll), dicatat per pekerja. Pilihan lain: tarif manual, dari gaji bulanan |
| Periode bayar | Upah borongan (jahit dan finishing) tiap Sabtu, gaji karyawan bulanan. Pilihan lain: semua dua mingguan, diatur per orang |
| Cara jual | Semi grosir: biasanya per seri, kadang satuan. Satu seri = satu kode model, semua warna, satu ukuran (A-101-VCS midi, 5 warna = 5 pcs). Kasir dan pesanan mendukung keduanya. Harga seri per pcs boleh kosong, kalau kosong dipakai harga satuan |
| Saldo kas | Dipisah per akun: laci tiap toko dan tiap rekening, QRIS ke rekening tempat cair, pindah dana antar akun. Pilihan lain: satu saldo, satu saldo dengan label cara bayar |
| Bahan | Kode vendor (MJF 256 / 2), jenis (motif, polos, puring, brukat, dll), satuan yard atau panel, input cm/m/yard |

## Aturan repo
| No | Keputusan |
|---|---|
| 1 | CLAUDE.md pendek, detail di docs |
| 2 | Branch main + dev + fitur pendek, merge hanya kalau semua cek lolos |
| 3 | Perubahan database hanya lewat file migrasi |
| 4 | Tes lengkap (cakupan 80% adalah default) |
| 5 | Semua teks layar di satu file |
| 6 | Logika di backend (RPC + Edge Functions), CRUD lengkap, arsip untuk master, batal dengan alasan untuk transaksi, file pendek (200 baris default), tanpa komentar |
| 7 | Daftar keamanan, termasuk kolom rahasia tidak terkirim ke peran tanpa izin |

## Teknologi
React + Vite, shadcn/ui + Tailwind, TanStack Query + supabase-js (Zustand kecil), React Hook Form + Zod, PDF/Excel/struk di browser, pemantau error buatan sendiri.

## Menu dan layar
| Topik | Keputusan |
|---|---|
| Navigasi | Tombol tugas di beranda + bar Beranda, Riwayat, Akun. Owner/admin: Menu di HP/tablet tegak, menu samping di tablet mendatar dan laptop |
| Hak akses | Peran tetap + izin khusus dari owner (modal/HPP, ubah harga, batal transaksi, gaji) |
| Beranda | Tombol tugas + daftar Menunggu untuk semua peran, owner tambah 3 sampai 4 angka |
| Produksi | Per tahap dengan serah terima, jumlah per ukuran, reject saat setor, upah dari setor dikurangi kasbon |
| Kasir | Mode Kode dan Foto, distribusi Kirim/Terima |
| Laporan | Halaman laporan + ringkasan harian lewat notifikasi Web Push |

## Tampilan
| Topik | Keputusan |
|---|---|
| Gaya | Dasar bersih, warna brand hanya aksen |
| Warna | Warna resmi brand di pengaturan, cek kontras otomatis |
| Huruf | Satu huruf disimpan sendiri, minimal 16 px, tombol sekitar 52 px, Teks besar |
| Terang/gelap | Ikut HP + pilihan manual |
| Ikon | Ikon khusus Maryam, status label bertulisan |
| Dokumen | Satu template per jenis dokumen |

## Pembangunan dan peluncuran
| Topik | Keputusan |
|---|---|
| Urutan | Modul lengkap satu per satu, 9 minggu |
| Data awal | Template Excel dengan cek saat impor |
| Pelatihan | Per peran di dev + panduan di aplikasi |
| Hari dipakai | Pindah penuh |
| Laporan masalah | Tombol di aplikasi, grup WhatsApp, dan PJ harian, semua ke satu daftar |
