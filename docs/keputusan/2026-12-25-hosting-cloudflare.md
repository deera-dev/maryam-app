# Hosting di Cloudflare, 25 Desember 2026

**Keputusan Denny:** "Pakai Cloudflare", untuk alamat dev dan production. Menggantikan Vercel di keputusan 20 Desember.

**Kenapa:** paket gratis Vercel tidak boleh dipakai untuk usaha, dan versi berbayarnya $20 per bulan per developer. Paket gratis Cloudflare cukup untuk dua alamat, karena akses ke berkas statisnya tidak dibatasi. Harga dicek 25 Desember 2026.

**Akibatnya:**
- Domain dikelola di Cloudflare. Denny sudah punya domainnya, dan dev memakai subdomain.
- Akun Cloudflare, persetujuan syaratnya, dan pemindahan domain dikerjakan Denny.
- Rencananya dua deploy dari satu repo, satu per branch, masing-masing dengan setelannya sendiri. Caranya dipastikan di PR deploy.

**Pilihan lain:** Netlify, paket gratisnya terbatas jumlah rilisnya. Vercel, berbayar sejak awal.
