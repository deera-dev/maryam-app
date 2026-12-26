# Migrasi dev terpasang sendiri, 26 Desember 2026

**Kata Denny:** "kartu supabase gak bisa kamu aja yang izinin langsung?", lalu "Siapin" untuk usulan menyambungkan repo ke Supabase dev.

**Status:** disambungkan Denny 26 Desember 2026, pukul 09:59. Tidak ada lagi migrasi yang dipasang dengan tangan.

**Masa peralihan:** beberapa migrasi telanjur dipasang dengan tangan sebelum PR-nya masuk. Pemasangan otomatis berhenti dengan pesan "Remote migration versions not found in local migrations directory" sampai semua PR itu masuk ke `dev`. Sesudah itu semua migrasi yang menunggu terpasang sendiri pada merge berikutnya.

**Yang dipakai:** GitHub Integration milik Supabase, hanya di proyek `maryam-app-dev`, dengan branch `dev`. Jalan di paket gratis. Setiap ada yang masuk ke `dev`, Supabase memasang migrasi baru, lalu Edge Function yang berubah. Cara kerja dan cara menyambungkannya di `docs/deploy.md`.

**Yang tidak ikut:** isi `seed.sql`, pengaturan Auth, dan pengaturan API di `supabase/config.jsonc`. Supabase baru memakainya kalau ada bagian `remotes`, jadi bagian itu tidak boleh ditambahkan. `config/supabase-config.test.ts` menjaganya.

**Production tidak disambungkan.** Migrasi production tetap butuh persetujuan Denny setiap kali, dan caranya diputuskan terpisah.

**Pilihan lain:** GitHub Actions dengan Supabase CLI. Tidak dipakai, karena kunci akun dan kata sandi database harus disimpan di GitHub.
