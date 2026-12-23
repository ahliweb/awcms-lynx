🇮🇩 Bahasa Indonesia · 🇬🇧 [English (sumber)](AGENTS.md)

# AGENTS.md — kontrak kerja awcms-lynx

Berlaku bagi manusia maupun agen AI. Baca terlebih dahulu sebelum mengubah apa pun.

## Apa itu repositori ini

Template **klien** LynxJS/ReactLynx keluarga AWCMS ([ADR-0001](docs/adr/0001-awcms-lynx-is-the-persona-app-template-repository.md)). Repositori ini tidak memiliki backend, basis data, atau secret. Repositori ini berkomunikasi dengan instans `ahliweb/awcms` (profil `awcms`, staf) atau `ahliweb/awcms-one` (profil `awcms-one`, pelanggan) melalui API yang terdokumentasi di [`docs/backend-integration.md`](docs/backend-integration.md).

Sebelum mengerjakan tugas Lynx apa pun, baca indeks Lynx: <https://lynxjs.org/llms.txt> (titik masuk resmi bagi agen), lalu [`docs/lynx-runtime.md`](docs/lynx-runtime.md) untuk fakta-fakta yang bergantung pada repositori ini.

## Perintah

| Perintah | Keterangan |
| --- | --- |
| `bun install` | instal (Bun 1.4.5+; Node 22.18+ juga harus terpasang — ADR-0002) |
| `bun run dev` / `dev:web` / `dev:desktop` | jalankan pengembangan di Explorer / browser / desktop |
| `bun run check` | lint + type-check + `bun test` + UI test + build — harus hijau sebelum PR |
| `bun test` | tes TypeScript murni (client, platform, TypeScript host, `tests/`) |
| `bun run test:ui` | tes ReactLynx (Rstest) |
| `bun run release` | pratinjau versi berikutnya dari `.changesets/` |

## Aturan yang tidak dapat ditawar

