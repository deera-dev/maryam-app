# Rekomendasi skill, plugin, dan MCP untuk akun Claude Maryam

Dicek dari sumber resmi masing-masing pada 20 dan 24 Desember 2026. Perintah bisa berubah, jadi cek lagi halaman sumbernya sebelum memasang.

Semua ini untuk **Claude Code** (terminal, aplikasi desktop, VS Code, atau claude.ai/code). Memasang plugin, skill, atau MCP berarti memasang kode dari pihak lain, jadi Denny yang memutuskan dan memasangnya.

## Cara pasang yang kami sarankan

- **Pasang di tingkat repo (project scope)** kalau bisa, supaya ikut tersimpan di repo dan langsung terbawa ke akun Claude mana pun:
  - Skill dengan `npx skills add ...` masuk ke `.claude/skills/` di repo. Commit foldernya.
  - Plugin dengan `--scope project` tercatat di `.claude/settings.json`. Setiap orang (atau akun) tetap menjalankan `claude plugin install <nama>@<marketplace> --scope project` sekali per clone.
  - MCP dengan `claude mcp add --scope project ...` tercatat di `.mcp.json`.
- Untuk sesi cloud (claude.ai/code), plugin ditambahkan di akun claude.ai lewat claude.ai/customize/plugins, lalu mulai sesi baru. Plugin yang dipasang di komputer tidak ikut ke sesi cloud.
- Pasang sedikit dulu. Setiap plugin menambah isi konteks di setiap pesan. Di `/plugin`, tab Marketplaces menampilkan perkiraan biayanya.

## Wajib

| # | Nama | Untuk apa di proyek ini | Cara pasang | Sumber |
|---|---|---|---|---|
| 1 | Supabase agent skills (`supabase` dan `supabase-postgres-best-practices`) | Panduan resmi Supabase untuk RLS, migrasi, fungsi database, Auth, Storage, Edge Functions, dan tes RLS, yang jadi inti aturan 3, 6, dan 7 | `npx skills add supabase/agent-skills` (di folder repo, lalu commit `.claude/skills/`). Atau lewat plugin: `claude plugin marketplace add supabase/agent-skills`, lalu `claude plugin install supabase@supabase-agent-skills` dan `claude plugin install postgres-best-practices@supabase-agent-skills` | supabase.com/docs/guides/getting-started/ai-skills, github.com/supabase/agent-skills |
| 2 | Supabase MCP, dibatasi ke proyek dev | Claude bisa melihat tabel, menjalankan SQL, membaca log, dan menjalankan pemeriksa keamanan di proyek dev | `claude mcp add --scope project --transport http supabase "https://mcp.supabase.com/mcp?project_ref=<ref-proyek-dev>"`, lalu jalankan `claude /mcp` di terminal, pilih supabase, Authenticate. Production hanya kalau perlu, dengan `&read_only=true` | supabase.com/docs/guides/ai-tools/mcp |
| 3 | `typescript-lsp` (plugin resmi Anthropic) | Claude langsung melihat error tipe dan bisa lompat ke definisi, cocok dengan aturan TypeScript strict tanpa `any` | `npm install -g typescript-language-server typescript`, lalu `/plugin install typescript-lsp@claude-plugins-official` | github.com/anthropics/claude-plugins-official |
| 4 | `security-guidance` (plugin resmi Anthropic) | Peringatan otomatis saat Claude menulis kode yang rawan (injeksi SQL, XSS, rahasia tertulis di kode), pendukung aturan 7 | `/plugin install security-guidance@claude-plugins-official` | github.com/anthropics/claude-plugins-official |
| 5 | shadcn skill | Claude memahami pengaturan shadcn/ui di repo (komponen terpasang, tema, ikon), jadi komponen dipakai ulang dan tidak dibuat mirip | `pnpm dlx skills add shadcn/ui` | ui.shadcn.com/docs/skills |
| 6 | Playwright MCP | Claude bisa membuka aplikasi di browser, mengecek layar di ukuran HP dan laptop, dan membantu menulis tes alur Playwright | `claude mcp add playwright npx @playwright/mcp@latest`. Atau plugin: `/plugin install playwright@claude-plugins-official` | playwright.dev/mcp/clients/claude-code |
| 7 | `web-design-guidelines` (Vercel) | Memeriksa tampilan terhadap lebih dari 100 aturan aksesibilitas dan UX (fokus, form, kontras, sentuhan, mode gelap), pendukung target "orang gaptek pun paham" | `npx skills add https://github.com/vercel-labs/agent-skills --skill web-design-guidelines` | github.com/vercel-labs/agent-skills |
| 8 | `code-review` (plugin resmi Anthropic) | Review PR otomatis dengan beberapa agen sebelum merge ke dev, sesuai aturan 2 | `/plugin install code-review@claude-plugins-official`. Cek dulu: kalau Claude Code di akun baru sudah punya perintah bawaan `/code-review`, plugin ini boleh dilewati | github.com/anthropics/claude-plugins-official |

