# Header keamanan, 25 Desember 2026

Menerapkan PRD 7.3: header keamanan (CSP) dipasang di Cloudflare.

**Yang dipakai:**
- Aturannya di `config/security-headers.ts`. Build menulisnya ke berkas `_headers`, dan Cloudflare memasangnya di semua halaman.
- Aplikasi hanya boleh memuat isi dari alamatnya sendiri dan database pasangannya. Alamat database ikut branch, sama seperti `config/deploy-target.ts`.
- Aplikasi tidak bisa ditampilkan di dalam situs lain, dan browser selalu memakai HTTPS.
- Mikrofon, lokasi, dan pembayaran browser dimatikan. Kamera boleh dipakai aplikasi sendiri untuk scan kartu jahit (26 Des 2026, sebelumnya ikut dimatikan sehingga scan tidak bisa jalan). Bluetooth dan serial tidak dimatikan, karena dipakai printer struk dan label.

**Yang perlu diingat:** layanan luar baru, kamera, atau pustaka yang butuh worker harus ditambahkan di berkas itu dulu, baru dipakai. `pnpm preview` memakai header yang sama, jadi tes Playwright gagal kalau ada yang tertahan.

**Longgar di satu tempat:** gaya boleh ditulis langsung di halaman (`style-src 'unsafe-inline'`), karena pemberitahuan singkat Sonner membutuhkannya. Skrip tidak boleh.
