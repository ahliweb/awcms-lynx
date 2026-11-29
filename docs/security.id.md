🇮🇩 Bahasa Indonesia · 🇬🇧 [English (sumber)](security.md)

# Keamanan dan privasi

Model ancaman, kontrol, dan standar yang menjadi acuannya. Backend adalah batas keamanan — otorisasi, isolasi tenant (row-level security), pembatasan laju, dan audit semuanya terjadi di sana. Klien ini tidak boleh melemahkannya, dan wajib melindungi apa yang dipegangnya: token sesi dan data pribadi yang tampil di layar.

## Aset dan ancaman

| Aset | Ancaman | Kontrol di repositori ini |
| --- | --- | --- |
| Bearer sesi (`awcms` staf / `cs_` pelanggan) | Pencurian dari penyimpanan perangkat, log, laporan crash, cadangan | Disimpan hanya melalui `secureStorage`, dengan backend sebenarnya disebut per host: `keychain` (iOS), `android-keystore` (AES-GCM), `harmony-huks`, `app-file` (desktop: file khusus pemilik, **tidak dienkripsi saat disimpan**; file rusak dihapus, tidak disimpan — ADR-0007), `browser-storage` (Web) — ADR-0004; tidak pernah dicatat dalam log; tidak pernah berada di `globalProps` atau `PUBLIC_*` |
| Bearer sesi | Penggunaan setelah keluar | `logout()` mencabut di sisi server dan selalu menghapus secara lokal; `401` juga menghapusnya |
| Rahasia backend (kredensial mesin, kunci provider) | Ikut terkirim di dalam bundle | Tidak didukung secara desain: hanya `PUBLIC_*`; katalog menggunakan indeks storefront publik alih-alih token mesin (`docs/backend-integration.md`) |
| Data tenant / pengguna lain (BOLA/IDOR) | Klien mengirim ID milik orang lain | Backend menegakkan ABAC + RLS pada setiap permintaan; klien tidak pernah memutuskan akses |
| Kapabilitas host | Bundle yang disusupi membuka URL `javascript:`/`intent:` atau membaca kunci lain | Host memvalidasi ulang: namespace kunci `awcms-lynx:*`, nilai ≤ 16 KiB, `link.open` hanya http/https (ADR-0003 D3) |
| Transport | Penyadapan (adversary-in-the-middle di Wi-Fi tak tepercaya, spoofing mDNS pada `*.local`) | `normaliseBaseUrl` menolak non-https; build production hanya menerima http polos untuk loopback, LAN butuh flag build eksplisit ([Transport](#transport-tls-dan-certificate-pinning)); host native mempertahankan default TLS platform (ATS, Network Security Config) |
| Merender markup yang disisipkan | XSS melalui cuplikan pencarian | Teks `<text>` Lynx dirender sebagai teks, bukan HTML; `snippetToText()` menghapus tag dan mendekode entitas |
| Host web | XSS yang mencuri sesi tersimpan di peramban | CSP dan header keamanan di `apps/web/deploy/` (satu snippet nginx untuk setiap location termasuk `/api/`; `'unsafe-eval'` masih diwajibkan web-core, gambar/media dibatasi ke origin yang dikonfigurasi, `https:` opt-in); `sessionStorage` secara default untuk staf; API dengan origin yang sama |
| Penelusuran permintaan di Web | Header kustom memaksa preflight CORS yang ditolak backend | `X-Correlation-ID` tidak dikirim di target Web, hanya di target native; aturan hanya-proxy dipertahankan; objek error tidak pernah membawa bearer atau header permintaan (ADR-0005) |
| Penyalahgunaan | Credential stuffing, brute force OTP | Batas di sisi server (login 20/menit, OTP 5/jam); aplikasi menampilkan `Retry-After` |

## Transport: TLS dan certificate pinning

`normaliseBaseUrl` (`packages/platform/src/runtime-config.ts`) menentukan URL backend mana yang boleh dihubungi aplikasi. Fungsi ini berjalan untuk `apiBaseUrl` dan `storefrontOrigin`, baik nilainya berasal dari build maupun dari `globalProps` host.

| Build | `http` polos diterima untuk | Selain itu |
| --- | --- | --- |
| Production (`MODE=production`, atau `environment: production` dari salah satu lapisan) | hanya loopback: `localhost`, `127.0.0.0/8`, `[::1]` | https |
| Production dengan `PUBLIC_AWCMS_ALLOW_INSECURE_LAN_HTTP=true` | loopback, ditambah LAN privat (`10/8`, `172.16/12`, `192.168/16`) dan `*.local` | https |
| Development | loopback, ditambah LAN privat dan `*.local` (termasuk alias emulator Android `10.0.2.2`) | https |

- **Mengapa hanya loopback di rilis.** Bearer token yang dikirim cleartext di jaringan bersama atau tak tepercaya dapat dibaca atau diputar ulang, dan nama `*.local` dapat dijawab siapa pun di segmen yang sama. Loopback tidak pernah meninggalkan perangkat. `10.0.2.2` bukan loopback: di perangkat nyata ia hanyalah alamat lain di `10.0.0.0/8`, sehingga build rilis memperlakukannya sebagai LAN.
- **Flag offline-LAN.** `PUBLIC_AWCMS_ALLOW_INSECURE_LAN_HTTP` hanya dibaca saat build (`apps/mobile`, `apps/desktop`); `globalProps` tidak dapat menyetelnya, dan host tidak dapat melonggarkan build production dengan mengirim `environment: development` (production dari salah satu lapisan menang). Setel hanya untuk produk yang seluruh deployment-nya LAN terisolasi (profil offline-LAN AWCMS) dan nyatakan di catatan keamanan produk itu sendiri. Bawaannya mati.
- **Host IPv4 divalidasi.** Setiap oktet harus 0-255 tanpa nol di depan, sehingga `10.0.0.999`, `010.0.0.1`, dan `127.0.0.1.evil.example` tidak dianggap lokal.
- **Template tidak memakai certificate pinning.** TLS bertumpu pada trust store sistem operasi / browser (ATS, Network Security Config, keyring platform). Pinning adalah non-default yang disengaja: pin yang kedaluwarsa atau dirotasi tanpa pembaruan aplikasi mengunci semua salinan terpasang dari backend, ia butuh proses rollout dan pin cadangan yang harus dimiliki tiap produk, dan backend beserta sertifikatnya milik produk turunan (ADR-0001 D2). Produk sebaiknya menambahkan pinning (di host native lewat `pin-set` Network Security Config pada Android dan `NSPinnedDomains` pada iOS) bila menangani data yang kebocorannya mahal, seperti data pribadi sensitif dengan DPIA, pembayaran, atau sesi staf berhak istimewa; bila pemodelan ancaman mencakup perangkat dengan root CA yang dipasang pengguna atau dikelola perusahaan; atau bila regulator atau pelanggan mewajibkannya. Produk itu lalu memiliki rotasi pin, pin cadangan, dan jalur unpin darurat.

Dipetakan ke MITRE ATT&CK T1557 (adversary-in-the-middle), OWASP MASVS-NETWORK, dan ISO/IEC 27002:2022 8.20 dan 8.24.

## Aturan untuk kontributor

1. Jangan pernah menambahkan rahasia ke bundle, variabel `PUBLIC_`, `globalProps`, fixture pengujian yang tampak nyata, atau baris log.
2. Jangan pernah memutuskan otorisasi di UI. Menyembunyikan tombol adalah UX; `403` dari server adalah kontrolnya.
3. Jangan pernah merender HTML yang disediakan server. Ubah menjadi teks.
4. Kapabilitas host baru adalah perubahan kontrak (ADR-0003 D5) dengan validasi di kedua sisi dan vektor uji.
5. Panggilan backend baru harus melalui `packages/client`, jangan pernah `fetch` mentah di layar.
6. Data pribadi (nama, email, telepon, pesanan) ditampilkan, tidak disimpan: satu-satunya data pribadi yang disimpan adalah `account` di dalam rekaman sesi pelanggan.

## Rantai pasok dan CI

| Kontrol | Isi | Lokasi |
| --- | --- | --- |
| Action dipin | Setiap GitHub Action pihak ketiga dipin ke SHA commit penuh dengan tag di komentar akhir baris; `tests/repo-policy.test.ts` gagal pada `uses:` yang tidak dipin | `.github/workflows/*.yml` |
| Pembaruan otomatis | Dependabot mengusulkan pembaruan mingguan untuk `github-actions` dan `bun` (minor dan patch dikelompokkan); manusia meninjau dan me-merge | `.github/dependabot.yml` |
| Leg keamanan | Check `keamanan / sast-rahasia-dependensi`, mengikuti standar lintas-portofolio internal pemilik (tanpa CodeQL): gitleaks (versi dan checksum dipin, rentang commit PR atau push, `--redact`), `bun audit` (high dan critical memblokir; tingkat lebih rendah hanya dilaporkan) dan OpenGrep (versi dan SHA256 dipin, salinan opengrep-rules terpin ditambah aturan lokal; gagal pada `ERROR` baru di luar baseline) | `.github/workflows/keamanan.yml`, `tools/ci/sast/` |
| SBOM dan provenance | Hanya pada tag versi: SBOM CycloneDX 1.6 dan atestasi provenance build bertanda tangan untuk bundle dan SBOM. `id-token: write` dan `attestations: write` hanya diberikan ke satu job itu; tidak ada rahasia yang dipakai | `.github/workflows/release-sbom.yml` |

Baseline SAST hanya boleh menyusut: entri baru adalah suntingan tangan dengan alasan tertulis, ditinjau manusia di pull request. Izin workflow bawaan adalah `contents: read`.

## Pemetaan standar

| Standar / regulasi | Yang diminta | Tempat repositori ini menjawab |
| --- | --- | --- |
| OWASP MASVS v2 — STORAGE, CRYPTO, AUTH, NETWORK, PLATFORM, CODE, RESILIENCE | Data sensitif di penyimpanan aman platform; TLS; interaksi platform yang tervalidasi | ADR-0004; penyimpanan aman `hosts/`; validasi sisi host; `normaliseBaseUrl` |
| OWASP ASVS 4.0 (V3 sesi, V8 perlindungan data, V14 konfigurasi) | Pencabutan, tidak ada rahasia di klien, header yang diperkeras | semantik logout, aturan `PUBLIC_*`, header `apps/web/deploy/` |
| ISO/IEC 27001:2022 + 27002:2022 (A.5.15 kontrol akses, A.8.24 kriptografi, A.8.25–8.28 pengembangan yang aman, A.8.9 konfigurasi) | Kontrol yang terdokumentasi dan SDLC yang aman | halaman ini, ADR, gerbang CI (`bun run check`, leg keamanan), code review |
| ISO/IEC 27005:2022 | Penanganan berbasis risiko | tabel "Aset dan ancaman"; kekurangan dicatat di `docs/backend-integration.md` |
| ISO/IEC 27034 (keamanan aplikasi) | Kontrol keamanan aplikasi yang terkait dengan siklus hidup | pengujian kontrak, aturan lint yang melarang `any`/non-null assertion, tabel ancaman per fitur |
| ISO/IEC 27701:2019 / 27018:2019 | Minimisasi PII dan transparansi pemrosesan | tidak ada cache PII di luar rekaman sesi; tidak ada SDK analitik di templat |
| ISO/IEC 27017:2015 | Tanggung jawab pelanggan/penyedia cloud | backend dan hosting-nya menjadi milik produk turunan (ADR-0001 D2) |
| ISO/IEC 15408 (Common Criteria) | Fungsi keamanan yang dievaluasi | tidak diklaim; produk yang memerlukan sertifikasi mengevaluasi build-nya sendiri |
| ISO/IEC 22301:2019 | Kesinambungan | klien tidak memiliki state utama; rencana kesinambungan backend yang berlaku |
| ISO/IEC 20000-1:2018 | Manajemen layanan | catatan rilis dari changeset; rilis berversi dan diberi tag |
| UU No. 27/2022 (Pelindungan Data Pribadi) dan PP No. 71/2019 (PSTE) | Pemrosesan yang sah, keamanan data pribadi, kewajiban pemberitahuan pelanggaran data, hak subjek data | minimisasi data di atas; data akun berasal dan diperbaiki di backend; produk yang memproses data sensitif menjalankan DPIA (ADR-0146 §2.8) |

## Melaporkan kerentanan

Lihat [`SECURITY.md`](../SECURITY.md).
