# Menu yang tumpang tindih digabung, 25 Desember 2026

**Pertanyaan Denny:** setelah melihat admin Deera dan Doubleco, apakah fitur di PRD jadi dobel. Datanya tidak dobel, tapi tiga menu tumpang tindih. Denny setuju ketiganya digabung ("boleh").

| Menu | Jadinya | Kenapa |
|---|---|---|
| Serahkan ke jahit | Dihapus | Digantikan kartu jahit ber-QR dari Doubleco (`2026-12-25-kartu-jahit.md`) |
| Setujui staf | Dihapus, pakai **Staf** | Dua-duanya membuka halaman yang sama. Staf yang menunggu tetap muncul di Menunggu |
| Model dan potongan | Jadi satu dengan **Produk** | Daftar kodenya sama. Alamat `/models` dan `/stock` yang lama pindah sendiri ke `/products` |

Tombol "Staf" menggantikan "Setujui staf" di beranda owner. Mengembalikan menunya cukup menambah satu baris di `src/app/navigation/tasks.ts`, `task-icons.ts`, `task-link.tsx`, dan `messages.ts`.
