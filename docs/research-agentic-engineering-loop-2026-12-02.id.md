🇮🇩 Bahasa Indonesia · 🇬🇧 [English (sumber)](research-agentic-engineering-loop-2026-12-02.md)

# Loop rekayasa agentik — AWCMS Lynx: kontrak klien persona dan bukti platform

## Metadata

- Versi: v0.2.1
- Diperbarui: 2026-12-02
- Changeset: menambahkan rollback pilot dan kriteria lulus/gagal pada bagian pilot kandidat.
- Status: hanya riset dan rujukan. Tidak mengikat: tanpa keputusan gerbang 9 atau gerbang 15, tanpa pemasangan, tanpa deployment. Setiap butir pilot di bawah ini adalah **usulan**.
- Pelacakan: [#40](https://github.com/ahliweb/awcms-lynx/issues/40) (tetap terbuka).
- Snapshot bukti: `origin/main` adalah `0fdc4e2f2521773b5131e9dc49f96cb9828efd44` (commit 2026-11-29) saat catatan ini ditinjau pada 2026-12-02. Hanya berkas yang disebut di catatan ini yang dibaca; ini bukan audit kode atau CI penuh.
- Asal-usul: disusun agent AI eksternal sebagai pull request draf; dikoreksi dan diperiksa rujukannya pada 2026-12-02 oleh sesi AI terorkestrasi. Koreksi bukan persetujuan merge.
- Otoritas: ADR repo, `AGENTS.md`, dan standar lintas-portofolio internal didahulukan atas catatan ini.

## Disposisi repo (usulan)

Diperiksa terhadap `main` pada 2026-12-02:

- Repositori ini adalah template klien aplikasi persona ([ADR-0001](adr/0001-awcms-lynx-is-the-persona-app-template-repository.md)): tanpa backend, basis data, atau rahasia. Ia berbicara ke `awcms` (profil `awcms`, staf) atau `awcms-one` (profil `awcms-one`, pelanggan) lewat API yang terdokumentasi.
- Panggilan backend lewat `packages/client`; layar tidak pernah memanggil `fetch`. Setiap panggilan punya tes yang mengunci path, header, dan isi, serta satu baris di [`backend-integration.md`](backend-integration.md) (`AGENTS.md` aturan 2).
- Kapabilitas host lewat kontrak di `packages/platform/src/contract.ts` ([ADR-0003](adr/0003-one-host-bridge-contract-for-every-lynx-host.md)).
- [`status.md`](status.md) mencatat apa yang terverifikasi: tes unit dan UI serta build web dan desktop berjalan di sini; host Android ter-build dan lolos vektor JVM-nya tetapi belum dijalankan di perangkat; host iOS dan HarmonyOS masih sumber rujukan; klien belum dijalankan terhadap backend hidup.
- Keputusan pemilik D-1 (20 November 2026, di `status.md`): aplikasi persona tetap berkelas proof-of-concept.

Usulan: pakai aturan dan catatan itu tanpa perubahan. Celah backend yang ditemukan pilot diangkat ke hulu, bukan ditambal di sini (`AGENTS.md` aturan 10). Implementasi apa pun adalah isu baru yang dibuka setelah tinjauan dan gerbang 9.

## Pilot kandidat (belum dijalankan)

- Alur staf dan pelanggan sintetis lewat `packages/client`: validasi path, header, isi, cakupan tenant dan aktor, idempotensi, penanganan galat, dan bahwa tidak ada rahasia yang masuk ke bundle.
- Laporkan hasil perangkat Android, proof-of-concept iOS, HarmonyOS, web, dan desktop secara terpisah; jangan menyimpulkan keberhasilan pada target yang tidak dijalankan.
- Build dan tes template bukan bukti perangkat.
- Rollback pilot: pilot bersifat sintetis tanpa mutasi produksi. Rollback = hentikan run pilot, buang artefak dan branch pilot; tidak ada state yang dipulihkan. Revert PR dokumen ini saja tidak menghentikan pilot yang sudah berjalan.
- Lulus: setiap run menghasilkan catatan handoff dengan SHA commit dan bukti, hasil per target dilaporkan terpisah, reviewer independen tidak menemukan gerbang yang dilompati, dan tidak ada perubahan aturan, kode, atau dependensi akibat pilot.
- Gagal: bukti hilang, ada gerbang yang dilewati, hasil disimpulkan untuk target yang tidak dijalankan, atau ada klaim tanpa sumber. Bila gagal, pilot dihentikan dan temuan dicatat di pelacak.

## Bukti dan status keputusan

Label: VERIFIED berarti diperiksa langsung ke sumber pada 2026-12-02. "Dilaporkan" berarti diambil dari sumber sekunder atau hasil pencarian dan tidak dikonfirmasi di halaman penerbit.

- **Artikel Dosen Ngoding** (diambil 2026-12-02; tanpa byline, footer menyebut pemilik situs). VERIFIED: ia menguraikan satu loop dari wawancara kebutuhan sampai retrospektif, dan pemilihan stack ("Langkah 0") adalah tambahan penulisnya sendiri. Ia menjalankan satu tiket per sesi dan menjalankan tiket tanpa blocker secara paralel di sub-agent ("task graph" adalah parafrasa catatan ini, bukan istilah artikel). Ia meninjau di konteks sub-agent yang bersih, menyesuaikan kedalaman review manusia dengan risiko merge, memakai stacked diffs, dan mengutamakan umpan balik deterministik (lint, type check, tes, CI).
- **mattpocock/skills.** VERIFIED: commit `fe3b143d813e0d9f0b22531e4e4c5f239745d643` ada (2026-11-30) dan LICENSE root adalah MIT. AI Hero memuat daftar skill alur utama; changelog v1.3-nya (2026-10-05) mencatat penggantian nama konvensi `CONTEXT.md` menjadi `GLOSSARY.md`, sedangkan commit git yang mengganti nama berkas repo itu sendiri (`006a52b`) bertanggal 2026-09-17. Tidak ada kode sumber eksternal yang disalin atau dipasang. Kunci asal-usul dan tinjau pemberitahuan pihak ketiga sebelum adopsi di kemudian hari.
- **Temuan riset.** Cui dkk., Management Science (2026), DOI `10.1287/mnsc.2025.00535`: VERIFIED lewat Crossref: tiga eksperimen lapangan, 4.867 developer, +26,08% tugas selesai (galat baku 10,3%); abstrak menyatakan hasil bervariasi antar eksperimen. METR (Becker dkk., 2025): VERIFIED: 16 developer dengan pengalaman AI moderat pada proyek matang, 246 tugas, waktu penyelesaian 19% lebih lama. Pembaruan METR 2026-02-24: VERIFIED: bukti sangat lemah untuk besar efek dan kemungkinan bias seleksi. Ketiga studi berbeda dalam konteks dan hasil; besar efeknya tidak sebanding. Liu dkk., TACL (2024): VERIFIED: kinerja turun saat informasi berada di tengah konteks panjang. Pernyataan bahwa tidak ada ambang universal 120–150k token adalah pernyataan catatan ini sendiri dan bukan dari makalah itu. Anthropic (2025-09-29): VERIFIED: compaction, pencatatan terstruktur, dan arsitektur sub-agent. DORA 2025: VERIFIED: "AI's primary role is that of an amplifier, magnifying the strengths of high-performing organizations".
- **PROPOSED:** anggaran konteks adaptif yang dikalibrasi menurut model, isu, dan bukti; dimensi review independen; alur dari retrospektif ke pagar pengaman. Tidak ada kebijakan, hasil tolok ukur, atau kapabilitas produksi yang diklaim.
- **DEFERRED:** pemasangan, kode produk, perubahan dependensi, perubahan routing model, rollout global, merge atau deploy otomatis, dan perubahan kebijakan, menunggu tinjauan yang berlaku.

## Pemetaan siklus hidup dan metode operasional

| Loop | Pemetaan siklus hidup yang ada | Artefak |
| --- | --- | --- |
| Stack dan kepemilikan | 1 | ADR yang ada, pemilik, dan batas |
| Wawancara kebutuhan | 1–8 | Pertanyaan terbuka, kebutuhan, glosarium, ADR, prototipe |
| Spesifikasi dan tiket | 9–10 | Catatan definition-of-ready, isu atomik, graf ketergantungan |
| Implementasi | 11 | Irisan vertikal berbasis tes lebih dulu, diff, tes |
| Review | 12 | Review spesifikasi, standar, keamanan, dan performa yang independen bila berlaku |
| Rilis | 13–17 | Staging dan UAT bila berlaku, gerbang 15, bukti, pemulihan |
| Retro | 18, dan setelah tiap sesi | Akar masalah, usulan pagar pengaman, isu tindak lanjut |

- Perubahan kecil memakai jalur ringkas yang ada hanya bila kriterianya terpenuhi. Tidak ada kode sebelum gerbang 9 bila berlaku.
- Tanpa mega-PR dan tanpa merge otomatis yang bertentangan dengan kebijakan repo. Review manusia berbasis risiko tidak menggantikan persetujuan yang diwajibkan.
- Feature flag dan stacked diffs hanya opsi bila tiap bagiannya dapat diuji dan disetujui. Menguji di produksi tidak pernah menggantikan check wajib.
- Prototipe adalah spike sekali pakai yang ditandai, bukan kode produksi secara bawaan.
- Pertahankan stack dan istilah repo; jangan membuat glosarium atau standar tandingan.

## Konteks, verifikasi, dan retrospektif

- Catatan serah terima yang disarankan: versi skema, repositori, isu, SHA dasar dan kepala, tahap, rujukan spesifikasi atau ADR yang disetujui, berkas dan tindakan yang diizinkan, berkas yang berubah, perintah dan hasil tes sebenarnya, kegagalan, pertanyaan terbuka, tindakan berikutnya, status persetujuan.
- Simpan rujukan, bukan isi sesi yang sensitif. Validasi rujukan dan cakupan yang masih hidup saat melanjutkan. Jangan menyimpulkan persetujuan dari ringkasan.
- Pakai konteks pemeriksa yang segar, terkunci pada diff dan spesifikasi.
- Pakai tes, lint, dan CI deterministik untuk pelanggaran mekanis, bukan prompt yang makin panjang. Baseline yang hanya boleh menyusut berlaku hanya bila repo mengizinkannya.
- Temuan retro kembali ke langkah siklus hidup yang memilikinya dan memerlukan review ulang bila relevan.

## Risiko dan kontrol

| Risiko | Kontrol | Bukti |
| --- | --- | --- |
| Konten atau skill tak tepercaya | Perlakukan sebagai data; privilese minimum; kunci dan tinjau | Asal-usul dan uji adversarial |
| Kehilangan konteks | Anggaran adaptif; serah terima terverifikasi | Skenario lanjut; SHA basi ditolak |
| Perluasan scope | Batas isu; worktree terisolasi | Diff dan uji negatif |
| Klaim tes palsu | Verifikasi independen | Perintah persis, kode keluar, SHA commit |
| Regresi keamanan | Jejak ancaman dan kontrol; tolak secara bawaan | Uji negatif dan CI |
| Perubahan tak dapat dibalik | Gerbang risiko; bukti pemulihan | Keputusan disetujui; restore atau rollback |
| Paparan data | Redaksi, pembatasan tujuan, retensi | Uji privasi sintetis |

## Pengukuran pilot

- Bandingkan strata isu yang dipasangkan: risiko, kompleksitas, keakraban dengan basis kode, model dan alat, tanggal.
- Catat lead time, waktu review manusia, penerimaan pada percobaan pertama, pengerjaan ulang, cacat yang lolos, regresi keamanan, reset konteks, kegagalan serah terima, biaya token, biaya setara-API (dipisah dari biaya tertagih), kegagalan perubahan, dan pemulihan.
- Jangan memakai jumlah baris kode atau jumlah isu saja. Baseline dan ambang memerlukan keputusan pemilik; tidak ada keuntungan yang dikarang. Laporkan data yang hilang dan faktor pengganggu. Pilot hanya bila diizinkan.

## Standar dan rujukan

Pemetaan penerapan, bukan sertifikasi. Status edisi standar ISO **dilaporkan sumber sekunder (daftar penerbit dan hasil pencarian), belum diverifikasi ke halaman iso.org**, yang menolak akses otomatis (HTTP 403) pada 2026-12-02.

- NIST SSDF 1.1 (SP 800-218, final, Februari 2022): VERIFIED.
- ISO/IEC 42001:2023: dilaporkan.
- ISO/IEC 27001:2022: belum diverifikasi dalam tinjauan ini.
- ISO/IEC 27002:2022: dilaporkan.
- ISO/IEC 27005: edisi 2022 tercatat; apakah itu edisi terkini belum diperiksa.
- ISO/IEC 27017:2026: dilaporkan; satu halaman penerbit yang di-cache masih menampilkannya sebagai dalam proses terbit.
- ISO/IEC 27018:2025 dan ISO/IEC 27701:2025: dilaporkan.
- ISO/IEC 27034 (seri multi-bagian), ISO/IEC 15408, ISO/IEC 20000-1 (2018 dengan Amd 1:2024), ISO 22301 (2019 dengan Amd 1:2024): edisi belum diverifikasi; sebut bagian dan tahun sebelum diandalkan.
- ISO/IEC/IEEE 12207:2026: dilaporkan (katalog ISO 90219, terbit 2026-04).
- OWASP Top 10 for Agentic Applications dan Agent Control Standard, dirujuk dalam pengumuman 2026-09-01: halaman pengumuman VERIFIED.
- Indonesia: UU 27/2022 (PDP), PP 71/2019 (PSE), UU 1/2024 (perubahan kedua UU 11/2008 tentang ITE): judul VERIFIED di halaman JDIH BPK (halaman UU 27/2022 menampilkan kolom status yang tidak konsisten). Nilailah aturan sektoral dan perubahan berikutnya sebelum klaim kepatuhan apa pun.
- Pemetaan tingkat klausul ditunda.

Rujukan:

1. Dosen Ngoding, *Kuliah AI Engineering pakai mattpocock/skills*: https://dosenngoding.com/blog/ai-engineering (diambil 2026-12-02).
2. Video "Kembalilah ke Jalan yang Benar, Wahai Para Vibe Coder", Dosen Ngoding, diunggah 2026-12-01: https://www.youtube.com/watch?v=Zr6_B27mMZc (hanya metadata yang diperiksa; isinya belum diverifikasi).
3. Matt Pocock, skills: https://github.com/mattpocock/skills/tree/fe3b143d813e0d9f0b22531e4e4c5f239745d643 ; https://www.aihero.dev/skills
4. Cui dkk., Management Science (2026): https://doi.org/10.1287/mnsc.2025.00535
5. Becker dkk., METR (2025): https://arxiv.org/abs/2507.09089 ; pembaruan: https://metr.org/blog/2026-02-24-uplift-update/
6. Liu dkk., TACL (2024): https://aclanthology.org/2024.tacl-1.9/
7. Anthropic, *Effective context engineering for AI agents*: https://www.anthropic.com/research/effective-context-engineering-for-ai-agents
8. DORA: https://dora.dev/research/publications/
9. NIST SP 800-218: https://csrc.nist.gov/pubs/sp/800/218/final
10. ISO (dilaporkan, tidak dibuka): https://www.iso.org/standard/42001 ; https://www.iso.org/standard/27001 ; https://www.iso.org/standard/27017 ; https://www.iso.org/standard/27701 ; ISO/IEC/IEEE 12207:2026: https://www.iso.org/standard/90219.html
11. Pengumuman OWASP GenAI Security Project: https://genai.owasp.org/2026/09/01/owasp-genai-security-project-unveils-2026-top-10-for-llm-applications-new-agent-control-standard-and-sponsors-as-community-tops-30000-members/
12. JDIH BPK: https://peraturan.bpk.go.id/Details/229798/uu-no-27-tahun-2022 ; https://peraturan.bpk.go.id/Details/122030/pp-no-71-tahun-2019 ; https://peraturan.bpk.go.id/details/274494/uu-no-1-tahun-2024

## Verifikasi dan rollback

- Hanya dokumentasi. Tanpa perubahan runtime, migrasi, deployment, atau bukti produksi.
- Revert PR dokumentasi ini bila terbukti tidak konsisten.
- Penerimaan: bukti untuk setiap pilot yang diusulkan sebelum adopsi normatif apa pun.

## Changelog

- v0.2.1 (2026-12-02): menambahkan rollback pilot dan kriteria lulus/gagal.
- v0.2.0 (2026-12-02): revisi tinjauan; rujukan dikoreksi, klaim internal diperiksa terhadap `main`, cermin Indonesia, changeset, dan entri indeks ditambahkan.
- v0.1.0 (2026-12-02): usulan riset dan pilot awal yang tidak mengikat.
