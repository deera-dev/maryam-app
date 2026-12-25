# Alamat dan deploy, 25 Desember 2026

**Kata Denny:** "bikin maryam.bynamed.com untuk production dan maryam-dev.bynamed.com untuk dev testingnya".

**Yang dipakai:** Cloudflare Workers dengan berkas statis, satu Worker per alamat. Cara kerjanya di `docs/deploy.md`.

**Library baru:** `wrangler`, alat resmi Cloudflare untuk memasang aplikasi. Hanya dipakai saat build. Skrip pemasangan milik `esbuild` dan `workerd` tidak dijalankan, diatur di `pnpm-workspace.yaml`.

**Masih ditanyakan sebelum `dev` pertama kali masuk ke `main`:** cara migrasi production dijalankan. Persetujuan Denny tetap wajib setiap kali.

**Pilihan lain:** deploy lewat GitHub Actions. Tidak dipakai, karena kunci akun Cloudflare harus disimpan di GitHub.