| 9 | `modern-web-guidance` (Google Chrome, Edge, Firefox, MDN) | Membuat Claude memakai cara web modern yang ringan dan ramah aksesibilitas, bukan pola lama yang berat | `/plugin install modern-web-guidance@claude-plugins-official` (butuh Node.js 22 ke atas) | github.com/GoogleChrome/modern-web-guidance |

## Desain UI (keputusan Denny, 24 Des 2026: pakai ketiganya, berurutan)

Denny tidak mau desain yang biasa saja atau terlihat seperti buatan AI. Tiga skill ini dipakai berurutan:

| # | Nama | Kapan dipakai | Cara pasang | Sumber (dicek 24 Des 2026) |
|---|---|---|---|---|
| 1 | **UI/UX Pro Max** (MIT), sudah dilepas 25 Des 2026 | Hanya di minggu 1: menjelajah 2 sampai 3 arah gaya di atas dasar bersih dan aksen warna Maryam (gaya, palet, pasangan huruf). Setelah Denny memilih satu arah, plugin ini **dilepas** supaya Claude tidak salah pilih skill | `/plugin marketplace add nextlevelbuilder/ui-ux-pro-max-skill`, lalu `/plugin install ui-ux-pro-max@ui-ux-pro-max-skill`. Lepas: `/plugin uninstall ui-ux-pro-max@ui-ux-pro-max-skill` | github.com/nextlevelbuilder/ui-ux-pro-max-skill (sekitar 166rb bintang, commit 24 Des 2026). Menurut pembuatnya, pencarian jalan lokal tanpa kirim data. Butuh Python 3 |
| 2 | **Interface Design** (MIT) | Sepanjang proyek: mengunci arah gaya yang dipilih di `.interface-design/system.md` di repo (jarak, warna, permukaan, kedalaman, huruf), lalu memakainya di setiap sesi. Khusus aplikasi kerja, bukan website pemasaran | `npx skills add https://github.com/dammyjay93/interface-design --skill interface-design --agent claude-code` (di folder repo, lalu commit) | github.com/Dammyjay93/interface-design (sekitar 5,9rb bintang, commit 20 Jun 2026) |
| 3 | **Impeccable** (Apache 2.0) | Sepanjang proyek: sebelum setiap PR yang mengubah tampilan, jalankan critique, audit, dan polish. Mendeteksi 63 pola tampilan generik buatan AI. Perintah quieter membantu menjaga gaya tetap tenang | `/plugin marketplace add pbakaus/impeccable`, lalu pasang lewat `/plugin`. Matikan pengiriman data: `npx impeccable telemetry off`, dan set `IMPECCABLE_OFFLINE=1` di lingkungan kerja | github.com/pbakaus/impeccable (sekitar 128rb bintang, commit 24 Des 2026). Tanpa mode offline, skill ini mengambil contoh gaya dari impeccable.style dan mencatat pilihan secara anonim |

## Kode rapi dan alur kerja (keputusan Denny, 24 Des 2026: pilihan 3)

| # | Nama | Untuk apa | Cara pasang | Sumber (dicek 24 Des 2026) |
|---|---|---|---|---|
| 1 | **Matt Pocock skills** (MIT) | Skill kecil dari pakar TypeScript. Yang dipakai di proyek ini: `tdd` (merah-hijau-refactor per potongan kecil), `domain-modeling` (model data, istilah, catatan keputusan), `codebase-design` (modul dengan antarmuka kecil), `diagnosing-bugs` (mencari bug sulit), `code-review` (review diff terhadap aturan dan PRD). Skill lain di paket ini, terutama yang terkait issue tracker (triage, to-tickets, setup-matt-pocock-skills), tidak dipakai | `/plugin install mattpocock-skills@claude-plugins-official` | github.com/mattpocock/skills (sekitar 329rb bintang, commit 23 Des 2026) |
| 2 | **code-simplifier** (plugin resmi Anthropic) | Merapikan kode yang baru ditulis tanpa mengubah fungsinya, mengikuti aturan CLAUDE.md | `/plugin install code-simplifier@claude-plugins-official` | github.com/anthropics/claude-plugins-official |

`code-review`, `typescript-lsp`, dan `security-guidance` (daftar wajib di atas) tetap dipasang. `pr-review-toolkit` tidak dipasang karena tumpang tindih.

Pilihan lain yang tidak dipakai: paket ringan Anthropic saja (tanpa panduan TDD dan model data), Superpowers (terlalu berat untuk jadwal 9 minggu).

