🇮🇩 Bahasa Indonesia · 🇬🇧 [English (sumber)](openbot-hermes-reference-2026-11-25.md)

# Evaluasi referensi OpenBot — UX persetujuan agen khusus klien

## Metadata
- Versi: v0.2.0
- Diperbarui: 2026-11-29
- Changeset: melengkapi riset #27: state persetujuan mock, pemeriksaan kontrak klien, secure storage dan #22, ketersediaan platform dan backend, matriks negatif, matriks bukti dan celah, status rujukan. Hanya konsep; tanpa implementasi.
- Status: usulan riset; bukan ADR diterima, implementasi, atau persetujuan gerbang (bukan keputusan Gate 9 atau Gate 15). Setiap nama state, field, ID uji, dan disposisi di bawah berstatus **usulan**.
- Pelacakan: [#27](https://github.com/ahliweb/awcms-lynx/issues/27). Keputusan pemilik 2026-11-29: riset diterima sebagai usulan dan #27 ditutup saat dokumen ini di-merge. Implementasi apa pun adalah **issue baru** yang dibuka setelah review dan Gate 9; dokumen ini bukan issue fitur.
- Lokasi: berkas mempertahankan namanya karena dirujuk #27 dan draf PR #28; halaman riset berikutnya memuat tanggalnya sendiri pada nama.
- Snapshot bukti: `main` pada `ef54d57` (merge PR #30).

## Kesesuaian lokal

Lihat [status](status.id.md), [integrasi backend](backend-integration.id.md), [keamanan](security.id.md), ADR-0001, ADR-0003, ADR-0004, dan #22. Klien persona tetap berkelas PoC menunggu kontrak upstream yang diterima; dokumen ini tidak menambah host capability, backend, atau implementasi. Lingkup ARKA khusus pemilik di Android tetap di repositori produknya.

Lingkup repositori ini: bagaimana **klien** (Lynx di iOS, Android, HarmonyOS, Web, dan macOS/Windows Lynxtron) dapat *menampilkan* permintaan persetujuan yang dihasilkan backend dan membiarkan pengguna berwenang *mengirim* keputusan eksplisit. Keputusan, kedaluwarsa, pengikatan ke aksi, dan auditnya milik backend ([AGENTS.md](../AGENTS.id.md) aturan 5: otorisasi milik server). Klien tidak pernah menjalankan agen, menyimpan kunci provider, membuka basis data, atau mengeksekusi aksi yang disetujui.

## UX mock untuk state persetujuan (usulan)

Seluruh isi di bawah adalah mock pada data rekaan. Ini alat bantu review, bukan endpoint, layar di aplikasi, atau janji bahwa backend akan menyediakan field ini.

### State

| State | Pemicu (fakta server) | Yang dilihat pengguna | Aksi yang ditawarkan | Otoritas |
|---|---|---|---|---|
| `pending` | Snapshot memuat persetujuan dengan `expires_at` di masa depan dan daftar kapabilitas pemirsa menyertakan aksinya | Ringkasan aksi, target, efek, label peminta, dan hitung mundur atau waktu kedaluwarsa absolut dalam bentuk teks | Setujui, Tolak, Muat ulang | Server memutuskan saat menerima; tombol hanyalah permintaan |
| `approved` | Server mencatat keputusan menyetujui | "Disetujui" dengan label pemutus dan waktu server; tanpa aksi lanjutan | Tidak ada (hanya baca) | Catatan server |
| `denied` | Server mencatat keputusan menolak | "Ditolak" dengan label pemutus dan waktu server | Tidak ada | Catatan server |
| `expired` | `expires_at` lewat pada jam server, atau server melaporkannya | "Kedaluwarsa, tidak ada aksi dijalankan"; cara meminta ulang dijelaskan | Muat ulang | Jam server; jam perangkat tidak pernah memutuskan |
| `disconnected` | Galat jaringan, timeout, atau batas percobaan tercapai | State terakhir dengan waktu "terakhir diperbarui" dan lencana basi; teks menyatakan state mungkin sudah berubah | Muat ulang (atas inisiatif pengguna); Setujui dan Tolak **dinonaktifkan** | Tidak ada; tampilan basi |
| `unknown` | State hilang, rusak, atau bertipe yang tidak dikenal build ini | "Status tidak diketahui"; tidak pernah ditampilkan sebagai sukses | Muat ulang | Tidak ada |
| `revoked` | `401` atau sinyal pencabutan dari server untuk sesi | Tampilan dihapus, layar masuk ditampilkan, aksi berprivilese ditolak | Tidak ada | Server, lalu ADR-0004 D3 |

Aturan bersama untuk setiap state:

- Klien tidak pernah menyimpulkan keputusan secara lokal. Ketukan pada Setujui atau Tolak mengirim satu permintaan lalu menampilkan "Mengirim". Setelah respons, atau setelah timeout, klien **membaca ulang** state server dan menampilkannya; klien tidak mengasumsikan sukses.
- Bila hasil pengiriman tidak diketahui (timeout, koneksi putus setelah permintaan keluar), UI menampilkan "hasil tidak diketahui, muat ulang untuk melihat keputusan server". UI **tidak** mengirim ulang. Tidak ada mutasi yang di-replay otomatis setelah putus koneksi; percobaan kedua memerlukan aksi pengguna baru yang eksplisit terhadap snapshot yang baru diambil dan otorisasi server saat itu.
- Tampilan basi atau `disconnected` menonaktifkan keputusan. Kartu `pending` dari cache tidak pernah dapat ditindak.
- Hanya teks polos yang dirender. Ringkasan dan pratinjau melewati konversi gaya `snippetToText()` ([AGENTS.md](../AGENTS.id.md) aturan 6); tanpa markup, tanpa aktivasi tautan, dan tanpa keluaran mentah agen.

### Payload sintetis

Bentuk sisi klien di bawah direkaan untuk mock. Ini bukan kontrak backend dan tidak diklaim ada route, field, atau kode galat backend.

```json
{
  "snapshot": { "cursor": "mock-cursor-0042", "observed_at": "2026-11-29T03:00:00Z" },
  "approval": {
    "approval_ref": "mock-approval-7",
    "state": "pending",
    "display_summary": "Publish the draft announcement to the public site",
    "target_label": "Announcement 12 (synthetic)",
    "expires_at": "2026-11-29T03:15:00Z",
    "capabilities": ["approve", "deny"]
  }
}
```

`capabilities` hanya menyembunyikan atau menonaktifkan kontrol; backend mengotorisasi ulang setiap perintah. Cursor dan ref bersifat opak: klien tidak mengurai maupun menyusunnya.

### Aksesibilitas dan string

- Setiap state berbasis teks lebih dulu: ikon atau warna tidak pernah menjadi satu-satunya sinyal ([panduan UI](ui-guidelines.id.md) yang ada: kontras teks, target 48 px, `accessibility-element` plus label, judul dengan `accessibility-heading`).
- Setiap string baru ada di kedua bahasa dalam perubahan yang sama (aturan 7 AGENTS.md); bahasa Indonesia sebagai bawaan diperiksa lebih dulu.
- Padanan Lynx untuk live region sopan, dan cara tiap pembaca layar mengumumkan perubahan state, **belum terverifikasi** di repositori ini. Perlu pemeriksaan perangkat di tiap target sebelum klaim apa pun (daftar periksa yang ada mencakup fokus dan label, bukan pengumuman live).
- Konfirmasi persetujuan adalah langkah berlabel yang menyebut aksi, target, dan kedaluwarsa sebelum keputusan dikirim; fokus kembali ke kontrol asal. Baru rencana; tidak ada yang dibangun.

### Offline, sambung ulang, dan lanjut

1. Saat dibuka, dilanjutkan, atau setelah celah, ambil **snapshot** terotorisasi (state plus cursor opak); jangan pernah melanjutkan dari persetujuan yang diingat secara lokal.
2. Pembacaan boleh diulang dengan backoff terbatas, jitter, dan batas percobaan; setelah batas, UI berhenti dan menampilkan `disconnected` dengan muat ulang manual. Pembacaan dijeda saat aplikasi atau tab di latar belakang (perilaku state latar belakang per host belum terverifikasi).
3. Cursor di luar jendela server, atau sinyal reset, berarti ambil ulang snapshot; klien tidak pernah menebak.
4. Penolakan izin, tenant, atau origin bersifat final dan netral: tanpa loop percobaan ulang dan tanpa petunjuk apakah tenant atau tugas lain ada.
5. Saat ini klien tidak punya percobaan ulang, polling, atau backoff otomatis dalam bentuk apa pun: `packages/client/src` dan `packages/app/src` tidak memuatnya, dan satu-satunya percobaan ulang atas inisiatif pengguna adalah alur checkout. Karena itu seluruh daftar ini adalah usulan untuk implementasi mendatang.

## Kontrak klien, secure storage, dan #22

| Butir | Bukti di repositori ini | Konsekuensi untuk UX persetujuan |
|---|---|---|
| Endpoint | [`backend-integration.id.md`](backend-integration.id.md) tidak memuat route persetujuan, event, snapshot, atau cursor di profil backend mana pun | UX belum dapat dibangun terhadap kontrak nyata; menurut aturan 11 AGENTS.md layar tanpa sumber data di kontrak backend belum siap. Celah backend diangkat ke upstream (aturan 10), tidak diakali di sini |
| Token sesi | ADR-0004: satu rekaman `awcms-lynx:session` lewat `secureStorage`; tidak pernah dicatat log, tidak pernah di `globalProps` atau `PUBLIC_*` | Layar persetujuan membaca token hanya lewat klien; tanpa token kedua, tanpa kredensial per persetujuan di perangkat |
| State yang dipersistenkan | Klien hanya menyimpan rekaman sesi (aturan 6 [keamanan](security.id.md)) | State persetujuan, cursor, dan pratinjau tetap **di memori**. Rekaman persisten baru adalah perubahan kontrak menurut ADR-0003 D5 dan tidak diusulkan |
| Kejujuran penyimpanan | `app.info.secureStorage` menyebut backend sebenarnya; layar pengaturan sudah menganggap `memory` dan `app-file` lemah | Usulan: dengan `memory` atau `browser-storage` tampilan persetujuan hanya-baca atau menolak keputusan, dan menjelaskan alasannya. Tanpa fallback ke penyimpanan lain untuk token, cursor, atau draf |
| Header dan galat | Semantik Idempotency-Key (kunci dan isi sama di-replay, isi berbeda memberi `409`), `Retry-After`, `429`, `401` menghapus token hanya bila masih terkini | Perlindungan replay di server bukan izin klien mengirim ulang; aturan tanpa-replay-otomatis di atas tetap berlaku |
| Kredensial pendek terikat perangkat (DPoP, OAuth dengan PKCE) | Konsekuensi [ADR-0004](adr/0004-session-tokens-live-in-host-secure-storage.id.md): pengikatan perangkat dan rotasi refresh perlu kerja backend dulu; [celah integrasi backend](backend-integration.id.md#gaps) tidak memuat auth staf native-capable maupun refresh token staf | Dievaluasi hanya sebagai rujukan. Kunci bukti memerlukan method host (kontrak v1 hanya `secureStorage`, `app.info`, dan `link.open`) dan background thread tidak punya `crypto` (aturan 3 AGENTS.md). Keduanya host capability baru, di luar lingkup |
| Kredensial di URL dan log | Aturan yang ada melarang token di log dan `globalProps`; proxy web membawa bearer di header | Tiket stream mendatang harus berumur pendek dan terbatas audiens, dan tidak pernah ditaruh di query string atau log |
| Pemeriksaan kesesuaian #22 | Terblokir paket fixture terpatok dari `awcms` dan Gate 9 (D-2 status.md) | Fixture persetujuan harus diturunkan dari paket itu begitu kontrak persetujuan ada; sampai saat itu diberi label sintetis, dan tidak ada generator mock kedua |
| Host capability baru | Tidak ada yang diusulkan | Riset ini tidak menambah method push-token, router deep link, kamera, biometrik, atau shell |

## Ketersediaan platform dan backend

"Build" berarti target dikompilasi di CI atau lingkungan ini; "perangkat atau emulator" berarti pernah berjalan di sana; "backend nyata" berarti pernah berbicara dengan backend sungguhan. Sumber: [status](status.id.md) (diperbarui 21 November 2026) dan `hosts/README.md`.

| Target | Build | Perangkat atau emulator | Backend nyata | Relevansi UX persetujuan |
|---|---|---|---|---|
| Web | Ya (`bun run build`) | Chromium headless di bawah CSP produksi; Safari dan Firefox belum terverifikasi | Tidak | Penyimpanan browser tidak berbasis hardware; sesi staf di `sessionStorage` |
| macOS dan Windows (Lynxtron) | Ya | Hanya jalan headless di Linux; tanpa jalan berjendela, penandatanganan, atau `pack` | Tidak | Sesi di berkas pemilik-saja tanpa enkripsi (`app-file`); #13 dan #14 yang memilikinya |
| Android | Ya (Gradle `assembleDebug lintDebug`, job CI `android`) | Vektor di JUnit pada JVM; belum dijalankan di perangkat | Tidak | Izin notifikasi (`POST_NOTIFICATIONS`) didokumentasikan sebagai masa depan; manifest hanya mendeklarasikan `INTERNET` |
| iOS | Hanya sumber referensi | Tidak | Tidak | Push lewat FCM menurut `hosts/README.md`; belum ada yang dikompilasi |
| HarmonyOS | Hanya sumber referensi | Tidak | Tidak | Push didokumentasikan tidak didukung; ketidakpastian terbesar |

Tidak ada di atas yang menjadi klaim kesiapan Android, iOS, atau HarmonyOS, dan status proof-of-concept yang ada tidak berubah. Tidak ada mock persetujuan yang dibangun atau dijalankan, sehingga tabel tidak menyatakan apa pun tentang perilaku persetujuan di target mana pun. Pengiriman notifikasi untuk permintaan persetujuan adalah kanal terpisah yang belum terbukti: push native tidak punya method host di v1, dan Web Push pelanggan hanya ada di balik fitur per-tenant di `awcms-one`; keduanya tercatat sebagai celah di integrasi backend.

## Matriks negatif dan penyalahgunaan (usulan, belum dijalankan)

Kolom penegak menyebut tempat kontrol harus berada; baris "klien" adalah satu-satunya yang dapat diuji repositori ini, dengan mock dan `fetch` palsu.

| ID | Kasus | Perilaku yang diharapkan | Ditegakkan oleh | Lapisan uji | Status |
|---|---|---|---|---|---|
| N-01 | Perangkat atau sesi dicabut (`401`) | Token dihapus bila masih terkini, tampilan dihapus, layar masuk muncul, tanpa aksi berprivilese | Pencabutan server; klien menurut ADR-0004 D3 | Mock klien; uji kontrak server | Belum dijalankan; kontrak persetujuan belum ada |
| N-02 | Persetujuan di-replay (keputusan sama dikirim dua kali) | Permintaan kedua ditolak atau tanpa efek di server; UI menampilkan state server | Server (pengikatan sekali pakai ke aktor, aksi, target, versi) | Uji kontrak server | Belum dijalankan; pemilik `awcms` |
| N-03 | Cursor basi atau jendela terlampaui | Ambil ulang snapshot; tanpa menebak; tanpa aksi ganda | Server dan klien | Mock dan server | Belum dijalankan |
| N-04 | Provider atau tipe aksi tidak didukung build ini | Pemberitahuan generik aman; kontrol tidak ada; tidak ada yang dikirim | Klien | Mock | Belum dijalankan |
| N-05 | Offline lalu lanjut | Lencana `disconnected`, keputusan dinonaktifkan, snapshot saat lanjut, tanpa pengiriman otomatis | Klien | Mock | Belum dijalankan |
| N-06 | Perangkat hilang | Staf dapat mencabut semua sesi di server (`POST /api/v1/auth/sessions/revoke-all`, yang belum dipanggil klien); pelanggan tidak punya route keluar-dari-semua | Server; celah sudah tercatat | Server | Celah, pemilik upstream |
| N-07 | Kebocoran token | Tanpa token di URL, log, objek galat, `globalProps`, pratinjau, atau analitik; aturan tanpa-bearer-di-galat yang ada | Klien dan host | Pindai statis dan uji unit | Aturan ada; tanpa uji khusus persetujuan |
| N-08 | Fallback penyimpanan lokal tidak aman | Tanpa token, cursor, atau draf di penyimpanan selain `secureStorage` kontrak; backend lemah membuat tampilan hanya-baca | Klien | Uji unit | Usulan |
| N-09 | Tenant atau origin salah | Galat netral final, tanpa enumerasi | Server | Uji kontrak server | Belum dijalankan |
| N-10 | Teks bermusuhan di ringkasan atau pratinjau (markup, bidi, string sangat panjang) | Teks polos inert, dipotong, tanpa aktivasi tautan | Klien | Mock dan uji UI | Belum dijalankan |
| N-11 | Persetujuan kedaluwarsa saat dialog terbuka | Kontrol dinonaktifkan, state `expired`; server memeriksa ulang apa pun yang terjadi | Server dan klien | Mock | Belum dijalankan |
| N-12 | `capabilities` dipalsukan atau basi | Server menolak perintah; klien tidak pernah menganggapnya otorisasi | Server | Uji kontrak server | Belum dijalankan |

Bukti harus menyebut lapisannya (dokumen, mock, unit, integrasi nyata, produksi). Saat ini hanya dokumen yang ada.

## Bukti dan keputusan, 25 November 2026

| Sumber primer | Temuan | Keputusan |
|---|---|---|
| [LICENSE Nightly Labs](https://github.com/nightly-labs/openbot/blob/main/LICENSE), [README](https://github.com/nightly-labs/openbot/blob/main/README.md) | PolyForm Noncommercial 1.0.0; workspace agen khusus, koordinasi tim, dan integrasi provider termasuk Hermes ACP | Hanya rujukan konsep; tanpa kode, biner, skill, aset, atau layanan proprietari |
| [PolyForm](https://polyformproject.org/licenses/noncommercial/1.0.0) | Izin riset personal dibatasi tidak adanya rencana penerapan komersial | Jangan memasang atau menguji perangkat lunak terbatas untuk pengembangan produk komersial tanpa otorisasi terpisah |
| [CopilotKit LICENSE](https://github.com/CopilotKit/OpenBot/blob/main/LICENSE), [konfigurasi](https://github.com/CopilotKit/OpenBot/blob/main/docs/configuration.md), [arsitektur](https://github.com/CopilotKit/OpenBot/blob/main/docs/architecture.md) | Templat aplikasi MIT; Intelligence memerlukan lisensi atau kunci proyek; bawaan browser terdokumentasi adalah izinkan luas | Hanya konsep; tolak bawaan permisif dan ketergantungan pada Intelligence |
| [Hermes Agent](https://github.com/NousResearch/hermes-agent), [Kanban](https://github.com/NousResearch/hermes-agent/blob/main/website/docs/user-guide/features/kanban.md) | Repositori MIT, pembelajaran native, skill, agen persisten, dan papan tahan lama | Pertahankan integrasi upstream yang disetujui; evaluasi versi terpatok dan fungsi native sebelum duplikasi |

Klaim lisensi tag OpenBot lama bukan bukti hak pakai; tidak ada versi historis yang diimpor. Deskripsi publik membuktikan perilaku yang diiklankan, bukan jaminan keamanan, kesiapan produksi, atau performa. Tidak ada produk yang dipasang, di-benchmark, atau diaudit di sini. Cakupan lisensi harus diperiksa pada tingkat commit, dependensi, model, aset, dan layanan yang tak berubah sebelum adopsi.

## Referensi industri independen

| Referensi | Peran dan implikasi |
|---|---|
| [ACP](https://agentclientprotocol.com/get-started/introduction) | Siklus sesi agen/klien, negosiasi kapabilitas, permintaan izin, pembatalan; bukan mesin otorisasi |
| [AG-UI](https://docs.ag-ui.com/introduction) | Interaksi aplikasi agen/pengguna berbasis event; pakai proyeksi bertipe yang disanitasi, bukan eksekusi berprivilese mentah |
| [Keamanan MCP](https://modelcontextprotocol.io/docs/2026-07-28/tutorials/security/security_best_practices) | Antarmuka alat/konteks; cegah token passthrough, confused deputy, SSRF, dan keluaran alat berbahaya |
| [A2A](https://a2a-protocol.org/v1.0.0/) | Kolaborasi antaragen; identitas lintas batas, audiens, tujuan, kedaluwarsa, dan pencabutan tetap diperlukan |
| [Temporal workflow execution](https://docs.temporal.io/workflow-execution) | Rujukan alur kerja tahan lama; pakai state aman-restart, efek idempoten, dan rekonsiliasi; bukan keputusan dependensi |
| [OpenTelemetry GenAI](https://opentelemetry.io/docs/specs/semconv/gen-ai/) | Rujukan korelasi dan observabilitas; pin field stabil; redaksi payload sensitif |
| [OWASP Agentic Top 10 2026](https://genai.owasp.org/top-10-for-agentic-applications-2026/) | Pembajakan tujuan, penyalahgunaan alat, penyalahgunaan identitas, supply chain, eksekusi, peracunan memori, komunikasi antaragen, kegagalan berantai, eksploitasi kepercayaan, dan agen nakal |
| [NIST AI 600-1](https://www.nist.gov/publications/artificial-intelligence-risk-management-framework-generative-artificial-intelligence) | Govern, map, measure, manage; tinjauan risiko berbasis bukti |
| [OpenChain](https://openchainproject.org/get-started), [SPDX](https://spdx.dev/), [CycloneDX](https://cyclonedx.org/) | Kepatuhan lisensi ISO/IEC 5230 dan jaminan keamanan 18974, pengenal SPDX/SBOM; inventarisasi dan tinjauan |
| [RFC 9449 (DPoP)](https://www.rfc-editor.org/rfc/rfc9449) | Pengikatan bukti-kepemilikan token ke kunci klien; hanya rujukan (lihat tabel secure storage) |
| Catatan environment-auth dan T3 Connect dari T3 Code ([04](https://github.com/pingdotgg/t3code/blob/main/docs/internals/04_environment-auth.md), [06](https://github.com/pingdotgg/t3code/blob/main/docs/internals/06_t3-connect.md)) | Sesi terlingkup yang hanya dapat menyempit, tiket socket berumur pendek agar token berumur panjang tidak masuk URL, sesi terikat DPoP yang harus gagal alih-alih jatuh ke bearer, pemeriksaan lingkup per permintaan. Hanya konsep |

Rujukan pertama kali diambil 2026-11-25; dibuka ulang 2026-11-29 (lihat Status rujukan). Spesifikasi protokol dan SDK adalah permukaan lisensi yang berbeda; dokumen ini tidak menerima SDK apa pun. Pin revisi protokol dan uji interoperabilitas sebelum mengusulkan dependensi.

## Usulan kontrol lintas sistem (bukan implementasi)

- Tolak secara bawaan di server/host, dengan prinsipal + tenant/domain + kapabilitas + sumber daya + tujuan yang eksplisit; keluaran agen tidak pernah diterima sebagai otorisasi.
- Pratinjau aksi berdampak tinggi, digest aksi yang tak berubah, penyetuju independen dari agen, kedaluwarsa pendek, persetujuan sekali pakai terikat aktor/aksi/target/versi, otorisasi ulang saat eksekusi, tolak saat pencabutan atau ketidakcocokan.
- Profil worker terisolasi, lingkup baca-saja minimal, secret terpisah, allowlist egress, anggaran alat terbatas, pembatalan dan penghentian darurat; perlakukan dokumen, konten web, hasil alat, dan skill hasil generasi sebagai tak tepercaya.
- State tahan lama milik pemilik alur kerja: queued/running/waiting_approval/succeeded/failed/cancelled/unknown; lease/fencing, retry terbatas, kunci idempotensi, rekonsiliasi untuk efek eksternal yang ambigu; tidak pernah menjanjikan eksekusi eksternal tepat-sekali.
- Usulan event audit: event_id, correlation_id, actor_ref, tenant_ref, capability, resource_ref, policy_version, decision, approval_ref, outcome, timestamp; hanya metadata yang disanitasi, retensi/klasifikasi menurut kebijakan yang berlaku; tanpa kredensial, secret mentah, atau chain-of-thought.
- Usulan memori/skill memerlukan asal-usul, tinjauan terlingkup, kedaluwarsa/pencabutan, dan uji regresi; pertahankan otoritas runtime native.
- Sebelum produksi: uji penolakan lintas tenant, persetujuan basi/di-replay, injeksi di keluaran alat, egress tak terduga, crash/restart, retry bersamaan, pembatalan, memori rusak, pemulihan, dan keterkaitan audit. Bukti harus membedakan dokumen, mock, uji unit, integrasi nyata, dan produksi.

## Lisensi dan tata kelola

Arahan pemilik: implementasikan konsep yang relevan secara independen, jangan pernah menyalin kode sumber, ekspresi dokumentasi, merek, aset layar, atau skill OpenBot. Halaman ini tidak menyalin kode, aset, skill, prompt, atau teks dokumentasi pihak ketiga dan tidak menambah dependensi; konsep dituliskan ulang dengan kata dan nama field sendiri. Lisensi MIT T3 Code atau Hermes tidak memberi hak merek maupun hak atas layanan terhosting. Pertahankan spesifikasi fungsional asli dan asal-usul implementasi, sumber/versi/lisensi persis, pohon dependensi dan tinjauan penggunaan komersial, SBOM, pemberitahuan, dan pengecualian. MIT/Apache/BSD adalah kandidat, bukan persetujuan otomatis; copyleft dan pembatasan source-available memerlukan tinjauan. Jangan menyimpulkan hak paten atau merek. UU 28/2014 (terutama pembedaan ide dan ekspresi pada Pasal 41) dan UU 27/2022 memerlukan tinjauan hukum/privasi kontekstual; lihat [hak cipta](https://peraturan.bpk.go.id/Details/38690) dan [PDP](https://peraturan.bpk.go.id/Details/229798/uu-no-27-tahun-2022). Tidak tersirat sertifikasi hukum.

Pemetaan kontrol: ISO/IEC 42001 dan 23894 (tata kelola/risiko AI), 27001/27002/27005 (SMKI/kontrol/risiko), 27017/27018 (cloud), 27034 (keamanan aplikasi), 27701 (privasi), 15408 (evaluasi bila dalam lingkup), 20000-1 (siklus layanan), ISO 22301 (keberlanjutan), 5230/18974 (rantai pasok). Pemetaan adalah panduan, bukan sertifikasi. Pertahankan teknologi dan otoritas saat ini; tanpa paket/runtime/perubahan produksi baru tanpa ADR yang ditinjau dan gerbang yang berlaku.

## Matriks bukti dan celah

| Kriteria (#27) | Bukti di dokumen ini | Tingkat | Celah |
|---|---|---|---|
| UX mock dan matriks platform; token tidak bocor, tanpa retry mutasi otomatis, persetujuan hanya oleh server, tanpa host capability baru | State, aturan, payload sintetis, tabel platform, tabel kontrak | Dokumen | Tidak ada mock yang dibangun; tanpa bukti usability atau teknologi bantu; kontrak persetujuan upstream belum ada |
| Tanpa kode, aset, skill, atau layanan proprietari OpenBot; validasi terpisah untuk dependensi Hermes atau protokol | Bagian lisensi, tidak ada dependensi diterima | Dokumen | Dependensi Hermes dan protokol masih perlu validasi versi terpatok |
| Matriks negatif: perangkat dicabut, persetujuan di-replay, cursor basi, provider tidak didukung, offline/lanjut, perangkat hilang; tanpa kebocoran token atau fallback penyimpanan tidak aman | N-01 sampai N-12 | Dokumen | Tidak ada yang dijalankan; sebagian besar baris memerlukan kontrak backend milik upstream |
| Bukti platform memisahkan build, perangkat atau emulator, dan backend nyata; status PoC terjaga; tanpa klaim kesiapan | Tabel platform dan ketersediaan dari status.md | Dokumen | Tidak ada jalan di perangkat, emulator, atau backend nyata; Android, iOS, dan Harmony tetap belum terverifikasi |
| Riset ditinjau dalam satu PR dokumen; pekerjaan yang ada ditautkan; klaim tak terverifikasi ditandai | Bagian pekerjaan yang ada dan Status rujukan | Dokumen | Review menunggu; kesimpulan hukum perlu penasihat |

## Pekerjaan yang ada dan kepemilikan

- #13 (enkripsi berkas sesi desktop dan salinan `.corrupt`) dan #14 (docs: penyimpanan desktop adalah berkas aplikasi tanpa enkripsi): memiliki penyimpanan desktop; halaman ini merujuknya dan tidak menambah pekerjaan penyimpanan.
- #16 (CSP web: `unsafe-eval`, `img-src https:`): memiliki CSP web; endpoint stream mendatang memerlukan entri `connect-src` lewat mekanisme yang ada.
- #18 (http polos hanya di loopback pada build rilis; tanpa certificate pinning): memiliki kebijakan transport.
- #22 (pemeriksaan kesesuaian terhadap paket fixture terpatok): ketergantungan fixture untuk mock persetujuan mana pun.
- #29 (matriks sensor dan izin) dan [`research-ai-assisted-design-evidence-2026-11-28.id.md`](research-ai-assisted-design-evidence-2026-11-28.id.md): layar persetujuan sintetis yang diusulkan di sana adalah pilot yang sama; pakai ulang, bukan pilot kedua. [`carikbot-conversation-reference.id.md`](carikbot-conversation-reference.id.md) dan [`fastplaz-concepts.id.md`](fastplaz-concepts.id.md) tetap berlaku.
- Upstream, dibaca sebagai status issue pada 2026-11-29: `awcms` #1168 (keputusan transport realtime) ditutup dan #1186 (workspace AI baca-saja di admin-nya) terbuka. Keduanya ditautkan, bukan diduplikasi, dan teks yang diterima tidak dibuka di sini.

Temuan yang memengaruhi Gate 9 kembali ke langkah spesifikasi terkait; dokumen ini tidak mengubah status gerbang apa pun.

## Status rujukan (dibuka 2026-11-29)

"Dibuka" berarti alamat memberi respons sukses saat diminta. "Dibaca" berarti teks dibaca; ringkasan di sini bukan salinan mentah. "Tidak terverifikasi" berarti klaim tidak diperiksa saat pengambilalihan.

| Rujukan | Status |
|---|---|
| Repositori dan LICENSE Nightly Labs OpenBot | Dibuka; LICENSE dibaca: diawali PolyForm Noncommercial 1.0.0. Perilaku produk tidak diuji |
| Repositori dan LICENSE CopilotKit OpenBot | Dibuka; LICENSE dibaca: MIT, hak cipta CopilotKit. Halaman konfigurasi dan arsitektur tidak dibaca ulang |
| Repositori Hermes Agent | Dibuka; LICENSE dibaca: MIT, hak cipta Nous Research. Klaim fitur tidak diverifikasi |
| OWASP Top 10 for Agentic Applications 2026 | Dibuka; isi daftar tidak diverifikasi ulang |
| OpenChain get-started | Dibuka; klaim cakupan tidak diverifikasi ulang |
| T3 Code `04_environment-auth.md` | Dibuka dan dibaca (bagian awal): sesi terlingkup, pengikatan DPoP, tiket socket berumur pendek, pemeriksaan lingkup per permintaan |
| T3 Code `06_t3-connect.md` | Dibuka dan dibaca (bagian awal): relay sebagai broker tepercaya, penerbitan bootstrap terikat DPoP |
| LICENSE T3 Code | Dibuka dan dibaca: MIT, hak cipta T3 Tools Inc. |
| RFC 9449 (DPoP) | Dibuka; teks tidak dibaca di sini selain judul; mekanismenya tidak dinyatakan sebagai fakta |
| Dokumentasi AG-UI | Dibuka; detail protokol dan lisensi SDK tidak diverifikasi |
| Pengantar ACP | Dibuka; detail protokol tidak diverifikasi |
| Standar ISO dan IEC, NIST AI 600-1, MCP, A2A, Temporal, OpenTelemetry, halaman SPDX dan CycloneDX | Tidak dibuka ulang pada revisi ini; **tidak terverifikasi saat pengambilalihan** (dipertahankan dari v0.1.0 sebagaimana tercantum) |
| Halaman hukum Indonesia (hak cipta, PDP) | Tidak dibuka ulang; **tidak terverifikasi saat pengambilalihan**; tidak ada pasal yang dikutip |
| Teks ADR awcms di balik #1168, perilaku platform Android, iOS, dan Harmony di perangkat, klaim keamanan atau performa proyek mana pun | **Tidak terverifikasi saat pengambilalihan** |

## Changelog
- v0.1.0 (2026-11-25): dokumentasi publik divalidasi, batasan dicatat, uji diusulkan.
- v0.2.0 (2026-11-29): state persetujuan mock dan aturan, payload sintetis, pemeriksaan kontrak klien, secure storage dan #22, ketersediaan platform dan backend, matriks negatif N-01 sampai N-12, matriks bukti dan celah, tautan pekerjaan yang ada, status rujukan; status pelacak menurut keputusan pemilik 2026-11-29 (ditutup saat merge; implementasi adalah issue baru setelah review dan Gate 9).