1. **Hanya klien.** Tidak ada kode backend, basis data, secret server, kredensial mesin, atau kunci provider — baik dalam kode, variabel `PUBLIC_*`, `globalProps`, fixture, maupun log ([`docs/security.md`](docs/security.md)).
2. **Pemanggilan backend melalui `packages/client`.** Tidak ada `fetch` di dalam layar. Setiap pemanggilan baru wajib memiliki tes yang mengunci path, header, dan body, serta satu baris di `docs/backend-integration.md` yang merujuk ke file sumber backend.
3. **Kode background thread tidak menggunakan API `URL`, `URLSearchParams`, `crypto`, `Intl`, `Buffer`, DOM, atau Node** (`packages/client`, `packages/platform/src/{bridge,contract,runtime-config}.ts`, `packages/app`). `tests/repo-policy.test.ts` menegakkan aturan ini.
4. **Kapabilitas host melalui kontrak** (`packages/platform/src/contract.ts`, ADR-0003). Menambahkan method menaikkan `HOST_BRIDGE_VERSION` dan memperbarui setiap host serta `hosts/contract-test-vectors.json` dalam perubahan yang sama.
5. **Otorisasi adalah wewenang server.** UI boleh menyembunyikan, tetapi tidak pernah memutuskan.
6. **Jangan pernah merender HTML dari server.** Konversikan dengan `snippetToText()` atau sejenisnya.
7. **String harus ada dalam kedua locale** (`packages/app/src/i18n.ts`); bahasa Indonesia adalah default.
8. **Helper generik ditulis `function name<T>()`,** bukan arrow `<T>() =>` — transform tes ReactLynx mem-parsing `.ts` sebagai TSX.
9. **Kejujuran lebih utama daripada kemasan.** Pengaturan harus menyatakan penyimpanan sesi yang sebenarnya; dokumen harus menjelaskan apa yang telah terverifikasi, bukan yang masih direncanakan ([`docs/status.md`](docs/status.md)).
10. **Celah backend diajukan ke hulu,** bukan diakali di sini ([`docs/backend-integration.md` §Gaps](docs/backend-integration.md#gaps)).
11. **Pekerjaan produk mengikuti alur pengembangan v2.0.0 milik portofolio** (standar lintas-portofolio internal pemilik; diadopsi `awcms` lewat [ADR-0156](https://github.com/ahliweb/awcms/blob/main/docs/adr/0156-adopt-development-flow-v2-validated-ux-before-data-model-frontend-backend-integration-per-slice.id.md)). Sebuah layar divisualisasikan dan diuji usabilitasnya (langkah 4) sebelum model data dan kontrak yang dibutuhkannya; layar tanpa sumber data di kontrak backend belum siap dibangun. Langkah 11 berjalan per slice: **11.1 frontend di sini**, terhadap kontrak OpenAPI backend dan mock atau fixture yang diturunkan darinya → **11.2 backend** sebagai PR di `awcms` atau `awcms-one` (aturan 10) → **11.3 integrasi** (tes `packages/client` yang terkunci pada aturan 2, lalu tes UI terhadap backend sungguhan).
12. **Validasi dan sanitasi masukan (standar lintas-portofolio internal, DL-190).** Setiap masukan tidak tepercaya (formulir, JSON, kueri, header, nama berkas, unggahan) WAJIB divalidasi di batas kepercayaan sisi server dengan skema daftar putih yang menolak kunci tak dikenal; validasi klien hanya kenyamanan. Nilai disimpan dalam bentuk aslinya dan disandikan sesuai konteks keluaran (HTML, atribut, URL, JavaScript, CSS, log, CSV); SQL WAJIB berparameter dan perintah OS tanpa shell. `set:html`, `innerHTML`, `dangerouslySetInnerHTML`, dan SQL mentah tak terparameter TIDAK BOLEH dipakai dengan masukan pengguna tanpa pembenaran tertulis di PR. Setiap field baru WAJIB punya uji negatif. Aturan lengkap dan checklist review: `docs/input-validation-and-sanitization.id.md` (salinan lokal standar itu).

## Tata letak dan kepemilikan

| Path | Memiliki | Tidak boleh |
| --- | --- | --- |
| `packages/client` | kontrak HTTP kedua backend | bergantung pada Lynx atau DOM |
| `packages/platform` | kontrak host, adapter bridge, konfigurasi runtime, handler host browser | bergantung pada app atau client |
| `packages/app` | layar, komponen, i18n, token, `startApp()` | memanggil `NativeModules` atau `fetch` secara langsung |
| `apps/mobile` | bundle Lynx + Web, tes UI | berisi layar |
| `apps/web` | halaman `<lynx-view>`, proxy pengembangan, contoh deploy | berisi layar |
| `apps/desktop` | proses utama Lynxtron + bundle desktop | membuka Node ke UI di luar kontrak |
| `hosts/` | host native referensi | dideskripsikan sebagai sudah dikompilasi atau terverifikasi, kecuali PoC telah melakukannya |

## Definisi selesai

- [ ] Perubahan bersifat atomik dan dapat diverifikasi secara independen; cakupannya tetap berada di dalam workspace yang relevan.
- [ ] `bun run check` hijau.
- [ ] Tes ditambahkan atau diperbarui untuk perilaku tersebut.
- [ ] Dokumentasi diperbarui dalam perubahan yang sama (sumber bahasa Inggris + mirror `.id.md` untuk README/AGENTS/halaman docs).
- [ ] Changeset ditambahkan ketika perilaku publik, struktur, dependensi, atau deployment berubah.
- [ ] Keputusan yang mengandung trade-off dicatat sebagai ADR (kelebihan dan kekurangan, keamanan, performa, maintainability, skalabilitas, aksesibilitas, SEO, UI/UX, kompatibilitas, kompleksitas operasional, dan dampak jangka panjang).

## Repositori terkait

- `ahliweb/awcms` — backend dan admin; ADR-0146 (aplikasi persona), guard `tests/product-surface-policy.test.ts` (tidak ada Lynx di sana).
- `ahliweb/awcms-one` — backend commerce + storefront Astro; ADR-0050, ADR-0016, guard `tests/lynx-direction.test.mjs` (tidak ada Lynx di sana).

## Orchestrator & agent (model AI)

> Standar lintas-portofolio internal tentang tingkatan model AI (snapshot 2026-12-22). Harga, effort, dan lini model dipelihara di standar internal itu — jangan disalin ke repo ini.

Pekerjaan yang perlu dipecah ke beberapa agent memakai pola **orchestrator → agent**. Orchestrator memecah pekerjaan, membagi tugas, mengatur ketergantungan, lalu memeriksa dan menyatukan hasil; agent mengerjakan satu bagian yang sudah dibatasi.

| Peran | Claude Code | Codex / OpenAI |
| --- | --- | --- |
| Orchestrator (bawaan: tingkat 3 dari 5) | Sonnet 5.6, effort `high` | GPT-6.2 Sol, `high` |
| Orchestrator (naik, hanya lewat pemicu di bawah) | Opus 5.6 (tingkat 4), lalu Fable 5.2 (tingkat 5) | GPT-6.3 Astra `high` (tingkat 4), lalu GPT-6.3 Astra `xhigh` (tingkat 5) |
| Agent kompleks — lintas komponen, keamanan, integrasi, risiko regresi | Sonnet 5.6, `medium` (`high` bila risiko tinggi; subagent `pelaksana-kompleks`) | GPT-6.2 Sol, `medium` |
| Agent sederhana — mekanis, terdefinisi jelas, risiko rendah (tingkat 2) | Haiku 5.5, `low` (subagent `pelaksana-sederhana`) | GPT-6.1 Terra, `low` |
| Agent klasifikasi (tingkat 1: klasifikasi, ekstraksi, routing; bukan pelaksana kode) | Haiku 5.5, `low` | GPT-6 Luna, `low` |

Orchestrator bawaan adalah tingkat 3 dari lima tingkat seragam tiap provider (DL-201, mengamandemen DL-196 dan DL-198; versi model diperbarui lewat DL-205); tingkat 2 dan 1 tidak pernah menjadi orchestrator. Di Codex, tingkat 4 dan 5 memakai model yang sama dan hanya dibedakan oleh effort. Model sesi tetap pilihan pemilik: agent TIDAK BOLEH mengganti model sesinya sendiri. Orchestrator menilai kebutuhan dari isi permintaan dan **naik satu tingkat** (3 ke 4) bila pekerjaan multi-agent paralel (3 pelaksana atau lebih), lintas repo (2 repo atau lebih), atau menyentuh keamanan, autentikasi, RLS, kriptografi, migrasi skema atau data, atau keputusan arsitektur; **naik dua tingkat** (3 ke 5) bila kritis dan sekaligus lintas repo atau multi-agent. Naik dan turun bertahap satu tingkat sekali dengan catatan satu baris (pemicu, bukti, model sesi nyata) di badan PR atau laporan sesi, lalu dipindahkan ke issue atau PR (EKS-19); penggantian model sesi disajikan ke pemilik lewat dialog pilihan baku. Peninjau read-only (tanpa hak tulis) satu tingkat di atas sesi; tingkat tertinggi hanya dengan bukti kebutuhan tercatat. Pelaksana boleh setingkat orchestrator, tidak lebih tinggi. Rincian ada di standar lintas-portofolio internal (EKS-23).

Aturan:

1. **Jangan memecah tugas kecil.** Kerjakan langsung bila lebih murah daripada mendelegasikan.
2. **Naikkan, jangan menebak.** Agent sederhana yang menemukan ambiguitas, risiko, atau sentuhan arsitektur berhenti dan mengembalikan tugas ke orchestrator, yang memindahkannya ke agent kompleks.
3. **Agent paralel terisolasi.** Tidak boleh menyentuh file atau modul yang sama; tugas yang saling bergantung dijalankan berurutan.
4. **Verifikasi tetap di orchestrator.** Diff, uji, dan angka dicek sendiri sebelum dipakai; laporan agent bukan bukti.
5. **Agent tetap di scope-nya.** Tidak mengubah arsitektur, tidak mendelegasikan lagi, tidak menyentuh area di luar tugas.
6. **Aturan repo ini tetap berlaku** untuk setiap agent — alur kerja, gerbang, guardrail keamanan, konvensi commit.

Definisi subagent ada di [`.claude/agents/`](.claude/agents/).

## Bahasa kode (Inggris AS)

> Standar lintas-portofolio internal pemilik (DL-165, EKS-27; penegakan DL-185).

- **EKS-27 Bahasa kode Inggris AS (DL-165).** Kode, skrip, komentar, dan teks lain di dalam kode (identifier, log, pesan galat teknis, keluaran CLI, nama uji, nama job CI) yang baru ditulis atau diubah WAJIB berbahasa Inggris ejaan Amerika Serikat, **walaupun perintah memakai bahasa lain**. Cakupannya mencakup juga nama berkas dan skrip, subperintah dan flag CLI, nama variabel lingkungan dan berkas state, serta kata kerja protokol; meniru gaya skrip lama berbahasa Indonesia bukan pengecualian. Agent menjawab dan melapor dalam bahasa prompt pengguna. Teks pengguna akhir produk mengikuti i18n produk, dan dokumen di luar kode, pesan commit, PR, serta issue tidak diatur butir ini. Identifier lama TIDAK BOLEH diganti nama di PR yang tujuannya lain, dan kontrak publik (skema basis data, API, event, variabel lingkungan, flag CLI) hanya diganti lewat migrasi kompatibel dan ADR/DL repo ini. Bila repo ini punya aturan bahasa kode lokal yang bertentangan, agent berhenti dan melapor.