Aturan pakai desain UI:
- Gaya dasar yang sudah diputuskan (bersih, tenang, warna brand sebagai aksen) jadi titik awal penjelajahan. Gaya ini boleh berubah kalau hasil penjelajahan minggu 1 lebih bagus, dengan persetujuan Denny, lalu dicatat di `docs/keputusan/`.
- Setelah arah dipilih, `docs/tampilan-dan-teks.md` dan `.interface-design/system.md` harus selaras. Kalau keduanya berbeda, ikuti keputusan terbaru Denny dan perbarui keduanya.
- Aturan teks layar di CLAUDE.md tetap berlaku untuk semua skill desain.

Catatan Supabase MCP:
- Saran resmi Supabase: hindari menyambungkan ke production, pakai mode baca saja kalau terpaksa, dan tetap setujui setiap perintah SQL satu per satu.
- Kalau memakai plugin `supabase@claude-plugins-official`, MCP-nya tersambung ke seluruh akun Supabase, tidak dibatasi ke satu proyek. Karena itu kami sarankan skill dipasang lewat nomor 1 dan MCP dipasang manual lewat nomor 2. Jangan pasang keduanya sekaligus supaya alatnya tidak dobel.

## Opsional

| # | Nama | Untuk apa | Cara pasang | Sumber |
|---|---|---|---|---|
| 1 | shadcn MCP | Mencari dan memasang komponen shadcn dari percakapan | `pnpm dlx shadcn@latest mcp init --client claude`, lalu restart Claude Code dan cek `/mcp` | ui.shadcn.com/docs/mcp |
| 2 | `context7` (plugin di marketplace resmi, dari Upstash) | Mengambil dokumentasi terbaru per versi (TanStack, React Hook Form, Zod, exceljs, @react-pdf) supaya kode tidak memakai cara lama | `/plugin install context7@claude-plugins-official` | github.com/anthropics/claude-plugins-official |
| 3 | `document-skills` dari Anthropic (xlsx, pdf, docx, pptx) | Membuat dan mengecek template Excel data awal, serta panduan pemakai per peran dalam PDF | `/plugin marketplace add anthropics/skills`, lalu `/plugin install document-skills@anthropic-agent-skills` | github.com/anthropics/skills |
| 4 | `frontend-design` (plugin resmi Anthropic) | Arah visual dan tipografi. Lebih cocok untuk halaman pemasaran, jadi tidak dipasang selama tiga skill desain di atas sudah dipakai | `/plugin install frontend-design@claude-plugins-official` | github.com/anthropics/claude-plugins-official |
| 5 | `vercel-react-best-practices` (Vercel) | Aturan performa React (data waterfall, ukuran bundle, render ulang) untuk target buka di bawah 2 detik. Sebagian aturan khusus Next.js, jadi lewati yang tidak cocok untuk Vite | `npx skills add https://github.com/vercel-labs/agent-skills --skill vercel-react-best-practices` | github.com/vercel-labs/agent-skills |
| 7 | `feature-dev` (plugin resmi Anthropic) | Alur kerja satu fitur dari menjelajah kode, desain, sampai review. Tumpang tindih dengan Matt Pocock skills, jadi pasang hanya kalau perlu | `/plugin install feature-dev@claude-plugins-official` | github.com/anthropics/claude-plugins-official |
| 8 | `commit-commands` (plugin resmi Anthropic) | Perintah cepat untuk commit, push, dan buat PR | `/plugin install commit-commands@claude-plugins-official` | code.claude.com/docs/en/discover-plugins |
| 9 | `vercel` (plugin di marketplace resmi) | Cek status deploy dan log Vercel dari Claude Code | `/plugin install vercel@claude-plugins-official` | github.com/anthropics/claude-plugins-official |
| 10 | `github` (plugin di marketplace resmi) | Kelola issue dan PR lewat MCP GitHub. Biasanya cukup dengan `gh` CLI | `/plugin install github@claude-plugins-official` | github.com/anthropics/claude-plugins-official |
| 11 | `skill-creator` (plugin resmi Anthropic) | Membuat skill khusus proyek nanti, misal "tambah modul baru" yang berisi daftar kriteria selesai dan aturan teks | `/plugin install skill-creator@claude-plugins-official` | github.com/anthropics/claude-plugins-official |

## Urutan pasang di hari pertama akun baru

1. Clone repo, buka Claude Code di folder repo.
2. Pasang wajib 1, 3, 4, 5, 7, 8, 9, tiga skill desain UI, Matt Pocock skills, dan code-simplifier (tidak butuh login). Matikan pengiriman data Impeccable.
3. Pasang wajib 6 (Playwright MCP).
4. Setelah proyek Supabase dev dibuat di organisasi om: pasang wajib 2 dengan `project_ref` dev.
5. Commit `.claude/skills/`, `.claude/settings.json`, dan `.mcp.json`. Jangan commit `.claude/settings.local.json`.
6. Jalankan `/plugin` untuk cek semua aktif, dan `/mcp` untuk cek server tersambung.
