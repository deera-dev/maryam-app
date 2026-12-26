# Cetak langsung, label, dan geser cetakan, 26 Desember 2026

**Keputusan Denny:** sisa fitur Doubleco dikerjakan semua, termasuk cetak langsung tanpa dialog, label 40 × 30 mm, dan geser cetakan.

## Cara kerjanya

- **Cetak langsung** lewat aplikasi QZ Tray di komputer yang tersambung ke printer. Halaman Pengaturan > Printer (`/settings/printing`) mencari printernya, lalu tiap jenis kertas dipilihkan satu printer. Pilihannya disimpan di komputer itu saja.
- Jenis kertas yang belum dipilihkan printer tetap lewat dialog cetak seperti sekarang. Begitu juga kalau QZ Tray tidak menjawab: orangnya diberi tahu, lalu dialog cetak dibuka.
- Lembarannya dijadikan PDF seukuran kertas (`src/shared/print/sheet-pdf.ts`). Lembar mendatar diputar ke kertas tegak. THP dibuat hitam putih 180 dpi, sesuai printer dot matrix. Ukuran dan caranya sama dengan Doubleco, yang sudah dipakai di printer aslinya.
- **Struk kasir** memakai jalan yang sama. Printernya dipilih di bagian Printer struk, hanya tampil di komputer, dan perintahnya ESC/POS.
- **Geser cetakan** (`/print/shift`, dari halaman Printer) disimpan per brand dan per kertas di `print_offsets` (kartu jahit, kartu WO, THP), jadi berlaku untuk semua orang. Paling jauh 20 mm, setengah milimeter per ketukan.
- **Label 40 × 30 mm** berisi kode model dan ukurannya, dari halaman kartu WO dan halaman model di Jahit. Lewat kabel kalau printernya sudah dipilih, selain itu lewat printer Bluetooth yang sama dengan struk (Chrome atau Edge di Android dan komputer, tidak bisa di iPhone). Perintah printernya TSPL.

## Pilihan awal [Default]

- Nota upah, rekap, dan buku pekerja ikut satu pilihan: printer A4. Surat jalan tetap lewat dialog.
- Yang boleh memilih printer: owner, admin, dan bagian yang mencetak (jahit, potong, gudang bahan, keuangan). Yang boleh menggeser cetakan: owner, admin, dan bagian jahit.

## Sertifikat QZ Tray

Tanpa sertifikat, QZ Tray menampilkan pertanyaan izin tiap kali mencetak. Untuk menghilangkannya, sertifikat dan kunci dari QZ Tray disimpan sebagai rahasia Edge Function `sign-print`: `QZ_CERTIFICATE` dan `QZ_PRIVATE_KEY` (PEM, `BEGIN PRIVATE KEY`). Kuncinya tidak pernah sampai ke browser, dan hanya staf yang masuk yang bisa meminta tanda tangan. Langkahnya di `docs/runbook.md`.

Header keamanan mengizinkan sambungan ke `wss://localhost` di empat port QZ Tray, dan tidak ke tempat lain. Chrome akan bertanya sekali apakah situs ini boleh memakai aplikasi di perangkat ini.

## Library baru

| Library | Untuk apa | Alternatif |
| --- | --- | --- |
| qz-tray | Bicara dengan QZ Tray | Tidak ada, ini library resminya |
| html-to-image | Mengubah lembar di layar jadi gambar | html2canvas tidak mengenal warna CSS yang dipakai aplikasi ini |
| jspdf | Membuat PDF dengan ukuran kertas sendiri | pdf-lib lebih kecil, tapi belum pernah dicoba di printer aslinya |

Ketiganya baru diunduh saat orang mencetak langsung.

## Yang belum dicoba

Printer asli, QZ Tray asli, dan printer label Bluetooth. Tes otomatis memakai QZ Tray tiruan di Chromium.
