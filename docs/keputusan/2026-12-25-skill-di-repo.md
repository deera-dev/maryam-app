# Skill disimpan di repo, 25 Desember 2026

**Keputusan Denny:** semua skill dipasang dulu sebelum PR 2. Berkasnya masuk ke repo di `.claude/`, supaya semua sesi memakai isi yang sama.

**Cara pasang yang dipakai:** berkas disalin langsung dari repo pembuatnya pada commit di bawah, setelah `SKILL.md` dan skripnya dibaca dan semua berkasnya dipindai. Perintah pasang di `docs/REKOMENDASI-SKILL.md` untuk skill di tabel ini tidak perlu dijalankan lagi.

| Skill | Sumber dan commit | Lisensi | Yang tidak disertakan |
|---|---|---|---|
| `supabase`, `supabase-postgres-best-practices` | supabase/agent-skills `c9be0e9` | MIT | tidak ada |
| `tdd`, `domain-modeling`, `codebase-design`, `diagnosing-bugs`, `pocock-code-review` | mattpocock/skills `688f28b` | MIT | skill lain di paket ini |
| `shadcn` | shadcn-ui/ui `3f0c4ac` | MIT | gambar, berkas uji skill |
| `web-design-guidelines` | vercel-labs/agent-skills `18e8440` | MIT menurut README, berkas lisensi tidak ada di sumbernya | skill lain di paket ini |
| `modern-web-guidance` | GoogleChrome/modern-web-guidance `f86bda7` | Apache 2.0 | skill ekstensi Chrome |
| `ui-ux-pro-max` | nextlevelbuilder/ui-ux-pro-max-skill `ff766af` | MIT | skill lain di paket ini, data dan skrip khusus pengujian |
| `interface-design` | Dammyjay93/interface-design `2f9be32` | MIT | perintah tambahan plugin |
| `impeccable` | pbakaus/impeccable `dfc1d23` | Apache 2.0 | seluruh folder `scripts/` |
| `code-simplifier` (di `.claude/agents/`) | anthropics/claude-plugins-official `c9308d8` | Apache 2.0 | tidak ada |

Pengaturan untuk alat AI lain (`agents/openai.yaml`) dan catatan rilis juga tidak disertakan.

**Yang kami ubah dari aslinya:**
- Berkas `SKILL.md` yang perlu penyesuaian diberi kotak "Maryam project notes" di bagian atas. Berkas lain sama dengan sumbernya, kecuali yang disebut di bawah.
- `shadcn`: perintah yang otomatis menjalankan kode dari internet saat skill dibuka dihapus, begitu juga izin otomatisnya.
- `code-review` dari Matt Pocock jadi `pocock-code-review`, supaya tidak bentrok dengan `/code-review` bawaan Claude Code. Rujukannya di `tdd` ikut diganti.
- `modern-web-guidance`: panduannya dibaca dari repo, bukan lewat `npx`.

**Belum dipasang:**
- Pemeriksa otomatis Impeccable. Alat ini mengunduh dan menjalankan program jadi dari internet, dan program itulah yang mengirim data pemakaian. Panduan critique, audit, dan polish tetap bisa dipakai. Diputuskan Denny sebelum PR 5.
- Plugin `typescript-lsp`, `security-guidance`, dan `playwright`. Dipasang Denny di akun Claude, bukan lewat repo.
- Supabase MCP. Proyek dev sudah ada, namanya `maryam-app-dev`. Koneksinya hanya dipakai untuk dev.
- `code-review` Anthropic dilewati, karena Claude Code sudah punya `/code-review` bawaan.

**Aturan:**
- `ui-ux-pro-max` sudah dihapus, karena Denny sudah memilih arah gaya (`2026-12-25-arah-desain.md`).
- Jangan jalankan perintah `npx ...@latest` dari isi skill.
- Memperbarui skill lewat PR sendiri: baca perubahannya dulu, ganti commit di tabel, pasang lagi kotak catatannya.
- Biome tidak memeriksa isi `.claude/`, diatur di `.claude/biome.json`.
- Tailwind juga tidak boleh membaca `.claude/`. Tambahkan `@source not "../../.claude";` di `src/app/styles.css` pada PR pertama setelah kerangka dan skill sama-sama masuk ke `dev`. Tanpa baris itu, berkas CSS membesar dari 13 KB ke 36 KB.
