# Library fondasi, 25 Desember 2026

**Keputusan Denny:** rencana minggu 1 disetujui, termasuk library di bawah.

| Library | Untuk apa |
|---|---|
| React, Vite, TypeScript | Kerangka aplikasi, sesuai PRD 7.1 |
| Tailwind, shadcn/ui (Radix, class-variance-authority, clsx, tailwind-merge, tw-animate-css, lucide-react) | Tampilan dan komponen dasar |
| TanStack Router, TanStack Query | Halaman dan data dari server |
| Zustand | Keranjang kasir dan pilihan tampilan |
| React Hook Form, @hookform/resolvers, Zod | Form dan pengecekan isian |
| Sonner | Pemberitahuan singkat |
| Biome, Vitest, Testing Library, Playwright | Format, lint, dan tes |

Versi dikunci di `pnpm-lock.yaml`. Dependabot mengusulkan versi baru setiap minggu ke `dev`.

**Catatan:**
- Supabase CLI dipasang bersama tabel dasar. supabase-js dipasang di PR yang pertama memakainya.
- exceljs belum dipasang. Rilis terakhirnya Oktober 2023, jadi penggantinya dibandingkan dulu di minggu 2.
- Batas 200 baris per file dijaga Biome. `src/shared/messages.ts` dikecualikan karena semua teks layar ada di sana.
- Halaman contoh memakai warna netral sementara. Arah desain dipilih Denny di PR 5.
